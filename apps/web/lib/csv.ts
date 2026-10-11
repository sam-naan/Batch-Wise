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

export const ROSTER_COLUMNS = ['roll_no', 'college_email', 'full_name', 'dept_code', 'join_year', 'status'] as const;
/** Only USN and email are required; year and branch are read from the USN. */
const REQUIRED_COLUMNS = ['roll_no', 'college_email'] as const;
const COLUMN_ALIASES: Record<string, string> = {
  usn: 'roll_no',
  email: 'college_email',
  email_id: 'college_email',
  name: 'full_name',
  branch: 'dept_code',
  department: 'dept_code',
  year: 'join_year',
};
export type RosterRow = Record<(typeof ROSTER_COLUMNS)[number], string>;

/** Maps a parsed CSV (with header row) onto roster rows; header names are case- and space-insensitive. */
export function toRosterRows(table: string[][]): { rows: RosterRow[]; missing: string[] } {
  const [header, ...body] = table;
  if (!header) return { rows: [], missing: [...ROSTER_COLUMNS] };
  const keys = header.map((h) => {
    const key = h.trim().toLowerCase().replace(/[\s-]+/g, '_');
    return COLUMN_ALIASES[key] ?? key;
  });
  const missing = REQUIRED_COLUMNS.filter((c) => !keys.includes(c));
  const rows = body.map((cells) => {
    const entry = Object.fromEntries(ROSTER_COLUMNS.map((c) => [c, ''])) as RosterRow;
    keys.forEach((key, i) => {
      if ((ROSTER_COLUMNS as readonly string[]).includes(key)) entry[key as keyof RosterRow] = (cells[i] ?? '').trim();
    });
    return entry;
  });
  return { rows, missing };
}
