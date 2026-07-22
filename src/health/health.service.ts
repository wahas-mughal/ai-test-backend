import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';
import ragConfig from '../config/rag.config';
import { HealthResponse, ServiceHealthCheck } from './health.types';

@Injectable()
export class HealthService {
  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
  ) {}

  async check(): Promise<HealthResponse> {
    const [qdrant, ollama] = await Promise.all([
      this.checkQdrant(),
      this.checkOllama(),
    ]);

    const status =
      qdrant.status === 'up' && ollama.status === 'up' ? 'ok' : 'degraded';

    return { status, checks: { qdrant, ollama } };
  }

  private async checkQdrant(): Promise<ServiceHealthCheck> {
    try {
      const client = new QdrantClient({
        url: this.config.qdrantUrl,
        apiKey: this.config.qdrantApiKey || undefined,
      });
      await client.getCollections();
      return { status: 'up' };
    } catch (error) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Qdrant unreachable',
      };
    }
  }

  private async checkOllama(): Promise<ServiceHealthCheck> {
    try {
      const response = await fetch(`${this.config.ollamaBaseUrl}/api/tags`);
      if (!response.ok) {
        return {
          status: 'down',
          message: `Ollama returned ${response.status}`,
        };
      }
      return { status: 'up' };
    } catch (error) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Ollama unreachable',
      };
    }
  }
}
