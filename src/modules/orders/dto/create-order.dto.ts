import {
  IsArray,
  IsString,
  IsOptional,
  ValidateNested,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 订单项 DTO
 * 创建订单时每个商品项的参数
 */
class OrderItemDto {
  @ApiProperty({ description: 'SKU ID' })
  @IsString({ message: 'SKU ID 必须为字符串' })
  skuId: string;

  @ApiProperty({ description: '购买数量', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '数量必须为整数' })
  @Min(1, { message: '数量最小为 1' })
  quantity: number;
}

/**
 * 创建订单 DTO
 * 用于 POST /orders 接口的请求体验证
 */
export class CreateOrderDto {
  @ApiProperty({
    description: '订单商品列表',
    type: [OrderItemDto],
    example: [{ skuId: 'sku-uuid', quantity: 2 }],
  })
  @IsArray({ message: '商品列表必须为数组' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional({ description: '收货地址 ID' })
  @IsOptional()
  @IsString({ message: '地址 ID 必须为字符串' })
  addressId?: string;

  @ApiPropertyOptional({ description: '买家备注' })
  @IsOptional()
  @IsString({ message: '备注必须为字符串' })
  remark?: string;

  @ApiPropertyOptional({ description: '优惠券码' })
  @IsOptional()
  @IsString({ message: '优惠券码必须为字符串' })
  couponCode?: string;
}
