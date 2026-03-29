import {
  IsInt,
  IsString,
  IsOptional,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 创建评价 DTO
 */
export class CreateReviewDto {
  @ApiProperty({ description: '评分（1-5 星）', minimum: 1, maximum: 5 })
  @IsInt({ message: '评分必须为整数' })
  @Min(1, { message: '评分最低为 1 星' })
  @Max(5, { message: '评分最高为 5 星' })
  rating: number;

  @ApiProperty({ description: '评价内容' })
  @IsString({ message: '评价内容必须为字符串' })
  content: string;

  @ApiPropertyOptional({ description: '评价图片 URL 数组', type: [String] })
  @IsOptional()
  @IsArray({ message: '图片必须为数组' })
  @IsString({ each: true, message: '每张图片 URL 必须为字符串' })
  images?: string[];

  @ApiPropertyOptional({ description: '是否匿名评价', default: false })
  @IsOptional()
  @IsBoolean({ message: 'isAnonymous 必须为布尔值' })
  isAnonymous?: boolean;
}
