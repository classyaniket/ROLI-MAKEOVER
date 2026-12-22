import { getServiceClient } from '@/lib/supabase/admin';
import { logError } from '@/lib/errors';

export interface AdminAuditEntry {
  adminUserId: string;
  adminEmail: string;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Append an entry to `admin_audit_log`. Never throws — auditing must not
 * break the admin action itself — failures go to the error log instead.
 * Customer PII must not be placed in `details`.
 */
export async function logAdminAction(entry: AdminAuditEntry): Promise<void> {
  try {
    const svc = getServiceClient();
    if (!svc) {
      console.warn('[audit] skipped: service role client unavailable');
      return;
    }

    const { error } = await svc.from('admin_audit_log').insert({
      admin_user_id: entry.adminUserId,
      admin_email: entry.adminEmail,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId ?? null,
      details: entry.details ?? {},
    });

    if (error) {
      console.warn('[audit] insert failed:', error.message);
      await logError({
        category: 'admin',
        message: `Audit insert failed for ${entry.action} on ${entry.entity}`,
        details: { action: entry.action, entity: entry.entity },
      });
    }
  } catch {
    // Auditing must never break the action it records.
  }
}
