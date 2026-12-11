import { Inject, Injectable } from '@nestjs/common';
import type { BaseLanguageModelInput } from '@langchain/core/language_models/base';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { CHAT_MODEL } from './llm.constants.js';

/**
 * LangChain 聊天模型的薄门面：业务侧统一注入此类，而不直接依赖具体 Provider。
 */
@Injectable()
export class LlmService {
  constructor(
    @Inject(CHAT_MODEL) private readonly chatModel: BaseChatModel,
  ) {}

  /**
   * 返回已注册的默认聊天模型（可直接用于 LangGraph / bindTools）。
   */
  getChatModel(): BaseChatModel {
    return this.chatModel;
  }

  /**
   * 一次非流式调用；入参与 LangChain `BaseChatModel.invoke` 一致。
   */
  invoke(input: BaseLanguageModelInput) {
    return this.chatModel.invoke(input);
  }
}
