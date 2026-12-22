'use client';

/**
 * Last-resort error page (replaces the root layout when rendering itself
 * fails). Self-contained on purpose: no app CSS/components are assumed.
 * Shows only a clean message; technical detail stays server-side.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#fdfaf6',
          color: '#4a423d',
          fontFamily: 'Georgia, "Times New Roman", serif',
          textAlign: 'center',
          padding: '24px',
        }}
      >
        <div>
          <p
            style={{
              letterSpacing: '0.2em',
              fontSize: 12,
              color: '#a98751',
              textTransform: 'uppercase',
            }}
          >
            Roli Makeover &amp; Beauty Salon
          </p>
          <h1 style={{ fontSize: 30, margin: '12px 0 8px' }}>Something went wrong</h1>
          <p
            style={{
              fontFamily: 'system-ui, sans-serif',
              fontSize: 14,
              lineHeight: 1.6,
              color: '#6f655e',
            }}
          >
            Something went wrong. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              padding: '12px 24px',
              borderRadius: 9999,
              border: 'none',
              background: '#d97a99',
              color: '#fff',
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
