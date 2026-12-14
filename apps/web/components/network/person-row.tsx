import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { BatchChip } from '@/components/ui/chip';

/** One person in a list: avatar, name, batch and branch, with an action slot on the right. */
export function PersonRow({
  id,
  name,
  joinYear,
  role,
  avatarPath,
  branch,
  children,
}: {
  id: string;
  name: string;
  joinYear: number;
  role: string;
  avatarPath: string | null;
  branch?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3">
      <Link href={`/profile/${id}`} className="flex min-w-0 basis-full items-center gap-3 hover:underline sm:flex-1 sm:basis-0">
        <Avatar id={id} name={name} path={avatarPath} size={44} />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <BatchChip joinYear={joinYear} alumni={role === 'alumni'} />
            {branch ? <span className="truncate">{branch}</span> : null}
          </span>
        </span>
      </Link>
      {children}
    </li>
  );
}
