/**
 * 配置工厂函数
 *
 * 从 process.env 中读取环境变量并返回结构化的配置对象。
 * 所有配置项都有合理的默认值，敏感配置（数据库URL、JWT密钥）必须通过 .env 文件提供。
 */
export default () => ({
  // 应用配置
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // 数据库配置
  database: {
    url: process.env.DATABASE_URL || '',
  },

  // JWT 配置
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || '',
    refreshSecret: process.env.JWT_REFRESH_SECRET || '',
    accessExpiration: process.env.JWT_ACCESS_EXPIRATION || '15m',
    refreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',
  },

  // Redis 配置
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  // 文件上传配置
  upload: {
    maxSize: parseInt(process.env.UPLOAD_MAX_SIZE || '5242880', 10), // 默认 5MB
    allowedMimeTypes: (
      process.env.UPLOAD_ALLOWED_TYPES ||
      'image/jpeg,image/png,image/gif,image/webp'
    ).split(','),
  },

  // 分页默认值
  pagination: {
    defaultPage: 1,
    defaultLimit: 10,
    maxLimit: 100,
  },
});
