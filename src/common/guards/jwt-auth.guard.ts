import { Injectable, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * JWT 认证守卫
 *
 * 基于 Passport JWT 策略的认证守卫。
 * 从请求的 Authorization Header 中提取 Bearer Token 并验证其有效性。
 *
 * 配合 @Public() 装饰器使用：
 * - 默认所有接口都需要认证
 * - 使用 @Public() 标记的接口跳过认证
 *
 * @example
 * // 在控制器方法上使用（默认需要认证，无需显式添加）
 * @UseGuards(JwtAuthGuard)
 * @Get('profile')
 * getProfile() { ... }
 *
 * // 标记为公开接口
 * @Public()
 * @Get('products')
 * getProducts() { ... }
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * 判断当前请求是否需要认证
   * 如果控制器或方法上标记了 @Public()，则跳过认证
   */
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }
}
