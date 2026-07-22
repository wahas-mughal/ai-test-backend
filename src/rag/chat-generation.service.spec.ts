import { Test, TestingModule } from '@nestjs/testing';
import { OllamaService } from '../ollama/ollama.service';
import { ChatGenerationService } from './chat-generation.service';
import { PromptBuilderService } from './prompt-builder.service';
import { NO_CONTEXT_MESSAGE } from './rag.types';
import { RetrievalService } from './retrieval.service';

describe('ChatGenerationService', () => {
  let service: ChatGenerationService;
  let retrievalService: jest.Mocked<RetrievalService>;
  let promptBuilderService: jest.Mocked<PromptBuilderService>;
  let ollamaService: jest.Mocked<OllamaService>;

  beforeEach(async () => {
    retrievalService = {
      retrieve: jest.fn(),
      toSources: jest.fn(),
    } as unknown as jest.Mocked<RetrievalService>;

    promptBuilderService = {
      buildMessages: jest.fn(),
    } as unknown as jest.Mocked<PromptBuilderService>;

    ollamaService = {
      chat: jest.fn(),
    } as unknown as jest.Mocked<OllamaService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatGenerationService,
        { provide: RetrievalService, useValue: retrievalService },
        { provide: PromptBuilderService, useValue: promptBuilderService },
        { provide: OllamaService, useValue: ollamaService },
      ],
    }).compile();

    service = module.get(ChatGenerationService);
  });

  it('returns a safe fallback when retrieval finds no context', async () => {
    retrievalService.retrieve.mockResolvedValue([]);

    const answer = await service.generate('What is the warranty policy?');

    expect(answer.content).toBe(NO_CONTEXT_MESSAGE);
    expect(answer.sources).toEqual([]);
    expect(ollamaService.chat).not.toHaveBeenCalled();
  });

  it('generates a reply with sources when context is found', async () => {
    const chunks = [
      {
        title: 'shipping-faq.md',
        sourceType: 'file' as const,
        snippet: 'Shipping takes 3-5 days.',
        score: 0.91,
        text: 'Shipping takes 3-5 days.',
      },
    ];

    retrievalService.retrieve.mockResolvedValue(chunks);
    retrievalService.toSources.mockReturnValue([
      {
        title: 'shipping-faq.md',
        sourceType: 'file',
        snippet: 'Shipping takes 3-5 days.',
        score: 0.91,
      },
    ]);
    promptBuilderService.buildMessages.mockReturnValue([
      { role: 'system', content: 'system' },
      { role: 'user', content: 'question with context' },
    ]);
    ollamaService.chat.mockResolvedValue('Shipping takes 3-5 business days.');

    const answer = await service.generate('How long does shipping take?');

    expect(promptBuilderService.buildMessages).toHaveBeenCalledWith(
      'How long does shipping take?',
      chunks,
      [],
    );
    expect(ollamaService.chat).toHaveBeenCalled();
    expect(answer.content).toBe('Shipping takes 3-5 business days.');
    expect(answer.sources).toHaveLength(1);
  });
});
