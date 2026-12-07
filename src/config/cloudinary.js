const { v2: cloudinary } = require('cloudinary');
const AppError = require('../utils/AppError');

const credentials = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
};

const isConfigured = Object.values(credentials).every(Boolean);
if (isConfigured) cloudinary.config({ ...credentials, secure: true });

function requireCloudinary() {
  if (!isConfigured) {
    throw new AppError('Cloudinary is not configured. Set its credentials in .env.', 503, 'STORAGE_NOT_CONFIGURED');
  }
  return cloudinary;
}

module.exports = { cloudinary, isConfigured, requireCloudinary };
