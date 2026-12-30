import { useState } from 'react';
import { Check, Pause, Play, Square, Timer } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';
import { formatTimerDuration } from '../../utils/timerDisplay';
import { LONG_TIMER_WARNING_MS } from '../../utils/timerInteractions';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Input } from '../ui/Input';

export function GlobalTimerSlot() {
  const { state, drafts, busy, actionError, transition, discardDraft, saveDraft, updateDraftDescription, pendingStart, cancelPendingStart, retryPendingStart } = useGlobalTimer();
  const [draftToDiscard, setDraftToDiscard] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState(false);
  const selectedDraft = drafts.find(({ session }) => session.id === draftToDiscard);

  return (
    <div
      className="sticky top-[7.25rem] z-20 mx-auto w-full max-w-6xl px-4 pt-[env(safe-area-inset-top)] sm:px-6 md:top-3 md:mb-3 lg:px-8"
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
        <section id="global-timer" tabIndex={-1} className="rounded-panel border-outline border-stroke bg-surface/95 p-3 shadow-raised backdrop-blur focus-visible:outline-2 focus-visible:outline-focus sm:px-4" aria-label="Timer activo">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-activity-subtle text-activity-ink" aria-hidden="true">
                <span className="size-2.5 animate-pulse rounded-full bg-activity" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-words font-semibold text-ink">{state.ticketCode}</span>
                  <Badge tone={state.session.status === 'running' ? 'timer' : 'muted'}>
                    {state.session.status === 'running' ? 'En marcha' : 'En pausa'}
                  </Badge>
                  {state.unavailable && <Badge tone="warning">Ticket o proyecto inactivo</Badge>}
                </div>
                <p className="break-words text-sm text-ink-muted">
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
          {state.durationMs >= LONG_TIMER_WARNING_MS && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-control border-outline border-activity/40 bg-activity-subtle px-3 py-2 text-sm text-activity-ink" role="status">
              <span><Timer aria-hidden="true" className="mr-2 inline size-4" />Este timer lleva más de 8 horas.</span>
              <Button variant="secondary" size="sm" onClick={() => {
                const timer = document.getElementById('global-timer');
                timer?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                timer?.focus();
              }}>Volver al timer</Button>
            </div>
          )}
        </section>
      )}
      {actionError && <div className="mt-2 rounded-panel border-outline border-danger bg-danger-subtle px-4 py-2 text-sm text-danger shadow-soft" role="alert">{actionError}</div>}
      {saveNotice && drafts.length === 0 && <div className="mt-2 rounded-panel border-outline border-success bg-success-subtle px-4 py-2 text-sm text-success shadow-soft" role="status">Carga registrada correctamente.</div>}
      {pendingStart?.draftId === null && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-panel border-outline border-warning bg-warning-subtle px-4 py-3 text-sm text-ink" role="status">
          <span>La carga anterior ya se resolvió, pero el timer siguiente todavía no pudo iniciarse.</span>
          <Button size="sm" disabled={busy} onClick={() => void retryPendingStart()}>Reintentar inicio</Button>
        </div>
      )}
      {drafts.map(({ session, ticketCode, ticketTitle, projectName, unavailable }) => (
        <section key={session.id} className="mt-2 rounded-panel border-outline border-stroke bg-surface px-4 py-3 shadow-soft" aria-label={`Borrador del timer ${ticketCode}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">Borrador · {ticketCode}</p>
              <p className="text-sm text-ink-muted">{ticketTitle ? `${ticketTitle} · ` : ''}{projectName} · {formatTimerDuration(session.accumulatedMs)} · USD {session.hourlyRate}/h</p>
              {unavailable && <p className="mt-1 text-xs text-ink-muted">El ticket o proyecto está inactivo. La carga conservará el ticket original.</p>}
              {pendingStart?.draftId === session.id && <p className="mt-1 text-xs font-medium text-activity-ink">El timer siguiente empezará después de guardar o descartar este borrador.</p>}
            </div>
            {pendingStart?.draftId === session.id && <Button variant="ghost" size="sm" disabled={busy} onClick={cancelPendingStart}>Cancelar inicio siguiente</Button>}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
            <label className="block text-xs font-medium text-ink-muted">
              Descripción <span className="font-normal">(opcional)</span>
              <Input
                className="mt-1"
                maxLength={500}
                value={session.description ?? ''}
                placeholder="¿En qué trabajaste?"
                disabled={busy}
                onChange={(event) => void updateDraftDescription(session.id, event.target.value)}
              />
            </label>
            <Button size="sm" disabled={busy} onClick={() => { setSaveNotice(false); void saveDraft(session.id).then(setSaveNotice); }}>
              <Check aria-hidden="true" className="size-4" /> Guardar carga
            </Button>
            <Button variant="danger" size="sm" disabled={busy} onClick={() => setDraftToDiscard(session.id)}>
              {pendingStart?.draftId === session.id ? 'Descartar y empezar' : 'Descartar borrador'}
            </Button>
          </div>
        </section>
      ))}
      <ConfirmDialog
        open={draftToDiscard !== null}
        title="¿Descartar el borrador?"
        description={selectedDraft ? `Se eliminarán ${formatTimerDuration(selectedDraft.session.accumulatedMs)} del timer de ${selectedDraft.ticketCode}. Esta acción no se puede deshacer.${pendingStart?.draftId === selectedDraft.session.id ? ' Después se iniciará el timer que pediste.' : ''}` : undefined}
        confirmLabel={pendingStart?.draftId === draftToDiscard ? 'Descartar y empezar' : 'Descartar borrador'}
        danger
        confirmDisabled={busy}
        cancelDisabled={busy}
        onConfirm={() => {
          if (draftToDiscard) void discardDraft(draftToDiscard).then(() => setDraftToDiscard(null));
        }}
        onCancel={() => setDraftToDiscard(null)}
      />
    </div>
  );
}
