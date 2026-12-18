/**
 * Jitsi Meet Adapter for the EngageFlow platform.
 *
 * Wraps the Jitsi Meet External API (loaded via script tag) behind a typed
 * adapter interface. All Jitsi SDK interactions are isolated here so that
 * feature components never import Jitsi SDK directly.
 *
 * Architecture decision: The adapter is a class (not a hook) so it can be
 * used from both React components (via useJitsiCall hook) and non-React
 * contexts if needed. The hook owns lifecycle management (mount/unmount).
 *
 * Security: The adapter never generates room names or JWTs. It only
 * consumes JitsiJoinInfo provided by the backend.
 */

import { EVENT_NORMALIZERS, MONITORED_EVENTS } from './events';
import type {
  JitsiAdapterState,
  JitsiConfig,
  JitsiEventHandler,
  JitsiJoinInfo,
  JitsiMeetExternalApi,
  JitsiMeetExternalApiOptions,
} from './types';

/** Default toolbar buttons for customer participants. */
const CUSTOMER_TOOLBAR_BUTTONS: ReadonlyArray<string> = [
  'microphone',
  'camera',
  'hangup',
  'tileview',
  'fullscreen',
];

/** Default toolbar buttons for agent participants. */
const AGENT_TOOLBAR_BUTTONS: ReadonlyArray<string> = [
  'microphone',
  'camera',
  'hangup',
  'desktop',
  'tileview',
  'fullscreen',
  'chat',
  'settings',
  'raisehand',
];

/** Global reference to JitsiMeetExternalAPI constructor loaded via script tag. */
declare global {
  interface Window {
    JitsiMeetExternalAPI: new (
      domain: string,
      options: JitsiMeetExternalApiOptions,
    ) => JitsiMeetExternalApi;
  }
}

export class JitsiMeetAdapter {
  private api: JitsiMeetExternalApi | null = null;
  private state: JitsiAdapterState = 'IDLE';
  private eventHandlers: Set<JitsiEventHandler> = new Set();
  private boundHandlers: Map<string, (...args: unknown[]) => void> = new Map();

  /**
   * Initialize the Jitsi Meet iframe in the specified container.
   *
   * @param containerId - DOM element ID where the iframe will be mounted
   * @param joinInfo - Backend-provided join information
   * @param config - Optional configuration overrides
   * @throws Error if the container element is not found or JitsiMeetExternalAPI is not loaded
   */
  public initialize(
    containerId: string,
    joinInfo: JitsiJoinInfo,
    config?: JitsiConfig,
  ): void {
    if (this.state !== 'IDLE' && this.state !== 'DISPOSED') {
      this.dispose();
    }

    const container = document.getElementById(containerId);
    if (!container) {
      this.updateState('ERROR');
      throw new Error(`Jitsi container element not found: ${containerId}`);
    }

    if (typeof window.JitsiMeetExternalAPI === 'undefined') {
      this.updateState('ERROR');
      throw new Error(
        'JitsiMeetExternalAPI is not loaded. Ensure the Jitsi External API script is included in your HTML.',
      );
    }

    this.updateState('INITIALIZING');

    try {
      const toolbarButtons = config?.toolbarButtons ?? this.getDefaultToolbar(joinInfo.participantRole);

      // Public meet.jit.si instance rejects local signed JWTs.
      // Clear JWT in local development if using the public server.
      const jwtToken = joinInfo.domain === 'meet.jit.si' ? '' : joinInfo.jwt;

      this.api = new window.JitsiMeetExternalAPI(joinInfo.domain, {
        roomName: joinInfo.roomName,
        jwt: jwtToken,
        parentNode: container,
        width: config?.width ?? '100%',
        height: config?.height ?? '100%',
        configOverwrite: {
          startWithAudioMuted: config?.startWithAudioMuted ?? false,
          startWithVideoMuted: config?.startWithVideoMuted ?? false,
          toolbarButtons: [...toolbarButtons],
          prejoinConfig: { enabled: false },
          disableDeepLinking: true,
          disableInviteFunctions: true,
          enableClosePage: false,
          readOnlyName: true,
          // The host apps render their own header/timer; hide Jitsi's room
          // name overlay (e.g. "Meet 8D0938...") and duplicate call timer.
          hideConferenceSubject: true,
          hideConferenceTimer: true,
          // A hidden toolbar (customer widget) should not slide in on hover.
          ...(toolbarButtons.length === 0 && { toolbarConfig: { initialTimeout: 0, timeout: 0, alwaysVisible: false } }),
          ...(config?.enableBackgroundBlur && {
            backgroundAlpha: 0.5,
          }),
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_BRAND_WATERMARK: false,
          TOOLBAR_ALWAYS_VISIBLE: config?.showToolbar ?? joinInfo.participantRole !== 'CUSTOMER',
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          HIDE_INVITE_MORE_HEADER: true,
        },
        userInfo: {
          displayName: joinInfo.displayName,
        },
      });

      // Modify the allow attribute of the Jitsi iframe to permit unload to suppress Chrome/Edge console violations
      try {
        const iframe = this.api.getIFrame();
        if (iframe) {
          const currentAllow = iframe.getAttribute('allow') || '';
          if (currentAllow && !currentAllow.includes('unload')) {
            iframe.setAttribute('allow', `${currentAllow}; unload`);
          } else if (!currentAllow) {
            iframe.setAttribute('allow', 'unload');
          }
        }
      } catch (err) {
        // Safe fallback in case getIFrame is not supported
      }

      this.attachEventListeners();
    } catch (error: unknown) {
      this.updateState('ERROR');
      throw error;
    }
  }

