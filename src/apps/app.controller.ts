/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-03 14:53:59
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-03 15:00:32
 * @Description: file content
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  appUuidSchema,
  createAppSchema,
  listAppsQuerySchema,
  updateAppSchema,
  type AppResponse,
  type CreateAppBody,
  type ListAppsQuery,
  type UpdateAppBody,
} from './app.schemas.js';
import { AppService } from './app.service.js';

/**
 * 应用 HTTP 入口。
 */
@Controller('app')
export class AppController {
  constructor(private readonly app: AppService) {}

  /**
   * 创建应用。
   */
  @Post()
  create(
    @Body({ schema: createAppSchema }) body: CreateAppBody,
  ): Promise<AppResponse> {
    return this.app.create(body);
  }

  /**
   * 应用列表（分页）。
   */
  @Get()
  findAll(
    @Query({ schema: listAppsQuerySchema }) query: ListAppsQuery,
  ): Promise<{ items: AppResponse[]; total: number }> {
    return this.app.findAll(query);
  }

  /**
   * 按 id 查询应用。
   */
  @Get(':id')
  findOne(
    @Param('id', { schema: appUuidSchema }) id: string,
  ): Promise<AppResponse> {
    return this.app.findOne(id);
  }

  /**
   * 按 id 更新应用。
   */
  @Put(':id')
  update(
    @Param('id', { schema: appUuidSchema }) id: string,
    @Body({ schema: updateAppSchema }) body: UpdateAppBody,
  ): Promise<AppResponse> {
    return this.app.update(id, body);
  }

  /**
   * 按 id 删除应用。
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @Param('id', { schema: appUuidSchema }) id: string,
  ): Promise<{ id: string }> {
    return this.app.delete(id);
  }
}
