require('dotenv').config({ quiet: true });
const { sequelize } = require('./models');
const seed = require('./seed/seed');
const createApp = require('./app');

const PORT = process.env.PORT || 5000;

(async () => {
  await sequelize.sync();
  if (await seed()) console.log('База заполнена демо-данными');
  createApp().listen(PORT, () => console.log(`Сервер «Волчонок» запущен: http://localhost:${PORT}`));
})().catch((e) => {
  console.error('Не удалось запустить сервер:', e);
  process.exit(1);
});
