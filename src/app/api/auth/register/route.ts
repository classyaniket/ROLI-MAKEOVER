import type { NextRequest, NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { jsonError, jsonOk } from '@/lib/api';
import { normalizeEmail } from '@/lib/auth/email';
import { ACCOUNT_EXISTS_MESSAGE } from '@/lib/auth/messages';
import { absoluteUrl, authFailure, authUnavailable, readAuthRequest } from '@/lib/auth/server';
import { getEmailAuthClient } from '@/lib/supabase/email-auth';
import { registerSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/**
 * Signing up again with an email that was never confirmed does not create a
 * user: Supabase re-sends the confirmation and silently IGNORES the new
 * password. The only sign is a confirmation sent well after the account was
 * created (both timestamps come from the auth server, so no clock skew).
 */
function isEarlierUnconfirmedAccount(user: User): boolean {
  const created = Date.parse(user.created_at);
  const sent = Date.parse(user.confirmation_sent_at ?? '');
  return Number.isFinite(created) && Number.isFinite(sent) && sent - created > 10_000;
}

/**
 * Creates a customer account. The profile row comes from a database trigger,
 * and admin rights only ever come from the server-side allowlist.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'register', registerSchema, {
    limit: 8,
    windowMs: 60 * 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = getEmailAuthClient();
  if (!supabase) return authUnavailable(request, 'register');

  const { data, error } = await supabase.auth.signUp({
    email: normalizeEmail(input.data.email),
    password: input.data.password,
    options: {
      data: { full_name: input.data.fullName },
      emailRedirectTo: absoluteUrl(request, '/auth/confirm'),
    },
  });
  if (error) return authFailure(request, 'register', error);

  // Confirmed duplicate: Supabase answers with a placeholder without identities.
  if (!data.user || (data.user.identities?.length ?? 0) === 0) {
    return jsonError(ACCOUNT_EXISTS_MESSAGE, 409, { code: 'user_already_exists' });
  }
  if (isEarlierUnconfirmedAccount(data.user)) return jsonOk({ status: 'confirm_existing' });
  return jsonOk({ status: data.session ? 'created' : 'confirm_email' });
}
