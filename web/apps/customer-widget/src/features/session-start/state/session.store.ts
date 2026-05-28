/**
 * Session state store (Zustand).
 *
 * Manages the active session ID and widget flow state transitions.
 * Server state (session details) is managed by TanStack Query — this
 * store only tracks ephemeral UI state.
 */

import { create } from 'zustand';
import type { WidgetFlowState } from '@/shared/types/common.types';

type SessionStore = {
  readonly flowState: WidgetFlowState;
  readonly activeSessionId: string | null;
  readonly errorMessage: string | null;

  readonly setFlowState: (state: WidgetFlowState) => void;
  readonly setActiveSession: (sessionId: string) => void;
  readonly setError: (message: string) => void;
  readonly clearError: () => void;
  readonly reset: () => void;
};

export const useSessionStore = create<SessionStore>((set) => ({
  flowState: 'INITIALIZING',
  activeSessionId: null,
  errorMessage: null,

  setFlowState: (flowState) => set({ flowState, errorMessage: null }),

  setActiveSession: (sessionId) =>
    set({ activeSessionId: sessionId }),

  setError: (errorMessage) =>
    set({ flowState: 'ERROR', errorMessage }),

  clearError: () => set({ errorMessage: null }),

  reset: () =>
    set({
      flowState: 'CONSENT',
      activeSessionId: null,
      errorMessage: null,
    }),
}));
