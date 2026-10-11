'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Briefcase,
  House,
  LayoutDashboard,
  Plus,
  Settings,
  ShieldAlert,
  Sparkles,
  Trophy,
  User,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { SignOutButton } from './sign-out-button';
import { CollegeBrand } from '@/components/college-brand';

type Item = { href: string; label: string; icon: LucideIcon; match?: (path: string) => boolean };

function isActive(item: Item, path: string) {
  return item.match ? item.match(path) : item.href === '/' ? path === '/' : path.startsWith(item.href);
}

export function Sidebar({ profileHref, showMod, showAdmin, collegeName }: NavProps & { collegeName: string }) {
  const path = usePathname();
  const items: Item[] = [
    { href: '/', label: 'Home', icon: House, match: (p) => p === '/' || p.startsWith('/q/') },
    { href: '/for-you', label: 'For you', icon: Sparkles },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { href: '/opportunities', label: 'Opportunities', icon: Briefcase },
    { href: '/notifications', label: 'Notifications', icon: Bell },
    { href: profileHref, label: 'Profile', icon: User, match: (p) => p.startsWith('/profile') },
    { href: '/settings', label: 'Settings', icon: Settings },
    ...(showMod ? [{ href: '/moderation', label: 'Moderation', icon: ShieldAlert }] : []),
    ...(showAdmin ? [{ href: '/admin', label: 'Admin', icon: LayoutDashboard }] : []),
  ];
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-3 py-5 lg:flex">
      <Link href="/" className="px-1" aria-label={`${collegeName} home`}>
        <CollegeBrand />
      </Link>
      <Link
        href="/ask"
        className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent font-bold text-accent-ink hover:brightness-95"
      >
        <Plus className="size-5" aria-hidden /> Ask a question
      </Link>
      <nav aria-label="Main" className="mt-5 flex flex-col gap-0.5">
        {items.map((item) => {
          const active = isActive(item, path);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[15px] transition',
                active ? 'bg-indigo-soft font-bold text-indigo' : 'text-ink hover:bg-surface-2',
              )}
            >
              <item.icon className="size-5" strokeWidth={1.75} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto pt-4">
        <SignOutButton />
      </div>
    </aside>
  );
}

type NavProps = { profileHref: string; showMod: boolean; showAdmin: boolean };

export function BottomNav({ profileHref }: { profileHref: string }) {
  const path = usePathname();
  const items: Item[] = [
    { href: '/', label: 'Home', icon: House, match: (p) => p === '/' || p.startsWith('/q/') },
    { href: '/for-you', label: 'For you', icon: Sparkles },
    { href: '/ask', label: 'Ask', icon: Plus },
    { href: '/leaderboard', label: 'Leaders', icon: Trophy },
    { href: profileHref, label: 'Profile', icon: User, match: (p) => p.startsWith('/profile') || p === '/settings' },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => {
          const active = isActive(item, path);
          if (item.href === '/ask') {
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href="/ask"
                  aria-label="Ask a question"
                  className="-mt-5 flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[var(--shadow)]"
                >
                  <Plus className="size-7" aria-hidden />
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-xs',
                  active ? 'font-bold text-indigo' : 'text-muted',
                )}
              >
                <item.icon className="size-5" strokeWidth={1.75} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
