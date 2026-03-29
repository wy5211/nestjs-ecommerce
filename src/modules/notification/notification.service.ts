import { Injectable } from '@nestjs/common';
import { NotificationGateway } from './notification.gateway.js';

/**
 * 通知服务
 * 封装业务通知逻辑，通过 NotificationGateway 向客户端推送实时消息
 */
@Injectable()
export class NotificationService {
  constructor(private readonly gateway: NotificationGateway) {}

  /**
   * 通知管理员有新订单
   * 向管理员房间推送新订单信息
   * @param orderData 订单数据（订单号、金额、用户信息等）
   */
  notifyNewOrder(orderData: {
    orderId: string;
    orderNo: string;
    userId: string;
    userName?: string;
    totalAmount: number;
    createdAt: Date;
  }) {
    this.gateway.sendToRoom('admins', 'new_order', {
      message: '您有新的订单',
      data: orderData,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * 通知用户订单状态变更
   * 向指定用户推送订单状态变更信息
   * @param userId 用户 ID
   * @param statusData 订单状态变更数据
   */
  notifyOrderStatusChange(
    userId: string,
    statusData: {
      orderId: string;
      orderNo: string;
      fromStatus: string;
      toStatus: string;
      remark?: string;
    },
  ) {
    this.gateway.sendToUser(userId, 'order_status_change', {
      message: `您的订单 ${statusData.orderNo} 状态已更新为: ${statusData.toStatus}`,
      data: statusData,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * 推送看板数据更新
   * 向所有连接的客户端广播看板更新
   * @param dashboardData 看板统计数据
   */
  notifyDashboardUpdate(dashboardData: {
    totalOrders?: number;
    totalRevenue?: number;
    todayOrders?: number;
    todayRevenue?: number;
    pendingOrders?: number;
    [key: string]: any;
  }) {
    this.gateway.sendToAll('dashboard_update', {
      message: '看板数据已更新',
      data: dashboardData,
      timestamp: new Date().toISOString(),
    });
  }
}
