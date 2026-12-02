/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-01 16:45:48
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-02 16:28:38
 * @Description: file content
 */
/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-01 16:45:48
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-02 16:27:02
 * @Description: file content
 */
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { FailException } from '../common/business.exception.js';
import { completionBodySchema, type CompletionBody } from './app.schemas.js';
import { AppService } from './app.service.js';

/**
 * 应用 HTTP 入口（对应原 Flask AppHandler）。
 */
@Controller('app')
export class AppController {
  constructor(private readonly appService: AppService) {}

  /**
   * 故意失败，用于验证业务异常信封。
   */
  @Get('ping')
  ping(): never {
    throw new FailException('Ping failed');
  }

  /**
   * DeepSeek 文本补全。
   */
  @Post('completion')
  @HttpCode(HttpStatus.OK)
  completion(
    @Body({ schema: completionBodySchema }) body: CompletionBody,
  ): Promise<{ content: string }> {
    return this.appService.completion(body.query);
  }
}
