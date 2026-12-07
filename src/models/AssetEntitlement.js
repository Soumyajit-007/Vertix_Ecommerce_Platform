const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('AssetEntitlement', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  assetId: { type: DataTypes.UUID, allowNull: false },
  orderItemId: { type: DataTypes.UUID, allowNull: false },
  license: { type: DataTypes.STRING(40), allowNull: false },
  grantedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'asset_entitlements',
  indexes: [{ unique: true, fields: ['user_id', 'asset_id'] }],
});
