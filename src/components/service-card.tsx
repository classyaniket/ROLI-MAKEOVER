'use client';

import { useState } from 'react';
import { useBooking } from '@/components/booking/booking-provider';
import { formatPrice } from '@/lib/format';
import { storagePublicUrl } from '@/lib/data';
import { ClockIcon } from '@/components/icons';
import type { ServiceRow } from '@/lib/data';

interface ServiceCardProps {
  service: ServiceRow;
  categoryName?: string | null;
}

/**
 * Public service card: own image, exact name, short description, price
 * (or “Contact for details” when none is published) and an Enquire action
 * that carries the exact service name + displayed price into the flow.
 */
export function ServiceCard({ service, categoryName }: ServiceCardProps) {
  const { openBooking } = useBooking();
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = service.image_path ? storagePublicUrl(service.image_path) : '';
  const priceDisplay = service.price == null ? 'Contact for details' : formatPrice(service.price);

  return (
    <article className="glass group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-glass-lg">
      {imageUrl && !imageFailed && (
        <div className="relative h-44 overflow-hidden bg-blush-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${service.name} — illustrative service image`}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            onError={() => setImageFailed(true)}
            loading="lazy"
            decoding="async"
          />
          {categoryName && (
            <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-champagne-700 backdrop-blur">
              {categoryName}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-lg leading-snug text-ink">{service.name}</h3>
          <p
            className={
              service.price == null
                ? 'shrink-0 text-xs font-medium leading-snug text-champagne-600'
                : 'shrink-0 font-serif text-lg text-champagne-600'
            }
          >
            {priceDisplay}
          </p>
        </div>
        {service.duration_minutes ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-faint">
            <ClockIcon className="h-3.5 w-3.5" />
            {service.duration_minutes} min
          </p>
        ) : null}
        {service.description && (
          <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{service.description}</p>
        )}
        <button
          type="button"
          className="btn-primary mt-5 w-full"
          onClick={() =>
            openBooking({
              serviceId: service.id,
              serviceName: service.name,
              priceDisplay,
            })
          }
        >
          Enquire
        </button>
      </div>
    </article>
  );
}
