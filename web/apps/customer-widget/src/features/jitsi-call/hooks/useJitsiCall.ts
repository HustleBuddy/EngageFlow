/**
 * Jitsi call lifecycle hook.
 *
 * Orchestrates the JitsiMeetAdapter lifecycle:
 * - Initializes the Jitsi iframe when join info is available
 * - Subscribes to normalized events and updates call store
 * - Disposes the adapter on unmount
 * - Provides call control functions (toggleAudio, toggleVideo, hangup)
 */

import { useEffect, useRef, useCallback } from 'react';
import { JitsiMeetAdapter, type JitsiJoinInfo, type JitsiAdapterEvent } from 'jitsi-adapter';
import { useCallStore } from '../state/call.store';
import { useSessionStore } from '@/features/session-start/state/session.store';

const JITSI_CONTAINER_ID = 'engageflow-jitsi-container';

export function useJitsiCall(joinInfo: JitsiJoinInfo | null) {
  const adapterRef = useRef<JitsiMeetAdapter | null>(null);
  const {
    setConnectionStatus,
    setAudioMuted,
    setVideoMuted,
    setParticipantCount,
    startCall,
    endCall,
  } = useCallStore();
  const { setFlowState } = useSessionStore();

  const handleEvent = useCallback(
    (event: JitsiAdapterEvent) => {
      switch (event.type) {
        case 'VIDEO_CONFERENCE_JOINED':
          startCall();
          break;

        case 'VIDEO_CONFERENCE_LEFT':
        case 'READY_TO_CLOSE':
          endCall();
          setFlowState('POST_CALL');
          break;

        case 'CONNECTION_ESTABLISHED':
          setConnectionStatus('CONNECTED');
          break;

        case 'CONNECTION_FAILED':
          setConnectionStatus('DISCONNECTED');
          break;

        case 'CONNECTION_DISCONNECTED':
          setConnectionStatus('RECONNECTING');
          break;

        case 'AUDIO_MUTE_CHANGED':
          setAudioMuted(event.muted);
          break;

        case 'VIDEO_MUTE_CHANGED':
          setVideoMuted(event.muted);
          break;

        case 'PARTICIPANT_JOINED':
        case 'PARTICIPANT_LEFT': {
          const count = adapterRef.current?.getParticipantCount() ?? 0;
          setParticipantCount(count);
          break;
        }
      }
    },
    [startCall, endCall, setFlowState, setConnectionStatus, setAudioMuted, setVideoMuted, setParticipantCount],
  );

  // Initialize and cleanup the Jitsi adapter
  useEffect(() => {
    if (!joinInfo) return;

    const adapter = new JitsiMeetAdapter();
    adapterRef.current = adapter;

    // Subscribe to events before initialization
    const unsubscribe = adapter.onEvent(handleEvent);

    try {
      adapter.initialize(JITSI_CONTAINER_ID, joinInfo, {
        startWithVideoMuted: joinInfo.participantRole === 'CUSTOMER',
        // The widget renders its own CallControls bar, so hide Jitsi's
        // in-frame toolbar to avoid two competing sets of buttons.
        toolbarButtons: [],
        showToolbar: false,
      });
    } catch (error) {
      console.error('[JitsiCall] Failed to initialize Jitsi:', (error as Error).message);
      setConnectionStatus('DISCONNECTED');
    }

    return () => {
      unsubscribe();
      adapter.dispose();
      adapterRef.current = null;
    };
  }, [joinInfo, handleEvent, setConnectionStatus]);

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
    containerId: JITSI_CONTAINER_ID,
    toggleAudio,
    toggleVideo,
    hangup,
  };
}
