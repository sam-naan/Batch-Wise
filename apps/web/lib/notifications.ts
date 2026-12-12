import { REPORT_REASON_LABELS } from '@/lib/constants';

type Payload = Record<string, unknown>;

/** Human copy and link for each notification type (plain, senior-to-junior tone). */
export function notificationText(type: string, payload: Payload): { title: string; href: string } {
  const q = typeof payload.question_id === 'number' ? `/q/${payload.question_id}` : '/';
  const title = typeof payload.title === 'string' ? payload.title : 'a question';
  const points = typeof payload.points === 'number' ? payload.points : 0;
  switch (type) {
    case 'routed_question':
      return { title: `A junior asked something you can help with: “${title}”`, href: q };
    case 'new_answer':
      return { title: `New answer on your question “${title}”`, href: `${q}#answer-${payload.answer_id ?? ''}` };
    case 'accepted':
      return {
        title: points > 0 ? `Your answer was accepted (+${points})` : 'Your answer was accepted',
        href: `${q}#answer-${payload.answer_id ?? ''}`,
      };
    case 'faculty_verified':
      return { title: `Faculty verified your answer (+${points})`, href: `${q}#answer-${payload.answer_id ?? ''}` };
    case 'connection_request':
      return { title: `${typeof payload.name === 'string' ? payload.name : 'Someone'} wants to connect with you`, href: '/network' };
    case 'connection_accepted':
      return {
        title: `${typeof payload.name === 'string' ? payload.name : 'Someone'} accepted your connection request`,
        href: typeof payload.profile_id === 'string' ? `/profile/${payload.profile_id}` : '/network',
      };
    case 'report_update':
      return {
        title: payload.status === 'actioned' ? 'A moderator acted on your report. Thank you.' : 'A moderator reviewed your report.',
        href: '/notifications',
      };
    case 'urgent_report':
      return { title: 'Urgent: a ragging or harassment report needs review', href: '/moderation' };
    case 'reciprocity_flag':
      return { title: 'Possible point trading flagged for review', href: '/moderation' };
    case 'warning':
      return { title: 'A moderator sent you a warning about a post', href: '/notifications' };
    case 'account_restricted':
      return {
        title: payload.action === 'unrestrict' ? 'Your posting restriction was lifted' : 'Your account has been restricted from posting',
        href: '/notifications',
      };
    default:
      return { title: REPORT_REASON_LABELS[type] ?? 'You have a new notification', href: '/notifications' };
  }
}
