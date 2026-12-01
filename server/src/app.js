// Express-приложение: REST API + раздача собранного React-клиента.
const path = require('path');
const fs = require('fs');
const express = require('express');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { ValidationError, UniqueConstraintError } = require('sequelize');
const { attachUser, setupPassport } = require('./auth');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(attachUser);

  const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
  app.use(setupPassport(baseUrl).initialize());

  // Ограничение API: неавторизованным — не более 300 запросов за 15 минут,
  // попыток входа — не более 20 за 15 минут
  const anonLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.ANON_RATE_LIMIT || 300),
    skip: (req) => Boolean(req.user) || process.env.NODE_ENV === 'test',
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Слишком много запросов. Войдите в систему или повторите позже.' },
  });
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skip: () => process.env.NODE_ENV === 'test',
    message: { error: 'Слишком много попыток входа. Повторите через 15 минут.' },
  });
  app.use('/api', anonLimiter);
  app.use('/api/auth/login', loginLimiter);

  app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api', require('./routes/catalog'));
  app.use('/api', require('./routes/business'));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Метод API не найден' }));

  // Ошибки валидации моделей → 400 с текстом по полям
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof UniqueConstraintError || err instanceof ValidationError) {
      const errors = {};
      for (const e of err.errors) errors[e.path] = e.message;
      return res.status(400).json({ errors });
    }
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON' });
    console.error(err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });

  // Собранный клиент (npm run build) и маршрутизация SPA
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  return app;
}

module.exports = createApp;
