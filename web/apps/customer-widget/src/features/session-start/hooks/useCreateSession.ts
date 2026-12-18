/**
 * Session creation mutation hook.
 *
 * Creates an engagement session with idempotency key for safe retries.
 * On success, transitions the widget to WAITING_FOR_ROUTING state.
 */

import { useMutation } from '@tanstack/react-query';
import { ApiClient, isTransientApiError, isApiError } from 'api-client';
import { createIdempotencyKey } from '@/shared/utils/idempotency';
import { createSession, ensureCustomerToken } from '../api/session.api';
import { useSessionStore } from '../state/session.store';
import type { CreateSessionRequest } from '../types/session.types';

export function useCreateSession(client: ApiClient) {
  const { setActiveSession, setFlowState, setError } = useSessionStore();

  return useMutation({
    mutationFn: async (request: CreateSessionRequest) => {
      await ensureCustomerToken(client);
      return createSession(client, request, createIdempotencyKey());
    },

    onMutate: () => {
      setFlowState('SESSION_CREATING');
    },

    onSuccess: (response) => {
      setActiveSession(response.id);
      setFlowState('WAITING_FOR_ROUTING');
    },

    onError: (error) => {
      if (isApiError(error)) {
        setError(error.toUserMessage());
      } else {
        setError('Failed to create session. Please try again.');
      }
    },

    retry: (failureCount, error) =>
      isTransientApiError(error) && failureCount < 2,
  });
}
