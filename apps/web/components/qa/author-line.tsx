import Link from 'next/link';
import { AnonymousAvatar, Avatar } from '@/components/ui/avatar';
import { BatchChip, Pill } from '@/components/ui/chip';
import type { AuthorSummary } from '@/lib/queries';

export function AuthorLine({
  author,
  anonymous,
  size = 28,
  suffix,
}: {
  author?: AuthorSummary | null;
  anonymous?: boolean;
  size?: number;
  suffix?: React.ReactNode;
}) {
  if (anonymous || !author) {
    return (
      <span className="inline-flex items-center gap-2 text-sm">
        <AnonymousAvatar size={size} />
        <span className="font-bold text-muted">{anonymous ? 'Anonymous junior' : 'Former student'}</span>
        {suffix}
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <Link href={`/profile/${author.id}`} className="inline-flex min-w-0 items-center gap-2 font-bold hover:underline">
        <Avatar id={author.id} name={author.display_name} path={author.avatar_path} size={size} />
        <span className="truncate">{author.display_name}</span>
      </Link>
      <BatchChip joinYear={author.join_year} alumni={author.role === 'alumni'} />
      {author.role === 'faculty' ? <Pill tone="good">Faculty</Pill> : null}
      {author.role === 'moderator' ? <Pill tone="indigo">Moderator</Pill> : null}
      {suffix}
    </span>
  );
}
