import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 创建标签 DTO
 */
export class CreateTagDto {
  @ApiProperty({ description: '标签名称' })
  @IsString({ message: '标签名称必须为字符串' })
  name: string;

  @ApiProperty({ description: '标签别名（URL 友好）' })
  @IsString({ message: 'slug 必须为字符串' })
  slug: string;
}
