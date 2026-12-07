const AppError = require('../utils/AppError');

module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.auth || !allowedRoles.includes(req.auth.role)) {
    return next(new AppError('You do not have permission to access this resource', 403, 'FORBIDDEN'));
  }
  return next();
};
