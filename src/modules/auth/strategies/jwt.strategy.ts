import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';

/**
 * JWT Payload 接口
 * 定义 Access Token 中携带的数据结构
 */
export interface JwtPayload {
  sub: string; // 用户 ID
  email: string;
  role: string;
}

/**
 * JWT 认证策略
 * 从请求头中提取 Bearer Token 并验证
 * 验证通过后将用户信息注入 request.user
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      // 从 Authorization: Bearer <token> 中提取 Token
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // 不忽略过期时间，过期的 Token 将被拒绝
      ignoreExpiration: false,
      // 从配置中读取 JWT Secret
      secretOrKey: configService.get<string>('jwt.accessSecret')!,
    });
  }

  /**
   * 验证 Token 后的回调
   * 根据 Token 中的用户 ID 查询数据库获取完整用户信息
   * 返回值会被注入到 request.user 中
   * @param payload JWT 解码后的负载
   */
  async validate(payload: JwtPayload) {
    // 查询用户，排除已删除的用户
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }
}
