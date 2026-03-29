import { ApiProperty } from '@nestjs/swagger';

/**
 * 统一 API 响应 DTO
 *
 * 所有接口的响应都应使用此 DTO 进行包装，确保前端收到的数据格式一致。
 * 包含 success 标志、实际数据、时间戳以及可选的分页信息。
 *
 * @example
 * // 成功响应（无分页）
 * ApiResponseDto.success({ id: 1, name: '商品A' })
 *
 * // 成功响应（带分页）
 * ApiResponseDto.success(items, { page: 1, limit: 10, total: 100, totalPages: 10 })
 */
export class ApiResponseDto<T> {
  @ApiProperty({ description: '请求是否成功' })
  success: boolean;

  @ApiProperty({ description: '响应数据', required: false })
  data?: T;

  @ApiProperty({ description: '响应时间戳' })
  timestamp: string;

  @ApiProperty({
    description: '分页信息',
    required: false,
    type: Object,
  })
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };

  /**
   * 创建成功响应
   */
  static success<T>(
    data: T,
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    },
  ): ApiResponseDto<T> {
    const response = new ApiResponseDto<T>();
    response.success = true;
    response.data = data;
    response.timestamp = new Date().toISOString();
    if (pagination) {
      response.pagination = pagination;
    }
    return response;
  }

  /**
   * 创建失败响应
   */

  static fail<T = never>(_message: string): ApiResponseDto<T> {
    const response = new ApiResponseDto<T>();
    response.success = false;
    response.timestamp = new Date().toISOString();
    return response;
  }
}
