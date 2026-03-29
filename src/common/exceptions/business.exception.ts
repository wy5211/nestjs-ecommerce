import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 业务错误代码枚举
 *
 * 定义系统中所有可能的业务错误代码。
 * 命名规则：模块_操作_错误类型
 */
export enum ErrorCodes {
  // ==================== 通用错误 (1xxx) ====================
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // ==================== 认证相关 (2xxx) ====================
  AUTH_INVALID_CREDENTIALS = 'AUTH_INVALID_CREDENTIALS',
  AUTH_TOKEN_EXPIRED = 'AUTH_TOKEN_EXPIRED',
  AUTH_TOKEN_INVALID = 'AUTH_TOKEN_INVALID',
  AUTH_REFRESH_TOKEN_INVALID = 'AUTH_REFRESH_TOKEN_INVALID',
  AUTH_ACCOUNT_DISABLED = 'AUTH_ACCOUNT_DISABLED',
  AUTH_ACCOUNT_LOCKED = 'AUTH_ACCOUNT_LOCKED',
  AUTH_PASSWORD_MISMATCH = 'AUTH_PASSWORD_MISMATCH',
  AUTH_PASSWORD_EXPIRED = 'AUTH_PASSWORD_EXPIRED',

  // ==================== 用户相关 (3xxx) ====================
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  USER_EMAIL_EXISTS = 'USER_EMAIL_EXISTS',
  USER_PHONE_EXISTS = 'USER_PHONE_EXISTS',
  USER_ROLE_INVALID = 'USER_ROLE_INVALID',

  // ==================== 商品相关 (4xxx) ====================
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  PRODUCT_OUT_OF_STOCK = 'PRODUCT_OUT_OF_STOCK',
  PRODUCT_SKU_EXISTS = 'PRODUCT_SKU_EXISTS',
  PRODUCT_CATEGORY_NOT_FOUND = 'PRODUCT_CATEGORY_NOT_FOUND',

  // ==================== 订单相关 (5xxx) ====================
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  ORDER_STATUS_INVALID = 'ORDER_STATUS_INVALID',
  ORDER_CANNOT_CANCEL = 'ORDER_CANNOT_CANCEL',
  ORDER_INSUFFICIENT_STOCK = 'ORDER_INSUFFICIENT_STOCK',

  // ==================== 文件相关 (6xxx) ====================
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  FILE_TYPE_NOT_ALLOWED = 'FILE_TYPE_NOT_ALLOWED',
  FILE_SIZE_EXCEEDED = 'FILE_SIZE_EXCEEDED',
  FILE_UPLOAD_FAILED = 'FILE_UPLOAD_FAILED',
}

/**
 * 业务异常类
 *
 * 用于抛出带有明确业务含义的异常。
 * 配合 HttpExceptionFilter 使用，返回统一格式的错误响应。
 *
 * @example
 * throw new BusinessException(ErrorCodes.PRODUCT_NOT_FOUND, '商品不存在');
 * throw new BusinessException(ErrorCodes.PRODUCT_OUT_OF_STOCK, '商品库存不足', HttpStatus.BAD_REQUEST);
 */
export class BusinessException extends HttpException {
  /** 业务错误代码 */
  readonly errorCode: ErrorCodes;

  /** 额外数据（可选，用于前端展示） */
  readonly details?: Record<string, unknown>;

  constructor(
    errorCode: ErrorCodes,
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    details?: Record<string, unknown>,
  ) {
    super(
      {
        statusCode,
        errorCode,
        message,
        details,
      },
      statusCode,
    );
    this.errorCode = errorCode;
    this.details = details;
  }
}
