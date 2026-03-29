import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Prisma 错误接口
 *
 * 描述 Prisma Client 抛出的错误结构。
 * Prisma 错误包含 code（如 'P2002'）、meta 等字段。
 */
interface PrismaError extends Error {
  code: string;
  meta?: Record<string, unknown>;
}

/**
 * 全局 Prisma 异常过滤器
 *
 * 拦截 Prisma 抛出的数据库异常，将其转换为用户友好的 HTTP 错误响应。
 * 处理常见的 Prisma 错误代码：
 *
 * - P2002: 唯一约束冲突（重复数据）
 * - P2025: 记录未找到
 * - P2003: 外键约束失败
 * - P2014: 关联违规
 * - P2000: 值超出列范围
 *
 * 使用方式（在 main.ts 中全局注册）：
 * app.useGlobalFilters(new PrismaExceptionFilter());
 */
@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    // 只处理 Prisma 相关的错误，其他错误直接抛出
    if (!this.isPrismaError(exception)) {
      throw exception;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const prismaError = exception as PrismaError;

    const { statusCode, errorCode, message } = this.mapPrismaError(prismaError);

    // 记录错误日志
    this.logger.error(
      `${request.method} ${request.url} - Prisma ${prismaError.code} - ${message}`,
      exception instanceof Error ? exception.stack : undefined,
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
   * 判断是否为 Prisma 错误
   */
  private isPrismaError(error: unknown): boolean {
    return (
      error instanceof Error &&
      'code' in error &&
      typeof (error as PrismaError).code === 'string' &&
      (error as PrismaError).code.startsWith('P')
    );
  }

  /**
   * 将 Prisma 错误代码映射为 HTTP 状态码和用户友好的消息
   */
  private mapPrismaError(error: PrismaError): {
    statusCode: number;
    errorCode: string;
    message: string;
  } {
    switch (error.code) {
      case 'P2002': {
        // 唯一约束冲突
        const target = (error.meta?.target as string[]) || ['未知字段'];
        const fields = target.join(', ');
        return {
          statusCode: HttpStatus.CONFLICT,
          errorCode: 'DUPLICATE_ENTRY',
          message: `${fields} 的值已存在，请使用其他值`,
        };
      }

      case 'P2025': {
        // 记录未找到
        return {
          statusCode: HttpStatus.NOT_FOUND,
          errorCode: 'RECORD_NOT_FOUND',
          message: '请求的资源不存在',
        };
      }

      case 'P2003': {
        // 外键约束失败
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'FOREIGN_KEY_CONSTRAINT',
          message: '关联的资源不存在，请检查输入的关联 ID',
        };
      }

      case 'P2014': {
        // 关联违规
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'RELATION_VIOLATION',
          message: '操作违反了关联约束',
        };
      }

      case 'P2000': {
        // 值超出列范围
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'VALUE_OUT_OF_RANGE',
          message: '提供的值超出允许的范围',
        };
      }

      case 'P2001': {
        // 记录在关联中不存在
        return {
          statusCode: HttpStatus.NOT_FOUND,
          errorCode: 'RECORD_NOT_FOUND',
          message: '关联的记录不存在',
        };
      }

      case 'P2012': {
        // 缺少必需值
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'MISSING_REQUIRED_VALUE',
          message: '缺少必需的字段值',
        };
      }

      case 'P2021': {
        // 表不存在
        return {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          errorCode: 'TABLE_NOT_FOUND',
          message: '数据库表不存在，请联系管理员',
        };
      }

      case 'P2024': {
        // 连接超时
        return {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          errorCode: 'DATABASE_TIMEOUT',
          message: '数据库连接超时，请稍后重试',
        };
      }

      default: {
        // 未识别的 Prisma 错误
        this.logger.warn(`未处理的 Prisma 错误代码: ${error.code}`);
        return {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          errorCode: 'DATABASE_ERROR',
          message: '数据库操作失败，请稍后重试',
        };
      }
    }
  }
}
