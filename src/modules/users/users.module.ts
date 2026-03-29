import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

/**
 * 用户模块
 * 提供用户管理功能，包括用户 CRUD、分页查询、软删除等
 * 导出 UsersService 供其他模块（如 AuthModule）使用
 */
@Module({
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
