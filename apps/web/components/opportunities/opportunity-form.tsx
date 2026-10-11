'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FormError, Input, Select, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { OPP_TYPE_LABELS, type OppType } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';

export function OpportunityForm({ departments }: { departments: { id: number; code: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<OppType>('internship_referral');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [dept, setDept] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>
        Post an opportunity
      </Button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: insertError } = await createClient()
      .from('opportunities')
      .insert({
        type,
        title: title.trim(),
        body: body.trim() || null,
        apply_url: applyUrl.trim() || null,
        deadline: deadline || null,
        department_id: dept ? Number(dept) : null,
      });
    setPending(false);
    if (insertError) {
      setError(insertError.message.includes('apply_url') ? 'Links must start with https://' : insertError.message);
      return;
    }
    setOpen(false);
    setTitle('');
    setBody('');
    setApplyUrl('');
    setDeadline('');
    toast('Posted. It stays up for 45 days or until the deadline.');
    router.refresh();
  }

  return (
    <Card className="w-full p-4 sm:p-5">
      <form onSubmit={submit} className="space-y-4">
        <h2 className="text-lg font-bold">Post an opportunity</h2>
        <FormError message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" htmlFor="opp-type">
            <Select id="opp-type" value={type} onChange={(e) => setType(e.target.value as OppType)}>
              {Object.entries(OPP_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="For department" htmlFor="opp-dept">
            <Select id="opp-dept" value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">Everyone</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Title" htmlFor="opp-title">
          <Input id="opp-title" required minLength={5} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Details" htmlFor="opp-body" hint="Who should apply and how. No phone numbers or payment IDs.">
          <Textarea id="opp-body" maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Apply link (optional)" htmlFor="opp-url">
            <Input id="opp-url" type="url" inputMode="url" placeholder="https://" value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} />
          </Field>
          <Field label="Deadline (optional)" htmlFor="opp-deadline">
            <Input id="opp-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} disabled={title.trim().length < 5}>
            Post opportunity
          </Button>
        </div>
      </form>
    </Card>
  );
}
