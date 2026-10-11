'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { BatchChip } from '@/components/ui/chip';
import { Input, Select } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { ROLE_LABELS, type AppRole } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';

type Person = { id: string; display_name: string; join_year: number; role: AppRole; avatar_path: string | null };
const ASSIGNABLE: AppRole[] = ['student', 'alumni', 'moderator', 'faculty', 'dept_admin', 'college_admin'];

export function RoleManager({ viewerId }: { viewerId: string }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setSearching(true);
    const term = query.trim().replace(/[%_,()]/g, ' ');
    const { data, error } = await createClient()
      .from('profiles')
      .select('id, display_name, join_year, role, avatar_path')
      .ilike('display_name', `%${term}%`)
      .order('display_name')
      .limit(20);
    setSearching(false);
    if (error) return toast(error.message, 'error');
    setPeople(data ?? []);
  }

  async function setRole(person: Person, role: AppRole) {
    const { error } = await createClient().rpc('set_user_role', { p_profile: person.id, p_role: role });
    if (error) return toast(error.message, 'error');
    setPeople((list) => list.map((p) => (p.id === person.id ? { ...p, role } : p)));
    toast(`${person.display_name} is now ${ROLE_LABELS[role]}.`);
  }

  return (
    <div className="space-y-3">
      <form onSubmit={search} className="flex gap-2">
        <Input aria-label="Search students by name" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="submit" variant="secondary" loading={searching} disabled={query.trim().length < 2}>
          Search
        </Button>
      </form>
      {people.length ? (
        <ul className="divide-y divide-line rounded-[var(--radius-control)] border border-line">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <Avatar id={p.id} name={p.display_name} path={p.avatar_path} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{p.display_name}</span>
                <BatchChip joinYear={p.join_year} alumni={p.role === 'alumni'} />
              </span>
              <Select
                aria-label={`Role for ${p.display_name}`}
                value={p.role}
                disabled={p.id === viewerId || p.role === 'super_admin'}
                onChange={(e) => setRole(p, e.target.value as AppRole)}
                className="h-9 w-auto text-sm"
              >
                {(p.role === 'super_admin' ? ['super_admin' as AppRole] : ASSIGNABLE).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
