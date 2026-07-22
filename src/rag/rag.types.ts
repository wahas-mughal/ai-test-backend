import { VectorSourceType } from '../vector-store/vector-store.types';
import { OllamaChatMessage } from '../ollama/ollama.types';

export interface RagSource {
  title: string;
  sourceType: VectorSourceType;
  snippet: string;
  score: number;
}

export interface RetrievedChunk extends RagSource {
  text: string;
}

export interface RagAnswer {
  content: string;
  sources: RagSource[];
}

export interface RagRequest {
  question: string;
  history?: OllamaChatMessage[];
}

export const NO_CONTEXT_MESSAGE =
  "I couldn't find any relevant information in our knowledge base to answer your question. Please try rephrasing or contact support.";

export const RAG_SYSTEM_PROMPT = `You are a helpful assistant for a mobile shopping app.
Use ONLY the numbered sources in the context below. Follow these rules strictly:
1. Answer only with facts explicitly stated in the sources.
2. If the user asks about a specific order number, product, or SKU, use the matching source — do not guess.
3. If the sources do not contain the answer, say you do not have that information.
4. Do not invent prices, order statuses, shipping times, or product details.
5. Keep answers concise (2-4 sentences) and mention the relevant order/product when applicable.`;
