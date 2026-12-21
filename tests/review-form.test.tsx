import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReviewForm } from '@/components/review-form';

describe('ReviewForm — guest review submission', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ ok: true, id: 'r1', status: 'pending' }), { status: 200 }),
      ),
    );
  });

  it('requires rating, feedback and the consent checkbox', async () => {
    const user = userEvent.setup();
    render(<ReviewForm businessName="Roli Makeover & Beauty Salon" />);

    await user.type(screen.getByLabelText(/display name/i), 'Asha V');
    await user.click(screen.getByRole('button', { name: /submit review/i }));
    expect(await screen.findByText(/please choose a star rating/i)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('submits as PENDING and tells the reviewer approval is required', async () => {
    const user = userEvent.setup();
    render(<ReviewForm businessName="Roli Makeover & Beauty Salon" />);

    await user.type(screen.getByLabelText(/display name/i), 'Asha V');
    await user.click(screen.getByRole('radio', { name: '5 stars' }));
    await user.type(screen.getByLabelText(/your feedback/i), 'Wonderful experience!');
    await user.click(screen.getByRole('checkbox', { name: /i consent/i }));

    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(screen.getByText(/waiting for approval/i)).toBeInTheDocument();
    });

    const call = vi.mocked(fetch).mock.calls[0];
    expect(String(call[0])).toContain('/api/reviews');
    const body = call[1]?.body as FormData;
    expect(body.get('rating')).toBe('5');
    expect(body.get('consent')).toBe('true');
  });

  it('exposes the consent copy and pending-review expectation up front', () => {
    render(<ReviewForm businessName="Roli Makeover & Beauty Salon" />);
    expect(
      screen.getByText(/checked by the salon before they appear publicly/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /i consent/i })).toBeInTheDocument();
  });
});
