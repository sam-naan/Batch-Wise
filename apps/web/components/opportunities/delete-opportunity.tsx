'use client';

import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';

export function DeleteOpportunity({ id }: { id: number }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <Button
      variant="quiet"
      size="sm"
      icon={<Trash2 className="size-4" aria-hidden />}
      onClick={async () => {
        if (!confirm('Remove this opportunity?')) return;
        const { error } = await createClient().from('opportunities').delete().eq('id', id);
        if (error) return toast(error.message, 'error');
        toast('Removed.');
        router.refresh();
      }}
    >
      Remove
    </Button>
  );
}
