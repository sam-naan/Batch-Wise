import type { Metadata } from 'next';
import Link from 'next/link';
import { ActivateFlow } from '@/components/auth/activate-flow';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Activate your account' };

export default function ActivatePage() {
  return (
    <div className="space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-extrabold">Activate your account</h2>
        <p className="mt-1 text-muted">Enter your USN, confirm your email with a code, then create your password.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <ActivateFlow />
      </Card>
      <p className="text-center text-sm text-muted">
        Already activated?{' '}
        <Link href="/login" className="text-indigo underline underline-offset-2">
          Sign in with your email
        </Link>
      </p>
    </div>
  );
}
