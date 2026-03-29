import {
  IsEmail,
  IsString,
  IsOptional,
  MinLength,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 用户注册 DTO
 * 用于 POST /auth/register 接口的请求体验证
 */
export class RegisterDto {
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
}
