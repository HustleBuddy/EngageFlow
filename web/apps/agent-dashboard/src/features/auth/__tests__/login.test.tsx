import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LoginForm } from '../components/LoginForm';
import { useAgentStore } from '@/app/store';

describe('LoginForm Component', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    useAgentStore.getState().resetStore();
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('renders brand header and input fields correctly', () => {
    render(<LoginForm />);

    expect(screen.getByText('EngageFlow Co-Pilot')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('agent@company.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter tenant domain or uuid')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Workspace/i })).toBeInTheDocument();
  });

  it('submits credentials to /api/v1/auth/login and transitions store state', async () => {
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'prod-jwt-token', refreshToken: 'rt-1', tokenType: 'Bearer', expiresIn: 86400 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ username: 'alice@company.com', tenantId: 'my-tenant-uuid', role: 'ADMIN' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    render(<LoginForm />);

    const tenantInput = screen.getByPlaceholderText('Enter tenant domain or uuid');
    const emailInput = screen.getByPlaceholderText('agent@company.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /Sign In to Workspace/i });

    fireEvent.change(tenantInput, { target: { value: 'my-tenant-uuid' } });
    fireEvent.change(emailInput, { target: { value: 'alice@company.com' } });
    fireEvent.change(passwordInput, { target: { value: 'mysecretpass' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      const state = useAgentStore.getState();
      expect(state.auth).not.toBeNull();
      expect(state.auth?.agentId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
      expect(state.auth?.email).toBe('alice@company.com');
      expect(state.auth?.tenantId).toBe('my-tenant-uuid');
      expect(state.auth?.role).toBe('ADMIN');
      expect(state.auth?.token).toBe('prod-jwt-token');
      expect(state.availability).toBe('AVAILABLE');
    });
  });

  it('displays API error message when login fails', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Invalid credentials provided' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText('agent@company.com'), { target: { value: 'alice@company.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials provided')).toBeInTheDocument();
    });
  });

  it('displays error message on empty credentials submission', async () => {
    render(<LoginForm />);

    const tenantInput = screen.getByPlaceholderText('Enter tenant domain or uuid');
    const submitBtn = screen.getByRole('button', { name: /Sign In to Workspace/i });

    fireEvent.change(tenantInput, { target: { value: '' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('All fields are required.')).toBeInTheDocument();
    });
  });
});