  /**
   * Subscribe to normalized Jitsi events.
   * Returns an unsubscribe function.
   */
  public onEvent(handler: JitsiEventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => {
      this.eventHandlers.delete(handler);
    };
  }

  /**
   * Toggle audio mute state.
   */
  public toggleAudio(): void {
    this.api?.executeCommand('toggleAudio');
  }

  /**
   * Toggle video mute state.
   */
  public toggleVideo(): void {
    this.api?.executeCommand('toggleVideo');
  }

  /**
   * End the call and trigger cleanup.
   */
  public hangup(): void {
    this.api?.executeCommand('hangup');
  }

  /**
   * Check if audio is currently muted.
   */
  public async isAudioMuted(): Promise<boolean> {
    return this.api?.isAudioMuted() ?? true;
  }

  /**
   * Check if video is currently muted.
   */
  public async isVideoMuted(): Promise<boolean> {
    return this.api?.isVideoMuted() ?? true;
  }

  /**
   * Get current number of participants in the room.
   */
  public getParticipantCount(): number {
    return this.api?.getNumberOfParticipants() ?? 0;
  }

  /**
   * Get current adapter state.
   */
  public getState(): JitsiAdapterState {
    return this.state;
  }

  /**
   * Clean up the Jitsi iframe and all event listeners.
   * Safe to call multiple times.
   */
  public dispose(): void {
    this.detachEventListeners();

    if (this.api) {
      try {
        this.api.dispose();
      } catch {
        // Jitsi may throw if already disposed — safe to ignore
      }
      this.api = null;
    }

    this.eventHandlers.clear();
    this.updateState('DISPOSED');
  }

  private attachEventListeners(): void {
    if (!this.api) return;

    for (const eventName of MONITORED_EVENTS) {
      const handler = (...args: unknown[]): void => {
        const normalizer = EVENT_NORMALIZERS[eventName];
        if (normalizer) {
          const normalized = normalizer(...args);
          this.handleNormalizedEvent(normalized);
          this.emitEvent(normalized);
        }
      };

      this.boundHandlers.set(eventName, handler);
      this.api.on(eventName, handler);
    }
  }

  private detachEventListeners(): void {
    if (!this.api) return;

    for (const [eventName, handler] of this.boundHandlers) {
      try {
        this.api.removeListener(eventName, handler);
      } catch {
        // Safe to ignore if listener was already removed
      }
    }

    this.boundHandlers.clear();
  }

  /**
   * Update adapter state based on normalized events.
   */
  private handleNormalizedEvent(event: { type: string }): void {
    switch (event.type) {
      case 'CONNECTION_ESTABLISHED':
      case 'VIDEO_CONFERENCE_JOINED':
        this.updateState('CONNECTED');
        break;
      case 'CONNECTION_FAILED':
        this.updateState('ERROR');
        break;
      case 'CONNECTION_DISCONNECTED':
        this.updateState('DISCONNECTED');
        break;
      case 'READY_TO_CLOSE':
      case 'VIDEO_CONFERENCE_LEFT':
        this.dispose();
        break;
    }
  }

  private emitEvent(event: Parameters<JitsiEventHandler>[0]): void {
    for (const handler of this.eventHandlers) {
      try {
        handler(event);
      } catch {
        // Event handler errors must not crash the adapter
      }
    }
  }

  private updateState(state: JitsiAdapterState): void {
    this.state = state;
  }

  private getDefaultToolbar(role: JitsiJoinInfo['participantRole']): ReadonlyArray<string> {
    switch (role) {
      case 'AGENT':
      case 'SUPERVISOR':
        return AGENT_TOOLBAR_BUTTONS;
      case 'CUSTOMER':
      case 'AI_BOT':
      default:
        return CUSTOMER_TOOLBAR_BUTTONS;
    }
  }
}
