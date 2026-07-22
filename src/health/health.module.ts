import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [ConfigModule.forFeature(ragConfig)],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
