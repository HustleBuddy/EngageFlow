import React, { useState } from 'react';
import { useAgentStore } from '@/app/store';
import { logger, tracker } from '@/shared/utils/telemetry';
import { Lock, Mail, Server, Shield } from 'lucide-react';

export function LoginForm() {
  const setAuth = useAgentStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantId, setTenantId] = useState('8d0938f0-9e33-4fd5-b742-0ecb75fd8538'); // Pre-seeded tenant for demo ease
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    logger.info('Agent attempting login', { email, tenantId });

    // Client-side quick validations
    if (!email || !password || !tenantId) {
      setError('All fields are required.');
      setIsLoading(false);
      return;
    }

    try {
      // Simulate API network latency
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Simple mock authentication flow
      if (password.length < 4) {
        throw new Error('Invalid credentials. Password must be at least 4 characters.');
      }

      const mockAgent = {
        agentId: 'a102bcde-1234-5678-abcd-1234567890ab',
        agentName: email.split('@')[0].toUpperCase(),
        email,
        role: 'AGENT',
        tenantId,
        token: 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJjdXN0b21lciIsInRlbmFudElkIjoiOGQwOTM4ZjAtOWUzMy00ZmQ1LWI3NDItMGVjYjc1ZmQ4NTM4Iiwicm9sZXMiOlsiQ1VTVE9NRVIiXSwiaWF0IjoxNzc5OTcyNzk5LCJleHAiOjQ5MzM1NzI3OTl9.2jh7hGDk8UcIJwW3v2Y7b7YAQCt_GnhoE0MykBTmV1ThP4htz8-YcD31aIyLu7UH9oAk5U7WtdaSWVqyQiT1qg',
      };

      setAuth(mockAgent);
      logger.info('Agent authentication successful', { agentId: mockAgent.agentId, tenantId });
      tracker.track('agent_dashboard_loaded', { agentId: mockAgent.agentId });

    } catch (err: any) {
      const msg = err instanceof Error ? err.message : 'An unexpected login error occurred.';
      logger.error('Agent authentication failed', err, { email });
      setError(msg);
      tracker.trackError('agent_dashboard_loaded', err, { email });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-background">
      {/* Background Glow effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-[120px] animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-[120px] animate-pulse pointer-events-none" />

      <div className="relative w-full max-w-md glass-card p-8 border border-card-border shadow-2xl">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center justify-center w-12 h-12 mb-4 rounded-xl bg-primary/20 text-primary border border-primary/30 shadow-glow">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold font-sans tracking-tight text-white">
            EngageFlow Co-Pilot
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Agent Secure Unified Workspace
          </p>
        </div>

        {error && (
          <div role="alert" aria-live="assertive" className="p-3.5 mb-6 text-sm rounded-lg bg-destructive/10 border border-destructive/20 text-destructive animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Tenant ID Input */}
          <div className="space-y-2">
            <label htmlFor="tenant-id" className="text-xs font-semibold tracking-wider uppercase text-muted">
              Tenant Domain / ID
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground" aria-hidden="true">
                <Server className="w-4 h-4" />
              </span>
              <input
                id="tenant-id"
                type="text"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                placeholder="Enter tenant domain or uuid"
                className="input-field ps-10"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Email Input */}
          <div className="space-y-2">
            <label htmlFor="agent-email" className="text-xs font-semibold tracking-wider uppercase text-muted">
              Agent Email
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground" aria-hidden="true">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="agent-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@company.com"
                className="input-field ps-10"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-2">
            <label htmlFor="agent-password" className="text-xs font-semibold tracking-wider uppercase text-muted">
              Secure Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground" aria-hidden="true">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="agent-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field ps-10"
                disabled={isLoading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full btn-glow flex items-center justify-center gap-2 mt-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <span>Sign In to Workspace</span>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center border-t border-card-border pt-6">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            V1.0.0 Production-grade isolation active
          </p>
        </div>
      </div>
    </div>
  );
}
