import 'server-only';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { isAdmin, type AppRole } from '@/lib/constants';
import { getViewer } from '@/lib/session';
import { subjectsForBranch } from '@/lib/subjects';

export type AuthorSummary = {
  id: string;
  display_name: string;
  join_year: number;
  role: AppRole;
  avatar_path: string | null;
};

/** Every subject of the college (for names and the admin catalog). Pickers use getVisibleSubjects. */
export const getSubjects = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from('subjects')
    .select('id, name, code, semester, kind, department_id')
    .order('kind')
    .order('semester', { nullsFirst: false })
    .order('name');
  return data ?? [];
});

/** The subjects this student should see in pickers and filters: their own branch plus college-wide ones. */
export const getVisibleSubjects = cache(async () => {
  const [all, viewer] = await Promise.all([getSubjects(), getViewer()]);
  return subjectsForBranch(all, viewer?.department?.id ?? null, isAdmin(viewer?.role));
});

export const getDepartments = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from('departments').select('id, code, name').order('code');
  return data ?? [];
});

export async function getAuthors(ids: Array<string | null | undefined>): Promise<Map<string, AuthorSummary>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const supabase = await createClient();
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, join_year, role, avatar_path')
    .in('id', unique);
  return new Map((data ?? []).map((p) => [p.id, p]));
}

export const PAGE_SIZE = 20;
