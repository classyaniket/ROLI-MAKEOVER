import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAllowlisted, requireAdmin } from '@/lib/auth/admin';

vi.mock('@/lib/supabase/server', () => ({
  getServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/admin', () => ({
  getServiceClient: vi.fn(),
}));

import { getServerClient } from '@/lib/supabase/server';
import { getServiceClient } from '@/lib/supabase/admin';

const ADMIN_ONE = '+917503776772';
const ADMIN_TWO = '+918447231289';
const THIRD_PARTY = '+919999999999';

const allowlistRows = [
  { phone_e164: ADMIN_ONE, is_active: true },
  { phone_e164: ADMIN_TWO, is_active: true },
];

function mockSession(phone: string | null) {
  vi.mocked(getServerClient).mockResolvedValue({
    auth: {
      getUser: async () => ({ data: { user: phone ? { id: 'user-1', phone } : null } }),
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

describe('requireAdmin — server-side allowlist enforcement', () => {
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

  it('allows an allowlisted admin via the database RPC', async () => {
    mockSession(ADMIN_ONE);
    vi.mocked(getServerClient).mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: 'admin-1', phone: ADMIN_ONE } } }),
      },
      rpc: async () => ({ data: true, error: null }),
    } as never);

    const result = await requireAdmin();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.phone).toBe(ADMIN_ONE);
  });

  it('denies a third, unapproved identity via the RPC', async () => {
    mockSession(THIRD_PARTY);
    vi.mocked(getServerClient).mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: 'intruder', phone: THIRD_PARTY } } }),
      },
      rpc: async () => ({ data: false, error: null }),
    } as never);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'forbidden', status: 403 });
  });

  it('falls back to a direct service-role allowlist read when RPC is unavailable', async () => {
    // RPC errors (e.g. migration not applied yet) → service-role read path.
    mockSession(ADMIN_TWO);
    mockServiceClient(allowlistRows);

    const result = await requireAdmin();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.phone).toBe(ADMIN_TWO);
  });

  it('denies a third number in the fallback path too', async () => {
    mockSession(THIRD_PARTY);
    mockServiceClient(allowlistRows);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'forbidden', status: 403 });
  });

  it('fails closed (503) when the allowlist cannot be read at all', async () => {
    mockSession(ADMIN_ONE);
    mockServiceClient(null);

    const result = await requireAdmin();
    expect(result).toEqual({ ok: false, error: 'service_unavailable', status: 503 });
  });
});

describe('isAllowlisted', () => {
  it('matches both seeded admins regardless of formatting', () => {
    expect(isAllowlisted(ADMIN_ONE, allowlistRows)).toBe(true);
    expect(isAllowlisted('918447231289', allowlistRows)).toBe(true);
    expect(isAllowlisted('8447231289', allowlistRows)).toBe(true);
  });

  it('rejects any other number, empty values and inactive rows', () => {
    expect(isAllowlisted(THIRD_PARTY, allowlistRows)).toBe(false);
    expect(isAllowlisted('', allowlistRows)).toBe(false);
    expect(isAllowlisted(null, allowlistRows)).toBe(false);
    expect(isAllowlisted(ADMIN_ONE, [{ phone_e164: ADMIN_ONE, is_active: false }])).toBe(false);
  });
});
