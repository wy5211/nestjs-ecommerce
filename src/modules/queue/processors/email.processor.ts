import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

/**
 * 邮件队列处理器
 * 使用 @Processor 装饰器注册为 'email' 队列的消费者
 * 继承 WorkerHost 并实现 process 方法处理任务
 */
@Processor('email', {
  // 重试策略：最多 3 次，指数退避
  limiter: {
    max: 10, // 每毫秒最多处理 10 个任务
    duration: 1000,
  },
})
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  /**
   * 处理邮件发送任务
   * @param job 队列任务对象，包含任务数据
   */
  async process(
    job: Job<Record<string, unknown>, void, string>,
  ): Promise<void> {
    this.logger.log(`开始处理邮件任务 [${job.name}]，任务ID: ${job.id}`);

    try {
      switch (job.name) {
        case 'welcome':
          await this.sendWelcomeEmail(job.data);
          break;
        case 'order-confirmation':
          await this.sendOrderConfirmation(job.data);
          break;
        case 'order-shipped':
          await this.sendOrderShipped(job.data);
          break;
        default:
          this.logger.warn(`未知的邮件任务类型: ${job.name}`);
      }

      this.logger.log(`邮件任务 [${job.name}] 处理完成，任务ID: ${job.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`邮件任务 [${job.name}] 处理失败: ${message}`, stack);
      // 抛出异常以触发重试机制
      throw error;
    }
  }

  /**
   * 发送欢迎邮件（模拟）
   * @param data 包含用户信息的任务数据
   */
  private async sendWelcomeEmail(data: { email: string; name: string }) {
    // 模拟邮件发送延迟
    await this.simulateSend();
    this.logger.log(
      `[模拟] 欢迎邮件已发送至: ${data.email}, 用户: ${data.name}`,
    );
  }

  /**
   * 发送订单确认邮件（模拟）
   * @param data 包含订单信息的任务数据
   */
  private async sendOrderConfirmation(data: {
    email: string;
    orderNo: string;
    totalAmount: number;
  }) {
    await this.simulateSend();
    this.logger.log(
      `[模拟] 订单确认邮件已发送至: ${data.email}, 订单号: ${data.orderNo}, 金额: ${data.totalAmount}`,
    );
  }

  /**
   * 发送发货通知邮件（模拟）
   * @param data 包含发货信息的任务数据
   */
  private async sendOrderShipped(data: {
    email: string;
    orderNo: string;
    shippingNo: string;
    shippingCompany: string;
  }) {
    await this.simulateSend();
    this.logger.log(
      `[模拟] 发货通知邮件已发送至: ${data.email}, 订单号: ${data.orderNo}, 物流单号: ${data.shippingNo}`,
    );
  }

  /**
   * 模拟邮件发送延迟（500ms-1.5s）
   */
  private async simulateSend(): Promise<void> {
    const delay = Math.floor(Math.random() * 1000) + 500;
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}
