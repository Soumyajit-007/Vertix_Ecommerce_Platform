const commerceService = require('../services/commerce.service');

async function getCart(req, res) {
  return res.status(200).json({ data: await commerceService.getCart(req.auth.userId) });
}
async function addCartItem(req, res) {
  return res.status(201).json({ data: await commerceService.addCartItem(req.auth.userId, req.body.assetId) });
}
async function removeCartItem(req, res) {
  return res.status(200).json({ data: await commerceService.removeCartItem(req.auth.userId, req.params.assetId) });
}
async function clearCart(req, res) {
  await commerceService.clearCart(req.auth.userId);
  return res.status(204).end();
}
async function getWishlist(req, res) {
  return res.status(200).json({ data: { items: await commerceService.getWishlist(req.auth.userId) } });
}
async function addWishlistItem(req, res) {
  const items = await commerceService.addWishlistItem(req.auth.userId, req.body.assetId);
  return res.status(201).json({ data: { items } });
}
async function removeWishlistItem(req, res) {
  const items = await commerceService.removeWishlistItem(req.auth.userId, req.params.assetId);
  return res.status(200).json({ data: { items } });
}
async function checkout(req, res) {
  const order = await commerceService.checkout(req.auth.userId);
  return res.status(201).json({ data: { order, paymentMode: 'DEMO' } });
}
async function listOrders(req, res) {
  return res.status(200).json({ data: { orders: await commerceService.listOrders(req.auth.userId) } });
}
async function getOrder(req, res) {
  return res.status(200).json({ data: { order: await commerceService.getOrder(req.auth.userId, req.params.id) } });
}
async function getLibrary(req, res) {
  return res.status(200).json({ data: { items: await commerceService.getLibrary(req.auth.userId) } });
}
async function download(req, res) {
  return res.status(200).json({ data: await commerceService.createDownloadLink(req.auth.userId, req.params.assetId) });
}

module.exports = {
  getCart, addCartItem, removeCartItem, clearCart,
  getWishlist, addWishlistItem, removeWishlistItem,
  checkout, listOrders, getOrder, getLibrary, download,
};
