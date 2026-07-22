const REQUIRED_RAG_VARS = [
  'OLLAMA_BASE_URL',
  'OLLAMA_CHAT_MODEL',
  'OLLAMA_EMBED_MODEL',
  'QDRANT_URL',
] as const;

const OPTIONAL_NUMERIC_DEFAULTS: Record<string, number> = {
  RAG_CHUNK_SIZE: 500,
  RAG_CHUNK_OVERLAP: 50,
  RAG_TOP_K: 5,
  RAG_MIN_SCORE: 0.7,
  OLLAMA_EMBED_DIMENSION: 768,
};

export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  for (const key of REQUIRED_RAG_VARS) {
    if (!config[key] || String(config[key]).trim() === '') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  for (const [key, defaultValue] of Object.entries(OPTIONAL_NUMERIC_DEFAULTS)) {
    if (config[key] === undefined || config[key] === '') {
      config[key] = String(defaultValue);
    }
  }

  return config;
}
