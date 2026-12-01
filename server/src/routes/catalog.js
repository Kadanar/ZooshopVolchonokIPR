// Категории и товары: просмотр, поиск, сортировка и фильтрация доступны всем,
// создание/изменение/удаление — только авторизованным пользователям.
const express = require('express');
const { Op } = require('sequelize');
const { Category, Product, Supply, Supplier } = require('../models');
const { requireAuth, requireAdmin } = require('../auth');

const router = express.Router();

const SORTS = {
  name: [['name', 'ASC']],
  '-name': [['name', 'DESC']],
  price: [['price', 'ASC']],
  '-price': [['price', 'DESC']],
  new: [['createdAt', 'DESC']],
  updated: [['updatedAt', 'DESC']],
};

// ---------- Категории ----------
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: { parentId: null },
      include: [{ model: Category, as: 'children' }],
      order: [['order', 'ASC'], [{ model: Category, as: 'children' }, 'order', 'ASC']],
    });
    const counts = await Product.count({ group: ['categoryId'] });
    const countMap = Object.fromEntries(counts.map((c) => [c.categoryId, Number(c.count)]));
    res.json(categories.map((c) => ({
      ...c.toJSON(),
      children: c.children.map((ch) => ({ ...ch.toJSON(), productCount: countMap[ch.id] || 0 })),
      productCount: c.children.reduce((s, ch) => s + (countMap[ch.id] || 0), countMap[c.id] || 0),
    })));
  } catch (e) { next(e); }
});

router.post('/categories', requireAdmin, async (req, res, next) => {
  try {
    const { name, description, parentId } = req.body || {};
    res.status(201).json(await Category.create({ name, description, parentId: parentId || null }));
  } catch (e) { next(e); }
});

router.delete('/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    const cat = await Category.findByPk(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Категория не найдена' });
    if (await Product.count({ where: { categoryId: cat.id } })) {
      return res.status(409).json({ error: 'В категории есть товары — сначала перенесите их' });
    }
    await cat.destroy();
    return res.json({ ok: true });
  } catch (e) { return next(e); }
});

// ---------- Товары ----------
router.get('/products', async (req, res, next) => {
  try {
    const { q, category, min, max, sort = 'name' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(60, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const where = {};

    if (category) {
      const cat = await Category.findByPk(category, { include: [{ model: Category, as: 'children' }] });
      if (cat) where.categoryId = [cat.id, ...cat.children.map((c) => c.id)];
    }
    if (q && String(q).trim()) {
      // SQLite сравнивает кириллицу с учётом регистра, поэтому проверяем несколько вариантов
      const s = String(q).trim();
      const variants = [...new Set([s, s.toLowerCase(), s[0].toUpperCase() + s.slice(1).toLowerCase()])];
      where[Op.or] = variants.flatMap((v) => [
        { name: { [Op.like]: `%${v}%` } }, { article: { [Op.like]: `%${v}%` } }, { description: { [Op.like]: `%${v}%` } },
      ]);
    }
    const priceCond = {};
    if (min !== undefined && min !== '' && !Number.isNaN(Number(min))) priceCond[Op.gte] = Number(min);
    if (max !== undefined && max !== '' && !Number.isNaN(Number(max))) priceCond[Op.lte] = Number(max);
    if (Object.getOwnPropertySymbols(priceCond).length) where.price = priceCond;

    const { rows, count } = await Product.findAndCountAll({
      where,
      include: [{ model: Category, as: 'category', include: [{ model: Category, as: 'parent' }] }],
      order: SORTS[sort] || SORTS.name,
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });
    res.json({ items: rows, total: count, page, pages: Math.max(1, Math.ceil(count / limit)) });
  } catch (e) { next(e); }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const include = [{ model: Category, as: 'category', include: [{ model: Category, as: 'parent' }] }];
    // поставки и поставщики видны только сотрудникам
    if (req.user) include.push({ model: Supply, as: 'supplies', include: [{ model: Supplier, as: 'supplier' }] });
    const product = await Product.findByPk(req.params.id, { include });
    if (!product) return res.status(404).json({ error: 'Товар не найден' });
    return res.json(product);
  } catch (e) { return next(e); }
});

const PRODUCT_FIELDS = ['article', 'name', 'description', 'price', 'stock', 'image', 'categoryId'];
const pick = (body, fields) => Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

async function checkCategory(categoryId) {
  if (!categoryId) return 'Выберите категорию';
  return (await Category.findByPk(categoryId)) ? null : 'Категория не найдена';
}

router.post('/products', requireAuth, async (req, res, next) => {
  try {
    const data = pick(req.body || {}, PRODUCT_FIELDS);
    const catError = await checkCategory(data.categoryId);
    if (catError) return res.status(400).json({ errors: { categoryId: catError } });
    if (!data.image) data.image = null;
    return res.status(201).json(await Product.create(data));
  } catch (e) { return next(e); }
});

router.put('/products/:id', requireAuth, async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ error: 'Товар не найден' });
    const data = pick(req.body || {}, PRODUCT_FIELDS);
    if (data.categoryId !== undefined) {
      const catError = await checkCategory(data.categoryId);
      if (catError) return res.status(400).json({ errors: { categoryId: catError } });
    }
    await product.update(data);
    return res.json(product);
  } catch (e) { return next(e); }
});

router.delete('/products/:id', requireAuth, async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ error: 'Товар не найден' });
    await product.destroy();
    return res.json({ ok: true });
  } catch (e) { return next(e); }
});

module.exports = router;
