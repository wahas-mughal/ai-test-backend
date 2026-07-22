import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { IngestionService } from '../src/ingestion/ingestion.service';
import { OllamaService } from '../src/ollama/ollama.service';
import { VectorStoreService } from '../src/vector-store/vector-store.service';

describe('Ingestion (e2e)', () => {
  let app: INestApplication<App>;
  let vectorStoreService: {
    deleteByFilter: jest.Mock;
    upsert: jest.Mock;
    countPoints: jest.Mock;
    ensureCollection: jest.Mock;
  };

  beforeEach(async () => {
    process.env.INGESTION_ENABLED = 'true';

    vectorStoreService = {
      deleteByFilter: jest.fn().mockResolvedValue(undefined),
      upsert: jest.fn().mockResolvedValue(undefined),
      countPoints: jest.fn().mockResolvedValue(6),
      ensureCollection: jest.fn().mockResolvedValue(undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(OllamaService)
      .useValue({
        embedBatch: jest.fn(async (texts: string[]) =>
          texts.map(() => Array.from({ length: 768 }, () => 0.01)),
        ),
      })
      .overrideProvider(VectorStoreService)
      .useValue({
        onModuleInit: jest.fn(),
        deleteByFilter: vectorStoreService.deleteByFilter,
        upsert: vectorStoreService.upsert,
        countPoints: vectorStoreService.countPoints,
        ensureCollection: vectorStoreService.ensureCollection,
        search: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /api/v1/admin/ingest indexes knowledge and returns summary', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/ingest')
      .expect(201);

    expect(response.body.forced).toBe(false);
    expect(response.body.processed + response.body.skipped).toBeGreaterThan(0);
    expect(response.body.bySourceType).toBeDefined();
  });

  it('POST /api/v1/admin/ingest?force=true re-indexes unchanged sources', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/ingest')
      .expect(201);

    vectorStoreService.upsert.mockClear();

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/ingest?force=true')
      .expect(201);

    expect(response.body.forced).toBe(true);
    expect(response.body.processed).toBeGreaterThan(0);
    expect(vectorStoreService.upsert).toHaveBeenCalled();
  });

  it('returns 404 when ingestion endpoint is disabled', async () => {
    process.env.INGESTION_ENABLED = 'false';
    await app.close();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(VectorStoreService)
      .useValue({
        onModuleInit: jest.fn(),
        deleteByFilter: jest.fn(),
        upsert: jest.fn(),
        countPoints: jest.fn().mockResolvedValue(0),
        ensureCollection: jest.fn(),
        search: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    await request(app.getHttpServer()).post('/api/v1/admin/ingest').expect(404);
  });
});

describe('Ingestion integration with Qdrant (e2e)', () => {
  const runIntegration =
    process.env.QDRANT_URL && process.env.RUN_QDRANT_E2E === 'true'
      ? it
      : it.skip;

  runIntegration('indexes vectors in Qdrant when services are available', async () => {
    process.env.INGESTION_ENABLED = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleFixture.createNestApplication();
    await app.init();

    const ingestionService = app.get(IngestionService);
    const vectorStoreService = app.get(VectorStoreService);

    const beforeCount = await vectorStoreService.countPoints();
    const summary = await ingestionService.ingestAll();
    const afterCount = await vectorStoreService.countPoints();

    expect(summary.chunksIndexed).toBeGreaterThan(0);
    expect(afterCount).toBeGreaterThanOrEqual(
      beforeCount + summary.chunksIndexed,
    );

    await app.close();
  });
});
