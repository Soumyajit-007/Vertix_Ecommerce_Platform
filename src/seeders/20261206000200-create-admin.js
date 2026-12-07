'use strict';

const bcrypt = require('bcrypt');
const { User } = require('../models');

module.exports = {
  async up() {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
      throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, and ADMIN_PASSWORD before seeding an admin');
    }
    if (Buffer.byteLength(ADMIN_PASSWORD, 'utf8') < 12 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
      throw new Error('ADMIN_PASSWORD must be between 12 and 72 UTF-8 bytes');
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.unscoped().findOne({ where: { email } });
    if (existing) {
      if (existing.role !== 'ADMIN') throw new Error('ADMIN_EMAIL already belongs to a non-admin account');
      return;
    }

    await User.create({
      name: ADMIN_NAME.trim(),
      email,
      phone: ADMIN_PHONE.trim(),
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: 'ADMIN',
      isActive: true,
    });
  },

  async down() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (email) await User.destroy({ where: { email, role: 'ADMIN' } });
  },
};
