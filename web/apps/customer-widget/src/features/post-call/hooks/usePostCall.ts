/**
 * Post-call data hook.
 *
 * Fetches final session details after the call has ended.
 */

import { useQuery } from '@tanstack/react-query';
import { ApiClient } from 'api-client';
import { getSession } from '@/features/session-start/api/session.api';

export function usePostCall(client: ApiClient, sessionId: string | null) {
  return useQuery({
    queryKey: ['post-call', sessionId],
    queryFn: () => getSession(client, sessionId!),
    enabled: sessionId !== null,
    staleTime: Infinity, // Post-call data doesn't change
  });
}
