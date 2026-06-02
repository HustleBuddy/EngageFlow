import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { JitsiMeetAdapter } from './adapter';
import type { JitsiAdapterState, JitsiConfig, JitsiJoinInfo, JitsiAdapterEvent } from './types';

export interface UseJitsiCallProps {
  /** DOM element ID where the iframe will be mounted. */
  readonly containerId: string;
  /** Secure join credentials fetched from backend; hook remains idle if null. */
  readonly joinInfo: JitsiJoinInfo | null;
  /** Configuration overrides for muted state and visible tools. */
  readonly config?: JitsiConfig;
  /** Callback triggered on normalized adapter events (mute, join, leave). */
  readonly onEvent?: (event: JitsiAdapterEvent) => void;
}

/**
 * Enterprise-grade React hook to orchestrate a secure Jitsi Meet call.
 *
 * Automatically manages:
 * - Mount and unmount cleanup logic of Jitsi's iframe element.
 * - Reactive state synchronizations (audio/video mute, participants, network connection status).
 * - Action handlers for call controls (toggleAudio, toggleVideo, hangup).
 * - Multi-tenant isolation by consuming secure backend-signed JitsiJoinInfo credentials.
 */
export function useJitsiCall({ containerId, joinInfo, config, onEvent }: UseJitsiCallProps) {
  const adapterRef = useRef<JitsiMeetAdapter | null>(null);
  const onEventRef = useRef<typeof onEvent>(onEvent);
  const [connectionState, setConnectionState] = useState<JitsiAdapterState>('IDLE');
  const [isAudioMuted, setIsAudioMuted] = useState(config?.startWithAudioMuted ?? false);
  const [isVideoMuted, setIsVideoMuted] = useState(config?.startWithVideoMuted ?? false);
  const [participantCount, setParticipantCount] = useState(0);
  const toolbarButtonsKey = config?.toolbarButtons?.join('\u001f') ?? '';

  const stableConfig = useMemo<JitsiConfig | undefined>(() => {
    if (!config) return undefined;

    return {
      height: config.height,
      width: config.width,
      startWithAudioMuted: config.startWithAudioMuted,
      startWithVideoMuted: config.startWithVideoMuted,
      showToolbar: config.showToolbar,
      toolbarButtons: config.toolbarButtons ? [...config.toolbarButtons] : undefined,
      enableBackgroundBlur: config.enableBackgroundBlur,
    };
  }, [
    config?.height,
    config?.width,
    config?.startWithAudioMuted,
    config?.startWithVideoMuted,
    config?.showToolbar,
    toolbarButtonsKey,
    config?.enableBackgroundBlur,
  ]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!joinInfo) {
      setConnectionState('IDLE');
      return;
    }

    // Safety check: Prevent loading Jitsi iframe with invalid or missing JWT for enterprise domains
    if (joinInfo.domain !== 'meet.jit.si' && !joinInfo.jwt) {
      setConnectionState('ERROR');
      return;
    }

    const adapter = new JitsiMeetAdapter();
    adapterRef.current = adapter;
    setConnectionState('INITIALIZING');

    // Subscribe to normalized Jitsi events
    const unsubscribe = adapter.onEvent((event) => {
      switch (event.type) {
        case 'CONNECTION_ESTABLISHED':
        case 'VIDEO_CONFERENCE_JOINED':
          setConnectionState('CONNECTED');
          setParticipantCount(adapter.getParticipantCount());
          break;
        case 'AUDIO_MUTE_CHANGED':
          setIsAudioMuted(event.muted);
          break;
        case 'VIDEO_MUTE_CHANGED':
          setIsVideoMuted(event.muted);
          break;
        case 'PARTICIPANT_JOINED':
        case 'PARTICIPANT_LEFT':
          setParticipantCount(adapter.getParticipantCount());
          break;
        case 'CONNECTION_FAILED':
          setConnectionState('ERROR');
          break;
        case 'CONNECTION_DISCONNECTED':
          setConnectionState('DISCONNECTED');
          break;
        case 'READY_TO_CLOSE':
        case 'VIDEO_CONFERENCE_LEFT':
          setConnectionState('DISPOSED');
          break;
      }

      // Propagate normalized events to the parent listener
      const currentOnEvent = onEventRef.current;
      if (currentOnEvent) {
        try {
          currentOnEvent(event);
        } catch {
          // Protect hook from parent listener errors
        }
      }
    });

    try {
      adapter.initialize(containerId, joinInfo, stableConfig);
    } catch {
      setConnectionState('ERROR');
      unsubscribe();
    }

    return () => {
      unsubscribe();
      adapter.dispose();
      adapterRef.current = null;
      setConnectionState('DISPOSED');
    };
  }, [containerId, joinInfo, stableConfig]);

  // Command control handlers mapped directly through the adapter
  const toggleAudio = useCallback(() => {
    adapterRef.current?.toggleAudio();
  }, []);

  const toggleVideo = useCallback(() => {
    adapterRef.current?.toggleVideo();
  }, []);

  const hangup = useCallback(() => {
    adapterRef.current?.hangup();
  }, []);

  return {
    connectionState,
    isAudioMuted,
    isVideoMuted,
    participantCount,
    toggleAudio,
    toggleVideo,
    hangup,
  };
}
