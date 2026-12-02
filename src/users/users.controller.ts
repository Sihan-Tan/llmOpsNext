import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userUuidSchema,
  type CreateUserBody,
  type ListUsersQuery,
  type UpdateUserBody,
} from './user.schemas.js';
import { UsersService } from './users.service.js';

/**
 * 用户 HTTP 入口。
 */
@Controller('user')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /**
   * 创建用户。
   */
  @Post('users')
  create(@Body({ schema: createUserSchema }) body: CreateUserBody) {
    return this.users.create(body);
  }

  /**
   * 用户列表（分页）。
   */
  @Get('users')
  findAll(@Query({ schema: listUsersQuerySchema }) query: ListUsersQuery) {
    return this.users.findAll(query);
  }

  /**
   * 按 uuid 查询用户。
   */
  @Get(':uuid')
  findOne(@Param('uuid', { schema: userUuidSchema }) uuid: string) {
    return this.users.findOne(uuid);
  }

  /**
   * 按 uuid 更新用户。
   */
  @Patch(':uuid')
  update(
    @Param('uuid', { schema: userUuidSchema }) uuid: string,
    @Body({ schema: updateUserSchema }) body: UpdateUserBody,
  ) {
    return this.users.update(uuid, body);
  }

  /**
   * 按 uuid 删除用户。
   */
  @Delete(':uuid')
  @HttpCode(HttpStatus.OK)
  remove(@Param('uuid', { schema: userUuidSchema }) uuid: string) {
    return this.users.remove(uuid);
  }
}
