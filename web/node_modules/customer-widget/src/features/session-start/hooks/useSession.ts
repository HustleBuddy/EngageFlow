/**
 * Session details query hook.
 *
 * Polls the session endpoint for status transitions.
 * Active polling is enabled when the session is in a transitional state
 * (waiting for routing, waiting for agent). Polling stops once the session
 * reaches a terminal or active state.
 */

import { useQuery } from '@tanstack/react-query';
import { ApiClient, isTransientApiError } from 'api-client';
import type { EngagementSessionStatus } from '@/shared/types/common.types';
import { getSession } from '../api/session.api';

/** Session statuses that should trigger active polling. */
const POLLING_STATUSES: ReadonlySet<EngagementSessionStatus> = new Set([
  'CREATED',
  'WAITING',
  'WAITING_FOR_ROUTING',
  'AI_ACTIVE',
  'WAITING_FOR_AGENT',
]);

/** Polling interval in milliseconds. */
const POLL_INTERVAL_MS = 3000;

export function useSession(client: ApiClient, sessionId: string | null) {
  return useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => getSession(client, sessionId!),
    enabled: sessionId !== null,
    retry: (failureCount, error) => isTransientApiError(error) && failureCount < 2,
    staleTime: 2000,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && POLLING_STATUSES.has(status)) {
        return POLL_INTERVAL_MS;
      }
      return false;
    },
  });
}
