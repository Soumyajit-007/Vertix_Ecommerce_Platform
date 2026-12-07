const Joi = require('joi');

module.exports = {
  create: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().max(500).allow('', null),
  }),
  update: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    description: Joi.string().trim().max(500).allow('', null),
    isActive: Joi.boolean(),
  }).min(1),
};
