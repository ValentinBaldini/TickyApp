import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'success' | 'muted' | 'neutral';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        tone === 'success' && 'bg-emerald-100 text-emerald-800',
        tone === 'muted' && 'bg-slate-100 text-slate-600',
        tone === 'neutral' && 'bg-indigo-100 text-indigo-800',
      )}
    >
      {children}
    </span>
  );
}