import { Test } from '@nestjs/testing';
import { LlmService } from './llm.service.js';
import { CHAT_MODEL } from './llm.constants.js';

describe('LlmService', () => {
  /**
   * invoke 应委托给注入的聊天模型。
   */
  it('delegates invoke to the injected chat model', async () => {
    const invoke = vi.fn().mockResolvedValue({ content: 'ok' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        LlmService,
        { provide: CHAT_MODEL, useValue: { invoke } },
      ],
    }).compile();

    const llm = moduleRef.get(LlmService);
    await expect(llm.invoke('hello')).resolves.toEqual({ content: 'ok' });
    expect(invoke).toHaveBeenCalledWith('hello');
    expect(llm.getChatModel()).toEqual({ invoke });
  });
});
