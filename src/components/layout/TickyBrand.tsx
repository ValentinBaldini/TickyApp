import { Link } from 'react-router-dom';

export function TickyBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      aria-label="Ticky, ir al dashboard"
      className="flex min-w-0 items-center rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus focus-visible:shadow-focus"
      to="/"
    >
      <div className="min-w-0">
        <div className="font-display text-lg font-bold leading-tight tracking-tight text-ink">
          Ticky<span className="text-brand">.</span>
        </div>
        {!compact && (
          <div className="mt-0.5 text-xs font-medium text-ink-muted">
            Tu compañero de horas
          </div>
        )}
      </div>
    </Link>
  );
}
