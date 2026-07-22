import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/order.entity';
import { OllamaModule } from '../ollama/ollama.module';
import { Product } from '../products/product.entity';
import { VectorStoreModule } from '../vector-store/vector-store.module';
import { DbIngestionService } from './db-ingestion.service';
import { Document } from './document.entity';
import { FileLoaderService } from './file-loader.service';
import { IngestionController } from './ingestion.controller';
import { IngestionEnabledGuard } from './ingestion-enabled.guard';
import { IngestionService } from './ingestion.service';
import { TextChunkerService } from './text-chunker.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, Product, Order]),
    OllamaModule,
    VectorStoreModule,
  ],
  controllers: [IngestionController],
  providers: [
    IngestionService,
    FileLoaderService,
    DbIngestionService,
    TextChunkerService,
    IngestionEnabledGuard,
  ],
  exports: [IngestionService],
})
export class IngestionModule {}
