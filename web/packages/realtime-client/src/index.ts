export type RealtimeMessage = {
  type: string;
  schemaVersion: number;
  tenantId: string;
  sessionId?: string;
  occurredAt: string;
  payload: unknown;
};

export type ConnectionConfig = {
  url: string;
  onMessage: (msg: RealtimeMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
};

export class RealtimeClient {
  private ws: WebSocket | null = null;
  private config: ConnectionConfig | null = null;
  private retryCount: number = 0;
  private maxRetries: number = 5;

  public connect(config: ConnectionConfig): void {
    this.config = config;
    this.retryCount = 0;
    this.establishConnection();
  }

  private establishConnection(): void {
    if (!this.config) return;

    this.ws = new WebSocket(this.config.url);

    this.ws.onopen = () => {
      this.retryCount = 0;
      if (this.config?.onConnect) this.config.onConnect();
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as RealtimeMessage;
        if (this.config) this.config.onMessage(msg);
      } catch (err) {
        // Suppress or handle parsing error safely
      }
    };

    this.ws.onclose = () => {
      if (this.config?.onDisconnect) this.config.onDisconnect();
      this.reconnect();
    };
  }

  private reconnect(): void {
    if (this.retryCount >= this.maxRetries) return;
    this.retryCount++;
    const backoffMs = Math.pow(2, this.retryCount) * 1000;
    setTimeout(() => this.establishConnection(), backoffMs);
  }

  public disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const realtimeClient = new RealtimeClient();
