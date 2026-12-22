'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-client';
import { formatDate } from '@/lib/format';
import { FeedbackBar, PanelSection, AdminEmpty, type Feedback } from '@/components/admin/ui';

interface ErrorLogEntry {
  id: string;
  created_at: string;
  category: string;
  level: string;
  message: string;
  path: string | null;
  method: string | null;
  status_code: number | null;
  details: Record<string, unknown>;
}

const CATEGORY_LABELS: Record<string, string> = {
  frontend: 'Website',
  api: 'API',
  auth: 'Sign-in',
  database: 'Database',
  admin: 'Admin action',
  server: 'Server',
};

/**
 * Admin-only view of the centralized error log (latest 200). Technical
 * detail lives HERE — never on visitor-facing pages. Access is enforced
 * server-side by requireAdmin() on /api/admin/error-logs plus RLS.
 */
export function ErrorLogPanel() {
  const [logs, setLogs] = useState<ErrorLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    adminApi<{ logs: ErrorLogEntry[] }>('/api/admin/error-logs')
      .then((data) => setLogs(data.logs))
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Error log</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Technical issues captured across the website, sign-in, APIs and database — visible only to
          authorised admins. Visitors never see these details.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection title="Recent errors" description="Newest first · last 200 entries">
        {loading ? (
          <p className="text-sm text-ink-faint">Loading…</p>
        ) : logs.length === 0 ? (
          <AdminEmpty text="No errors have been recorded yet. Everything looks quiet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/70 text-xs uppercase tracking-wider text-ink-faint">
                  <th scope="col" className="py-2 pr-4">
                    When
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Type
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Message
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Where
                  </th>
                  <th scope="col" className="py-2">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id} className="border-b border-white/40 align-top text-ink-soft">
                    <td className="whitespace-nowrap py-2.5 pr-4 text-xs">
                      {formatDate(entry.created_at)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4">
                      <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-ink">
                        {CATEGORY_LABELS[entry.category] ?? entry.category}
                      </span>
                    </td>
                    <td className="max-w-sm py-2.5 pr-4 text-xs">{entry.message}</td>
                    <td className="whitespace-nowrap py-2.5 pr-4 text-xs">
                      {entry.method ? `${entry.method} ` : ''}
                      {entry.path ?? '—'}
                      {entry.status_code ? ` · ${entry.status_code}` : ''}
                    </td>
                    <td
                      className="max-w-xs truncate py-2.5 text-xs"
                      title={JSON.stringify(entry.details)}
                    >
                      {Object.keys(entry.details ?? {}).length > 0
                        ? JSON.stringify(entry.details)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelSection>
    </div>
  );
}
