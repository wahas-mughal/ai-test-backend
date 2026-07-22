import { Test, TestingModule } from '@nestjs/testing';
import { QdrantClient } from '@qdrant/js-client-rest';
import ragConfig from '../config/rag.config';
import { HealthService } from './health.service';

jest.mock('@qdrant/js-client-rest');

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: ragConfig.KEY,
          useValue: {
            ollamaBaseUrl: 'http://localhost:11434',
            qdrantUrl: 'http://localhost:6333',
            qdrantApiKey: '',
          },
        },
      ],
    }).compile();

    service = module.get(HealthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns ok when qdrant and ollama are reachable', async () => {
    (QdrantClient as jest.Mock).mockImplementation(() => ({
      getCollections: jest.fn().mockResolvedValue({ collections: [] }),
    }));

    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
    } as Response);

    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.checks.qdrant.status).toBe('up');
    expect(result.checks.ollama.status).toBe('up');
  });

  it('returns degraded when ollama is down', async () => {
    (QdrantClient as jest.Mock).mockImplementation(() => ({
      getCollections: jest.fn().mockResolvedValue({ collections: [] }),
    }));

    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('connection refused'));

    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.checks.ollama.status).toBe('down');
  });
});
