const sequelize = require('../config/database');
const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Asset = require('./Asset');
const Category = require('./Category');
const Cart = require('./Cart');
const CartItem = require('./CartItem');
const WishlistItem = require('./WishlistItem');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const AssetEntitlement = require('./AssetEntitlement');

User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Asset, { foreignKey: 'uploadedBy', as: 'uploadedAssets' });
Asset.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });
Category.hasMany(Asset, { foreignKey: 'categoryId', as: 'assets' });
Asset.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
User.hasOne(Cart, { foreignKey: 'userId', as: 'cart', onDelete: 'CASCADE' });
Cart.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Cart.hasMany(CartItem, { foreignKey: 'cartId', as: 'items', onDelete: 'CASCADE' });
CartItem.belongsTo(Cart, { foreignKey: 'cartId', as: 'cart' });
CartItem.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });
User.hasMany(WishlistItem, { foreignKey: 'userId', as: 'wishlistItems', onDelete: 'CASCADE' });
WishlistItem.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
OrderItem.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });
User.hasMany(AssetEntitlement, { foreignKey: 'userId', as: 'entitlements' });
AssetEntitlement.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });
AssetEntitlement.belongsTo(OrderItem, { foreignKey: 'orderItemId', as: 'orderItem' });

module.exports = {
  sequelize, User, RefreshToken, Asset, Category, Cart, CartItem, WishlistItem,
  Order, OrderItem, AssetEntitlement,
};
