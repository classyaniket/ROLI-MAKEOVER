import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as reset } from '@/app/api/auth/reset-password/route';
import { sanitizeErrorEntry } from '@/lib/error-log';

const { auth, browserSignOut, logMock } = vi.hoisted(() => ({
  auth: { signUp: vi.fn(), setSession: vi.fn(), updateUser: vi.fn(), signOut: vi.fn() },
  browserSignOut: vi.fn(),
  logMock: vi.fn(),
}));

vi.mock('@/lib/supabase/email-auth', () => ({ getEmailAuthClient: () => ({ auth }) }));
vi.mock('@/lib/supabase/server', () => ({
  getServerClient: async () => ({ auth: { signOut: browserSignOut } }),
}));
vi.mock('@/lib/errors', () => ({ logAuthError: logMock }));

const HOST = 'salon.test';
let ip = 0;
const request = (body: unknown, origin = `https://${HOST}`) =>
  new NextRequest(`https://${HOST}/api/auth/x`, {
    method: 'POST',
    // A fresh IP per request keeps the rate limiter out of these tests.
    headers: { host: HOST, origin, 'x-forwarded-for': `10.0.0.${++ip}` },
    body: JSON.stringify(body),
  });

const form = {
  fullName: 'Test User',
  email: 'Test@Example.com',
  password: 'password123',
  confirmPassword: 'password123',
};
const user = (sent: string, identities: unknown[] = [{ id: 'x' }]) => ({
  data: {
    user: { created_at: '2026-01-01T00:00:00Z', confirmation_sent_at: sent, identities },
    session: null,
  },
  error: null,
});

beforeEach(() => {
  for (const fn of [...Object.values(auth), browserSignOut, logMock]) fn.mockReset();
  auth.signOut.mockResolvedValue({ error: null });
});

describe('POST /api/auth/register', () => {
  it('creates a new account with a normalised email', async () => {
    auth.signUp.mockResolvedValue(user('2026-01-01T00:00:01Z'));
    const res = await register(request(form));
    expect(await res.json()).toMatchObject({ ok: true, status: 'confirm_email' });
    const args = auth.signUp.mock.calls[0][0];
    expect(args.email).toBe('test@example.com');
    expect(args.options.emailRedirectTo).toBe(`https://${HOST}/auth/confirm`);
  });

  it('reports a confirmed duplicate instead of pretending it worked', async () => {
    auth.signUp.mockResolvedValue(user('2026-01-01T00:00:00Z', []));
    const res = await register(request(form));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'user_already_exists' });
  });

  it('recognises an earlier account that was never confirmed', async () => {
    auth.signUp.mockResolvedValue(user('2026-01-20T00:00:00Z'));
    const res = await register(request(form));
    expect(await res.json()).toMatchObject({ status: 'confirm_existing' });
  });

  it('blocks other origins and logs no email or password on failure', async () => {
    expect((await register(request(form, 'https://evil.test'))).status).toBe(403);
    expect(auth.signUp).not.toHaveBeenCalled();

    auth.signUp.mockResolvedValue({ data: {}, error: { message: 'panic: db', status: 500 } });
    const res = await register(request(form));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('panic');
    expect(JSON.stringify(logMock.mock.calls)).not.toMatch(/password123|example\.com/i);
  });
});

describe('POST /api/auth/reset-password', () => {
  const body = { password: 'password123', accessToken: 'a', refreshToken: 'b' };

  it('changes the password and ends every session', async () => {
    auth.setSession.mockResolvedValue({ error: null });
    auth.updateUser.mockResolvedValue({ error: null });
    expect((await reset(request(body))).status).toBe(200);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'global' });
    expect(browserSignOut).toHaveBeenCalled();
  });

  it('never changes a password with an invalid link', async () => {
    auth.setSession.mockResolvedValue({ error: { message: 'invalid JWT', status: 403 } });
    const res = await reset(request(body));
    expect((await res.json()).error).toMatch(/invalid or has expired/i);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});

describe('log scrubbing', () => {
  it('removes tokens and email addresses from free text', () => {
    const text = 'user a.b@example.com sent eyJhbGci.eyJzdWIi.c2ln refresh_token=abc123';
    const clean = JSON.stringify(
      sanitizeErrorEntry({ category: 'auth', message: text, details: { note: text } }),
    );
    expect(clean).not.toMatch(/example\.com|eyJ|abc123/);
  });
});
