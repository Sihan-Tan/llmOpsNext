import { Injectable } from '@nestjs/common';
import { AiService } from '@nestjs/ai';

/**
 * 应用域业务：补全等。
 */
@Injectable()
export class AppService {
  constructor(private readonly ai: AiService) {}

  /**
   * 调用默认模型完成文本补全。
   */
  async completion(query: string): Promise<{ content: string }> {
    const { text } = await this.ai.generateText({
      prompt: query,
      label: 'app-completion',
    });
    return { content: text };
  }
}
