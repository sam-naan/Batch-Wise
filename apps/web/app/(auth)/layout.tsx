import Link from 'next/link';
import { Logo } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-md items-center px-4 pt-8">
        <Link href="/login" aria-label="Batch Wise home">
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-4 py-8">
        {children}
      </main>
      <footer className="mx-auto w-full max-w-md px-4 pb-8 text-sm text-muted">
        Verified students only. Batch Wise never asks for your college portal password.{' '}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
