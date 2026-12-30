import { liveQuery } from 'dexie';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { db } from '../../db/database';
import { GlobalTimerContext } from '../../contexts/globalTimerContext';
import type { TimerDraftView, GlobalTimerState } from '../../contexts/globalTimerContext';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { timerService } from '../../services/timer.dexie';
import { timerDraftService } from '../../services/timerDraft.dexie';
import type { StartTimerInput } from '../../services/timer.service';
import type { TimerSession } from '../../types/timerSession';
import { calculateTimerDurationMs } from '../../utils/timerDuration';
import {
  formatTimerDocumentTitle,
  getTimerStartBehavior,
  shouldHandleTimerShortcut,
} from '../../utils/timerInteractions';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

const SHORTCUT_KEY = 'ticky-timer-shortcut-enabled';

type TimerSnapshot = {
  active: { session: TimerSession; ticketCode: string; ticketTitle: string; projectName: string; unavailable: boolean } | null;
  drafts: TimerDraftView[];
};

async function readTimerSnapshot(): Promise<TimerSnapshot> {
  return db.transaction('r', db.timerSessions, db.tickets, db.projects, async () => {
    const sessions = await db.timerSessions.toArray();
    const activeSessions = sessions.filter((session) => session.status === 'running' || session.status === 'paused');
    if (activeSessions.length > 1) throw new Error('Se encontraron varias sesiones activas.');
    const draftSessions = sessions.filter((session) => session.status === 'stopped-draft');
    const ticketIds = [...new Set([...activeSessions, ...draftSessions].map((session) => session.ticketId))];
    const projectIds = [...new Set([...activeSessions, ...draftSessions].map((session) => session.projectId))];
    const [tickets, projects] = await Promise.all([
      Promise.all(ticketIds.map((id) => db.tickets.get(id))),
      Promise.all(projectIds.map((id) => db.projects.get(id))),
    ]);
    const ticketMap = new Map(tickets.filter((ticket) => ticket != null).map((ticket) => [ticket!.id, ticket!]));
    const projectMap = new Map(projects.filter((project) => project != null).map((project) => [project!.id, project!]));
    const getNames = (session: TimerSession) => {
      const ticket = ticketMap.get(session.ticketId);
      const project = projectMap.get(session.projectId);
      return {
        ticketCode: ticket?.code ?? 'Ticket no disponible',
        ticketTitle: ticket?.title ?? '',
        projectName: project?.name ?? 'Proyecto no disponible',
        unavailable: !ticket || !ticket.active || !project || !project.active,
      };
    };
    const session = activeSessions[0];
    return {
      active: session ? { session, ...getNames(session) } : null,
      drafts: draftSessions.map((draft) => ({ session: draft, ...getNames(draft) })),
    };
  });
}

