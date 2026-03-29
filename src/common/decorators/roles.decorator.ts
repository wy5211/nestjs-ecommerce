import { SetMetadata } from '@nestjs/common';

/**
 * @Roles() 装饰器的元数据键
 *
 * 用于存储接口允许访问的角色列表。
 */
export const ROLES_KEY = 'roles';

/**
 * @Roles() 装饰器
 *
 * 标记接口允许访问的角色列表。
 * 配合 RolesGuard 使用，守卫会检查当前用户的角色是否在列表中。
 *
 * 支持同时设置多个角色，用户只需拥有其中一个角色即可访问。
 *
 * @param roles - 允许访问的角色名称列表
 *
 * @example
 * // 仅管理员可访问
 * @Roles('ADMIN')
 * @Delete('users/:id')
 * deleteUser() { ... }
 *
 * // 管理员或运营可访问
 * @Roles('ADMIN', 'MANAGER')
 * @Put('products/:id')
 * updateProduct() { ... }
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
