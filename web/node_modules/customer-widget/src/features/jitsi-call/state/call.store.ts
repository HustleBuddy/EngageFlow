/**
 * Call state store (Zustand).
 *
 * Tracks ephemeral call-level state: mute toggles, connection status,
 * participant count. This is local UI state, not server state.
 */

import { create } from 'zustand';
import type { CallConnectionStatus, CallState } from '../types/call.types';

type CallStore = CallState & {
  readonly setConnectionStatus: (status: CallConnectionStatus) => void;
  readonly setAudioMuted: (muted: boolean) => void;
  readonly setVideoMuted: (muted: boolean) => void;
  readonly setParticipantCount: (count: number) => void;
  readonly startCall: () => void;
  readonly endCall: () => void;
  readonly reset: () => void;
};

export const useCallStore = create<CallStore>((set) => ({
  connectionStatus: 'CONNECTING',
  audioMuted: false,
  videoMuted: false,
  participantCount: 0,
  callStartedAt: null,
  callEndedAt: null,

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setAudioMuted: (audioMuted) => set({ audioMuted }),
  setVideoMuted: (videoMuted) => set({ videoMuted }),
  setParticipantCount: (participantCount) => set({ participantCount }),

  startCall: () =>
    set({
      connectionStatus: 'CONNECTED',
      callStartedAt: new Date().toISOString(),
      callEndedAt: null,
    }),

  endCall: () =>
    set({
      connectionStatus: 'DISCONNECTED',
      callEndedAt: new Date().toISOString(),
    }),

  reset: () =>
    set({
      connectionStatus: 'CONNECTING',
      audioMuted: false,
      videoMuted: false,
      participantCount: 0,
      callStartedAt: null,
      callEndedAt: null,
    }),
}));
