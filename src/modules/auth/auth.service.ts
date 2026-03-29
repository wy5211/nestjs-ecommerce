import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import * as bcrypt from 'bcryptjs';

/**
 * 认证服务
 * 处理用户注册、登录、Token 管理、密码修改等认证相关逻辑
 */
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * 用户注册
   * 创建新用户，对密码进行 bcrypt 哈希处理
   * @param dto 注册信息
   * @returns 创建的用户信息（不含密码）和 token 对
   */
  async register(dto: RegisterDto) {
    // 检查邮箱是否已被注册
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('该邮箱已被注册');
    }

    // 如果提供了手机号，检查是否已被使用
    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (existingPhone) {
        throw new ConflictException('该手机号已被使用');
      }
    }

    // 使用 bcrypt 哈希密码，salt rounds 为 10
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // 创建用户
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
        phone: dto.phone,
      },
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

    // 生成 token 对
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return {
      user,
      ...tokens,
    };
  }

  /**
   * 用户登录
   * 验证邮箱和密码，返回 token 对
   * @param dto 登录信息
   * @returns 用户信息和 token 对
   */
  async login(dto: LoginDto) {
    // 根据邮箱查找用户（包含密码字段用于验证）
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // 用户不存在或已被软删除
    if (!user || user.deletedAt) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 账号已被禁用
    if (!user.isActive) {
      throw new UnauthorizedException('账号已被禁用，请联系管理员');
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 生成 token 对
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    // 返回用户信息（不含密码）
    const { password: _, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword,
      ...tokens,
    };
  }

  /**
   * 刷新 Token
   * 验证 refresh token 的有效性，生成新的 token 对
   * @param userId 用户 ID
   * @param refreshToken refresh token 字符串
   * @param tokenId 数据库中的 token 记录 ID
   * @returns 新的 token 对
   */
  async refreshToken(userId: string, refreshToken: string, tokenId: string) {
    // 查找用户
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt || !user.isActive) {
      throw new UnauthorizedException('用户不存在或已被禁用');
    }

    // 吊销旧的 refresh token（一次使用）
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { isRevoked: true },
    });

    // 生成新的 token 对
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return tokens;
  }

  /**
   * 用户登出
   * 吊销指定的 refresh token
   * @param userId 用户 ID
   * @param refreshToken 要吊销的 refresh token
   */
  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      // 吊销指定的 refresh token
      await this.prisma.refreshToken.updateMany({
        where: {
          token: refreshToken,
          userId,
          isRevoked: false,
        },
        data: { isRevoked: true },
      });
    } else {
      // 如果没有提供 token，吊销该用户所有未过期的 refresh token
      await this.prisma.refreshToken.updateMany({
        where: {
          userId,
          isRevoked: false,
        },
        data: { isRevoked: true },
      });
    }

    return { message: '登出成功' };
  }

  /**
   * 获取当前用户信息
   * @param userId 用户 ID
   * @returns 用户信息（不含密码）
   */
  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  /**
   * 修改密码
   * @param userId 用户 ID
   * @param dto 修改密码信息
   */
  async changePassword(userId: string, dto: ChangePasswordDto) {
    // 检查新密码和确认密码是否一致
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('新密码和确认密码不一致');
    }

    // 查找用户
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 验证旧密码
    const isPasswordValid = await bcrypt.compare(
      dto.oldPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('旧密码错误');
    }

    // 哈希新密码
    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    // 更新密码
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // 吊销该用户所有 refresh token，强制重新登录
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        isRevoked: false,
      },
      data: { isRevoked: true },
    });

    return { message: '密码修改成功，请重新登录' };
  }

  /**
   * 生成 Access Token 和 Refresh Token 对
   * @param userId 用户 ID
   * @param email 用户邮箱
   * @param role 用户角色
   * @returns accessToken 和 refreshToken
   */
  private async generateTokens(
    userId: string,
    email: string,
    role: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    // Access Token 负载
    const accessPayload = {
      sub: userId,
      email,
      role,
    };

    // Refresh Token 负载
    const refreshPayload = {
      sub: userId,
    };

    // 从配置中读取过期时间
    const accessExpiration = this.configService.get<string>(
      'jwt.accessExpiration',
      '15m',
    );
    const refreshExpiration = this.configService.get<string>(
      'jwt.refreshExpiration',
      '7d',
    );

    // 签发 Access Token
    const accessToken = this.jwtService.sign(accessPayload, {
      secret: this.configService.get<string>('jwt.accessSecret'),
      expiresIn: accessExpiration as any,
    });

    // 签发 Refresh Token
    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: refreshExpiration as any,
    });

    // 计算过期时间
    const expiresAt = new Date();
    // 解析过期时间字符串（如 '7d' -> 7天）
    const refreshExpMs = this.parseExpiration(refreshExpiration);
    expiresAt.setTime(expiresAt.getTime() + refreshExpMs);

    // 将 Refresh Token 存入数据库
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /**
   * 解析过期时间字符串为毫秒数
   * 支持格式：'15m', '7d', '1h', '30s' 等
   * @param expiration 过期时间字符串
   * @returns 毫秒数
   */
  private parseExpiration(expiration: string): number {
    const match = expiration.match(/^(\d+)([smhd])$/);
    if (!match) {
      // 默认 7 天
      return 7 * 24 * 60 * 60 * 1000;
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      default:
        return 7 * 24 * 60 * 60 * 1000;
    }
  }
}
