/**
 * Session types matching the Session Service API contract.
 */

import type { EngagementSessionStatus, SessionType, Channel } from '@/shared/types/common.types';

/** Request payload for creating a session. */
export type CreateSessionRequest = {
  readonly customerId: string;
  readonly sessionType: SessionType;
  readonly channel: Channel;
  readonly consentRecording: boolean;
  readonly consentTranscription: boolean;
};

/** Response from session creation. */
export type CreateSessionResponse = {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly sessionType: SessionType;
  readonly channel: Channel;
  readonly status: EngagementSessionStatus;
  readonly roomId: string;
  readonly jitsiRoomName: string;
  readonly correlationId: string;
  readonly createdAt: string;
};

/** Full session details response. */
export type SessionDetailsResponse = {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly sessionType: SessionType;
  readonly channel: Channel;
  readonly status: EngagementSessionStatus;
  readonly roomId: string;
  readonly jitsiRoomName: string;
  readonly correlationId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly participants: ReadonlyArray<SessionParticipant>;
};

/** Session participant information. */
export type SessionParticipant = {
  readonly id: string;
  readonly participantId: string;
  readonly role: 'CUSTOMER' | 'AGENT' | 'AI';
  readonly joinedAt: string;
  readonly leftAt: string | null;
};

/** Request payload for joining a session. */
export type JoinSessionRequest = {
  readonly participantId: string;
  readonly role: 'CUSTOMER' | 'AGENT' | 'AI';
};

/** Response from joining a session (includes Jitsi join info). */
export type JoinSessionResponse = {
  readonly sessionId: string;
  readonly status: EngagementSessionStatus;
  readonly jitsiJoinInfo: {
    readonly domain: string;
    readonly roomName: string;
    readonly jwt: string;
    readonly displayName: string;
    readonly participantRole: 'CUSTOMER' | 'AGENT' | 'AI_BOT' | 'SUPERVISOR';
  };
};
