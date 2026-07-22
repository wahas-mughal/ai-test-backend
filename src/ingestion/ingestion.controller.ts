import { Controller, Post, Query, UseGuards } from '@nestjs/common';
import { IngestionEnabledGuard } from './ingestion-enabled.guard';
import { IngestionService } from './ingestion.service';

@Controller('api/v1/admin')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post('ingest')
  @UseGuards(IngestionEnabledGuard)
  ingest(@Query('force') force?: string) {
    return this.ingestionService.ingestAll({ force: force === 'true' });
  }
}
