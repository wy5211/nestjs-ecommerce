import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * 缓存服务
 * 封装 Redis 操作，提供缓存读写、删除、模式匹配删除、自增自减等功能
 * 使用 ioredis 库连接 Redis
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(private readonly configService: ConfigService) {
    // 创建 Redis 客户端实例
    this.client = new Redis({
      host: this.configService.get<string>('redis.host', 'localhost'),
      port: this.configService.get<number>('redis.port', 6379),
      password: this.configService.get<string>('redis.password'),
      db: this.configService.get<number>('redis.db', 0),
    });

    // 监听连接事件
    this.client.on('connect', () => {
      console.log('[CacheService] Redis 连接成功');
    });

    this.client.on('error', (err) => {
      console.error('[CacheService] Redis 连接错误:', err.message);
    });
  }

  /**
   * 模块销毁时关闭 Redis 连接
   */
  async onModuleDestroy() {
    await this.client.quit();
  }

  /**
   * 获取缓存
   * @param key 缓存键
   * @returns 缓存值（字符串），不存在则返回 null
   */
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  /**
   * 设置缓存
   * @param key 缓存键
   * @param value 缓存值
   * @param ttlSeconds 过期时间（秒），不传则永不过期
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds && ttlSeconds > 0) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  /**
   * 删除缓存
   * @param key 缓存键
   * @returns 被删除的键数量
   */
  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  /**
   * 按模式删除缓存
   * 用于清除相关的一组缓存（如清除某商品相关的所有缓存）
   * @param pattern 键匹配模式，如 'product:*' 或 'category:*'
   * @returns 被删除的键数量
   */
  async delPattern(pattern: string): Promise<number> {
    // 使用 SCAN 命令查找匹配的键（避免使用 KEYS 阻塞 Redis）
    const keys: string[] = [];
    let cursor = '0';

    do {
      const result = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = result[0];
      keys.push(...result[1]);
    } while (cursor !== '0');

    // 如果没有匹配的键，直接返回
    if (keys.length === 0) {
      return 0;
    }

    // 批量删除匹配的键
    return this.client.del(...keys);
  }

  /**
   * 检查缓存是否存在
   * @param key 缓存键
   * @returns 是否存在
   */
  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  /**
   * 自增操作
   * 常用于库存预扣减、计数器等场景
   * @param key 缓存键
   * @returns 自增后的值
   */
  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  /**
   * 自减操作
   * @param key 缓存键
   * @returns 自减后的值
   */
  async decr(key: string): Promise<number> {
    return this.client.decr(key);
  }
}
