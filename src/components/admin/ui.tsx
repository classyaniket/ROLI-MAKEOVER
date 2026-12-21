'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AlertIcon, CheckIcon, CloseIcon } from '@/components/icons';

export type Feedback = { kind: 'success' | 'error'; text: string } | null;

export function FeedbackBar({
  feedback,
  onDismiss,
}: {
  feedback: Feedback;
  onDismiss?: () => void;
}) {
  if (!feedback) return null;
  return (
    <div
      role={feedback.kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'mb-4 flex items-start justify-between gap-3 rounded-xl border p-3.5 text-sm',
        feedback.kind === 'success'
          ? 'border-champagne-200 bg-champagne-100/80 text-ink'
          : 'border-blush-200 bg-blush-100 text-blush-600',
      )}
    >
      <span className="flex items-start gap-2">
        {feedback.kind === 'success' ? (
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" />
        ) : (
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        {feedback.text}
      </span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="shrink-0">
          <CloseIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    new: 'bg-blush-100 text-blush-600',
    pending: 'bg-champagne-100 text-champagne-700',
    contacted: 'bg-champagne-100 text-champagne-700',
    approved: 'bg-emerald-50 text-emerald-700',
    accepted: 'bg-emerald-50 text-emerald-700',
    completed: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-rose-50 text-rose-600',
    declined: 'bg-rose-50 text-rose-600',
    hidden: 'bg-slate-100 text-slate-500',
  };
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
        styles[status] ?? 'bg-slate-100 text-slate-600',
      )}
    >
      {status}
    </span>
  );
}

/** Accessible confirmation dialog for destructive actions. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="glass-strong w-full max-w-sm p-6"
      >
        <h2 id="confirm-title" className="font-serif text-xl text-ink">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn-ghost !py-2.5" disabled={busy}>
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="btn !border-0 bg-rose-500 px-5 py-2.5 text-white hover:bg-rose-600"
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PanelSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="glass mb-6 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-ink">{title}</h2>
          {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminEmpty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-champagne-300 bg-white/40 px-4 py-8 text-center text-sm text-ink-faint">
      {text}
    </p>
  );
}
