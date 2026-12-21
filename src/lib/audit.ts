import { getServiceClient } from '@/lib/supabase/admin';

export interface AdminAuditEntry {
  adminUserId: string;
  adminPhone: string;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Append an entry to `admin_audit_log`. Never throws — auditing must not break
 * the admin action itself — but failures are surfaced via console for ops.
 * Customer PII must not be placed in `details`.
 */
export async function logAdminAction(entry: AdminAuditEntry): Promise<void> {
  const svc = getServiceClient();
  if (!svc) {
    console.warn('[audit] skipped: service role client unavailable');
    return;
  }

  const { error } = await svc.from('admin_audit_log').insert({
    admin_user_id: entry.adminUserId,
    admin_phone: entry.adminPhone,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId ?? null,
    details: entry.details ?? {},
  });

  if (error) {
    console.warn('[audit] insert failed:', error.message);
  }
}
