/**
 * Post-call summary component.
 *
 * Thank you screen displayed after the call ends, with session
 * summary information and option to start a new session.
 */

import { ApiClient } from 'api-client';
import { usePostCall } from '../hooks/usePostCall';
import { GlowButton } from '@/shared/components/GlowButton';
import { LoadingSpinner } from '@/shared/components/LoadingSpinner';
import { SessionStatusBadge } from '@/features/session-start';

type PostCallSummaryProps = {
  readonly client: ApiClient;
  readonly sessionId: string;
  readonly onStartNew: () => void;
};

export function PostCallSummary({ client, sessionId, onStartNew }: PostCallSummaryProps) {
  const { data: session, isLoading } = usePostCall(client, sessionId);

  if (isLoading) {
    return <LoadingSpinner message="Loading session summary..." />;
  }

  return (
    <div className="text-center animate-fade-in-up">
      {/* Success icon */}
      <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-5">
        <svg
          className="w-8 h-8 text-success"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>

      <h2 className="text-xl font-bold text-primary-foreground mb-2">
        Thank You!
      </h2>

      <p className="text-sm text-muted mb-6 leading-relaxed">
        Your engagement session has ended. We appreciate your time
        and hope we were able to help.
      </p>

      {/* Session details */}
      {session && (
        <div className="glass-card p-4 mb-6 text-start">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-muted font-medium">Session Status</span>
            <SessionStatusBadge status={session.status} />
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Session ID</span>
              <span className="text-primary-foreground font-mono text-xs">
                {session.id.substring(0, 8)}...
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted">Type</span>
              <span className="text-primary-foreground">
                {session.sessionType}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted">Participants</span>
              <span className="text-primary-foreground">
                {session.participants.length}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted">Started</span>
              <span className="text-primary-foreground text-xs">
                {new Date(session.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      )}

      <GlowButton onClick={onStartNew} fullWidth id="start-new-session-btn">
        Start New Session
      </GlowButton>
    </div>
  );
}
