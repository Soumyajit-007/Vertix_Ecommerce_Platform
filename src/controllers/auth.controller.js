const authService = require('../services/auth.service');
const config = require('../config/app');
const AppError = require('../utils/AppError');

const COOKIE_NAME = 'refreshToken';
const COOKIE_PATH = '/api/v1/auth';

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: config.cookieSameSite,
    path: COOKIE_PATH,
  };
}

function setRefreshCookie(res, refreshToken) {
  res.cookie(COOKIE_NAME, refreshToken, {
    ...cookieOptions(),
    maxAge: config.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

function publicUser(user) {
  const result = user.toJSON();
  delete result.passwordHash;
  return result;
}

function requestMetadata(req) {
  return { userAgent: req.get('user-agent'), ipAddress: req.ip };
}

async function register(req, res) {
  const result = await authService.register(req.body, requestMetadata(req));
  setRefreshCookie(res, result.refreshToken);
  return res.status(201).json({
    data: { user: publicUser(result.user), accessToken: result.accessToken },
  });
}

async function login(req, res) {
  const result = await authService.login(req.body, requestMetadata(req));
  setRefreshCookie(res, result.refreshToken);
  return res.status(200).json({
    data: { user: publicUser(result.user), accessToken: result.accessToken },
  });
}

async function refresh(req, res) {
  const currentToken = req.cookies[COOKIE_NAME];
  if (!currentToken) {
    throw new AppError('Refresh token is required', 401, 'INVALID_REFRESH_TOKEN');
  }

  const result = await authService.rotateRefreshToken(currentToken, requestMetadata(req));
  setRefreshCookie(res, result.refreshToken);
  return res.status(200).json({
    data: { user: publicUser(result.user), accessToken: result.accessToken },
  });
}

async function logout(req, res) {
  await authService.logout(req.cookies[COOKIE_NAME]);
  clearRefreshCookie(res);
  return res.status(204).end();
}

async function me(req, res) {
  const user = req.user;
  if (!user || !user.isActive) {
    throw new AppError('User account is unavailable', 401, 'UNAUTHENTICATED');
  }
  return res.status(200).json({ data: { user: publicUser(user) } });
}

module.exports = { register, login, refresh, logout, me };
