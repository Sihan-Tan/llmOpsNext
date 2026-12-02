import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { NotFoundException } from '../common/business.exception.js';
import { User } from './user.entity.js';
import type {
  CreateUserBody,
  ListUsersQuery,
  UpdateUserBody,
  UserResponse,
} from './user.schemas.js';

/**
 * 用户领域服务。
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /**
   * 创建用户（创建/更新时间由实体装饰器自动写入）。
   */
  async create(body: CreateUserBody): Promise<UserResponse> {
    try {
      const user = await this.users.save(
        this.users.create({
          ...body,
          email: body.email ?? null,
        }),
      );
      return this.toResponse(user);
    } catch (error) {
      this.rethrowUniqueViolation(error);
    }
  }

  /**
   * 分页列出用户。
   */
  async findAll(
    query: ListUsersQuery,
  ): Promise<{ items: UserResponse[]; total: number }> {
    const { page, pageSize } = query;
    const [rows, total] = await this.users.findAndCount({
      order: { account: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return {
      items: rows.map((row) => this.toResponse(row)),
      total,
    };
  }

  /**
   * 按 uuid 查询用户。
   */
  async findOne(uuid: string): Promise<UserResponse> {
    const user = await this.users.findOneBy({ uuid });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toResponse(user);
  }

  /**
   * 按 uuid 更新用户字段（通过 save 触发 updatedAt 自动刷新）。
   */
  async update(uuid: string, body: UpdateUserBody): Promise<UserResponse> {
    const existing = await this.users.findOneBy({ uuid });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    Object.assign(existing, body);

    try {
      const user = await this.users.save(existing);
      return this.toResponse(user);
    } catch (error) {
      this.rethrowUniqueViolation(error);
    }
  }

  /**
   * 按 uuid 删除用户。
   */
  async remove(uuid: string): Promise<{ uuid: string }> {
    const result = await this.users.delete({ uuid });
    if (!result.affected) {
      throw new NotFoundException('User not found');
    }
    return { uuid };
  }

  /**
   * 实体映射为对外响应。
   */
  private toResponse(user: User): UserResponse {
    return {
      uuid: user.uuid,
      name: user.name,
      gender: user.gender,
      idCard: user.idCard,
      account: user.account,
      nickname: user.nickname,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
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
    throw error;
  }
}
