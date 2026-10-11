'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { SEMESTERS } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';

type Dept = { id: number; code: string; name: string };
type Subject = { id: number; name: string; code: string | null; semester: number | null; kind: string; department_id: number | null };

export function DepartmentForm({ collegeId, departments }: { collegeId: number; departments: Dept[] }) {
  const router = useRouter();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    const { error } = await createClient()
      .from('departments')
      .insert({ college_id: collegeId, code: code.trim().toUpperCase(), name: name.trim() });
    setPending(false);
    if (error) return toast(error.code === '23505' ? 'That department code already exists.' : error.message, 'error');
    setCode('');
    setName('');
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-2">
        {departments.map((d) => (
          <li key={d.id} className="rounded-full bg-surface-2 px-3 py-1 text-sm">
            <span className="font-mono font-medium">{d.code}</span> · {d.name}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <Input aria-label="Department code" placeholder="Code (e.g. AIML)" value={code} maxLength={16} onChange={(e) => setCode(e.target.value)} className="w-36 font-mono uppercase" />
        <Input aria-label="Department name" placeholder="Full name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className="min-w-48 flex-1" />
        <Button type="submit" variant="secondary" loading={pending} disabled={!code.trim() || name.trim().length < 2}>
          Add department
        </Button>
      </form>
    </div>
  );
}

export function SubjectForm({ collegeId, departments, subjects }: { collegeId: number; departments: Dept[]; subjects: Subject[] }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [dept, setDept] = useState('');
  const [semester, setSemester] = useState('');
  const [kind, setKind] = useState('course');
  const [pending, setPending] = useState(false);
  const deptCode = new Map(departments.map((d) => [d.id, d.code]));

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    const { error } = await createClient()
      .from('subjects')
      .insert({
        college_id: collegeId,
        name: name.trim(),
        code: code.trim() || null,
        department_id: dept ? Number(dept) : null,
        semester: semester ? Number(semester) : null,
        kind,
      });
    setPending(false);
    if (error) return toast(error.code === '23505' ? 'A subject with that name already exists.' : error.message, 'error');
    setName('');
    setCode('');
    router.refresh();
  }

  async function remove(id: number) {
    if (!confirm('Delete this subject? Questions keep their text but lose the subject tag.')) return;
    const { error } = await createClient().from('subjects').delete().eq('id', id);
    if (error) return toast(error.message, 'error');
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <form onSubmit={add} className="grid gap-2 sm:grid-cols-6">
        <Input aria-label="Subject name" placeholder="Name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className="sm:col-span-2" />
        <Input aria-label="Course code" placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
        <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">College-wide</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code}
            </option>
          ))}
        </Select>
        <Select aria-label="Semester" value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="">No sem</option>
          {SEMESTERS.map((s) => (
            <option key={s} value={s}>
              Sem {s}
            </option>
          ))}
        </Select>
        <Select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="course">Course</option>
          <option value="topic">Topic</option>
        </Select>
        <Button type="submit" variant="secondary" loading={pending} disabled={name.trim().length < 2} className="sm:col-span-6 sm:justify-self-end">
          Add subject
        </Button>
      </form>
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-[var(--radius-control)] border border-line">
        {subjects.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
            <span>
              {s.name}
              <span className="ml-2 font-mono text-xs text-muted">
                {[s.code, s.department_id ? deptCode.get(s.department_id) : 'All', s.semester ? `Sem ${s.semester}` : null, s.kind]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <button type="button" aria-label={`Delete ${s.name}`} onClick={() => remove(s.id)} className="rounded p-1 text-muted hover:text-danger">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
