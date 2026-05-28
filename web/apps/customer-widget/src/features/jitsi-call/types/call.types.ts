/** Call state types. */

export type CallConnectionStatus =
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'DEGRADED'
  | 'DISCONNECTED';

export type CallState = {
  readonly connectionStatus: CallConnectionStatus;
  readonly audioMuted: boolean;
  readonly videoMuted: boolean;
  readonly participantCount: number;
  readonly callStartedAt: string | null;
  readonly callEndedAt: string | null;
};
