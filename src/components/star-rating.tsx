'use client';

import { useState } from 'react';
import { StarIcon } from '@/components/icons';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  /** Read-only display (default) vs interactive input. */
  readOnly?: boolean;
  label?: string;
}

/**
 * 5-star rating. Interactive mode renders a radio group (keyboard accessible);
 * read-only mode exposes a single accessible label with the value.
 */
export function StarRating({
  value,
  onChange,
  size = 22,
  readOnly = true,
  label = 'Rating',
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const displayValue = hovered || value;

  if (readOnly || !onChange) {
    return (
      <div
        className="flex items-center gap-0.5 text-champagne-500"
        role="img"
        aria-label={`${label}: ${value} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon key={i} width={size} height={size} filled={i <= value} />
        ))}
      </div>
    );
  }

  return (
    <fieldset className="border-0 p-0">
      <legend className="sr-only">{label} — 1 to 5 stars</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            className="rounded p-1 text-champagne-500 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-champagne-500"
            onMouseEnter={() => setHovered(i)}
            onFocus={() => setHovered(i)}
            onBlur={() => setHovered(0)}
            onClick={() => onChange(i)}
          >
            <StarIcon width={size} height={size} filled={i <= displayValue} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
