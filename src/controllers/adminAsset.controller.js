const assetService = require('../services/asset.service');

async function create(req, res) {
  const asset = await assetService.createAsset(req.body, req.files, req.auth.userId);
  return res.status(201).json({ data: { asset } });
}

async function list(req, res) {
  const assets = await assetService.listAssets();
  return res.status(200).json({ data: { assets } });
}

async function remove(req, res) {
  await assetService.deleteAsset(req.params.id);
  return res.status(204).end();
}

async function update(req, res) {
  const asset = await assetService.updateAsset(req.params.id, req.body);
  return res.status(200).json({ data: { asset } });
}

async function setStatus(req, res) {
  const asset = await assetService.setAssetStatus(req.params.id, req.body.status);
  return res.status(200).json({ data: { asset } });
}

module.exports = { create, list, remove, update, setStatus };
