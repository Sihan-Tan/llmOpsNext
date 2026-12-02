import { z } from 'zod';
import { UserGender } from './user.entity.js';

/**
 * 创建用户请求体。
 */
export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(50),
  gender: z.enum(UserGender),
  idCard: z
    .string()
    .trim()
    .min(15, 'idCard must be between 15 and 18 characters')
    .max(18, 'idCard must be between 15 and 18 characters'),
  account: z.string().trim().min(3).max(50),
  nickname: z.string().trim().min(1).max(50),
  email: z.email().optional().nullable(),
});

export type CreateUserBody = z.infer<typeof createUserSchema>;

/**
 * 更新用户请求体（至少提供一个字段）。
 */
export const updateUserSchema = createUserSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'at least one field is required',
  });

export type UpdateUserBody = z.infer<typeof updateUserSchema>;

/**
 * 路径参数 uuid。
 */
export const userUuidSchema = z.string().uuid();

/**
 * 用户列表分页查询参数。
 */
export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

/**
 * 对外返回的用户结构。
 */
export const userResponseSchema = z.object({
  uuid: z.string().uuid(),
  name: z.string(),
  gender: z.enum(UserGender),
  idCard: z.string(),
  account: z.string(),
  nickname: z.string(),
  email: z.email().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type UserResponse = z.infer<typeof userResponseSchema>;
