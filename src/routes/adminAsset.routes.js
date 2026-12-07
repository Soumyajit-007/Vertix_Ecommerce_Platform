const express = require('express');
const controller = require('../controllers/adminAsset.controller');
const authenticate = require('../middlewares/authenticate');
const authorizeRoles = require('../middlewares/authorizeRoles');
const uploadAssetFiles = require('../middlewares/uploadAssetFiles');
const validate = require('../middlewares/validate');
const assetSchema = require('../validators/asset.validator');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(authenticate, authorizeRoles('ADMIN'));
router.post('/', uploadAssetFiles, validate(assetSchema.create), asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));
router.patch('/:id', validate(assetSchema.update), asyncHandler(controller.update));
router.patch('/:id/status', validate(assetSchema.status), asyncHandler(controller.setStatus));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;
