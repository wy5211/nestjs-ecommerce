import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service.js';

/**
 * 订单超时取消处理器
 * 使用 BullMQ 延迟队列实现订单自动取消功能
 * 订单创建后 30 分钟如果仍为 PENDING 状态则自动取消
 */
@Processor('order-cancel')
export class OrderCancelProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderCancelProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /**
   * 处理订单超时取消任务
   * 到期后检查订单状态，如果仍为 PENDING 则自动取消
   * @param job 队列任务对象，data 中包含 orderId
   */
  async process(job: Job<{ orderId: string }, any, string>): Promise<void> {
    const { orderId } = job.data;

    this.logger.log(
      `开始处理订单超时检查，订单ID: ${orderId}，任务ID: ${job.id}`,
    );

    try {
      // 查询订单当前状态
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNo: true,
          status: true,
          userId: true,
        },
      });

      // 订单不存在，忽略
      if (!order) {
        this.logger.warn(`订单不存在: ${orderId}，跳过取消操作`);
        return;
      }

      // 如果订单仍为 PENDING 状态，则自动取消
      if (order.status === 'PENDING') {
        await this.prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            cancelReason: '订单超时未支付，系统自动取消',
          },
        });

        // 记录状态变更日志
        await this.prisma.orderStatusLog.create({
          data: {
            orderId: order.id,
            fromStatus: 'PENDING',
            toStatus: 'CANCELLED',
            remark: '订单超时未支付，系统自动取消',
          },
        });

        this.logger.log(
          `订单已自动取消: ${order.orderNo}（ID: ${orderId}）- 超时未支付`,
        );
      } else {
        this.logger.log(
          `订单状态已变更，跳过取消: ${order.orderNo}（当前状态: ${order.status}）`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`订单超时取消处理失败: ${orderId} - ${message}`, stack);
      throw error;
    }
  }
}
