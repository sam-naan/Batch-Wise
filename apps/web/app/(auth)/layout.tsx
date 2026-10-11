import Link from 'next/link';
import { CollegeBrand } from '@/components/college-brand';
import { BlockField } from '@/components/auth/block-field';
import { Logo } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <BlockField />
      <header className="mx-auto w-full max-w-md px-4 pt-10">
        <Link href="/login" aria-label="Sign in">
          <CollegeBrand variant="hero" />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-4 py-8">
        {children}
      </main>
      <footer className="mx-auto flex w-full max-w-md flex-col items-center gap-2 px-4 pb-8 text-center text-sm text-muted">
        <span className="mark-hover inline-flex items-center gap-1.5">
          Powered by <Logo className="text-sm" size={22} />
        </span>
        <span>
          Verified students only. Batch Wise never asks for your college portal password.{' '}
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy
          </Link>
        </span>
      </footer>
    </div>
  );
}
