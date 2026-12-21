'use client';

import { useRef, useState, type FormEvent } from 'react';
import { reviewFormSchema, firstZodError } from '@/lib/validation';
import { StarRating } from '@/components/star-rating';
import { AlertIcon, CheckIcon, ImageIcon } from '@/components/icons';

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

interface ReviewFormProps {
  businessName: string;
  /** Optional service list so reviewers can tag what they had done. */
  serviceNames?: string[];
}

/**
 * Guest review submission. Every review starts PENDING — nothing appears
 * publicly until an admin approves it. Multiple photos + explicit consent.
 */
export function ReviewForm({ businessName, serviceNames = [] }: ReviewFormProps) {
  const [displayName, setDisplayName] = useState('');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<'form' | 'submitting' | 'done'>('form');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const next = [...photos];
    for (const file of Array.from(files)) {
      if (next.length >= MAX_PHOTOS) {
        setError(`You can attach up to ${MAX_PHOTOS} photos.`);
        break;
      }
      if (!ACCEPTED.includes(file.type)) {
        setError('Photos must be JPEG, PNG or WebP.');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError('Each photo must be 2 MB or smaller.');
        continue;
      }
      next.push(file);
    }
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const removePhoto = (index: number) => {
    setPhotos((p) => p.filter((_, i) => i !== index));
    setPreviews((p) => {
      p.forEach((url, i) => {
        if (i === index) URL.revokeObjectURL(url);
      });
      return p.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = reviewFormSchema.safeParse({
      displayName,
      rating,
      feedback,
      serviceName: serviceName || undefined,
      consent,
      website: honeypot,
    });
    if (!parsed.success) {
      setError(firstZodError(parsed.error));
      return;
    }

    setStage('submitting');
    try {
      const form = new FormData();
      form.set('displayName', displayName.trim());
      form.set('rating', String(rating));
      form.set('feedback', feedback.trim());
      if (serviceName) form.set('serviceName', serviceName);
      form.set('consent', 'true');
      form.set('website', honeypot);
      photos.forEach((file) => form.append('photos', file));

      const res = await fetch('/api/reviews', { method: 'POST', body: form });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStage('form');
        setError(data.error ?? 'Could not submit your review. Please try again.');
        return;
      }
      setStage('done');
    } catch {
      setStage('form');
      setError('Network error — your review was not sent. Please try again.');
    }
  };

  if (stage === 'done') {
    return (
      <div className="glass p-6 text-center" role="status">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
          <CheckIcon />
        </div>
        <p className="font-serif text-xl text-ink">Thank you for your review!</p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
          Your review has been submitted and is waiting for approval. It will appear on the site
          once the salon team approves it.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="glass p-6">
      <h3 className="font-serif text-xl text-ink">Write a review</h3>
      <p className="mt-1 text-sm text-ink-soft">
        No account needed. New reviews are checked by the salon before they appear publicly.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="review-name" className="label">
            Display name *
          </label>
          <input
            id="review-name"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={60}
            required
            autoComplete="nickname"
          />
        </div>
        <div>
          <label htmlFor="review-service" className="label">
            Service <span className="normal-case text-ink-faint">(optional)</span>
          </label>
          <input
            id="review-service"
            className="input"
            list="review-services"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            maxLength={120}
            placeholder="e.g. the service you availed"
          />
          <datalist id="review-services">
            {serviceNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="mt-4">
        <span className="label" id="rating-label">
          Your rating *
        </span>
        <div aria-labelledby="rating-label">
          <StarRating value={rating} onChange={setRating} readOnly={false} label="Your rating" />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="review-feedback" className="label">
          Your feedback *
        </label>
        <textarea
          id="review-feedback"
          className="input min-h-[120px] resize-y"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          maxLength={2000}
          required
        />
      </div>

      <div className="mt-4">
        <span className="label">
          Photos <span className="normal-case text-ink-faint">(up to {MAX_PHOTOS}, optional)</span>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {previews.map((url, i) => (
            <div
              key={i}
              className="relative h-20 w-20 overflow-hidden rounded-xl border border-white/80"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Preview ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-0.5 top-0.5 rounded-full bg-ink/70 p-1 text-white"
              >
                <CloseMiniIcon />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-champagne-300 bg-white/50 text-xs text-ink-faint transition hover:bg-white"
            >
              <ImageIcon className="h-5 w-5" />
              Add
            </button>
          )}
          <input
            id="review-photos"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            multiple
            className="sr-only"
            onChange={(e) => {
              addPhotos(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <label className="mt-4 flex items-start gap-3 text-xs leading-relaxed text-ink-soft">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-champagne-300 accent-blush-500"
          required
        />
        <span>
          I consent to {businessName} storing this review and any attached photos for display on the
          website once approved. I can ask the salon to remove them at any time. See the{' '}
          <a
            href="/privacy"
            target="_blank"
            className="text-champagne-600 underline-offset-2 hover:underline"
          >
            privacy policy
          </a>
          .
        </span>
      </label>

      {/* Honeypot */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="review-website">Website</label>
        <input
          id="review-website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <button type="submit" disabled={stage === 'submitting'} className="btn-primary mt-5 w-full">
        {stage === 'submitting' ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

function CloseMiniIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
