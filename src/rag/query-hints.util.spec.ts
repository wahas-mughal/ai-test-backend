import { extractQueryHints } from './query-hints.util';

describe('extractQueryHints', () => {
  it('extracts order id from question', () => {
    expect(extractQueryHints('What is the status of order #5?').orderId).toBe(5);
    expect(extractQueryHints('Tell me about order 12').orderId).toBe(12);
  });

  it('extracts sku from question', () => {
    expect(extractQueryHints('Do you have SKU WM-001 in stock?').sku).toBe(
      'WM-001',
    );
  });
});
