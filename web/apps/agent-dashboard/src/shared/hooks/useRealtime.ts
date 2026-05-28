/**
 * Real-time WebSocket Subscription Hook.
 *
 * Connects to the EngageFlow WebSocket server via the realtime-client package
 * whenever an agent is authenticated. Maps channel messages to Zustand store actions.
 *
 * Includes an automated development-mode simulator to make local
 * frontend visual testing interactive when the backend is offline.
 */

import { useEffect, useRef } from 'react';
import { RealtimeClient, type ConnectionState, type RealtimeMessage } from 'realtime-client';
import { useAgentStore, type EngagementSession, type TranscriptLine } from '@/app/store';
import { logger, tracker } from '@/shared/utils/telemetry';

// Module-level client instance ensures a single connection lifecycle
const realtimeClient = new RealtimeClient();

export function useRealtime() {
  const {
    auth,
    addSession,
    updateSessionStatus,
    addTranscriptLine,
    addAiSuggestion,
    setRealtimeState,
  } = useAgentStore();

  const simulatorIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Only connect if the agent is authenticated
    if (!auth) {
      realtimeClient.disconnect();
      setRealtimeState('DISCONNECTED');
      stopLocalSimulator();
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || `ws://${window.location.host}/ws`;
    const channel = `tenant:${auth.tenantId}:agent:${auth.agentId}`;

    logger.info('Initiating realtime connection', { channel, wsUrl });

    const cleanup = realtimeClient.connect(
      {
        url: wsUrl,
        maxRetries: 5,
        baseDelayMs: 1000,
      },
      {
        channel,
        onMessage: (msg: RealtimeMessage) => {
          handleIncomingMessage(msg);
        },
        onConnect: () => {
          logger.info('Realtime connection successfully established', { channel });
          tracker.track('realtime_connected', { channel });
          stopLocalSimulator(); // Turn off simulator if live connection succeeds
        },
        onDisconnect: () => {
          logger.warn('Realtime connection disconnected');
          tracker.track('realtime_disconnected');
        },
        onStateChange: (state: ConnectionState) => {
          setRealtimeState(state);
          // If connection fails in local development, fall back to simulator after 3 seconds
          if (state === 'DISCONNECTED' && window.location.hostname === 'localhost') {
            logger.info('Falling back to local development simulation');
            startLocalSimulator();
          }
        },
      }
    );

    return () => {
      cleanup();
      stopLocalSimulator();
    };
  }, [auth]);

  // Message router mapping incoming WebSocket payloads to Zustand store actions
  const handleIncomingMessage = (msg: RealtimeMessage) => {
    const { type, sessionId, occurredAt } = msg;
    const timestamp = new Date(occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    logger.debug(`Realtime message received: ${type}`, { sessionId, occurredAt });

    switch (msg.type) {
      case 'session.status.updated': {
        const { sessionId, status } = msg.payload;
        updateSessionStatus(sessionId, status as any);
        tracker.track('agent_queue_loaded', { sessionId, status });
        break;
      }

      case 'transcript.segment.updated': {
        const { sessionId, speaker, text, isFinal } = msg.payload;
        const line: TranscriptLine = {
          speaker: speaker as any,
          text,
          timestamp,
          isFinal,
        };
        addTranscriptLine(sessionId, line);
        break;
      }

      case 'ai.suggestion.generated': {
        const { sessionId, suggestedResponse, confidence } = msg.payload;
        const suggestionId = crypto.randomUUID();
        addAiSuggestion(sessionId, {
          id: suggestionId,
          title: 'Suggested Handoff Response',
          recommendation: suggestedResponse,
          confidence,
          citation: 'KB Document: Standard Care Policies v4.2',
          occurredAt,
        });
        tracker.track('ai_suggestion_rendered', { sessionId, suggestionId, confidence });
        break;
      }

      case 'session.participant.joined': {
        const { sessionId, role, displayName } = msg.payload;
        addTranscriptLine(sessionId, {
          speaker: 'SYSTEM',
          text: `Participant ${displayName ?? role} joined Jitsi Conference`,
          timestamp,
        });
        break;
      }

      case 'session.participant.left': {
        const { sessionId, role, displayName } = msg.payload;
        addTranscriptLine(sessionId, {
          speaker: 'SYSTEM',
          text: `Participant ${displayName ?? role} left Jitsi Conference`,
          timestamp,
        });
        break;
      }

      default:
        logger.warn(`Unhandled message type: ${(msg as any).type}`);
    }
  };

  // Local development simulator definitions
  const startLocalSimulator = () => {
    if (simulatorIntervalRef.current) return;

    logger.info('Local development simulation engine started');
    
    // Inject initial mockup sessions
    const mockSessions: EngagementSession[] = [
      {
        id: 'session-a928',
        tenantId: auth?.tenantId ?? 'tenant-demo',
        customerId: 'cust-1092',
        customerName: 'Sarah Jenkins',
        status: 'ACTIVE',
        channel: 'VIDEO_WIDGET',
        entryPoint: 'CAMPAIGN_LINK',
        consentGranted: true,
        createdAt: new Date().toISOString(),
        jitsiRoomName: 'engageflow-session-a928',
        customerDisplayName: 'Sarah Jenkins',
      },
      {
        id: 'session-b432',
        tenantId: auth?.tenantId ?? 'tenant-demo',
        customerId: 'cust-4821',
        customerName: 'Michael Chang',
        status: 'WAITING',
        channel: 'VIDEO_WIDGET',
        entryPoint: 'WEB_WIDGET',
        consentGranted: true,
        createdAt: new Date(Date.now() - 120000).toISOString(),
        customerDisplayName: 'Michael Chang',
      }
    ];

    mockSessions.forEach((s) => addSession(s));

    // Seed initial transcripts
    addTranscriptLine('session-a928', {
      speaker: 'SYSTEM',
      text: 'Customer connected via Campaign Link',
      timestamp: '10:42:01 AM',
      isFinal: true,
    });
    addTranscriptLine('session-a928', {
      speaker: 'SYSTEM',
      text: 'Recording & AI analysis consent granted.',
      timestamp: '10:42:02 AM',
      isFinal: true,
    });
    addTranscriptLine('session-a928', {
      speaker: 'CUSTOMER',
      text: 'Hi, I need help comparing premium pricing options on the new family plan tiers.',
      timestamp: '10:42:05 AM',
      isFinal: true,
    });
    addTranscriptLine('session-a928', {
      speaker: 'AGENT',
      text: 'I can absolutely help you compare those family plans! Let me check the details.',
      timestamp: '10:42:15 AM',
      isFinal: true,
    });

    // Mock AI suggestion for the active session
    addAiSuggestion('session-a928', {
      id: 'sugg-9182',
      title: 'Family Gold Discount',
      recommendation: 'Recommend the Gold Family tier. It supports up to 5 members and currently features a 15% promotional discount using code FAMILY15.',
      confidence: 0.94,
      citation: 'KB Document: Premium Tiers (Revised May 2026)',
      occurredAt: new Date().toISOString(),
    });

    let step = 0;
    simulatorIntervalRef.current = setInterval(() => {
      step++;
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      if (step === 3) {
        // Customer speaks in active call
        addTranscriptLine('session-a928', {
          speaker: 'CUSTOMER',
          text: 'Does that Gold family plan cover international medical expenses while traveling?',
          timestamp: time,
          isFinal: true,
        });
      } else if (step === 6) {
        // AI Suggestion streams in
        addAiSuggestion('session-a928', {
          id: `sugg-${step}`,
          title: 'International Coverage Option',
          recommendation: 'Yes, the Gold tier includes full global emergency medical coverage up to $50,000 per member. Suggest adding the Global Rider for full travel convenience.',
          confidence: 0.89,
          citation: 'KB: Travel Riders and Global Benefits',
          occurredAt: new Date().toISOString(),
        });
      } else if (step === 12) {
        // A new customer joins the waiting queue
        const newSessionId = `session-c${Math.floor(100 + Math.random() * 900)}`;
        addSession({
          id: newSessionId,
          tenantId: auth?.tenantId ?? 'tenant-demo',
          customerId: `cust-${Math.floor(1000 + Math.random() * 9000)}`,
          customerName: 'Elena Rostova',
          status: 'WAITING',
          channel: 'SUPPORT_LINK',
          entryPoint: 'SUPPORT_LINK',
          consentGranted: true,
          createdAt: new Date().toISOString(),
          customerDisplayName: 'Elena Rostova',
        });
      }
    }, 5000);
  };

  const stopLocalSimulator = () => {
    if (simulatorIntervalRef.current) {
      clearInterval(simulatorIntervalRef.current);
      simulatorIntervalRef.current = null;
      logger.info('Local development simulation engine stopped');
    }
  };

  return {
    realtimeClient,
  };
}
