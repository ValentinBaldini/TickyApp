import { Pause, Play, Square } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';
import { formatTimerDuration } from '../../utils/timerDisplay';

export function GlobalTimerSlot() {
  const { state, busy, actionError, transition } = useGlobalTimer();

  return (
    <div
      className="sticky top-[7.25rem] z-20 mx-auto w-full max-w-6xl px-3 pt-[env(safe-area-inset-top)] sm:px-6 md:top-3 lg:px-8"
      data-global-timer-slot
    >
      {state.status === 'loading' && (
        <div className="rounded-panel border-outline border-stroke bg-surface/95 px-4 py-3 text-sm text-ink-muted shadow-soft" role="status">
          Recuperando el timer…
        </div>
      )}
      {state.status === 'error' && (
        <div className="rounded-panel border-outline border-danger bg-danger-subtle px-4 py-3 text-sm text-danger shadow-soft" role="alert">
          {state.message}
        </div>
      )}
      {state.status === 'active' && (
        <section className="rounded-panel border-outline border-stroke bg-surface/95 p-3 shadow-raised backdrop-blur sm:px-4" aria-label="Timer activo">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-activity-subtle text-activity-ink" aria-hidden="true">
                <span className="size-2.5 animate-pulse rounded-full bg-activity" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold text-ink">{state.ticketCode}</span>
                  <Badge tone={state.session.status === 'running' ? 'timer' : 'muted'}>
                    {state.session.status === 'running' ? 'En marcha' : 'En pausa'}
                  </Badge>
                  {state.unavailable && <Badge tone="warning">Ticket o proyecto inactivo</Badge>}
                </div>
                <p className="truncate text-sm text-ink-muted">
                  {state.ticketTitle ? `${state.ticketTitle} · ` : ''}{state.projectName}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <time
                className="font-mono text-xl font-semibold tabular-nums tracking-tight text-activity-ink sm:text-2xl"
                dateTime={`PT${Math.floor(state.durationMs / 1000)}S`}
                aria-label={`Tiempo transcurrido ${formatTimerDuration(state.durationMs)}`}
                aria-live="off"
              >
                {formatTimerDuration(state.durationMs)}
              </time>
              <div className="flex shrink-0 gap-2">
                {state.session.status === 'running' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Pausar timer"
                    disabled={busy}
                    onClick={() => void transition('pause')}
                  >
                    <Pause aria-hidden="true" className="size-4" />
                    <span className="hidden sm:inline">Pausar</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Reanudar timer"
                    disabled={busy}
                    onClick={() => void transition('resume')}
                  >
                    <Play aria-hidden="true" className="size-4" />
                    <span className="hidden sm:inline">Reanudar</span>
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  aria-label="Detener timer"
                  disabled={busy}
                  onClick={() => void transition('stopToDraft')}
                >
                  <Square aria-hidden="true" className="size-4" />
                  <span className="hidden sm:inline">Detener</span>
                </Button>
              </div>
            </div>
          </div>
          {actionError && <p className="mt-2 text-sm text-danger" role="alert">{actionError}</p>}
        </section>
      )}
    </div>
  );
}
