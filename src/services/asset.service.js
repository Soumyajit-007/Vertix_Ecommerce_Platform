const crypto = require('crypto');
const path = require('path');
const { Readable } = require('stream');
const { Op } = require('sequelize');
const { sequelize, Asset, Category, OrderItem } = require('../models');
const { requireCloudinary } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

function uploadBuffer(buffer, options) {
  const cloudinary = requireCloudinary();
  return new Promise((resolve, reject) => {
    const destination = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(new AppError('Cloudinary upload failed', 502, 'STORAGE_UPLOAD_FAILED'));
      return resolve(result);
    });
    Readable.from([buffer]).pipe(destination);
  });
}

async function removeCloudAsset(publicId, resourceType, deliveryType) {
  const cloudinary = requireCloudinary();
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: deliveryType,
    invalidate: true,
  });
}

async function createAsset(input, files, uploadedBy) {
  const cloudinary = requireCloudinary();
  const modelFile = files.modelFile[0];
  const previewImage = files.previewImage[0];
  const previewModelFile = files.previewModelFile?.[0];
  const extension = path.extname(modelFile.originalname).slice(1).toLowerCase();
  const assetId = crypto.randomUUID();
  const safeName = path.basename(modelFile.originalname, path.extname(modelFile.originalname))
    .replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'asset';
  const slugBase = input.title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 150) || '3d-asset';
  const slug = `${slugBase}-${assetId.slice(0, 8)}`;
  let source;
  let preview;
  let previewModel;

  try {
    source = await uploadBuffer(modelFile.buffer, {
      resource_type: 'raw',
      type: 'authenticated',
      folder: 'vertix/assets',
      public_id: `${assetId}/${safeName}.${extension}`,
      overwrite: false,
    });
    preview = await uploadBuffer(previewImage.buffer, {
      resource_type: 'image',
      type: 'upload',
      folder: 'vertix/previews',
      public_id: assetId,
      overwrite: false,
    });
    if (previewModelFile) {
      previewModel = await uploadBuffer(previewModelFile.buffer, {
        resource_type: 'raw',
        type: 'upload',
        folder: 'vertix/model-previews',
        public_id: `${assetId}/preview.glb`,
        overwrite: false,
      });
    }

    const asset = await Asset.create({
      id: assetId,
      slug,
      title: input.title,
      description: input.description,
      price: input.price,
      status: 'DRAFT',
      categoryId: input.categoryId || null,
      tags: parseList(input.tags),
      compatibleSoftware: parseList(input.compatibleSoftware),
      license: input.license || 'STANDARD',
      version: input.version || '1.0.0',
      format: extension,
      originalFileName: modelFile.originalname.slice(0, 255),
      fileSize: modelFile.size,
      sourcePublicId: source.public_id,
      previewUrl: preview.secure_url,
      previewPublicId: preview.public_id,
      previewModelUrl: previewModel?.secure_url || null,
      previewModelPublicId: previewModel?.public_id || null,
      uploadedBy,
    });
    return asset;
  } catch (error) {
    if (preview?.public_id) {
      await cloudinary.uploader.destroy(preview.public_id, { resource_type: 'image' }).catch(() => {});
    }
    if (previewModel?.public_id) {
      await cloudinary.uploader.destroy(previewModel.public_id, { resource_type: 'raw', type: 'upload' }).catch(() => {});
    }
    if (source?.public_id) {
      await cloudinary.uploader.destroy(source.public_id, { resource_type: 'raw', type: 'authenticated' }).catch(() => {});
    }
    throw error;
  }
}

async function listAssets() {
  return Asset.findAll({
    include: [{ model: Category, as: 'category', required: false, attributes: ['id', 'name', 'slug'] }],
    order: [['createdAt', 'DESC']],
  });
}

function parseList(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  return String(value).split(',').map((item) => item.trim()).filter(Boolean).slice(0, 20);
}

