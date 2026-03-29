import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../interfaces/jwt-payload.interface.js';

/**
 * @CurrentUser() 参数装饰器
 *
 * 从请求对象中提取当前已认证的用户信息。
 * 支持传入属性名来获取用户的特定字段。
 *
 * 必须在 JwtAuthGuard 使用后才能正确获取用户信息，
 * 因为 JWT 守卫会将解析后的用户对象挂载到 request.user 上。
 *
 * @param data - 可选的用户属性名，如 'id'、'email'、'role'
 *
 * @example
 * // 获取完整的用户对象
 * @Get('profile')
 * getProfile(@CurrentUser() user: JwtPayload) {
 *   return user;
 * }
 *
 * // 获取用户的特定字段
 * @Get('my-orders')
 * getMyOrders(@CurrentUser('id') userId: string) {
 *   return this.orderService.findByUserId(userId);
 * }
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext): JwtPayload | undefined => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
    const user: JwtPayload | undefined = ctx.switchToHttp().getRequest().user;

    // 如果传入了属性名，返回用户对象的特定字段
    if (data) {
      return user?.[data as keyof JwtPayload];
    }

    // 否则返回完整的用户对象
    return user;
  },
);
