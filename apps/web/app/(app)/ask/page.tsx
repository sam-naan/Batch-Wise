import type { Metadata } from 'next';
import { AskForm } from '@/components/qa/ask-form';
import { PageHeader } from '@/components/ui/card';
import { getVisibleSubjects } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Ask a question' };

export default async function AskPage() {
  const [viewer, subjects] = await Promise.all([requireViewer(), getVisibleSubjects()]);
  return (
    <>
      <PageHeader title="Ask a question" description="Search first. Most questions have been answered by a batch above you." />
      <AskForm collegeId={viewer.college.id} subjects={subjects} canBeAnonymous={viewer.role !== 'alumni'} />
    </>
  );
}
