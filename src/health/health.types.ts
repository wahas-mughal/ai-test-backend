export type HealthStatus = 'up' | 'down';

export interface ServiceHealthCheck {
  status: HealthStatus;
  message?: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  checks: {
    qdrant: ServiceHealthCheck;
    ollama: ServiceHealthCheck;
  };
}
