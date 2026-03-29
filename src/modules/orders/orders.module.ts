import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';

/**
 * 订单模块
 * 提供订单的创建、查询、状态变更、支付、发货等功能
 * 集成 BullMQ 用于超时自动取消订单的延迟队列处理
 */
@Module({
  imports: [
    // 注册订单超时自动取消的延迟队列
    BullModule.registerQueue({
      name: 'order-timeout',
    }),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
