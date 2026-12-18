/**
 * Session API wrappers.
 *
 * Typed API functions for session lifecycle operations.
 * All calls go through the api-client package for correlation ID
 * tracking, idempotency, and retry handling.
 */

import { ApiClient } from 'api-client';
import { getAuth, isTokenValid, updateAuth } from 'auth';
import type {
  CreateSessionRequest,
  CreateSessionResponse,
  JoinSessionRequest,
  JoinSessionResponse,
  SessionDetailsResponse,
} from '../types/session.types';

/**
 * Provision an ephemeral guest customer JWT when the widget is opened
 * standalone without an embedding host entryToken.
 */
export async function ensureCustomerToken(client: ApiClient): Promise<void> {
  const auth = getAuth();
  if (!auth || isTokenValid()) {
    return;
  }

  const guestSuffix = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const username = `guest-${guestSuffix}`;
  const email = `${username}@guest.engageflow.local`;
  const password = crypto.randomUUID();

  await client.post('/api/v1/auth/register/customer', {
    tenantId: auth.tenantId,
    username,
    password,
    email,
  });

  const loginResponse = await client.post<{ token: string }>('/api/v1/auth/login', {
    tenantId: auth.tenantId,
    username,
    password,
  });

  updateAuth({ entryToken: loginResponse.token });
}

/**
 * Create a new engagement session.
 * Uses idempotency key for safe retries.
 */
export async function createSession(
  client: ApiClient,
  request: CreateSessionRequest,
  idempotencyKey: string,
): Promise<CreateSessionResponse> {
  return client.post<CreateSessionResponse>(
    '/api/v1/sessions',
    request,
    { idempotencyKey },
  );
}

/**
 * Get session details by ID.
 * Used for polling session status transitions.
 */
export async function getSession(
  client: ApiClient,
  sessionId: string,
): Promise<SessionDetailsResponse> {
  return client.get<SessionDetailsResponse>(`/api/v1/sessions/${sessionId}`);
}

/**
 * Join an existing session as a participant.
 * Returns Jitsi join information for the iframe.
 */
export async function joinSession(
  client: ApiClient,
  sessionId: string,
  request: JoinSessionRequest,
): Promise<JoinSessionResponse> {
  const response = await client.post<{
    domain: string;
    roomName: string;
    jwt: string;
    displayName: string;
    role: string;
  }>(
    `/api/v1/sessions/${sessionId}/jitsi/join-info`,
    {
      participantId: request.participantId,
      role: request.role,
      displayName: 'Customer', // Use a standard name for customers
    }
  );

  return {
    sessionId,
    status: 'ACTIVE',
    jitsiJoinInfo: {
      domain: response.domain,
      roomName: response.roomName,
      jwt: response.jwt,
      displayName: response.displayName,
      participantRole: response.role as any,
    },
  };
}
