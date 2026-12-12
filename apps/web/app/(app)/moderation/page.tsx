import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ReportCard, type QueueItem } from '@/components/moderation/report-card';
import { PageHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ANTI_RAGGING_HELPLINE, isMod } from '@/lib/constants';
import { requireFreshViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Moderation' };

export default async function ModerationPage() {
  const viewer = await requireFreshViewer();
  if (!isMod(viewer.role)) redirect('/');
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_report_queue');
  const items = (data ?? []) as QueueItem[];
  const urgent = items.filter((i) => i.urgent).length;

  return (
    <>
      <PageHeader
        title="Moderation queue"
        description={`${items.length} open item${items.length === 1 ? '' : 's'}${urgent ? `, ${urgent} urgent` : ''}. Review ragging reports within 4 hours.`}
      />
      <p className="mb-4 rounded-[var(--radius-control)] bg-surface-2 px-3 py-2.5 text-sm">
        Escalate ragging to the college anti-ragging cell. National helpline: {ANTI_RAGGING_HELPLINE.phone} ·{' '}
        {ANTI_RAGGING_HELPLINE.email}
      </p>
      {error ? (
        <EmptyState title="Couldn't load the queue">{error.message}</EmptyState>
      ) : items.length === 0 ? (
        <EmptyState title="Queue is clear">New reports appear here, urgent ones first.</EmptyState>
      ) : (
        <div className="stagger space-y-3">
          {items.map((item) => (
            <ReportCard key={`${item.target_type}:${item.target_id}`} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
