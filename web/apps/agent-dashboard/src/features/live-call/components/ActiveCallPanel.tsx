/**
 * Active Call Workspace Panel.
 *
 * Coordinates active session states. Integrates the JitsiConference view,
 * provides live call timer tracking, and handles call resolution/transfer operations.
 */

import { useState, useEffect } from 'react';
import { useAgentStore } from '@/app/store';
import { JitsiConference } from './JitsiConference';
import { CustomerContextCard } from './CustomerContextCard';
import { logger, tracker } from '@/shared/utils/telemetry';
import { Phone, CheckCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export function ActiveCallPanel() {
  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    updateSessionStatus,
  } = useAgentStore();

  const [hasJoinedCall, setHasJoinedCall] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  // Retrieve details of the current active session
  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // Reset conference join state when focus swaps to a different session
  useEffect(() => {
    setHasJoinedCall(false);
    setCallDuration(0);
  }, [activeSessionId]);

  // Active call duration timer tracker
  useEffect(() => {
    if (activeSession?.status !== 'ACTIVE' || !hasJoinedCall) return;

    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession?.status, hasJoinedCall]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleResolveCall = () => {
    if (!activeSessionId) return;
    logger.info('Agent marked session as completed/resolved', { sessionId: activeSessionId });
    updateSessionStatus(activeSessionId, 'COMPLETED');
    setActiveSessionId(null);
    tracker.track('session_completed', { sessionId: activeSessionId });
  };

  const handleTransferCall = () => {
    if (!activeSessionId) return;
    logger.info('Agent initiated call transfer process', { sessionId: activeSessionId });
    // Simulate reassigning or forwarding
    updateSessionStatus(activeSessionId, 'WAITING'); // Sends back to queue
    setActiveSessionId(null);
    tracker.track('agent_session_rejected', { sessionId: activeSessionId, reason: 'FORWARDED' });
  };

  // 1. Empty State: No call selected or active
  if (!activeSession) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 w-[500px] h-[500px] rounded-full bg-primary/5 blur-[150px] -translate-x-1/2 pointer-events-none" />
        <div className="w-16 h-16 rounded-2xl bg-card border border-card-border flex items-center justify-center text-muted-foreground/40 mb-4 shadow-xl">
          <Phone className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold font-sans text-white">
          Ready for Incoming Calls
        </h2>
        <p className="mt-2 text-sm text-muted max-w-sm">
          Select an assigned session from the sidebar or accept a queued customer connection.
        </p>
      </div>
    );
  }

  // 2. Acceptance Intake State: Call is active but agent hasn't launched the media channel
  if (!hasJoinedCall) {
    return (
      <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-6 bg-background">
        {/* Workspace Top Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Call Intake Workspace</h2>
            <p className="text-xs text-muted mt-0.5">Session Ref: {activeSession.id}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
            <span className="text-xs font-semibold text-success uppercase">CONNECTED ONGOING</span>
          </div>
        </div>

        {/* Central Intake Overview Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <div className="glass-card p-6 border border-card-border flex flex-col justify-center items-center text-center space-y-5 h-full min-h-[350px]">
              <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-glow">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-white">Compliance Intake Verified</h3>
                <p className="text-xs text-muted max-w-sm">
                   Sarah Jenkins has granted full compliance consent for live call recording and RAG Copilot analytics assistance.
                </p>
              </div>

              <button
                onClick={() => {
                  setHasJoinedCall(true);
                  tracker.track('session_join_started', { sessionId: activeSession.id });
                }}
                className="btn-glow px-8 py-3.5 flex items-center gap-2"
              >
                <Phone className="w-4 h-4 fill-current animate-pulse" />
                Launch Live Conference Workspace
              </button>
            </div>
          </div>

          <div className="lg:col-span-2">
            <CustomerContextCard session={activeSession} />
          </div>
        </div>
      </div>
    );
  }

  // 3. Media Streaming State: Agent has loaded the Jitsi call interface
  return (
    <div className="flex-1 flex flex-col p-6 overflow-hidden bg-background h-full">
      {/* Active Header Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>Video Room Workspace</span>
            <span className="font-mono text-sm text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
              {formatTimer(callDuration)}
            </span>
          </h2>
          <p className="text-xs text-muted mt-0.5">Customer Name: {activeSession.customerName}</p>
        </div>

        {/* Standard Session Control Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleTransferCall}
            className="btn-outline px-4 py-2 text-xs flex items-center gap-1.5"
            title="Forward call to another queue"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            Transfer
          </button>
          
          <button
            onClick={handleResolveCall}
            className="btn-glow px-4 py-2 text-xs flex items-center gap-1.5 bg-gradient-to-r from-success to-emerald-500 hover:scale-100 hover:shadow-none"
            title="Conclude call session and mark as complete"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            Complete Call
          </button>
        </div>
      </div>

      {/* Main Multi-Column Conference Area */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
        <div className="lg:col-span-2 flex flex-col overflow-hidden h-full">
          <JitsiConference
            roomName={activeSession.jitsiRoomName || `engageflow-${activeSession.id}`}
            displayName={activeSession.customerName}
            onLeave={() => setHasJoinedCall(false)}
          />
        </div>

        <div className="overflow-y-auto h-full pr-1">
          <CustomerContextCard session={activeSession} />
        </div>
      </div>
    </div>
  );
}
