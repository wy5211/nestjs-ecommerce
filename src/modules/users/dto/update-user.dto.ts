import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

/**
 * 更新用户 DTO
 * 用于 PATCH /users/:id 接口的请求体验证
 * 所有字段均为选填
 */
export class UpdateUserDto {
  /**
   * 用户名（选填）
   */
  @ApiPropertyOptional({ description: '用户名' })
  @IsOptional()
  @IsString({ message: '用户名必须是字符串' })
  name?: string;

  /**
   * 手机号（选填，唯一）
   */
  @ApiPropertyOptional({ description: '手机号' })
  @IsOptional()
  @IsString({ message: '手机号必须是字符串' })
  phone?: string;

  /**
   * 头像 URL（选填）
   */
  @ApiPropertyOptional({ description: '头像 URL' })
  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  avatar?: string;

  /**
   * 用户角色（选填）
   */
  @ApiPropertyOptional({ description: '用户角色', enum: Role })
  @IsOptional()
  @IsEnum(Role, { message: '角色值无效，可选值为：USER、ADMIN、EDITOR' })
  role?: Role;
}
