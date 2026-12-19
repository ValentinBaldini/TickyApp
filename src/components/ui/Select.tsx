import type { SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm',
        'focus:border-indigo-500 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-500',
        className,
      )}
      {...rest}
    />
  );
}