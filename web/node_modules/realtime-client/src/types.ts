/**
 * Realtime message types for the EngageFlow platform.
 *
 * All realtime messages follow a discriminated union pattern with
 * required envelope fields (type, schemaVersion, tenantId, occurredAt).
 */

/** Connection state for the realtime client. */
export type ConnectionState =
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'DISCONNECTED';

/** Base envelope for all realtime messages. */
export type RealtimeMessageEnvelope = {
  readonly type: string;
  readonly schemaVersion: number;
  readonly tenantId: string;
  readonly sessionId?: string;
  readonly occurredAt: string;
};

/** Session status update message. */
export type SessionStatusMessage = RealtimeMessageEnvelope & {
  readonly type: 'session.status.updated';
  readonly payload: {
    readonly sessionId: string;
    readonly status: string;
    readonly previousStatus: string;
  };
};

/** Transcript segment update message. */
export type TranscriptSegmentMessage = RealtimeMessageEnvelope & {
  readonly type: 'transcript.segment.updated';
  readonly payload: {
    readonly segmentId: string;
    readonly sessionId: string;
    readonly speaker: 'CUSTOMER' | 'AGENT' | 'AI_BOT' | 'SYSTEM';
    readonly text: string;
    readonly isFinal: boolean;
    readonly confidence?: number;
    readonly language?: string;
  };
};

/** AI suggestion generated message. */
export type AiSuggestionMessage = RealtimeMessageEnvelope & {
  readonly type: 'ai.suggestion.generated';
  readonly payload: {
    readonly sessionId: string;
    readonly suggestedResponse: string;
    readonly confidence: number;
    readonly requiresHumanReview: boolean;
  };
};

/** Participant joined/left message. */
export type ParticipantMessage = RealtimeMessageEnvelope & {
  readonly type: 'session.participant.joined' | 'session.participant.left';
  readonly payload: {
    readonly sessionId: string;
    readonly participantId: string;
    readonly role: 'CUSTOMER' | 'AGENT' | 'AI_BOT';
    readonly displayName?: string;
  };
};

/** Discriminated union of all known realtime message types. */
export type RealtimeMessage =
  | SessionStatusMessage
  | TranscriptSegmentMessage
  | AiSuggestionMessage
  | ParticipantMessage;

/** Subscription configuration for a realtime channel. */
export type ChannelSubscription = {
  readonly channel: string;
  readonly onMessage: (msg: RealtimeMessage) => void;
  readonly onConnect?: () => void;
  readonly onDisconnect?: () => void;
  readonly onReconnect?: () => void;
  readonly onStateChange?: (state: ConnectionState) => void;
};

/** Configuration for the realtime client. */
export type RealtimeClientConfig = {
  /** WebSocket server URL. */
  readonly url: string;
  /** Maximum reconnection attempts before giving up. Default: 10. */
  readonly maxRetries?: number;
  /** Base delay in ms for exponential backoff. Default: 1000. */
  readonly baseDelayMs?: number;
  /** Maximum delay in ms between reconnection attempts. Default: 30000. */
  readonly maxDelayMs?: number;
};
