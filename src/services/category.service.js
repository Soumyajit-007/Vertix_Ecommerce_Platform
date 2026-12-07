const crypto = require('crypto');
const { Category, Asset } = require('../models');
const AppError = require('../utils/AppError');

function slugify(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
}

async function listPublicCategories() {
  return Category.findAll({ where: { isActive: true }, attributes: ['id', 'name', 'slug', 'description'], order: [['name', 'ASC']] });
}

async function listAllCategories() {
  return Category.findAll({ order: [['name', 'ASC']] });
}

async function createCategory(input) {
  const base = slugify(input.name) || 'category';
  return Category.create({ ...input, slug: `${base}-${crypto.randomUUID().slice(0, 6)}` });
}

async function updateCategory(id, input) {
  const category = await Category.findByPk(id);
  if (!category) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  if (input.name !== undefined) {
    category.name = input.name;
    category.slug = `${slugify(input.name) || 'category'}-${category.id.slice(0, 6)}`;
  }
  for (const key of ['description', 'isActive']) if (input[key] !== undefined) category[key] = input[key];
  await category.save();
  return category;
}

async function deleteCategory(id) {
  const category = await Category.findByPk(id);
  if (!category) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  await Asset.update({ categoryId: null }, { where: { categoryId: id } });
  await category.destroy();
}

module.exports = { listPublicCategories, listAllCategories, createCategory, updateCategory, deleteCategory };
