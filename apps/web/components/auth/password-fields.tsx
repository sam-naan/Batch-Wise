'use client';

import { Field, Input } from '@/components/ui/field';

export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
  label = 'Create password',
}: {
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
  label?: string;
}) {
  const mismatch = confirm.length > 0 && confirm !== password;
  return (
    <>
      <Field label={label} htmlFor="new-password" hint="At least 10 characters. A short sentence works well.">
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          value={password}
          onChange={(e) => onPassword(e.target.value)}
        />
      </Field>
      <Field label="Confirm password" htmlFor="confirm-password" error={mismatch ? 'The passwords do not match.' : null}>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={mismatch || undefined}
          value={confirm}
          onChange={(e) => onConfirm(e.target.value)}
        />
      </Field>
    </>
  );
}

export function CodeField({ code, onCode, email }: { code: string; onCode: (value: string) => void; email: string }) {
  return (
    <Field label="6-digit code" htmlFor="code" hint={`Sent to ${email}. It expires in 10 minutes. Check spam too.`}>
      <Input
        id="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        autoFocus
        value={code}
        onChange={(e) => onCode(e.target.value.replace(/\D/g, ''))}
        className="font-mono text-lg tracking-[0.4em]"
      />
    </Field>
  );
}
