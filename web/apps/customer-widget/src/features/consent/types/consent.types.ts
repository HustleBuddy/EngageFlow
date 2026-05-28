/** Consent types. */
export type ConsentState = {
  readonly recordingConsent: boolean;
  readonly transcriptionConsent: boolean;
  readonly consentTimestamp: string | null;
};
