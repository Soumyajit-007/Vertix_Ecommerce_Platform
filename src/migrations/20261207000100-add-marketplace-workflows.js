'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const assets = await queryInterface.describeTable('assets');
    if (!assets.slug) await queryInterface.addColumn('assets', 'slug', { type: Sequelize.STRING(190), allowNull: true });
    if (!assets.category_id) await queryInterface.addColumn('assets', 'category_id', { type: Sequelize.UUID, allowNull: true });
    if (!assets.tags) await queryInterface.addColumn('assets', 'tags', { type: Sequelize.JSON, allowNull: true });
    if (!assets.compatible_software) await queryInterface.addColumn('assets', 'compatible_software', { type: Sequelize.JSON, allowNull: true });
    if (!assets.license) await queryInterface.addColumn('assets', 'license', { type: Sequelize.STRING(40), allowNull: true });
    if (!assets.version) await queryInterface.addColumn('assets', 'version', { type: Sequelize.STRING(32), allowNull: true });

    await queryInterface.sequelize.query("UPDATE assets SET slug = CONCAT('asset-', REPLACE(id, '-', '')) WHERE slug IS NULL OR slug = ''");
    await queryInterface.sequelize.query("UPDATE assets SET tags = JSON_ARRAY(), compatible_software = JSON_ARRAY(), license = 'STANDARD', version = '1.0.0' WHERE tags IS NULL OR compatible_software IS NULL OR license IS NULL OR version IS NULL");
    await queryInterface.changeColumn('assets', 'slug', { type: Sequelize.STRING(190), allowNull: false });
    await queryInterface.changeColumn('assets', 'tags', { type: Sequelize.JSON, allowNull: false });
    await queryInterface.changeColumn('assets', 'compatible_software', { type: Sequelize.JSON, allowNull: false });
    await queryInterface.changeColumn('assets', 'license', { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'STANDARD' });
    await queryInterface.changeColumn('assets', 'version', { type: Sequelize.STRING(32), allowNull: false, defaultValue: '1.0.0' });

    await queryInterface.createTable('categories', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addConstraint('assets', {
      fields: ['category_id'], type: 'foreign key', name: 'assets_category_fk',
      references: { table: 'categories', field: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL',
    });
    await queryInterface.addIndex('assets', ['slug'], { unique: true, name: 'assets_slug_unique' });
    await queryInterface.addIndex('assets', ['category_id'], { name: 'assets_category_id' });
    await queryInterface.addIndex('assets', ['price'], { name: 'assets_price' });

    await queryInterface.createTable('carts', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.UUID, allowNull: false, unique: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.createTable('cart_items', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      cart_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'carts', key: 'id' }, onDelete: 'CASCADE' },
      asset_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'assets', key: 'id' }, onDelete: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('cart_items', ['cart_id', 'asset_id'], { unique: true, name: 'cart_items_asset_unique' });

    await queryInterface.createTable('wishlist_items', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      asset_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'assets', key: 'id' }, onDelete: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('wishlist_items', ['user_id', 'asset_id'], { unique: true, name: 'wishlist_user_asset_unique' });

    await queryInterface.createTable('orders', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      order_number: { type: Sequelize.STRING(32), allowNull: false, unique: true },
      subtotal: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      total: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      payment_status: { type: Sequelize.ENUM('DEMO_PAID'), allowNull: false, defaultValue: 'DEMO_PAID' },
      status: { type: Sequelize.ENUM('COMPLETED'), allowNull: false, defaultValue: 'COMPLETED' },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.createTable('order_items', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      order_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'orders', key: 'id' }, onDelete: 'CASCADE' },
      asset_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'assets', key: 'id' }, onDelete: 'RESTRICT' },
      asset_title: { type: Sequelize.STRING(160), allowNull: false },
      asset_slug: { type: Sequelize.STRING(190), allowNull: false },
      license: { type: Sequelize.STRING(40), allowNull: false },
      unit_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.createTable('asset_entitlements', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      asset_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'assets', key: 'id' }, onDelete: 'RESTRICT' },
      order_item_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'order_items', key: 'id' }, onDelete: 'RESTRICT' },
      license: { type: Sequelize.STRING(40), allowNull: false },
      granted_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false }, updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('asset_entitlements', ['user_id', 'asset_id'], { unique: true, name: 'entitlement_user_asset_unique' });
    await queryInterface.addIndex('orders', ['user_id', 'created_at'], { name: 'orders_user_created' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('asset_entitlements');
    await queryInterface.dropTable('order_items');
    await queryInterface.dropTable('orders');
    await queryInterface.dropTable('wishlist_items');
    await queryInterface.dropTable('cart_items');
    await queryInterface.dropTable('carts');
    await queryInterface.removeConstraint('assets', 'assets_category_fk');
    await queryInterface.removeIndex('assets', 'assets_price');
    await queryInterface.removeIndex('assets', 'assets_category_id');
    await queryInterface.removeIndex('assets', 'assets_slug_unique');
    for (const column of ['version', 'license', 'compatible_software', 'tags', 'category_id', 'slug']) {
      await queryInterface.removeColumn('assets', column);
    }
    await queryInterface.dropTable('categories');
  },
};
