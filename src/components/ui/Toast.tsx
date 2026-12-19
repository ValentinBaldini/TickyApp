import { Check, Info, TriangleAlert, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ToastVariant = 'success' | 'error' | 'info';

const variantClasses: Record<ToastVariant, string> = {
  success: 'border-success text-success',
  error: 'border-danger text-danger',
  info: 'border-info text-info',
};

const icons: Record<ToastVariant, typeof Check> = {
  success: Check,
  error: TriangleAlert,
  info: Info,
};

export function Toast({
  variant = 'info',
  title,
  children,
  onDismiss,
  className,
}: {
  variant?: ToastVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = icons[variant];

  return (
    <div
      className={cn('flex items-start gap-3 rounded-card border-outline border-stroke bg-surface p-4 text-ink shadow-raised', className)}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <Icon aria-hidden="true" className={cn('mt-0.5 h-5 w-5 shrink-0', variantClasses[variant])} />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-display text-sm font-semibold">{title}</p> : null}
        <div className={cn('text-sm', title ? 'mt-0.5 text-ink-muted' : '')}>{children}</div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="-mr-1 -mt-1 rounded-control p-1 text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          aria-label="Descartar aviso"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
