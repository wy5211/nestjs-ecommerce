import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * 全局 Prisma 模块
 *
 * 使用 @Global() 装饰器使 PrismaService 在整个应用中可用，
 * 无需在每个模块中重复导入。导出 PrismaService 以供其他模块注入使用。
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
