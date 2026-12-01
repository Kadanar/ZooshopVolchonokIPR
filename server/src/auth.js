// Аутентификация: JWT в httpOnly-cookie + Passport (Google и Facebook).
const jwt = require('jsonwebtoken');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { Strategy: FacebookStrategy } = require('passport-facebook');
const { User } = require('./models');

const SECRET = process.env.JWT_SECRET || 'dev-secret-volchonok-change-me';
const COOKIE = 'volchonok_token';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function signIn(res, user) {
  const token = jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE,
  });
}

function signOut(res) {
  res.clearCookie(COOKIE);
}

// Определяет текущего пользователя по cookie (не требует входа)
async function attachUser(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = await User.findByPk(payload.id);
  } catch (e) {
    signOut(res);
  }
  return next();
}

// Ограничение API для неавторизованных запросов
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Доступно только администратору' });
  return next();
}

// Пользователь из соцсети: ищем по провайдеру и id, иначе создаём
async function findOrCreateSocial(provider, profile) {
  const providerId = String(profile.id);
  let user = await User.findOne({ where: { provider, providerId } });
  if (!user) {
    const base = (profile.displayName || provider).replace(/[^A-Za-z0-9_.]/g, '').slice(0, 20) || provider;
    let username = `${base}_${providerId.slice(-6)}`.slice(0, 30);
    if (username.length < 3) username = `${provider}_${providerId.slice(-6)}`;
    const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
    user = await User.create({ username, email, fullName: profile.displayName || username, provider, providerId, role: 'employee' });
  }
  return user;
}

const providers = { google: false, facebook: false };

function setupPassport(baseUrl) {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${baseUrl}/api/auth/google/callback`,
    }, (accessToken, refreshToken, profile, done) => {
      findOrCreateSocial('google', profile).then((u) => done(null, u), done);
    }));
    providers.google = true;
  }
  if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
    passport.use(new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL: `${baseUrl}/api/auth/facebook/callback`,
      profileFields: ['id', 'displayName', 'emails'],
    }, (accessToken, refreshToken, profile, done) => {
      findOrCreateSocial('facebook', profile).then((u) => done(null, u), done);
    }));
    providers.facebook = true;
  }
  return passport;
}

module.exports = { signIn, signOut, attachUser, requireAuth, requireAdmin, setupPassport, providers, findOrCreateSocial };
