/**
 * Booking request snapshot helpers (server-side).
 *
 * The service name and the *displayed* price are copied onto every booking
 * request at submission time, so later price edits never rewrite history.
 */

import { formatPrice } from '@/lib/format';

export interface BookingSnapshot {
  serviceName: string;
  price: number;
  priceDisplay: string;
}

export interface ServiceSnapshotSource {
  name: string;
  price: number;
}

export const GENERAL_ENQUIRY: BookingSnapshot = {
  serviceName: 'General enquiry',
  price: 0,
  priceDisplay: '—',
};

export function buildServiceSnapshot(service: ServiceSnapshotSource): BookingSnapshot {
  return {
    serviceName: service.name,
    price: service.price,
    priceDisplay: formatPrice(service.price),
  };
}
