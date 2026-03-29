import { PartialType } from '@nestjs/swagger';
import { CreateTagDto } from './create-tag.dto.js';

/**
 * 更新标签 DTO
 * 所有字段均为可选
 */
export class UpdateTagDto extends PartialType(CreateTagDto) {}
