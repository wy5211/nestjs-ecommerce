import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

/**
 * 日志拦截器
 *
 * 记录每个 HTTP 请求的详细信息，包括：
 * - 请求方法（GET、POST、PUT、DELETE 等）
 * - 请求 URL
 * - 响应状态码
 * - 请求处理耗时（毫秒）
 *
 * 使用方式（在 main.ts 中全局注册）：
 * app.useGlobalInterceptors(new LoggingInterceptor());
 *
 * 日志输出示例：
 * [LoggingInterceptor] GET /api/v1/products -> 200 (45ms)
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url } = request;
    const userAgent = request.get('user-agent') || '';
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context
            .switchToHttp()
            .getResponse<{ statusCode: number }>();
          const { statusCode } = response;
          const duration = Date.now() - startTime;

          this.logger.log(
            `${method} ${url} -> ${statusCode} (${duration}ms) - ${userAgent}`,
          );
        },
        error: (error: unknown) => {
          const duration = Date.now() - startTime;
          const statusCode =
            error instanceof Error && 'status' in error
              ? (error as { status: number }).status
              : 500;
          const message =
            error instanceof Error ? error.message : String(error);
          this.logger.error(
            `${method} ${url} -> ${statusCode} (${duration}ms) - ${message}`,
          );
        },
      }),
    );
  }
}
