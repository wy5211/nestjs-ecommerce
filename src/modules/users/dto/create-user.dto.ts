import {
  IsEmail,
  IsString,
  IsOptional,
  MinLength,
  Matches,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

/**
 * 创建用户 DTO（管理员使用）
 * 用于后台管理员创建新用户的接口验证
 */
export class CreateUserDto {
  /**
   * 邮箱地址（必填，唯一）
   */
  @ApiProperty({ description: '邮箱地址', example: 'user@example.com' })
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  /**
   * 密码（必填）
   * 最少8位，必须包含大写字母、小写字母和数字
   */
  @ApiProperty({
    description: '密码（至少8位，含大小写字母和数字）',
    example: 'Pass1234',
  })
  @IsString({ message: '密码必须是字符串' })
  @MinLength(8, { message: '密码长度不能少于8位' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: '密码必须包含大写字母、小写字母和数字',
  })
  password: string;

  /**
   * 用户名（选填）
   */
  @ApiPropertyOptional({ description: '用户名', example: '张三' })
  @IsOptional()
  @IsString({ message: '用户名必须是字符串' })
  name?: string;

  /**
   * 手机号（选填，唯一）
   */
  @ApiPropertyOptional({ description: '手机号', example: '13800138000' })
  @IsOptional()
  @IsString({ message: '手机号必须是字符串' })
  @Matches(/^1[3-9]\d{9}$/, {
    message: '手机号格式不正确',
  })
  phone?: string;

  /**
   * 头像 URL（选填）
   */
  @ApiPropertyOptional({ description: '头像 URL' })
  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  avatar?: string;

  /**
   * 用户角色（选填，默认 USER）
   */
  @ApiPropertyOptional({
    description: '用户角色',
    enum: Role,
    default: Role.USER,
  })
  @IsOptional()
  @IsEnum(Role, { message: '角色值无效，可选值为：USER、ADMIN、EDITOR' })
  role?: Role;
}
