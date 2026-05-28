/**
 * Session join info hook.
 *
 * Requests Jitsi join information from the backend when the session
 * is ready for the customer to join the call.
 */

import { useMutation } from '@tanstack/react-query';
import { ApiClient, isApiError } from 'api-client';
import { joinSession } from '../api/session.api';
import { useSessionStore } from '../state/session.store';

export function useSessionJoinInfo(client: ApiClient) {
  const { setFlowState, setError } = useSessionStore();

  return useMutation({
    mutationFn: ({ sessionId, participantId }: { sessionId: string; participantId: string }) =>
      joinSession(client, sessionId, {
        participantId,
        role: 'CUSTOMER',
      }),

    onMutate: () => {
      setFlowState('JOINING');
    },

    onSuccess: () => {
      setFlowState('IN_CALL');
    },

    onError: (error) => {
      if (isApiError(error)) {
        setError(error.toUserMessage());
      } else {
        setError('Failed to join the session. Please try again.');
      }
    },
  });
}
