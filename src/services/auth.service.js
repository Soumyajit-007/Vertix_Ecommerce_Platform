const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { UniqueConstraintError } = require('sequelize');
const config = require('../config/app');
const { sequelize, User, RefreshToken } = require('../models');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const BCRYPT_ROUNDS = 12;
const JWT_ISSUER = 'vertix-api';
const JWT_AUDIENCE = 'vertix-api';
const INVALID_CREDENTIALS = 'Email or password is incorrect';

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createAccessToken(user) {
  return jwt.sign(
    { type: 'access', role: user.role },
    config.jwtAccessSecret,
    {
      algorithm: 'HS256',
      subject: user.id,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: config.accessTokenTtl,
    }
  );
}

async function createSession(user, metadata, transaction) {
  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
  const refreshToken = jwt.sign(
    { type: 'refresh' },
    config.jwtRefreshSecret,
    {
      algorithm: 'HS256',
      subject: user.id,
      jwtid: tokenId,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: `${config.refreshTokenTtlDays}d`,
    }
  );

  await RefreshToken.create({
    id: tokenId,
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
    userAgent: metadata.userAgent?.slice(0, 500) || null,
    ipAddress: metadata.ipAddress || null,
  }, { transaction });

  return {
    accessToken: createAccessToken(user),
    refreshToken,
    refreshTokenId: tokenId,
  };
}

async function register(input, metadata = {}) {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    return await sequelize.transaction(async (transaction) => {
      const user = await User.create({
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: 'CUSTOMER',
      }, { transaction });
      const tokens = await createSession(user, metadata, transaction);
      return { user, ...tokens };
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

async function login({ email, password }, metadata = {}) {
  const user = await User.unscoped().findOne({ where: { email } });
  const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches || !user.isActive) {
    throw new AppError(INVALID_CREDENTIALS, 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await sequelize.transaction((transaction) => createSession(user, metadata, transaction));
  return { user, ...tokens };
}

function verifyRefreshToken(token, options = {}) {
  try {
    const payload = jwt.verify(token, config.jwtRefreshSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      ignoreExpiration: options.ignoreExpiration || false,
    });

    if (payload.type !== 'refresh' || !payload.sub || !payload.jti) {
      throw new Error('Unexpected token claims');
    }
    return payload;
  } catch {
    throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
  }
}

async function rotateRefreshToken(token, metadata = {}) {
  const payload = verifyRefreshToken(token);
  const tokenHash = hashToken(token);

  const rotation = await sequelize.transaction(async (transaction) => {
    const currentToken = await RefreshToken.findOne({
      where: { id: payload.jti, userId: payload.sub },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!currentToken || currentToken.tokenHash !== tokenHash) {
      throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
    }

    if (currentToken.revokedAt) {
      await RefreshToken.update({ revokedAt: new Date() }, {
        where: { userId: payload.sub, revokedAt: null },
        transaction,
      });
      return { reuseDetected: true };
    }

    if (currentToken.expiresAt <= new Date()) {
      throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
    }

    const user = await User.findByPk(payload.sub, { transaction });
    if (!user || !user.isActive) {
      await RefreshToken.update({ revokedAt: new Date() }, {
        where: { userId: payload.sub, revokedAt: null },
        transaction,
      });
      return { unavailable: true };
    }

    const nextTokens = await createSession(user, metadata, transaction);
    currentToken.revokedAt = new Date();
    currentToken.replacedByTokenId = nextTokens.refreshTokenId;
    await currentToken.save({ transaction });
    return { result: { user, ...nextTokens } };
  });

  if (rotation.reuseDetected) {
    logger.warn('Revoked refresh token reuse detected', { userId: payload.sub });
    throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
  }
  if (rotation.unavailable) {
    throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
  }
  return rotation.result;
}

async function logout(token) {
  if (!token) return;

  try {
    const payload = verifyRefreshToken(token, { ignoreExpiration: true });
    const record = await RefreshToken.findOne({ where: { id: payload.jti, userId: payload.sub } });
    if (record && record.tokenHash === hashToken(token) && !record.revokedAt) {
      record.revokedAt = new Date();
      await record.save();
    }
  } catch {
    // Logout remains idempotent; the cookie is cleared even when its token is stale.
  }
}

async function getUserById(id) {
  return User.findByPk(id);
}

module.exports = { register, login, rotateRefreshToken, logout, getUserById };
