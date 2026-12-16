/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-11 09:44:39
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-12 14:25:20
 * @Description: file content
 */
import { StringOutputParser } from '@langchain/core/output_parsers';
import {
  RunnableLambda,
  RunnableParallel,
  RunnablePassthrough,
} from '@langchain/core/runnables';
import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import {
  chatParallelResponseSchema,
  chatResponseSchema,
  type ChatLcelRequestBody,
  type ChatParallelRequestBody,
  type ChatParallelResponse,
  type ChatRequestBody,
  type ChatResponse,
} from './chat.schemas.js';
import { lcelDemoPrompt } from './prompts/lcel-demo.prompt.js';
import { parallelDemoPrompt } from './prompts/parallel-demo.prompt.js';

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

  /**
   * LCEL 链式示例：Prompt | Model | StringOutputParser。
   */
  async completeWithLcel(body: ChatLcelRequestBody): Promise<ChatResponse> {
    const chain = lcelDemoPrompt
      .pipe(this.llm.getChatModel())
      .pipe(new StringOutputParser());

    const content = await chain.invoke({ topic: body.topic });
    return chatResponseSchema.parse({ content });
  }

  /**
   * RunnableParallel + RunnablePassthrough 示例：
   * - Passthrough：原样保留上游多字段输入（topic + style）
   * - Parallel：并行跑「透传」与「生成笑话」两支，再合并结果
   */
  async completeWithParallel(
    body: ChatParallelRequestBody,
  ): Promise<ChatParallelResponse> {
    type ParallelInput = { topic: string; style: string };

    const jokeBranch = parallelDemoPrompt
      .pipe(this.llm.getChatModel())
      .pipe(new StringOutputParser());

    const chain = RunnableParallel.from({
      original: new RunnablePassthrough<ParallelInput>(),
      joke: jokeBranch,
    }).pipe(
      RunnableLambda.from(
        (value: { original: ParallelInput; joke: string }) => ({
          topic: value.original.topic,
          style: value.original.style,
          joke: value.joke,
          content: `【主题】${value.original.topic}\n【风格】${value.original.style}\n【笑话】${value.joke}`,
        }),
      ),
    );

    const result = await chain.invoke({
      topic: body.topic,
      style: body.style,
    });
    return chatParallelResponseSchema.parse(result);
  }
}
