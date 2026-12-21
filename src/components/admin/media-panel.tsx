'use client';

import { useRef, useState } from 'react';
import { adminApi, uploadImage } from '@/lib/admin-client';
import { storagePublicUrl } from '@/lib/data';
import { FeedbackBar, PanelSection, type Feedback } from '@/components/admin/ui';

interface MediaSlotProps {
  label: string;
  description: string;
  settingKey: 'hero_image_path' | 'logo_path' | 'artist_image_path';
  uploadScope: 'hero' | 'logo' | 'artist';
  currentPath: string;
  aspectClass: string;
  fallbackNote: string;
  onSaved: (path: string) => void;
}

function MediaSlot({
  label,
  description,
  settingKey,
  uploadScope,
  currentPath,
  aspectClass,
  fallbackNote,
  onSaved,
}: MediaSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const replace = async (file: File) => {
    setBusy(true);
    try {
      const { path } = await uploadImage(uploadScope, file);
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ [settingKey]: path }),
      });
      onSaved(path);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ [settingKey]: '' }),
      });
      onSaved('');
    } finally {
      setBusy(false);
    }
  };

  const src = currentPath ? storagePublicUrl(currentPath) : '';

  return (
    <div className="rounded-xl border border-white/70 bg-white/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-ink">{label}</p>
          <p className="mt-0.5 text-xs text-ink-soft">{description}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void replace(file);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="btn-secondary !px-4 !py-2 text-xs"
          >
            {busy ? 'Working…' : src ? 'Replace' : 'Upload'}
          </button>
          {src && (
            <button
              type="button"
              disabled={busy}
              onClick={reset}
              className="btn-ghost !px-3 !py-2 text-xs"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div
        className={`mt-3 ${aspectClass} overflow-hidden rounded-xl bg-gradient-to-br from-blush-50 to-champagne-100`}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-center text-xs text-ink-faint">
            {fallbackNote}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Replaceable imagery: hero, logo and artist portrait. All uploads are
 * admin-authenticated, validated server-side and stored in the public
 * media bucket; empty values fall back to local placeholders.
 */
export function MediaPanel({
  heroPath,
  logoPath,
  artistPath,
}: {
  heroPath: string;
  logoPath: string;
  artistPath: string;
}) {
  const [paths, setPaths] = useState({ hero: heroPath, logo: logoPath, artist: artistPath });
  const [feedback, setFeedback] = useState<Feedback>(null);

  const save = (slot: 'hero' | 'logo' | 'artist') => (path: string) => {
    setPaths((p) => ({ ...p, [slot]: path }));
    setFeedback({
      kind: 'success',
      text: path ? 'Image saved — it is live on the site.' : 'Reverted to the default placeholder.',
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Media</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Replace the hero image, salon logo and artist portrait. JPEG, PNG or WebP up to 5 MB.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection title="Site imagery" description="Changes appear immediately across the site.">
        <div className="grid gap-5 lg:grid-cols-3">
          <MediaSlot
            label="Hero image"
            description="Homepage hero background"
            settingKey="hero_image_path"
            uploadScope="hero"
            currentPath={paths.hero}
            aspectClass="aspect-video"
            fallbackNote="Using the local placeholder background until you upload one."
            onSaved={save('hero')}
          />
          <MediaSlot
            label="Logo"
            description="Shown in header and footer (square works best)"
            settingKey="logo_path"
            uploadScope="logo"
            currentPath={paths.logo}
            aspectClass="aspect-square"
            fallbackNote="Using the generated monogram until you upload a logo."
            onSaved={save('logo')}
          />
          <MediaSlot
            label="Artist portrait"
            description="About page portrait"
            settingKey="artist_image_path"
            uploadScope="artist"
            currentPath={paths.artist}
            aspectClass="aspect-[4/5]"
            fallbackNote="No portrait set — upload a real photo of the artist."
            onSaved={save('artist')}
          />
        </div>
      </PanelSection>
    </div>
  );
}
