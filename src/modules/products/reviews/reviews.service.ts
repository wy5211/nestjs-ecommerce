import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';

/**
 * 评价服务
 * 处理商品评价的创建和查询
 */
@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 创建评价
   * 需验证用户是否购买了该商品（通过订单项关联 SKU 再关联商品）
   * @param productId 商品 ID
   * @param dto 评价数据
   * @param userId 用户 ID
   * @returns 创建的评价
   */
  async create(productId: string, dto: CreateReviewDto, userId: string) {
    // 验证商品是否存在
    const product = await this.prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
    });
    if (!product) {
      throw new NotFoundException(`商品 "${productId}" 不存在`);
    }

    // 验证用户是否购买了该商品（通过 OrderItem -> Sku -> Product 链路）
    const purchasedOrderItem = await this.prisma.orderItem.findFirst({
      where: {
        sku: {
          productId,
        },
        order: {
          userId,
          status: { in: ['PAID', 'SHIPPED', 'DELIVERED'] },
        },
      },
    });

    if (!purchasedOrderItem) {
      throw new ForbiddenException('您尚未购买该商品，无法评价');
    }

    // 检查是否已经评价过（同一用户同一商品同一订单不重复评价）
    const existingReview = await this.prisma.review.findFirst({
      where: {
        productId,
        userId,
        orderId: purchasedOrderItem.orderId,
      },
    });

    if (existingReview) {
      throw new BadRequestException('您已经评价过该商品');
    }

    return this.prisma.review.create({
      data: {
        productId,
        userId,
        orderId: purchasedOrderItem.orderId,
        rating: dto.rating,
        content: dto.content,
        images: dto.images ?? [],
        isAnonymous: dto.isAnonymous ?? false,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  /**
   * 查询商品评价列表
   * @param productId 商品 ID
   * @returns 评价列表
   */
  async findByProduct(productId: string) {
    // 验证商品是否存在
    const product = await this.prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
    });
    if (!product) {
      throw new NotFoundException(`商品 "${productId}" 不存在`);
    }

    const reviews = await this.prisma.review.findMany({
      where: { productId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 处理匿名评价：隐藏用户信息
    const processedReviews = reviews.map((review) => {
      if (review.isAnonymous) {
        return {
          ...review,
          user: {
            id: 'anonymous',
            name: '匿名用户',
            avatar: null,
          },
        };
      }
      return review;
    });

    // 计算评价统计
    const totalReviews = reviews.length;
    const avgRating =
      totalReviews > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

    // 评分分布统计
    const ratingDistribution = {
      1: reviews.filter((r) => r.rating === 1).length,
      2: reviews.filter((r) => r.rating === 2).length,
      3: reviews.filter((r) => r.rating === 3).length,
      4: reviews.filter((r) => r.rating === 4).length,
      5: reviews.filter((r) => r.rating === 5).length,
    };

    return {
      items: processedReviews,
      summary: {
        totalReviews,
        avgRating: Math.round(avgRating * 10) / 10,
        ratingDistribution,
      },
    };
  }

  /**
   * 查询用户的评价列表
   * @param userId 用户 ID
   * @returns 该用户的所有评价
   */
  async findByUser(userId: string) {
    return this.prisma.review.findMany({
      where: { userId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            coverImage: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
