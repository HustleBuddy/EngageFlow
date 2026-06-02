/**
 * Zustand Global State Store for the Agent Dashboard.
 *
 * Core state management for routing queue, active call session,
 * real-time transcript streaming, copilot suggestions, and auth context.
 *
 * Designed to react instantly to WebSocket events.
 */

import { create } from 'zustand';
import type { ConnectionState } from 'realtime-client';

export type AgentAuth = {
  readonly agentId: string;
  readonly agentName: string;
  readonly email: string;
  readonly role: string;
  readonly tenantId: string;
  readonly token: string;
};

export type EngagementSession = {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly status: 'CREATED' | 'WAITING' | 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'REJECTED';
  readonly channel: 'VIDEO_WIDGET' | 'VOICE_CALL' | 'MOBILE_APP' | 'SUPPORT_LINK';
  readonly entryPoint: 'WEB_WIDGET' | 'MOBILE_APP' | 'QR_CODE' | 'CAMPAIGN_LINK' | 'SUPPORT_LINK';
  readonly consentGranted: boolean;
  readonly createdAt: string;
  readonly jitsiRoomName?: string;
  readonly customerDisplayName?: string;
};

export type TranscriptLine = {
  readonly speaker: 'CUSTOMER' | 'AGENT' | 'AI_BOT' | 'SYSTEM';
  readonly text: string;
  readonly timestamp: string;
  readonly isFinal?: boolean;
};

export type AiSuggestion = {
  readonly id: string;
  readonly title: string;
  readonly recommendation: string;
  readonly confidence: number;
  readonly citation: string;
  readonly occurredAt: string;
};

type AgentState = {
  // Authentication
  auth: AgentAuth | null;
  availability: 'AVAILABLE' | 'BUSY' | 'OFFLINE';

  // Routing Queue & Call Workspace
  sessions: EngagementSession[];
  activeSessionId: string | null;

  // Real-time streams maps (keyed by sessionId)
  transcripts: Record<string, TranscriptLine[]>;
  aiSuggestions: Record<string, AiSuggestion[]>;

  // Realtime connection state
  realtimeState: ConnectionState;

  // Setters & Actions
  setAuth: (auth: AgentAuth | null) => void;
  setAvailability: (availability: 'AVAILABLE' | 'BUSY' | 'OFFLINE') => void;
  setSessions: (sessions: EngagementSession[]) => void;
  setActiveSessionId: (activeSessionId: string | null) => void;
  addSession: (session: EngagementSession) => void;
  updateSessionStatus: (sessionId: string, status: EngagementSession['status']) => void;
  addTranscriptLine: (sessionId: string, line: TranscriptLine) => void;
  addAiSuggestion: (sessionId: string, suggestion: AiSuggestion) => void;
  clearSuggestions: (sessionId: string) => void;
  setRealtimeState: (state: ConnectionState) => void;
  resetStore: () => void;
};

export const useAgentStore = create<AgentState>((set) => ({
  // Initial State
  auth: null,
  availability: 'OFFLINE',
  sessions: [],
  activeSessionId: null,
  transcripts: {},
  aiSuggestions: {},
  realtimeState: 'DISCONNECTED',

  // Actions
  setAuth: (auth) => set(() => ({ auth, availability: auth ? 'AVAILABLE' : 'OFFLINE' })),
  setAvailability: (availability) => set(() => ({ availability })),
  setSessions: (sessions) => set(() => ({ sessions })),
  setActiveSessionId: (activeSessionId) => set(() => ({ activeSessionId })),

  addSession: (session) =>
    set((state) => {
      // Avoid duplicates
      if (state.sessions.some((s) => s.id === session.id)) {
        return {};
      }
      return { sessions: [...state.sessions, session] };
    }),

  updateSessionStatus: (sessionId, status) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, status } : s
      ),
    })),

  addTranscriptLine: (sessionId, line) =>
    set((state) => {
      const currentLines = state.transcripts[sessionId] ?? [];
      
      // If the last line is not final and the incoming line is an update for that speaker,
      // we might want to replace or edit. For simplicity and robust display, if speaker is the same,
      // and we want real-time streaming, we can check finality. Let's merge transcripts cleanly.
      // If the incoming is system, or speaker doesn't match the last one, or last one is final, append.
      const lastLine = currentLines[currentLines.length - 1];
      let newLines = [...currentLines];

      if (lastLine && lastLine.speaker === line.speaker && !lastLine.isFinal && line.isFinal !== undefined) {
        // Update the last line (real-time unfinalized segment update)
        newLines[newLines.length - 1] = line;
      } else {
        newLines.push(line);
      }

      return {
        transcripts: {
          ...state.transcripts,
          [sessionId]: newLines,
        },
      };
    }),

  addAiSuggestion: (sessionId, suggestion) =>
    set((state) => {
      const currentSuggestions = state.aiSuggestions[sessionId] ?? [];
      // Avoid duplicate suggestion cards
      if (currentSuggestions.some((s) => s.id === suggestion.id)) {
        return {};
      }
      return {
        aiSuggestions: {
          ...state.aiSuggestions,
          [sessionId]: [suggestion, ...currentSuggestions], // New suggestions first
        },
      };
    }),

  clearSuggestions: (sessionId) =>
    set((state) => ({
      aiSuggestions: {
        ...state.aiSuggestions,
        [sessionId]: [],
      },
    })),

  setRealtimeState: (realtimeState) => set(() => ({ realtimeState })),

  resetStore: () =>
    set(() => ({
      auth: null,
      availability: 'OFFLINE',
      sessions: [],
      activeSessionId: null,
      transcripts: {},
      aiSuggestions: {},
      realtimeState: 'DISCONNECTED',
    })),
}));
