'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';
import { notificationText } from '@/lib/notifications';

/** Unread count with live updates over Supabase Realtime (RLS limits rows to the viewer). */
export function NotificationBell({ userId, initialUnread }: { userId: string; initialUnread: number }) {
  const [unread, setUnread] = useState(initialUnread);
  const toast = useToast();

  useEffect(() => setUnread(initialUnread), [initialUnread]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          setUnread((n) => n + 1);
          const row = payload.new as { type: string; payload: Record<string, unknown> };
          toast(notificationText(row.type, row.payload).title);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, toast]);

  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      className="relative inline-flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
    >
      <Bell className="size-5" strokeWidth={1.75} aria-hidden />
      {unread > 0 ? (
        <span className="absolute top-1.5 right-1.5 min-w-5 rounded-full bg-accent px-1 text-center font-mono text-[11px] leading-5 font-medium text-accent-ink">
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </Link>
  );
}
