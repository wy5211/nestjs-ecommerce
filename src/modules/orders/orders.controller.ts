import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role, PaymentMethod } from '@prisma/client';

/**
 * 订单控制器
 * 提供订单的增删改查、支付、发货、确认收货等接口
 */
@ApiTags('订单管理')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * 创建订单
   * POST /orders
   * 需要用户登录
   */
  @Post()
  @ApiOperation({ summary: '创建订单' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.create(userId, dto);
  }

  /**
   * 查询所有订单（管理员）
   * GET /orders
   * 需要 ADMIN 角色
   */
  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '查询所有订单（管理员）' })
  findAll(@Query() query: QueryOrderDto) {
    return this.ordersService.findAll(query);
  }

  /**
   * 我的订单列表
   * GET /orders/my
   * 需要用户登录
   */
  @Get('my')
  @ApiOperation({ summary: '我的订单列表' })
  findByUser(
    @CurrentUser('id') userId: string,
    @Query() query: QueryOrderDto,
  ) {
    return this.ordersService.findByUser(userId, query);
  }

  /**
   * 数据看板统计（管理员）
   * GET /orders/dashboard
   * 需要 ADMIN 角色
   */
  @Get('dashboard')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '订单数据看板统计（管理员）' })
  getDashboardStats() {
    return this.ordersService.getDashboardStats();
  }

  /**
   * 订单详情
   * GET /orders/:id
   * 需要用户登录，普通用户只能查看自己的订单
   */
  @Get(':id')
  @ApiOperation({ summary: '订单详情' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  findOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.ordersService.findOne(id, userId, userRole);
  }

  /**
   * 更新订单状态（管理员）
   * PATCH /orders/:id/status
   * 需要 ADMIN 角色
   */
  @Patch(':id/status')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '更新订单状态（管理员）' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser('id') operatorId: string,
  ) {
    return this.ordersService.updateStatus(id, dto, operatorId);
  }

  /**
   * 取消订单（用户）
   * POST /orders/:id/cancel
   * 需要用户登录，只能取消自己的订单
   */
  @Post(':id/cancel')
  @ApiOperation({ summary: '取消订单（用户）' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  cancel(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('reason') reason?: string,
  ) {
    return this.ordersService.cancel(id, userId, reason);
  }

  /**
   * 模拟支付
   * POST /orders/:id/pay
   * 需要用户登录，只能支付自己的订单
   */
  @Post(':id/pay')
  @ApiOperation({ summary: '模拟支付' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  pay(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('paymentMethod') paymentMethod?: PaymentMethod,
  ) {
    return this.ordersService.pay(id, userId, paymentMethod);
  }

  /**
   * 发货（管理员）
   * POST /orders/:id/ship
   * 需要 ADMIN 角色
   */
  @Post(':id/ship')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '发货（管理员）' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  ship(
    @Param('id') id: string,
    @Body('shippingNo') shippingNo: string,
    @Body('shippingCompany') shippingCompany: string,
    @Body('adminRemark') adminRemark: string,
    @CurrentUser('id') operatorId: string,
  ) {
    return this.ordersService.ship(
      id,
      shippingNo,
      shippingCompany,
      adminRemark,
      operatorId,
    );
  }

  /**
   * 确认收货（用户）
   * POST /orders/:id/deliver
   * 需要用户登录，只能确认自己的订单
   */
  @Post(':id/deliver')
  @ApiOperation({ summary: '确认收货（用户）' })
  @ApiParam({ name: 'id', description: '订单 ID' })
  deliver(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.ordersService.deliver(id, userId);
  }
}
