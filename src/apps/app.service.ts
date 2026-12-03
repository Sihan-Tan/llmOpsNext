/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-03 14:38:35
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-03 14:53:30
 * @Description: file content
 */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { App } from './app.entity.js';
import {
  type AppResponse,
  appResponseSchema,
  type CreateAppBody,
  type ListAppsQuery,
  type UpdateAppBody,
} from './app.schemas.js';

/**
 * 应用领域服务。
 */
@Injectable()
export class AppService {
  constructor(@InjectRepository(App) private readonly apps: Repository<App>) {}

  /**
   * 创建应用。
   */
  async create(body: CreateAppBody): Promise<AppResponse> {
    try {
      const app = await this.apps.save(
        this.apps.create({
          ...body,
        }),
      );
      return appResponseSchema.parse(app);
    } catch (error) {
      throw new BadRequestException('Failed to create app', { cause: error });
    }
  }

  /**
   * 分页列出应用。
   */
  async findAll(
    query: ListAppsQuery,
  ): Promise<{ items: AppResponse[]; total: number }> {
    const { page, pageSize } = query;
    const [rows, total] = await this.apps.findAndCount({
      order: { name: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return {
      items: rows.map((row) => appResponseSchema.parse(row)),
      total,
    };
  }

  /**
   * 按 id 查询应用。
   */
  async findOne(id: string): Promise<AppResponse> {
    const app = await this.apps.findOneBy({ id });
    if (!app) {
      throw new NotFoundException('App not found');
    }
    return appResponseSchema.parse(app);
  }

  /**
   * 按 id 更新应用。
   */
  async update(id: string, body: UpdateAppBody): Promise<AppResponse> {
    const existing = await this.apps.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException('App not found');
    }
    Object.assign(existing, body);
    try {
      const updated = await this.apps.save(existing);
      return appResponseSchema.parse(updated);
    } catch (error) {
      throw new BadRequestException('Failed to update app', { cause: error });
      this.rethrowUniqueViolation(error);
    }
  }

  /**
   * 按 id 删除应用。
   */
  async delete(id: string): Promise<{ id: string }> {
    const result = await this.apps.delete({ id });
    if (!result.affected) {
      throw new NotFoundException('App not found');
    }
    return { id };
  }

  /**
   * 将 Postgres 唯一约束冲突转为 409。
   */
  private rethrowUniqueViolation(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error as QueryFailedError & { driverError?: { code?: string } })
        .driverError?.code === '23505'
    ) {
      throw new ConflictException('account、idCard 或 email 已存在');
    }
    throw new BadRequestException('Failed to update app', { cause: error });
  }
}
