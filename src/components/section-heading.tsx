import Link from 'next/link';
import { Reveal } from '@/components/reveal';

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
}

export function SectionHeading({ id, eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <Reveal className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
            {eyebrow}
          </p>
        )}
        <h2 id={id} className="mt-2 font-serif text-2xl text-ink sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">{description}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className="shrink-0 text-sm font-medium text-champagne-600 underline-offset-4 transition hover:text-champagne-700 hover:underline"
        >
          {action.label} →
        </Link>
      )}
    </Reveal>
  );
}
