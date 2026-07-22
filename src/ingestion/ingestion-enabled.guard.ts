import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import ragConfig from '../config/rag.config';

@Injectable()
export class IngestionEnabledGuard implements CanActivate {
  constructor(
    @Inject(ragConfig.KEY)
    private readonly config: ConfigType<typeof ragConfig>,
  ) {}

  canActivate(_context: ExecutionContext): boolean {
    if (!this.config.ingestionEnabled) {
      throw new NotFoundException();
    }

    return true;
  }
}
