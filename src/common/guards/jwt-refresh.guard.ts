import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JWT Refresh Token 守卫
 *
 * 专门用于 Refresh Token 刷新接口的认证守卫。
 * 使用名为 'jwt-refresh' 的 Passport 策略验证 Refresh Token。
 *
 * 与 JwtAuthGuard 的区别：
 * - JwtAuthGuard 验证 Access Token（strategy: 'jwt'）
 * - JwtRefreshGuard 验证 Refresh Token（strategy: 'jwt-refresh'）
 *
 * @example
 * @UseGuards(JwtRefreshGuard)
 * @Post('refresh')
 * refreshToken(@CurrentUser() user) { ... }
 */
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
