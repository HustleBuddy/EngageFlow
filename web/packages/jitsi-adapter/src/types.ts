/**
 * Jitsi Meet adapter types for the EngageFlow platform.
 *
 * These types define the contract between the backend JitsiControlService
 * and the frontend Jitsi integration layer. The adapter normalizes the
 * raw Jitsi External API events into typed platform events.
 */

/** Join information returned by the backend after session join. */
export type JitsiJoinInfo = {
  readonly domain: string;
  readonly roomName: string;
  readonly jwt: string;
  readonly displayName: string;
  readonly participantRole: 'CUSTOMER' | 'AGENT' | 'AI_BOT' | 'SUPERVISOR';
};

/** Configuration overrides for the Jitsi Meet iframe. */
export type JitsiConfig = {
  /** Height of the Jitsi iframe container. Default: '100%'. */
  readonly height?: string;
  /** Width of the Jitsi iframe container. Default: '100%'. */
  readonly width?: string;
  /** Whether to start with audio muted. Default: false. */
  readonly startWithAudioMuted?: boolean;
  /** Whether to start with video muted. Default: false. */
  readonly startWithVideoMuted?: boolean;
  /** Whether to show the Jitsi toolbar. Default: true for agents, false for customers. */
  readonly showToolbar?: boolean;
  /** Visible toolbar buttons. Defaults vary by participant role. */
  readonly toolbarButtons?: ReadonlyArray<string>;
  /** Whether to enable background blur. */
  readonly enableBackgroundBlur?: boolean;
};

/** Normalized Jitsi events emitted by the adapter. */
export type JitsiAdapterEvent =
  | { readonly type: 'VIDEO_CONFERENCE_JOINED'; readonly roomName: string }
  | { readonly type: 'VIDEO_CONFERENCE_LEFT'; readonly roomName: string }
  | { readonly type: 'PARTICIPANT_JOINED'; readonly participantId: string; readonly displayName: string }
  | { readonly type: 'PARTICIPANT_LEFT'; readonly participantId: string }
  | { readonly type: 'READY_TO_CLOSE' }
  | { readonly type: 'CONNECTION_ESTABLISHED' }
  | { readonly type: 'CONNECTION_FAILED'; readonly error: string }
  | { readonly type: 'CONNECTION_DISCONNECTED' }
  | { readonly type: 'AUDIO_MUTE_CHANGED'; readonly muted: boolean }
  | { readonly type: 'VIDEO_MUTE_CHANGED'; readonly muted: boolean }
  | { readonly type: 'DISPLAY_NAME_CHANGED'; readonly participantId: string; readonly displayName: string };

/** Callback type for Jitsi adapter event listeners. */
export type JitsiEventHandler = (event: JitsiAdapterEvent) => void;

/** Connection quality state for the Jitsi call. */
export type JitsiConnectionQuality = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'LOST';

/** State of the Jitsi adapter lifecycle. */
export type JitsiAdapterState =
  | 'IDLE'
  | 'INITIALIZING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'DISCONNECTED'
  | 'ERROR'
  | 'DISPOSED';

/**
 * Jitsi Meet External API type declaration.
 * This is a minimal type definition for the Jitsi Meet IFrame API.
 * The full API is loaded via script tag at runtime.
 */
export interface JitsiMeetExternalApi {
  executeCommand(command: string, ...args: unknown[]): void;
  on(event: string, handler: (...args: unknown[]) => void): void;
  removeListener(event: string, handler: (...args: unknown[]) => void): void;
  dispose(): void;
  isAudioMuted(): Promise<boolean>;
  isVideoMuted(): Promise<boolean>;
  getNumberOfParticipants(): number;
  getIFrame(): HTMLIFrameElement;
}

/** Constructor options for JitsiMeetExternalAPI */
export interface JitsiMeetExternalApiOptions {
  roomName: string;
  jwt?: string;
  parentNode: HTMLElement;
  width?: string;
  height?: string;
  configOverwrite?: Record<string, unknown>;
  interfaceConfigOverwrite?: Record<string, unknown>;
  userInfo?: {
    displayName: string;
  };
}
