import { Test } from '@nestjs/testing';
import { AiService } from '@nestjs/ai';
import { AppService } from './app.service.js';

describe('AppService', () => {
  it('returns content from AiService.generateText', async () => {
    const generateText = vi.fn().mockResolvedValue({ text: 'hello world' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: AiService, useValue: { generateText } },
      ],
    }).compile();

    const service = moduleRef.get(AppService);
    await expect(service.completion('hello there')).resolves.toEqual({
      content: 'hello world',
    });
    expect(generateText).toHaveBeenCalledWith({
      prompt: 'hello there',
      label: 'app-completion',
    });
  });
});
