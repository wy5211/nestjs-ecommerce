import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  ValidateNested,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CreateSkuDto } from './create-sku.dto.js';

/**
 * 创建商品 DTO
 */
export class CreateProductDto {
  @ApiProperty({ description: '商品名称' })
  @IsString({ message: '商品名称必须为字符串' })
  name: string;

  @ApiPropertyOptional({ description: '商品简介' })
  @IsOptional()
  @IsString({ message: '商品简介必须为字符串' })
  description?: string;

  @ApiPropertyOptional({ description: '商品详情（富文本）' })
  @IsOptional()
  @IsString({ message: '商品详情必须为字符串' })
  content?: string;

  @ApiPropertyOptional({ description: '封面图片 URL' })
  @IsOptional()
  @IsString({ message: '封面图片必须为字符串' })
  coverImage?: string;

  @ApiPropertyOptional({ description: '商品图片 URL 数组', type: [String] })
  @IsOptional()
  @IsArray({ message: '图片必须为数组' })
  @IsString({ each: true, message: '每张图片 URL 必须为字符串' })
  images?: string[];

  @ApiProperty({ description: '商品价格（展示用最低价）' })
  @Type(() => Number)
  @IsNumber({}, { message: '价格必须为数字' })
  @Min(0, { message: '价格不能为负数' })
  price: number;

  @ApiPropertyOptional({ description: '商品状态（是否上架）', default: true })
  @IsOptional()
  @IsBoolean({ message: '状态必须为布尔值' })
  status?: boolean;

  @ApiPropertyOptional({ description: '排序值', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: '排序值必须为数字' })
  @Min(0, { message: '排序值不能为负数' })
  sort?: number;

  @ApiProperty({ description: '所属分类 ID' })
  @IsString({ message: '分类 ID 必须为字符串' })
  categoryId: string;

  @ApiPropertyOptional({ description: '关联标签 ID 数组', type: [String] })
  @IsOptional()
  @IsArray({ message: '标签 ID 必须为数组' })
  @IsString({ each: true, message: '每个标签 ID 必须为字符串' })
  tagIds?: string[];

  @ApiPropertyOptional({ description: 'SKU 规格列表', type: [CreateSkuDto] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateSkuDto)
  skus?: CreateSkuDto[];
}
