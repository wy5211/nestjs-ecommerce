import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';

/**
 * 购物车模块
 * 提供购物车的增删改查、全选/取消全选、清空等功能
 * PrismaService 为全局模块，无需在此导入
 */
@Module({
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}
