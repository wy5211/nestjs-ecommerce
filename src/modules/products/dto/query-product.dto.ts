import {
  IsOptional,
  IsString,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

/**
 * 商品查询 DTO
 * 继承基础分页参数，增加商品特有的筛选条件
 */
export class QueryProductDto extends PaginationDto {
  @ApiPropertyOptional({ description: '关键词搜索（名称模糊匹配）' })
  @IsOptional()
  @IsString({ message: '关键词必须为字符串' })
  keyword?: string;

  @ApiPropertyOptional({ description: '分类 ID 筛选' })
  @IsOptional()
  @IsString({ message: '分类 ID 必须为字符串' })
  categoryId?: string;

  @ApiPropertyOptional({ description: '标签 ID 筛选' })
  @IsOptional()
  @IsString({ message: '标签 ID 必须为字符串' })
  tagId?: string;

  @ApiPropertyOptional({ description: '上架状态筛选' })
  @IsOptional()
  @IsBoolean({ message: '状态必须为布尔值' })
  @Type(() => Boolean)
  status?: boolean;

  @ApiPropertyOptional({ description: '最低价格筛选' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: '最低价格必须为数字' })
  @Min(0, { message: '最低价格不能为负数' })
  minPrice?: number;

  @ApiPropertyOptional({ description: '最高价格筛选' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: '最高价格必须为数字' })
  @Min(0, { message: '最高价格不能为负数' })
  maxPrice?: number;
}
