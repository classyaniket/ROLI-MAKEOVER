'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { normalizePhoneE164 } from '@/lib/phone';
import { CloseIcon, WhatsAppIcon, CheckIcon, AlertIcon, PhoneIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

export interface BookingPrefill {
  /** Exact service name carried from the "Book Now" button. */
  serviceName?: string;
  /** Displayed price at the time the button was rendered. */
  priceDisplay?: string;
  serviceId?: string;
}

interface ServiceOption {
  id: string;
  name: string;
  priceDisplay: string;
}

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  prefill?: BookingPrefill;
  contactPhone: string;
  businessName: string;
}

type Stage = 'form' | 'submitting' | 'success' | 'error';

interface SuccessState {
  whatsappUrl: string | null;
  whatsappConfigured: boolean;
}

const GENERAL_OPTION: ServiceOption = {
  id: '',
  name: 'General enquiry (no specific service)',
  priceDisplay: '—',
};

/**
 * Booking / enquiry modal.
 *
 * - Prefills the exact service name + displayed price from the Book Now button.
 * - Saves the request to the database first (a REQUEST — never a confirmation).
 * - Then opens WhatsApp with a prefilled message; the customer must tap Send.
 * - Works as a guest; signed-in customers get their details prefilled.
 */
export function BookingModal({
  open,
  onClose,
  prefill,
  contactPhone,
  businessName,
}: BookingModalProps) {
  const [stage, setStage] = useState<Stage>('form');
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredAt, setPreferredAt] = useState('');
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<SuccessState | null>(null);
  const [whatsappBlocked, setWhatsappBlocked] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const selected = services.find((s) => s.id === selectedId);
  const selectedService: ServiceOption =
    selected ??
    (prefill?.serviceId && prefill.serviceName
      ? {
          id: prefill.serviceId,
          name: prefill.serviceName,
          priceDisplay: prefill.priceDisplay ?? '—',
        }
      : GENERAL_OPTION);

  // Load services (for the select) + the signed-in customer's profile.
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    (async () => {
      const options: ServiceOption[] = [];
      if (prefill?.serviceId && prefill.serviceName) {
        options.push({
          id: prefill.serviceId,
          name: prefill.serviceName,
          priceDisplay: prefill.priceDisplay ?? '—',
        });
      }
      try {
        const res = await fetch('/api/services');
        if (res.ok) {
          const data = (await res.json()) as { services: ServiceOption[] };
          for (const s of data.services ?? []) {
            if (!options.some((o) => o.id === s.id)) options.push(s);
          }
        }
      } catch {
        // Offline / not configured — prefill-only is still fine.
      }
      if (!cancelled) {
        setServices([GENERAL_OPTION, ...options]);
        setSelectedId(prefill?.serviceId ?? '');
      }
    })();

    // Optional customer sign-in prefill.
    (async () => {
      try {
        const { getBrowserClient } = await import('@/lib/supabase/client');
        const supabase = getBrowserClient();
        if (!supabase) return;
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user?.id;
        if (!uid || !supabase) return;
        const { data: profile } = await supabase
          .from('customer_profiles')
          .select('display_name, phone_e164')
          .eq('id', uid)
          .maybeSingle();
        if (!cancelled && profile) {
          setName((n) => n || profile.display_name || '');
          setPhone((p) => p || profile.phone_e164 || '');
        }
      } catch {
        // Guest booking works regardless.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, prefill]);

  // Reset when reopened.
  useEffect(() => {
    if (open) {
      setStage('form');
      setError(null);
      setSuccess(null);
      setWhatsappBlocked(false);
      setConsent(false);
      setNote('');
      setPreferredAt('');
      setHoneypot('');
    }
  }, [open]);

  // Focus management + Esc to close.
  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => firstFieldRef.current?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [open, onClose]);

  const openWhatsApp = useCallback((url: string) => {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) setWhatsappBlocked(true);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    const normalizedPhone = normalizePhoneE164(phone);
    if (!normalizedPhone) {
      setError('Please enter a valid phone number — with or without +91, e.g. 98765 43210.');
      return;
    }
    if (!consent) {
      setError('Please agree to the privacy notice to continue.');
      return;
    }

    setStage('submitting');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name.trim(),
          customerPhone: normalizedPhone,
          serviceId: selectedService.id || undefined,
          preferredAt: preferredAt.trim() || undefined,
          message: note.trim() || undefined,
          consent: true,
          website: honeypot,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        whatsapp?: { configured: boolean; url: string | null };
      };

      if (!res.ok || !data.ok) {
        setStage('error');
        setError(data.error ?? 'We could not save your request. Please try again or call us.');
        return;
      }

      const whatsappUrl = data.whatsapp?.url ?? null;
      setSuccess({
        whatsappUrl,
        whatsappConfigured: Boolean(data.whatsapp?.configured),
      });
      setStage('success');
      if (whatsappUrl) {
        // Opens a NEW TAB with the message prefilled — nothing is sent until
        // the customer taps WhatsApp's Send button.
        window.setTimeout(() => openWhatsApp(whatsappUrl), 150);
      }
    } catch {
      setStage('error');
      setError('Network error — your request was not sent. Please try again.');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/25 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="glass-strong max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-b-none sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/70 px-6 pb-4 pt-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-champagne-600">
              Booking request
            </p>
            <h2 id="booking-modal-title" className="mt-1 font-serif text-2xl text-ink">
              {stage === 'success' ? 'Request received' : `Book at ${businessName}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink-soft transition hover:bg-white/80 hover:text-ink"
            aria-label="Close booking form"
          >
            <CloseIcon />
          </button>
        </div>

        {stage === 'success' && success ? (
          <div className="px-6 py-6">
            <div className="flex items-start gap-3 rounded-xl border border-champagne-200 bg-champagne-100/70 p-4">
              <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-champagne-600" />
              <div className="text-sm leading-relaxed text-ink">
                <p className="font-medium">Your request has been saved.</p>
                <p className="mt-1 text-ink-soft">
                  This is a <strong>request, not a confirmation</strong>. The salon will contact you
                  to confirm availability.
                </p>
              </div>
            </div>

            {success.whatsappUrl ? (
              <div className="mt-5">
                <p className="text-sm font-medium text-ink">Continue to WhatsApp</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  We opened WhatsApp with your details filled in.{' '}
                  <strong>Tap the Send button in WhatsApp</strong> to share them — the message is
                  not sent automatically.
                </p>
                <button
                  type="button"
                  onClick={() => openWhatsApp(success.whatsappUrl!)}
                  className="btn-primary mt-4 w-full bg-[#25D366] hover:brightness-105"
                >
                  <WhatsAppIcon />
                  Open WhatsApp
                </button>
                <a
                  href={success.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-center text-xs text-ink-faint underline-offset-2 hover:text-ink-soft hover:underline"
                >
                  Button blocked? Open WhatsApp in a new tab
                </a>
                {whatsappBlocked && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-soft">
                    <AlertIcon className="h-3.5 w-3.5 shrink-0 mt-px text-blush-500" />
                    Your browser blocked the new tab — use the link above.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-white/80 bg-white/60 p-4 text-sm leading-relaxed text-ink-soft">
                <p className="font-medium text-ink">WhatsApp booking is not set up yet.</p>
                <p className="mt-1">
                  Your request is safely saved. Please contact the salon directly to confirm:
                </p>
                {contactPhone && (
                  <a
                    href={`tel:${contactPhone.replace(/\D/g, '')}`}
                    className="mt-2 inline-flex items-center gap-1.5 font-medium text-champagne-600 hover:underline"
                  >
                    <PhoneIcon className="h-4 w-4" />
                    {contactPhone}
                  </a>
                )}
              </div>
            )}

            <button type="button" onClick={onClose} className="btn-secondary mt-5 w-full">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="px-6 py-5">
            {/* Selected service — prefilled from the Book Now button */}
            <div className="rounded-xl border border-white/80 bg-white/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-faint">
                Selected service
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <label htmlFor="booking-service" className="sr-only">
                  Service
                </label>
                <select
                  id="booking-service"
                  className="input flex-1 border-0 bg-transparent px-0 py-0 font-medium text-ink shadow-none focus:bg-transparent"
                  value={selectedService.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  disabled={services.length <= 1}
                >
                  {(services.length > 0 ? services : [GENERAL_OPTION]).map((s) => (
                    <option key={s.id || 'general'} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  {services.length === 0 && prefill?.serviceId && prefill.serviceName && (
                    <option value={prefill.serviceId}>{prefill.serviceName}</option>
                  )}
                </select>
                <span className="shrink-0 font-serif text-lg text-champagne-600">
                  {selectedService.priceDisplay}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-faint">
                Price shown is the current displayed price and is recorded with your request.
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="booking-name" className="label">
                  Your name *
                </label>
                <input
                  id="booking-name"
                  ref={firstFieldRef}
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  required
                />
              </div>
              <div>
                <label htmlFor="booking-phone" className="label">
                  Phone number *
                </label>
                <input
                  id="booking-phone"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  maxLength={20}
                  required
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="booking-preferred" className="label">
                Preferred date / time <span className="normal-case text-ink-faint">(optional)</span>
              </label>
              <input
                id="booking-preferred"
                className="input"
                value={preferredAt}
                onChange={(e) => setPreferredAt(e.target.value)}
                placeholder="e.g. Saturday afternoon"
                maxLength={80}
              />
            </div>

            <div className="mt-4">
              <label htmlFor="booking-note" className="label">
                Note <span className="normal-case text-ink-faint">(optional)</span>
              </label>
              <textarea
                id="booking-note"
                className="input min-h-[84px] resize-y"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything the salon should know"
                maxLength={1000}
              />
            </div>

            {/* Honeypot — invisible to humans */}
            <div
              className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
              aria-hidden="true"
            >
              <label htmlFor="booking-website">Website</label>
              <input
                id="booking-website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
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
                I agree that {businessName} may use my name, phone number and this request to
                respond to my booking/enquiry. See our{' '}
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

            {error && (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
              >
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={stage === 'submitting'}
              className={cn('btn-primary mt-5 w-full', stage === 'submitting' && 'opacity-70')}
            >
              {stage === 'submitting' ? 'Submitting…' : 'Submit booking request'}
            </button>

            <p className="mt-3 text-center text-xs text-ink-faint">
              Submitting sends a request only — your booking is confirmed when the salon replies.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
