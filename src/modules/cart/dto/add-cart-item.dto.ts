import { IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 添加购物车商品 DTO
 * 用于 POST /cart/items 接口的请求体验证
 */
export class AddCartItemDto {
  @ApiProperty({ description: 'SKU ID' })
  @IsString({ message: 'SKU ID 必须为字符串' })
  skuId: string;

  @ApiProperty({ description: '商品数量', example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: '数量必须为整数' })
  @Min(1, { message: '数量最小为 1' })
  quantity: number;
}
