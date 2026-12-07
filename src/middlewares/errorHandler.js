const { UniqueConstraintError, ValidationError } = require('sequelize');
const logger = require('../utils/logger');
const AppError = require('../utils/AppError');

module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let normalized = error;
  if (error instanceof UniqueConstraintError) {
    normalized = new AppError('A record with these details already exists', 409, 'CONFLICT');
  } else if (error instanceof ValidationError) {
    normalized = new AppError('The submitted data is invalid', 400, 'VALIDATION_ERROR');
  } else if (error.type === 'entity.too.large') {
    normalized = new AppError('Request body is too large', 413, 'PAYLOAD_TOO_LARGE');
  } else if (error.status === 413) {
    normalized = new AppError('Request body is too large', 413, 'PAYLOAD_TOO_LARGE');
  } else if (error instanceof SyntaxError && error.status === 400 && Object.hasOwn(error, 'body')) {
    normalized = new AppError('Request body contains invalid JSON', 400, 'INVALID_JSON');
  } else if (!(error instanceof AppError)) {
    normalized = new AppError('An unexpected error occurred', 500, 'INTERNAL_SERVER_ERROR');
  }

  if (normalized.statusCode >= 500) {
    logger.error('Request failed', {
      requestId: req.id,
      method: req.method,
      path: req.path,
      error: error.stack || error.message,
    });
  }

  return res.status(normalized.statusCode).json({
    error: {
      code: normalized.code,
      message: normalized.statusCode >= 500 ? 'An unexpected error occurred' : normalized.message,
      ...(normalized.details ? { details: normalized.details } : {}),
      requestId: req.id,
    },
  });
};
