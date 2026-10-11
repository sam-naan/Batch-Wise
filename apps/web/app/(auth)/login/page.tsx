import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/auth/login-form';
import { buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="space-y-6">
      <p className="mx-auto max-w-[42ch] text-center text-pretty text-muted">
        Ask the batches above you. Seniors answer, helpful answers earn points, and every answer stays for the next batch.
      </p>
      <Card className="p-5 sm:p-6">
        <LoginForm next={next} />
      </Card>
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-dashed border-line bg-surface/80 px-4 py-3">
        <p className="text-sm">First time here?</p>
        <Link href="/activate" className={buttonClasses('ghost', 'sm')}>
          Activate with your USN
        </Link>
      </div>
    </div>
  );
}
