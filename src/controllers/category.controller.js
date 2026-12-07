const categoryService = require('../services/category.service');

async function list(req, res) {
  return res.status(200).json({ data: { categories: await categoryService.listAllCategories() } });
}
async function create(req, res) {
  return res.status(201).json({ data: { category: await categoryService.createCategory(req.body) } });
}
async function update(req, res) {
  return res.status(200).json({ data: { category: await categoryService.updateCategory(req.params.id, req.body) } });
}
async function remove(req, res) {
  await categoryService.deleteCategory(req.params.id);
  return res.status(204).end();
}

module.exports = { list, create, update, remove };
