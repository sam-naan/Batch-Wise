import 'server-only';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { AppRole } from '@/lib/constants';

export type AuthorSummary = {
  id: string;
  display_name: string;
  join_year: number;
  role: AppRole;
  avatar_path: string | null;
};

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
