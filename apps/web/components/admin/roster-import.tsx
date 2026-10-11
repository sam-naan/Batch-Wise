'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/field';
import { parseCsv, ROSTER_COLUMNS, toRosterRows, type RosterRow } from '@/lib/csv';
import { createClient } from '@/lib/supabase/client';

type ImportResult = { inserted: number; updated: number; errors: { row: number; roll_no?: string; error: string }[] };

const TEMPLATE = 'usn,email\n2JI24CS109,student.name@gmail.com\n2JI25CV001,another.student@gmail.com\n';
const CHUNK = 1000;

export function RosterImport() {
  const router = useRouter();
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function onFile(file: File) {
    setResult(null);
    setError(null);
    if (file.size > 5 * 1024 * 1024) return setError('Files must be under 5 MB.');
    const { rows: parsed, missing } = toRosterRows(parseCsv(await file.text()));
    if (missing.length) {
      setRows([]);
      return setError(`Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Download the template below.`);
    }
    setFileName(file.name);
    setRows(parsed);
  }

  async function runImport() {
    setPending(true);
    setError(null);
    const total: ImportResult = { inserted: 0, updated: 0, errors: [] };
    const supabase = createClient();
    for (let i = 0; i < rows.length; i += CHUNK) {
      const { data, error: rpcError } = await supabase.rpc('import_roster', { p_rows: rows.slice(i, i + CHUNK) });
      if (rpcError) {
        setError(rpcError.message);
        break;
      }
      const chunk = data as ImportResult;
      total.inserted += chunk.inserted;
      total.updated += chunk.updated;
      total.errors.push(...chunk.errors.map((e) => ({ ...e, row: e.row + i })));
    }
    setPending(false);
    setResult(total);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-sm font-bold hover:bg-surface-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">
          <Upload className="size-4" aria-hidden /> Choose CSV
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="roster-template.csv" className="text-sm text-indigo underline">
          Download template
        </a>
      </div>
      <p className="text-sm text-muted">
        Only <span className="font-mono">usn</span> and <span className="font-mono">email</span> are needed. Batch year and branch are read
        from the USN (2JI<b>24CS</b>109). Optional columns: <span className="font-mono">name, status</span> (active, alumni or left).
        Existing USNs are updated.
      </p>
      {rows.length ? (
        <div className="space-y-3">
          <p className="text-sm">
            <span className="font-bold">{fileName}</span>: {rows.length} rows. Preview:
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-2">
                <tr>
                  {ROSTER_COLUMNS.map((c) => (
                    <th key={c} className="px-3 py-2 font-mono text-xs font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {ROSTER_COLUMNS.map((c) => (
                      <td key={c} className="px-3 py-1.5 whitespace-nowrap">
                        {r[c] || <span className="text-muted">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button onClick={runImport} loading={pending}>
            Import {rows.length} rows
          </Button>
        </div>
      ) : null}
      {result ? (
        <div role="status" className="space-y-2 rounded-[var(--radius-control)] bg-good-soft p-3 text-sm">
          <p className="font-bold text-good">
            {result.inserted} added, {result.updated} updated, {result.errors.length} skipped.
          </p>
          {result.errors.length ? (
            <ul className="max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5 text-ink">
              {result.errors.slice(0, 100).map((e) => (
                <li key={e.row}>
                  Row {e.row}
                  {e.roll_no ? ` (${e.roll_no})` : ''}: {e.error}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
