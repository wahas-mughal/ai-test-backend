import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { IngestionService } from './ingestion.service';

async function runIngestion() {
  const force = process.argv.includes('--force');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const ingestionService = app.get(IngestionService);
    const summary = await ingestionService.ingestAll({ force });
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await app.close();
  }
}

runIngestion().catch((error) => {
  console.error('Ingestion failed:', error);
  process.exit(1);
});
