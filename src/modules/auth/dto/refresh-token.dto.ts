import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 刷新 Token DTO
 * 用于 POST /auth/refresh 接口的请求体验证
 */
export class RefreshTokenDto {
  /**
   * Refresh Token 字符串
   */
  @ApiProperty({ description: 'Refresh Token' })
  @IsString({ message: 'refreshToken 必须是字符串' })
  @IsNotEmpty({ message: 'refreshToken 不能为空' })
  refreshToken: string;
}
