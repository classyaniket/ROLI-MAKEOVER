import type { NextResponse } from 'next/server';
import { jsonOk } from '@/lib/api';
import { logDbError } from '@/lib/errors';
import { getServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** The logged-in customer's own display name (prefills the booking form). */
export async function GET(): Promise<NextResponse> {
  const supabase = await getServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return jsonOk({ displayName: null });

  const { data, error } = await supabase
    .from('customer_profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle();
  if (error) await logDbError('own profile read failed', error, { path: '/api/account/profile' });
  return jsonOk({ displayName: data?.display_name ?? null });
}
