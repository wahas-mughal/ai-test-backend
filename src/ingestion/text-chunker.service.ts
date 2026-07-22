import { Injectable } from '@nestjs/common';
import { TextChunk } from './ingestion.types';

@Injectable()
export class TextChunkerService {
  split(text: string, chunkSize: number, chunkOverlap: number): TextChunk[] {
    const sections = this.splitIntoSections(text);
    const chunks: TextChunk[] = [];
    let chunkIndex = 0;

    for (const section of sections) {
      for (const chunk of this.splitSection(section, chunkSize, chunkOverlap)) {
        chunks.push({ text: chunk.text, chunkIndex: chunkIndex++ });
      }
    }

    return chunks;
  }

  private splitIntoSections(text: string): string[] {
    const normalized = text.replace(/\r\n/g, '\n').trim();
    if (!normalized) {
      return [];
    }

    if (!normalized.includes('\n## ')) {
      return [normalized];
    }

    return normalized
      .split(/\n(?=## )/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  private splitSection(
    text: string,
    chunkSize: number,
    chunkOverlap: number,
  ): TextChunk[] {
    const maxChars = chunkSize * 4;
    const overlapChars = chunkOverlap * 4;

    if (text.length <= maxChars) {
      return [{ text, chunkIndex: 0 }];
    }

    const paragraphs = text.split(/\n{2,}/);
    const merged = this.mergeParagraphs(paragraphs, maxChars);
    const chunks: TextChunk[] = [];
    let buffer = '';
    let chunkIndex = 0;

    for (const part of merged) {
      const candidate = buffer ? `${buffer}\n\n${part}` : part;
      if (candidate.length <= maxChars) {
        buffer = candidate;
        continue;
      }

      if (buffer) {
        chunks.push({ text: buffer, chunkIndex: chunkIndex++ });
        buffer = this.takeOverlap(buffer, overlapChars);
      }

      if (part.length <= maxChars) {
        buffer = buffer ? `${buffer}\n\n${part}` : part;
        continue;
      }

      let start = 0;
      while (start < part.length) {
        const end = Math.min(start + maxChars, part.length);
        const slice = part.slice(start, end);
        chunks.push({ text: slice, chunkIndex: chunkIndex++ });
        if (end >= part.length) {
          buffer = this.takeOverlap(slice, overlapChars);
          break;
        }
        start = end - overlapChars;
      }
    }

    if (buffer.trim()) {
      chunks.push({ text: buffer.trim(), chunkIndex: chunkIndex++ });
    }

    return chunks;
  }

  private mergeParagraphs(paragraphs: string[], maxChars: number): string[] {
    const merged: string[] = [];
    let current = '';

    for (const paragraph of paragraphs) {
      const trimmed = paragraph.trim();
      if (!trimmed) {
        continue;
      }

      const candidate = current ? `${current}\n\n${trimmed}` : trimmed;
      if (candidate.length <= maxChars) {
        current = candidate;
      } else {
        if (current) {
          merged.push(current);
        }
        current = trimmed;
      }
    }

    if (current) {
      merged.push(current);
    }

    return merged;
  }

  private takeOverlap(text: string, overlapChars: number): string {
    if (overlapChars <= 0) {
      return '';
    }
    return text.slice(Math.max(0, text.length - overlapChars));
  }
}
