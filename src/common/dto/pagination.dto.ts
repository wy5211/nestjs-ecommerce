import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 排序方向枚举
 */
export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

/**
 * 分页查询 DTO
 *
 * 用于接收和校验分页、排序参数。所有字段均为可选，提供合理默认值。
 * 配合 class-validator 和 class-transformer 使用。
 *
 * @example
 * @Query() pagination: PaginationDto
 */
export class PaginationDto {
  @ApiPropertyOptional({ description: '页码', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page 必须是整数' })
  @Min(1, { message: 'page 最小值为 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: '每页条数',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit 必须是整数' })
  @Min(1, { message: 'limit 最小值为 1' })
  @Max(100, { message: 'limit 最大值为 100' })
  limit?: number = 10;

  @ApiPropertyOptional({ description: '排序字段' })
  @IsOptional()
  @IsString({ message: 'sortBy 必须是字符串' })
  sortBy?: string;

  @ApiPropertyOptional({
    description: '排序方向',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsOptional()
  @IsEnum(SortOrder, { message: 'sortOrder 必须是 asc 或 desc' })
  sortOrder?: SortOrder = SortOrder.DESC;
}
