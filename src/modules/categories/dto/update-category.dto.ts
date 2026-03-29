import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto.js';

/**
 * 更新分类 DTO
 * 所有字段均为可选
 */
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
