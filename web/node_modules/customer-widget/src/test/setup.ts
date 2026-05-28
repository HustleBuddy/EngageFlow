/**
 * Test setup for the customer widget.
 *
 * Configures testing-library matchers and mocks for
 * Jitsi External API, WebSocket, and crypto.
 */

import '@testing-library/jest-dom';

// Mock crypto.randomUUID for Node.js test environment
if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      randomUUID: () =>
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        }),
    },
  });
}

// Mock JitsiMeetExternalAPI
(globalThis as Record<string, unknown>)['JitsiMeetExternalAPI'] = class MockJitsiApi {
  private listeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();

  constructor(_domain: string, _options: unknown) {
    // Mock constructor
  }

  executeCommand(_command: string, ..._args: unknown[]) {
    // Mock command execution
  }

  on(event: string, handler: (...args: unknown[]) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
  }

  removeListener(event: string, handler: (...args: unknown[]) => void) {
    this.listeners.get(event)?.delete(handler);
  }

  dispose() {
    this.listeners.clear();
  }

  isAudioMuted() {
    return Promise.resolve(false);
  }

  isVideoMuted() {
    return Promise.resolve(false);
  }

  getNumberOfParticipants() {
    return 1;
  }
};

// Mock WebSocket
class MockWebSocket {
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  close() {
    this.onclose?.(new CloseEvent('close'));
  }
}

(globalThis as Record<string, unknown>)['WebSocket'] = MockWebSocket;
