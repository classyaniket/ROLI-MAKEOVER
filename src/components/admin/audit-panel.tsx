'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-client';
import { formatDate } from '@/lib/format';
import { FeedbackBar, PanelSection, AdminEmpty, type Feedback } from '@/components/admin/ui';

interface AuditEntry {
  id: string;
  admin_email: string | null;
  admin_phone: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

/** Read-only audit trail of admin content changes and moderation actions. */
export function AuditPanel() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    adminApi<{ entries: AuditEntry[] }>('/api/admin/audit')
      .then((data) => setEntries(data.entries))
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Audit log</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Recent sensitive admin actions — settings changes, content edits, moderation and bookings
          status updates.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection title="Activity" description="Newest first · last 200 entries">
        {loading ? (
          <p className="text-sm text-ink-faint">Loading…</p>
        ) : entries.length === 0 ? (
          <AdminEmpty text="No admin activity recorded yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/70 text-xs uppercase tracking-wider text-ink-faint">
                  <th scope="col" className="py-2 pr-4">
                    When
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Admin
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Action
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Entity
                  </th>
                  <th scope="col" className="py-2">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-white/40 text-ink-soft">
                    <td className="whitespace-nowrap py-2.5 pr-4 text-xs">
                      {formatDate(entry.created_at)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4 text-xs">
                      {entry.admin_email ?? entry.admin_phone ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-ink">
                        {entry.action}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-xs">{entry.entity}</td>
                    <td
                      className="max-w-xs truncate py-2.5 text-xs"
                      title={JSON.stringify(entry.details)}
                    >
                      {Object.keys(entry.details).length > 0 ? JSON.stringify(entry.details) : '—'}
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
