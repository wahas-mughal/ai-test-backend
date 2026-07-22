export enum MessageRole {
  USER = 'user',
  ASSISTANT = 'assistant',
  SYSTEM = 'system',
}

export interface MessageSource {
  title: string;
  sourceType: string;
  snippet: string;
  score: number;
}
