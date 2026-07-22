import { registerAs } from '@nestjs/config';

export default registerAs('rag', () => ({
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL!.replace(/\/$/, ''),
  ollamaChatModel: process.env.OLLAMA_CHAT_MODEL!,
  ollamaEmbedModel: process.env.OLLAMA_EMBED_MODEL!,
  ollamaEmbedDimension: parseInt(
    process.env.OLLAMA_EMBED_DIMENSION ?? '768',
    10,
  ),
  qdrantUrl: process.env.QDRANT_URL!,
  qdrantApiKey: process.env.QDRANT_API_KEY ?? '',
  collectionName: process.env.QDRANT_COLLECTION_NAME ?? 'knowledge',
  chunkSize: parseInt(process.env.RAG_CHUNK_SIZE ?? '500', 10),
  chunkOverlap: parseInt(process.env.RAG_CHUNK_OVERLAP ?? '50', 10),
  topK: parseInt(process.env.RAG_TOP_K ?? '5', 10),
  minScore: parseFloat(process.env.RAG_MIN_SCORE ?? '0.55'),
  knowledgeDir: process.env.KNOWLEDGE_DIR ?? 'knowledge',
  ingestionEnabled: process.env.INGESTION_ENABLED === 'true',
  ollamaTemperature: parseFloat(process.env.OLLAMA_TEMPERATURE ?? '0.1'),
}));

export type RagConfig = ReturnType<typeof import('./rag.config').default>;
