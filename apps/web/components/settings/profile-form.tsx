'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Upload } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, FormError, Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';
import { clearViewerCache } from '@/lib/viewer-cache';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function ProfileForm({
  id,
  displayName,
  bio,
  showRollNo,
  rollNo,
  avatarPath,
}: {
  id: string;
  displayName: string;
  bio: string;
  showRollNo: boolean;
  rollNo: string;
  avatarPath: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(displayName);
  const [about, setAbout] = useState(bio);
  const [showRoll, setShowRoll] = useState(showRollNo);
  const [avatar, setAvatar] = useState(avatarPath);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: updateError } = await createClient()
      .from('profiles')
      .update({ display_name: name.trim(), bio: about.trim() || null, show_roll_no: showRoll })
      .eq('id', id);
    setPending(false);
    if (updateError) return setError(updateError.message);
    toast('Profile saved.');
    clearViewerCache();
    router.refresh();
  }

  async function upload(file: File) {
    if (!AVATAR_TYPES.includes(file.type)) return toast('Use a PNG, JPG or WebP image.', 'error');
    if (file.size > MAX_AVATAR_BYTES) return toast('Images must be under 2 MB.', 'error');
    setUploading(true);
    const supabase = createClient();
    const ext = file.type.split('/')[1]!.replace('jpeg', 'jpg');
    const path = `${id}/avatar-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type });
    if (!uploadError) {
      await supabase.from('profiles').update({ avatar_path: path }).eq('id', id);
      if (avatar) await supabase.storage.from('avatars').remove([avatar]);
      setAvatar(path);
      clearViewerCache();
      router.refresh();
    } else {
      toast(uploadError.message, 'error');
    }
    setUploading(false);
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <FormError message={error} />
      <div className="flex items-center gap-4">
        <Avatar id={id} name={name || '?'} path={avatar} size={64} />
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-sm font-bold hover:bg-surface-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">
          <Upload className="size-4" aria-hidden />
          {uploading ? 'Uploading…' : 'Change photo'}
          <input
            type="file"
            accept={AVATAR_TYPES.join(',')}
            className="sr-only"
            disabled={uploading}
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
      </div>
      <Field label="Display name" htmlFor="display_name">
        <Input id="display_name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Bio" htmlFor="bio" hint={`${about.length}/280 · What you can help juniors with.`}>
        <Textarea id="bio" maxLength={280} value={about} onChange={(e) => setAbout(e.target.value)} className="min-h-20" />
      </Field>
      <Checkbox
        checked={showRoll}
        onChange={(e) => setShowRoll(e.target.checked)}
        label={`Show my USN (${rollNo}) on my profile`}
        hint="Off by default. Only students of your college can see profiles."
      />
      <div className="flex justify-end">
        <Button type="submit" loading={pending} disabled={!name.trim()}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
