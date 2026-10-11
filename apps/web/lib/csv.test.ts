import { describe, expect, it } from 'vitest';
import { parseCsv, toRosterRows } from './csv';

describe('parseCsv', () => {
  it('handles quotes, escaped quotes and CRLF', () => {
    const csv = 'a,b\r\n"x, y","say ""hi"""\r\n\r\nlast,\n';
    expect(parseCsv(csv)).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['last', ''],
    ]);
  });
  it('strips a UTF-8 BOM', () => {
    expect(parseCsv('﻿roll_no\n1')).toEqual([['roll_no'], ['1']]);
  });
});

describe('toRosterRows', () => {
  it('maps headers case-insensitively and reports missing columns', () => {
    const table = parseCsv('Roll No,Full Name,College Email,Dept Code,Join Year\n1RV23CS001,Asha Rao,asha@rvce.edu.in,CSE,2023');
    const { rows, missing } = toRosterRows(table);
    expect(missing).toEqual([]);
    expect(rows[0]).toMatchObject({ roll_no: '1RV23CS001', full_name: 'Asha Rao', dept_code: 'CSE', status: '' });
  });
  it('flags required columns that are absent', () => {
    expect(toRosterRows(parseCsv('roll_no,full_name\nA,B')).missing).toEqual(['dept_code', 'join_year']);
  });
});
