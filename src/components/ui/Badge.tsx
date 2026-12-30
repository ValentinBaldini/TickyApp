import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type BadgeTone = 'success' | 'muted' | 'neutral' | 'project' | 'timer' | 'warning' | 'danger' | 'info';

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-success-subtle text-success',
  muted: 'bg-surface-raised text-ink-muted',
  neutral: 'bg-brand/15 text-ink',
  project: 'bg-brand/15 text-ink',
  timer: 'bg-activity-subtle text-activity-ink',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  info: 'bg-info-subtle text-info',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
  style,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={cn('inline-flex items-center rounded-full border-outline border-transparent px-2.5 py-0.5 text-xs font-semibold', toneClasses[tone], className)} style={style}>
      {children}
    </span>
  );
}
