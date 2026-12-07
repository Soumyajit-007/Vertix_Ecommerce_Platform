const crypto = require('crypto');
const { Op } = require('sequelize');
const { sequelize, Asset, Cart, CartItem, WishlistItem, Order, OrderItem, AssetEntitlement } = require('../models');
const { requireCloudinary } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

async function getOrCreateCart(userId, transaction) {
  const [cart] = await Cart.findOrCreate({ where: { userId }, defaults: { userId }, transaction });
  return cart;
}

async function getCart(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await CartItem.findAll({
    where: { cartId: cart.id },
    include: [{ model: Asset, as: 'asset', attributes: ['id', 'slug', 'title', 'price', 'format', 'previewUrl', 'status'] }],
    order: [['createdAt', 'DESC']],
  });
  const available = items.filter((item) => item.asset?.status === 'PUBLISHED');
  const totalCents = available.reduce((sum, item) => sum + Math.round(Number(item.asset.price) * 100), 0);
  return { items: available, unavailableCount: items.length - available.length, total: (totalCents / 100).toFixed(2) };
}

async function addCartItem(userId, assetId) {
  const asset = await Asset.findOne({ where: { id: assetId, status: 'PUBLISHED' } });
  if (!asset) throw new AppError('Published asset not found', 404, 'ASSET_NOT_FOUND');
  if (await AssetEntitlement.findOne({ where: { userId, assetId } })) {
    throw new AppError('You already own this asset', 409, 'ASSET_ALREADY_OWNED');
  }
  const cart = await getOrCreateCart(userId);
  await CartItem.findOrCreate({ where: { cartId: cart.id, assetId }, defaults: { cartId: cart.id, assetId } });
  return getCart(userId);
}

async function removeCartItem(userId, assetId) {
  const cart = await getOrCreateCart(userId);
  await CartItem.destroy({ where: { cartId: cart.id, assetId } });
  return getCart(userId);
}

async function clearCart(userId) {
  const cart = await getOrCreateCart(userId);
  await CartItem.destroy({ where: { cartId: cart.id } });
}

async function getWishlist(userId) {
  return WishlistItem.findAll({
    where: { userId },
    include: [{ model: Asset, as: 'asset', where: { status: 'PUBLISHED' }, required: true,
      attributes: ['id', 'slug', 'title', 'description', 'price', 'format', 'previewUrl'] }],
    order: [['createdAt', 'DESC']],
  });
}

async function addWishlistItem(userId, assetId) {
  const asset = await Asset.findOne({ where: { id: assetId, status: 'PUBLISHED' } });
  if (!asset) throw new AppError('Published asset not found', 404, 'ASSET_NOT_FOUND');
  await WishlistItem.findOrCreate({ where: { userId, assetId }, defaults: { userId, assetId } });
  return getWishlist(userId);
}

async function removeWishlistItem(userId, assetId) {
  await WishlistItem.destroy({ where: { userId, assetId } });
  return getWishlist(userId);
}

async function checkout(userId) {
  return sequelize.transaction(async (transaction) => {
    const cart = await Cart.findOne({ where: { userId }, transaction, lock: transaction.LOCK.UPDATE });
    if (!cart) throw new AppError('Your cart is empty', 400, 'EMPTY_CART');
    const items = await CartItem.findAll({
      where: { cartId: cart.id }, transaction,
      include: [{ model: Asset, as: 'asset', required: true }],
      lock: transaction.LOCK.UPDATE,
    });
    if (!items.length) throw new AppError('Your cart is empty', 400, 'EMPTY_CART');
    if (items.some((item) => item.asset.status !== 'PUBLISHED')) {
      throw new AppError('Remove unavailable assets before checkout', 409, 'CART_HAS_UNAVAILABLE_ASSETS');
    }
    const assetIds = items.map((item) => item.assetId);
    const owned = await AssetEntitlement.findAll({ where: { userId, assetId: { [Op.in]: assetIds } }, transaction });
    if (owned.length) throw new AppError('Your cart contains assets you already own', 409, 'CART_HAS_OWNED_ASSETS');

    const totalCents = items.reduce((sum, item) => sum + Math.round(Number(item.asset.price) * 100), 0);
    const total = (totalCents / 100).toFixed(2);
    const order = await Order.create({
      userId,
      orderNumber: `VX-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      subtotal: total,
      total,
      paymentStatus: 'DEMO_PAID',
      status: 'COMPLETED',
    }, { transaction });

    for (const item of items) {
      const orderItem = await OrderItem.create({
        orderId: order.id,
        assetId: item.assetId,
        assetTitle: item.asset.title,
        assetSlug: item.asset.slug,
        license: item.asset.license,
        unitPrice: item.asset.price,
      }, { transaction });
      await AssetEntitlement.create({
        userId,
        assetId: item.assetId,
        orderItemId: orderItem.id,
        license: item.asset.license,
      }, { transaction });
    }
    await CartItem.destroy({ where: { cartId: cart.id }, transaction });
    return Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }], transaction });
  });
}

async function listOrders(userId) {
  return Order.findAll({ where: { userId }, include: [{ model: OrderItem, as: 'items' }], order: [['createdAt', 'DESC']] });
}

async function getOrder(userId, id) {
  const order = await Order.findOne({ where: { id, userId }, include: [{ model: OrderItem, as: 'items' }] });
  if (!order) throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  return order;
}

async function getLibrary(userId) {
  return AssetEntitlement.findAll({
    where: { userId },
    include: [{ model: Asset, as: 'asset', required: true, attributes: ['id', 'slug', 'title', 'description', 'format', 'previewUrl', 'version'] }],
    order: [['grantedAt', 'DESC']],
  });
}

async function createDownloadLink(userId, assetId) {
  const entitlement = await AssetEntitlement.findOne({ where: { userId, assetId } });
  if (!entitlement) throw new AppError('You do not own this asset', 403, 'ASSET_NOT_OWNED');
  const asset = await Asset.findByPk(assetId);
  if (!asset) throw new AppError('Asset not found', 404, 'ASSET_NOT_FOUND');
  const cloudinary = requireCloudinary();
  const expiresAt = Math.floor(Date.now() / 1000) + 60;
  const url = cloudinary.utils.private_download_url(asset.sourcePublicId, asset.format, {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: expiresAt,
    attachment: true,
  });
  return { url, expiresAt: new Date(expiresAt * 1000).toISOString() };
}

module.exports = {
  getCart, addCartItem, removeCartItem, clearCart,
  getWishlist, addWishlistItem, removeWishlistItem,
  checkout, listOrders, getOrder, getLibrary, createDownloadLink,
};
