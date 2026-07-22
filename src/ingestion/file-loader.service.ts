import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import ragConfig from '../config/rag.config';
import { IngestionSource } from './ingestion.types';

const SUPPORTED_EXTENSIONS = new Set(['.md', '.txt']);

@Injectable()
export class FileLoaderService {
  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
  ) {}

  async loadAll(): Promise<IngestionSource[]> {
    const directory = this.config.knowledgeDir;
    let entries: string[];

    try {
      entries = await readdir(directory);
    } catch {
      return [];
    }

    const sources: IngestionSource[] = [];

    for (const entry of entries.sort()) {
      const extension = entry.slice(entry.lastIndexOf('.')).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(extension)) {
        continue;
      }

      const filePath = join(directory, entry);
      const content = await readFile(filePath, 'utf8');
      sources.push({
        sourceKey: `file:${entry}`,
        sourceType: 'file',
        title: entry,
        content,
      });
    }

    return sources;
  }
}
