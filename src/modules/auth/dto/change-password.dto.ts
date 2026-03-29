import { IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 修改密码 DTO
 * 用于 PATCH /auth/change-password 接口的请求体验证
 */
export class ChangePasswordDto {
  /**
   * 旧密码
   */
  @ApiProperty({ description: '旧密码' })
  @IsString({ message: '旧密码必须是字符串' })
  oldPassword: string;

  /**
   * 新密码
   * 最少8位，必须包含大写字母、小写字母和数字
   */
  @ApiProperty({ description: '新密码（至少8位，含大小写字母和数字）' })
  @IsString({ message: '新密码必须是字符串' })
  @MinLength(8, { message: '新密码长度不能少于8位' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: '新密码必须包含大写字母、小写字母和数字',
  })
  newPassword: string;

  /**
   * 确认新密码
   * 必须与 newPassword 一致
   */
  @ApiProperty({ description: '确认新密码' })
  @IsString({ message: '确认密码必须是字符串' })
  confirmPassword: string;
}
