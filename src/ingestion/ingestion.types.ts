import { VectorSourceType } from '../vector-store/vector-store.types';

export interface IngestionSource {
  sourceKey: string;
  sourceType: VectorSourceType;
  title: string;
  content: string;
}

export interface TextChunk {
  text: string;
  chunkIndex: number;
}

export interface ChunkMetadata {
  documentId: string;
  source: string;
  sourceType: VectorSourceType;
  title: string;
  chunkIndex: number;
  text: string;
}

export interface IngestionSummary {
  processed: number;
  skipped: number;
  chunksIndexed: number;
  forced: boolean;
  bySourceType: Record<
    VectorSourceType,
    { processed: number; skipped: number; chunks: number }
  >;
}

export interface IngestionOptions {
  force?: boolean;
}

export const EMPTY_SOURCE_TYPE_STATS = (): IngestionSummary['bySourceType'] => ({
  file: { processed: 0, skipped: 0, chunks: 0 },
  product: { processed: 0, skipped: 0, chunks: 0 },
  order: { processed: 0, skipped: 0, chunks: 0 },
});
