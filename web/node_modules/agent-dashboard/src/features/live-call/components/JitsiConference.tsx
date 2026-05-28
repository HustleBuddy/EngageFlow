/**
 * Jitsi Video/Audio Conference Embedding Panel.
 *
 * Renders the responsive iframe container and connects the JitsiMeetAdapter.
 * Handles microphone, camera, and hangup triggers.
 */

import { useEffect, useState } from 'react';
import { useJitsiCall, type JitsiJoinInfo } from 'jitsi-adapter';
import { useAgentStore } from '@/app/store';
import { logger, tracker } from '@/shared/utils/telemetry';
import { Mic, MicOff, Video, VideoOff, PhoneOff, RefreshCw } from 'lucide-react';

const JITSI_CONTAINER_ID = 'agent-jitsi-container';

type JitsiConferenceProps = {
  readonly roomName: string;
  readonly displayName: string;
  readonly onLeave: () => void;
};

export function JitsiConference({ roomName, displayName, onLeave }: JitsiConferenceProps) {
  const { auth } = useAgentStore();
  const [joinInfo, setJoinInfo] = useState<JitsiJoinInfo | null>(null);
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(true);

  // 1. Fetch Jitsi Room Credentials dynamically from modular monolith backend
  useEffect(() => {
    if (!auth) return;

    let active = true;
    setIsLoadingCredentials(true);

    const fetchJoinCredentials = async () => {
      try {
        // Resolve raw session ID from room name (removes the "engageflow-" prefix if present)
        const sessionId = roomName.replace('engageflow-', '');
        const gatewayUrl = import.meta.env.VITE_API_URL || '';

        logger.info('Requesting secure Jitsi credentials from backend', { sessionId });

        const response = await fetch(`${gatewayUrl}/api/v1/sessions/${sessionId}/jitsi/join-info`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Tenant-Id': auth.tenantId,
            'Authorization': `Bearer ${auth.token}`,
          },
          body: JSON.stringify({
            participantId: auth.agentId,
            role: 'AGENT',
            displayName: displayName || `Agent: ${auth.agentName}`,
          }),
        });

        if (!response.ok) {
          throw new Error(`API returned HTTP status ${response.status}`);
        }

        const data: JitsiJoinInfo = await response.json();

        if (active) {
          logger.info('Successfully received secure Jitsi credentials', { room: data.roomName });
          setJoinInfo(data);
          setIsLoadingCredentials(false);
        }
      } catch (err) {
        if (active) {
          logger.warn('Failed to load secure credentials from backend, activating local visual mock defaults', { error: String(err) });
          // Standard resilient fallback to allow continuous frontend developer testing
          setJoinInfo({
            domain: 'meet.jit.si',
            roomName: roomName || 'engageflow-fallback-room',
            jwt: '', // Mocks auth for local development
            participantRole: 'AGENT',
            displayName: displayName || `Agent: ${auth.agentName}`,
          });
          setIsLoadingCredentials(false);
        }
      }
    };

    fetchJoinCredentials();

    return () => {
      active = false;
    };
  }, [roomName, auth]);

  // 2. Consume useJitsiCall react hook to cleanly isolate iframe lifecycles
  const {
    connectionState,
    isAudioMuted,
    isVideoMuted,
    toggleAudio,
    toggleVideo,
    hangup,
  } = useJitsiCall({
    containerId: JITSI_CONTAINER_ID,
    joinInfo,
    config: {
      startWithAudioMuted: false,
      startWithVideoMuted: false,
      showToolbar: true,
    },
    onEvent: (event) => {
      switch (event.type) {
        case 'VIDEO_CONFERENCE_JOINED':
          tracker.track('jitsi_joined', { roomName });
          break;
        case 'AUDIO_MUTE_CHANGED':
          tracker.track('call_audio_toggled', { muted: event.muted });
          break;
        case 'VIDEO_MUTE_CHANGED':
          tracker.track('call_video_toggled', { muted: event.muted });
          break;
        case 'CONNECTION_FAILED':
          tracker.track('jitsi_join_failed', { roomName });
          break;
        case 'VIDEO_CONFERENCE_LEFT':
        case 'READY_TO_CLOSE':
          onLeave();
          tracker.track('jitsi_left', { roomName });
          break;
      }
    },
  });

  const handleHangup = () => {
    hangup();
    onLeave();
  };

  return (
    <div className="flex flex-col w-full h-full min-h-[420px] rounded-xl overflow-hidden border border-card-border bg-black/40">
      {/* Conference frame element */}
      <div className="relative flex-1 w-full bg-surface">
        {(isLoadingCredentials || connectionState === 'IDLE' || connectionState === 'INITIALIZING') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90 backdrop-blur-md z-10">
            <RefreshCw className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted">Establishing secure media stream...</p>
          </div>
        )}

        {connectionState === 'ERROR' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90 backdrop-blur-md z-10 p-6 text-center">
            <p className="text-sm font-semibold text-destructive">Failed to connect media channel.</p>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              Verify your camera permissions or double-check Jitsi script availability.
            </p>
          </div>
        )}

        <div id={JITSI_CONTAINER_ID} className="w-full h-full" style={{ minHeight: '340px' }} />
      </div>

      {/* Controller layer */}
      <div className="p-4 bg-card/90 border-t border-card-border flex items-center justify-center gap-4">
        <button
          onClick={toggleAudio}
          disabled={connectionState !== 'CONNECTED'}
          className={`p-3 rounded-full border transition-all duration-200 ${
            isAudioMuted
              ? 'bg-destructive/15 border-destructive text-destructive hover:bg-destructive/25'
              : 'bg-card border-card-border text-white hover:border-card-border-active'
          } disabled:opacity-50`}
          title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isAudioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          onClick={toggleVideo}
          disabled={connectionState !== 'CONNECTED'}
          className={`p-3 rounded-full border transition-all duration-200 ${
            isVideoMuted
              ? 'bg-destructive/15 border-destructive text-destructive hover:bg-destructive/25'
              : 'bg-card border-card-border text-white hover:border-card-border-active'
          } disabled:opacity-50`}
          title={isVideoMuted ? 'Enable Camera' : 'Disable Camera'}
        >
          {isVideoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>

        <button
          onClick={handleHangup}
          className="p-3 rounded-full bg-destructive text-white hover:bg-destructive/80 transition-all duration-200 shadow-lg"
          title="Hang Up"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
