import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { errorResponse } from './api-response.js';
import { BusinessException } from './business.exception.js';
import { ApiCode } from './http-code.js';

/**
 * 将业务异常、校验异常、Nest HttpException 与未知错误统一为信封响应。
 */
@Catch()
export class BusinessExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof BusinessException) {
      res
        .status(exception.httpStatus)
        .json(
          errorResponse(exception.code, exception.message, exception.data),
        );
      return;
    }

    if (exception instanceof BadRequestException) {
      const body = exception.getResponse();
      const { message, data } = this.normalizeBadRequest(body);
      res
        .status(HttpStatus.BAD_REQUEST)
        .json(errorResponse(ApiCode.VALIDATION_ERROR, message, data));
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = this.messageFromHttpBody(body, exception.message);
      res
        .status(status)
        .json(errorResponse(this.apiCodeFromHttpStatus(status), message, {}));
      return;
    }

    const detail =
      exception instanceof Error ? exception.message : 'Internal server error';
    const message =
      process.env.NODE_ENV === 'production' ? 'Internal server error' : detail;
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(errorResponse(ApiCode.FAIL, message, {}));
  }

  /**
   * 按 HTTP 状态映射业务码。
   */
  private apiCodeFromHttpStatus(status: number): ApiCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ApiCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ApiCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ApiCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ApiCode.NOT_FOUND;
      default:
        return ApiCode.FAIL;
    }
  }

  /**
   * 从 Nest HttpException 载荷提取可读文案。
   */
  private messageFromHttpBody(
    body: string | object,
    fallback: string,
  ): string {
    if (typeof body === 'string') {
      return body;
    }
    const record = body as { message?: string | string[] };
    if (Array.isArray(record.message)) {
      return record.message[0] ?? fallback;
    }
    if (typeof record.message === 'string') {
      return record.message;
    }
    return fallback;
  }

  /**
   * 从 Nest BadRequestException 载荷中取出首条文案与字段错误。
   */
  private normalizeBadRequest(body: string | object): {
    message: string;
    data: unknown;
  } {
    if (typeof body === 'string') {
      return { message: body, data: {} };
    }
    const record = body as { message?: string | string[] };
    if (Array.isArray(record.message)) {
      return {
        message: record.message[0] ?? 'Validation error',
        data: { errors: record.message },
      };
    }
    if (typeof record.message === 'string') {
      return { message: record.message, data: body };
    }
    return { message: 'Validation error', data: body };
  }
}
