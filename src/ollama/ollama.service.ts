import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { formatEmbeddingInput } from '../rag/query-hints.util';
import {
  EmbedTask,
  OllamaChatMessage,
  OllamaChatOptions,
  OllamaChatResponse,
  OllamaEmbedResponse,
} from './ollama.types';

@Injectable()
export class OllamaService {
  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
  ) {}

  async embed(text: string, task: EmbedTask = 'query'): Promise<number[]> {
    const response = await this.request<OllamaEmbedResponse>('/api/embeddings', {
      model: this.config.ollamaEmbedModel,
      prompt: formatEmbeddingInput(text, task),
    });

    return response.embedding;
  }

  async embedBatch(
    texts: string[],
    task: EmbedTask = 'document',
  ): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.embed(text, task)));
  }

  async chat(
    messages: OllamaChatMessage[],
    options: OllamaChatOptions = {},
  ): Promise<string> {
    const response = await this.request<OllamaChatResponse>('/api/chat', {
      model: this.config.ollamaChatModel,
      messages,
      stream: false,
      options: {
        temperature: options.temperature ?? this.config.ollamaTemperature,
      },
    });

    return response.message.content;
  }

  private async request<T>(path: string, body: unknown): Promise<T> {
    const url = `${this.config.ollamaBaseUrl}${path}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Ollama request failed (${response.status}): ${errorText}`,
      );
    }

    return (await response.json()) as T;
  }
}
