import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CreateSessionDto, PaginationQueryDto, SendMessageDto } from './chat.dto';
import { ChatService } from './chat.service';

@Controller('api/v1/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('sessions')
  createSession(@Body() dto?: CreateSessionDto) {
    return this.chatService.createSession(dto?.title);
  }

  @Get('sessions')
  listSessions(@Query() query: PaginationQueryDto) {
    const { page, limit } = PaginationQueryDto.parse(query, 20);
    return this.chatService.listSessions(page, limit);
  }

  @Get('sessions/:id/messages')
  listMessages(
    @Param('id') sessionId: string,
    @Query() query: PaginationQueryDto,
  ) {
    const { page, limit } = PaginationQueryDto.parse(query, 50);
    return this.chatService.listMessages(sessionId, page, limit);
  }

  @Post('sessions/:id/messages')
  sendMessage(
    @Param('id') sessionId: string,
    @Body() dto?: SendMessageDto,
  ) {
    return this.chatService.sendMessage(sessionId, dto ?? { content: '' });
  }
}
