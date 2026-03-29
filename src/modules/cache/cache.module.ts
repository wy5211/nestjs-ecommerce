import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service.js';

/**
 * 缓存模块
 * 封装 Redis 操作，提供全局缓存服务
 * 使用 @Global() 装饰器标记为全局模块，可在任何模块中直接注入 CacheService
 */
@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
