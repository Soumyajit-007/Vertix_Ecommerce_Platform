const express = require('express');
const controller = require('../controllers/category.controller');
const authenticate = require('../middlewares/authenticate');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validate = require('../middlewares/validate');
const schema = require('../validators/category.validator');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(authenticate, authorizeRoles('ADMIN'));
router.get('/', asyncHandler(controller.list));
router.post('/', validate(schema.create), asyncHandler(controller.create));
router.patch('/:id', validate(schema.update), asyncHandler(controller.update));
router.delete('/:id', asyncHandler(controller.remove));
module.exports = router;
