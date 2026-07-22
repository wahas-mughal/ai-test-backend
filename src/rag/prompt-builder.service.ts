import { Injectable } from '@nestjs/common';
import { OllamaChatMessage } from '../ollama/ollama.types';
import { RAG_SYSTEM_PROMPT, RetrievedChunk } from './rag.types';

@Injectable()
export class PromptBuilderService {
  buildContext(chunks: RetrievedChunk[]): string {
    if (chunks.length === 0) {
      return '';
    }

    return chunks
      .map(
        (chunk, index) =>
          `[Source ${index + 1}: ${chunk.title} (${chunk.sourceType})]\n${chunk.text}`,
      )
      .join('\n\n');
  }

  buildMessages(
    question: string,
    chunks: RetrievedChunk[],
    history: OllamaChatMessage[] = [],
  ): OllamaChatMessage[] {
    const context = this.buildContext(chunks);
    const userContent = `Context:\n${context}\n\nQuestion: ${question}`;

    return [
      { role: 'system', content: RAG_SYSTEM_PROMPT },
      ...history.filter((message) => message.role !== 'system'),
      { role: 'user', content: userContent },
    ];
  }
}
