import { ConfigValidationSchema } from './types';

const requiredKeys = [
  'NODE_ENV',
  'PORT',
  'DATABASE_URL',
  'REDIS_URL',
  'KAFKA_BROKERS',
  'JWT_PRIVATE_KEY',
  'JWT_PUBLIC_KEY',
  'OTP_SECRET',
  'ALLOWED_ORIGINS',
];

export function validate(config: Record<string, string | undefined>): Record<string, string> {
  const missing = requiredKeys.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (!['development', 'production', 'test'].includes(config.NODE_ENV!)) {
    throw new Error(`NODE_ENV must be one of development, production, test`);
  }

  return config as Record<string, string>;
}