async function updateAsset(id, input) {
  const asset = await Asset.findByPk(id);
  if (!asset) throw new AppError('Asset not found', 404, 'ASSET_NOT_FOUND');
  if (input.categoryId) {
    const category = await Category.findByPk(input.categoryId);
    if (!category) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }
  for (const field of ['title', 'description', 'price', 'categoryId', 'license', 'version']) {
    if (input[field] !== undefined) asset[field] = field === 'categoryId' && input[field] === '' ? null : input[field];
  }
  if (input.tags !== undefined) asset.tags = parseList(input.tags);
  if (input.compatibleSoftware !== undefined) asset.compatibleSoftware = parseList(input.compatibleSoftware);
  await asset.save();
  return asset;
}

async function setAssetStatus(id, status) {
  const asset = await Asset.findByPk(id);
  if (!asset) throw new AppError('Asset not found', 404, 'ASSET_NOT_FOUND');
  asset.status = status;
  await asset.save();
  return asset;
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

async function browseAssets(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(query.limit, 10) || 12));
  const where = { status: 'PUBLISHED' };
  const search = String(query.search || '').trim().slice(0, 100);
  if (search) {
    const like = `%${escapeLike(search)}%`;
    where[Op.or] = [
      { title: { [Op.like]: like } },
      { description: { [Op.like]: like } },
      { format: { [Op.like]: like } },
    ];
  }
  if (query.format) where.format = String(query.format).toLowerCase();
  if (query.minPrice !== undefined) where.price = { ...(where.price || {}), [Op.gte]: query.minPrice };
  if (query.maxPrice !== undefined) where.price = { ...(where.price || {}), [Op.lte]: query.maxPrice };
  if (query.tag) {
    where[Op.and] = [sequelize.where(
      sequelize.fn('JSON_CONTAINS', sequelize.col('tags'), JSON.stringify(String(query.tag).slice(0, 40))),
      1,
    )];
  }

  const include = [];
  if (query.category) {
    include.push({ model: Category, as: 'category', where: { slug: query.category, isActive: true }, required: true });
  } else {
    include.push({ model: Category, as: 'category', required: false, attributes: ['id', 'name', 'slug'] });
  }
  const orderBy = {
    newest: [['createdAt', 'DESC']],
    oldest: [['createdAt', 'ASC']],
    price_asc: [['price', 'ASC']],
    price_desc: [['price', 'DESC']],
  }[query.sort] || [['createdAt', 'DESC']];

  const result = await Asset.findAndCountAll({
    where,
    include,
    attributes: { exclude: ['sourcePublicId', 'previewPublicId', 'previewModelPublicId', 'originalFileName', 'fileSize', 'uploadedBy'] },
    order: orderBy,
    limit,
    offset: (page - 1) * limit,
    distinct: true,
  });
  return {
    assets: result.rows,
    meta: { page, limit, total: result.count, totalPages: Math.ceil(result.count / limit) },
  };
}

async function getPublicAsset(slug) {
  const asset = await Asset.findOne({
    where: { slug, status: 'PUBLISHED' },
    attributes: { exclude: ['sourcePublicId', 'previewPublicId', 'previewModelPublicId', 'originalFileName', 'fileSize', 'uploadedBy'] },
    include: [{ model: Category, as: 'category', required: false, attributes: ['id', 'name', 'slug'] }],
  });
  if (!asset) throw new AppError('Asset not found', 404, 'ASSET_NOT_FOUND');
  return asset;
}

async function deleteAsset(id) {
  const asset = await Asset.findByPk(id);
  if (!asset) throw new AppError('Asset not found', 404, 'ASSET_NOT_FOUND');
  if (await OrderItem.count({ where: { assetId: id } })) {
    throw new AppError('Purchased assets cannot be deleted. Archive the listing instead.', 409, 'ASSET_HAS_ORDERS');
  }

  await removeCloudAsset(asset.sourcePublicId, 'raw', 'authenticated');
  await removeCloudAsset(asset.previewPublicId, 'image', 'upload');
  if (asset.previewModelPublicId) {
    await removeCloudAsset(asset.previewModelPublicId, 'raw', 'upload');
  }
  await asset.destroy();
}

module.exports = {
  createAsset, listAssets, updateAsset, setAssetStatus, browseAssets, getPublicAsset, deleteAsset,
};
