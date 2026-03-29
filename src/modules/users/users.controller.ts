import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

/**
 * 用户控制器
 * 处理用户管理相关请求，包括用户列表、详情、更新、删除等
 */
@ApiTags('用户管理')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  /**
   * 获取用户列表（分页）
   * GET /users?page=1&limit=10&keyword=xxx
   * 仅 ADMIN 角色可访问
   */
  @Get()
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取用户列表' })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  @ApiQuery({ name: 'keyword', required: false, description: '搜索关键词' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('keyword') keyword?: string,
  ) {
    return this.usersService.findAll(
      parseInt(page ?? '1', 10) || 1,
      parseInt(limit ?? '10', 10) || 10,
      keyword,
    );
  }

  /**
   * 获取用户详情
   * GET /users/:id
   * 仅 ADMIN 角色可访问
   */
  @Get(':id')
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取用户详情' })
  @ApiParam({ name: 'id', description: '用户 ID' })
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  /**
   * 更新用户信息
   * PATCH /users/:id
   * 本人可以更新自己的信息，ADMIN 可以更新任何用户的信息
   */
  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新用户信息' })
  @ApiParam({ name: 'id', description: '用户 ID' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser: { id: string; role: Role },
  ) {
    // 权限检查：只有本人或 ADMIN 可以更新
    if (currentUser.id !== id && currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('没有权限修改该用户信息');
    }

    // 非 ADMIN 用户不能修改角色字段
    if (currentUser.role !== Role.ADMIN && dto.role !== undefined) {
      throw new ForbiddenException('没有权限修改用户角色');
    }

    return this.usersService.update(id, dto);
  }

  /**
   * 软删除用户
   * DELETE /users/:id
   * 仅 ADMIN 角色可访问
   */
  @Delete(':id')
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除用户（软删除）' })
  @ApiParam({ name: 'id', description: '用户 ID' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
