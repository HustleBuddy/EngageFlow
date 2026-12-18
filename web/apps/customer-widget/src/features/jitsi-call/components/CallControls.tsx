/**
 * Call controls component.
 *
 * Provides mute audio, toggle video, and hangup buttons with
 * accessible labels and keyboard support.
 */

import { useCallStore } from '../state/call.store';

type CallControlsProps = {
  readonly onToggleAudio: () => void;
  readonly onToggleVideo: () => void;
  readonly onHangup: () => void;
};

export function CallControls({ onToggleAudio, onToggleVideo, onHangup }: CallControlsProps) {
  const { audioMuted, videoMuted } = useCallStore();

  return (
    <div
      className="flex items-center justify-center gap-4 p-4 animate-fade-in"
      role="toolbar"
      aria-label="Call controls"
    >
      {/* Toggle Audio */}
      <button
        onClick={onToggleAudio}
        className={`
          w-12 h-12 rounded-full flex items-center justify-center
          transition-all duration-200
          ${audioMuted
            ? 'bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30'
            : 'bg-card border border-card-border text-primary-foreground hover:bg-card-active'
          }
        `}
        aria-label={audioMuted ? 'Unmute microphone' : 'Mute microphone'}
        aria-pressed={audioMuted}
        title={audioMuted ? 'Unmute' : 'Mute'}
      >
        {audioMuted ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
          </svg>
        )}
      </button>

      {/* Toggle Video */}
      <button
        onClick={onToggleVideo}
        className={`
          w-12 h-12 rounded-full flex items-center justify-center
          transition-all duration-200
          ${videoMuted
            ? 'bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30'
            : 'bg-card border border-card-border text-primary-foreground hover:bg-card-active'
          }
        `}
        aria-label={videoMuted ? 'Turn on camera' : 'Turn off camera'}
        aria-pressed={videoMuted}
        title={videoMuted ? 'Camera Off' : 'Camera On'}
      >
        {videoMuted ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
        )}
      </button>

      {/* Hangup */}
      <button
        onClick={onHangup}
        className="
          w-14 h-12 rounded-full flex items-center justify-center
          bg-destructive text-white
          transition-all duration-200
          hover:bg-destructive/80 hover:shadow-lg hover:scale-105
          active:scale-95
        "
        aria-label="End call"
        title="End Call"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z"
          />
        </svg>
      </button>
    </div>
  );
}
