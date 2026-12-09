import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';
import { CHAT_MODEL } from './llm.constants.js';
import { LlmService } from './llm.service.js';

/**
 * 全局 LLM 模块：用 LangChain `ChatOpenAI` 对接 DeepSeek（OpenAI 兼容 API）。
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: CHAT_MODEL,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.getOrThrow<string>('DEEPSEEK_API_KEY');
        const model = config.getOrThrow<string>('DEEPSEEK_MODEL');
        const baseURL =
          config.get<string>('DEEPSEEK_BASE_URL') ??
          'https://api.deepseek.com';
        return new ChatOpenAI({
          model,
          apiKey,
          configuration: { baseURL },
        });
      },
    },
    LlmService,
  ],
  exports: [CHAT_MODEL, LlmService],
})
export class LlmModule {}
