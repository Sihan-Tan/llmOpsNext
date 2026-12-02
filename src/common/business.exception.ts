import { HttpStatus } from '@nestjs/common';
import { ApiCode } from './http-code.js';

/**
 * 业务异常基类：携带业务码与对应 HTTP 状态。
 */
export class BusinessException extends Error {
  readonly code: ApiCode;
  readonly httpStatus: number;
  readonly data: unknown;

  constructor(
    message: string,
    code: ApiCode = ApiCode.FAIL,
    httpStatus: number = HttpStatus.INTERNAL_SERVER_ERROR,
    data: unknown = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
    this.data = data;
  }
}

/** 通用失败（HTTP 500）。 */
export class FailException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.FAIL, HttpStatus.INTERNAL_SERVER_ERROR, data);
  }
}

/** 参数校验失败（HTTP 400）。 */
export class ValidationErrorException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, data);
  }
}

/** 未授权（HTTP 401）。 */
export class UnauthorizedException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, data);
  }
}

/** 禁止访问（HTTP 403）。 */
export class ForbiddenException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.FORBIDDEN, HttpStatus.FORBIDDEN, data);
  }
}

/** 资源不存在（HTTP 404）。 */
export class NotFoundException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.NOT_FOUND, HttpStatus.NOT_FOUND, data);
  }
}