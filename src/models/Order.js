const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  orderNumber: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  paymentStatus: { type: DataTypes.ENUM('DEMO_PAID'), allowNull: false, defaultValue: 'DEMO_PAID' },
  status: { type: DataTypes.ENUM('COMPLETED'), allowNull: false, defaultValue: 'COMPLETED' },
}, { tableName: 'orders', indexes: [{ fields: ['user_id'] }] });
