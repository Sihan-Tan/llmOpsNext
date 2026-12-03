/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-03 14:08:34
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-03 14:43:40
 * @Description: file content
 */
import { z } from 'zod';

/**
 * 创建应用请求体。
 */
export const createAppSchema = z.object({
  name: z.string().trim().min(1).max(50),
  accountId: z.uuidv4(),
  description: z.string().trim().min(1).max(50),
  icon: z.string().trim().max(255),
  config: z.record(z.string(), z.unknown()).optional().nullable(),
});

export type CreateAppBody = z.infer<typeof createAppSchema>;

/**
 * 更新应用请求体
 */
export const updateAppSchema = createAppSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'at least one field is required',
  });

export type UpdateAppBody = z.infer<typeof updateAppSchema>;

/**
 * 路径参数 uuid。
 */
export const appUuidSchema = z.uuidv4();

/**
 * 应用列表分页查询参数。
 */
export const listAppsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
});

export type ListAppsQuery = z.infer<typeof listAppsQuerySchema>;

/**
 * 应用响应体。
 */
export const appResponseSchema = z.object({
  id: z.uuidv4(),
  name: z.string(),
  accountId: z.uuidv4(),
  description: z.string(),
  icon: z.string(),
  config: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type AppResponse = z.infer<typeof appResponseSchema>;
