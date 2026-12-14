'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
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
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { SignOutButton } from './sign-out-button';
import { CollegeBrand } from '@/components/college-brand';
import { Logo } from '@/components/logo';

type Item = { href: string; label: string; icon: LucideIcon; match?: (path: string) => boolean };

function isActive(item: Item, path: string) {
  return item.match ? item.match(path) : item.href === '/' ? path === '/' : path.startsWith(item.href);
}

/** The tab you just tapped counts as active at once, before the next page has arrived. */
function useTappedPath() {
  const path = usePathname();
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => setTapped(null), [path]);
  return { path: tapped ?? path, tap: setTapped };
}

export function Sidebar({ profileHref, showMod, showAdmin, collegeName }: NavProps & { collegeName: string }) {
  const { path, tap } = useTappedPath();
  const items: Item[] = [
    { href: '/', label: 'Home', icon: House, match: (p) => p === '/' || p.startsWith('/q/') },
    { href: '/for-you', label: 'For you', icon: Sparkles },
    { href: '/network', label: 'Network', icon: Users },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { href: '/opportunities', label: 'Opportunities', icon: Briefcase },
    { href: '/notifications', label: 'Notifications', icon: Bell },
    { href: profileHref, label: 'Profile', icon: User, match: (p) => p.startsWith('/profile') },
    { href: '/settings', label: 'Settings', icon: Settings },
    ...(showMod ? [{ href: '/moderation', label: 'Moderation', icon: ShieldAlert }] : []),
    ...(showAdmin ? [{ href: '/admin', label: 'Admin', icon: LayoutDashboard }] : []),
  ];
  return (
    <aside className="on-chrome sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-white/10 bg-chrome px-3 py-5 text-chrome-ink lg:flex">
      <Link href="/" className="px-1" aria-label={`${collegeName} home`}>
        <CollegeBrand tone="light" />
      </Link>
      <Link
        href="/ask"
        className="btn-key mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent font-bold text-accent-ink transition-[transform,box-shadow] duration-200"
      >
        <Plus className="size-5" aria-hidden /> Ask a question
      </Link>
      <nav aria-label="Main" className="isolate mt-5 flex flex-col gap-0.5">
        {items.map((item) => {
          const active = isActive(item, path);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={() => tap(item.href)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[15px] transition-colors',
                active ? 'font-bold text-white' : 'text-chrome-ink/80 hover:bg-white/5 hover:text-white',
              )}
            >
              {active ? (
                <span aria-hidden className="nav-pill absolute inset-0 -z-10 rounded-[var(--radius-control)] bg-white/10">
                  <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-accent" />
                </span>
              ) : null}
              <item.icon
                className="size-5 transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-translate-y-px group-hover:scale-110"
                strokeWidth={1.75}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3 pt-4">
        <SignOutButton variant="chrome" />
        <p className="mark-hover flex items-center gap-1.5 px-3 text-xs text-chrome-muted">
          Powered by <Logo className="text-xs" size={18} />
        </p>
      </div>
    </aside>
  );
}

type NavProps = { profileHref: string; showMod: boolean; showAdmin: boolean };

export function BottomNav({ profileHref }: { profileHref: string }) {
  const { path, tap } = useTappedPath();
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
      className="on-chrome fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-chrome pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => {
          const active = isActive(item, path);
          if (item.href === '/ask') {
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href="/ask"
                  prefetch
                  aria-label="Ask a question"
                  className="btn-key -mt-5 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-ink transition-[transform,box-shadow] duration-200"
                >
                  <Plus className="size-7 transition-transform duration-300 ease-[var(--ease-spring)] active:rotate-90" aria-hidden />
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch
                onClick={() => tap(item.href)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-xs transition-colors active:scale-95',
                  active ? 'font-bold text-white' : 'text-chrome-muted',
                )}
              >
                <span className="relative isolate flex h-7 w-12 items-center justify-center">
                  {active ? <span aria-hidden className="nav-pill absolute inset-0 -z-10 rounded-full bg-white/15" /> : null}
                  <item.icon className="size-5" strokeWidth={active ? 2.1 : 1.75} aria-hidden />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
