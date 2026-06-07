const env = process.env;

module.exports = {
  port: Number(env.PORT || 3003),
  nodeEnv: env.NODE_ENV || 'development',
  jwtSecret: env.JWT_SECRET || 'nexora_local_jwt_secret',
  refreshTokenSecret: env.REFRESH_TOKEN_SECRET || 'nexora_local_refresh_secret',
  jwtExpiresIn: env.JWT_EXPIRES_IN || '15m',
  refreshTokenExpiresIn: env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  databaseUrl: env.DATABASE_URL || 'postgresql://nexora:nexora_secret@localhost:5432/nexora',
  redisUrl: env.REDIS_URL || 'redis://:nexora_redis_secret@localhost:6379',
  kafkaBrokers: (env.KAFKA_BROKERS || 'localhost:9092').split(','),
  allowedOrigins: (env.ALLOWED_ORIGINS || 'http://localhost:3100,http://localhost:3200,http://localhost:3300').split(','),
  rateLimitWindowMs: Number(env.RATE_LIMIT_WINDOW_MS || 60000),
  rateLimitMax: Number(env.RATE_LIMIT_MAX || 120),
  adminEmails: (env.ADMIN_EMAILS || 'admin@nexora.com').split(','),
};
