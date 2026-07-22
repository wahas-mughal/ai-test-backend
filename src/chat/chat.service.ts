import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OllamaChatMessage } from '../ollama/ollama.types';
import { RagService } from '../rag/rag.service';
import { ChatMessage } from './chat-message.entity';
import { ChatSession } from './chat-session.entity';
import { SendMessageDto } from './chat.dto';
import { MessageRole } from './chat.types';

const SESSION_TITLE_MAX_LENGTH = 60;
const HISTORY_MESSAGE_LIMIT = 10;

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatSession)
    private readonly sessionsRepository: Repository<ChatSession>,
    @InjectRepository(ChatMessage)
    private readonly messagesRepository: Repository<ChatMessage>,
    private readonly ragService: RagService,
  ) {}

  async createSession(title?: string) {
    const session = await this.sessionsRepository.save(
      this.sessionsRepository.create({ title: title?.trim() || null }),
    );

    return this.toSessionResponse(session);
  }

  async listSessions(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [sessions, total] = await this.sessionsRepository.findAndCount({
      order: { updatedAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data: sessions.map((session) => this.toSessionResponse(session)),
      page,
      limit,
      total,
    };
  }

  async listMessages(sessionId: string, page: number, limit: number) {
    await this.getSessionOrThrow(sessionId);

    const skip = (page - 1) * limit;
    const [messages, total] = await this.messagesRepository.findAndCount({
      where: { sessionId },
      order: { createdAt: 'ASC' },
      skip,
      take: limit,
    });

    return {
      data: messages.map((message) => this.toMessageResponse(message)),
      page,
      limit,
      total,
    };
  }

  async sendMessage(sessionId: string, dto: SendMessageDto) {
    SendMessageDto.validate(dto);

    const session = await this.getSessionOrThrow(sessionId);
    const content = dto.content.trim();

    const userMessage = await this.messagesRepository.save(
      this.messagesRepository.create({
        sessionId: session.id,
        role: MessageRole.USER,
        content,
        sources: null,
      }),
    );

    if (!session.title) {
      session.title = this.buildSessionTitle(content);
      await this.sessionsRepository.save(session);
    } else {
      await this.sessionsRepository.update(session.id, {
        updatedAt: new Date(),
      });
    }

    const history = await this.buildHistory(session.id, userMessage.id);
    const answer = await this.ragService.answer({
      question: content,
      history,
    });

    const assistantMessage = await this.messagesRepository.save(
      this.messagesRepository.create({
        sessionId: session.id,
        role: MessageRole.ASSISTANT,
        content: answer.content,
        sources: answer.sources,
      }),
    );

    return this.toMessageResponse(assistantMessage);
  }

  private async getSessionOrThrow(sessionId: string): Promise<ChatSession> {
    const session = await this.sessionsRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'SESSION_NOT_FOUND',
        message: `Chat session ${sessionId} not found`,
      });
    }

    return session;
  }

  private async buildHistory(
    sessionId: string,
    currentMessageId: string,
  ): Promise<OllamaChatMessage[]> {
    const messages = await this.messagesRepository.find({
      where: { sessionId },
      order: { createdAt: 'DESC' },
      take: HISTORY_MESSAGE_LIMIT + 1,
    });

    return messages
      .filter((message) => message.id !== currentMessageId)
      .reverse()
      .slice(-HISTORY_MESSAGE_LIMIT)
      .map((message) => ({
        role: message.role as OllamaChatMessage['role'],
        content: message.content,
      }));
  }

  private buildSessionTitle(content: string): string {
    const normalized = content.replace(/\s+/g, ' ').trim();
    if (normalized.length <= SESSION_TITLE_MAX_LENGTH) {
      return normalized;
    }

    return `${normalized.slice(0, SESSION_TITLE_MAX_LENGTH - 3)}...`;
  }

  private toSessionResponse(session: ChatSession) {
    return {
      sessionId: session.id,
      title: session.title,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }

  private toMessageResponse(message: ChatMessage) {
    return {
      messageId: message.id,
      role: message.role,
      content: message.content,
      sources: message.sources ?? undefined,
      createdAt: message.createdAt,
    };
  }
}
