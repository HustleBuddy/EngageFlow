/**
 * EngageFlow Realtime Client Package
 *
 * Provides WebSocket-based realtime communication with typed messages,
 * automatic reconnection, and connection state tracking.
 */

export { RealtimeClient } from './client';

export type {
  ConnectionState,
  RealtimeMessageEnvelope,
  SessionStatusMessage,
  TranscriptSegmentMessage,
  AiSuggestionMessage,
  ParticipantMessage,
  RealtimeMessage,
  ChannelSubscription,
  RealtimeClientConfig,
} from './types';
