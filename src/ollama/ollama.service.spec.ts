import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import ragConfig from '../config/rag.config';
import { OllamaService } from './ollama.service';

describe('OllamaService', () => {
  let service: OllamaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          load: [ragConfig],
        }),
      ],
      providers: [OllamaService],
    })
      .overrideProvider(ragConfig.KEY)
      .useValue({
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
        ollamaTemperature: 0.1,
      })
      .compile();

    service = module.get(OllamaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('embed returns embedding vector from Ollama', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ embedding: [0.1, 0.2, 0.3] }),
    } as Response);

    const result = await service.embed('hello');

    expect(result).toEqual([0.1, 0.2, 0.3]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:11434/api/embeddings',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          model: 'nomic-embed-text',
          prompt: 'search_query: hello',
        }),
      }),
    );
  });

  it('chat returns assistant message content from Ollama', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        message: { role: 'assistant', content: 'Hi there!' },
      }),
    } as Response);

    const result = await service.chat([
      { role: 'user', content: 'Hello' },
    ]);

    expect(result).toBe('Hi there!');
  });

  it('throws when Ollama returns an error status', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
      text: async () => 'service unavailable',
    } as Response);

    await expect(service.embed('hello')).rejects.toThrow(
      'Ollama request failed (503): service unavailable',
    );
  });
});
