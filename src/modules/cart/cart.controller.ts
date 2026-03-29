import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

/**
 * 购物车控制器
 * 提供购物车的增删改查、全选、清空等接口
 */
@ApiTags('购物车')
@ApiBearerAuth()
@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  /**
   * 获取购物车
   * GET /cart
   * 需要用户登录，返回当前用户的购物车信息
   */
  @Get()
  @ApiOperation({ summary: '获取购物车' })
  getCart(@CurrentUser('id') userId: string) {
    return this.cartService.getCart(userId);
  }

  /**
   * 获取购物车商品数量
   * GET /cart/count
   * 需要用户登录，返回购物车中商品的总数量
   */
  @Get('count')
  @ApiOperation({ summary: '购物车商品数量' })
  getCartCount(@CurrentUser('id') userId: string) {
    return this.cartService.getCartCount(userId);
  }

  /**
   * 添加商品到购物车
   * POST /cart/items
   * 需要用户登录
   */
  @Post('items')
  @ApiOperation({ summary: '添加商品到购物车' })
  addItem(
    @CurrentUser('id') userId: string,
    @Body() dto: AddCartItemDto,
  ) {
    return this.cartService.addItem(userId, dto);
  }

  /**
   * 更新购物车商品
   * PATCH /cart/items/:id
   * 需要用户登录，可更新数量或选中状态
   */
  @Patch('items/:id')
  @ApiOperation({ summary: '更新购物车商品' })
  @ApiParam({ name: 'id', description: '购物车项 ID' })
  updateItem(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(id, userId, dto);
  }

  /**
   * 移除购物车商品
   * DELETE /cart/items/:id
   * 需要用户登录
   */
  @Delete('items/:id')
  @ApiOperation({ summary: '移除购物车商品' })
  @ApiParam({ name: 'id', description: '购物车项 ID' })
  removeItem(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.cartService.removeItem(id, userId);
  }

  /**
   * 清空购物车
   * DELETE /cart
   * 需要用户登录
   */
  @Delete()
  @ApiOperation({ summary: '清空购物车' })
  clearCart(@CurrentUser('id') userId: string) {
    return this.cartService.clearCart(userId);
  }

  /**
   * 全选/取消全选
   * POST /cart/select-all
   * 需要用户登录
   */
  @Post('select-all')
  @ApiOperation({ summary: '全选/取消全选' })
  selectAll(
    @CurrentUser('id') userId: string,
    @Body('selected') selected: boolean = true,
  ) {
    return this.cartService.selectAll(userId, selected);
  }
}
