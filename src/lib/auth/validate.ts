import type { ZodType } from 'zod';
import { firstZodError } from '@/lib/validation';

/**
 * Runs a Zod schema and returns either parsed data or ONE friendly,
 * visitor-safe message (never raw schema/technical detail).
 */
export function validateAuthForm<T>(
  schema: ZodType<T>,
  values: unknown,
): { ok: true; data: T } | { ok: false; message: string } {
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { ok: false, message: firstZodError(parsed.error) };
  return { ok: true, data: parsed.data };
}
