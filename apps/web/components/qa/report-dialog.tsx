'use client';

import { useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormError, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { ANTI_RAGGING_HELPLINE, REPORT_REASONS } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';

export function ReportButton({ targetType, targetId, compact }: { targetType: 'question' | 'answer' | 'opportunity' | 'profile'; targetId: string; compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>('');
  const [details, setDetails] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: rpcError } = await createClient().rpc('report_content', {
      p_target_type: targetType,
      p_target_id: targetId,
      p_reason: reason,
      p_details: details.trim() || undefined,
    });
    setPending(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    dialog.current?.close();
    setReason('');
    setDetails('');
    toast(reason === 'ragging_harassment' ? 'Reported. Moderators review these within 4 hours.' : 'Thanks. Moderators will review it.');
  }

  return (
    <>
      <Button variant="quiet" size="sm" icon={<Flag className="size-4" aria-hidden />} onClick={() => dialog.current?.showModal()}>
        {compact ? <span className="sr-only">Report</span> : 'Report'}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={`report-${targetType}-${targetId}`}
        className="m-auto w-[min(92vw,460px)] rounded-[var(--radius-card)] border border-line bg-surface p-0 text-ink shadow-[var(--shadow)] backdrop:bg-black/40"
      >
        <form onSubmit={submit} className="space-y-4 p-5">
          <h2 id={`report-${targetType}-${targetId}`} className="text-lg font-bold">
            Report this {targetType}
          </h2>
          <FormError message={error} />
          <fieldset className="space-y-1">
            <legend className="sr-only">Reason</legend>
            {REPORT_REASONS.map((r) => (
              <label key={r.value} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-2">
                <input
                  type="radio"
                  name="reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                  className="size-4 accent-[var(--indigo)]"
                  required
                />
                <span className={'urgent' in r ? 'font-bold' : ''}>{r.label}</span>
              </label>
            ))}
          </fieldset>
          <Textarea
            aria-label="Details (optional)"
            placeholder="Anything moderators should know (optional)"
            maxLength={1000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="min-h-20"
          />
          {reason === 'ragging_harassment' ? (
            <p className="rounded-[var(--radius-control)] bg-warn-soft px-3 py-2.5 text-sm text-warn">
              If you are in danger, call the national anti-ragging helpline{' '}
              <a href={`tel:${ANTI_RAGGING_HELPLINE.phone}`} className="font-bold underline">
                {ANTI_RAGGING_HELPLINE.phone}
              </a>{' '}
              (24×7, free) or visit{' '}
              <a href={ANTI_RAGGING_HELPLINE.site} target="_blank" rel="noopener noreferrer" className="underline">
                antiragging.in
              </a>
              .
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" loading={pending} disabled={!reason}>
              Send report
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
