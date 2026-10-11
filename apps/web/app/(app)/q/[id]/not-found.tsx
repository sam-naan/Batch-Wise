import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFound() {
  return (
    <EmptyState title="This question isn't available" action={<ButtonLink href="/">Back to questions</ButtonLink>}>
      It may have been deleted, or hidden while moderators review it.
    </EmptyState>
  );
}
