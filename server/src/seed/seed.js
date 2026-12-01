// Начальное наполнение базы: каталог из контрольной работы, поставщики,
// поставки, сотрудники и продажи. Выполняется, только если база пустая.
const catalog = require('./catalog.json');
const { sequelize, User, Category, Product, Supplier, Supply, Sale, SaleItem } = require('../models');

const SUPPLIERS = [
  ['АнималТрейд', 'г. Минск, пр. Независимости, 100', '+375 (29) 333-44-55', 'animaltrade@mail.ru'],
  ['ЗооОпт', 'г. Минск, ул. Промышленная, 15', '+375 (29) 111-22-33', 'zooopt@mail.ru'],
  ['ПетСервис', 'г. Минск, Логойский тракт, 22', '+375 (29) 222-33-44', 'petservice@mail.ru'],
  ['Лапа-Импорт', 'г. Брест, ул. Московская, 210', '+375 (33) 456-78-90', 'lapa@import.by'],
  ['КормоБаза', 'г. Гродно, ул. Горького, 91', '+375 (44) 765-43-21', 'kormobaza@gmail.com'],
  ['Мурлыка', 'г. Витебск, пр. Строителей, 7', '+375 (25) 654-32-10', 'murlyka@tut.by'],
  ['АкваМир', 'г. Гомель, ул. Советская, 120', '+375 (29) 987-65-43', 'aquamir@mail.ru'],
  ['ЗооТех', 'г. Могилёв, ул. Первомайская, 44', '+375 (33) 210-98-76', 'zootech@gmail.com'],
];

const CUSTOMERS = ['Анна К.', 'Сергей М.', 'Ольга П.', 'Максим Д.', 'Екатерина В.', 'Дмитрий Л.',
  'Наталья С.', 'Юлия Т.', 'Игорь Н.', 'Мария Р.', 'Павел Г.', 'Светлана Ж.'];

// Детерминированный «случайный» генератор, чтобы данные были одинаковыми при каждом запуске
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

async function seed({ force = false } = {}) {
  if (!force && (await Product.count()) > 0) return false;

  await sequelize.transaction(async (t) => {
    const bySlug = {};
    for (const c of catalog.top) {
      bySlug[c.slug] = await Category.create(c, { transaction: t });
    }
    for (const [i, c] of catalog.sub.entries()) {
      bySlug[c.slug] = await Category.create(
        { name: c.name, slug: c.slug, order: i, parentId: bySlug[c.parent].id }, { transaction: t });
    }

    const products = [];
    for (const p of catalog.products) {
      products.push(await Product.create(
        { article: p.article, name: p.name, description: p.description, price: p.price, stock: p.stock,
          image: p.image, categoryId: bySlug[p.category].id },
        { transaction: t }));
    }

    const suppliers = [];
    for (const [name, address, phone, email] of SUPPLIERS) {
      suppliers.push(await Supplier.create({ name, address, phone, email }, { transaction: t }));
    }

    const rand = rng(42);
    const supplies = [];
    for (const p of products) {
      const n = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) {
        const s = suppliers[Math.floor(rand() * suppliers.length)];
        const month = 1 + Math.floor(rand() * 11);
        const day = 1 + Math.floor(rand() * 27);
        supplies.push({
          productId: p.id, supplierId: s.id, quantity: 10 + Math.floor(rand() * 90),
          price: Math.round(p.price * (0.55 + rand() * 0.2) * 100) / 100,
          date: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        });
      }
    }
    await Supply.bulkCreate(supplies, { transaction: t });

    const admin = User.build({ username: 'admin', fullName: 'Администратор', email: 'admin@volchonok.by', role: 'admin' });
    await admin.setPassword(process.env.ADMIN_PASSWORD || 'admin12345');
    await admin.save({ transaction: t });
    const employees = [];
    for (const [username, fullName] of [['ivanov', 'Иван Иванов'], ['petrova', 'Мария Петрова']]) {
      const u = User.build({ username, fullName, email: `${username}@volchonok.by`, role: 'employee' });
      await u.setPassword('volchonok123');
      await u.save({ transaction: t });
      employees.push(u);
    }

    for (let i = 0; i < 14; i++) {
      const employee = employees[i % employees.length];
      const date = new Date(Date.UTC(2026, 9 + Math.floor(i / 7), 1 + ((i * 5) % 27), 7 + (i % 9), (i * 13) % 60));
      const sale = await Sale.create({ customer: CUSTOMERS[i % CUSTOMERS.length], date, employeeId: employee.id },
        { transaction: t });
      const count = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < count; k++) {
        const p = products[Math.floor(rand() * products.length)];
        await SaleItem.create({ saleId: sale.id, productId: p.id, quantity: 1 + Math.floor(rand() * 3), price: p.price },
          { transaction: t });
      }
    }
  });
  return true;
}

module.exports = seed;
