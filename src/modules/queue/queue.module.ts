import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { EmailProcessor } from './processors/email.processor.js';
import { ImageProcessor } from './processors/image.processor.js';
import { EmailQueueService } from './services/email-queue.service.js';
import { ImageQueueService } from './services/image-queue.service.js';
import { OrderCancelProcessor } from './order-cancel.processor.js';

/**
 * 异步队列模块
 * 使用 BullMQ 基于 Redis 实现消息队列
 * 包含邮件发送、图片处理、订单超时取消等队列
 */
@Module({
  imports: [
    // BullMQ 根模块，使用 ConfigService 获取 Redis 连接配置
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('redis.host', 'localhost'),
          port: configService.get<number>('redis.port', 6379),
          password: configService.get<string>('redis.password'),
          db: configService.get<number>('redis.db', 0),
        },
      }),
      inject: [ConfigService],
    }),
    // 注册各业务队列
    BullModule.registerQueue(
      { name: 'email' },
      { name: 'image' },
      { name: 'order-cancel' },
    ),
  ],
  providers: [
    // 队列处理器（消费者）
    EmailProcessor,
    ImageProcessor,
    OrderCancelProcessor,
    // 队列服务（生产者）
    EmailQueueService,
    ImageQueueService,
  ],
  exports: [EmailQueueService, ImageQueueService],
})
export class QueueModule {}
