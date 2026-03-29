/**
 * JWT Access Token Payload 接口
 *
 * 定义 JWT Token 中携带的用户信息。
 * 用于在认证成功后从 token 中解析出用户身份信息。
 */
export interface JwtPayload {
  /** 用户唯一标识 */
  sub: string;

  /** 用户邮箱 */
  email: string;

  /** 用户角色 */
  role: string;

  /** Token 类型，区分 access 和 refresh */
  tokenType: 'access' | 'refresh';

  /** Token 签发时间（Unix 时间戳） */
  iat?: number;

  /** Token 过期时间（Unix 时间戳） */
  exp?: number;
}

/**
 * JWT Refresh Token Payload 接口
 *
 * Refresh Token 的 Payload 较为简单，仅包含用户标识。
 */
export interface JwtRefreshPayload {
  /** 用户唯一标识 */
  sub: string;

  /** Token 类型，固定为 refresh */
  tokenType: 'refresh';

  /** Token 签发时间 */
  iat?: number;

  /** Token 过期时间 */
  exp?: number;
}
