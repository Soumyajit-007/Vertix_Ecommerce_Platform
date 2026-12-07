const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Asset = sequelize.define('Asset', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  slug: { type: DataTypes.STRING(190), allowNull: false, unique: true },
  title: { type: DataTypes.STRING(160), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  status: {
    type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'),
    allowNull: false,
    defaultValue: 'DRAFT',
  },
  categoryId: { type: DataTypes.UUID, allowNull: true },
  tags: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
  compatibleSoftware: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
  license: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'STANDARD' },
  version: { type: DataTypes.STRING(32), allowNull: false, defaultValue: '1.0.0' },
  format: { type: DataTypes.STRING(12), allowNull: false },
  originalFileName: { type: DataTypes.STRING(255), allowNull: false },
  fileSize: { type: DataTypes.BIGINT, allowNull: false },
  sourcePublicId: { type: DataTypes.STRING(500), allowNull: false, unique: true },
  previewUrl: { type: DataTypes.STRING(2048), allowNull: false },
  previewPublicId: { type: DataTypes.STRING(500), allowNull: false, unique: true },
  previewModelUrl: { type: DataTypes.STRING(2048), allowNull: true },
  previewModelPublicId: { type: DataTypes.STRING(500), allowNull: true, unique: true },
  uploadedBy: { type: DataTypes.UUID, allowNull: false },
}, {
  tableName: 'assets',
  indexes: [{ fields: ['status'] }, { fields: ['uploaded_by'] }, { fields: ['category_id'] }],
});

module.exports = Asset;
