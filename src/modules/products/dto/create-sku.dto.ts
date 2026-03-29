import { IsString, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * 创建 SKU DTO
 * 用于创建商品时同时创建 SKU 规格信息
 */
export class CreateSkuDto {
  @ApiProperty({ description: 'SKU 编码（唯一）' })
  @IsString({ message: 'SKU 编码必须为字符串' })
  skuCode: string;

  @ApiProperty({ description: '规格名称，如"红色-XL"' })
  @IsString({ message: '规格名称必须为字符串' })
  name: string;

  @ApiProperty({ description: 'SKU 价格' })
  @Type(() => Number)
  @IsNumber({}, { message: '价格必须为数字' })
  @Min(0, { message: '价格不能为负数' })
  price: number;

  @ApiProperty({ description: '库存数量' })
  @Type(() => Number)
  @IsNumber({}, { message: '库存必须为数字' })
  @Min(0, { message: '库存不能为负数' })
  stock: number;

  @ApiPropertyOptional({ description: '规格图片' })
  @IsOptional()
  @IsString({ message: '图片必须为字符串' })
  image?: string;

  @ApiPropertyOptional({ description: '规格属性，如 {"color":"红色","size":"XL"}' })
  @IsOptional()
  attrs?: Record<string, any>;
}
