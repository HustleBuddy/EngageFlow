/**
 * Consent form component.
 *
 * Displays consent checkboxes for call recording and transcription
 * before allowing session creation. Fully accessible with keyboard
 * navigation and screen reader support.
 */

import { useConsent } from '../hooks/useConsent';
import { GlowButton } from '@/shared/components/GlowButton';

type ConsentFormProps = {
  readonly onConsentGranted: () => void;
};

export function ConsentForm({ onConsentGranted }: ConsentFormProps) {
  const {
    recordingConsent,
    transcriptionConsent,
    isFullyConsented,
    toggleRecordingConsent,
    toggleTranscriptionConsent,
  } = useConsent();

  const handleContinue = () => {
    if (isFullyConsented) {
      onConsentGranted();
    }
  };

  return (
    <div className="animate-fade-in-up">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
          <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-primary-foreground">
            Privacy &amp; Consent
          </h2>
          <p className="text-xs text-muted">
            Your privacy matters to us
          </p>
        </div>
      </div>

      <p className="text-sm text-muted mb-6 leading-relaxed">
        To provide you with the best support experience, we need your consent
        for the following. You can withdraw consent at any time.
      </p>

      <div className="space-y-4 mb-8">
        <label
          htmlFor="consent-recording"
          className="flex items-start gap-3 p-3 rounded-lg border border-card-border hover:border-card-border-active transition-all duration-200 cursor-pointer group"
        >
          <input
            id="consent-recording"
            type="checkbox"
            checked={recordingConsent}
            onChange={toggleRecordingConsent}
            className="mt-0.5 w-4 h-4 rounded border-card-border text-primary focus:ring-primary focus:ring-offset-0 bg-input accent-primary"
          />
          <div>
            <span className="text-sm font-medium text-primary-foreground group-hover:text-primary transition-colors">
              Call Recording
            </span>
            <p className="text-xs text-muted mt-0.5">
              I consent to this call being recorded for quality assurance and training purposes.
            </p>
          </div>
        </label>

        <label
          htmlFor="consent-transcription"
          className="flex items-start gap-3 p-3 rounded-lg border border-card-border hover:border-card-border-active transition-all duration-200 cursor-pointer group"
        >
          <input
            id="consent-transcription"
            type="checkbox"
            checked={transcriptionConsent}
            onChange={toggleTranscriptionConsent}
            className="mt-0.5 w-4 h-4 rounded border-card-border text-primary focus:ring-primary focus:ring-offset-0 bg-input accent-primary"
          />
          <div>
            <span className="text-sm font-medium text-primary-foreground group-hover:text-primary transition-colors">
              Live Transcription
            </span>
            <p className="text-xs text-muted mt-0.5">
              I consent to AI-powered transcription to assist with resolving my request.
            </p>
          </div>
        </label>
      </div>

      <GlowButton
        onClick={handleContinue}
        disabled={!isFullyConsented}
        fullWidth
        id="consent-continue-btn"
      >
        Continue
      </GlowButton>
    </div>
  );
}
