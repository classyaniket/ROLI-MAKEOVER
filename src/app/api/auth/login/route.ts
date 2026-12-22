import type { NextRequest, NextResponse } from 'next/server';
import { jsonOk } from '@/lib/api';
import { normalizeEmail } from '@/lib/auth/email';
import { authFailure, authUnavailable, readAuthRequest } from '@/lib/auth/server';
import { getServerClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Email + password login. The session is stored in httpOnly cookies. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'login', loginSchema, {
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = await getServerClient();
  if (!supabase) return authUnavailable(request, 'login');

  const { error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(input.data.email),
    password: input.data.password,
  });
  if (error) return authFailure(request, 'login', error);
  return jsonOk();
}
