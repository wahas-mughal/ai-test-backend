export type VectorSourceType = 'file' | 'product' | 'order';

export interface VectorPayload {
  documentId: string;
  source: string;
  sourceType: VectorSourceType;
  title: string;
  chunkIndex: number;
  text: string;
  [key: string]: unknown;
}

export interface VectorPoint {
  id: string;
  vector: number[];
  payload: VectorPayload;
}

export interface VectorSearchResult {
  id: string;
  score: number;
  payload: VectorPayload;
}

export interface VectorSearchFilter {
  sourceType?: VectorSourceType;
  documentId?: string;
  source?: string;
}
