import { z } from 'zod';

/**
 * 聊天请求体。
 */
export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(8000),
});

export type ChatRequestBody = z.infer<typeof chatRequestSchema>;

/**
 * LCEL 链式示例请求体。
 */
export const chatLcelRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
});

export type ChatLcelRequestBody = z.infer<typeof chatLcelRequestSchema>;

/**
 * 聊天响应体。
 */
export const chatResponseSchema = z.object({
  content: z.string(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;
