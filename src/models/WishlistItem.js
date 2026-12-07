const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('WishlistItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  assetId: { type: DataTypes.UUID, allowNull: false },
}, {
  tableName: 'wishlist_items',
  indexes: [{ unique: true, fields: ['user_id', 'asset_id'] }],
});
