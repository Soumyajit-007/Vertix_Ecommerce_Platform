const Joi = require('joi');

module.exports = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(48).default(12),
    search: Joi.string().trim().max(100),
    category: Joi.string().trim().max(120),
    format: Joi.string().trim().lowercase().max(12),
    tag: Joi.string().trim().max(40),
    minPrice: Joi.number().min(0),
    maxPrice: Joi.number().min(0),
    sort: Joi.string().valid('newest', 'oldest', 'price_asc', 'price_desc').default('newest'),
  }).custom((value, helpers) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      return helpers.error('any.invalid');
    }
    return value;
  }).messages({ 'any.invalid': 'minPrice cannot be greater than maxPrice' }),
  assetId: Joi.object({ assetId: Joi.string().uuid().required() }),
  id: Joi.object({ id: Joi.string().uuid().required() }),
};
