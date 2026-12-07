'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const assets = await queryInterface.describeTable('assets');
    if (!assets.preview_model_url) {
      await queryInterface.addColumn('assets', 'preview_model_url', {
        type: Sequelize.STRING(2048),
        allowNull: true,
      });
    }
    if (!assets.preview_model_public_id) {
      await queryInterface.addColumn('assets', 'preview_model_public_id', {
        type: Sequelize.STRING(500),
        allowNull: true,
        unique: true,
      });
    }
  },

  async down(queryInterface) {
    const assets = await queryInterface.describeTable('assets');
    if (assets.preview_model_public_id) await queryInterface.removeColumn('assets', 'preview_model_public_id');
    if (assets.preview_model_url) await queryInterface.removeColumn('assets', 'preview_model_url');
  },
};
