// Subjects are scoped to a branch: a student sees the courses of their own branch plus the college-wide ones.
type WithDepartment = { department_id: number | null };

export function subjectsForBranch<T extends WithDepartment>(
  subjects: T[],
  departmentId: number | null | undefined,
  seeAll = false,
): T[] {
  if (seeAll) return subjects;
  return subjects.filter((s) => s.department_id === null || (departmentId != null && s.department_id === departmentId));
}
