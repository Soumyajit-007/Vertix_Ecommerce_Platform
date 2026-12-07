const jwt = require('jsonwebtoken');
const config = require('../config/app');
const { User } = require('../models');
const AppError = require('../utils/AppError');

module.exports = async function authenticate(req, res, next) {
  const match = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return next(new AppError('A valid access token is required', 401, 'UNAUTHENTICATED'));

  try {
    const payload = jwt.verify(match[1], config.jwtAccessSecret, {
      algorithms: ['HS256'], issuer: 'vertix-api', audience: 'vertix-api',
    });
    if (payload.type !== 'access' || !payload.sub) throw new Error('Unexpected token claims');
    const user = await User.findByPk(payload.sub);
    if (!user || !user.isActive) throw new AppError('Account is unavailable', 401, 'UNAUTHENTICATED');
    req.user = user;
    req.auth = { userId: user.id, role: user.role };
    return next();
  } catch (error) {
    return next(error instanceof AppError
      ? error
      : new AppError('Access token is invalid or expired', 401, 'INVALID_ACCESS_TOKEN'));
  }
};
