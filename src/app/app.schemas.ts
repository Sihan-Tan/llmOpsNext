import { z } from 'zod';

/**
 * POST /app/completion 请求体。
 */
export const completionBodySchema = z.object({
  query: z
    .string()
    .trim()
    .min(5, 'query must be between 5 and 100 characters')
    .max(100, 'query must be between 5 and 100 characters'),
});

export type CompletionBody = z.infer<typeof completionBodySchema>;
