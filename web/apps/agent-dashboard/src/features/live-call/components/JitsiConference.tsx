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
import { ensureUuid } from '@/shared/utils/uuid';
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
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // 1. Fetch Jitsi Room Credentials dynamically from modular monolith backend
  useEffect(() => {
    if (!auth) return;

    let active = true;
    setIsLoadingCredentials(true);
    setError(null);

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
            participantId: ensureUuid(auth.agentId),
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
          logger.warn('Failed to load secure credentials from backend', { error: String(err) });
          setError('Failed to establish secure media credentials. The session may not be ready or active.');
          setIsLoadingCredentials(false);
        }
      }
    };

    fetchJoinCredentials();

    return () => {
      active = false;
    };
  }, [roomName, auth, retryCount]);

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
      // Mic / camera / hangup live in our own control bar below the frame;
      // keep only the extra Jitsi tools so buttons are not duplicated.
      toolbarButtons: ['desktop', 'tileview', 'fullscreen', 'chat', 'settings'],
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
    <div className="flex flex-col w-full h-full min-h-[360px] rounded-xl overflow-hidden border border-card-border bg-black">
      {/* Conference frame element */}
      <div className="relative flex-1 min-h-0 w-full bg-black">
        {isLoadingCredentials && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90 backdrop-blur-md z-10">
            <RefreshCw className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted">Establishing secure media stream...</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/95 backdrop-blur-md z-10 p-6 text-center">
            <p className="text-sm font-semibold text-destructive">{error}</p>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-3">
              This can happen due to concurrent connection attempts. Please click retry to establish the connection again.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setRetryCount(prev => prev + 1)}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-white transition-all flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Connection
              </button>
              {import.meta.env.DEV && (
                <button
                  onClick={() => {
                    setError(null);
                    setJoinInfo({
                      domain: 'meet.jit.si',
                      roomName: roomName || 'engageflow-fallback-room',
                      jwt: '',
                      participantRole: 'AGENT',
                      displayName: displayName || `Agent: ${auth?.agentName}`,
                    });
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-md border border-card-border bg-black/20 hover:bg-black/40 text-muted-foreground transition-all"
                >
                  Use Local Developer Mock
                </button>
              )}
            </div>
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

        <div id={JITSI_CONTAINER_ID} className="absolute inset-0 [&>iframe]:block [&>iframe]:w-full [&>iframe]:h-full" />
      </div>

      {/* Controller layer */}
      <div className="shrink-0 px-4 py-3 bg-card/90 border-t border-card-border flex items-center justify-center gap-4">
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
