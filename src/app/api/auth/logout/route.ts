import type { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonOk } from '@/lib/api';
import { authFailure, readAuthRequest } from '@/lib/auth/server';
import { getServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Ends this browser's session and clears its cookies. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const input = await readAuthRequest(request, 'logout', z.object({}), {
    limit: 60,
    windowMs: 60 * 1000,
  });
  if (!input.ok) return input.response;

  const supabase = await getServerClient();
  const result = await supabase?.auth.signOut({ scope: 'local' });
  if (result?.error) return authFailure(request, 'logout', result.error);
  return jsonOk();
}
