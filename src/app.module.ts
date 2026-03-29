import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from './config/config.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { TagsModule } from './modules/tags/tags.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { UploadModule } from './modules/upload/upload.module.js';
import { QueueModule } from './modules/queue/queue.module.js';
import { CacheModule } from './modules/cache/cache.module.js';
import { NotificationModule } from './modules/notification/notification.module.js';

@Module({
  imports: [
    // 全局配置模块
    ConfigModule,
    // 全局 Prisma 模块
    PrismaModule,
    // 认证模块
    AuthModule,
    // 用户管理模块
    UsersModule,
    // 商品管理模块
    ProductsModule,
    // 分类管理模块
    CategoriesModule,
    // 标签管理模块
    TagsModule,
    // 订单管理模块
    OrdersModule,
    // 购物车模块
    CartModule,
    // 文件上传模块
    UploadModule,
    // 队列模块
    QueueModule,
    // 缓存模块
    CacheModule,
    // 通知模块
    NotificationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
