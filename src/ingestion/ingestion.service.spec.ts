import { createHash } from 'crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import ragConfig from '../config/rag.config';
import { OllamaService } from '../ollama/ollama.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { DbIngestionService } from './db-ingestion.service';
import { Document } from './document.entity';
import { FileLoaderService } from './file-loader.service';
import { IngestionService } from './ingestion.service';
import { TextChunkerService } from './text-chunker.service';

describe('IngestionService', () => {
  let service: IngestionService;
  let documentsRepository: jest.Mocked<Repository<Document>>;
  let fileLoaderService: jest.Mocked<FileLoaderService>;
  let dbIngestionService: jest.Mocked<DbIngestionService>;
  let ollamaService: jest.Mocked<OllamaService>;
  let vectorStoreService: jest.Mocked<VectorStoreService>;

  beforeEach(async () => {
    documentsRepository = {
      findOne: jest.fn(),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({ id: 'doc-uuid', ...value })),
    } as unknown as jest.Mocked<Repository<Document>>;

    fileLoaderService = {
      loadAll: jest.fn(),
    } as unknown as jest.Mocked<FileLoaderService>;

    dbIngestionService = {
      loadProducts: jest.fn(),
      loadOrders: jest.fn(),
    } as unknown as jest.Mocked<DbIngestionService>;

    ollamaService = {
      embedBatch: jest.fn(),
    } as unknown as jest.Mocked<OllamaService>;

    vectorStoreService = {
      deleteByFilter: jest.fn(),
      upsert: jest.fn(),
    } as unknown as jest.Mocked<VectorStoreService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IngestionService,
        TextChunkerService,
        {
          provide: getRepositoryToken(Document),
          useValue: documentsRepository,
        },
        { provide: FileLoaderService, useValue: fileLoaderService },
        { provide: DbIngestionService, useValue: dbIngestionService },
        { provide: OllamaService, useValue: ollamaService },
        { provide: VectorStoreService, useValue: vectorStoreService },
        {
          provide: ragConfig.KEY,
          useValue: {
            chunkSize: 500,
            chunkOverlap: 50,
          },
        },
      ],
    }).compile();

    service = module.get(IngestionService);
  });

  it('ingests files, products, and orders and upserts vectors', async () => {
    fileLoaderService.loadAll.mockResolvedValue([
      {
        sourceKey: 'file:faq.md',
        sourceType: 'file',
        title: 'faq.md',
        content: 'Shipping takes 3-5 days.',
      },
    ]);
    dbIngestionService.loadProducts.mockResolvedValue([
      {
        sourceKey: 'product:1',
        sourceType: 'product',
        title: 'Product #1',
        content: 'Product #1 — Mouse (SKU: WM-001)\nPrice: $29.99',
      },
    ]);
    dbIngestionService.loadOrders.mockResolvedValue([
      {
        sourceKey: 'order:1',
        sourceType: 'order',
        title: 'Order #1',
        content: 'Order #1 — Status: shipped',
      },
    ]);

    documentsRepository.findOne.mockResolvedValue(null);
    ollamaService.embedBatch.mockImplementation(async (texts) =>
      texts.map(() => [0.1, 0.2, 0.3]),
    );

    const summary = await service.ingestAll();

    expect(summary.processed).toBe(3);
    expect(summary.skipped).toBe(0);
    expect(summary.chunksIndexed).toBe(3);
    expect(vectorStoreService.upsert).toHaveBeenCalledTimes(3);
    expect(summary.bySourceType.file.processed).toBe(1);
    expect(summary.bySourceType.product.processed).toBe(1);
    expect(summary.bySourceType.order.processed).toBe(1);
  });

  it('skips unchanged sources based on content hash', async () => {
    const content = 'Shipping takes 3-5 days.';
    fileLoaderService.loadAll.mockResolvedValue([
      {
        sourceKey: 'file:faq.md',
        sourceType: 'file',
        title: 'faq.md',
        content,
      },
    ]);
    dbIngestionService.loadProducts.mockResolvedValue([]);
    dbIngestionService.loadOrders.mockResolvedValue([]);

    documentsRepository.findOne.mockResolvedValue({
      id: 'doc-uuid',
      sourceKey: 'file:faq.md',
      sourceType: 'file',
      contentHash: createHash('sha256').update(content).digest('hex'),
      lastIndexedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const summary = await service.ingestAll();

    expect(summary.skipped).toBe(1);
    expect(ollamaService.embedBatch).not.toHaveBeenCalled();
  });

  it('re-indexes unchanged sources when force is true', async () => {
    const content = 'Shipping takes 3-5 days.';
    fileLoaderService.loadAll.mockResolvedValue([
      {
        sourceKey: 'file:faq.md',
        sourceType: 'file',
        title: 'faq.md',
        content,
      },
    ]);
    dbIngestionService.loadProducts.mockResolvedValue([]);
    dbIngestionService.loadOrders.mockResolvedValue([]);

    documentsRepository.findOne.mockResolvedValue({
      id: 'doc-uuid',
      sourceKey: 'file:faq.md',
      sourceType: 'file',
      contentHash: createHash('sha256').update(content).digest('hex'),
      lastIndexedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    ollamaService.embedBatch.mockImplementation(async (texts) =>
      texts.map(() => [0.1, 0.2, 0.3]),
    );

    const summary = await service.ingestAll({ force: true });

    expect(summary.forced).toBe(true);
    expect(summary.processed).toBe(1);
    expect(summary.skipped).toBe(0);
    expect(vectorStoreService.upsert).toHaveBeenCalledTimes(1);
  });
});
