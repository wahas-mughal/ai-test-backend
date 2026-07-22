import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { VectorStoreService } from './vector-store.service';

@Module({
  imports: [ConfigModule.forFeature(ragConfig)],
  providers: [VectorStoreService],
  exports: [VectorStoreService],
})
export class VectorStoreModule {}
