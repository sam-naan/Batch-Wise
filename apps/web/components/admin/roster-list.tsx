import { Search } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
import { Pill } from '@/components/ui/chip';
import { formatDate } from '@/lib/format';

type Row = {
  id: number;
  roll_no: string;
  college_email: string;
  department_code: string | null;
  join_year: number;
  status: string;
  activated_at: string | null;
};

export function RosterList({ rows, search }: { rows: Row[]; search?: string }) {
  return (
    <div className="space-y-3">
      <form action="/admin#roster" className="flex gap-2">
        <label htmlFor="roster-q" className="sr-only">
          Search roster
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="roster-q"
            name="roster"
            type="search"
            defaultValue={search}
            placeholder="Search USN or email"
            className="h-10 w-full rounded-[var(--radius-control)] border border-line bg-surface pr-3 pl-9 text-sm focus:border-indigo focus:outline-none"
          />
        </div>
        <button type="submit" className={buttonClasses('ghost', 'sm', 'h-10')}>
          Search
        </button>
      </form>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{search ? 'No students match.' : 'No students yet. Import a CSV or add one above.'}</p>
      ) : (
        <ul className="divide-y divide-line rounded-[var(--radius-control)] border border-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="font-mono font-medium">{r.roll_no}</span>
                <span className="ml-2 font-mono text-xs text-muted">
                  {r.department_code ?? '—'} · {r.join_year}
                </span>
                <span className="block truncate text-muted">{r.college_email}</span>
              </span>
              {r.status !== 'active' ? (
                <Pill tone="muted">{r.status}</Pill>
              ) : r.activated_at ? (
                <Pill tone="good">Activated {formatDate(r.activated_at)}</Pill>
              ) : (
                <Pill tone="warn">Not activated</Pill>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
