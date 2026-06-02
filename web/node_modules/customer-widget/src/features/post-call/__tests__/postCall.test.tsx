import { render, screen, fireEvent, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClient } from 'api-client';
import { usePostCall } from '../hooks/usePostCall';
import { PostCallSummary } from '../components/PostCallSummary';
import { sessionDetailsFixture } from '@/test/fixtures/session.fixtures';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';

function createMockApiClient() {
  return {
    get: vi.fn(),
  } as unknown as ApiClient;
}

describe('Post Call Feature', () => {
  let mockClient: ApiClient;
  let queryClient: QueryClient;

  beforeEach(() => {
    mockClient = createMockApiClient();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  describe('usePostCall Hook', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should fetch session details for post-call summary', async () => {
      const mockSession = sessionDetailsFixture({
        id: 'sess-abc-12345678',
        status: 'COMPLETED',
        participants: [],
        createdAt: '2026-05-28T10:00:00Z',
      });
      vi.mocked(mockClient.get).mockResolvedValueOnce(mockSession);

      const { result } = renderHook(() => usePostCall(mockClient, 'sess-abc-12345678'), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockClient.get).toHaveBeenCalledWith('/api/v1/sessions/sess-abc-12345678');
      expect(result.current.data).toEqual(mockSession);
    });
  });

  describe('PostCallSummary Component', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should render loading spinner while fetching data', () => {
      vi.mocked(mockClient.get).mockReturnValueOnce(new Promise(() => {})); // remains pending to test loading state

      render(
        <PostCallSummary
          client={mockClient}
          sessionId="sess-abc-12345678"
          onStartNew={vi.fn()}
        />,
        { wrapper }
      );

      expect(screen.getAllByText(/Loading session summary\.\.\./i).length).toBeGreaterThan(0);
    });

    it('should render session summary details on load and handle start new click', async () => {
      const mockSession = sessionDetailsFixture({
        id: 'sess-abc-12345678',
        status: 'COMPLETED',
        sessionType: 'VIDEO',
        participants: [
          { id: '1', participantId: 'part-1', role: 'CUSTOMER', joinedAt: '', leftAt: null },
          { id: '2', participantId: 'part-2', role: 'AGENT', joinedAt: '', leftAt: null },
        ],
        createdAt: '2026-05-28T10:00:00Z',
      });
      vi.mocked(mockClient.get).mockResolvedValueOnce(mockSession);

      const onStartNew = vi.fn();

      render(
        <PostCallSummary
          client={mockClient}
          sessionId="sess-abc-12345678"
          onStartNew={onStartNew}
        />,
        { wrapper }
      );

      // Wait for loader to disappear and text to render
      await waitFor(() => {
        expect(screen.queryAllByText(/Loading session summary\.\.\./i).length).toBe(0);
      });

      expect(screen.getByText(/Thank You!/i)).toBeInTheDocument();
      expect(screen.getByText(/Your engagement session has ended/i)).toBeInTheDocument();

      // Verify stats details
      expect(screen.getByText(/sess-abc/i)).toBeInTheDocument(); // Truncated ID
      expect(screen.getByText('VIDEO')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument(); // Participants count

      // Verify status badge
      expect(screen.getByText(/completed/i)).toBeInTheDocument();

      // Click "Start New Session"
      const ctaBtn = screen.getByRole('button', { name: /Start New Session/i });
      fireEvent.click(ctaBtn);

      expect(onStartNew).toHaveBeenCalledTimes(1);
    });
  });
});
