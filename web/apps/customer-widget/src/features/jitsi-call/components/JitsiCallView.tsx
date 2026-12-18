/**
 * Jitsi call view component.
 *
 * Container that renders the Jitsi Meet iframe with connection
 * status overlay and call controls. The view has an explicit height so
 * the iframe (sized at 100%) fills it instead of collapsing to the
 * browser's default 150px iframe height.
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
    <div className="flex flex-col w-full h-[min(80vh,680px)] min-h-[420px] animate-fade-in rounded-2xl overflow-hidden border border-card-border bg-black shadow-2xl">
      {/* Connection status indicator */}
      <ConnectionStatusBar status={connectionStatus} />

      {/* Jitsi iframe container — absolute fill gives the iframe a definite size */}
      <div className="relative flex-1 min-h-0 w-full bg-black">
        <div id={containerId} className="absolute inset-0 [&>iframe]:block [&>iframe]:w-full [&>iframe]:h-full" />
      </div>

      {/* Call controls */}
      <div className="shrink-0 bg-card/90 backdrop-blur-glass border-t border-card-border">
        <CallControls
          onToggleAudio={toggleAudio}
          onToggleVideo={toggleVideo}
          onHangup={hangup}
        />
      </div>
    </div>
  );
}
