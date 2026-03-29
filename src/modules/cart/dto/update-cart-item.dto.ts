import { IsOptional, IsInt, Min, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 更新购物车商品 DTO
 * 用于 PATCH /cart/items/:id 接口的请求体验证
 * 可更新商品数量和选中状态
 */
export class UpdateCartItemDto {
  @ApiPropertyOptional({ description: '商品数量', minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '数量必须为整数' })
  @Min(1, { message: '数量最小为 1' })
  quantity?: number;

  @ApiPropertyOptional({ description: '是否选中' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean({ message: '选中状态必须为布尔值' })
  selected?: boolean;
}
