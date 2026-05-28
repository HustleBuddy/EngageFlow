/**
 * Enhanced Realtime Client for the EngageFlow platform.
 *
 * Features:
 * - Channel-based subscriptions
 * - Typed message validation before dispatch
 * - Connection state tracking (CONNECTING, CONNECTED, RECONNECTING, DISCONNECTED)
 * - Exponential backoff with jitter for reconnection
 * - Reconnect callback for TanStack Query cache reconciliation
 * - Clean disconnection with subscription cleanup
 */

import type {
  ChannelSubscription,
  ConnectionState,
  RealtimeClientConfig,
  RealtimeMessage,
  RealtimeMessageEnvelope,
} from './types';

const DEFAULT_MAX_RETRIES = 10;
const DEFAULT_BASE_DELAY_MS = 1000;
const DEFAULT_MAX_DELAY_MS = 30000;

export class RealtimeClient {
  private ws: WebSocket | null = null;
  private config: RealtimeClientConfig | null = null;
  private subscription: ChannelSubscription | null = null;
  private retryCount = 0;
  private maxRetries: number;
  private baseDelayMs: number;
  private maxDelayMs: number;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private connectionState: ConnectionState = 'DISCONNECTED';
  private wasConnected = false;

  constructor() {
    this.maxRetries = DEFAULT_MAX_RETRIES;
    this.baseDelayMs = DEFAULT_BASE_DELAY_MS;
    this.maxDelayMs = DEFAULT_MAX_DELAY_MS;
  }

  /**
   * Connect to the realtime server and subscribe to a channel.
   * Returns a cleanup function for use in React useEffect.
   */
  public connect(config: RealtimeClientConfig, subscription: ChannelSubscription): () => void {
    this.config = config;
    this.subscription = subscription;
    this.maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.baseDelayMs = config.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
    this.maxDelayMs = config.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
    this.retryCount = 0;
    this.wasConnected = false;

    this.establishConnection();

    return () => this.disconnect();
  }

  /**
   * Get current connection state.
   */
  public getState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Cleanly disconnect and stop reconnection attempts.
   */
  public disconnect(): void {
    this.clearReconnectTimer();
    this.connectionState = 'DISCONNECTED';

    if (this.ws) {
      // Remove listeners before closing to avoid triggering reconnect
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.onopen = null;
      this.ws.close();
      this.ws = null;
    }

    this.subscription?.onStateChange?.('DISCONNECTED');
    this.subscription = null;
    this.config = null;
  }

  private establishConnection(): void {
    if (!this.config || !this.subscription) return;

    this.updateState(this.wasConnected ? 'RECONNECTING' : 'CONNECTING');

    try {
      const url = this.buildUrl(this.config.url, this.subscription.channel);
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.retryCount = 0;

        if (this.wasConnected) {
          // This is a reconnect — trigger reconciliation
          this.subscription?.onReconnect?.();
        }

        this.wasConnected = true;
        this.updateState('CONNECTED');
        this.subscription?.onConnect?.();
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const parsed: unknown = JSON.parse(event.data as string);

          if (this.isValidMessageEnvelope(parsed)) {
            this.subscription?.onMessage(parsed as RealtimeMessage);
          }
        } catch {
          // Silently ignore malformed messages — do not crash the client
        }
      };

      this.ws.onclose = () => {
        this.subscription?.onDisconnect?.();
        this.attemptReconnect();
      };

      this.ws.onerror = () => {
        // WebSocket onerror is always followed by onclose, so reconnect
        // is handled there. We just update state here.
        if (this.connectionState === 'CONNECTED') {
          this.updateState('RECONNECTING');
        }
      };
    } catch {
      this.attemptReconnect();
    }
  }

  private attemptReconnect(): void {
    if (this.retryCount >= this.maxRetries) {
      this.updateState('DISCONNECTED');
      return;
    }

    this.updateState('RECONNECTING');
    this.retryCount++;

    const delay = this.calculateBackoff(this.retryCount);
    this.reconnectTimer = setTimeout(() => this.establishConnection(), delay);
  }

  /**
   * Validate that a parsed message has the required envelope fields.
   */
  private isValidMessageEnvelope(data: unknown): data is RealtimeMessageEnvelope {
    if (typeof data !== 'object' || data === null) return false;
    const obj = data as Record<string, unknown>;
    return (
      typeof obj['type'] === 'string' &&
      typeof obj['schemaVersion'] === 'number' &&
      typeof obj['tenantId'] === 'string' &&
      typeof obj['occurredAt'] === 'string'
    );
  }

  /**
   * Exponential backoff with jitter.
   */
  private calculateBackoff(attempt: number): number {
    const exponentialDelay = this.baseDelayMs * Math.pow(2, attempt - 1);
    const jitter = Math.random() * this.baseDelayMs * 0.5;
    return Math.min(exponentialDelay + jitter, this.maxDelayMs);
  }

  private buildUrl(baseUrl: string, channel: string): string {
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}channel=${encodeURIComponent(channel)}`;
  }

  private updateState(state: ConnectionState): void {
    this.connectionState = state;
    this.subscription?.onStateChange?.(state);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
