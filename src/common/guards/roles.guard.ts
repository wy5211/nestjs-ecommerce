import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { JwtPayload } from '../interfaces/jwt-payload.interface.js';

/**
 * 角色守卫
 *
 * 基于 Reflector 读取 @Roles() 装饰器设置的元数据，
 * 判断当前用户是否拥有所需的角色权限。
 *
 * 使用流程：
 * 1. 使用 @Roles('ADMIN', 'MANAGER') 标记接口所需角色
 * 2. RolesGuard 从 request.user 中获取用户角色
 * 3. 如果用户角色不在允许的角色列表中，抛出 403 Forbidden
 *
 * 注意：必须在 JwtAuthGuard 之后使用，确保 request.user 已被设置。
 *
 * @example
 * @UseGuards(JwtAuthGuard, RolesGuard)
 * @Roles('ADMIN')
 * @Delete('users/:id')
 * deleteUser() { ... }
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 获取接口要求的角色列表
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 如果没有设置 @Roles() 装饰器，则允许所有已认证用户访问
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // 从 request.user 中获取用户信息
    /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
    const user: JwtPayload | undefined = context
      .switchToHttp()
      .getRequest().user;
    /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

    if (!user) {
      throw new ForbiddenException('用户未认证');
    }

    // 检查用户角色是否在允许的角色列表中
    const hasRole = requiredRoles.some((role) => user.role === role);

    if (!hasRole) {
      throw new ForbiddenException(
        `权限不足，需要以下角色之一: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
