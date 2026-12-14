'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { clearViewerCache } from '@/lib/viewer-cache';

export function SignOutButton({ everywhere = false, variant = 'ghost' }: { everywhere?: boolean; variant?: 'ghost' | 'chrome' }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant={variant}
      loading={pending}
      icon={<LogOut className="size-4" aria-hidden />}
      onClick={async () => {
        setPending(true);
        await createClient().auth.signOut({ scope: everywhere ? 'global' : 'local' });
        clearViewerCache();
        router.replace('/login');
        router.refresh();
      }}
    >
      {everywhere ? 'Sign out everywhere' : 'Sign out'}
    </Button>
  );
}
