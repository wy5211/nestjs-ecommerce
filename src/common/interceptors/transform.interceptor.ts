import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * 响应数据接口
 *
 * 可能是普通数据或带分页信息的数据
 */
interface ResponseData<T> {
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * 响应转换拦截器
 *
 * 将控制器返回的数据统一包装为标准格式：
 * {
 *   "success": true,
 *   "data": { ... },
 *   "timestamp": "2026-03-29T12:00:00.000Z"
 * }
 *
 * 如果控制器返回的是包含 pagination 字段的对象，则额外添加分页信息：
 * {
 *   "success": true,
 *   "data": [ ... ],
 *   "pagination": { "page": 1, "limit": 10, "total": 100, "totalPages": 10 },
 *   "timestamp": "2026-03-29T12:00:00.000Z"
 * }
 *
 * 使用方式（在 main.ts 中全局注册）：
 * app.useGlobalInterceptors(new TransformInterceptor());
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  ResponseData<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ResponseData<T>> {
    return next.handle().pipe(
      map((data) => {
        // 如果返回的数据已经包含 data 和 pagination 字段（分页结果）
        if (
          data &&
          typeof data === 'object' &&
          'pagination' in data &&
          'data' in data
        ) {
          const paginatedData = data as unknown as ResponseData<T>;
          return {
            success: true,
            data: paginatedData.data,
            pagination: paginatedData.pagination,
            timestamp: new Date().toISOString(),
          };
        }

        // 普通数据直接包装
        return {
          success: true,
          data,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
