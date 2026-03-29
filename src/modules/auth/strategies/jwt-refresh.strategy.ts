import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy, StrategyOptionsWithRequest } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { Request } from 'express';

/**
 * Refresh Token 的 JWT Payload 接口
 */
export interface RefreshTokenPayload {
  sub: string; // 用户 ID
}

/**
 * Refresh Token 认证策略
 * 从请求体中提取 refreshToken 并验证
 * 验证通过后将用户信息和 token 注入 request.user
 */
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      // 从请求体中提取 refreshToken 字段
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.refreshSecret')!,
      // 将请求对象传入 verify 回调，方便获取 body 中的 refreshToken
      passReqToCallback: true,
    } as StrategyOptionsWithRequest);
  }

  /**
   * 验证 Refresh Token 后的回调
   * 检查 Token 是否在数据库中存在且未被吊销
   * @param req 请求对象
   * @param payload JWT 解码后的负载
   */
  async validate(req: Request, payload: RefreshTokenPayload) {
    const refreshToken = (req.body as Record<string, string> | undefined)
      ?.refreshToken;

    // 在数据库中查找该 refresh token 记录
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken ?? '' },
    });

    // Token 不存在、已吊销或已过期，则拒绝访问
    if (!tokenRecord || tokenRecord.isRevoked) {
      return null;
    }

    if (new Date(tokenRecord.expiresAt) < new Date()) {
      return null;
    }

    // 返回用户信息和 token 记录，注入 request.user
    return {
      userId: payload.sub,
      refreshToken,
      tokenId: tokenRecord.id,
    };
  }
}
