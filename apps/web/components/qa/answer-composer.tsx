'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { WandSparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { FunctionError, invokeFunction } from '@/lib/functions';
import { createClient } from '@/lib/supabase/client';
import { MarkdownEditor } from './markdown-editor';

export function AnswerComposer({ questionId }: { questionId: number }) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [aiDraft, setAiDraft] = useState<string | null>(null);
  const [grounded, setGrounded] = useState(true);
  const [pending, setPending] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function draftWithAi() {
    setDrafting(true);
    setError(null);
    try {
      const { data } = await createClient().auth.getSession();
      const result = await invokeFunction<{ draft: string | null; grounded?: boolean }>(
        'ai',
        { action: 'draft-answer', question_id: questionId },
        data.session?.access_token,
      );
      if (!result.draft) {
        toast('AI could not draft this one. Write it from your experience.');
      } else {
        setBody(result.draft);
        setAiDraft(result.draft);
        setGrounded(result.grounded !== false);
      }
    } catch (err) {
      toast(err instanceof FunctionError ? err.message : 'AI draft failed. Please write your answer.', 'error');
    } finally {
      setDrafting(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (aiDraft && body.trim() === aiDraft.trim()) {
      setError('Edit the AI draft before posting: add what you know from your own experience.');
      return;
    }
    setPending(true);
    setError(null);
    const { error: insertError } = await createClient()
      .from('answers')
      .insert({ question_id: questionId, body: body.trim(), ai_assisted: aiDraft !== null });
    setPending(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setBody('');
    setAiDraft(null);
    toast('Answer posted. Thanks for helping a junior!');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <FormError message={error} />
      <MarkdownEditor
        label="Your answer"
        value={body}
        onChange={setBody}
        maxLength={8000}
        rows={7}
        required
        placeholder="Share what worked for you. Be specific: resources, timelines, mistakes to avoid."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" loading={drafting} onClick={draftWithAi} icon={<WandSparkles className="size-4" aria-hidden />}>
          Draft with AI
        </Button>
        <Button type="submit" loading={pending} disabled={body.trim().length < 5}>
          Post answer
        </Button>
      </div>
      {aiDraft ? (
        <p className="text-sm text-muted">
          {grounded
            ? 'This draft is based on earlier answers from your college.'
            : 'No one has answered a similar question yet, so this is general guidance with gaps for you to fill from your own experience.'}{' '}
          Your answer will be labelled “AI-assisted”.
        </p>
      ) : null}
    </form>
  );
}
