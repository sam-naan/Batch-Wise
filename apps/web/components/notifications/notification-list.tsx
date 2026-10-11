'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { startOfDayIST, timeAgo } from '@/lib/format';
import { notificationText } from '@/lib/notifications';
import { createClient } from '@/lib/supabase/client';

type Row = { id: number; type: string; payload: Record<string, unknown>; read_at: string | null; created_at: string };

function group(rows: Row[]) {
  // A fixed timezone, not the runtime's: the server renders in UTC and the browser in IST, and both must
  // put each row in the same group or hydration fails.
  const startOfToday = startOfDayIST();
  return {
    today: rows.filter((r) => new Date(r.created_at) >= startOfToday),
    earlier: rows.filter((r) => new Date(r.created_at) < startOfToday),
  };
}

export function NotificationList({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [pending, setPending] = useState(false);
  const unread = rows.filter((r) => !r.read_at).length;

  async function markAllRead() {
    setPending(true);
    const now = new Date().toISOString();
    await createClient().from('notifications').update({ read_at: now }).is('read_at', null);
    setRows((current) => current.map((r) => ({ ...r, read_at: r.read_at ?? now })));
    setPending(false);
    router.refresh();
  }

  async function open(row: Row) {
    if (!row.read_at) await createClient().from('notifications').update({ read_at: new Date().toISOString() }).eq('id', row.id);
  }

  const { today, earlier } = group(rows);
  const section = (title: string, list: Row[]) =>
    list.length ? (
      <section className="space-y-2">
        <h2 className="text-sm font-bold text-muted uppercase">{title}</h2>
        <Card className="overflow-hidden">
          <ul className="stagger">
            {list.map((row, i) => {
              const { title: text, href } = notificationText(row.type, row.payload);
              return (
                <li key={row.id} className={cn(i > 0 && 'border-t border-line')}>
                  <Link
                    href={href}
                    onClick={() => open(row)}
                    className={cn('flex items-start gap-3 px-4 py-3 hover:bg-surface-2', !row.read_at && 'bg-indigo-soft/50')}
                  >
                    <span aria-hidden className={cn('mt-2 size-2 shrink-0 rounded-full', row.read_at ? 'bg-transparent' : 'bg-accent')} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block', !row.read_at && 'font-bold')}>{text}</span>
                      <span className="font-mono text-xs text-muted" suppressHydrationWarning>
                        {timeAgo(row.created_at)}
                      </span>
                    </span>
                    {!row.read_at ? <span className="sr-only">Unread</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>
    ) : null;

  return (
    <div className="space-y-5">
      {unread > 0 ? (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" loading={pending} onClick={markAllRead}>
            Mark all read
          </Button>
        </div>
      ) : null}
      {section('Today', today)}
      {section('Earlier', earlier)}
    </div>
  );
}
