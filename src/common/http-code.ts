/**
 * API 业务状态码（与 HTTP 状态码配合使用，非 Nest @HttpCode）。
 */
export enum ApiCode {
  SUCCESS = 'success',
  FAIL = 'fail',
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  NOT_FOUND = 'not_found',
  VALIDATION_ERROR = 'validation_error',
}