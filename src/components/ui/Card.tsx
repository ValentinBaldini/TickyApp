import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('rounded-card border-outline border-stroke bg-surface shadow-soft', className)}>
      {children}
    </div>
  );
}
