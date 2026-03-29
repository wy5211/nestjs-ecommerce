import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { ReviewsModule } from './reviews/reviews.module.js';

/**
 * 商品模块
 * 包含商品 CRUD、SKU 管理功能
 * 内嵌 Reviews 子模块
 */
@Module({
  imports: [ReviewsModule],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
