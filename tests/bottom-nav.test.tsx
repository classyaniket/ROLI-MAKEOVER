import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const { pathnameMock } = vi.hoisted(() => ({ pathnameMock: { current: '/' } }));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.PropsWithChildren<{ href: string } & Record<string, unknown>>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameMock.current,
}));

import { BottomNav } from '@/components/bottom-nav';

describe('BottomNav — Instagram-style icon bar', () => {
  it('renders all five main destinations as icon links', () => {
    render(<BottomNav />);
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /services/i })).toHaveAttribute('href', '/services');
    expect(screen.getByRole('link', { name: /portfolio/i })).toHaveAttribute('href', '/portfolio');
    expect(screen.getByRole('link', { name: /reviews/i })).toHaveAttribute('href', '/reviews');
    expect(screen.getByRole('link', { name: /account/i })).toHaveAttribute(
      'href',
      '/account/bookings',
    );
  });

  it('marks the current section with aria-current', () => {
    pathnameMock.current = '/portfolio';
    render(<BottomNav />);
    expect(screen.getByRole('link', { name: /portfolio/i })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: /home/i })).not.toHaveAttribute('aria-current');
    pathnameMock.current = '/';
  });
});
