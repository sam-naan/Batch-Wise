'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Clock, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';

export type ConnectionState = 'none' | 'pending_out' | 'pending_in' | 'connected';
type Action = 'request' | 'accept' | 'decline' | 'remove';

const NEXT_STATE: Record<Action, ConnectionState> = {
  request: 'pending_out',
  accept: 'connected',
  decline: 'none',
  remove: 'none',
};

const MESSAGES: Record<Action, (name: string) => string> = {
  request: (name) => `Request sent to ${name}.`,
  accept: (name) => `You are now connected with ${name}.`,
  decline: () => 'Request removed.',
  remove: () => 'Removed.',
};

/** LinkedIn-style connect control for another student's profile or a row in the network list. */
export function ConnectButton({
  profileId,
  name,
  initial,
  size = 'md',
}: {
  profileId: string;
  name: string;
  initial: ConnectionState;
  size?: 'sm' | 'md';
}) {
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<ConnectionState>(initial);
  const [busy, setBusy] = useState<Action | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function act(action: Action) {
    // Show the result straight away; put things back if the server says no.
    const before = state;
    setState(NEXT_STATE[action]);
    setConfirmRemove(false);
    setBusy(action);
    const { data, error } = await createClient().rpc('manage_connection', { p_profile: profileId, p_action: action });
    setBusy(null);
    if (error) {
      setState(before);
      return toast(error.message, 'error');
    }
    setState(data as ConnectionState);
    toast(MESSAGES[action](name));
    router.refresh();
  }

  if (state === 'connected') {
    return confirmRemove ? (
      <span className="inline-flex items-center gap-2">
        <Button size={size} variant="destructive" loading={busy === 'remove'} onClick={() => act('remove')}>
          Remove connection
        </Button>
        <Button size={size} variant="quiet" onClick={() => setConfirmRemove(false)}>
          Keep
        </Button>
      </span>
    ) : (
      <Button size={size} variant="ghost" icon={<UserCheck className="size-4" aria-hidden />} onClick={() => setConfirmRemove(true)}>
        Connected
      </Button>
    );
  }
  if (state === 'pending_out') {
    return (
      <Button size={size} variant="ghost" loading={busy === 'remove'} icon={<Clock className="size-4" aria-hidden />} onClick={() => act('remove')}>
        Withdraw request
      </Button>
    );
  }
  if (state === 'pending_in') {
    return (
      <span className="inline-flex items-center gap-2">
        <Button size={size} loading={busy === 'accept'} onClick={() => act('accept')}>
          Accept
        </Button>
        <Button size={size} variant="ghost" loading={busy === 'decline'} onClick={() => act('decline')}>
          Ignore
        </Button>
      </span>
    );
  }
  return (
    <Button size={size} loading={busy === 'request'} icon={<UserPlus className="size-4" aria-hidden />} onClick={() => act('request')}>
      Connect
    </Button>
  );
}
