import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';
import ragConfig from '../config/rag.config';
import {
  VectorPoint,
  VectorSearchFilter,
  VectorSearchResult,
} from './vector-store.types';

@Injectable()
export class VectorStoreService implements OnModuleInit {
  private readonly client: QdrantClient;

  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
  ) {
    this.client = new QdrantClient({
      url: this.config.qdrantUrl,
      apiKey: this.config.qdrantApiKey || undefined,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.ensureCollection();
  }

  async ensureCollection(): Promise<void> {
    const collections = await this.client.getCollections();
    const exists = collections.collections.some(
      (collection) => collection.name === this.config.collectionName,
    );

    if (exists) {
      return;
    }

    await this.client.createCollection(this.config.collectionName, {
      vectors: {
        size: this.config.ollamaEmbedDimension,
        distance: 'Cosine',
      },
    });
  }

  async upsert(points: VectorPoint[]): Promise<void> {
    if (points.length === 0) {
      return;
    }

    await this.client.upsert(this.config.collectionName, {
      wait: true,
      points: points.map((point) => ({
        id: point.id,
        vector: point.vector,
        payload: point.payload,
      })),
    });
  }

  async search(
    vector: number[],
    limit: number = this.config.topK,
    scoreThreshold: number = this.config.minScore,
    filter?: VectorSearchFilter,
  ): Promise<VectorSearchResult[]> {
    const results = await this.client.search(this.config.collectionName, {
      vector,
      limit,
      score_threshold: scoreThreshold,
      with_payload: true,
      filter: filter ? this.buildFilter(filter) : undefined,
    });

    return results.map((result) => ({
      id: String(result.id),
      score: result.score,
      payload: result.payload as VectorSearchResult['payload'],
    }));
  }

  async deleteByFilter(filter: VectorSearchFilter): Promise<void> {
    await this.client.delete(this.config.collectionName, {
      wait: true,
      filter: this.buildFilter(filter),
    });
  }

  async countPoints(): Promise<number> {
    const collection = await this.client.getCollection(
      this.config.collectionName,
    );
    return collection.points_count ?? 0;
  }

  private buildFilter(filter: VectorSearchFilter) {
    const must: Record<string, unknown>[] = [];

    if (filter.sourceType) {
      must.push({
        key: 'sourceType',
        match: { value: filter.sourceType },
      });
    }

    if (filter.documentId) {
      must.push({
        key: 'documentId',
        match: { value: filter.documentId },
      });
    }

    if (filter.source) {
      must.push({
        key: 'source',
        match: { value: filter.source },
      });
    }

    return { must };
  }
}
