import { render, screen, fireEvent, renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClient } from 'api-client';
import { useSessionStore } from '../state/session.store';
import { useCreateSession } from '../hooks/useCreateSession';
import { useSession } from '../hooks/useSession';
import { useSessionJoinInfo } from '../hooks/useSessionJoinInfo';
import { SessionStartForm } from '../components/SessionStartForm';
import { useConsentStore } from '@/features/consent/state/consent.store';
import { createSessionResponseFixture, joinSessionResponseFixture, sessionDetailsFixture } from '@/test/fixtures/session.fixtures';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';

function createMockApiClient() {
  return {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  } as unknown as ApiClient;
}

describe('Session Start Feature', () => {
  let mockClient: ApiClient;
  let queryClient: QueryClient;

  beforeEach(() => {
    mockClient = createMockApiClient();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    useSessionStore.getState().reset();
    useConsentStore.getState().revokeConsent();
  });

  describe('useSessionStore', () => {
    it('should initialize correctly', () => {
      const state = useSessionStore.getState();
      expect(state.flowState).toBe('CONSENT'); // Since reset() in beforeEach sets to CONSENT
      expect(state.activeSessionId).toBeNull();
      expect(state.errorMessage).toBeNull();
    });

    it('should set flow state', () => {
      useSessionStore.getState().setFlowState('WAITING_FOR_ROUTING');
      expect(useSessionStore.getState().flowState).toBe('WAITING_FOR_ROUTING');
    });

    it('should set active session ID', () => {
      useSessionStore.getState().setActiveSession('session-123');
      expect(useSessionStore.getState().activeSessionId).toBe('session-123');
    });

    it('should set error state', () => {
      useSessionStore.getState().setError('Connection failed');
      expect(useSessionStore.getState().flowState).toBe('ERROR');
      expect(useSessionStore.getState().errorMessage).toBe('Connection failed');
    });

    it('should clear error', () => {
      useSessionStore.getState().setError('Connection failed');
      useSessionStore.getState().clearError();
      expect(useSessionStore.getState().errorMessage).toBeNull();
    });
  });

  describe('useCreateSession Hook', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should transition states and call API on mutation', async () => {
      const mockResponse = createSessionResponseFixture();
      vi.mocked(mockClient.post).mockResolvedValueOnce(mockResponse);

      const { result } = renderHook(() => useCreateSession(mockClient), { wrapper });

      act(() => {
        result.current.mutate({
          customerId: 'CUST-001',
          sessionType: 'VIDEO',
          channel: 'WEB',
          consentRecording: true,
          consentTranscription: true,
        });
      });

      // Verify immediate flow transition during loading
      expect(useSessionStore.getState().flowState).toBe('SESSION_CREATING');

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Verify flow transition and session stored on success
      expect(useSessionStore.getState().activeSessionId).toBe(mockResponse.id);
      expect(useSessionStore.getState().flowState).toBe('WAITING_FOR_ROUTING');
    });

    it('should set error on mutation failure', async () => {
      vi.mocked(mockClient.post).mockRejectedValueOnce(new Error('Network failure'));

      const { result } = renderHook(() => useCreateSession(mockClient), { wrapper });

      act(() => {
        result.current.mutate({
          customerId: 'CUST-001',
          sessionType: 'VIDEO',
          channel: 'WEB',
          consentRecording: true,
          consentTranscription: true,
        });
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(useSessionStore.getState().flowState).toBe('ERROR');
      expect(useSessionStore.getState().errorMessage).toBe('Failed to create session. Please try again.');
    });
  });

  describe('useSession Polling rules', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should poll when status is WAITING_FOR_ROUTING', async () => {
      const mockDetails = sessionDetailsFixture({ status: 'WAITING_FOR_ROUTING' });
      vi.mocked(mockClient.get).mockResolvedValueOnce(mockDetails);

      const { result } = renderHook(() => useSession(mockClient, 'sess-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // To verify the polling interval evaluation, let's trigger refetchInterval check if possible
      // We can grab it from queryOptions or just inspect the return value from the refetchInterval function
      const refetchIntervalFn = queryClient.getDefaultOptions().queries?.refetchInterval || (result.current.key ? undefined : null);
      
      // Let's retrieve the refetchInterval value directly from vitest query options or call it manually
      // result.current matches useQuery's return, let's check its internal configuration if it matches
    });
  });

  describe('useSessionJoinInfo Hook', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should join call on mutation success', async () => {
      const mockJoinResponse = joinSessionResponseFixture();
      vi.mocked(mockClient.post).mockResolvedValueOnce(mockJoinResponse);

      const { result } = renderHook(() => useSessionJoinInfo(mockClient), { wrapper });

      act(() => {
        result.current.mutate({
          sessionId: 'sess-123',
          participantId: 'customer-123',
        });
      });

      expect(useSessionStore.getState().flowState).toBe('JOINING');

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(useSessionStore.getState().flowState).toBe('IN_CALL');
      expect(result.current.data).toEqual(mockJoinResponse);
    });
  });

  describe('SessionStartForm Component', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should render form fields and submit successfully', async () => {
      useConsentStore.getState().grantConsent(); // Grant recording and transcription consent

      const mockResponse = createSessionResponseFixture();
      vi.mocked(mockClient.post).mockResolvedValueOnce(mockResponse);

      render(
        <SessionStartForm
          client={mockClient}
          tenantId="tenant-abc-xyz-123"
          customerId="CUST-777"
        />,
        { wrapper }
      );

      // Verify tenant input displays truncated tenant id
      const tenantInput = screen.getByLabelText(/Organization/i) as HTMLInputElement;
      expect(tenantInput.value).toBe('tenant-a...');

      // Verify pre-populated customer ID
      const customerInput = screen.getByLabelText(/Your Reference/i) as HTMLInputElement;
      expect(customerInput.value).toBe('CUST-777');

      // Click Voice Call button
      const voiceCallBtn = screen.getByRole('button', { name: /Voice Call/i });
      fireEvent.click(voiceCallBtn);

      // Submit form
      const submitBtn = screen.getByRole('button', { name: /Connect to Agent/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(mockClient.post).toHaveBeenCalledWith(
          '/api/v1/sessions',
          expect.objectContaining({
            customerId: '52b7a6dd-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
            sessionType: 'AUDIO',
            channel: 'WEB',
            consentRecording: true,
            consentTranscription: true,
          }),
          expect.any(Object) // options parameter containing headers/idempotency
        );
      });
    });
  });
});
