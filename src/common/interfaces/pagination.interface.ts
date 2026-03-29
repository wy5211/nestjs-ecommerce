/**
 * 分页结果接口
 *
 * 定义分页查询返回的标准化数据结构。
 * 包含数据列表和分页元信息。
 *
 * @example
 * const result: PaginatedResult<Product> = {
 *   data: [product1, product2],
 *   meta: { page: 1, limit: 10, total: 50, totalPages: 5, hasNext: true, hasPrev: false },
 * };
 */
export interface PaginatedResult<T> {
  /** 当前页的数据列表 */
  data: T[];

  /** 分页元信息 */
  meta: PaginationMeta;
}

/**
 * 分页元信息接口
 */
export interface PaginationMeta {
  /** 当前页码 */
  page: number;

  /** 每页条数 */
  limit: number;

  /** 总记录数 */
  total: number;

  /** 总页数 */
  totalPages: number;

  /** 是否有下一页 */
  hasNext: boolean;

  /** 是否有上一页 */
  hasPrev: boolean;
}

/**
 * 分页查询参数接口
 *
 * 用于服务层的分页查询方法参数。
 */
export interface PaginationParams {
  /** 页码，从 1 开始 */
  page: number;

  /** 每页条数 */
  limit: number;

  /** 排序字段 */
  sortBy?: string;

  /** 排序方向 */
  sortOrder?: 'asc' | 'desc';
}
