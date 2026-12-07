const Joi = require('joi');

const email = Joi.string().trim().lowercase().email().max(254).required();
const passwordByteLimit = (value, helpers) => Buffer.byteLength(value, 'utf8') <= 72
  ? value
  : helpers.error('string.maxBytes');
const passwordMessages = { 'string.maxBytes': 'Password must be at most 72 UTF-8 bytes' };

module.exports = {
  register: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email,
    password: Joi.string().min(12).max(72).custom(passwordByteLimit).messages(passwordMessages).required(),
    phone: Joi.string().trim().pattern(/^\+?[0-9]{10,15}$/).required(),
  }),
  login: Joi.object({
    email,
    password: Joi.string().min(1).max(72).custom(passwordByteLimit).messages(passwordMessages).required(),
  }),
};
