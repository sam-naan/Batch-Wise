'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowBigUp, BadgeCheck, Check, History, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';
import { MarkdownEditor } from './markdown-editor';
import { ReportButton } from './report-dialog';

type Props = {
  answerId: number;
  body: string;
  authorName: string;
  upvotes: number;
  outdatedCount: number;
  voted: boolean;
  flagged: boolean;
  accepted: boolean;
  facultyVerified: boolean;
  isOwn: boolean;
  canAccept: boolean;
  canModerate: boolean;
  canVerify: boolean;
};

const ACCEPT_REASONS: Record<string, string> = {
  batchmate: 'Marked as accepted. Batchmates don’t earn points from each other.',
  new_account: 'Marked as accepted. Points start once your account is 3 days old.',
  daily_cap: 'Marked as accepted. This senior hit today’s points limit.',
  reciprocity: 'Marked as accepted. Points paused for review.',
};

export function AnswerActions(props: Props) {
  const router = useRouter();
  const toast = useToast();
  const supabase = createClient();
  const [voted, setVoted] = useState(props.voted);
  const [upvotes, setUpvotes] = useState(props.upvotes);
  const [flagged, setFlagged] = useState(props.flagged);
  const [outdated, setOutdated] = useState(props.outdatedCount);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.body);

  async function run<T>(key: string, fn: () => PromiseLike<{ data: T; error: { message: string } | null }>) {
    setBusy(key);
    const { data, error } = await fn();
    setBusy(null);
    if (error) {
      toast(error.message, 'error');
      return null;
    }
    return data;
  }

  async function toggleVote() {
    const next = !voted;
    setVoted(next);
    setUpvotes((n) => n + (next ? 1 : -1));
    const data = await run('vote', () => supabase.rpc('vote_answer', { p_answer_id: props.answerId, p_on: next }));
    if (data === null) {
      setVoted(!next);
      setUpvotes((n) => n - (next ? 1 : -1));
    } else {
      setUpvotes((data as { upvotes: number }).upvotes);
    }
  }

  async function toggleOutdated() {
    const next = !flagged;
    const data = await run('outdated', () => supabase.rpc('flag_outdated', { p_answer_id: props.answerId, p_on: next }));
    if (data) {
      setFlagged(next);
      setOutdated((data as { outdated_count: number }).outdated_count);
    }
  }

  async function accept() {
    const data = (await run('accept', () => supabase.rpc('accept_answer', { p_answer_id: props.answerId }))) as {
      accepted: boolean;
      points: number;
      reason: string | null;
    } | null;
    if (!data) return;
    if (!data.accepted) toast('Acceptance removed.');
    else if (data.points > 0) toast(`Accepted. +${data.points} points to ${props.authorName}.`);
    else toast(ACCEPT_REASONS[data.reason ?? ''] ?? 'Accepted.');
    router.refresh();
  }

  async function verify() {
    if (await run('verify', () => supabase.rpc('faculty_verify', { p_answer_id: props.answerId, p_on: !props.facultyVerified })) !== null) {
      router.refresh();
    }
  }

  async function remove() {
    if (!confirm('Delete this answer? Points earned from it are reversed.')) return;
    if (await run('delete', () => supabase.rpc('delete_answer', { p_answer_id: props.answerId })) !== null) {
      toast('Answer deleted.');
      router.refresh();
    }
  }

  async function saveEdit() {
    const result = await run('edit', () => supabase.from('answers').update({ body: draft.trim() }).eq('id', props.answerId));
    if (result !== null) {
      setEditing(false);
      router.refresh();
    }
  }

  if (editing) {
    return (
      <div className="mt-3 space-y-3">
        <MarkdownEditor label="Edit your answer" value={draft} onChange={setDraft} maxLength={8000} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
          <Button size="sm" loading={busy === 'edit'} disabled={draft.trim().length < 5} onClick={saveEdit}>
            Save answer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        aria-pressed={voted}
        disabled={props.isOwn || busy === 'vote'}
        title={props.isOwn ? 'You can’t upvote your own answer' : undefined}
        onClick={toggleVote}
        className={cn(voted && 'border-indigo bg-indigo-soft text-indigo')}
        icon={<ArrowBigUp className={cn('size-4', voted && 'fill-current')} aria-hidden />}
      >
        <span className="font-mono">{upvotes}</span>
        <span className="sr-only">{voted ? 'Remove upvote' : 'Upvote'}</span>
      </Button>
      {props.canAccept ? (
        <Button
          variant={props.accepted ? 'ghost' : 'secondary'}
          size="sm"
          loading={busy === 'accept'}
          onClick={accept}
          icon={<Check className="size-4" aria-hidden />}
        >
          {props.accepted ? 'Undo accept' : 'Accept answer'}
        </Button>
      ) : null}
      {!props.isOwn ? (
        <Button
          variant="quiet"
          size="sm"
          aria-pressed={flagged}
          loading={busy === 'outdated'}
          onClick={toggleOutdated}
          icon={<History className="size-4" aria-hidden />}
          className={cn(flagged && 'text-warn')}
        >
          {flagged ? 'Marked outdated' : 'Mark outdated'}
          {outdated > 0 ? <span className="font-mono">({outdated})</span> : null}
        </Button>
      ) : null}
      {props.canVerify ? (
        <Button variant="quiet" size="sm" loading={busy === 'verify'} onClick={verify} icon={<BadgeCheck className="size-4" aria-hidden />}>
          {props.facultyVerified ? 'Remove verification' : 'Faculty verify'}
        </Button>
      ) : null}
      {props.isOwn ? (
        <Button variant="quiet" size="sm" onClick={() => setEditing(true)} icon={<Pencil className="size-4" aria-hidden />}>
          Edit
        </Button>
      ) : null}
      {props.isOwn || props.canModerate ? (
        <Button variant="quiet" size="sm" loading={busy === 'delete'} onClick={remove} icon={<Trash2 className="size-4" aria-hidden />}>
          Delete
        </Button>
      ) : null}
      {!props.isOwn ? <ReportButton targetType="answer" targetId={String(props.answerId)} /> : null}
    </div>
  );
}
