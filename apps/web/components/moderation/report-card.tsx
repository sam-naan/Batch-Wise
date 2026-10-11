'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BatchChip, Pill } from '@/components/ui/chip';
import { cn } from '@/components/ui/cn';
import { Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { REPORT_REASON_LABELS } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { createClient } from '@/lib/supabase/client';

export type QueueItem = {
  target_type: string;
  target_id: string;
  report_count: number;
  reasons: string[];
  details: string[];
  urgent: boolean;
  first_reported_at: string;
  content_title: string | null;
  content_body: string | null;
  question_id: number | null;
  is_hidden: boolean;
  author_id: string | null;
  author_name: string | null;
  author_roll_no: string | null;
  author_join_year: number | null;
  author_restricted_until: string | null;
};

const ACTIONS = [
  { action: 'hide', label: 'Hide content', variant: 'destructive' as const },
  { action: 'dismiss', label: 'Dismiss reports', variant: 'ghost' as const },
  { action: 'warn', label: 'Warn author', variant: 'ghost' as const },
  { action: 'restrict_7', label: 'Restrict 7 days', variant: 'ghost' as const },
  { action: 'restrict_30', label: 'Restrict 30 days', variant: 'ghost' as const },
];

export function ReportCard({ item }: { item: QueueItem }) {
  const router = useRouter();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const ageHours = (Date.now() - new Date(item.first_reported_at).getTime()) / 3_600_000;
  const overdue = item.urgent && ageHours > 4;
  const link = item.target_type === 'question' || item.target_type === 'answer'
    ? `/q/${item.question_id}${item.target_type === 'answer' ? `#answer-${item.target_id}` : ''}`
    : item.target_type === 'profile'
      ? `/profile/${item.target_id}`
      : '/opportunities';

  async function act(action: string) {
    if (action.startsWith('restrict') && !confirm('Restrict this student from posting?')) return;
    setBusy(action);
    const { error } = await createClient().rpc('moderate', {
      p_target_type: item.target_type,
      p_target_id: item.target_id,
      p_action: action,
      p_note: note.trim() || undefined,
    });
    setBusy(null);
    if (error) return toast(error.message, 'error');
    toast('Done. Logged in the audit trail.');
    router.refresh();
  }

  return (
    <Card className={cn('p-4 sm:p-5', item.urgent && 'border-l-4 border-l-danger')}>
      <div className="flex flex-wrap items-center gap-2">
        {item.urgent ? (
          <Pill tone="danger">
            <ShieldAlert className="size-3" aria-hidden /> Ragging / harassment
          </Pill>
        ) : null}
        <Pill tone="muted">{item.target_type}</Pill>
        <Pill tone={item.report_count >= 3 ? 'warn' : 'muted'}>
          {item.report_count} report{item.report_count === 1 ? '' : 's'}
        </Pill>
        {item.is_hidden ? <Pill tone="warn">Hidden</Pill> : null}
        <span className={cn('font-mono text-xs', overdue ? 'font-bold text-danger' : 'text-muted')} suppressHydrationWarning>
          First reported {timeAgo(item.first_reported_at)}
          {overdue ? ' · over 4 h SLA' : ''}
        </span>
      </div>
      <div className="mt-3 rounded-[var(--radius-control)] bg-surface-2 p-3">
        {item.content_title ? <p className="font-bold">{item.content_title}</p> : null}
        {item.content_body ? <p className="mt-1 line-clamp-6 text-sm whitespace-pre-wrap">{item.content_body}</p> : null}
        <Link href={link} className="mt-2 inline-block text-sm text-indigo underline" target="_blank">
          Open in context
        </Link>
      </div>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Reasons</dt>
          <dd>{item.reasons.map((r) => REPORT_REASON_LABELS[r] ?? r).join(', ')}</dd>
        </div>
        <div>
          <dt className="text-muted">Author (visible to moderators only)</dt>
          <dd className="flex flex-wrap items-center gap-2">
            {item.author_name ?? 'Unknown'}
            {item.author_roll_no ? <span className="font-mono text-xs">{item.author_roll_no}</span> : null}
            {item.author_join_year ? <BatchChip joinYear={item.author_join_year} /> : null}
            {item.author_restricted_until && new Date(item.author_restricted_until) > new Date() ? <Pill tone="warn">Restricted</Pill> : null}
          </dd>
        </div>
      </dl>
      {item.details.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          {item.details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      ) : null}
      <Textarea
        aria-label="Note for the audit log and the author"
        placeholder="Note (sent with warnings, saved in the audit log)"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        className="mt-3 min-h-16"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <Button key={a.action} variant={a.variant} size="sm" loading={busy === a.action} disabled={!!busy} onClick={() => act(a.action)}>
            {a.label}
          </Button>
        ))}
        {item.is_hidden ? (
          <Button variant="ghost" size="sm" loading={busy === 'restore'} disabled={!!busy} onClick={() => act('restore')}>
            Restore content
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
