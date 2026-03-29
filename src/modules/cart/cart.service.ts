import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

/**
 * 购物车服务
 * 处理购物车的增删改查、全选/取消全选、获取已选商品等业务逻辑
 */
@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取用户购物车
   * 如果购物车不存在则自动创建
   * 返回购物车项目，包含 SKU 和商品信息
   * @param userId 用户 ID
   * @returns 购物车信息（含商品详情）
   */
  async getCart(userId: string) {
    // 查找或创建购物车
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            sku: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    coverImage: true,
                    status: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    // 如果购物车不存在，自动创建
    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              sku: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      coverImage: true,
                      status: true,
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    }

    return cart;
  }

  /**
   * 添加商品到购物车
   * 验证 SKU 存在性，如果已存在则增加数量
   * @param userId 用户 ID
   * @param dto 添加商品参数
   * @returns 更新后的购物车
   */
  async addItem(userId: string, dto: AddCartItemDto) {
    const { skuId, quantity } = dto;

    // 验证 SKU 是否存在
    const sku = await this.prisma.sku.findUnique({
      where: { id: skuId },
      include: { product: true },
    });
    if (!sku) {
      throw new NotFoundException(`SKU ${skuId} 不存在`);
    }

    // 检查商品是否上架
    if (!sku.product.status) {
      throw new ForbiddenException('该商品已下架，无法加入购物车');
    }

    // 获取或创建购物车
    let cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await this.prisma.cart.create({ data: { userId } });
    }

    // 检查购物车中是否已有该 SKU
    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_skuId: {
          cartId: cart.id,
          skuId,
        },
      },
    });

    if (existingItem) {
      // 已存在，增加数量
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      // 不存在，新增购物车项
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          skuId,
          quantity,
          selected: true,
        },
      });
    }

    // 返回更新后的购物车
    return this.getCart(userId);
  }

  /**
   * 更新购物车商品数量或选中状态
   * @param itemId 购物车项 ID
   * @param userId 用户 ID
   * @param dto 更新参数
   * @returns 更新后的购物车项
   */
  async updateItem(itemId: string, userId: string, dto: UpdateCartItemDto) {
    // 查找购物车项
    const cartItem = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!cartItem) {
      throw new NotFoundException(`购物车项目 ${itemId} 不存在`);
    }

    // 验证是否为购物车所有者
    if (cartItem.cart.userId !== userId) {
      throw new ForbiddenException('无权操作该购物车项目');
    }

    // 更新购物车项
    const updatedItem = await this.prisma.cartItem.update({
      where: { id: itemId },
      data: {
        ...(dto.quantity !== undefined && { quantity: dto.quantity }),
        ...(dto.selected !== undefined && { selected: dto.selected }),
      },
      include: {
        sku: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                coverImage: true,
                status: true,
              },
            },
          },
        },
      },
    });

    return updatedItem;
  }

  /**
   * 移除购物车商品
   * @param itemId 购物车项 ID
   * @param userId 用户 ID
   * @returns 操作结果
   */
  async removeItem(itemId: string, userId: string) {
    // 查找购物车项
    const cartItem = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!cartItem) {
      throw new NotFoundException(`购物车项目 ${itemId} 不存在`);
    }

    // 验证是否为购物车所有者
    if (cartItem.cart.userId !== userId) {
      throw new ForbiddenException('无权操作该购物车项目');
    }

    // 删除购物车项
    await this.prisma.cartItem.delete({
      where: { id: itemId },
    });

    return { message: '已从购物车移除' };
  }

  /**
   * 清空购物车
   * 删除用户购物车中的所有商品
   * @param userId 用户 ID
   * @returns 操作结果
   */
  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return { message: '购物车为空' };
    }

    // 删除所有购物车项
    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return { message: '购物车已清空' };
  }

  /**
   * 获取购物车商品数量
   * @param userId 用户 ID
   * @returns 商品数量
   */
  async getCartCount(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          select: { quantity: true },
        },
      },
    });

    if (!cart) {
      return { count: 0 };
    }

    // 计算总数量
    const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    return { count };
  }

  /**
   * 全选/取消全选
   * 将购物车中所有商品的选中状态统一设置
   * @param userId 用户 ID
   * @param selected 是否全选
   * @returns 更新后的购物车
   */
  async selectAll(userId: string, selected: boolean) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      // 如果没有购物车，创建一个空的
      await this.prisma.cart.create({ data: { userId } });
      return this.getCart(userId);
    }

    // 批量更新所有购物车项的选中状态
    await this.prisma.cartItem.updateMany({
      where: { cartId: cart.id },
      data: { selected },
    });

    return this.getCart(userId);
  }

  /**
   * 获取已选中的购物车项目
   * 用于创建订单时获取用户选择的商品
   * @param userId 用户 ID
   * @returns 已选中的购物车项目列表
   */
  async getSelectedItems(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          where: { selected: true },
          include: {
            sku: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    coverImage: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!cart) {
      return { items: [] };
    }

    return { items: cart.items };
  }
}
