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
 * RunnableParallel 示例请求体（多字段，便于演示 Passthrough 透传）。
 */
export const chatParallelRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  style: z.string().trim().min(1).max(100),
});

export type ChatParallelRequestBody = z.infer<typeof chatParallelRequestSchema>;

/**
 * 聊天响应体。
 */
export const chatResponseSchema = z.object({
  content: z.string(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;

/**
 * Parallel 示例响应：透传 topic/style，并返回并发生成的 joke。
 */
export const chatParallelResponseSchema = z.object({
  topic: z.string(),
  style: z.string(),
  joke: z.string(),
  content: z.string(),
});

export type ChatParallelResponse = z.infer<typeof chatParallelResponseSchema>;
