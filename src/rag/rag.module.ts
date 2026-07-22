import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { OllamaModule } from '../ollama/ollama.module';
import { VectorStoreModule } from '../vector-store/vector-store.module';
import { ChatGenerationService } from './chat-generation.service';
import { PromptBuilderService } from './prompt-builder.service';
import { RagService } from './rag.service';
import { RetrievalService } from './retrieval.service';

@Module({
  imports: [ConfigModule.forFeature(ragConfig), OllamaModule, VectorStoreModule],
  providers: [
    RetrievalService,
    PromptBuilderService,
    ChatGenerationService,
    RagService,
  ],
  exports: [RagService, RetrievalService, ChatGenerationService],
})
export class RagModule {}
