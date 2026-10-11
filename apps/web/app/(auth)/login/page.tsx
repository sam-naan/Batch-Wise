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
      <div>
        <h1 className="text-3xl font-extrabold">Ask the batches above you</h1>
        <p className="mt-2 text-muted">Seniors answer, helpful answers earn points, and every answer stays for the next batch.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <LoginForm next={next} />
      </Card>
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-surface-2 px-4 py-3">
        <p className="text-sm">First time here?</p>
        <Link href="/activate" className={buttonClasses('ghost', 'sm')}>
          Activate your account
        </Link>
      </div>
    </div>
  );
}
