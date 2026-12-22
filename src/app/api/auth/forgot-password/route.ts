import type { NextRequest, NextResponse } from 'next/server';
import { jsonOk } from '@/lib/api';
import { normalizeEmail } from '@/lib/auth/email';
import { absoluteUrl, authFailure, authUnavailable, readAuthRequest } from '@/lib/auth/server';
import { getEmailAuthClient } from '@/lib/supabase/email-auth';
import { forgotPasswordSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Emails a one-time reset link. Unknown addresses get the same answer. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'forgot', forgotPasswordSchema, {
    limit: 6,
    windowMs: 60 * 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = getEmailAuthClient();
  if (!supabase) return authUnavailable(request, 'forgot');

  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(input.data.email), {
    redirectTo: absoluteUrl(request, '/auth/reset-password'),
  });
  if (error) return authFailure(request, 'forgot', error);
  return jsonOk();
}
