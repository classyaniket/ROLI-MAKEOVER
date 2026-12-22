import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OtpFlow, describeOtpSendError } from '@/components/otp-flow';

const { signInWithOtpMock } = vi.hoisted(() => ({ signInWithOtpMock: vi.fn() }));

vi.mock('@/lib/supabase/client', () => ({
  getBrowserClient: () => ({
    auth: {
      signInWithOtp: signInWithOtpMock,
      verifyOtp: vi.fn(),
    },
  }),
}));

describe('OtpFlow — phone number handling', () => {
  beforeEach(() => {
    signInWithOtpMock.mockReset();
    signInWithOtpMock.mockResolvedValue({ error: null });
  });

  it('accepts a local 10-digit number (no +91) and normalises it', async () => {
    const user = userEvent.setup();
    render(<OtpFlow mode="customer" onVerified={vi.fn()} />);

    await user.type(screen.getByLabelText('Phone number'), '98765 43210');
    await user.click(screen.getByRole('button', { name: /send code/i }));

    await waitFor(() => {
      expect(signInWithOtpMock).toHaveBeenCalledWith({ phone: '+919876543210' });
    });
  });

  it('accepts the same number written with +91 and produces the identical result', async () => {
    const user = userEvent.setup();
    render(<OtpFlow mode="customer" onVerified={vi.fn()} />);

    await user.type(screen.getByLabelText('Phone number'), '+91 98765 43210');
    await user.click(screen.getByRole('button', { name: /send code/i }));

    await waitFor(() => {
      expect(signInWithOtpMock).toHaveBeenCalledWith({ phone: '+919876543210' });
    });
  });

  it('rejects clearly-invalid numbers before calling the server', async () => {
    const user = userEvent.setup();
    render(<OtpFlow mode="customer" onVerified={vi.fn()} />);

    await user.type(screen.getByLabelText('Phone number'), '123');
    await user.click(screen.getByRole('button', { name: /send code/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/10-digit mobile number/i);
    expect(signInWithOtpMock).not.toHaveBeenCalled();
  });

  it('explains Supabase "unsupported phone number" errors instead of raw text', async () => {
    signInWithOtpMock.mockResolvedValue({ error: { message: 'Unsupported phone number' } });
    const user = userEvent.setup();
    render(<OtpFlow mode="customer" onVerified={vi.fn()} />);

    await user.type(screen.getByLabelText('Phone number'), '9876543210');
    await user.click(screen.getByRole('button', { name: /send code/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Authentication → Providers → Phone/i);
    expect(alert).toHaveTextContent(/format is fine/i);
    expect(alert).not.toHaveTextContent('Could not send the code: Unsupported phone number');
  });
});

describe('describeOtpSendError', () => {
  it('maps rate limits to a wait message', () => {
    expect(describeOtpSendError('Rate limit exceeded')).toMatch(/wait a minute/i);
  });

  it('maps provider/unsupported errors to setup guidance', () => {
    expect(describeOtpSendError('Phone provider is not enabled')).toMatch(/Supabase/i);
    expect(describeOtpSendError('Unsupported phone number')).toMatch(/Providers → Phone/i);
  });

  it('keeps the original message as a last resort', () => {
    expect(describeOtpSendError('Something odd happened')).toBe(
      'Could not send the code: Something odd happened',
    );
  });
});
