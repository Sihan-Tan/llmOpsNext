import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

/**
 * 聊天功能模块（依赖全局 LlmModule）。
 */
@Module({
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
