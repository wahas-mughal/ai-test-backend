import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RagService } from '../rag/rag.service';
import { ChatMessage } from './chat-message.entity';
import { ChatSession } from './chat-session.entity';
import { ChatService } from './chat.service';
import { MessageRole } from './chat.types';

describe('ChatService', () => {
  let service: ChatService;
  let sessionsRepository: jest.Mocked<Repository<ChatSession>>;
  let messagesRepository: jest.Mocked<Repository<ChatMessage>>;
  let ragService: jest.Mocked<RagService>;

  beforeEach(async () => {
    sessionsRepository = {
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({
        id: 'session-1',
        createdAt: new Date('2026-03-01T00:00:00.000Z'),
        updatedAt: new Date('2026-03-01T00:00:00.000Z'),
        ...value,
      })),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<Repository<ChatSession>>;

    messagesRepository = {
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({
        id: value.role === MessageRole.USER ? 'user-msg-1' : 'assistant-msg-1',
        createdAt: new Date('2026-03-01T00:00:00.000Z'),
        ...value,
      })),
      find: jest.fn(),
      findAndCount: jest.fn(),
    } as unknown as jest.Mocked<Repository<ChatMessage>>;

    ragService = {
      answer: jest.fn(),
    } as unknown as jest.Mocked<RagService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getRepositoryToken(ChatSession), useValue: sessionsRepository },
        { provide: getRepositoryToken(ChatMessage), useValue: messagesRepository },
        { provide: RagService, useValue: ragService },
      ],
    }).compile();

    service = module.get(ChatService);
  });

  it('creates a chat session', async () => {
    const session = await service.createSession();

    expect(session.sessionId).toBe('session-1');
    expect(session.title).toBeNull();
  });

  it('sends a message, runs RAG, and returns assistant reply with sources', async () => {
    sessionsRepository.findOne.mockResolvedValue({
      id: 'session-1',
      title: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: [],
    });
    messagesRepository.find.mockResolvedValue([]);
    ragService.answer.mockResolvedValue({
      content: 'Shipping takes 3-5 business days.',
      sources: [
        {
          title: 'shipping-faq.md',
          sourceType: 'file',
          snippet: 'Shipping takes 3-5 days.',
          score: 0.91,
        },
      ],
    });

    const response = await service.sendMessage('session-1', {
      content: 'How long does shipping take?',
    });

    expect(ragService.answer).toHaveBeenCalledWith({
      question: 'How long does shipping take?',
      history: [],
    });
    expect(response.role).toBe(MessageRole.ASSISTANT);
    expect(response.content).toContain('Shipping takes');
    expect(response.sources).toHaveLength(1);
    expect(sessionsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'How long does shipping take?' }),
    );
  });

  it('throws when session is not found', async () => {
    sessionsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.sendMessage('missing-session', { content: 'Hello' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
