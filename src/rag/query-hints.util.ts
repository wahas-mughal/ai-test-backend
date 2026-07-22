export interface QueryHints {
  orderId?: number;
  sku?: string;
}

const ORDER_PATTERN = /\border\s*#?\s*(\d+)\b/i;
const SKU_PATTERN = /\b(SKU[:\s-]*)?([A-Z]{2,}-\d{3})\b/i;

export function extractQueryHints(question: string): QueryHints {
  const hints: QueryHints = {};

  const orderMatch = question.match(ORDER_PATTERN);
  if (orderMatch) {
    hints.orderId = parseInt(orderMatch[1], 10);
  }

  const skuMatch = question.match(SKU_PATTERN);
  if (skuMatch) {
    hints.sku = skuMatch[2].toUpperCase();
  }

  return hints;
}

export function formatEmbeddingInput(
  text: string,
  task: 'query' | 'document',
): string {
  const prefix = task === 'query' ? 'search_query: ' : 'search_document: ';
  return `${prefix}${text}`;
}
