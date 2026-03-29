import { SetMetadata } from '@nestjs/common';

/**
 * @Public() 装饰器的元数据键
 *
 * 用于标记接口是否为公开接口（不需要认证）。
 */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * @Public() 装饰器
 *
 * 将控制器方法或整个控制器标记为公开接口。
 * 配合 JwtAuthGuard 使用，被标记的接口将跳过 JWT 认证。
 *
 * 可用于方法级别或控制器级别：
 * - 方法级别：仅标记单个接口为公开
 * - 控制器级别：标记控制器下所有接口为公开
 *
 * @example
 * // 方法级别 - 单个接口公开
 * @Public()
 * @Get('products')
 * getProducts() { ... }
 *
 * // 控制器级别 - 整个控制器公开
 * @Public()
 * @Controller('auth')
 * export class AuthController { ... }
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
