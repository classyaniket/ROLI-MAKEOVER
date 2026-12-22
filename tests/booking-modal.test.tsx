import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingModal } from '@/components/booking/booking-modal';

const PREFILL = {
  serviceId: '11111111-1111-4111-8111-111111111111',
  serviceName: 'Bridal Makeup',
  priceDisplay: '₹5,000',
};

function renderModal(overrides: Partial<Parameters<typeof BookingModal>[0]> = {}) {
  return render(
    <BookingModal
      open
      onClose={vi.fn()}
      prefill={PREFILL}
      contactPhone="076785 08603"
      businessName="Roli Makeover & Beauty Salon"
      {...overrides}
    />,
  );
}

describe('BookingModal — book now flow', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'open',
      vi.fn(() => ({})),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/services')) {
          return new Response(
            JSON.stringify({
              ok: true,
              services: [
                { id: PREFILL.serviceId, name: PREFILL.serviceName, priceDisplay: '₹5,000' },
              ],
            }),
            { status: 200 },
          );
        }
        if (url.includes('/api/bookings')) {
          return new Response(
            JSON.stringify({
              ok: true,
              id: 'booking-1',
              whatsapp: {
                configured: true,
                url: `https://wa.me/919999999999?text=${encodeURIComponent('Hello')}`,
              },
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );
  });

  it('prefills the exact service name and displayed price from the Book Now button', async () => {
    renderModal();
    const select = (await screen.findByLabelText('Service')) as HTMLSelectElement;
    expect(select).toBeInTheDocument();
    expect(select.value).toBe(PREFILL.serviceId);
    expect(screen.getByText('₹5,000')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /book at roli makeover/i })).toBeInTheDocument();
  });

  it('blocks submission without required fields and consent', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(await screen.findByRole('button', { name: /submit booking request/i }));
    expect(await screen.findByText('Please enter your name.')).toBeInTheDocument();
    const bookingPosts = vi
      .mocked(fetch)
      .mock.calls.filter(([input]) => String(input).includes('/api/bookings'));
    expect(bookingPosts).toHaveLength(0);
  });

  it('submits the request, shows a non-confirmation state and the WhatsApp step', async () => {
    const user = userEvent.setup();
    renderModal();

    await screen.findByLabelText('Service');
    await new Promise((r) => setTimeout(r, 70)); // settle the 50ms auto-focus timer
    await user.type(screen.getByLabelText('Your name *'), 'Asha Verma');
    await user.type(screen.getByLabelText('Phone number *'), '9876543210');
    await user.click(screen.getByRole('checkbox'));

    await user.click(screen.getByRole('button', { name: /submit booking request/i }));

    await waitFor(() => {
      expect(screen.getByText('Your request has been saved.')).toBeInTheDocument();
    });

    // Never claims an automatic confirmation.
    expect(screen.getByText(/request, not a confirmation/i)).toBeInTheDocument();
    expect(screen.getByText(/tap the send button in whatsapp/i)).toBeInTheDocument();

    const call = vi
      .mocked(fetch)
      .mock.calls.find(([input]) => String(input).includes('/api/bookings'));
    expect(call).toBeTruthy();
    const body = JSON.parse(String(call![1]?.body));
    expect(body.customerName).toBe('Asha Verma');
    expect(body.customerPhone).toBe('+919876543210');
    expect(body.serviceId).toBe(PREFILL.serviceId);
    expect(body.consent).toBe(true);
  });

  it('shows the contact fallback when WhatsApp is not configured', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/services')) {
          return new Response(JSON.stringify({ ok: true, services: [] }), { status: 200 });
        }
        return new Response(
          JSON.stringify({ ok: true, id: 'b2', whatsapp: { configured: false, url: null } }),
          { status: 200 },
        );
      }),
    );

    const user = userEvent.setup();
    renderModal();

    await screen.findByLabelText('Service');
    await new Promise((r) => setTimeout(r, 70)); // settle the 50ms auto-focus timer
    await user.type(await screen.findByLabelText('Your name *'), 'Guest');
    await user.type(screen.getByLabelText('Phone number *'), '9876543210');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /submit booking request/i }));

    await waitFor(() => {
      expect(screen.getByText('Your request has been saved.')).toBeInTheDocument();
    });
    expect(screen.getByText(/whatsapp booking is not set up yet/i)).toBeInTheDocument();
    expect(screen.getByText('076785 08603')).toBeInTheDocument();
  });
});
