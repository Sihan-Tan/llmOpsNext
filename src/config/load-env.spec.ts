import { loadEnv } from './load-env.js';

describe('loadEnv', () => {
  /**
   * 应能从项目根 `.env` 加载且不抛错（缺文件时 dotenv 也只是无操作）。
   */
  it('loads the project .env without throwing', () => {
    expect(() => loadEnv()).not.toThrow();
  });
});
