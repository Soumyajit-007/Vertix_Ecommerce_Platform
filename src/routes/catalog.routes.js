const express = require('express');
const controller = require('../controllers/catalog.controller');
const validate = require('../middlewares/validate');
const schema = require('../validators/catalog.validator');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.get('/categories', asyncHandler(controller.listCategories));
router.get('/assets', validate(schema.query, 'query'), asyncHandler(controller.listAssets));
router.get('/assets/:slug', asyncHandler(controller.getAsset));

module.exports = router;
