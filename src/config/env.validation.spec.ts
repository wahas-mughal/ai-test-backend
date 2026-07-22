import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  it('passes when required RAG variables are present', () => {
    const config = validateEnv({
      OLLAMA_BASE_URL: 'http://localhost:11434',
      OLLAMA_CHAT_MODEL: 'llama3.2',
      OLLAMA_EMBED_MODEL: 'nomic-embed-text',
      QDRANT_URL: 'http://localhost:6333',
    });

    expect(config.RAG_TOP_K).toBe('5');
    expect(config.RAG_MIN_SCORE).toBe('0.7');
  });

  it('throws when a required variable is missing', () => {
    expect(() =>
      validateEnv({
        OLLAMA_BASE_URL: 'http://localhost:11434',
        OLLAMA_CHAT_MODEL: 'llama3.2',
        OLLAMA_EMBED_MODEL: 'nomic-embed-text',
      }),
    ).toThrow('Missing required environment variable: QDRANT_URL');
  });
});
