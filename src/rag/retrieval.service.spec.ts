import { Test, TestingModule } from '@nestjs/testing';
import ragConfig from '../config/rag.config';
import { OllamaService } from '../ollama/ollama.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { RetrievalService } from './retrieval.service';

describe('RetrievalService', () => {
  let service: RetrievalService;
  let ollamaService: jest.Mocked<OllamaService>;
  let vectorStoreService: jest.Mocked<VectorStoreService>;

  beforeEach(async () => {
    ollamaService = {
      embed: jest.fn(),
    } as unknown as jest.Mocked<OllamaService>;

    vectorStoreService = {
      search: jest.fn(),
    } as unknown as jest.Mocked<VectorStoreService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RetrievalService,
        { provide: OllamaService, useValue: ollamaService },
        { provide: VectorStoreService, useValue: vectorStoreService },
        {
          provide: ragConfig.KEY,
          useValue: { topK: 5, minScore: 0.55 },
        },
      ],
    }).compile();

    service = module.get(RetrievalService);
  });

  it('embeds the query and searches the vector store', async () => {
    ollamaService.embed.mockResolvedValue([0.1, 0.2]);
    vectorStoreService.search.mockResolvedValue([
      {
        id: 'point-1',
        score: 0.91,
        payload: {
          documentId: 'doc-1',
          source: 'file:faq.md',
          sourceType: 'file',
          title: 'shipping-faq.md',
          chunkIndex: 0,
          text: 'Shipping takes 3-5 days.',
        },
      },
    ]);

    const chunks = await service.retrieve('How long does shipping take?');

    expect(ollamaService.embed).toHaveBeenCalledWith(
      'How long does shipping take?',
      'query',
    );
    expect(vectorStoreService.search).toHaveBeenCalledWith(
      [0.1, 0.2],
      5,
      0.55,
      undefined,
    );
    expect(chunks).toHaveLength(1);
    expect(chunks[0].title).toBe('shipping-faq.md');
  });

  it('prioritizes exact order matches when order number is in the question', async () => {
    ollamaService.embed.mockResolvedValue([0.1, 0.2]);
    vectorStoreService.search.mockImplementation(async (_vector, _limit, _score, filter) => {
      if (filter?.source === 'order:5') {
        return [
          {
            id: 'point-order',
            score: 0.95,
            payload: {
              documentId: 'doc-order',
              source: 'order:5',
              sourceType: 'order',
              title: 'Order #5',
              chunkIndex: 0,
              text: 'Order #5 — Status: shipped',
            },
          },
        ];
      }

      return [];
    });

    const chunks = await service.retrieve('What is the status of order #5?');

    expect(chunks[0].title).toBe('Order #5');
    expect(vectorStoreService.search).toHaveBeenCalledWith(
      [0.1, 0.2],
      1,
      0.55,
      { source: 'order:5' },
    );
  });

  it('returns an empty list when no chunks meet the score threshold', async () => {
    ollamaService.embed.mockResolvedValue([0.1, 0.2]);
    vectorStoreService.search.mockResolvedValue([]);

    const chunks = await service.retrieve('Unknown question');

    expect(chunks).toEqual([]);
  });
});
