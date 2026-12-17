require('dotenv').config();

const config = {
  isVercel: process.env.VERCEL === '1',
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTokenTtl: process.env.JWT_ACCESS_TTL || '15m',
  refreshTokenTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS) || 30,
  cookieSameSite: (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase(),
};

function validateEnvironment() {
  if (!['development', 'test', 'production'].includes(config.nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  const missing = ['DB_NAME', 'DB_USER', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']
    .filter((key) => !process.env[key]);

  if (!process.env.DB_PASSWORD && config.nodeEnv === 'production') {
    missing.push('DB_PASSWORD');
  }

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  for (const [name, secret] of [
    ['JWT_ACCESS_SECRET', config.jwtAccessSecret],
    ['JWT_REFRESH_SECRET', config.jwtRefreshSecret],
  ]) {
    if (secret.length < 32) {
      throw new Error(`${name} must contain at least 32 characters`);
    }
  }

  if (config.jwtAccessSecret === config.jwtRefreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }

  if (config.nodeEnv === 'production'
    && [config.jwtAccessSecret, config.jwtRefreshSecret].some((secret) => /local-development|change-before-deploy/i.test(secret))) {
    throw new Error('Production JWT secrets must not use the sample development values');
  }

  if (!Number.isInteger(config.refreshTokenTtlDays)
    || config.refreshTokenTtlDays < 1
    || config.refreshTokenTtlDays > 365) {
    throw new Error('JWT_REFRESH_TTL_DAYS must be an integer between 1 and 365');
  }

  if (!['lax', 'strict', 'none'].includes(config.cookieSameSite)) {
    throw new Error('COOKIE_SAME_SITE must be lax, strict, or none');
  }

  if (config.cookieSameSite === 'none' && config.nodeEnv !== 'production') {
    throw new Error('COOKIE_SAME_SITE=none requires HTTPS and is only allowed in production');
  }
}

module.exports = { ...config, validateEnvironment };
