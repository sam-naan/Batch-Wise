import { describe, expect, it } from 'vitest';
import { parseUsn } from './college';

describe('parseUsn', () => {
  it('reads year, branch and roll number from a VTU USN', () => {
    expect(parseUsn('2JI24CS109')).toEqual({ year: 2024, branch: 'CS', roll: '109' });
    expect(parseUsn(' 2ji25ci001 ')).toEqual({ year: 2025, branch: 'CI', roll: '001' });
  });
  it('rejects anything else', () => {
    expect(parseUsn('2JI24CS1')).toBeNull();
    expect(parseUsn('JI24CS109X')).toBeNull();
  });
});
