import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { JwtPayload } from '../../../common/interfaces/jwt-payload.interface.js';

/**
 * 评价控制器
 * 公开接口：查看商品评价
 * 认证接口：创建评价
 * 路由挂载在 /products/:productId/reviews 下
 */
@ApiTags('商品评价')
@Controller('products/:productId/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /**
   * 获取商品评价列表
   * 公开接口，无需认证
   * 返回评价列表及评分统计
   */
  @Get()
  @ApiOperation({ summary: '获取商品评价列表' })
  @ApiParam({ name: 'productId', description: '商品 ID' })
  findByProduct(@Param('productId') productId: string) {
    return this.reviewsService.findByProduct(productId);
  }

  /**
   * 创建评价
   * 需要 JWT 认证
   * 会验证用户是否购买了该商品
   */
  @Post()
  @ApiOperation({ summary: '创建商品评价' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'productId', description: '商品 ID' })
  create(
    @Param('productId') productId: string,
    @Body() dto: CreateReviewDto,
    @Request() req: { user: JwtPayload },
  ) {
    return this.reviewsService.create(productId, dto, req.user.sub);
  }
}
