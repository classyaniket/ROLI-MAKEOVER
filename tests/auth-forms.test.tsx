import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/auth/login-form';
import { RegisterForm } from '@/components/auth/register-form';
import { describeAuthError } from '@/lib/auth/messages';

const { signInMock, signUpMock, pushMock, refreshMock } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  signUpMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock('@/lib/supabase/client', () => ({
  getBrowserClient: () => ({
    auth: {
      signInWithPassword: signInMock,
      signUp: signUpMock,
      resend: vi.fn(async () => ({ error: null })),
      signInWithOAuth: vi.fn(async () => ({ error: null })),
    },
  }),
}));

vi.mock('@/lib/error-report', () => ({
  reportClientError: vi.fn(),
}));

beforeEach(() => {
  signInMock.mockReset();
  signUpMock.mockReset();
  pushMock.mockClear();
  refreshMock.mockClear();
});

describe('LoginForm — email + password', () => {
  it('rejects an invalid email before calling Supabase', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'whatever123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);
    expect(signInMock).not.toHaveBeenCalled();
  });

  it('signs in with normalised email and redirects', async () => {
    signInMock.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText('Email address'), '  User@Example.com ');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    await waitFor(() => expect(signInMock).toHaveBeenCalled());
    expect(signInMock.mock.calls[0][0].email).toBe('user@example.com');
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/account/bookings'));
  });

  it('shows a friendly message for wrong credentials (never raw provider text)', async () => {
    signInMock.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText('Email address'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/not correct/i);
    expect(alert).not.toHaveTextContent('Invalid login credentials');
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const input = screen.getByLabelText('Password');
    await user.type(input, 'secret123');
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
  });
});

describe('RegisterForm', () => {
  it('blocks mismatched passwords client-side', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(screen.getByLabelText('Full name'), 'Test User');
    await user.type(screen.getByLabelText('Email address'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.type(screen.getByLabelText('Confirm password'), 'password999');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('creates the account with full_name metadata and asks for email verification', async () => {
    signUpMock.mockResolvedValue({
      data: { user: { identities: [{ id: 'x' }] }, session: null },
      error: null,
    });
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(screen.getByLabelText('Full name'), 'Test User');
    await user.type(screen.getByLabelText('Email address'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.type(screen.getByLabelText('Confirm password'), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(signUpMock).toHaveBeenCalled());
    const arg = signUpMock.mock.calls[0][0];
    expect(arg.email).toBe('test@example.com');
    expect(arg.options.data.full_name).toBe('Test User');
    expect(await screen.findByText(/verification link/i)).toBeTruthy();
  });
});

describe('describeAuthError — visitor-safe messages', () => {
  it('maps credential errors without revealing which field failed', () => {
    expect(describeAuthError('Invalid login credentials', 'login')).toMatch(/not correct/i);
  });
  it('maps unconfirmed email to a verification prompt', () => {
    expect(describeAuthError('Email not confirmed', 'login')).toMatch(/confirm your email/i);
  });
  it('maps duplicate registration to a sign-in prompt', () => {
    expect(describeAuthError('User already registered', 'register')).toMatch(/already exists/i);
  });
  it('falls back to a clean generic message', () => {
    expect(describeAuthError('some internal GoTrue panic stack', 'login')).toBe(
      'Something went wrong. Please try again.',
    );
    expect(describeAuthError('some internal GoTrue panic stack', 'login')).not.toMatch(/GoTrue/i);
  });
});
