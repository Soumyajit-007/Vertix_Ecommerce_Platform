'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('users');
    if (!columns.phone) {
      await queryInterface.addColumn('users', 'phone', {
        type: Sequelize.STRING(16),
        allowNull: true,
      });
    }

    const roleType = String(columns.role.type || '').toUpperCase();
    if (roleType.includes('BUYER') || roleType.includes('SELLER')) {
      await queryInterface.changeColumn('users', 'role', {
        type: Sequelize.ENUM('BUYER', 'SELLER', 'CUSTOMER', 'ADMIN'),
        allowNull: false,
        defaultValue: 'CUSTOMER',
      });
      await queryInterface.sequelize.query("UPDATE users SET role = 'CUSTOMER' WHERE role IN ('BUYER', 'SELLER')");
      await queryInterface.changeColumn('users', 'role', {
        type: Sequelize.ENUM('CUSTOMER', 'ADMIN'),
        allowNull: false,
        defaultValue: 'CUSTOMER',
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('users');
    const roleType = String(columns.role.type || '').toUpperCase();
    if (roleType.includes('CUSTOMER')) {
      await queryInterface.changeColumn('users', 'role', {
        type: Sequelize.ENUM('BUYER', 'SELLER', 'CUSTOMER', 'ADMIN'),
        allowNull: false,
        defaultValue: 'BUYER',
      });
      await queryInterface.sequelize.query("UPDATE users SET role = 'BUYER' WHERE role = 'CUSTOMER'");
      await queryInterface.changeColumn('users', 'role', {
        type: Sequelize.ENUM('BUYER', 'SELLER', 'ADMIN'),
        allowNull: false,
        defaultValue: 'BUYER',
      });
    }
    if (columns.phone) await queryInterface.removeColumn('users', 'phone');
  },
};
