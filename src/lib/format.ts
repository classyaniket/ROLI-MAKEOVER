/** Price / time / date display helpers shared by public pages and admin. */

export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `₹${amount}`;
  }
}

/** "22:00" → "10 PM"; "09:30" → "9:30 AM". Returns '' for empty/invalid. */
export function formatClock12h(value: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23) return '';
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return minutes === '00' ? `${h12} ${suffix}` : `${h12}:${minutes} ${suffix}`;
}

export interface HoursInfo {
  /** Human-readable hours line, or null when nothing verified is available. */
  text: string | null;
}

/**
 * Build the public hours line strictly from verified settings.
 * - closing only      → "Closes 10 PM"
 * - opening + closing → "Open · Closes 10 PM" (or "Closed · Opens 9 AM" outside hours)
 * - nothing set       → null (nothing is shown)
 * The opening time is never invented.
 */
export function formatHours(
  openingTime: string,
  closingTime: string,
  now: Date = new Date(),
): HoursInfo {
  const open = formatClock12h(openingTime);
  const close = formatClock12h(closingTime);

  if (open && close) {
    const openMatch = /^(\d{1,2}):(\d{2})$/.exec(openingTime.trim());
    const closeMatch = /^(\d{1,2}):(\d{2})$/.exec(closingTime.trim());
    if (openMatch && closeMatch) {
      const minutesNow = now.getHours() * 60 + now.getMinutes();
      const openMin = Number(openMatch[1]) * 60 + Number(openMatch[2]);
      const closeMin = Number(closeMatch[1]) * 60 + Number(closeMatch[2]);
      const isOpen =
        openMin <= closeMin
          ? minutesNow >= openMin && minutesNow < closeMin
          : minutesNow >= openMin || minutesNow < closeMin;
      return { text: isOpen ? `Open · Closes ${close}` : `Closed · Opens ${open}` };
    }
  }

  if (close) return { text: `Closes ${close}` };
  if (open) return { text: `Opens ${open}` };
  return { text: null };
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
