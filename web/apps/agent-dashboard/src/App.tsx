/**
 * EngageFlow Agent Dashboard Main Layout Coordinator.
 *
 * Core view orchestrator:
 * - Initiates real-time WebSocket subscriber via useRealtime()
 * - Manages routing between the LoginForm gateway and active agent workspace
 * - Houses the top navigation bar, Jitsi conference centers, and STT transcripts
 */

import { useAgentStore } from '@/app/store';
import { useRealtime } from '@/shared/hooks/useRealtime';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { SessionQueue } from '@/features/queue/components/SessionQueue';
import { ActiveCallPanel } from '@/features/live-call/components/ActiveCallPanel';
import { TranscriptPanel } from '@/features/transcript/components/TranscriptPanel';
import { CopilotPanel } from '@/features/copilot/components/CopilotPanel';
import { AgentErrorBoundary } from '@/shared/components/ErrorBoundary';
import { Shield, LogOut, Radio, User } from 'lucide-react';
import { logger } from '@/shared/utils/telemetry';

export default function App() {
  // Extract global store parameters
  const {
    auth,
    availability,
    realtimeState,
    setAvailability,
    resetStore,
  } = useAgentStore();

  // Initialize real-time WebSocket channel listener
  useRealtime();

  const handleLogout = () => {
    logger.info('Agent clicked logout');
    resetStore();
  };

  const getRealtimeStatePill = () => {
    switch (realtimeState) {
      case 'CONNECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md border border-success/30 bg-success/15 text-success">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            LIVE SIGNAL
          </span>
        );
      case 'CONNECTING':
      case 'RECONNECTING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md border border-warning/30 bg-warning/15 text-warning">
            <Radio className="w-3.5 h-3.5 animate-spin" />
            CONNECTING...
          </span>
        );
      case 'DISCONNECTED':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md border border-muted/30 bg-muted/15 text-muted-foreground">
            <Radio className="w-3.5 h-3.5 text-muted" />
            OFFLINE
          </span>
        );
    }
  };

  // Gateway Route: If agent has not authenticated, show LoginForm
  if (!auth) {
    return <LoginForm />;
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background text-primary-foreground font-sans selection:bg-primary/30">
      {/* Top Header Navigation Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-card-border bg-surface/50 backdrop-blur-md z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center text-primary border border-primary/30 shadow-glow">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wider uppercase text-white leading-none">
              EngageFlow Co-Pilot
            </h1>
            <span className="text-[10px] text-muted tracking-wider uppercase mt-1 block">
              Enterprise Agent Workspace
            </span>
          </div>
        </div>

        {/* WebSocket Signal Status */}
        <div className="hidden sm:block">{getRealtimeStatePill()}</div>

        {/* Right Side: Status Switcher + Agent Profile Context */}
        <div className="flex items-center gap-4">
          {/* Availability Status Select */}
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                availability === 'AVAILABLE'
                  ? 'bg-success shadow-glow'
                  : availability === 'BUSY'
                  ? 'bg-warning'
                  : 'bg-muted-foreground'
              }`}
            />
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as any)}
              className="bg-input border border-input-border text-xs text-white px-2.5 py-1.5 rounded-lg outline-none cursor-pointer focus:border-primary/50"
            >
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
              <option value="OFFLINE">Offline</option>
            </select>
          </div>

          <hr className="h-6 border-r border-card-border" />

          {/* Profile Name */}
          <div className="flex items-center gap-2 text-xs">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <User className="w-4 h-4" />
            </div>
            <span className="font-semibold text-white uppercase hidden md:inline">
              {auth.agentName}
            </span>
          </div>

          {/* Logout Trigger */}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg border border-card-border hover:border-destructive/40 hover:text-destructive transition-all duration-200"
            title="Sign out of workspace"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Call Queue Manager */}
        <AgentErrorBoundary feature="session-queue">
          <SessionQueue />
        </AgentErrorBoundary>

        {/* Center Section: Jitsi Call Area + Live Transcripts */}
        <main className="flex-1 flex flex-col overflow-hidden bg-background h-full">
          <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
            <AgentErrorBoundary feature="active-call">
              <ActiveCallPanel />
            </AgentErrorBoundary>
          </div>
          
          <div className="h-[250px] border-t border-card-border p-4 bg-surface/10">
            <AgentErrorBoundary feature="STT-transcripts">
              <TranscriptPanel />
            </AgentErrorBoundary>
          </div>
        </main>

        {/* Right Sidebar: AI Suggestions */}
        <AgentErrorBoundary feature="ai-copilot">
          <CopilotPanel />
        </AgentErrorBoundary>
      </div>
    </div>
  );
}
