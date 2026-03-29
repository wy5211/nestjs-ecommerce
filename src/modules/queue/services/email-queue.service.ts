import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

/**
 * 邮件队列服务
 * 作为生产者向 'email' 队列添加邮件发送任务
 */
@Injectable()
export class EmailQueueService {
  constructor(
    @InjectQueue('email') private readonly emailQueue: Queue,
  ) {}

  /**
   * 添加欢迎邮件任务
   * 用户注册成功后调用
   * @param data 邮件数据
   * @param data.email 收件人邮箱
   * @param data.name 用户名
   */
  async sendWelcomeEmail(data: { email: string; name: string }) {
    return this.emailQueue.add('welcome', data, {
      // 重试策略：最多 3 次，指数退避
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000, // 初始延迟 2 秒，后续指数增长
      },
      // 移除配置：成功后移除
      removeOnComplete: true,
      removeOnFail: false,
    });
  }

  /**
   * 添加订单确认邮件任务
   * 用户下单成功后调用
   * @param data 邮件数据
   * @param data.email 收件人邮箱
   * @param data.orderNo 订单编号
   * @param data.totalAmount 订单总金额
   */
  async sendOrderConfirmation(data: {
    email: string;
    orderNo: string;
    totalAmount: number;
  }) {
    return this.emailQueue.add('order-confirmation', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }

  /**
   * 添加发货通知邮件任务
   * 管理员发货后调用
   * @param data 邮件数据
   * @param data.email 收件人邮箱
   * @param data.orderNo 订单编号
   * @param data.shippingNo 物流单号
   * @param data.shippingCompany 物流公司
   */
  async sendOrderShipped(data: {
    email: string;
    orderNo: string;
    shippingNo: string;
    shippingCompany: string;
  }) {
    return this.emailQueue.add('order-shipped', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }
}
