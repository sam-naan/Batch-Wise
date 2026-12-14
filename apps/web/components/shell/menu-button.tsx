'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  ChevronRight,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldAlert,
  Trophy,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Sheet } from '@/components/ui/sheet';
import { SignOutButton } from './sign-out-button';

type Item = { href: string; label: string; hint: string; icon: LucideIcon };

/** The three-line menu in the top bar: everything that does not fit in the bottom bar, on phones and tablets. */
export function MenuButton({
  profileHref,
  userId,
  name,
  avatarPath,
  showMod,
  showAdmin,
}: {
  profileHref: string;
  userId: string;
  name: string;
  avatarPath: string | null;
  showMod: boolean;
  showAdmin: boolean;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => setOpen(false), [path]);

  const items: Item[] = [
    { href: profileHref, label: 'My profile', hint: 'Your points, branch and answers', icon: User },
    { href: '/network', label: 'My network', hint: 'Connections and requests', icon: Users },
    { href: '/opportunities', label: 'Opportunities', hint: 'Referrals, hackathon teams, clubs', icon: Briefcase },
    { href: '/leaderboard', label: 'Leaderboard', hint: 'Top mentors this semester', icon: Trophy },
    { href: '/settings', label: 'Settings', hint: 'Profile, subjects, sessions', icon: Settings },
    ...(showMod ? [{ href: '/moderation', label: 'Moderation', hint: 'Reports queue', icon: ShieldAlert }] : []),
    ...(showAdmin
      ? [{ href: '/admin', label: 'Admin console', hint: 'Students, CSV import, subjects, roles', icon: LayoutDashboard }]
      : []),
  ];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-full text-white transition-transform hover:bg-white/10 active:scale-90"
      >
        <Menu className="size-6" strokeWidth={1.75} aria-hidden />
      </button>
      <Sheet open={open} onClose={close} variant="drawer" label="Menu">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <Link href={profileHref} className="flex min-w-0 items-center gap-3">
            <Avatar id={userId} name={name} path={avatarPath} size={40} />
            <span className="min-w-0 truncate font-semibold">{name}</span>
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-transform hover:bg-white/10 active:scale-90"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <ul className="flex-1">
          {items.map((item, i) => (
            <li key={item.href} className={i > 0 ? 'border-t border-white/10' : ''}>
              <Link href={item.href} prefetch className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/10 active:bg-white/10">
                <item.icon className="size-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{item.label}</span>
                  <span className="block truncate text-sm text-chrome-muted">{item.hint}</span>
                </span>
                <ChevronRight className="size-4 text-chrome-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <div className="border-t border-white/10 p-3">
          <SignOutButton variant="chrome" />
        </div>
      </Sheet>
    </div>
  );
}
