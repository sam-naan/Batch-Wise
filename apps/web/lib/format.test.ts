import { describe, expect, it } from 'vitest';
import { batchLabel, formatDate, initials, monthYear, ordinal, semesterLabel, startOfDayIST, timeAgo, yearOfStudy } from './format';

const oct2026 = new Date('2026-10-11T10:00:00+05:30');
const mar2027 = new Date('2027-03-01T10:00:00+05:30');

describe('batch labels', () => {
  it('computes the year of study from the July academic year', () => {
    expect(yearOfStudy(2026, oct2026)).toBe(1);
    expect(yearOfStudy(2024, oct2026)).toBe(3);
    expect(yearOfStudy(2024, mar2027)).toBe(3);
  });
  it('formats seniors, juniors and alumni', () => {
    expect(batchLabel(2023, { now: oct2026 })).toBe("Batch '23 · 4th yr");
    expect(batchLabel(2026, { now: oct2026 })).toBe("Batch '26 · 1st yr");
    expect(batchLabel(2021, { now: oct2026 })).toBe("Alumni '21");
    expect(batchLabel(2024, { now: oct2026, alumni: true })).toBe("Alumni '24");
  });
  it('uses English ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd',
    ]);
  });
});

describe('time and semester formatting', () => {
  it('reads dates in India, whatever the server zone', () => {
    expect(monthYear('2026-08-31T20:00:00Z')).toBe('Sep 2026');
    expect(formatDate('2026-08-31T20:00:00Z')).toBe('1 Sep 2026');
  });
  it('describes recent times relatively', () => {
    expect(timeAgo('2026-10-11T04:29:30Z', new Date('2026-10-11T04:30:00Z'))).toBe('just now');
    expect(timeAgo('2026-10-11T04:00:00Z', new Date('2026-10-11T04:30:00Z'))).toBe('30 min ago');
    expect(timeAgo('2026-10-09T04:30:00Z', new Date('2026-10-11T04:30:00Z'))).toBe('2 days ago');
    expect(timeAgo('2026-01-05T04:30:00Z', new Date('2026-10-11T04:30:00Z'))).toBe('5 Jan 2026');
  });
  it('labels semester keys', () => {
    expect(semesterLabel('2026-ODD')).toBe('Jul–Dec 2026');
    expect(semesterLabel('2027-EVEN')).toBe('Jan–Jun 2027');
  });
  it('builds initials', () => {
    expect(initials('Asha Rao')).toBe('AR');
    expect(initials('  priya ')).toBe('P');
  });
});

describe('startOfDayIST', () => {
  it('returns IST midnight regardless of the runtime timezone', () => {
    // 2026-10-11 02:00 IST is 2026-10-10 20:30 UTC: "today" in India started at 2026-10-10 18:30 UTC.
    expect(startOfDayIST(new Date('2026-10-10T20:30:00Z')).toISOString()).toBe('2026-10-10T18:30:00.000Z');
    // 2026-10-11 23:59 IST is still the same Indian day.
    expect(startOfDayIST(new Date('2026-10-11T18:29:00Z')).toISOString()).toBe('2026-10-10T18:30:00.000Z');
    expect(startOfDayIST(new Date('2026-10-11T18:30:00Z')).toISOString()).toBe('2026-10-11T18:30:00.000Z');
  });
});
