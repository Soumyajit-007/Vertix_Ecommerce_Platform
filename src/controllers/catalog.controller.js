const assetService = require('../services/asset.service');
const categoryService = require('../services/category.service');

async function listAssets(req, res) {
  const result = await assetService.browseAssets(req.validatedQuery || {});
  return res.status(200).json({ data: result.assets, meta: result.meta });
}

async function getAsset(req, res) {
  const asset = await assetService.getPublicAsset(req.params.slug);
  return res.status(200).json({ data: { asset } });
}

async function listCategories(req, res) {
  const categories = await categoryService.listPublicCategories();
  return res.status(200).json({ data: { categories } });
}

module.exports = { listAssets, getAsset, listCategories };
