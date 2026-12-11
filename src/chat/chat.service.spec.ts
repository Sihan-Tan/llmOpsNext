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
});
