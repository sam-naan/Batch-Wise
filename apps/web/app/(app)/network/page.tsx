import type { Metadata } from 'next';
import { ConnectButton } from '@/components/network/connect-button';
import { PersonRow } from '@/components/network/person-row';
import { Card, PageHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { pluralize } from '@/lib/format';
import { requireViewer } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'My network' };

export default async function NetworkPage() {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const branchId = viewer.department?.id;
  const [{ data: rows }, { data: branchMates }] = await Promise.all([
    supabase.rpc('list_connections'),
    branchId
      ? supabase
          .from('profiles')
          .select('id, display_name, join_year, role, avatar_path')
          .eq('department_id', branchId)
          .neq('id', viewer.id)
          .order('join_year', { ascending: false })
          .order('display_name')
          .limit(60)
      : Promise.resolve({ data: [] }),
  ]);
  const all = rows ?? [];
  const incoming = all.filter((r) => r.relation === 'incoming');
  const outgoing = all.filter((r) => r.relation === 'outgoing');
  const connected = all.filter((r) => r.relation === 'connected');
  const known = new Set(all.map((r) => r.profile_id));
  const suggestions = (branchMates ?? []).filter((p) => !known.has(p.id)).slice(0, 12);

  const list = (title: string, items: typeof all, state: 'pending_in' | 'pending_out' | 'connected') =>
    items.length ? (
      <section className="space-y-2">
        <h2 className="text-lg font-bold">
          {title} <span className="font-sans text-base font-normal text-muted">({items.length})</span>
        </h2>
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {items.map((r) => (
              <PersonRow
                key={r.profile_id}
                id={r.profile_id}
                name={r.display_name}
                joinYear={r.join_year}
                role={r.role}
                avatarPath={r.avatar_path}
                branch={r.department_name}
              >
                <ConnectButton profileId={r.profile_id} name={r.display_name} initial={state} size="sm" />
              </PersonRow>
            ))}
          </ul>
        </Card>
      </section>
    ) : null;

  return (
    <>
      <PageHeader
        title="My network"
        description={connected.length ? `You are connected with ${pluralize(connected.length, 'person', 'people')}.` : 'Connect with students and seniors you know.'}
      />
      {list('Invitations', incoming, 'pending_in')}
      {list('Connections', connected, 'connected')}
      {list('Sent requests', outgoing, 'pending_out')}
      {suggestions.length ? (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">People in {viewer.department?.name ?? 'your branch'}</h2>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {suggestions.map((p) => (
                <PersonRow key={p.id} id={p.id} name={p.display_name} joinYear={p.join_year} role={p.role} avatarPath={p.avatar_path}>
                  <ConnectButton profileId={p.id} name={p.display_name} initial="none" size="sm" />
                </PersonRow>
              ))}
            </ul>
          </Card>
        </section>
      ) : null}
      {!all.length && !suggestions.length ? (
        <EmptyState title="No connections yet">Open anyone&apos;s profile and press Connect to send a request.</EmptyState>
      ) : null}
    </>
  );
}
