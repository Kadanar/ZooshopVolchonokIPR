// Модели предметной области «Зоомагазин» (вариант 4):
// Пользователь, Категория, Товар, Поставщик, Поставка, Продажа, Позиция продажи.
// Используются встроенные валидаторы Sequelize и подходящие типы данных.
const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('./db');

const PHONE_RE = /^\+375 \((25|29|33|44)\) \d{3}-\d{2}-\d{2}$/;

const User = sequelize.define('User', {
  username: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: { msg: 'Пользователь с таким логином уже существует' },
    validate: {
      len: { args: [3, 30], msg: 'Логин: от 3 до 30 символов' },
      is: { args: /^[A-Za-z0-9_.]+$/, msg: 'Логин: латинские буквы, цифры, _ и .' },
    },
  },
  email: {
    type: DataTypes.STRING(120),
    allowNull: true,
    validate: { isEmail: { msg: 'Некорректный email' } },
  },
  fullName: { type: DataTypes.STRING(100), allowNull: true },
  passwordHash: { type: DataTypes.STRING, allowNull: true },
  role: {
    type: DataTypes.ENUM('admin', 'employee', 'user'),
    allowNull: false,
    defaultValue: 'employee',
    validate: { isIn: { args: [['admin', 'employee', 'user']], msg: 'Неизвестная роль' } },
  },
  provider: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'local' },
  providerId: { type: DataTypes.STRING(100), allowNull: true },
  timezone: { type: DataTypes.STRING(60), allowNull: true },
});

User.prototype.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};
User.prototype.checkPassword = function checkPassword(password) {
  return this.passwordHash ? bcrypt.compare(password, this.passwordHash) : Promise.resolve(false);
};
User.prototype.toPublic = function toPublic() {
  const { id, username, email, fullName, role, provider, createdAt } = this;
  return { id, username, email, fullName, role, provider, createdAt };
};

const Category = sequelize.define('Category', {
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { notEmpty: { msg: 'Название категории обязательно' }, len: { args: [2, 100], msg: 'Название: от 2 до 100 символов' } },
  },
  slug: { type: DataTypes.STRING(60), allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
});
Category.hasMany(Category, { as: 'children', foreignKey: 'parentId' });
Category.belongsTo(Category, { as: 'parent', foreignKey: 'parentId' });

const Product = sequelize.define('Product', {
  article: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: { msg: 'Товар с таким артикулом уже есть' },
    validate: { is: { args: /^[A-Z]{2,4}-\d{3}$/, msg: 'Артикул в формате ABC-123' } },
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false,
    validate: { len: { args: [2, 200], msg: 'Название: от 2 до 200 символов' } },
  },
  description: { type: DataTypes.TEXT, allowNull: true, validate: { len: { args: [0, 2000], msg: 'Описание не длиннее 2000 символов' } } },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: { isDecimal: { msg: 'Цена должна быть числом' }, min: { args: [0.01], msg: 'Цена должна быть больше 0' }, max: { args: [100000], msg: 'Слишком большая цена' } },
    get() { const v = this.getDataValue('price'); return v === null ? null : Number(v); },
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { isInt: { msg: 'Остаток — целое число' }, min: { args: [0], msg: 'Остаток не может быть отрицательным' } },
  },
  image: { type: DataTypes.STRING(300), allowNull: true },
});
Category.hasMany(Product, { as: 'products', foreignKey: 'categoryId' });
Product.belongsTo(Category, { as: 'category', foreignKey: 'categoryId' });

const Supplier = sequelize.define('Supplier', {
  name: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: { msg: 'Поставщик с таким названием уже есть' },
    validate: { len: { args: [2, 150], msg: 'Название: от 2 до 150 символов' } },
  },
  address: { type: DataTypes.STRING(250), allowNull: false, validate: { len: { args: [5, 250], msg: 'Адрес: от 5 до 250 символов' } } },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: { is: { args: PHONE_RE, msg: 'Телефон в формате +375 (29) 123-45-67' } },
  },
  email: { type: DataTypes.STRING(120), allowNull: true, validate: { isEmail: { msg: 'Некорректный email' } } },
});

// Поставка: факт закупки товара у поставщика (дата, количество, цена поставки)
const Supply = sequelize.define('Supply', {
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: { args: [1], msg: 'Количество не меньше 1' } } },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: { min: { args: [0.01], msg: 'Цена поставки больше 0' } },
    get() { return Number(this.getDataValue('price')); },
  },
  date: { type: DataTypes.DATEONLY, allowNull: false, validate: { isDate: { msg: 'Некорректная дата' } } },
});
Product.hasMany(Supply, { as: 'supplies', foreignKey: 'productId', onDelete: 'CASCADE' });
Supply.belongsTo(Product, { as: 'product', foreignKey: 'productId' });
Supplier.hasMany(Supply, { as: 'supplies', foreignKey: 'supplierId', onDelete: 'CASCADE' });
Supply.belongsTo(Supplier, { as: 'supplier', foreignKey: 'supplierId' });

// Продажа и её позиции
const Sale = sequelize.define('Sale', {
  customer: { type: DataTypes.STRING(100), allowNull: false, validate: { len: { args: [2, 100], msg: 'Имя покупателя: от 2 до 100 символов' } } },
  date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
});
User.hasMany(Sale, { as: 'sales', foreignKey: 'employeeId' });
Sale.belongsTo(User, { as: 'employee', foreignKey: 'employeeId' });

const SaleItem = sequelize.define('SaleItem', {
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: { args: [1], msg: 'Количество не меньше 1' } } },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: { min: { args: [0.01], msg: 'Цена больше 0' } },
    get() { return Number(this.getDataValue('price')); },
  },
});
Sale.hasMany(SaleItem, { as: 'items', foreignKey: 'saleId', onDelete: 'CASCADE' });
SaleItem.belongsTo(Sale, { foreignKey: 'saleId' });
Product.hasMany(SaleItem, { as: 'saleItems', foreignKey: 'productId' });
SaleItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });

module.exports = { sequelize, User, Category, Product, Supplier, Supply, Sale, SaleItem, PHONE_RE };
