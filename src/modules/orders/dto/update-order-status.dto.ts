import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

/**
 * 更新订单状态 DTO
 * 用于 PATCH /orders/:id/status 接口的请求体验证
 * 管理员使用
 */
export class UpdateOrderStatusDto {
  @ApiProperty({
    description: '目标订单状态',
    enum: OrderStatus,
    example: OrderStatus.SHIPPED,
  })
  @IsEnum(OrderStatus, { message: '无效的订单状态' })
  status: OrderStatus;

  @ApiPropertyOptional({ description: '管理员备注' })
  @IsOptional()
  @IsString({ message: '备注必须为字符串' })
  remark?: string;
}
