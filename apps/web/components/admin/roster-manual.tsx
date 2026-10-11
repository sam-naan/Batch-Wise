'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { parseUsn, USN_EXAMPLE } from '@/lib/college';
import { createClient } from '@/lib/supabase/client';

type ImportResult = { inserted: number; updated: number; errors: { error: string }[] };

/** Add one student by USN + email. They then activate and set their own password. */
export function RosterManualAdd() {
  const router = useRouter();
  const toast = useToast();
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsed = parseUsn(usn);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { data, error: rpcError } = await createClient().rpc('import_roster', {
      p_rows: [{ usn, email: email.trim().toLowerCase() }],
    });
    setPending(false);
    if (rpcError) return setError(rpcError.message);
    const result = data as ImportResult;
    if (result.errors.length) return setError(result.errors[0]!.error);
    toast(result.inserted ? `${usn} added. They can now activate their account.` : `${usn} updated.`);
    setUsn('');
    setEmail('');
    router.refresh();
  }

  return (
    <form onSubmit={add} className="space-y-3" noValidate>
      <FormError message={error} />
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
        <Field
          label="USN"
          htmlFor="manual-usn"
          hint={parsed ? `Batch ${parsed.year} · ${parsed.branch}` : `e.g. ${USN_EXAMPLE}`}
        >
          <Input
            id="manual-usn"
            value={usn}
            maxLength={10}
            onChange={(e) => setUsn(e.target.value.toUpperCase().replace(/\s/g, ''))}
            className="font-mono uppercase"
            placeholder={USN_EXAMPLE}
          />
        </Field>
        <Field label="Email" htmlFor="manual-email" hint="The student signs in with this.">
          <Input
            id="manual-email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student.name@gmail.com"
          />
        </Field>
      </div>
      <Button type="submit" variant="secondary" loading={pending} disabled={!parsed || !email.includes('@')} icon={<UserPlus className="size-4" aria-hidden />}>
        Add student
      </Button>
    </form>
  );
}
