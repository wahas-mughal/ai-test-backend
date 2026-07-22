export type OllamaChatRole = 'system' | 'user' | 'assistant';

export type EmbedTask = 'query' | 'document';

export interface OllamaChatOptions {
  temperature?: number;
}

export interface OllamaChatMessage {
  role: OllamaChatRole;
  content: string;
}

export interface OllamaEmbedResponse {
  embedding: number[];
}

export interface OllamaChatResponse {
  message: {
    role: string;
    content: string;
  };
}
