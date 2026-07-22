import { PromptBuilderService } from './prompt-builder.service';
import { RAG_SYSTEM_PROMPT } from './rag.types';

describe('PromptBuilderService', () => {
  let service: PromptBuilderService;

  beforeEach(() => {
    service = new PromptBuilderService();
  });

  it('builds labeled context from retrieved chunks', () => {
    const context = service.buildContext([
      {
        title: 'shipping-faq.md',
        sourceType: 'file',
        snippet: 'Shipping takes 3-5 days.',
        score: 0.91,
        text: 'Shipping takes 3-5 days.',
      },
      {
        title: 'Order #12',
        sourceType: 'order',
        snippet: 'Order #12 — Status: shipped',
        score: 0.88,
        text: 'Order #12 — Status: shipped',
      },
    ]);

    expect(context).toContain('[Source 1: shipping-faq.md (file)]');
    expect(context).toContain('[Source 2: Order #12 (order)]');
    expect(context).toContain('Shipping takes 3-5 days.');
  });

  it('builds chat messages with system prompt, history, and context', () => {
    const messages = service.buildMessages(
      'How long does shipping take?',
      [
        {
          title: 'shipping-faq.md',
          sourceType: 'file',
          snippet: 'Shipping takes 3-5 days.',
          score: 0.91,
          text: 'Shipping takes 3-5 days.',
        },
      ],
      [{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello!' }],
    );

    expect(messages[0]).toEqual({
      role: 'system',
      content: RAG_SYSTEM_PROMPT,
    });
    expect(messages[1]).toEqual({ role: 'user', content: 'Hi' });
    expect(messages[2]).toEqual({ role: 'assistant', content: 'Hello!' });
    expect(messages[3].content).toContain('Context:');
    expect(messages[3].content).toContain('Question: How long does shipping take?');
  });
});
