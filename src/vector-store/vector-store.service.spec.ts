import { Test, TestingModule } from '@nestjs/testing';
import { QdrantClient } from '@qdrant/js-client-rest';
import ragConfig from '../config/rag.config';
import { VectorStoreService } from './vector-store.service';

jest.mock('@qdrant/js-client-rest');

describe('VectorStoreService', () => {
  let service: VectorStoreService;
  let client: jest.Mocked<QdrantClient>;

  beforeEach(async () => {
    client = {
      getCollections: jest.fn(),
      createCollection: jest.fn(),
      upsert: jest.fn(),
      search: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<QdrantClient>;

    (QdrantClient as jest.Mock).mockImplementation(() => client);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VectorStoreService,
        {
          provide: ragConfig.KEY,
          useValue: {
            ollamaBaseUrl: 'http://localhost:11434',
            ollamaChatModel: 'llama3.2',
            ollamaEmbedModel: 'nomic-embed-text',
            ollamaEmbedDimension: 768,
            qdrantUrl: 'http://localhost:6333',
            qdrantApiKey: '',
            collectionName: 'knowledge',
            chunkSize: 500,
            chunkOverlap: 50,
            topK: 5,
            minScore: 0.7,
          },
        },
      ],
    }).compile();

    service = module.get(VectorStoreService);
  });

  it('creates collection on init when missing', async () => {
    client.getCollections.mockResolvedValue({ collections: [] });
    client.createCollection.mockResolvedValue(true);

    await service.onModuleInit();

    expect(client.createCollection).toHaveBeenCalledWith('knowledge', {
      vectors: { size: 768, distance: 'Cosine' },
    });
  });

  it('skips collection creation when it already exists', async () => {
    client.getCollections.mockResolvedValue({
      collections: [{ name: 'knowledge' }],
    });

    await service.onModuleInit();

    expect(client.createCollection).not.toHaveBeenCalled();
  });

  it('upserts vector points', async () => {
    await service.upsert([
      {
        id: 'point-1',
        vector: [0.1, 0.2],
        payload: {
          documentId: 'doc-1',
          source: 'faq.md',
          sourceType: 'file',
          title: 'FAQ',
          chunkIndex: 0,
          text: 'sample',
        },
      },
    ]);

    expect(client.upsert).toHaveBeenCalledWith('knowledge', {
      wait: true,
      points: [
        {
          id: 'point-1',
          vector: [0.1, 0.2],
          payload: expect.objectContaining({ sourceType: 'file' }),
        },
      ],
    });
  });

  it('searches with score threshold and maps results', async () => {
    client.search.mockResolvedValue([
      {
        id: 'point-1',
        score: 0.91,
        payload: {
          documentId: 'doc-1',
          source: 'faq.md',
          sourceType: 'file',
          title: 'FAQ',
          chunkIndex: 0,
          text: 'sample',
        },
      },
    ]);

    const results = await service.search([0.1, 0.2], 5, 0.7);

    expect(client.search).toHaveBeenCalledWith('knowledge', {
      vector: [0.1, 0.2],
      limit: 5,
      score_threshold: 0.7,
      with_payload: true,
      filter: undefined,
    });
    expect(results).toHaveLength(1);
    expect(results[0].score).toBe(0.91);
  });

  it('deletes points by filter', async () => {
    await service.deleteByFilter({ documentId: 'doc-1' });

    expect(client.delete).toHaveBeenCalledWith('knowledge', {
      wait: true,
      filter: {
        must: [{ key: 'documentId', match: { value: 'doc-1' } }],
      },
    });
  });
});
