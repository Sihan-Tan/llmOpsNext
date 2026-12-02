import { z } from 'zod';

/**
 * 启动时校验的环境变量 schema。
 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  DEEPSEEK_API_KEY: z.string().min(1),
  DEEPSEEK_MODEL: z.string().min(1).default('deepseek-v4-flash'),
  DEEPSEEK_BASE_URL: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().url().optional(),
  ),
  POSTGRES_HOST: z.string().min(1),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_USER: z.string().min(1),
  POSTGRES_PASSWORD: z.string().min(1),
  POSTGRES_DB: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

/**
 * 供 ConfigModule.forRoot({ validate }) 使用。
 */
export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
