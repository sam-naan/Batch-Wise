import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'quiet' | 'chrome';
type Size = 'sm' | 'md';

const variants: Record<Variant, string> = {
  primary: 'btn-key bg-accent text-accent-ink hover:brightness-[1.03]',
  secondary: 'bg-ink text-bg hover:-translate-y-px hover:opacity-90 active:scale-[.97]',
  ghost: 'border border-line bg-surface text-ink shadow-[inset_0_1px_0_var(--tile-hi),0_1px_0_var(--tile-edge)] hover:-translate-y-px hover:bg-surface-2 active:translate-y-0 active:scale-[.97]',
  destructive: 'bg-danger text-white hover:brightness-95 active:scale-[.97]',
  chrome: 'border border-white/15 bg-white/10 text-white hover:bg-white/20 active:scale-[.97]',
  quiet: 'text-muted hover:bg-surface-2 hover:text-ink active:scale-[.97]',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-[15px] gap-2 sm:h-10',
};

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center rounded-[var(--radius-control)] font-bold whitespace-nowrap transition-[transform,translate,scale,box-shadow,background-color,color,filter,opacity] duration-200 ease-[var(--ease-out)]',
    'disabled:cursor-not-allowed disabled:opacity-55',
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({ variant, size, loading, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode };

export function ButtonLink({ variant, size, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
