// Тесты REST API (node:test + supertest). Запуск: npm test
process.env.NODE_ENV = 'test';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { sequelize, Product, Category } = require('../src/models');
const seed = require('../src/seed/seed');
const createApp = require('../src/app');

let app;
let agent; // авторизованный сотрудник

before(async () => {
  await sequelize.sync({ force: true });
  await seed();
  app = createApp();
  agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username: 'ivanov', password: 'volchonok123' }).expect(200);
});

test('каталог доступен без входа, есть 10+ записей', async () => {
  const res = await request(app).get('/api/products').expect(200);
  assert.ok(res.body.total >= 10);
  assert.equal(res.body.items.length, 24);
});

test('поиск без учёта регистра', async () => {
  const res = await request(app).get('/api/products').query({ q: 'мяч' }).expect(200);
  assert.ok(res.body.total >= 8);
});

test('фильтр по цене и сортировка', async () => {
  const res = await request(app).get('/api/products').query({ min: 10, max: 20, sort: '-price', limit: 60 }).expect(200);
  const prices = res.body.items.map((p) => p.price);
  assert.ok(prices.every((p) => p >= 10 && p <= 20));
  assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
});

test('фильтр по разделу включает подкатегории', async () => {
  const toys = await Category.findOne({ where: { slug: 'toys' } });
  const res = await request(app).get('/api/products').query({ category: toys.id, limit: 60 }).expect(200);
  assert.ok(res.body.total >= 25);
});

test('без авторизации нельзя изменять данные и видеть поставщиков и продажи', async () => {
  await request(app).post('/api/products').send({ name: 'x' }).expect(401);
  await request(app).get('/api/suppliers').expect(401);
  await request(app).get('/api/sales').expect(401);
});

test('регистрация с проверкой пароля', async () => {
  const bad = await request(app).post('/api/auth/register').send({ username: 'new_user', password: '123', password2: '321' }).expect(400);
  assert.ok(bad.body.errors.password);
  assert.ok(bad.body.errors.password2);
  const ok = await request(app).post('/api/auth/register')
    .send({ username: 'new_user', password: 'secret123', password2: 'secret123', email: 'n@u.by' }).expect(201);
  assert.ok(ok.headers['set-cookie'].some((c) => c.startsWith('volchonok_token=')));
});

test('неверный пароль', async () => {
  await request(app).post('/api/auth/login').send({ username: 'ivanov', password: 'wrong' }).expect(401);
});

test('CRUD товара авторизованным пользователем', async () => {
  const cat = await Category.findOne({ where: { slug: 'balls' } });
  const created = await agent.post('/api/products')
    .send({ article: 'TST-001', name: 'Тестовый мяч', price: 9.99, stock: 5, categoryId: cat.id }).expect(201);
  const { id } = created.body;
  const updated = await agent.put(`/api/products/${id}`).send({ price: 12.5 }).expect(200);
  assert.equal(updated.body.price, 12.5);
  await agent.delete(`/api/products/${id}`).expect(200);
  await request(app).get(`/api/products/${id}`).expect(404);
});

test('серверная валидация товара', async () => {
  const res = await agent.post('/api/products').send({ article: 'bad', name: 'A', price: -1, stock: -3, categoryId: 1 }).expect(400);
  assert.ok(res.body.errors.article);
  assert.ok(res.body.errors.price);
});

test('валидация телефона поставщика', async () => {
  const res = await agent.post('/api/suppliers').send({ name: 'Тест', address: 'г. Минск, ул. 1', phone: '123' }).expect(400);
  assert.ok(res.body.errors.phone);
  await agent.post('/api/suppliers').send({ name: 'Тест', address: 'г. Минск, ул. 1', phone: '+375 (29) 123-45-67' }).expect(201);
});

test('продажа уменьшает остаток и видна только своему сотруднику', async () => {
  const product = await Product.findOne({ where: { article: 'BAL-001' } });
  const before = product.stock;
  await agent.post('/api/sales').send({ customer: 'Покупатель', items: [{ productId: product.id, quantity: 2 }] }).expect(201);
  await product.reload();
  assert.equal(product.stock, before - 2);
  const mine = await agent.get('/api/sales').expect(200);
  assert.ok(mine.body.every((s) => s.employee.username === 'ivanov'));
  const tooMuch = await agent.post('/api/sales').send({ customer: 'Покупатель', items: [{ productId: product.id, quantity: 99999 }] }).expect(400);
  assert.ok(tooMuch.body.errors.items);
});

test('удалять категории может только администратор', async () => {
  await agent.delete('/api/categories/1').expect(403);
});
