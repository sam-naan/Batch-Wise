import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetFlow } from '@/components/auth/reset-flow';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Reset password' };

export default function ResetPage() {
  return (
    <div className="space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-extrabold">Reset your password</h2>
        <p className="mt-1 text-muted">We&apos;ll email you a code. Other devices will be signed out.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <ResetFlow />
      </Card>
      <p className="text-center text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="text-indigo underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </div>
  );
}
