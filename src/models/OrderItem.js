const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('OrderItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, allowNull: false },
  assetId: { type: DataTypes.UUID, allowNull: false },
  assetTitle: { type: DataTypes.STRING(160), allowNull: false },
  assetSlug: { type: DataTypes.STRING(190), allowNull: false },
  license: { type: DataTypes.STRING(40), allowNull: false },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
}, { tableName: 'order_items' });
