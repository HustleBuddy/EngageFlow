/**
 * Jitsi call view component.
 *
 * Container that renders the Jitsi Meet iframe with connection
 * status overlay and call controls. Responsive layout that fills
 * the available space.
 */

import type { JitsiJoinInfo } from 'jitsi-adapter';
import { useJitsiCall } from '../hooks/useJitsiCall';
import { useConnectionMonitor } from '../hooks/useConnectionMonitor';
import { CallControls } from './CallControls';
import { ConnectionStatusBar } from './ConnectionStatusBar';

type JitsiCallViewProps = {
  readonly joinInfo: JitsiJoinInfo;
};

export function JitsiCallView({ joinInfo }: JitsiCallViewProps) {
  const { containerId, toggleAudio, toggleVideo, hangup } = useJitsiCall(joinInfo);
  const { connectionStatus } = useConnectionMonitor();

  return (
    <div className="flex flex-col w-full h-full min-h-[400px] animate-fade-in rounded-xl overflow-hidden border border-card-border">
      {/* Connection status indicator */}
      <ConnectionStatusBar status={connectionStatus} />

      {/* Jitsi iframe container */}
      <div
        id={containerId}
        className="flex-1 w-full bg-surface relative"
        style={{ minHeight: '300px' }}
      >
        {/* The JitsiMeetAdapter will mount the iframe here */}
      </div>

      {/* Call controls */}
      <div className="bg-card/80 backdrop-blur-glass border-t border-card-border">
        <CallControls
          onToggleAudio={toggleAudio}
          onToggleVideo={toggleVideo}
          onHangup={hangup}
        />
      </div>
    </div>
  );
}
