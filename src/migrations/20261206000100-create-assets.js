'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('assets', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      title: { type: Sequelize.STRING(160), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      status: {
        type: Sequelize.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      format: { type: Sequelize.STRING(12), allowNull: false },
      original_file_name: { type: Sequelize.STRING(255), allowNull: false },
      file_size: { type: Sequelize.BIGINT, allowNull: false },
      source_public_id: { type: Sequelize.STRING(500), allowNull: false, unique: true },
      preview_url: { type: Sequelize.STRING(2048), allowNull: false },
      preview_public_id: { type: Sequelize.STRING(500), allowNull: false, unique: true },
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('assets', ['status'], { name: 'assets_status' });
    await queryInterface.addIndex('assets', ['uploaded_by'], { name: 'assets_uploaded_by' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('assets');
  },
};
