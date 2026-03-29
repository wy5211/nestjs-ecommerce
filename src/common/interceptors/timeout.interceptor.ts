import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

/**
 * 超时拦截器
 *
 * 使用 RxJS 的 timeout 操作符限制请求处理时间。
 * 当请求处理超过指定时间后，抛出 RequestTimeoutException (408)。
 *
 * 默认超时时间为 10 秒（10000ms），可在实例化时自定义。
 *
 * 使用方式（在 main.ts 中全局注册）：
 * app.useGlobalInterceptors(new TimeoutInterceptor(10000));
 */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  /** 超时时间（毫秒） */
  private readonly timeoutMs: number;

  constructor(timeoutMs: number = 10000) {
    this.timeoutMs = timeoutMs;
  }

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      timeout(this.timeoutMs),
      catchError((err: unknown) => {
        if (err instanceof TimeoutError) {
          return throwError(
            () =>
              new RequestTimeoutException(
                `请求处理超时，超过 ${this.timeoutMs}ms 限制`,
              ),
          );
        }
        return throwError(() => err);
      }),
    );
  }
}
