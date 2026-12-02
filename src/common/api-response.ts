import { ApiCode } from './http-code.js';

/**
 * 统一 API 响应信封。
 */
export interface ApiResponse<T = unknown> {
  code: ApiCode;
  message: string;
  data: T;
}

/**
 * 构造成功信封。
 */
export function successResponse<T>(data: T, message = ''): ApiResponse<T> {
  return { code: ApiCode.SUCCESS, message, data };
}

/**
 * 构造失败信封。
 */
export function errorResponse(
  code: ApiCode,
  message: string,
  data: unknown = {},
): ApiResponse {
  return { code, message, data };
}