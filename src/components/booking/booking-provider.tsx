'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { BookingModal, type BookingPrefill } from './booking-modal';

interface BookingContextValue {
  isOpen: boolean;
  openBooking: (prefill?: BookingPrefill) => void;
  closeBooking: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

interface BookingProviderProps {
  children: ReactNode;
  /** Public contact phone — shown in the booking flow as a fallback channel. */
  contactPhone: string;
  businessName: string;
}

/**
 * App-wide "Book Now" flow. Any component can call openBooking(prefill)
 * (service cards pass the exact service name + displayed price).
 */
export function BookingProvider({ children, contactPhone, businessName }: BookingProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prefill, setPrefill] = useState<BookingPrefill | undefined>(undefined);

  const openBooking = useCallback((next?: BookingPrefill) => {
    setPrefill(next);
    setIsOpen(true);
  }, []);

  const closeBooking = useCallback(() => {
    setIsOpen(false);
    setPrefill(undefined);
  }, []);

  const value = useMemo(
    () => ({ isOpen, openBooking, closeBooking }),
    [isOpen, openBooking, closeBooking],
  );

  return (
    <BookingContext.Provider value={value}>
      {children}
      <BookingModal
        open={isOpen}
        onClose={closeBooking}
        prefill={prefill}
        contactPhone={contactPhone}
        businessName={businessName}
      />
    </BookingContext.Provider>
  );
}

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
}
