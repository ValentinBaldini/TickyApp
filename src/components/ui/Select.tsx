import type { SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-control border-outline border-stroke bg-surface px-3 py-2 text-sm text-ink shadow-soft transition-colors',
        'hover:border-ink-muted focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus focus-visible:shadow-focus',
        'aria-invalid:border-danger aria-invalid:focus-visible:outline-danger disabled:cursor-not-allowed disabled:bg-surface-raised disabled:opacity-60',
        className,
      )}
      {...rest}
    />
  );
}
