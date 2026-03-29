import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import configuration from './configuration';

/**
 * 全局配置模块
 *
 * 使用 @nestjs/config 加载环境变量，通过 isGlobal: true 使配置在整个应用中可用。
 * 配置来源优先级：环境变量 > .env 文件 > configuration.ts 中的默认值
 */
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env'],
      // 在生产环境中可以开启缓存以提高性能
      cache: process.env.NODE_ENV === 'production',
    }),
  ],
})
export class ConfigModule {}
