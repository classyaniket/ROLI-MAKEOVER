import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAllowlisted, requireAdmin } from '@/lib/auth/admin';

vi.mock('@/lib/supabase/server', () => ({
  getServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/admin', () => ({
  getServiceClient: vi.fn(),
}));
vi.mock('@/lib/errors', () => ({
  logAuthError: vi.fn(async () => undefined),
}));

import { getServerClient } from '@/lib/supabase/server';
import { getServiceClient } from '@/lib/supabase/admin';

const ADMIN_ONE = 'main.admin@example.com';
const ADMIN_TWO = 'owner.admin@example.com';
const CUSTOMER = 'someone.else@example.com';

const allowlistRows = [
  { email: ADMIN_ONE, is_active: true, role: 'admin' },
  { email: ADMIN_TWO, is_active: true, role: 'admin' },
];

function mockSession(email: string | null, confirmed = true) {
  vi.mocked(getServerClient).mockResolvedValue({
    auth: {
      getUser: async () => ({
        data: {
          user: email
            ? { id: 'user-1', email, email_confirmed_at: confirmed ? '2026-01-01T00:00:00Z' : null }
            : null,
        },
      }),
      rpc: async () => ({ data: null, error: { message: 'rpc missing' } }),
    },
  } as never);
}

function mockServiceClient(rows: typeof allowlistRows | null) {
  vi.mocked(getServiceClient).mockReturnValue(
    rows
      ? ({
          from: () => ({
            select: async () => ({ data: rows, error: null }),
          }),
        } as never)
      : null,
  );
}

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-test-key';
});

afterEach(() => {
  process.env = { ...originalEnv };
  vi.clearAllMocks();
});

describe('requireAdmin — verified-email allowlist enforcement', () => {
  it('answers 503 when Supabase is not configured (never fails open)', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'not_configured', status: 503 });
  });

  it('answers 401 when there is no session', async () => {
    mockSession(null);
    mockServiceClient(allowlistRows);
    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'unauthenticated', status: 401 });
  });

  it('denies an UNVERIFIED admin-email session (confirmation required)', async () => {
    mockSession(ADMIN_ONE, false);
    mockServiceClient(allowlistRows);
    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'forbidden', status: 403 });
  });

  it('allows an allowlisted admin via the database RPC', async () => {
    mockSession(ADMIN_ONE);
    vi.mocked(getServerClient).mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: { id: 'admin-1', email: ADMIN_ONE, email_confirmed_at: '2026-01-01T00:00:00Z' },
          },
        }),
      },
      rpc: async () => ({ data: true, error: null }),
    } as never);

    const result = await requireAdmin();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.email).toBe(ADMIN_ONE);
  });

  it('denies a third, unapproved verified email via the RPC', async () => {
    mockSession(CUSTOMER);
    vi.mocked(getServerClient).mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: { id: 'intruder', email: CUSTOMER, email_confirmed_at: '2026-01-01T00:00:00Z' },
          },
        }),
      },
      rpc: async () => ({ data: false, error: null }),
    } as never);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'forbidden', status: 403 });
  });

  it('falls back to a direct service-role allowlist read when RPC is unavailable', async () => {
    mockSession(ADMIN_TWO);
    mockServiceClient(allowlistRows);

    const result = await requireAdmin();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.email).toBe(ADMIN_TWO);
  });

  it('denies a third email in the fallback path too', async () => {
    mockSession(CUSTOMER);
    mockServiceClient(allowlistRows);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'forbidden', status: 403 });
  });

  it('matches admin emails case-insensitively', async () => {
    mockSession('Main.Admin@Example.com');
    mockServiceClient(allowlistRows);

    const result = await requireAdmin();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.email).toBe(ADMIN_ONE);
  });

  it('fails closed (503) when the allowlist cannot be read at all', async () => {
    mockSession(ADMIN_ONE);
    mockServiceClient(null);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'service_unavailable', status: 503 });
  });
});

describe('isAllowlisted', () => {
  it('matches both seeded admins regardless of case/whitespace', () => {
    expect(isAllowlisted(ADMIN_ONE, allowlistRows)).toBe(true);
    expect(isAllowlisted(' Owner.Admin@Example.com ', allowlistRows)).toBe(true);
  });

  it('rejects any other email, empty values and inactive rows', () => {
    expect(isAllowlisted(CUSTOMER, allowlistRows)).toBe(false);
    expect(isAllowlisted('', allowlistRows)).toBe(false);
    expect(isAllowlisted(null, allowlistRows)).toBe(false);
    expect(isAllowlisted(ADMIN_ONE, [{ email: ADMIN_ONE, is_active: false }])).toBe(false);
  });
});
