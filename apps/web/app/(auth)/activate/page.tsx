import type { Metadata } from 'next';
import Link from 'next/link';
import { OtpFlow } from '@/components/auth/otp-flow';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Activate your account' };

export default function ActivatePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Activate your account</h1>
        <p className="mt-2 text-muted">
          Prove you are on your college roster with a code sent to your college email, then create a Batch Wise
          password. This is not your college portal password.
        </p>
      </div>
      <Card className="p-5 sm:p-6">
        <OtpFlow mode="activate" />
      </Card>
      <p className="text-sm text-muted">
        Already activated?{' '}
        <Link href="/login" className="text-indigo underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </div>
  );
}
