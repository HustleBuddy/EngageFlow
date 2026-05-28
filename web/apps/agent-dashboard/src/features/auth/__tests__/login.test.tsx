import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { LoginForm } from '../components/LoginForm';
import { useAgentStore } from '@/app/store';

describe('LoginForm Component', () => {
  beforeEach(() => {
    useAgentStore.getState().resetStore();
  });

  it('renders brand header and input fields correctly', () => {
    render(<LoginForm />);

    expect(screen.getByText('EngageFlow Co-Pilot')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('agent@company.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter tenant domain or uuid')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Workspace/i })).toBeInTheDocument();
  });

  it('submits simulated details successfully and transitions store state', async () => {
    render(<LoginForm />);

    const tenantInput = screen.getByPlaceholderText('Enter tenant domain or uuid');
    const emailInput = screen.getByPlaceholderText('agent@company.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /Sign In to Workspace/i });

    // Enter details
    fireEvent.change(tenantInput, { target: { value: 'my-tenant-uuid' } });
    fireEvent.change(emailInput, { target: { value: 'alice@company.com' } });
    fireEvent.change(passwordInput, { target: { value: 'mysecretpass' } });

    // Submit
    fireEvent.click(submitBtn);

    await waitFor(() => {
      const state = useAgentStore.getState();
      expect(state.auth).not.toBeNull();
      expect(state.auth?.email).toBe('alice@company.com');
      expect(state.auth?.tenantId).toBe('my-tenant-uuid');
      expect(state.availability).toBe('AVAILABLE');
    }, { timeout: 2000 });
  });

  it('displays error message on empty credentials submission', async () => {
    render(<LoginForm />);

    const tenantInput = screen.getByPlaceholderText('Enter tenant domain or uuid');
    const submitBtn = screen.getByRole('button', { name: /Sign In to Workspace/i });

    // Clear pre-populated tenant input to trigger error
    fireEvent.change(tenantInput, { target: { value: '' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('All fields are required.')).toBeInTheDocument();
    });
  });
});
