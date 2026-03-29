import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * 全局 HTTP 异常过滤器
 *
 * 拦截所有 HttpException 类型的异常，统一返回如下格式的错误响应：
 * {
 *   "success": false,
 *   "statusCode": 404,
 *   "errorCode": "NOT_FOUND",
 *   "message": "资源不存在",
 *   "timestamp": "2026-03-29T12:00:00.000Z",
 *   "path": "/api/v1/products/123"
 * }
 *
 * 使用方式（在 main.ts 中全局注册）：
 * app.useGlobalFilters(new HttpExceptionFilter());
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const statusCode = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // 解析错误消息
    let message = '服务器内部错误';
    let errorCode = 'INTERNAL_ERROR';

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (typeof exceptionResponse === 'object') {
      const resp = exceptionResponse as Record<string, unknown>;
      // class-validator 验证错误返回的是数组
      if (Array.isArray(resp.message)) {
        message = resp.message.join('; ');
        errorCode = 'VALIDATION_ERROR';
      } else if (typeof resp.message === 'string') {
        message = resp.message;
      }
      // 如果异常响应中包含 errorCode
      if (resp.errorCode && typeof resp.errorCode === 'string') {
        errorCode = resp.errorCode;
      } else {
        errorCode = this.getErrorCodeFromStatus(statusCode);
      }
    }

    // 记录错误日志
    this.logger.error(
      `${request.method} ${request.url} - ${statusCode} - ${message}`,
      exception.stack,
    );

    // 返回统一格式的错误响应
    response.status(statusCode).json({
      success: false,
      statusCode,
      errorCode,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  /**
   * 根据 HTTP 状态码映射默认的错误代码
   */
  private getErrorCodeFromStatus(status: number): string {
    const errorMap: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
      [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
      [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
      [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
      [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
      [HttpStatus.CONFLICT]: 'CONFLICT',
      [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
      [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
      [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
      [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
    };
    return errorMap[status] || 'UNKNOWN_ERROR';
  }
}
