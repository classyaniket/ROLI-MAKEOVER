'use client';

import { useEffect, useRef, useState } from 'react';
import { adminApi, uploadImage } from '@/lib/admin-client';
import { storagePublicUrl } from '@/lib/data';
import { FeedbackBar, PanelSection, type Feedback } from '@/components/admin/ui';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB — mirrors the server-side rule

interface MediaSlotProps {
  label: string;
  description: string;
  settingKey: 'hero_image_path' | 'logo_path' | 'artist_image_path';
  uploadScope: 'hero' | 'logo' | 'artist';
  currentPath: string;
  aspectClass: string;
  fallbackNote: string;
  onSaved: (path: string) => void;
  onError: (message: string) => void;
  /** Portrait-only crop/position controls (stored as settings). */
  positionControls?: {
    position: string;
    zoom: string;
    onSaved: (position: string, zoom: string) => void;
  };
}

function parsePosition(value: string): { x: number; y: number } {
  const match = /^(\d{1,3}(?:\.\d+)?)% (\d{1,3}(?:\.\d+)?)%$/.exec(value.trim());
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 50, y: 20 };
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
  onError,
  positionControls,
}: MediaSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // Preview-before-save: a chosen file is staged locally until the admin confirms.
  const [pending, setPending] = useState<{ file: File; url: string } | null>(null);

  const start = positionControls ? parsePosition(positionControls.position) : null;
  const [posX, setPosX] = useState(start?.x ?? 50);
  const [posY, setPosY] = useState(start?.y ?? 20);
  const [zoom, setZoom] = useState(() => {
    const n = Number.parseFloat(positionControls?.zoom ?? '1');
    return Number.isFinite(n) ? Math.min(1.6, Math.max(1, n)) : 1;
  });

  useEffect(() => {
    if (!positionControls) return;
    const p = parsePosition(positionControls.position);
    setPosX(p.x);
    setPosY(p.y);
    const n = Number.parseFloat(positionControls.zoom);
    setZoom(Number.isFinite(n) ? Math.min(1.6, Math.max(1, n)) : 1);
  }, [positionControls?.position, positionControls?.zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      if (pending) URL.revokeObjectURL(pending.url);
    },
    [pending],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onError('Please choose a JPEG, PNG or WebP image.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      onError('That image is larger than 5 MB. Please choose a smaller file.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (pending) URL.revokeObjectURL(pending.url);
    setPending({ file, url: URL.createObjectURL(file) });
  };

  const confirmSave = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const { path } = await uploadImage(uploadScope, pending.file);
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ [settingKey]: path }),
      });
      URL.revokeObjectURL(pending.url);
      setPending(null);
      onSaved(path);
    } catch (err) {
      onError((err as Error).message || 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const cancelPending = () => {
    if (pending) URL.revokeObjectURL(pending.url);
    setPending(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const reset = async () => {
    setBusy(true);
    try {
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ [settingKey]: '' }),
      });
      onSaved('');
    } catch (err) {
      onError((err as Error).message || 'Could not reset the image.');
    } finally {
      setBusy(false);
    }
  };

  const savedSrc = currentPath ? storagePublicUrl(currentPath) : '';
  const shownSrc = pending ? pending.url : savedSrc;

  const savePosition = async () => {
    if (!positionControls) return;
    setBusy(true);
    try {
      const position = `${posX}% ${posY}%`;
      const zoomValue = String(zoom);
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          artist_image_position: position,
          artist_image_zoom: zoomValue,
        }),
      });
      positionControls.onSaved(position, zoomValue);
    } catch (err) {
      onError((err as Error).message || 'Could not save the position.');
    } finally {
      setBusy(false);
    }
  };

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
            accept={ACCEPTED_TYPES.join(',')}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) pick(file);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="btn-secondary !px-4 !py-2 text-xs"
          >
            {pending ? 'Choose another' : savedSrc ? 'Replace' : 'Upload'}
          </button>
          {savedSrc && !pending && (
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
        className={`mt-3 ${aspectClass} relative overflow-hidden rounded-xl bg-gradient-to-br from-blush-50 to-champagne-100`}
      >
        {shownSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shownSrc}
            alt=""
            className="h-full w-full object-cover"
            style={
              positionControls
                ? {
                    objectPosition: `${posX}% ${posY}%`,
                    transform: `scale(${zoom})`,
                  }
                : undefined
            }
          />
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-center text-xs text-ink-faint">
            {fallbackNote}
          </div>
        )}
        {pending && (
          <span className="absolute left-2 top-2 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white backdrop-blur">
            Preview · not saved yet
          </span>
        )}
      </div>

      {pending && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={confirmSave}
            className="btn-primary !py-2 text-xs"
          >
            {busy ? 'Uploading…' : 'Save image'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={cancelPending}
            className="btn-ghost !py-2 text-xs"
          >
            Cancel
          </button>
        </div>
      )}

      {positionControls && (
        <div className="mt-4 space-y-3 border-t border-white/70 pt-3">
          <p className="label !mb-0">Crop &amp; position</p>
          <div>
            <label
              htmlFor={`pos-x-${settingKey}`}
              className="flex items-center justify-between text-xs text-ink-soft"
            >
              Horizontal focus <span>{Math.round(posX)}%</span>
            </label>
            <input
              id={`pos-x-${settingKey}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              className="mt-1 w-full accent-champagne-500"
            />
          </div>
          <div>
            <label
              htmlFor={`pos-y-${settingKey}`}
              className="flex items-center justify-between text-xs text-ink-soft"
            >
              Vertical focus <span>{Math.round(posY)}%</span>
            </label>
            <input
              id={`pos-y-${settingKey}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={posY}
              onChange={(e) => setPosY(Number(e.target.value))}
              className="mt-1 w-full accent-champagne-500"
            />
          </div>
          <div>
            <label
              htmlFor={`pos-zoom-${settingKey}`}
              className="flex items-center justify-between text-xs text-ink-soft"
            >
              Zoom <span>{zoom.toFixed(2)}×</span>
            </label>
            <input
              id={`pos-zoom-${settingKey}`}
              type="range"
              min={100}
              max={160}
              step={5}
              value={Math.round(zoom * 100)}
              onChange={(e) => setZoom(Number(e.target.value) / 100)}
              className="mt-1 w-full accent-champagne-500"
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={savePosition}
            className="btn-secondary !py-2 text-xs"
          >
            {busy ? 'Saving…' : 'Save position'}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Replaceable imagery: hero, logo and artist portrait. All uploads are
 * admin-authenticated, type/size validated server-side (mirrored here for
 * instant feedback), staged as a preview before publishing, and stored in the
 * public media bucket; empty values fall back to designed placeholders.
 */
export function MediaPanel({
  heroPath,
  logoPath,
  artistPath,
  artistPosition,
  artistZoom,
}: {
  heroPath: string;
  logoPath: string;
  artistPath: string;
  artistPosition: string;
  artistZoom: string;
}) {
  const [paths, setPaths] = useState({ hero: heroPath, logo: logoPath, artist: artistPath });
  const [position, setPosition] = useState({ value: artistPosition, zoom: artistZoom });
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
          Replace the hero image, salon logo and artist portrait. JPEG, PNG or WebP up to 5 MB — you
          always preview a change before it is published.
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
            onError={(text) => setFeedback({ kind: 'error', text })}
          />
          <MediaSlot
            label="Logo"
            description="Shown in header and footer (square works best)"
            settingKey="logo_path"
            uploadScope="logo"
            currentPath={paths.logo}
            aspectClass="aspect-square"
            fallbackNote="Using the generated RM monogram until you upload a logo."
            onSaved={save('logo')}
            onError={(text) => setFeedback({ kind: 'error', text })}
          />
          <MediaSlot
            label="Artist portrait"
            description="Real photo of Roli — hero arch + About page"
            settingKey="artist_image_path"
            uploadScope="artist"
            currentPath={paths.artist}
            aspectClass="aspect-[4/5]"
            fallbackNote="No portrait set — the hero shows the polished monogram placeholder instead."
            onSaved={save('artist')}
            onError={(text) => setFeedback({ kind: 'error', text })}
            positionControls={{
              position: position.value,
              zoom: position.zoom,
              onSaved: (value, zoom) => {
                setPosition({ value, zoom });
                setFeedback({ kind: 'success', text: 'Portrait position saved.' });
              },
            }}
          />
        </div>
      </PanelSection>
    </div>
  );
}
