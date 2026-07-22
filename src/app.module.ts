import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './config/env.validation';
import ragConfig from './config/rag.config';
import { ChatModule } from './chat/chat.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { OllamaModule } from './ollama/ollama.module';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';
import { RagModule } from './rag/rag.module';
import { VectorStoreModule } from './vector-store/vector-store.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [ragConfig],
    }),
    DatabaseModule,
    ChatModule,
    ProductsModule,
    OrdersModule,
    HealthModule,
    IngestionModule,
    RagModule,
    OllamaModule,
    VectorStoreModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
