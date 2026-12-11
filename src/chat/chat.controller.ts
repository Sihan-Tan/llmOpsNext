import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  chatRequestSchema,
  type ChatRequestBody,
  type ChatResponse,
} from './chat.schemas.js';
import { ChatService } from './chat.service.js';

/**
 * 聊天 HTTP 入口。
 */
@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /**
   * 一次非流式对话。
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  complete(
    @Body({ schema: chatRequestSchema }) body: ChatRequestBody,
  ): Promise<ChatResponse> {
    return this.chat.complete(body);
  }
}
