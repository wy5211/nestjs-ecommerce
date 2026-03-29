import { IsOptional, IsEnum, IsString, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { OrderStatus } from '@prisma/client';

/**
 * 订单查询 DTO
 * 用于 GET /orders 接口的查询参数验证
 * 支持按状态、订单号、日期范围筛选
 */
export class QueryOrderDto extends PaginationDto {
  @ApiPropertyOptional({
    description: '订单状态',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(OrderStatus, { message: '无效的订单状态' })
  status?: OrderStatus;

  @ApiPropertyOptional({
    description: '订单编号（模糊搜索）',
    example: 'ORD20240101',
  })
  @IsOptional()
  @IsString({ message: '订单编号必须为字符串' })
  orderNo?: string;

  @ApiPropertyOptional({ description: '开始日期', example: '2024-01-01' })
  @IsOptional()
  @IsDateString({}, { message: '开始日期格式不正确' })
  startDate?: string;

  @ApiPropertyOptional({ description: '结束日期', example: '2024-12-31' })
  @IsOptional()
  @IsDateString({}, { message: '结束日期格式不正确' })
  endDate?: string;
}
