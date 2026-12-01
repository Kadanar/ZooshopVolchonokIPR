// Поставщики, поставки и продажи — только для авторизованных сотрудников (вариант 4:
// «User с регистрацией — сотрудник — видит инфо о продажах и поставщиках, с которыми работает»).
const express = require('express');
const { Op } = require('sequelize');
const { sequelize, Supplier, Supply, Product, Sale, SaleItem, User } = require('../models');
const { requireAuth, requireAdmin } = require('../auth');

const router = express.Router();
router.use(requireAuth);

const SUPPLIER_FIELDS = ['name', 'address', 'phone', 'email'];
const pick = (body, fields) => Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f] === '' ? null : body[f]]));

// ---------- Поставщики ----------
router.get('/suppliers', async (req, res, next) => {
  try {
    const { q, sort = 'name' } = req.query;
    const where = {};
    if (q && String(q).trim()) {
      const s = String(q).trim();
      const variants = [...new Set([s, s.toLowerCase(), s[0].toUpperCase() + s.slice(1).toLowerCase()])];
      where[Op.or] = variants.flatMap((v) => [{ name: { [Op.like]: `%${v}%` } }, { address: { [Op.like]: `%${v}%` } }]);
    }
    const order = { name: [['name', 'ASC']], '-name': [['name', 'DESC']], new: [['createdAt', 'DESC']] }[sort] || [['name', 'ASC']];
    const suppliers = await Supplier.findAll({ where, order });
    const counts = await Supply.count({ group: ['supplierId'] });
    const map = Object.fromEntries(counts.map((c) => [c.supplierId, Number(c.count)]));
    res.json(suppliers.map((s) => ({ ...s.toJSON(), suppliesCount: map[s.id] || 0 })));
  } catch (e) { next(e); }
});

router.get('/suppliers/:id', async (req, res, next) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id, {
      include: [{ model: Supply, as: 'supplies', include: [{ model: Product, as: 'product', attributes: ['id', 'article', 'name', 'price'] }] }],
      order: [[{ model: Supply, as: 'supplies' }, 'date', 'DESC']],
    });
    if (!supplier) return res.status(404).json({ error: 'Поставщик не найден' });
    return res.json(supplier);
  } catch (e) { return next(e); }
});

router.post('/suppliers', async (req, res, next) => {
  try { res.status(201).json(await Supplier.create(pick(req.body || {}, SUPPLIER_FIELDS))); } catch (e) { next(e); }
});

router.put('/suppliers/:id', async (req, res, next) => {
  try {
    const s = await Supplier.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Поставщик не найден' });
    await s.update(pick(req.body || {}, SUPPLIER_FIELDS));
    return res.json(s);
  } catch (e) { return next(e); }
});

router.delete('/suppliers/:id', async (req, res, next) => {
  try {
    const s = await Supplier.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Поставщик не найден' });
    await s.destroy();
    return res.json({ ok: true });
  } catch (e) { return next(e); }
});

// ---------- Поставки (закупка товара у поставщика) ----------
router.post('/supplies', async (req, res, next) => {
  try {
    const { productId, supplierId, quantity, price, date } = req.body || {};
    const product = await Product.findByPk(productId);
    if (!product) return res.status(400).json({ errors: { productId: 'Товар не найден' } });
    if (!(await Supplier.findByPk(supplierId))) return res.status(400).json({ errors: { supplierId: 'Поставщик не найден' } });
    const supply = await sequelize.transaction(async (t) => {
      const created = await Supply.create({ productId, supplierId, quantity, price, date }, { transaction: t });
      await product.increment('stock', { by: Number(quantity), transaction: t });
      return created;
    });
    return res.status(201).json(supply);
  } catch (e) { return next(e); }
});

// ---------- Продажи ----------
function saleTotal(sale) {
  return Math.round(sale.items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
}

router.get('/sales', async (req, res, next) => {
  try {
    // сотрудник видит свои продажи, администратор — все
    const where = req.user.role === 'admin' ? {} : { employeeId: req.user.id };
    const sales = await Sale.findAll({
      where,
      include: [
        { model: SaleItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['id', 'article', 'name'] }] },
        { model: User, as: 'employee', attributes: ['id', 'username', 'fullName'] },
      ],
      order: [['date', req.query.sort === 'old' ? 'ASC' : 'DESC']],
    });
    res.json(sales.map((s) => ({ ...s.toJSON(), total: saleTotal(s) })));
  } catch (e) { next(e); }
});

router.post('/sales', async (req, res, next) => {
  try {
    const { customer, items } = req.body || {};
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ errors: { items: 'Добавьте хотя бы один товар' } });
    const sale = await sequelize.transaction(async (t) => {
      const created = await Sale.create({ customer, employeeId: req.user.id, date: new Date() }, { transaction: t });
      for (const it of items) {
        const product = await Product.findByPk(it.productId, { transaction: t });
        const qty = parseInt(it.quantity, 10);
        if (!product) throw Object.assign(new Error('Товар не найден'), { status: 400, field: 'items' });
        if (!(qty >= 1)) throw Object.assign(new Error('Количество не меньше 1'), { status: 400, field: 'items' });
        if (product.stock < qty) {
          throw Object.assign(new Error(`На складе только ${product.stock} шт. «${product.name}»`), { status: 400, field: 'items' });
        }
        await SaleItem.create({ saleId: created.id, productId: product.id, quantity: qty, price: product.price }, { transaction: t });
        await product.decrement('stock', { by: qty, transaction: t });
      }
      return created;
    });
    const full = await Sale.findByPk(sale.id, { include: [{ model: SaleItem, as: 'items' }] });
    return res.status(201).json({ ...full.toJSON(), total: saleTotal(full) });
  } catch (e) {
    if (e.field) return res.status(e.status).json({ errors: { [e.field]: e.message } });
    return next(e);
  }
});

router.delete('/sales/:id', requireAdmin, async (req, res, next) => {
  try {
    const sale = await Sale.findByPk(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Продажа не найдена' });
    await sale.destroy();
    return res.json({ ok: true });
  } catch (e) { return next(e); }
});

// Сводка для личного кабинета
router.get('/stats', async (req, res, next) => {
  try {
    const where = req.user.role === 'admin' ? {} : { employeeId: req.user.id };
    const sales = await Sale.findAll({ where, include: [{ model: SaleItem, as: 'items' }] });
    const revenue = sales.reduce((s, sale) => s + saleTotal(sale), 0);
    res.json({
      sales: sales.length,
      revenue: Math.round(revenue * 100) / 100,
      products: await Product.count(),
      suppliers: await Supplier.count(),
      lowStock: await Product.count({ where: { stock: { [Op.lt]: 15 } } }),
    });
  } catch (e) { next(e); }
});

module.exports = router;
