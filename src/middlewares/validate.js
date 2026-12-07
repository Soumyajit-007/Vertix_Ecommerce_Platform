const AppError = require('../utils/AppError');

module.exports = function validate(schema, property = 'body') {
  return function validateRequest(req, res, next) {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      convert: true,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((item) => ({
        field: item.path.join('.'),
        message: item.message,
      }));
      return next(new AppError('Request validation failed', 400, 'VALIDATION_ERROR', details));
    }

    if (property === 'query') req.validatedQuery = value;
    else req[property] = value;
    return next();
  };
};
