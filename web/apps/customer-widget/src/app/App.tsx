/**
 * Widget App — Root Component
 *
 * Orchestrates the widget as a state machine:
 * INITIALIZING → CONSENT → SESSION_FORM → SESSION_CREATING →
 * WAITING_FOR_ROUTING → JOINING → IN_CALL → POST_CALL → COMPLETED
 *
 * Each state renders a different feature screen. The flow state is
 * managed by the session store (Zustand). Server state is managed
 * by TanStack Query hooks within each feature.
 */

import { useEffect, useMemo } from 'react';
import { ApiClient } from 'api-client';
import { initializeAuth, getAuthHeaders } from 'auth';
import { useWidgetConfig } from '@/shared/hooks/useWidgetConfig';
import { GlassCard } from '@/shared/components/GlassCard';
import { LoadingSpinner } from '@/shared/components/LoadingSpinner';
import { GlowButton } from '@/shared/components/GlowButton';
import { ConsentForm } from '@/features/consent';
import { SessionStartForm, SessionStatusBadge, useSession, useSessionStore, useSessionJoinInfo } from '@/features/session-start';
import { JitsiCallView } from '@/features/jitsi-call';
import { PostCallSummary } from '@/features/post-call';

export default function App() {
  const config = useWidgetConfig();
  const { flowState, activeSessionId, errorMessage, setFlowState } = useSessionStore();

  // Initialize auth context on mount
  useEffect(() => {
    initializeAuth(config);
    setFlowState('CONSENT');
  }, [config, setFlowState]);

  // Create API client with auth header injection
  const apiClient = useMemo(
    () =>
      new ApiClient({
        baseUrl: config.apiBaseUrl,
        onRequest: ({ init }) => {
          const authHeaders = getAuthHeaders();
          const existingHeaders = (init.headers ?? {}) as Record<string, string>;
          return {
            ...init,
            headers: { ...existingHeaders, ...authHeaders },
          };
        },
      }),
    [config.apiBaseUrl],
  );

  // Poll session status when we have an active session
  const { data: sessionData } = useSession(apiClient, activeSessionId);
  const joinMutation = useSessionJoinInfo(apiClient);

  // React to session status changes
  useEffect(() => {
    if (!sessionData) return;

    switch (sessionData.status) {
      case 'ACTIVE':
      case 'AGENT_ACTIVE':
      case 'AI_ACTIVE':
        if (flowState === 'WAITING_FOR_ROUTING' && !joinMutation.isPending && !joinMutation.data) {
          joinMutation.mutate({
            sessionId: sessionData.id,
            participantId: sessionData.customerId,
          });
        }
        break;
      case 'COMPLETED':
      case 'FAILED':
      case 'CANCELLED':
        if (flowState !== 'POST_CALL' && flowState !== 'COMPLETED') {
          setFlowState('POST_CALL');
        }
        break;
    }
  }, [sessionData, flowState, joinMutation, setFlowState, config.customerDisplayName]);

  const handleStartNew = () => {
    useSessionStore.getState().reset();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 md:p-6">
      {/* Header branding */}
      <div className="w-full max-w-lg">
        {/* In-call view takes full width */}
        {flowState === 'IN_CALL' && joinMutation.data ? (
          <div className="w-full animate-scale-in">
            <JitsiCallView joinInfo={joinMutation.data.jitsiJoinInfo} />
          </div>
        ) : (
          <GlassCard maxWidth="460px" className="mx-auto">
            {/* Widget header */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gradient mb-1">
                EngageFlow
              </h1>
              <p className="text-sm text-muted">
                Secure engagement platform
              </p>
            </div>

            {/* State-driven content */}
            {flowState === 'INITIALIZING' && (
              <LoadingSpinner message="Initializing..." />
            )}

            {flowState === 'CONSENT' && (
              <ConsentForm onConsentGranted={() => setFlowState('SESSION_FORM')} />
            )}

            {flowState === 'SESSION_FORM' && (
              <SessionStartForm
                client={apiClient}
                tenantId={config.tenantId}
                customerId={config.customerDisplayName}
              />
            )}

            {flowState === 'SESSION_CREATING' && (
              <LoadingSpinner message="Creating secure session..." />
            )}

            {flowState === 'WAITING_FOR_ROUTING' && (
              <div className="text-center py-6 animate-fade-in-up">
                {sessionData && (
                  <div className="mb-4">
                    <SessionStatusBadge status={sessionData.status} />
                  </div>
                )}

                <div className="w-12 h-12 mx-auto mb-4 relative">
                  <div className="absolute inset-0 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                  <div className="absolute inset-2 rounded-full border-2 border-primary/20 border-b-primary animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
                </div>

                <h2 className="text-lg font-semibold text-primary-foreground mb-2">
                  We&apos;re finding an advisor
                </h2>
                <p className="text-sm text-muted mb-4">
                  Please wait while we connect you with the right person.
                </p>

                {sessionData && (
                  <div className="mb-6 p-2 rounded-lg bg-black/20 border border-card-border">
                    <span className="text-[10px] uppercase font-bold text-muted block mb-1">
                      Session Reference (Local Dev)
                    </span>
                    <code className="text-xs font-mono text-primary select-all break-all">
                      {sessionData.id}
                    </code>
                  </div>
                )}

                <GlowButton
                  variant="outline"
                  onClick={() => setFlowState('COMPLETED')}
                  id="cancel-call-btn"
                >
                  Cancel
                </GlowButton>
              </div>
            )}

            {flowState === 'JOINING' && (
              <LoadingSpinner message="Joining the call..." />
            )}

            {flowState === 'POST_CALL' && activeSessionId && (
              <PostCallSummary
                client={apiClient}
                sessionId={activeSessionId}
                onStartNew={handleStartNew}
              />
            )}

            {flowState === 'COMPLETED' && (
              <div className="text-center py-6 animate-fade-in">
                <p className="text-muted mb-4">Session ended.</p>
                <GlowButton onClick={handleStartNew} id="restart-widget-btn">
                  Start Over
                </GlowButton>
              </div>
            )}

            {flowState === 'ERROR' && (
              <div className="text-center py-6 animate-fade-in">
                <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-primary-foreground mb-2">
                  Something went wrong
                </h2>
                <p className="text-sm text-destructive mb-6" role="alert">
                  {errorMessage ?? 'An unexpected error occurred.'}
                </p>
                <GlowButton onClick={handleStartNew} id="retry-widget-btn">
                  Try Again
                </GlowButton>
              </div>
            )}
          </GlassCard>
        )}
      </div>
    </div>
  );
}
