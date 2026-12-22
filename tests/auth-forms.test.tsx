import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/auth/login-form';
import { ResetPasswordForm } from '@/components/auth/password-reset-forms';
import { RegisterForm } from '@/components/auth/register-form';
import { describeAuthError } from '@/lib/auth/messages';
import { safeNext } from '@/lib/auth/navigation';

const { pushMock, refreshMock } = vi.hoisted(() => ({ pushMock: vi.fn(), refreshMock: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

const fetchMock = vi.fn();
const reply = (status: number, body: Record<string, unknown>) =>
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ ok: status < 400, ...body }), { status }),
  );
const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body);

beforeEach(() => {
  fetchMock.mockReset();
  pushMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/');
});

async function logIn(email: string, password: string) {
  const user = userEvent.setup();
  render(<LoginForm />);
  await user.type(screen.getByLabelText('Email Address'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Login' }));
  return user;
}

async function register(confirm = 'password123') {
  const user = userEvent.setup();
  render(<RegisterForm />);
  await user.type(screen.getByLabelText('Full Name'), 'Test User');
  await user.type(screen.getByLabelText('Email Address'), 'test@example.com');
  await user.type(screen.getByLabelText('Password'), 'password123');
  await user.type(screen.getByLabelText('Confirm Password'), confirm);
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
}

describe('LoginForm', () => {
  it('rejects an invalid email without a request', async () => {
    await logIn('not-an-email', 'whatever123');
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('logs in and redirects', async () => {
    reply(200, {});
    await logIn('user@example.com', 'secret123');
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/account/bookings'));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login');
  });

  it('offers to resend the confirmation email when it is missing', async () => {
    reply(400, { error: 'Please confirm your email first', code: 'email_not_confirmed' });
    await logIn('user@example.com', 'secret123');
    expect(
      await screen.findByRole('button', { name: /send the confirmation email again/i }),
    ).toBeInTheDocument();
  });

  it('explains a lost connection', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await logIn('user@example.com', 'secret123');
    expect(await screen.findByRole('alert')).toHaveTextContent(/check your connection/i);
  });

  it('toggles password visibility and has no Google option', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const input = screen.getByLabelText('Password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
    expect(screen.queryByText(/google/i)).toBeNull();
  });
});

describe('RegisterForm', () => {
  it('blocks mismatched passwords without a request', async () => {
    await register('password999');
    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for email confirmation after creating the account', async () => {
    reply(200, { status: 'confirm_email' });
    await register();
    expect(await screen.findByText(/confirmation link/i)).toBeInTheDocument();
    expect(sentBody().fullName).toBe('Test User');
  });

  it('offers login and password reset when the email already has an account', async () => {
    reply(409, { error: 'This email already has an account', code: 'user_already_exists' });
    await register();
    expect(await screen.findByRole('link', { name: 'Login' })).toHaveAttribute(
      'href',
      '/auth/login',
    );
    expect(screen.getByRole('link', { name: 'Reset password' })).toHaveAttribute(
      'href',
      '/auth/forgot-password',
    );
  });

  it('says the new password was not saved for an earlier unconfirmed account', async () => {
    reply(200, { status: 'confirm_existing' });
    await register();
    expect(await screen.findByText(/already started signing up/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reset Password' })).toBeInTheDocument();
  });
});

describe('ResetPasswordForm', () => {
  it('refuses to open without a recovery link', async () => {
    render(<ResetPasswordForm />);
    expect(await screen.findByText(/invalid, already used or expired/i)).toBeInTheDocument();
  });

  it('takes the tokens out of the address bar and sends them once', async () => {
    reply(200, {});
    window.history.replaceState(null, '', '/r#access_token=a&refresh_token=b&type=recovery');
    const user = userEvent.setup();
    render(<ResetPasswordForm />);
    await user.type(await screen.findByLabelText('New Password'), 'password123');
    expect(window.location.hash).toBe('');
    await user.type(screen.getByLabelText('Confirm New Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Set New Password' }));
    await waitFor(() => expect(pushMock).toHaveBeenCalled());
    expect(sentBody()).toEqual({ password: 'password123', accessToken: 'a', refreshToken: 'b' });
  });
});

describe('safeNext', () => {
  it('only accepts same-site paths', () => {
    expect(safeNext('/services?x=1')).toBe('/services?x=1');
    for (const bad of ['//evil.test', '/\\evil.test', '/\t/evil.test', 'https://evil.test', '']) {
      expect(safeNext(bad)).toBeUndefined();
    }
  });
});

describe('describeAuthError — visitor-safe messages', () => {
  it('maps credential errors without revealing which field failed', () => {
    expect(describeAuthError('Invalid login credentials', 'login')).toMatch(/not correct/i);
  });
  it('maps unconfirmed email to a verification prompt', () => {
    expect(describeAuthError('Email not confirmed', 'login')).toMatch(/confirm your email/i);
  });
  it('maps duplicate registration to a login prompt', () => {
    expect(describeAuthError('User already registered', 'register')).toMatch(
      /already has an account/i,
    );
  });
  it('falls back to a clean generic message', () => {
    expect(describeAuthError('some internal GoTrue panic stack', 'login')).toBe(
      'Something went wrong. Please try again.',
    );
    expect(describeAuthError('some internal GoTrue panic stack', 'login')).not.toMatch(/GoTrue/i);
  });
});
