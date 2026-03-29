import { PartialType } from '@nestjs/swagger';
import { CreateSkuDto } from './create-sku.dto.js';

/**
 * 更新 SKU DTO
 * 所有字段均为可选
 */
export class UpdateSkuDto extends PartialType(CreateSkuDto) {}
