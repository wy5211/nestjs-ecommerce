import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface AuthenticatedSocket extends Socket {
  userId: string;
}

/**
 * WebSocket 通知网关
 * 使用 Socket.IO 实现实时通信
 * 支持：JWT 认证连接、加入/离开房间、定向推送、房间广播、全局广播
 */
@WebSocketGateway({
  cors: {
    origin: '*', // 开发环境允许所有来源，生产环境应限制
    credentials: true,
  },
  namespace: '/notification',
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationGateway.name);

  // 用户ID与Socket ID的映射（一个用户可能有多个连接）
  private readonly userSockets: Map<string, Set<string>> = new Map();

  constructor(private readonly jwtService: JwtService) {}

  /**
   * 处理 WebSocket 连接
   * 从 handshake 的 auth.token 或 query.token 中提取 JWT 并验证
   * @param client Socket.IO 客户端连接
   */
  async handleConnection(client: AuthenticatedSocket) {
    try {
      // 尝试从 handshake.auth.token 或 handshake.query.token 获取 JWT
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.query?.token as string);

      if (!token) {
        this.logger.warn(`客户端连接缺少 Token，断开连接: ${client.id}`);
        client.disconnect(true);
        return;
      }

      // 验证 JWT Token
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        token,
        {
          secret:
            process.env.JWT_ACCESS_SECRET || 'default-access-secret-change-me',
        },
      );

      // 将用户信息附加到 Socket 对象上
      const userId = payload.sub;
      client.userId = userId;

      // 将 Socket 加入用户专属房间
      void client.join(`user:${userId}`);

      // 维护用户连接映射
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(client.id);

      this.logger.log(`用户 ${userId} 已连接，SocketID: ${client.id}`);
    } catch (error) {
      this.logger.warn(
        `JWT 验证失败，断开连接: ${client.id} - ${error instanceof Error ? error.message : String(error)}`,
      );
      client.disconnect(true);
    }
  }

  /**
   * 处理 WebSocket 断开连接
   * 清理用户连接映射
   * @param client Socket.IO 客户端连接
   */
  handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.userId;

    if (userId) {
      // 从映射中移除该 Socket
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        sockets.delete(client.id);
        // 如果用户没有其他连接了，删除映射条目
        if (sockets.size === 0) {
          this.userSockets.delete(userId);
        }
      }
      this.logger.log(`用户 ${userId} 已断开连接，SocketID: ${client.id}`);
    }
  }

  /**
   * 处理加入房间消息
   * @param data 包含 room 字段的消息体
   * @param client Socket 客户端
   */
  @SubscribeMessage('join_room')
  handleJoinRoom(
    @MessageBody() data: { room: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    void client.join(data.room);
    this.logger.log(`用户 ${client.userId} 加入房间: ${data.room}`);
    return { event: 'join_room', status: 'ok', room: data.room };
  }

  /**
   * 处理离开房间消息
   * @param data 包含 room 字段的消息体
   * @param client Socket 客户端
   */
  @SubscribeMessage('leave_room')
  handleLeaveRoom(
    @MessageBody() data: { room: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    void client.leave(data.room);
    this.logger.log(`用户 ${client.userId} 离开房间: ${data.room}`);
    return { event: 'leave_room', status: 'ok', room: data.room };
  }

  /**
   * 向指定用户推送消息
   * @param userId 目标用户 ID
   * @param event 事件名称
   * @param data 推送数据
   */
  sendToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
    this.logger.log(`向用户 ${userId} 推送事件: ${event}`);
  }

  /**
   * 向指定房间推送消息
   * @param room 房间名称
   * @param event 事件名称
   * @param data 推送数据
   */
  sendToRoom(room: string, event: string, data: unknown) {
    this.server.to(room).emit(event, data);
    this.logger.log(`向房间 ${room} 推送事件: ${event}`);
  }

  /**
   * 全局广播消息
   * @param event 事件名称
   * @param data 推送数据
   */
  sendToAll(event: string, data: unknown) {
    this.server.emit(event, data);
    this.logger.log(`全局广播事件: ${event}`);
  }
}