function initialShortcutPreference(): boolean {
  try {
    return window.localStorage.getItem(SHORTCUT_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function GlobalTimerProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<TimerSnapshot | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [switchRequest, setSwitchRequest] = useState<StartTimerInput | null>(null);
  const [pendingStart, setPendingStart] = useState<{ request: StartTimerInput; draftId: string | null } | null>(null);
  const [startPickerOpen, setStartPickerOpen] = useState(false);
  const [shortcutEnabled, setShortcutEnabledState] = useState(initialShortcutPreference);
  const locked = useRef(false);
  const lastRequest = useRef<StartTimerInput | null>(null);
  const originalTitle = useRef(document.title);
  const stateRef = useRef<GlobalTimerState>({ status: 'loading' });
  const { tickets } = useTickets();
  const { projects } = useProjects();
  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);
  const availableTickets = useMemo(
    () => tickets.filter((ticket) => ticket.active && projectMap.get(ticket.projectId)?.active),
    [tickets, projectMap],
  );

  useEffect(() => {
    const subscription = liveQuery(readTimerSnapshot).subscribe({
      next: (result) => { setSnapshot(result); setLoadError(false); setNow(Date.now()); },
      error: () => setLoadError(true),
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  let state: GlobalTimerState;
  if (loadError) state = { status: 'error', message: 'No se pudo leer el timer guardado.' };
  else if (!snapshot) state = { status: 'loading' };
  else if (!snapshot.active) state = { status: 'empty' };
  else {
    try {
      state = { ...snapshot.active, status: 'active', durationMs: calculateTimerDurationMs(snapshot.active.session, now) };
    } catch {
      state = { status: 'error', message: 'No se pudo calcular el tiempo del timer guardado.' };
    }
  }
  const shortcutTimerId = state.status === 'active' ? state.session.id : '';

  useEffect(() => { stateRef.current = state; }, [state]);

  const lockAction = useCallback(() => {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setActionError(null);
    return true;
  }, []);
  const unlockAction = useCallback(() => {
    locked.current = false;
    setBusy(false);
  }, []);

  const start = useCallback(async (request: StartTimerInput) => {
    if (!lockAction()) return;
    try {
      await timerService.start(request);
      lastRequest.current = request;
      setPendingStart(null);
      setSwitchRequest(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo iniciar el timer.');
    } finally {
      unlockAction();
    }
  }, [lockAction, unlockAction]);

  const requestStart = useCallback((request: StartTimerInput) => {
    if (pendingStart) {
      setActionError('Descartá el borrador anterior o cancelá el inicio pendiente antes de pedir otro.');
      return;
    }
    const currentState = stateRef.current;
    const active = currentState.status === 'active'
      ? { ticketId: currentState.session.ticketId, projectId: currentState.session.projectId }
      : null;
    const behavior = getTimerStartBehavior(active, request);
    if (behavior === 'already-running') return;
    if (behavior === 'confirm-switch') setSwitchRequest(request);
    else void start(request);
  }, [pendingStart, start]);

  const transition = useCallback(async (action: 'pause' | 'resume' | 'stopToDraft') => {
    if (!lockAction()) return;
    try {
      await timerService[action]();
      setNow(Date.now());
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo guardar el cambio del timer.');
    } finally {
      unlockAction();
    }
  }, [lockAction, unlockAction]);

  const confirmSwitch = useCallback(async () => {
    if (!switchRequest || !lockAction()) return;
    try {
      const draft = await timerService.stopToDraft();
      setPendingStart({ request: switchRequest, draftId: draft.id });
      lastRequest.current = switchRequest;
      setSwitchRequest(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo detener el timer actual.');
    } finally {
      unlockAction();
    }
  }, [switchRequest, lockAction, unlockAction]);

  const cancelSwitch = useCallback(() => setSwitchRequest(null), []);
  const cancelPendingStart = useCallback(() => setPendingStart(null), []);
  const retryPendingStart = useCallback(async () => {
    if (!pendingStart || pendingStart.draftId || !lockAction()) return;
    try {
      await timerService.start(pendingStart.request);
      lastRequest.current = pendingStart.request;
      setPendingStart(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo iniciar el timer solicitado.');
    } finally {
      unlockAction();
    }
  }, [pendingStart, lockAction, unlockAction]);

  const discardDraft = useCallback(async (id: string) => {
    if (!lockAction()) return;
    try {
      await timerService.discardDraft(id);
      if (pendingStart?.draftId === id) {
        try {
          await timerService.start(pendingStart.request);
          lastRequest.current = pendingStart.request;
          setPendingStart(null);
        } catch (error) {
          setPendingStart({ request: pendingStart.request, draftId: null });
          setActionError(error instanceof Error ? error.message : 'El borrador se descartó, pero no se pudo iniciar el timer solicitado.');
        }
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo descartar el borrador.');
    } finally {
      unlockAction();
    }
  }, [pendingStart, lockAction, unlockAction]);

  const saveDraft = useCallback(async (id: string) => {
    if (!lockAction()) return false;
    try {
      await timerDraftService.saveAsTimeEntry(id);
      if (pendingStart?.draftId === id) {
        try {
          await timerService.start(pendingStart.request);
          lastRequest.current = pendingStart.request;
          setPendingStart(null);
        } catch (error) {
          setPendingStart({ request: pendingStart.request, draftId: null });
          setActionError(error instanceof Error ? error.message : 'La carga se guardó, pero no se pudo iniciar el timer solicitado.');
        }
      }
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo guardar la carga. El borrador sigue disponible.');
      return false;
    } finally {
      unlockAction();
    }
  }, [pendingStart, lockAction, unlockAction]);

  const updateDraftDescription = useCallback(async (id: string, description: string) => {
    try {
      await timerDraftService.updateDescription(id, description);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo guardar la descripción del borrador.');
    }
  }, []);

  const setShortcutEnabled = useCallback((enabled: boolean) => {
    setShortcutEnabledState(enabled);
    try { window.localStorage.setItem(SHORTCUT_KEY, String(enabled)); } catch { /* La preferencia sigue activa durante esta sesión. */ }
  }, []);

  const openStartPicker = useCallback(() => setStartPickerOpen(true), []);
  const closeStartPicker = useCallback(() => setStartPickerOpen(false), []);

  useEffect(() => {
    if (state.status === 'active' && state.session.status === 'running') {
      document.title = formatTimerDocumentTitle(state.durationMs);
    } else {
      document.title = originalTitle.current;
    }
  }, [state]);

  useEffect(() => () => { document.title = originalTitle.current; }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!shortcutEnabled || !shouldHandleTimerShortcut({
        key: event.key,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        repeat: event.repeat,
        dialogOpen: Boolean(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]')),
        target: target ? { tagName: target.tagName, isContentEditable: target.isContentEditable } : null,
      })) return;
      event.preventDefault();
      if (state.status === 'active') void transition('stopToDraft');
      else if (lastRequest.current) requestStart(lastRequest.current);
      else openStartPicker();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [shortcutEnabled, state.status, shortcutTimerId, transition, requestStart, openStartPicker]);

  const contextValue = useMemo(() => ({
    state,
    drafts: snapshot?.drafts ?? [],
    busy,
    actionError,
    pendingStart,
    switchRequest,
    switchConfirmationOpen: switchRequest !== null,
    startPickerOpen,
    shortcutEnabled,
    requestStart,
    openStartPicker,
    closeStartPicker,
    confirmSwitch,
    cancelSwitch,
    cancelPendingStart,
    transition,
    discardDraft,
    saveDraft,
    updateDraftDescription,
    retryPendingStart,
    setShortcutEnabled,
  }), [state, snapshot, busy, actionError, pendingStart, switchRequest, startPickerOpen, shortcutEnabled,
    requestStart, openStartPicker, closeStartPicker, confirmSwitch, cancelSwitch, cancelPendingStart,
    transition, discardDraft, saveDraft, updateDraftDescription, retryPendingStart, setShortcutEnabled]);

  return (
    <GlobalTimerContext.Provider value={contextValue}>
      {children}
      <Modal open={startPickerOpen} title="¿En qué ticket vas a trabajar?" onClose={closeStartPicker}>
        <p className="mb-4 text-sm text-ink-muted">Elegí un ticket activo para iniciar el timer.</p>
        <div className="grid max-h-[60vh] gap-2 overflow-y-auto">
          {availableTickets.length === 0 ? (
            <p className="py-4 text-center text-sm text-ink-muted">No hay tickets activos con un proyecto activo.</p>
          ) : availableTickets.map((ticket) => (
            <Button
              key={ticket.id}
              variant="secondary"
              className="justify-start py-3 text-left"
              onClick={() => { closeStartPicker(); requestStart({ ticketId: ticket.id, projectId: ticket.projectId }); }}
            >
              <span className="min-w-0">
                <span className="block font-semibold">{ticket.code} · {projectMap.get(ticket.projectId)?.name}</span>
                <span className="block break-words text-sm font-normal text-ink-muted">{ticket.title}</span>
              </span>
            </Button>
          ))}
        </div>
      </Modal>
      <ConfirmDialog
        open={switchRequest !== null}
        title="¿Cambiar de timer?"
        description="El timer actual se detendrá y quedará como borrador. El siguiente empezará cuando guardes o descartes ese borrador. El inicio pendiente se conserva mientras esta ventana siga abierta."
        confirmLabel="Detener y continuar después"
        cancelLabel="Seguir con el actual"
        onConfirm={() => void confirmSwitch()}
        onCancel={cancelSwitch}
      />
    </GlobalTimerContext.Provider>
  );
}
