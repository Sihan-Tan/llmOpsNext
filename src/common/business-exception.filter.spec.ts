import {
  BadRequestException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { BusinessExceptionFilter } from './business-exception.filter.js';
import { FailException } from './business.exception.js';
import { ApiCode } from './http-code.js';

function mockHost(status = vi.fn(), json = vi.fn()) {
  const response = { status: status.mockReturnThis(), json };
  return {
    host: {
      switchToHttp: () => ({ getResponse: () => response }),
    } as never,
    status,
    json,
  };
}

describe('BusinessExceptionFilter', () => {
  const filter = new BusinessExceptionFilter();

  it('maps FailException to HTTP 500 and fail code', () => {
    const { host, status, json } = mockHost();
    filter.catch(new FailException('Ping failed'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      code: ApiCode.FAIL,
      message: 'Ping failed',
      data: {},
    });
  });

  it('maps BadRequestException to validation_error and HTTP 400', () => {
    const { host, status, json } = mockHost();
    filter.catch(
      new BadRequestException({
        message: ['query must be between 5 and 100 characters'],
        error: 'Bad Request',
        statusCode: 400,
      }),
      host,
    );
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ApiCode.VALIDATION_ERROR,
        message: 'query must be between 5 and 100 characters',
      }),
    );
  });

  it('maps Nest NotFoundException to not_found and HTTP 404', () => {
    const { host, status, json } = mockHost();
    filter.catch(new NotFoundException('Missing'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ApiCode.NOT_FOUND,
        message: 'Missing',
      }),
    );
  });

  it('maps unknown errors to fail and HTTP 500 with detail outside production', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    try {
      const { host, status, json } = mockHost();
      filter.catch(new Error('boom'), host);
      expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: ApiCode.FAIL,
          message: 'boom',
        }),
      );
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  it('hides unknown error detail in production', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const { host, status, json } = mockHost();
      filter.catch(new Error('secret stack'), host);
      expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: ApiCode.FAIL,
          message: 'Internal server error',
        }),
      );
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
