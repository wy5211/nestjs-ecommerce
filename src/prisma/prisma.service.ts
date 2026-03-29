import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Prisma 数据库服务
 *
 * 封装 PrismaClient，在应用启动时自动连接数据库，在应用关闭时自动断开连接。
 * 作为全局服务提供，可在任何模块中直接注入使用。
 *
 * @example
 * constructor(private readonly prisma: PrismaService) {}
 *
 * async getUsers() {
 *   return this.prisma.user.findMany();
 * }
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      // 开启查询日志（仅开发环境）
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
    });
  }

  /**
   * 应用启动时连接数据库
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('数据库连接成功');

      // 开发环境下打印慢查询日志
      if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
        (this as any).$on('query', (e: any) => {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          if (e.duration > 100) {
            this.logger.warn(
              // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
              `慢查询 (${e.duration}ms): ${e.query}`,
            );
          }
        });
      }
    } catch (error) {
      this.logger.error('数据库连接失败', error);
      throw error;
    }
  }

  /**
   * 应用关闭时断开数据库连接
   */
  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
      this.logger.log('数据库连接已断开');
    } catch (error) {
      this.logger.error('数据库断开连接时出错', error);
    }
  }
}
