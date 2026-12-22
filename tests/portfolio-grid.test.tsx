import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PortfolioGrid } from '@/components/portfolio-grid';
import type { PortfolioImageRow } from '@/lib/data';

const BRIDAL = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PARTY = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const images: PortfolioImageRow[] = [
  {
    id: 'img-1',
    category_id: BRIDAL,
    image_path: 'portfolio/one.jpg',
    caption: 'Bridal look one',
    display_order: 0,
    is_active: true,
  },
  {
    id: 'img-2',
    category_id: PARTY,
    image_path: 'portfolio/two.jpg',
    caption: 'Party look',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'img-3',
    category_id: null,
    image_path: 'portfolio/three.jpg',
    caption: 'Uncategorised look',
    display_order: 2,
    is_active: true,
  },
];

const categories = [
  { id: BRIDAL, name: 'Bridal' },
  { id: PARTY, name: 'Party' },
];

beforeAll(() => {
  // storagePublicUrl only builds URLs when Supabase env is present.
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test';
});

describe('PortfolioGrid — category filter', () => {
  it('shows All + one chip per represented category', () => {
    render(<PortfolioGrid images={images} categories={categories} />);
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bridal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Party' })).toBeInTheDocument();
    expect(screen.getByLabelText(/bridal look one/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/party look/i)).toBeInTheDocument();
  });

  it('filters the grid when a category chip is picked', async () => {
    const user = userEvent.setup();
    render(<PortfolioGrid images={images} categories={categories} />);

    await user.click(screen.getByRole('button', { name: 'Bridal' }));

    expect(screen.getByLabelText(/bridal look one/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/party look/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/uncategorised look/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bridal' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps uncategorised photos visible under All', async () => {
    const user = userEvent.setup();
    render(<PortfolioGrid images={images} categories={categories} />);

    await user.click(screen.getByRole('button', { name: 'Party' }));
    expect(screen.queryByLabelText(/uncategorised look/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByLabelText(/uncategorised look/i)).toBeInTheDocument();
  });
});
