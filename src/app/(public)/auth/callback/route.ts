import { NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/server';
import { logAuthError } from '@/lib/errors';

/**
 * OAuth / email-confirmation callback.
 *
 * Supabase redirects here with a one-time ?code= (Google OAuth, email
 * verification, password-recovery links). We exchange it for a session
 * (httpOnly cookies via @supabase/ssr) and redirect to a same-site `next`
 * path. Failures are logged server-side and shown to the visitor as one
 * clean message — raw provider errors never reach the page.
 */

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return '/account/bookings';
  }
  return raw;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = safeNext(url.searchParams.get('next'));
  const loginUrl = new URL('/auth/login', url.origin);

  if (!code) {
    // Hash-token flows (older email links) are completed client-side by
    // supabase-js; pass reset links straight through to the reset page.
    if (next === '/auth/reset-password') return NextResponse.redirect(new URL(next, url.origin));
    loginUrl.searchParams.set('error', 'signin_failed');
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await getServerClient();
  if (!supabase) {
    loginUrl.searchParams.set('error', 'signin_failed');
    return NextResponse.redirect(loginUrl);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    await logAuthError('auth callback code exchange failed', error, { path: '/auth/callback' });
    loginUrl.searchParams.set('error', 'signin_failed');
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
