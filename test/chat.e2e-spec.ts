import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { RagService } from '../src/rag/rag.service';
import { VectorStoreService } from '../src/vector-store/vector-store.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Chat (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RagService)
      .useValue({
        answer: jest.fn().mockResolvedValue({
          content: 'Shipping takes 3-5 business days.',
          sources: [
            {
              title: 'shipping-faq.md',
              sourceType: 'file',
              snippet: 'Shipping takes 3-5 days.',
              score: 0.91,
            },
          ],
        }),
      })
      .overrideProvider(VectorStoreService)
      .useValue({
        onModuleInit: jest.fn(),
        ensureCollection: jest.fn(),
        deleteByFilter: jest.fn(),
        upsert: jest.fn(),
        search: jest.fn(),
        countPoints: jest.fn().mockResolvedValue(0),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates a session, sends a message, and returns a RAG reply', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/chat/sessions')
      .send({})
      .expect(201);

    const sessionId = createResponse.body.sessionId;
    expect(sessionId).toBeDefined();

    const messageResponse = await request(app.getHttpServer())
      .post(`/api/v1/chat/sessions/${sessionId}/messages`)
      .send({ content: 'How long does shipping take?' })
      .expect(201);

    expect(messageResponse.body.role).toBe('assistant');
    expect(messageResponse.body.content).toContain('Shipping takes');
    expect(messageResponse.body.sources).toHaveLength(1);

    const historyResponse = await request(app.getHttpServer())
      .get(`/api/v1/chat/sessions/${sessionId}/messages`)
      .expect(200);

    expect(historyResponse.body.total).toBe(2);
    expect(historyResponse.body.data[0].role).toBe('user');
    expect(historyResponse.body.data[1].role).toBe('assistant');
  });

  it('returns 404 for unknown session', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/chat/sessions/00000000-0000-0000-0000-000000000000/messages')
      .expect(404);

    expect(response.body.code).toBe('SESSION_NOT_FOUND');
  });

  it('returns validation error for empty message content', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/chat/sessions')
      .send({})
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/chat/sessions/${createResponse.body.sessionId}/messages`)
      .send({ content: '   ' })
      .expect(400);

    expect(response.body.code).toBe('VALIDATION_ERROR');
  });
});
