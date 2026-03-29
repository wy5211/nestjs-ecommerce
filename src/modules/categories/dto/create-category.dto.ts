import { IsString, IsOptional, IsBoolean, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * 创建分类 DTO
 */
export class CreateCategoryDto {
  @ApiProperty({ description: '分类名称' })
  @IsString({ message: '分类名称必须为字符串' })
  name: string;

  @ApiProperty({ description: '分类别名（URL 友好）' })
  @IsString({ message: 'slug 必须为字符串' })
  slug: string;

  @ApiPropertyOptional({ description: '分类描述' })
  @IsOptional()
  @IsString({ message: '分类描述必须为字符串' })
  description?: string;

  @ApiPropertyOptional({ description: '分类图标' })
  @IsOptional()
  @IsString({ message: '图标必须为字符串' })
  icon?: string;

  @ApiPropertyOptional({ description: '排序值，越小越靠前', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '排序值必须为整数' })
  @Min(0, { message: '排序值不能为负数' })
  sort?: number;

  @ApiPropertyOptional({ description: '父分类 ID' })
  @IsOptional()
  @IsString({ message: '父分类 ID 必须为字符串' })
  parentId?: string;

  @ApiPropertyOptional({ description: '是否启用', default: true })
  @IsOptional()
  @IsBoolean({ message: 'isActive 必须为布尔值' })
  isActive?: boolean;
}
