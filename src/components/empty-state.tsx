import { cn } from '@/lib/utils';
import { StarIcon } from '@/components/icons';

export function EmptyState({
  title,
  hint,
  icon,
  className,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'glass flex flex-col items-center justify-center px-6 py-12 text-center',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blush-100 to-champagne-100 text-champagne-600"
      >
        {icon ?? <StarIcon width={24} height={24} />}
      </div>
      <p className="font-serif text-lg text-ink">{title}</p>
      {hint && <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{hint}</p>}
    </div>
  );
}
