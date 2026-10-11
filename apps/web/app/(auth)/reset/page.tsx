import type { Metadata } from 'next';
import Link from 'next/link';
import { OtpFlow } from '@/components/auth/otp-flow';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Reset password' };

export default function ResetPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Reset your password</h1>
        <p className="mt-2 text-muted">We&apos;ll send a code to the college email on your account. Other devices will be signed out.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <OtpFlow mode="reset" />
      </Card>
      <p className="text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="text-indigo underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </div>
  );
}
