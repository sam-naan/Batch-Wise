import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <main id="main" className="mx-auto max-w-2xl space-y-5 px-4 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <h1 className="text-3xl font-extrabold">Privacy notice</h1>
      <p className="text-muted">Plain-language summary, written for the Digital Personal Data Protection Act, 2023.</p>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">What we collect</h2>
        <p>
          From your college roster: roll number, name, college email, department, joining year and status. From you: a
          password (stored hashed by Supabase Auth), an optional bio and photo, the subjects you list, and what you post.
          We do not collect phone numbers, Aadhaar or your college portal password.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Who sees what</h2>
        <p>
          Only verified students of your college can read posts. Your roll number is hidden unless you choose to show it.
          When you ask anonymously, other students never see who asked; moderators can, so they can act on ragging or
          harassment reports.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Where it is stored</h2>
        <p>Data is stored by Supabase in the Mumbai (ap-south-1) region. AI drafts send the question and earlier answers to Anthropic; nothing that identifies you is sent.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Your choices</h2>
        <p>
          You can edit your profile at any time. To export or delete your data, contact your college admin. On deletion
          your profile becomes &ldquo;Former student&rdquo;; your answers stay for juniors unless you ask for them to be
          removed too.
        </p>
      </section>
    </main>
  );
}
