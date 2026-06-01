/**
 * Session start form component.
 *
 * Allows the customer to enter their information and select
 * the session type (video/audio) before creating an engagement session.
 */

import { useState } from 'react';
import { ApiClient } from 'api-client';
import { GlowButton } from '@/shared/components/GlowButton';
import { useConsent } from '@/features/consent';
import { useCreateSession } from '../hooks/useCreateSession';
import type { SessionType } from '@/shared/types/common.types';

type SessionStartFormProps = {
  readonly client: ApiClient;
  readonly tenantId: string;
  readonly customerId?: string;
};

const isUuid = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

const toUuid = (val: string) => {
  if (isUuid(val)) return val;
  let hash = 0;
  for (let i = 0; i < val.length; i++) {
    hash = val.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hex = Math.abs(hash).toString(16).padEnd(32, 'a');
  return `${hex.substring(0, 8)}-${hex.substring(8, 12)}-4${hex.substring(12, 15)}-a${hex.substring(15, 18)}-${hex.substring(18, 30)}`;
};

export function SessionStartForm({ client, tenantId, customerId }: SessionStartFormProps) {
  const [customerRef, setCustomerRef] = useState(customerId ?? '');
  const [sessionType, setSessionType] = useState<SessionType>('VIDEO');
  const { recordingConsent, transcriptionConsent } = useConsent();
  const createSession = useCreateSession(client);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerRef.trim()) return;

    createSession.mutate({
      customerId: toUuid(customerRef.trim()),
      sessionType,
      channel: 'WEB',
      consentRecording: recordingConsent,
      consentTranscription: transcriptionConsent,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="animate-fade-in-up space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-primary-foreground mb-1">
          Start a Consultation
        </h2>
        <p className="text-sm text-muted">
          Connect with our team through a secure {sessionType.toLowerCase()} call.
        </p>
      </div>

      {/* Tenant context (read-only display) */}
      <div>
        <label
          htmlFor="widget-tenant"
          className="block text-xs text-muted mb-1.5 font-medium"
        >
          Organization
        </label>
        <input
          id="widget-tenant"
          type="text"
          value={tenantId.substring(0, 8) + '...'}
          readOnly
          className="input-field opacity-60 cursor-not-allowed"
          tabIndex={-1}
        />
      </div>

      {/* Customer reference */}
      <div>
        <label
          htmlFor="widget-customer"
          className="block text-xs text-muted mb-1.5 font-medium"
        >
          Your Reference <span className="text-destructive">*</span>
        </label>
        <input
          id="widget-customer"
          type="text"
          placeholder="e.g. CUST-1092 or your email"
          value={customerRef}
          onChange={(e) => setCustomerRef(e.target.value)}
          required
          className="input-field"
          autoComplete="off"
        />
      </div>

      {/* Session type selector */}
      <div>
        <label className="block text-xs text-muted mb-2 font-medium">
          Session Type
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSessionType('VIDEO')}
            className={`
              flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200
              ${sessionType === 'VIDEO'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-card-border text-muted hover:border-card-border-active hover:text-primary-foreground'
              }
            `}
            aria-pressed={sessionType === 'VIDEO'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <span className="text-xs font-medium">Video Call</span>
          </button>

          <button
            type="button"
            onClick={() => setSessionType('AUDIO')}
            className={`
              flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200
              ${sessionType === 'AUDIO'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-card-border text-muted hover:border-card-border-active hover:text-primary-foreground'
              }
            `}
            aria-pressed={sessionType === 'AUDIO'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
            <span className="text-xs font-medium">Voice Call</span>
          </button>
        </div>
      </div>

      <GlowButton
        type="submit"
        loading={createSession.isPending}
        disabled={!customerRef.trim()}
        fullWidth
        id="session-start-btn"
      >
        {createSession.isPending ? 'Connecting...' : 'Connect to Agent'}
      </GlowButton>

      {createSession.isError && (
        <p className="text-sm text-destructive text-center animate-fade-in" role="alert">
          {createSession.error instanceof Error ? createSession.error.message : 'Failed to create session'}
        </p>
      )}
    </form>
  );
}
