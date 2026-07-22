import { createHash, randomUUID } from 'crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import ragConfig from '../config/rag.config';
import { OllamaService } from '../ollama/ollama.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { VectorPoint } from '../vector-store/vector-store.types';
import { DbIngestionService } from './db-ingestion.service';
import { Document } from './document.entity';
import { FileLoaderService } from './file-loader.service';
import {
  EMPTY_SOURCE_TYPE_STATS,
  IngestionOptions,
  IngestionSource,
  IngestionSummary,
} from './ingestion.types';
import { TextChunkerService } from './text-chunker.service';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
    private readonly fileLoaderService: FileLoaderService,
    private readonly dbIngestionService: DbIngestionService,
    private readonly textChunkerService: TextChunkerService,
    private readonly ollamaService: OllamaService,
    private readonly vectorStoreService: VectorStoreService,
  ) {}

  async ingestAll(options: IngestionOptions = {}): Promise<IngestionSummary> {
    const force = options.force ?? false;
    const summary: IngestionSummary = {
      processed: 0,
      skipped: 0,
      chunksIndexed: 0,
      forced: force,
      bySourceType: EMPTY_SOURCE_TYPE_STATS(),
    };

    const sources = await this.loadSources();
    this.logger.log(
      `Starting ingestion for ${sources.length} sources${force ? ' (force re-index)' : ''}`,
    );

    for (const source of sources) {
      const result = await this.ingestSource(source, force);
      summary.processed += result.processed ? 1 : 0;
      summary.skipped += result.skipped ? 1 : 0;
      summary.chunksIndexed += result.chunks;
      summary.bySourceType[source.sourceType].processed += result.processed
        ? 1
        : 0;
      summary.bySourceType[source.sourceType].skipped += result.skipped ? 1 : 0;
      summary.bySourceType[source.sourceType].chunks += result.chunks;
    }

    this.logger.log(
      `Ingestion complete: processed=${summary.processed}, skipped=${summary.skipped}, chunks=${summary.chunksIndexed}`,
    );

    return summary;
  }

  private async loadSources(): Promise<IngestionSource[]> {
    const [files, products, orders] = await Promise.all([
      this.fileLoaderService.loadAll(),
      this.dbIngestionService.loadProducts(),
      this.dbIngestionService.loadOrders(),
    ]);

    return [...files, ...products, ...orders];
  }

  private async ingestSource(
    source: IngestionSource,
    force = false,
  ): Promise<{ processed: boolean; skipped: boolean; chunks: number }> {
    const contentHash = this.hashContent(source.content);
    const existing = await this.documentsRepository.findOne({
      where: { sourceKey: source.sourceKey },
    });

    if (!force && existing?.contentHash === contentHash) {
      this.logger.debug(`Skipping unchanged source ${source.sourceKey}`);
      return { processed: false, skipped: true, chunks: 0 };
    }

    const document =
      existing ??
      this.documentsRepository.create({
        sourceKey: source.sourceKey,
        sourceType: source.sourceType,
        contentHash,
        lastIndexedAt: new Date(),
      });

    document.contentHash = contentHash;
    document.lastIndexedAt = new Date();
    const savedDocument = await this.documentsRepository.save(document);

    await this.vectorStoreService.deleteByFilter({
      documentId: savedDocument.id,
    });

    const chunks = this.textChunkerService.split(
      source.content,
      this.config.chunkSize,
      this.config.chunkOverlap,
    );

    if (chunks.length === 0) {
      return { processed: true, skipped: false, chunks: 0 };
    }

    const embeddings = await this.ollamaService.embedBatch(
      chunks.map((chunk) => chunk.text),
    );

    const points: VectorPoint[] = chunks.map((chunk, index) => ({
      id: randomUUID(),
      vector: embeddings[index],
      payload: {
        documentId: savedDocument.id,
        source: source.sourceKey,
        sourceType: source.sourceType,
        title: source.title,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
      },
    }));

    await this.vectorStoreService.upsert(points);

    return { processed: true, skipped: false, chunks: points.length };
  }

  private hashContent(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }
}
