const express = require('express');
const passport = require('passport');
const { User } = require('../models');
const { signIn, signOut, providers } = require('../auth');

const router = express.Router();
const CLIENT_URL = () => process.env.CLIENT_URL || '';

// Регистрация по логину и паролю
router.post('/register', async (req, res, next) => {
  try {
    const { username, password, password2, email, fullName } = req.body || {};
    const errors = {};
    if (!password || password.length < 8) errors.password = 'Пароль не короче 8 символов';
    else if (!/\d/.test(password) || !/[A-Za-zА-Яа-я]/.test(password)) errors.password = 'Пароль должен содержать буквы и цифры';
    if (password !== password2) errors.password2 = 'Пароли не совпадают';
    if (!username) errors.username = 'Укажите логин';
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const user = User.build({ username: String(username).trim(), email: email || null, fullName: fullName || null, role: 'employee' });
    await user.setPassword(password);
    await user.save();
    signIn(res, user);
    return res.status(201).json({ user: user.toPublic() });
  } catch (e) {
    return next(e);
  }
});

// Вход по логину и паролю
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ errors: { username: 'Введите логин и пароль' } });
    const user = await User.findOne({ where: { username: String(username).trim() } });
    if (!user || !(await user.checkPassword(password))) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    signIn(res, user);
    return res.json({ user: user.toPublic() });
  } catch (e) {
    return next(e);
  }
});

router.post('/logout', (req, res) => {
  signOut(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user ? req.user.toPublic() : null, providers });
});

// Вход через Google и Facebook (OAuth 2.0)
function socialRoutes(name, scope) {
  router.get(`/${name}`, (req, res, next) => {
    if (!providers[name]) return res.status(503).json({ error: `Вход через ${name} не настроен на сервере` });
    return passport.authenticate(name, { scope, session: false })(req, res, next);
  });
  router.get(`/${name}/callback`, (req, res, next) => {
    passport.authenticate(name, { session: false }, (err, user) => {
      if (err || !user) return res.redirect(`${CLIENT_URL()}/login?error=${name}`);
      signIn(res, user);
      return res.redirect(`${CLIENT_URL()}/cabinet`);
    })(req, res, next);
  });
}
socialRoutes('google', ['profile', 'email']);
socialRoutes('facebook', ['email']);

module.exports = router;
