/**
 * Jitsi event normalization.
 *
 * Translates raw Jitsi Meet External API event payloads into typed
 * platform events. This layer prevents raw Jitsi SDK types from
 * leaking into feature components.
 */

import type { JitsiAdapterEvent } from './types';

/**
 * Map of raw Jitsi event names to their normalizers.
 * Each normalizer receives the raw Jitsi callback arguments and returns
 * a typed JitsiAdapterEvent.
 */
export const EVENT_NORMALIZERS: Record<
  string,
  ((...args: unknown[]) => JitsiAdapterEvent) | undefined
> = {
  videoConferenceJoined: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'VIDEO_CONFERENCE_JOINED',
      roomName: String(d?.['roomName'] ?? ''),
    };
  },

  videoConferenceLeft: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'VIDEO_CONFERENCE_LEFT',
      roomName: String(d?.['roomName'] ?? ''),
    };
  },

  participantJoined: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'PARTICIPANT_JOINED',
      participantId: String(d?.['id'] ?? ''),
      displayName: String(d?.['displayName'] ?? ''),
    };
  },

  participantLeft: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'PARTICIPANT_LEFT',
      participantId: String(d?.['id'] ?? ''),
    };
  },

  readyToClose: (): JitsiAdapterEvent => ({
    type: 'READY_TO_CLOSE',
  }),

  connectionEstablished: (): JitsiAdapterEvent => ({
    type: 'CONNECTION_ESTABLISHED',
  }),

  connectionFailed: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'CONNECTION_FAILED',
      error: String(d?.['error'] ?? 'Unknown connection error'),
    };
  },

  connectionDisconnected: (): JitsiAdapterEvent => ({
    type: 'CONNECTION_DISCONNECTED',
  }),

  audioMuteStatusChanged: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'AUDIO_MUTE_CHANGED',
      muted: Boolean(d?.['muted']),
    };
  },

  videoMuteStatusChanged: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'VIDEO_MUTE_CHANGED',
      muted: Boolean(d?.['muted']),
    };
  },

  displayNameChange: (data: unknown): JitsiAdapterEvent => {
    const d = data as Record<string, unknown>;
    return {
      type: 'DISPLAY_NAME_CHANGED',
      participantId: String(d?.['id'] ?? ''),
      displayName: String(d?.['displayname'] ?? ''),
    };
  },
};

/** Names of all Jitsi events we subscribe to. */
export const MONITORED_EVENTS = Object.keys(EVENT_NORMALIZERS);
