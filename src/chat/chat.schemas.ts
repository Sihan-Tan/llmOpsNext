import { z } from 'zod';

/**
 * 聊天请求体。
 */
export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(8000),
});

export type ChatRequestBody = z.infer<typeof chatRequestSchema>;

/**
 * 聊天响应体。
 */
export const chatResponseSchema = z.object({
  content: z.string(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;
