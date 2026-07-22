import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { OllamaService } from './ollama.service';

@Module({
  imports: [ConfigModule.forFeature(ragConfig)],
  providers: [OllamaService],
  exports: [OllamaService],
})
export class OllamaModule {}
