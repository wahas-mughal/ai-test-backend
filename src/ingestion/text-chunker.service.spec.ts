import { TextChunkerService } from './text-chunker.service';

describe('TextChunkerService', () => {
  let service: TextChunkerService;

  beforeEach(() => {
    service = new TextChunkerService();
  });

  it('returns a single chunk for short text', () => {
    const chunks = service.split('Hello world', 500, 50);
    expect(chunks).toEqual([{ text: 'Hello world', chunkIndex: 0 }]);
  });

  it('splits markdown files by section headings', () => {
    const text = `# FAQ

## Shipping
Shipping takes 3-5 days.

## Returns
Returns are accepted within 30 days.`;

    const chunks = service.split(text, 500, 50);

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks.some((chunk) => chunk.text.includes('Shipping takes'))).toBe(
      true,
    );
    expect(chunks.some((chunk) => chunk.text.includes('Returns are accepted'))).toBe(
      true,
    );
  });
});
