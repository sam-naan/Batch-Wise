'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { invokeFunction } from '@/lib/functions';
import { createClient } from '@/lib/supabase/client';
import { MarkdownEditor } from './markdown-editor';
import { ReportButton } from './report-dialog';

export function QuestionActions({
  questionId,
  title,
  body,
  isMine,
  canEdit,
  canModerate,
}: {
  questionId: number;
  title: string;
  body: string;
  isMine: boolean;
  canEdit: boolean;
  canModerate: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftBody, setDraftBody] = useState(body);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase
      .from('questions')
      .update({ title: draftTitle.trim(), body: draftBody.trim() || null })
      .eq('id', questionId);
    if (error) {
      setBusy(false);
      toast(error.message, 'error');
      return;
    }
    const { data } = await supabase.auth.getSession();
    await invokeFunction('ai', { action: 'embed-question', question_id: questionId }, data.session?.access_token).catch(() => {});
    setBusy(false);
    setEditing(false);
    router.refresh();
  }

  async function remove() {
    if (!confirm('Delete this question? Its answers will no longer be visible.')) return;
    const { error } = await createClient().rpc('delete_question', { p_question_id: questionId });
    if (error) return toast(error.message, 'error');
    toast('Question deleted.');
    router.replace('/');
    router.refresh();
  }

  if (editing) {
    return (
      <div className="mt-4 space-y-4">
        <Field label="Question" htmlFor="edit-title">
          <Input id="edit-title" value={draftTitle} maxLength={160} onChange={(e) => setDraftTitle(e.target.value)} />
        </Field>
        <MarkdownEditor label="Details" value={draftBody} onChange={setDraftBody} maxLength={5000} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
          <Button size="sm" loading={busy} disabled={draftTitle.trim().length < 10} onClick={save}>
            Save question
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap gap-1">
      {isMine && canEdit ? (
        <Button variant="quiet" size="sm" onClick={() => setEditing(true)} icon={<Pencil className="size-4" aria-hidden />}>
          Edit
        </Button>
      ) : null}
      {isMine || canModerate ? (
        <Button variant="quiet" size="sm" onClick={remove} icon={<Trash2 className="size-4" aria-hidden />}>
          Delete
        </Button>
      ) : null}
      {!isMine ? <ReportButton targetType="question" targetId={String(questionId)} /> : null}
    </div>
  );
}
