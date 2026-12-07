const express = require('express');
const authRoutes = require('./auth.routes');
const adminAssetRoutes = require('./adminAsset.routes');
const catalogRoutes = require('./catalog.routes');
const categoryRoutes = require('./category.routes');
const commerceRoutes = require('./commerce.routes');
const asyncHandler = require('../utils/asyncHandler');
const { sequelize } = require('../models');
const logger = require('../utils/logger');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ data: { status: 'ok', service: 'vertix-api' } });
});

router.get('/ready', asyncHandler(async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({ data: { status: 'ready', database: 'connected' } });
  } catch (error) {
    logger.warn('Readiness check failed', { requestId: req.id, error: error.message });
    return res.status(503).json({ error: { code: 'NOT_READY', message: 'Database is unavailable', requestId: req.id } });
  }
}));

router.use(catalogRoutes);
router.use('/auth', authRoutes);
router.use('/admin/categories', categoryRoutes);
router.use('/admin/assets', adminAssetRoutes);
router.use('/', commerceRoutes);

module.exports = router;
