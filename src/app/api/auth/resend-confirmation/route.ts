import type { NextRequest, NextResponse } from 'next/server';
import { jsonOk } from '@/lib/api';
import { normalizeEmail } from '@/lib/auth/email';
import { absoluteUrl, authFailure, authUnavailable, readAuthRequest } from '@/lib/auth/server';
import { getEmailAuthClient } from '@/lib/supabase/email-auth';
import { forgotPasswordSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Sends the email-confirmation link again. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'resend', forgotPasswordSchema, {
    limit: 6,
    windowMs: 60 * 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = getEmailAuthClient();
  if (!supabase) return authUnavailable(request, 'resend');

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizeEmail(input.data.email),
    options: { emailRedirectTo: absoluteUrl(request, '/auth/confirm') },
  });
  if (error) return authFailure(request, 'resend', error);
  return jsonOk();
}
