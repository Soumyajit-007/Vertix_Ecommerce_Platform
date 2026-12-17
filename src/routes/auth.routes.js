const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { isVercel } = require('../config/app');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');
const validate = require('../middlewares/validate');
const authSchemas = require('../validators/auth.validator');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const authRateLimit = rateLimit({
  validate: { forwardedHeader: !isVercel },
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(req, res) {
    return res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many authentication requests. Try again later.', requestId: req.id },
    });
  },
});

router.post('/register', authRateLimit, validate(authSchemas.register), asyncHandler(authController.register));
router.post('/login', authRateLimit, validate(authSchemas.login), asyncHandler(authController.login));
router.post('/refresh-token', authRateLimit, asyncHandler(authController.refresh));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', authenticate, asyncHandler(authController.me));

module.exports = router;
