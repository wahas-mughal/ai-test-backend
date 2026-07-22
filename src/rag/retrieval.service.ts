import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { OllamaService } from '../ollama/ollama.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { VectorSearchResult } from '../vector-store/vector-store.types';
import { extractQueryHints } from './query-hints.util';
import { RagSource, RetrievedChunk } from './rag.types';

@Injectable()
export class RetrievalService {
  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
    private readonly ollamaService: OllamaService,
    private readonly vectorStoreService: VectorStoreService,
  ) {}

  async retrieve(question: string): Promise<RetrievedChunk[]> {
    const hints = extractQueryHints(question);
    const chunks: RetrievedChunk[] = [];

    if (hints.orderId) {
      chunks.push(
        ...(await this.search(question, { source: `order:${hints.orderId}` }, 1)),
      );
    }

    if (hints.sku) {
      const productChunks = await this.search(
        question,
        { sourceType: 'product' },
        5,
      );
      const skuMatches = productChunks.filter((chunk) =>
        chunk.text.toUpperCase().includes(hints.sku!),
      );
      chunks.push(...(skuMatches.length > 0 ? skuMatches : productChunks.slice(0, 2)));
    }

    const semantic = await this.search(question);
    chunks.push(...semantic);

    return this.deduplicateAndRank(chunks).slice(0, this.config.topK);
  }

  toSources(chunks: RetrievedChunk[]): RagSource[] {
    return chunks.map(({ title, sourceType, snippet, score }) => ({
      title,
      sourceType,
      snippet,
      score,
    }));
  }

  private async search(
    question: string,
    filter?: { source?: string; sourceType?: 'file' | 'product' | 'order' },
    limit?: number,
  ): Promise<RetrievedChunk[]> {
    const vector = await this.ollamaService.embed(question, 'query');
    const results = await this.vectorStoreService.search(
      vector,
      limit ?? this.config.topK,
      this.config.minScore,
      filter,
    );

    return results.map((result) => this.toRetrievedChunk(result));
  }

  private deduplicateAndRank(chunks: RetrievedChunk[]): RetrievedChunk[] {
    const seen = new Set<string>();
    const unique: RetrievedChunk[] = [];

    for (const chunk of [...chunks].sort((a, b) => b.score - a.score)) {
      const key = `${chunk.title}:${chunk.snippet}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      unique.push(chunk);
    }

    return unique;
  }

  private toRetrievedChunk(result: VectorSearchResult): RetrievedChunk {
    return {
      title: result.payload.title,
      sourceType: result.payload.sourceType,
      snippet: this.truncate(result.payload.text, 200),
      score: result.score,
      text: result.payload.text,
    };
  }

  private truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }

    return `${text.slice(0, maxLength - 3)}...`;
  }
}
