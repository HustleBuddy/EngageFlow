import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClient } from 'api-client';
import { initializeAuth, getAuth } from 'auth';
import { validateEntryToken } from '../api/entryToken.api';
import { useEntryToken } from '../hooks/useEntryToken';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';

// Create a mock helper for ApiClient
function createMockApiClient() {
  return {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
  } as unknown as ApiClient;
}

describe('Entry Token Feature', () => {
  let mockClient: ApiClient;
  let queryClient: QueryClient;

  beforeEach(() => {
    mockClient = createMockApiClient();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false, // Disable retries for easier test assertion
        },
      },
    });

    // Initialize clean auth context
    initializeAuth({
      tenantId: 'test-tenant-123',
      apiBaseUrl: 'http://localhost:8080',
      entryToken: 'token-abc',
      entryPoint: 'WEB_WIDGET',
    });
  });

  describe('validateEntryToken API wrapper', () => {
    it('should post to validate-token endpoint with token payload', async () => {
      const mockResult = {
        valid: true,
        tenantId: 'test-tenant-123',
        customerId: 'customer-123',
        expiresAt: '2026-06-01T00:00:00Z',
      };

      vi.mocked(mockClient.post).mockResolvedValueOnce(mockResult);

      const result = await validateEntryToken(mockClient, 'some-token');

      expect(mockClient.post).toHaveBeenCalledWith('/api/v1/auth/validate-token', {
        token: 'some-token',
      });
      expect(result).toEqual(mockResult);
    });
  });

  describe('useEntryToken Hook', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    it('should return dev-mode safe payload if no token is provided', async () => {
      const { result } = renderHook(() => useEntryToken(mockClient, undefined), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual({
        valid: true,
        tenantId: '',
        customerId: undefined,
        expiresAt: undefined,
      });

      expect(mockClient.post).not.toHaveBeenCalled();
    });

    it('should call validateEntryToken and update auth context on success', async () => {
      const mockResult = {
        valid: true,
        tenantId: 'test-tenant-123',
        customerId: 'customer-123',
        expiresAt: '2026-06-01T00:00:00Z',
      };

      vi.mocked(mockClient.post).mockResolvedValueOnce(mockResult);

      const { result } = renderHook(() => useEntryToken(mockClient, 'token-abc'), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockResult);
      expect(mockClient.post).toHaveBeenCalledWith('/api/v1/auth/validate-token', {
        token: 'token-abc',
      });

      // Verify that the auth context is updated
      const auth = getAuth();
      expect(auth?.customerId).toBe('customer-123');
      expect(auth?.tokenExpiry).toBe('2026-06-01T00:00:00Z');
    });

    it('should not update auth context if token is invalid', async () => {
      const mockResult = {
        valid: false,
        tenantId: 'test-tenant-123',
      };

      vi.mocked(mockClient.post).mockResolvedValueOnce(mockResult);

      const { result } = renderHook(() => useEntryToken(mockClient, 'invalid-token'), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockResult);

      // Verify that auth context customerId remains undefined
      const auth = getAuth();
      expect(auth?.customerId).toBeUndefined();
    });
  });
});
