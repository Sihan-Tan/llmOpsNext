import { ZodError } from 'zod';
import { validateEnv } from './env.schema.js';

describe('validateEnv', () => {
  /**
   * 缺 DEEPSEEK_API_KEY 时启动校验应失败。
   */
  it('rejects missing DEEPSEEK_API_KEY', () => {
    expect(() =>
      validateEnv({
        PORT: '3000',
        NODE_ENV: 'test',
      }),
    ).toThrow(ZodError);
  });

  /**
   * 空字符串 API key 也应失败。
   */
  it('rejects empty DEEPSEEK_API_KEY', () => {
    expect(() =>
      validateEnv({
        DEEPSEEK_API_KEY: '',
        NODE_ENV: 'test',
      }),
    ).toThrow(ZodError);
  });

  /**
   * 空字符串 BASE_URL 经 preprocess 后变为 undefined（可选）。
   */
  it('treats empty DEEPSEEK_BASE_URL as undefined', () => {
    const env = validateEnv({
      DEEPSEEK_API_KEY: 'test-key',
      DEEPSEEK_BASE_URL: '',
      NODE_ENV: 'test',
    });
    expect(env.DEEPSEEK_BASE_URL).toBeUndefined();
  });
});
