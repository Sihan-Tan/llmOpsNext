import { AIMessage } from '@langchain/core/messages';
import { RunnableLambda } from '@langchain/core/runnables';
import { Test } from '@nestjs/testing';
import { LlmService } from '../llm/llm.service.js';
import { ChatService } from './chat.service.js';

describe('ChatService', () => {
  /**
   * complete 应调用 LlmService 并返回 content。
   */
  it('invokes the llm and returns content', async () => {
    const invoke = vi.fn().mockResolvedValue({ content: 'hello back' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: LlmService, useValue: { invoke } },
      ],
    }).compile();

    const chat = moduleRef.get(ChatService);
    await expect(chat.complete({ message: 'hi' })).resolves.toEqual({
      content: 'hello back',
    });

    expect(invoke).toHaveBeenCalledWith([
      {
        role: 'system',
        content:
          'You are a helpful assistant for an LLM Ops platform. Reply concisely.',
      },
      { role: 'user', content: 'hi' },
    ]);
  });

  /**
   * completeWithLcel 应走 Prompt | Model | Parser 链并返回纯文本。
   */
  it('runs an LCEL chain and returns parsed content', async () => {
    const model = RunnableLambda.from(async () => new AIMessage('狗的笑话'));
    const moduleRef = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: LlmService,
          useValue: { getChatModel: () => model },
        },
      ],
    }).compile();

    const chat = moduleRef.get(ChatService);
    await expect(chat.completeWithLcel({ topic: '狗' })).resolves.toEqual({
      content: '狗的笑话',
    });
  });

  /**
   * completeWithParallel 应并行透传 topic/style 并生成 joke。
   */
  it('runs parallel + passthrough and returns merged fields', async () => {
    const model = RunnableLambda.from(async () => new AIMessage('汪汪笑话'));
    const moduleRef = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: LlmService,
          useValue: { getChatModel: () => model },
        },
      ],
    }).compile();

    const chat = moduleRef.get(ChatService);
    await expect(
      chat.completeWithParallel({ topic: '狗', style: '冷幽默' }),
    ).resolves.toEqual({
      topic: '狗',
      style: '冷幽默',
      joke: '汪汪笑话',
      content: '【主题】狗\n【风格】冷幽默\n【笑话】汪汪笑话',
    });
  });
});
