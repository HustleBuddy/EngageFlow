/**
 * Test fixtures for session-related tests.
 *
 * Factory functions that produce valid test data matching
 * the backend API contract. Never use hardcoded real data.
 */

import type { CreateSessionResponse, SessionDetailsResponse, JoinSessionResponse } from '@/features/session-start';
import type { EngagementSessionStatus, SessionType, Channel } from '@/shared/types/common.types';

/** Default tenant ID for tests. */
export const TEST_TENANT_ID = 'test-tenant-00000000-0000-0000-0000-000000000001';

/** Default session ID for tests. */
export const TEST_SESSION_ID = 'test-session-00000000-0000-0000-0000-000000000001';

/** Default customer ID for tests. */
export const TEST_CUSTOMER_ID = 'test-customer-00000000-0000-0000-0000-000000000001';

export function createSessionResponseFixture(
  overrides?: Partial<CreateSessionResponse>,
): CreateSessionResponse {
  return {
    id: TEST_SESSION_ID,
    tenantId: TEST_TENANT_ID,
    customerId: TEST_CUSTOMER_ID,
    sessionType: 'VIDEO' as SessionType,
    channel: 'WEB' as Channel,
    status: 'CREATED' as EngagementSessionStatus,
    roomId: 'room-test-001',
    jitsiRoomName: 'meet-test-abcd-session-efgh',
    correlationId: 'test-correlation-001',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export function sessionDetailsFixture(
  overrides?: Partial<SessionDetailsResponse>,
): SessionDetailsResponse {
  return {
    ...createSessionResponseFixture(),
    updatedAt: new Date().toISOString(),
    participants: [],
    ...overrides,
  };
}

export function joinSessionResponseFixture(
  overrides?: Partial<JoinSessionResponse>,
): JoinSessionResponse {
  return {
    sessionId: TEST_SESSION_ID,
    status: 'ACTIVE' as EngagementSessionStatus,
    jitsiJoinInfo: {
      domain: 'meet.jit.si',
      roomName: 'meet-test-abcd-session-efgh',
      jwt: 'test-jwt-token',
      displayName: 'Test Customer',
      participantRole: 'CUSTOMER',
    },
    ...overrides,
  };
}
