// Подключение к базе данных через ORM Sequelize.
// По умолчанию — файл SQLite (ничего устанавливать не нужно),
// если задана переменная DATABASE_URL — PostgreSQL (например, на хостинге).
const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');

function createSequelize() {
  const logging = false;
  if (process.env.NODE_ENV === 'test') {
    return new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging });
  }
  if (process.env.DATABASE_URL) {
    return new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging,
      dialectOptions: process.env.DATABASE_SSL === 'false' ? {} : { ssl: { require: true, rejectUnauthorized: false } },
    });
  }
  const dir = path.join(__dirname, '..', 'data');
  fs.mkdirSync(dir, { recursive: true });
  return new Sequelize({ dialect: 'sqlite', storage: path.join(dir, 'volchonok.sqlite'), logging });
}

module.exports = createSequelize();
