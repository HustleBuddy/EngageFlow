/**
 * Consent hook for feature consumption.
 */

import { useConsentStore } from '../state/consent.store';

export function useConsent() {
  const store = useConsentStore();
  return {
    recordingConsent: store.recordingConsent,
    transcriptionConsent: store.transcriptionConsent,
    consentTimestamp: store.consentTimestamp,
    isFullyConsented: store.isFullyConsented(),
    grantConsent: store.grantConsent,
    revokeConsent: store.revokeConsent,
    toggleRecordingConsent: store.toggleRecordingConsent,
    toggleTranscriptionConsent: store.toggleTranscriptionConsent,
  };
}
