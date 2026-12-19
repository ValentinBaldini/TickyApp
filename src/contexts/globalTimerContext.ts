import { createContext } from 'react';
import type { TimerSession } from '../types/timerSession';
import type { StartTimerInput } from '../services/timer.service';

export type GlobalTimerState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty' }
  | {
      status: 'active';
      session: TimerSession;
      ticketCode: string;
      ticketTitle: string;
      projectName: string;
      unavailable: boolean;
      durationMs: number;
    };

export type TimerDraftView = {
  session: TimerSession;
  ticketCode: string;
  ticketTitle: string;
  projectName: string;
  unavailable: boolean;
};

export type GlobalTimerContextValue = {
  state: GlobalTimerState;
  drafts: TimerDraftView[];
  busy: boolean;
  actionError: string | null;
  pendingStart: { request: StartTimerInput; draftId: string | null } | null;
  switchRequest: StartTimerInput | null;
  switchConfirmationOpen: boolean;
  startPickerOpen: boolean;
  shortcutEnabled: boolean;
  requestStart: (request: StartTimerInput) => void;
  openStartPicker: () => void;
  closeStartPicker: () => void;
  confirmSwitch: () => Promise<void>;
  cancelSwitch: () => void;
  cancelPendingStart: () => void;
  transition: (action: 'pause' | 'resume' | 'stopToDraft') => Promise<void>;
  discardDraft: (id: string) => Promise<void>;
  saveDraft: (id: string) => Promise<boolean>;
  updateDraftDescription: (id: string, description: string) => Promise<void>;
  retryPendingStart: () => Promise<void>;
  setShortcutEnabled: (enabled: boolean) => void;
};

export const GlobalTimerContext = createContext<GlobalTimerContextValue | null>(null);
