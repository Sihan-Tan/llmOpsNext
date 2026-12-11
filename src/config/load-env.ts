import path from 'node:path';
import { config as loadDotenv } from 'dotenv';

/**
 * 从项目根目录的 `.env` 加载环境变量（不覆盖进程中已有的值）。
 *
 * 供 Nest 启动与 TypeORM CLI（data-source）共用，避免依赖 `node --env-file`。
 */
export function loadEnv(): void {
  loadDotenv({
    path: path.resolve(import.meta.dirname, '../../.env'),
  });
}
