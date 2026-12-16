import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  chatLcelRequestSchema,
  chatParallelRequestSchema,
  chatRequestSchema,
  type ChatLcelRequestBody,
  type ChatParallelRequestBody,
  type ChatParallelResponse,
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

  /**
   * LCEL 链式调用示例（Prompt → Model → StringOutputParser）。
   */
  @Post('lcel')
  @HttpCode(HttpStatus.OK)
  completeWithLcel(
    @Body({ schema: chatLcelRequestSchema }) body: ChatLcelRequestBody,
  ): Promise<ChatResponse> {
    return this.chat.completeWithLcel(body);
  }

  /**
   * RunnableParallel + RunnablePassthrough 示例。
   */
  @Post('parallel')
  @HttpCode(HttpStatus.OK)
  completeWithParallel(
    @Body({ schema: chatParallelRequestSchema }) body: ChatParallelRequestBody,
  ): Promise<ChatParallelResponse> {
    return this.chat.completeWithParallel(body);
  }
}
