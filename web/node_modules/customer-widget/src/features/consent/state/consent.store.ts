/**
 * Consent state store (Zustand).
 *
 * Ephemeral client-side consent state. Never persisted to localStorage.
 * Consent is passed in the session creation payload so the backend
 * can record it through the Compliance Service.
 */

import { create } from 'zustand';
import type { ConsentState } from '../types/consent.types';

type ConsentStore = ConsentState & {
  readonly grantConsent: () => void;
  readonly revokeConsent: () => void;
  readonly toggleRecordingConsent: () => void;
  readonly toggleTranscriptionConsent: () => void;
  readonly isFullyConsented: () => boolean;
};

export const useConsentStore = create<ConsentStore>((set, get) => ({
  recordingConsent: false,
  transcriptionConsent: false,
  consentTimestamp: null,

  grantConsent: () =>
    set({
      recordingConsent: true,
      transcriptionConsent: true,
      consentTimestamp: new Date().toISOString(),
    }),

  revokeConsent: () =>
    set({
      recordingConsent: false,
      transcriptionConsent: false,
      consentTimestamp: null,
    }),

  toggleRecordingConsent: () =>
    set((state) => ({
      recordingConsent: !state.recordingConsent,
      consentTimestamp: !state.recordingConsent ? new Date().toISOString() : state.consentTimestamp,
    })),

  toggleTranscriptionConsent: () =>
    set((state) => ({
      transcriptionConsent: !state.transcriptionConsent,
      consentTimestamp: !state.transcriptionConsent ? new Date().toISOString() : state.consentTimestamp,
    })),

  isFullyConsented: () => {
    const state = get();
    return state.recordingConsent && state.transcriptionConsent;
  },
}));
