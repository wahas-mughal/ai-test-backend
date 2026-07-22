import { Injectable } from '@nestjs/common';
import { ChatGenerationService } from './chat-generation.service';
import { RagAnswer, RagRequest } from './rag.types';

@Injectable()
export class RagService {
  constructor(private readonly chatGenerationService: ChatGenerationService) {}

  answer(request: RagRequest): Promise<RagAnswer> {
    return this.chatGenerationService.generate(
      request.question,
      request.history ?? [],
    );
  }
}
