import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-lg px-4 py-16">
      <EmptyState title="Page not found" action={<ButtonLink href="/">Go home</ButtonLink>}>
        The link may be old, or the page was removed.
      </EmptyState>
    </main>
  );
}
