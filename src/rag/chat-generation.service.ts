import { Injectable } from '@nestjs/common';
import { OllamaService } from '../ollama/ollama.service';
import { OllamaChatMessage } from '../ollama/ollama.types';
import { PromptBuilderService } from './prompt-builder.service';
import { RetrievalService } from './retrieval.service';
import { NO_CONTEXT_MESSAGE, RagAnswer } from './rag.types';

@Injectable()
export class ChatGenerationService {
  constructor(
    private readonly retrievalService: RetrievalService,
    private readonly promptBuilderService: PromptBuilderService,
    private readonly ollamaService: OllamaService,
  ) {}

  async generate(
    question: string,
    history: OllamaChatMessage[] = [],
  ): Promise<RagAnswer> {
    const chunks = await this.retrievalService.retrieve(question);

    if (chunks.length === 0) {
      return {
        content: NO_CONTEXT_MESSAGE,
        sources: [],
      };
    }

    const messages = this.promptBuilderService.buildMessages(
      question,
      chunks,
      history,
    );
    const content = await this.ollamaService.chat(messages);

    return {
      content,
      sources: this.retrievalService.toSources(chunks),
    };
  }
}
