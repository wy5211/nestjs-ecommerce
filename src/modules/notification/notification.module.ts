import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { NotificationGateway } from './notification.gateway.js';
import { NotificationService } from './notification.service.js';

/**
 * WebSocket 通知模块
 * 提供 WebSocket 实时通信能力
 * 包含通知网关（Gateway）和通知服务（Service）
 */
@Module({
  imports: [
    // 导入 JWT 模块用于 WebSocket 连接认证
    JwtModule.registerAsync({
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>(
          'jwt.accessSecret',
          'default-access-secret-change-me',
        ),
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [NotificationGateway, NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
