import { render, screen, fireEvent } from '@testing-library/react';
import { ConsentForm } from '../components/ConsentForm';
import { useConsentStore } from '../state/consent.store';
import { useConsent } from '../hooks/useConsent';
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';

// A simple component to test the useConsent hook
function HookTestComponent() {
  const consent = useConsent();
  return (
    <div>
      <div data-testid="recording">{String(consent.recordingConsent)}</div>
      <div data-testid="transcription">{String(consent.transcriptionConsent)}</div>
      <div data-testid="fully-consented">{String(consent.isFullyConsented)}</div>
      <button data-testid="grant-btn" onClick={consent.grantConsent}>Grant</button>
      <button data-testid="revoke-btn" onClick={consent.revokeConsent}>Revoke</button>
    </div>
  );
}

describe('Consent Feature', () => {
  beforeEach(() => {
    // Reset the Zustand store state before each test
    useConsentStore.getState().revokeConsent();
  });

  describe('useConsentStore', () => {
    it('should initialize with false consent states', () => {
      const state = useConsentStore.getState();
      expect(state.recordingConsent).toBe(false);
      expect(state.transcriptionConsent).toBe(false);
      expect(state.consentTimestamp).toBeNull();
      expect(state.isFullyConsented()).toBe(false);
    });

    it('should grant all consents', () => {
      useConsentStore.getState().grantConsent();
      const state = useConsentStore.getState();
      expect(state.recordingConsent).toBe(true);
      expect(state.transcriptionConsent).toBe(true);
      expect(state.consentTimestamp).not.toBeNull();
      expect(state.isFullyConsented()).toBe(true);
    });

    it('should revoke all consents', () => {
      useConsentStore.getState().grantConsent();
      useConsentStore.getState().revokeConsent();
      const state = useConsentStore.getState();
      expect(state.recordingConsent).toBe(false);
      expect(state.transcriptionConsent).toBe(false);
      expect(state.consentTimestamp).toBeNull();
      expect(state.isFullyConsented()).toBe(false);
    });

    it('should toggle recording consent', () => {
      useConsentStore.getState().toggleRecordingConsent();
      let state = useConsentStore.getState();
      expect(state.recordingConsent).toBe(true);
      expect(state.consentTimestamp).not.toBeNull();

      useConsentStore.getState().toggleRecordingConsent();
      state = useConsentStore.getState();
      expect(state.recordingConsent).toBe(false);
    });

    it('should toggle transcription consent', () => {
      useConsentStore.getState().toggleTranscriptionConsent();
      let state = useConsentStore.getState();
      expect(state.transcriptionConsent).toBe(true);
      expect(state.consentTimestamp).not.toBeNull();

      useConsentStore.getState().toggleTranscriptionConsent();
      state = useConsentStore.getState();
      expect(state.transcriptionConsent).toBe(false);
    });
  });

  describe('useConsent Hook', () => {
    it('should expose store state and methods', () => {
      const { getByTestId } = render(<HookTestComponent />);

      expect(getByTestId('recording').textContent).toBe('false');
      expect(getByTestId('transcription').textContent).toBe('false');
      expect(getByTestId('fully-consented').textContent).toBe('false');

      fireEvent.click(getByTestId('grant-btn'));

      expect(getByTestId('recording').textContent).toBe('true');
      expect(getByTestId('transcription').textContent).toBe('true');
      expect(getByTestId('fully-consented').textContent).toBe('true');

      fireEvent.click(getByTestId('revoke-btn'));

      expect(getByTestId('recording').textContent).toBe('false');
      expect(getByTestId('transcription').textContent).toBe('false');
      expect(getByTestId('fully-consented').textContent).toBe('false');
    });
  });

  describe('ConsentForm Component', () => {
    it('should disable continue button if not fully consented', () => {
      const handleConsentGranted = vi.fn();
      render(<ConsentForm onConsentGranted={handleConsentGranted} />);

      const recordingCheckbox = screen.getByLabelText(/Call Recording/i);
      const transcriptionCheckbox = screen.getByLabelText(/Live Transcription/i);
      const continueBtn = screen.getByRole('button', { name: /Continue/i });

      expect(recordingCheckbox).not.toBeChecked();
      expect(transcriptionCheckbox).not.toBeChecked();
      expect(continueBtn).toBeDisabled();

      // Click continue - should not trigger
      fireEvent.click(continueBtn);
      expect(handleConsentGranted).not.toHaveBeenCalled();
    });

    it('should enable continue button and trigger callback when both checkboxes are checked', () => {
      const handleConsentGranted = vi.fn();
      render(<ConsentForm onConsentGranted={handleConsentGranted} />);

      const recordingCheckbox = screen.getByLabelText(/Call Recording/i);
      const transcriptionCheckbox = screen.getByLabelText(/Live Transcription/i);
      const continueBtn = screen.getByRole('button', { name: /Continue/i });

      fireEvent.click(recordingCheckbox);
      expect(continueBtn).toBeDisabled();

      fireEvent.click(transcriptionCheckbox);
      expect(continueBtn).not.toBeDisabled();

      fireEvent.click(continueBtn);
      expect(handleConsentGranted).toHaveBeenCalledTimes(1);
    });
  });
});
