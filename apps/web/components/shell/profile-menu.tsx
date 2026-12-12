import Link from 'next/link';
import { Bell, Briefcase, ChevronRight, LayoutDashboard, Settings, ShieldAlert, Trophy, Users, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { isAdmin, isMod, type AppRole } from '@/lib/constants';
import { SignOutButton } from './sign-out-button';

/** On phones the bottom bar has five slots, so the rest of the app lives here, on your own profile. */
export function ProfileMenu({ role }: { role: AppRole }) {
  const items: Array<{ href: string; label: string; hint: string; icon: LucideIcon }> = [
    { href: '/network', label: 'My network', hint: 'Connections and requests', icon: Users },
    { href: '/opportunities', label: 'Opportunities', hint: 'Referrals, hackathon teams, clubs', icon: Briefcase },
    { href: '/notifications', label: 'Notifications', hint: 'Answers, routed questions, reports', icon: Bell },
    { href: '/leaderboard', label: 'Leaderboard', hint: 'Top mentors this semester', icon: Trophy },
    { href: '/settings', label: 'Settings', hint: 'Profile, subjects, theme, sessions', icon: Settings },
    ...(isMod(role) ? [{ href: '/moderation', label: 'Moderation', hint: 'Reports queue', icon: ShieldAlert }] : []),
    ...(isAdmin(role) ? [{ href: '/admin', label: 'Admin console', hint: 'Students, CSV import, subjects, roles', icon: LayoutDashboard }] : []),
  ];
  return (
    <section aria-labelledby="menu-heading" className="space-y-3">
      <h2 id="menu-heading" className="text-lg font-bold lg:sr-only">
        Menu
      </h2>
      <Card className="overflow-hidden lg:hidden">
        <ul>
          {items.map((item, i) => (
            <li key={item.href} className={i > 0 ? 'border-t border-line' : ''}>
              <Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
                <item.icon className="size-5 shrink-0 text-indigo" strokeWidth={1.75} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{item.label}</span>
                  <span className="block truncate text-sm text-muted">{item.hint}</span>
                </span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex flex-wrap gap-2">
        <SignOutButton />
      </div>
    </section>
  );
}
