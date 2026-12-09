import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import {
  chatResponseSchema,
  type ChatRequestBody,
  type ChatResponse,
} from './chat.schemas.js';

/**
 * 将模型返回的 content 规范为纯文本。
 */
function contentToText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') {
          return part;
        }
        if (
          part &&
          typeof part === 'object' &&
          'text' in part &&
          typeof (part as { text: unknown }).text === 'string'
        ) {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('');
  }
  return content == null ? '' : String(content);
}

/**
 * 聊天业务：模型调用走 LangChain 门面。
 */
@Injectable()
export class ChatService {
  constructor(private readonly llm: LlmService) {}

  /**
   * 发起一次对话补全。
   */
  async complete(body: ChatRequestBody): Promise<ChatResponse> {
    const result = await this.llm.invoke([
      {
        role: 'system',
        content:
          'You are a helpful assistant for an LLM Ops platform. Reply concisely.',
      },
      { role: 'user', content: body.message },
    ]);

    return chatResponseSchema.parse({
      content: contentToText(result.content),
    });
  }
}
