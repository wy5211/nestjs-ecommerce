import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { OrderStatus, PaymentMethod, Prisma, Role } from '@prisma/client';

/**
 * 订单服务
 * 处理订单的创建、查询、状态变更、支付、发货等业务逻辑
 */
@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 生成唯一订单编号
   * 格式：时间戳（36进制大写）+ 6位随机字符（36进制大写）
   */
  private generateOrderNo(): string {
    return (
      Date.now().toString(36).toUpperCase() +
      Math.random().toString(36).substring(2, 8).toUpperCase()
    );
  }

  /**
   * 合法状态流转映射表
   * 定义了每种状态可以流转到哪些状态
   */
  private readonly validTransitions: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.PAID, OrderStatus.CANCELLED],
    [OrderStatus.PAID]: [
      OrderStatus.SHIPPED,
      OrderStatus.CANCELLED,
      OrderStatus.REFUND_PENDING,
    ],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.REFUND_PENDING],
    [OrderStatus.DELIVERED]: [OrderStatus.REFUND_PENDING],
    [OrderStatus.CANCELLED]: [],
    [OrderStatus.REFUND_PENDING]: [OrderStatus.REFUNDED, OrderStatus.PAID],
    [OrderStatus.REFUNDED]: [],
  };

  /**
   * 创建订单
   * 验证 SKU 存在性和库存，计算金额，使用事务创建订单及其明细
   * @param userId 用户 ID
   * @param dto 创建订单参数
   * @returns 创建的订单信息
   */
  async create(userId: string, dto: CreateOrderDto) {
    const { items, addressId, remark } = dto;

    // 1. 查询所有相关 SKU 及其商品信息
    const skuIds = items.map((item) => item.skuId);
    const skus = await this.prisma.sku.findMany({
      where: { id: { in: skuIds } },
      include: { product: true },
    });

    // 构建 SKU 映射，方便快速查找
    const skuMap = new Map(skus.map((sku) => [sku.id, sku]));

    // 2. 验证每个 SKU 是否存在
    for (const item of items) {
      const sku = skuMap.get(item.skuId);
      if (!sku) {
        throw new NotFoundException(`SKU ${item.skuId} 不存在`);
      }
      // 3. 验证库存是否充足
      if (sku.stock < item.quantity) {
        throw new BadRequestException(
          `商品「${sku.product.name}」规格「${sku.name}」库存不足，当前库存: ${sku.stock}`,
        );
      }
    }

    // 4. 计算订单总金额
    let totalAmount = new Prisma.Decimal(0);
    const orderItemsData: Prisma.OrderItemCreateManyOrderInput[] = [];

    for (const item of items) {
      const sku = skuMap.get(item.skuId)!;
      const price = sku.price;
      const itemTotal = new Prisma.Decimal(price).mul(item.quantity);
      totalAmount = totalAmount.add(itemTotal);

      orderItemsData.push({
        skuId: item.skuId,
        productName: sku.product.name,
        skuName: sku.name,
        skuImage: sku.image,
        price: price,
        quantity: item.quantity,
      });
    }

    // 计算运费（暂时为 0，后续可接入运费计算服务）
    const freightAmount = new Prisma.Decimal(0);
    // 计算折扣金额（暂时为 0，后续可接入优惠券服务）
    const discountAmount = new Prisma.Decimal(0);
    // 实付金额 = 总金额 + 运费 - 折扣
    const payAmount = totalAmount.add(freightAmount).sub(discountAmount);

    // 5. 查询收货地址（如果提供了地址 ID）
    let receiverName: string | undefined;
    let receiverPhone: string | undefined;
    let receiverAddress: string | undefined;

    if (addressId) {
      const address = await this.prisma.address.findUnique({
        where: { id: addressId },
      });
      if (!address) {
        throw new NotFoundException(`地址 ${addressId} 不存在`);
      }
      if (address.userId !== userId) {
        throw new ForbiddenException('无权使用该地址');
      }
      receiverName = address.receiver;
      receiverPhone = address.phone;
      receiverAddress = `${address.province}${address.city}${address.district}${address.detail}`;
    }

    // 6. 生成订单编号
    const orderNo = this.generateOrderNo();

    // 7. 使用事务创建订单、订单明细和状态日志
    const order = await this.prisma.$transaction(async (tx) => {
      // 创建订单
      const newOrder = await tx.order.create({
        data: {
          orderNo,
          userId,
          status: OrderStatus.PENDING,
          totalAmount,
          payAmount,
          freightAmount,
          discountAmount,
          receiverName,
          receiverPhone,
          receiverAddress,
          remark,
          // 创建订单明细
          items: {
            createMany: {
              data: orderItemsData,
            },
          },
          // 创建初始状态日志（PENDING）
          statusLogs: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PENDING,
              operatorId: userId,
              remark: '订单创建',
            },
          },
        },
        include: {
          items: true,
          statusLogs: true,
        },
      });

      return newOrder;
    });

    return order;
  }

  /**
   * 分页查询所有订单（管理员）
   * 支持按状态、订单号、日期范围筛选
   * @param query 查询参数
   * @returns 分页订单列表
   */
  async findAll(query: QueryOrderDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const { status, orderNo, startDate, endDate } = query;

    // 构建查询条件
    const where: Prisma.OrderWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (orderNo) {
      where.orderNo = { contains: orderNo, mode: 'insensitive' };
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    // 查询总数
    const total = await this.prisma.order.count({ where });

    // 查询分页数据
    const items = await this.prisma.order.findMany({
      where,
      include: {
        items: true,
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * 查询当前用户的订单列表
   * @param userId 用户 ID
   * @param query 查询参数
   * @returns 分页订单列表
   */
  async findByUser(userId: string, query: QueryOrderDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const { status, orderNo, startDate, endDate } = query;

    // 构建查询条件，限定为当前用户
    const where: Prisma.OrderWhereInput = { userId };

    if (status) {
      where.status = status;
    }

    if (orderNo) {
      where.orderNo = { contains: orderNo, mode: 'insensitive' };
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    // 查询总数
    const total = await this.prisma.order.count({ where });

    // 查询分页数据
    const items = await this.prisma.order.findMany({
      where,
      include: {
        items: true,
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * 查询订单详情
   * 管理员可查看所有订单，普通用户只能查看自己的订单
   * @param id 订单 ID
   * @param userId 当前用户 ID
   * @param userRole 当前用户角色
   * @returns 订单详情
   */
  async findOne(id: string, userId: string, userRole: Role) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusLogs: {
          orderBy: { createdAt: 'desc' },
        },
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 普通用户只能查看自己的订单
    if (userRole !== Role.ADMIN && order.userId !== userId) {
      throw new ForbiddenException('无权查看该订单');
    }

    return order;
  }

  /**
   * 更新订单状态（管理员）
   * 验证状态流转合法性，记录状态变更日志，更新对应时间字段
   * @param id 订单 ID
   * @param dto 更新状态参数
   * @param operatorId 操作人 ID
   * @returns 更新后的订单
   */
  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    operatorId: string,
  ) {
    const { status: newStatus, remark } = dto;

    // 查询当前订单
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 验证状态流转合法性
    const allowedStatuses = this.validTransitions[order.status];
    if (!allowedStatuses.includes(newStatus)) {
      throw new BadRequestException(
        `订单状态不允许从「${order.status}」变更为「${newStatus}」`,
      );
    }

    // 根据目标状态构建更新数据
    const updateData: Prisma.OrderUpdateInput = {
      status: newStatus,
      statusLogs: {
        create: {
          fromStatus: order.status,
          toStatus: newStatus,
          operatorId,
          remark: remark || `状态变更为 ${newStatus}`,
        },
      },
    };

    // 更新对应的时间字段
    const now = new Date();
    switch (newStatus) {
      case OrderStatus.PAID:
        updateData.paidAt = now;
        break;
      case OrderStatus.SHIPPED:
        updateData.shippedAt = now;
        break;
      case OrderStatus.DELIVERED:
        updateData.deliveredAt = now;
        break;
      case OrderStatus.CANCELLED:
        updateData.cancelledAt = now;
        break;
    }

    // 使用事务更新状态并处理库存
    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      // 如果是取消订单，恢复库存
      if (newStatus === OrderStatus.CANCELLED) {
        const orderItems = await tx.orderItem.findMany({
          where: { orderId: id },
        });
        for (const item of orderItems) {
          await tx.sku.update({
            where: { id: item.skuId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      // 更新订单
      const result = await tx.order.update({
        where: { id },
        data: updateData,
        include: {
          items: true,
          statusLogs: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      return result;
    });

    return updatedOrder;
  }

  /**
   * 取消订单（用户）
   * 只有 PENDING 状态的订单可以由用户取消
   * @param id 订单 ID
   * @param userId 用户 ID
   * @param reason 取消原因
   * @returns 更新后的订单
   */
  async cancel(id: string, userId: string, reason?: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 验证是否为订单所有者
    if (order.userId !== userId) {
      throw new ForbiddenException('无权取消该订单');
    }

    // 只有待支付状态可以取消
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `当前订单状态「${order.status}」不允许取消，只有待支付订单可以取消`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 恢复库存
      const orderItems = await tx.orderItem.findMany({
        where: { orderId: id },
      });
      for (const item of orderItems) {
        await tx.sku.update({
          where: { id: item.skuId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // 更新订单状态
      const updatedOrder = await tx.order.update({
        where: { id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelReason: reason || '用户主动取消',
          statusLogs: {
            create: {
              fromStatus: order.status,
              toStatus: OrderStatus.CANCELLED,
              operatorId: userId,
              remark: reason || '用户主动取消',
            },
          },
        },
        include: {
          items: true,
          statusLogs: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      return updatedOrder;
    });
  }

  /**
   * 模拟支付
   * 将订单状态更新为已支付，设置支付时间，扣减库存
   * @param id 订单 ID
   * @param userId 用户 ID
   * @param paymentMethod 支付方式
   * @returns 更新后的订单
   */
  async pay(
    id: string,
    userId: string,
    paymentMethod: PaymentMethod = PaymentMethod.ALIPAY,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 验证是否为订单所有者
    if (order.userId !== userId) {
      throw new ForbiddenException('无权支付该订单');
    }

    // 只有待支付状态可以支付
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `当前订单状态「${order.status}」不允许支付`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 扣减库存
      for (const item of order.items) {
        const sku = await tx.sku.findUnique({ where: { id: item.skuId } });
        if (!sku) {
          throw new NotFoundException(`SKU ${item.skuId} 不存在`);
        }
        if (sku.stock < item.quantity) {
          throw new BadRequestException(
            `商品库存不足，SKU: ${item.skuId}，库存: ${sku.stock}，需要: ${item.quantity}`,
          );
        }
        await tx.sku.update({
          where: { id: item.skuId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // 更新订单状态为已支付
      const updatedOrder = await tx.order.update({
        where: { id },
        data: {
          status: OrderStatus.PAID,
          paidAt: new Date(),
          paymentMethod,
          statusLogs: {
            create: {
              fromStatus: OrderStatus.PENDING,
              toStatus: OrderStatus.PAID,
              operatorId: userId,
              remark: `支付成功，支付方式: ${paymentMethod}`,
            },
          },
        },
        include: {
          items: true,
          statusLogs: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      return updatedOrder;
    });
  }

  /**
   * 发货（管理员）
   * 更新订单状态为已发货，设置发货时间和物流信息
   * @param id 订单 ID
   * @param shippingNo 物流单号
   * @param shippingCompany 物流公司
   * @param adminRemark 管理员备注
   * @param operatorId 操作人 ID
   * @returns 更新后的订单
   */
  async ship(
    id: string,
    shippingNo: string,
    shippingCompany: string,
    adminRemark: string,
    operatorId: string,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 只有已支付状态可以发货
    if (order.status !== OrderStatus.PAID) {
      throw new BadRequestException(
        `当前订单状态「${order.status}」不允许发货，只有已支付订单可以发货`,
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        status: OrderStatus.SHIPPED,
        shippedAt: new Date(),
        shippingNo,
        shippingCompany,
        adminRemark,
        statusLogs: {
          create: {
            fromStatus: OrderStatus.PAID,
            toStatus: OrderStatus.SHIPPED,
            operatorId,
            remark:
              adminRemark ||
              `已发货，物流公司: ${shippingCompany}，物流单号: ${shippingNo}`,
          },
        },
      },
      include: {
        items: true,
        statusLogs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return updatedOrder;
  }

  /**
   * 确认收货（用户）
   * 将订单状态更新为已收货
   * @param id 订单 ID
   * @param userId 用户 ID
   * @returns 更新后的订单
   */
  async deliver(id: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException(`订单 ${id} 不存在`);
    }

    // 验证是否为订单所有者
    if (order.userId !== userId) {
      throw new ForbiddenException('无权操作该订单');
    }

    // 只有已发货状态可以确认收货
    if (order.status !== OrderStatus.SHIPPED) {
      throw new BadRequestException(
        `当前订单状态「${order.status}」不允许确认收货，只有已发货订单可以确认收货`,
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        status: OrderStatus.DELIVERED,
        deliveredAt: new Date(),
        statusLogs: {
          create: {
            fromStatus: OrderStatus.SHIPPED,
            toStatus: OrderStatus.DELIVERED,
            operatorId: userId,
            remark: '买家确认收货',
          },
        },
      },
      include: {
        items: true,
        statusLogs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return updatedOrder;
  }

  /**
   * 获取订单数据看板统计
   * 返回总订单数、各状态订单数、总销售额等统计信息
   * @returns 统计数据
   */
  async getDashboardStats() {
    // 总订单数
    const totalOrders = await this.prisma.order.count();

    // 各状态订单数
    const statusCounts = await Promise.all(
      Object.values(OrderStatus).map(async (status) => {
        const count = await this.prisma.order.count({
          where: { status },
        });
        return { status, count };
      }),
    );

    // 总销售额（已支付、已发货、已收货的订单）
    const salesResult = await this.prisma.order.aggregate({
      where: {
        status: {
          in: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
      },
      _sum: {
        payAmount: true,
      },
      _count: true,
    });

    // 今日订单数
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = await this.prisma.order.count({
      where: {
        createdAt: { gte: today },
      },
    });

    // 今日销售额
    const todaySales = await this.prisma.order.aggregate({
      where: {
        status: {
          in: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
        paidAt: { gte: today },
      },
      _sum: {
        payAmount: true,
      },
    });

    return {
      totalOrders,
      statusCounts,
      totalSales: salesResult._sum.payAmount || new Prisma.Decimal(0),
      paidOrderCount: salesResult._count,
      todayOrders,
      todaySales: todaySales._sum.payAmount || new Prisma.Decimal(0),
    };
  }
}
