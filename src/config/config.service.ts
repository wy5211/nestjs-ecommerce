import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

/**
 * 应用配置服务
 *
 * 封装 NestJS ConfigService，提供类型安全的配置读取方法。
 * 每个方法对应一类配置，避免在业务代码中直接使用字符串键名。
 */
@Injectable()
export class ConfigService {
  constructor(private readonly configService: NestConfigService) {}

  /**
   * 获取应用端口号
   */
  get port(): number {
    return this.configService.get<number>('port', 3000);
  }

  /**
   * 获取当前运行环境
   */
  get nodeEnv(): string {
    return this.configService.get<string>('nodeEnv', 'development');
  }

  /**
   * 是否为生产环境
   */
  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  /**
   * 是否为开发环境
   */
  get isDevelopment(): boolean {
    return this.nodeEnv === 'development';
  }

  // ==================== 数据库配置 ====================

  /**
   * 获取数据库连接 URL
   */
  get databaseUrl(): string {
    return this.configService.get<string>('database.url', '');
  }

  // ==================== JWT 配置 ====================

  /**
   * 获取 JWT Access Token 密钥
   */
  get jwtAccessSecret(): string {
    return this.configService.get<string>('jwt.accessSecret', '');
  }

  /**
   * 获取 JWT Refresh Token 密钥
   */
  get jwtRefreshSecret(): string {
    return this.configService.get<string>('jwt.refreshSecret', '');
  }

  /**
   * 获取 JWT Access Token 过期时间
   */
  get jwtAccessExpiration(): string {
    return this.configService.get<string>('jwt.accessExpiration', '15m');
  }

  /**
   * 获取 JWT Refresh Token 过期时间
   */
  get jwtRefreshExpiration(): string {
    return this.configService.get<string>('jwt.refreshExpiration', '7d');
  }

  // ==================== Redis 配置 ====================

  /**
   * 获取 Redis 主机地址
   */
  get redisHost(): string {
    return this.configService.get<string>('redis.host', 'localhost');
  }

  /**
   * 获取 Redis 端口号
   */
  get redisPort(): number {
    return this.configService.get<number>('redis.port', 6379);
  }

  /**
   * 获取 Redis 密码
   */
  get redisPassword(): string | undefined {
    return this.configService.get<string | undefined>(
      'redis.password',
      undefined,
    );
  }

  /**
   * 获取 Redis 数据库编号
   */
  get redisDb(): number {
    return this.configService.get<number>('redis.db', 0);
  }

  // ==================== 文件上传配置 ====================

  /**
   * 获取文件上传最大字节数
   */
  get uploadMaxSize(): number {
    return this.configService.get<number>('upload.maxSize', 5242880);
  }

  /**
   * 获取允许上传的 MIME 类型列表
   */
  get uploadAllowedMimeTypes(): string[] {
    return this.configService.get<string[]>('upload.allowedMimeTypes', [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ]);
  }

  // ==================== 分页配置 ====================

  /**
   * 获取分页默认页码
   */
  get paginationDefaultPage(): number {
    return this.configService.get<number>('pagination.defaultPage', 1);
  }

  /**
   * 获取分页默认每页条数
   */
  get paginationDefaultLimit(): number {
    return this.configService.get<number>('pagination.defaultLimit', 10);
  }

  /**
   * 获取分页最大每页条数
   */
  get paginationMaxLimit(): number {
    return this.configService.get<number>('pagination.maxLimit', 100);
  }
}
