import { env } from '@/lib/env';
import { avatarHue, initials } from '@/lib/format';
import { cn } from './cn';

export function avatarUrl(path: string | null | undefined): string | null {
  return path ? `${env.supabaseUrl}/storage/v1/object/public/avatars/${path}` : null;
}

export function Avatar({
  id,
  name,
  path,
  size = 36,
  className,
}: {
  id: string;
  name: string;
  path?: string | null;
  size?: number;
  className?: string;
}) {
  const url = avatarUrl(path);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- small user avatars served from Supabase Storage
    return <img src={url} alt="" width={size} height={size} className={cn('shrink-0 rounded-full object-cover', className)} style={style} />;
  }
  const hue = avatarHue(id);
  return (
    <span
      aria-hidden
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', className)}
      style={{ ...style, background: `hsl(${hue} 55% 88%)`, color: `hsl(${hue} 45% 26%)` }}
    >
      {initials(name)}
    </span>
  );
}

export function AnonymousAvatar({ size = 36 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-line bg-surface-2 font-bold text-muted"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      ?
    </span>
  );
}
