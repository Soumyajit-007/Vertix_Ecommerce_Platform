const multer = require('multer');
const path = require('path');
const AppError = require('../utils/AppError');

const modelExtensions = new Set(['blend', 'dae', 'fbx', 'glb', 'gltf', 'obj', 'ply', 'stl', 'usd', 'usdz', 'zip']);
const previewExtensions = new Set(['jpg', 'jpeg', 'png', 'webp']);
const maxModelBytes = Number(process.env.MAX_ASSET_FILE_BYTES) || 100 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxModelBytes, files: 2, fields: 8, parts: 10 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname).slice(1).toLowerCase();
    const accepted = file.fieldname === 'modelFile'
      ? modelExtensions.has(extension)
      : file.fieldname === 'previewImage' && previewExtensions.has(extension);
    if (!accepted) return callback(new AppError('Unsupported 3D model or preview image format', 400, 'UNSUPPORTED_FILE_TYPE'));
    return callback(null, true);
  },
}).fields([
  { name: 'modelFile', maxCount: 1 },
  { name: 'previewImage', maxCount: 1 },
]);

module.exports = function uploadAssetFiles(req, res, next) {
  upload(req, res, (error) => {
    if (!error) {
      if (!req.files?.modelFile?.[0] || !req.files?.previewImage?.[0]) {
        return next(new AppError('Both modelFile and previewImage files are required', 400, 'FILES_REQUIRED'));
      }
      if (req.files.previewImage[0].size > 5 * 1024 * 1024) {
        return next(new AppError('Preview images must be 5 MB or smaller', 413, 'FILE_TOO_LARGE'));
      }
      return next();
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError('Uploaded file exceeds the configured size limit', 413, 'FILE_TOO_LARGE'));
    }
    return next(error);
  });
};
