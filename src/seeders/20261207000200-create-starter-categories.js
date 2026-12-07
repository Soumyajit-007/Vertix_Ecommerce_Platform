'use strict';

const { Category } = require('../models');

const starterCategories = [
  { name: 'Characters', slug: 'characters', description: 'People, creatures, and character components.' },
  { name: 'Environments', slug: 'environments', description: 'Scenes, architecture, and environment kits.' },
  { name: 'Props and Objects', slug: 'props-and-objects', description: 'Standalone models and modular object sets.' },
  { name: 'Materials and Textures', slug: 'materials-and-textures', description: 'Materials, textures, and surface assets.' },
  { name: 'Vehicles', slug: 'vehicles', description: 'Land, air, and space vehicles.' },
];

module.exports = {
  async up() {
    for (const category of starterCategories) {
      await Category.findOrCreate({ where: { slug: category.slug }, defaults: category });
    }
  },

  async down() {
    await Category.destroy({ where: { slug: starterCategories.map(({ slug }) => slug) } });
  },
};
