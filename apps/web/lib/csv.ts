// Minimal RFC 4180 CSV parser for roster uploads (quoted fields, escaped quotes, CRLF).

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const input = text.replace(/^﻿/, '');

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export const ROSTER_COLUMNS = ['roll_no', 'full_name', 'college_email', 'dept_code', 'join_year', 'status'] as const;
export type RosterRow = Record<(typeof ROSTER_COLUMNS)[number], string>;

/** Maps a parsed CSV (with header row) onto roster rows; header names are case- and space-insensitive. */
export function toRosterRows(table: string[][]): { rows: RosterRow[]; missing: string[] } {
  const [header, ...body] = table;
  if (!header) return { rows: [], missing: [...ROSTER_COLUMNS] };
  const keys = header.map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
  const missing = ROSTER_COLUMNS.filter((c) => c !== 'status' && c !== 'college_email' && !keys.includes(c));
  const rows = body.map((cells) => {
    const entry = Object.fromEntries(ROSTER_COLUMNS.map((c) => [c, ''])) as RosterRow;
    keys.forEach((key, i) => {
      if ((ROSTER_COLUMNS as readonly string[]).includes(key)) entry[key as keyof RosterRow] = (cells[i] ?? '').trim();
    });
    return entry;
  });
  return { rows, missing };
}
