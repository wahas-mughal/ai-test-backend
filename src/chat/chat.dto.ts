import { BadRequestException } from '@nestjs/common';

export class CreateSessionDto {
  title?: string;
}

export class SendMessageDto {
  content: string;

  static validate(dto: SendMessageDto): void {
    if (!dto.content || dto.content.trim().length === 0) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Message content must not be empty',
      });
    }
  }
}

export class PaginationQueryDto {
  page?: string;
  limit?: string;

  static parse(query: PaginationQueryDto, defaultLimit: number) {
    const page = Math.max(parseInt(query.page ?? '1', 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(query.limit ?? String(defaultLimit), 10) || defaultLimit, 1),
      100,
    );

    return { page, limit, skip: (page - 1) * limit };
  }
}
