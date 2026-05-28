export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  body?: unknown;
  idempotencyKey?: string;
};

export class ApiClient {
  private finalBaseUrl: string;

  constructor(baseUrl: string = "http://localhost:8080") {
    this.finalBaseUrl = baseUrl;
  }

  public async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const correlationId = crypto.randomUUID();
    const finalHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Correlation-Id": correlationId,
      ...options.headers
    };

    if (options.idempotencyKey) {
      finalHeaders["Idempotency-Key"] = options.idempotencyKey;
    }

    const response = await fetch(`${this.finalBaseUrl}${path}`, {
      method: options.method || "GET",
      headers: finalHeaders,
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      throw {
        status: response.status,
        correlationId,
        error: errorJson.error || { code: "HTTP_ERROR", message: "Request failed" }
      };
    }

    return response.json() as Promise<T>;
  }

  public get<T>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, { method: "GET", headers });
  }

  public post<T>(path: string, body: unknown, headers?: Record<string, string>, idempotencyKey?: string): Promise<T> {
    return this.request<T>(path, { method: "POST", body, headers, idempotencyKey });
  }
}

export const apiClient = new ApiClient();
