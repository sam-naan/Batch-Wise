import type { Metadata } from 'next';
import { NotificationList } from '@/components/notifications/notification-list';
import { PageHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('notifications')
    .select('id, type, payload, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  const rows = (data ?? []).map((r) => ({ ...r, payload: (r.payload ?? {}) as Record<string, unknown> }));
  return (
    <>
      <PageHeader title="Notifications" />
      {rows.length === 0 ? (
        <EmptyState title="You're all caught up">Answers to your questions and questions routed to you show up here.</EmptyState>
      ) : (
        <NotificationList initial={rows} />
      )}
    </>
  );
}
