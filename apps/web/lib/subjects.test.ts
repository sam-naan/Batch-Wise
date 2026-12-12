import { describe, expect, it } from 'vitest';
import { currentSemester } from './format';
import { subjectsForBranch } from './subjects';
import { parseViewer, serializeViewer } from './viewer-cache';
import type { Viewer } from './viewer';

const subjects = [
  { id: 1, name: 'DBMS', department_id: 10 },
  { id: 2, name: 'Thermodynamics', department_id: 20 },
  { id: 3, name: 'Indian Constitution', department_id: null },
];

describe('subjectsForBranch', () => {
  it('keeps the branch and college-wide subjects only', () => {
    expect(subjectsForBranch(subjects, 10).map((s) => s.id)).toEqual([1, 3]);
  });
  it('gives a student with no branch only the college-wide subjects', () => {
    expect(subjectsForBranch(subjects, null).map((s) => s.id)).toEqual([3]);
  });
  it('shows everything to admins', () => {
    expect(subjectsForBranch(subjects, 10, true)).toHaveLength(3);
  });
});

describe('currentSemester', () => {
  it('counts odd semesters from July and even ones from January', () => {
    expect(currentSemester(2024, { now: new Date('2026-09-15') })).toBe(5);
    expect(currentSemester(2024, { now: new Date('2027-02-15') })).toBe(6);
    expect(currentSemester(2026, { now: new Date('2026-09-15') })).toBe(1);
  });
  it('is null for alumni and for batches that have not started', () => {
    expect(currentSemester(2020, { now: new Date('2026-09-15') })).toBeNull();
    expect(currentSemester(2024, { alumni: true, now: new Date('2026-09-15') })).toBeNull();
    expect(currentSemester(2027, { now: new Date('2026-09-15') })).toBeNull();
  });
});

describe('viewer cookie', () => {
  const viewer = {
    id: 'u1',
    display_name: 'Asha',
    college: { id: 1, name: 'JCE', slug: 'jce' },
  } as Viewer;
  const now = 1_000_000;

  it('round-trips for the same user', () => {
    expect(parseViewer(serializeViewer(viewer, now), 'u1', now + 1000)?.display_name).toBe('Asha');
  });
  it('is ignored for a different user, when expired, or when malformed', () => {
    expect(parseViewer(serializeViewer(viewer, now), 'u2', now)).toBeNull();
    expect(parseViewer(serializeViewer(viewer, now), 'u1', now + 301_000)).toBeNull();
    expect(parseViewer('not json', 'u1', now)).toBeNull();
    expect(parseViewer(undefined, 'u1', now)).toBeNull();
    expect(parseViewer(serializeViewer(viewer, now), null, now)).toBeNull();
  });
});
