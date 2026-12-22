import type { NextRequest, NextResponse } from 'next/server';
import { jsonOk } from '@/lib/api';
import { authFailure, authUnavailable, readAuthRequest } from '@/lib/auth/server';
import { logAuthError } from '@/lib/errors';
import { getEmailAuthClient } from '@/lib/supabase/email-auth';
import { getServerClient } from '@/lib/supabase/server';
import { resetPasswordRequestSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/**
 * Sets a new password using the one-time tokens from the emailed link, then
 * ends EVERY session of that account so nobody stays logged in with the old one.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'reset', resetPasswordRequestSchema, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = getEmailAuthClient();
  if (!supabase) return authUnavailable(request, 'reset');

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: input.data.accessToken,
    refresh_token: input.data.refreshToken,
  });
  if (sessionError) return authFailure(request, 'reset', sessionError);

  const { error: updateError } = await supabase.auth.updateUser({ password: input.data.password });
  if (updateError) return authFailure(request, 'reset', updateError);

  // The password is already changed, so a failure here is logged, not shown.
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'global' });
  if (signOutError) await logAuthError('sign-out after password reset', signOutError);
  const browserSession = await getServerClient();
  await browserSession?.auth.signOut({ scope: 'local' });

  return jsonOk();
}
