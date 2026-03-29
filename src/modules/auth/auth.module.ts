import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { UsersModule } from '../users/users.module';

/**
 * 认证模块
 * 提供 JWT 认证、用户注册登录、Token 管理等功能
 * 使用 forwardRef 导入 UsersModule 避免循环依赖
 */
@Module({
  imports: [
    // Passport 模块，注册默认策略
    PassportModule.register({ defaultStrategy: 'jwt' }),
    // JWT 模块，异步注册，从 ConfigService 读取配置
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.accessSecret'),
        signOptions: {
          expiresIn: configService.get<string>('jwt.accessExpiration', '15m') as any,
        },
      }),
    }),
    // 使用 forwardRef 避免循环依赖
    forwardRef(() => UsersModule),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy],
  exports: [AuthService],
})
export class AuthModule {}
