import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 用户登录 DTO
 * 用于 POST /auth/login 接口的请求体验证
 */
export class LoginDto {
  /**
   * 邮箱地址
   */
  @ApiProperty({ description: '邮箱地址', example: 'user@example.com' })
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  /**
   * 密码
   */
  @ApiProperty({ description: '密码', example: 'Pass1234' })
  @IsString({ message: '密码必须是字符串' })
  password: string;
}
