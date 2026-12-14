import Link from 'next/link';
import { BottomNav, Sidebar } from '@/components/shell/nav';
import { AppIntro } from '@/components/app-intro';
import { MenuButton } from '@/components/shell/menu-button';
import { NotificationBell } from '@/components/shell/notification-bell';
import { SignOutButton } from '@/components/shell/sign-out-button';
import { CollegeBrand } from '@/components/college-brand';
import { Logo } from '@/components/logo';
import { isAdmin, isMod } from '@/lib/constants';
import { getViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  // Independent queries: run together instead of one after the other.
  const [viewer, { count }] = await Promise.all([
    getViewer(),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
  ]);
  if (!viewer) {
    return (
      <main id="main" className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
        <Logo />
        <h1 className="text-2xl font-bold">Your account is not set up yet</h1>
        <p className="text-muted">Sign out and activate your account with your USN.</p>
        <SignOutButton />
      </main>
    );
  }

  const profileHref = `/profile/${viewer.id}`;
  const restricted = viewer.restricted_until && new Date(viewer.restricted_until) > new Date();

  return (
    <div className="flex min-h-dvh">
      <AppIntro />
      <Sidebar
        profileHref={profileHref}
        showMod={isMod(viewer.role)}
        showAdmin={isAdmin(viewer.role)}
        collegeName={viewer.college.name}
      />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between on-chrome border-b border-white/10 bg-chrome px-4 text-white lg:justify-end lg:px-8">
          <Link href="/" className="min-w-0 lg:hidden" aria-label="Home">
            <CollegeBrand tone="light" />
          </Link>
          <div className="flex items-center gap-1">
            <NotificationBell userId={viewer.id} initialUnread={count ?? 0} />
            <MenuButton
              profileHref={profileHref}
              userId={viewer.id}
              name={viewer.display_name}
              avatarPath={viewer.avatar_path}
              showMod={isMod(viewer.role)}
              showAdmin={isAdmin(viewer.role)}
            />
          </div>
        </header>
        {restricted ? (
          <div role="status" className="border-b border-warn/30 bg-warn-soft px-4 py-2 text-sm text-warn lg:px-8">
            Your account can&apos;t post until {new Date(viewer.restricted_until!).toLocaleDateString('en-IN')}. You can still read.
          </div>
        ) : null}
        <main id="main" className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-28 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>
      <BottomNav profileHref={profileHref} />
    </div>
  );
}
