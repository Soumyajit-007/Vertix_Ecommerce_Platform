const Joi = require('joi');

module.exports = {
  create: Joi.object({
    title: Joi.string().trim().min(3).max(160).required(),
    description: Joi.string().trim().min(10).max(10000).required(),
    price: Joi.number().min(0).precision(2).required(),
    categoryId: Joi.string().uuid().allow('', null),
    tags: Joi.string().allow(''),
    compatibleSoftware: Joi.string().allow(''),
    license: Joi.string().valid('STANDARD', 'EXTENDED', 'EDITORIAL').default('STANDARD'),
    version: Joi.string().trim().max(32).default('1.0.0'),
  }),
  update: Joi.object({
    title: Joi.string().trim().min(3).max(160),
    description: Joi.string().trim().min(10).max(10000),
    price: Joi.number().min(0).precision(2),
    categoryId: Joi.string().uuid().allow('', null),
    tags: Joi.string().allow(''),
    compatibleSoftware: Joi.string().allow(''),
    license: Joi.string().valid('STANDARD', 'EXTENDED', 'EDITORIAL'),
    version: Joi.string().trim().max(32),
  }).min(1),
  status: Joi.object({ status: Joi.string().valid('DRAFT', 'PUBLISHED', 'ARCHIVED').required() }),
};
