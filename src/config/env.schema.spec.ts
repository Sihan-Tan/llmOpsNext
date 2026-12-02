import { ZodError } from 'zod';
import { validateEnv } from './env.schema.js';

/**
 * 测试用合法 Postgres 配置片段。
 */
const postgresEnv = {
  POSTGRES_HOST: 'localhost',
  POSTGRES_PORT: '5432',
  POSTGRES_USER: 'postgres',
  POSTGRES_PASSWORD: 'secret',
  POSTGRES_DB: 'llmops',
};

describe('validateEnv', () => {
  /**
   * 缺 DEEPSEEK_API_KEY 时启动校验应失败。
   */
  it('rejects missing DEEPSEEK_API_KEY', () => {
    expect(() =>
      validateEnv({
        PORT: '3000',
        NODE_ENV: 'test',
        ...postgresEnv,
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
        ...postgresEnv,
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
      ...postgresEnv,
    });
    expect(env.DEEPSEEK_BASE_URL).toBeUndefined();
  });

  /**
   * 缺 Postgres 配置时启动校验应失败。
   */
  it('rejects missing POSTGRES_HOST', () => {
    expect(() =>
      validateEnv({
        DEEPSEEK_API_KEY: 'test-key',
        NODE_ENV: 'test',
        POSTGRES_PORT: '5432',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: 'secret',
        POSTGRES_DB: 'llmops',
      }),
    ).toThrow(ZodError);
  });
});
