'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const closeRef = useRef<HTMLButtonElement>(null);

  // Close after navigating, and on Escape.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const items: Item[] = [
    { href: profileHref, label: 'My profile', hint: 'Your points, branch and answers', icon: User },
    { href: '/network', label: 'My network', hint: 'Connections and requests', icon: Users },
    {
      href: '/opportunities',
      label: 'Opportunities',
      hint: 'Referrals, hackathon teams, clubs',
      icon: Briefcase,
    },
    { href: '/leaderboard', label: 'Leaderboard', hint: 'Top mentors this semester', icon: Trophy },
    { href: '/settings', label: 'Settings', hint: 'Profile, subjects, theme, sessions', icon: Settings },
    ...(showMod
      ? [{ href: '/moderation', label: 'Moderation', hint: 'Reports queue', icon: ShieldAlert }]
      : []),
    ...(showAdmin
      ? [
          {
            href: '/admin',
            label: 'Admin console',
            hint: 'Students, CSV import, subjects, roles',
            icon: LayoutDashboard,
          },
        ]
      : []),
  ];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="app-menu"
        onClick={() => setOpen(true)}
        className="text-ink hover:bg-surface-2 inline-flex size-11 items-center justify-center rounded-full"
      >
        <Menu className="size-6" strokeWidth={1.75} aria-hidden />
      </button>
      {open
        ? // Rendered at the page root: the blurred top bar would otherwise trap a fixed panel inside itself.
          createPortal(
            <div className="fixed inset-0 z-50">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="menu-backdrop bg-ink/40 absolute inset-0"
              />
              <nav
                id="app-menu"
                aria-label="Menu"
                className="menu-panel border-line bg-surface absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto border-l pb-[env(safe-area-inset-bottom)]"
              >
                <div className="border-line flex items-center justify-between gap-3 border-b px-4 py-3">
                  <Link href={profileHref} className="flex min-w-0 items-center gap-3">
                    <Avatar id={userId} name={name} path={avatarPath} size={40} />
                    <span className="min-w-0 truncate font-semibold">{name}</span>
                  </Link>
                  <button
                    ref={closeRef}
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="hover:bg-surface-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </div>
                <ul className="flex-1">
                  {items.map((item, i) => (
                    <li key={item.href} className={i > 0 ? 'border-line border-t' : ''}>
                      <Link
                        href={item.href}
                        className="hover:bg-surface-2 flex items-center gap-3 px-4 py-3.5"
                      >
                        <item.icon className="text-indigo size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{item.label}</span>
                          <span className="text-muted block truncate text-sm">{item.hint}</span>
                        </span>
                        <ChevronRight className="text-muted size-4" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="border-line border-t p-3">
                  <SignOutButton />
                </div>
              </nav>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
