import { describe, it, expect, beforeEach } from 'vitest';
import { useAgentStore, type EngagementSession, type TranscriptLine } from '../store';

describe('Zustand Agent Store', () => {
  beforeEach(() => {
    useAgentStore.getState().resetStore();
  });

  it('should initialize with default empty/offline states', () => {
    const state = useAgentStore.getState();
    expect(state.auth).toBeNull();
    expect(state.availability).toBe('OFFLINE');
    expect(state.sessions).toHaveLength(0);
    expect(state.activeSessionId).toBeNull();
    expect(state.realtimeState).toBe('DISCONNECTED');
  });

  it('should store agent authentication and transition availability online', () => {
    const mockAgent = {
      agentId: 'a102bcde-1234-5678-abcd-1234567890ab',
      agentName: 'MAXWELL',
      email: 'max@company.com',
      role: 'AGENT',
      tenantId: 'tenant-1234',
      token: 'jwt-123-abc',
    };

    useAgentStore.getState().setAuth(mockAgent);
    
    const state = useAgentStore.getState();
    expect(state.auth).toEqual(mockAgent);
    expect(state.availability).toBe('AVAILABLE');
  });

  it('should register and append unique sessions in queue', () => {
    const session: EngagementSession = {
      id: 'sess-817',
      tenantId: 'tenant-1234',
      customerId: 'cust-99',
      customerName: 'Alice Green',
      status: 'WAITING',
      channel: 'VIDEO_WIDGET',
      entryPoint: 'WEB_WIDGET',
      consentGranted: true,
      createdAt: new Date().toISOString(),
    };

    useAgentStore.getState().addSession(session);
    
    // Add identical session should be ignored
    useAgentStore.getState().addSession(session);

    const state = useAgentStore.getState();
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0]).toEqual(session);
  });

  it('should update session status and focus', () => {
    const session: EngagementSession = {
      id: 'sess-817',
      tenantId: 'tenant-1234',
      customerId: 'cust-99',
      customerName: 'Alice Green',
      status: 'WAITING',
      channel: 'VIDEO_WIDGET',
      entryPoint: 'WEB_WIDGET',
      consentGranted: true,
      createdAt: new Date().toISOString(),
    };

    useAgentStore.getState().addSession(session);
    useAgentStore.getState().updateSessionStatus('sess-817', 'ACTIVE');
    useAgentStore.getState().setActiveSessionId('sess-817');

    const state = useAgentStore.getState();
    expect(state.sessions[0].status).toBe('ACTIVE');
    expect(state.activeSessionId).toBe('sess-817');
  });

  it('should append transcript lines for a specific session', () => {
    const sessionId = 'sess-817';
    const line1: TranscriptLine = {
      speaker: 'CUSTOMER',
      text: 'Hello?',
      timestamp: '11:00:00 AM',
      isFinal: true,
    };

    useAgentStore.getState().addTranscriptLine(sessionId, line1);
    
    const state = useAgentStore.getState();
    expect(state.transcripts[sessionId]).toHaveLength(1);
    expect(state.transcripts[sessionId][0]).toEqual(line1);
  });
});
