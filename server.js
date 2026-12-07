'use strict';
try { require('fs').readFileSync('.env', 'utf8').split('\n').forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); } catch { /* no .env */ }

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const { q } = require('./db');
const U = require('./lib/util');
const { seed } = require('./seed');

const app = express();
const PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

seed();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (PROD) res.set('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

app.use('/uploads', express.static(path.join(require('./db').DATA_DIR, 'uploads'), { maxAge: PROD ? '7d' : 0 }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: PROD ? '7d' : 0 }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));
app.use(express.json({ limit: '200kb' }));
app.use((req, res, next) => { if (!req.body) req.body = {}; next(); });
app.use(cookieParser());
app.use(U.sessions(PROD));

app.use((req, res, next) => {
  const baseUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const cart = U.buildCart(req.session);
  const user = req.session.userId ? q.get('SELECT id, name, email, phone, is_admin FROM users WHERE id = ?', req.session.userId) : null;
  if (req.session.userId && !user) delete req.session.userId;
  Object.assign(res.locals, {
    siteName: 'CHIGO TECH', layoutAdmin: false, baseUrl, path: req.path, user, cartCount: cart.count, csrf: req.session.csrf,
    money: U.money, effectivePrice: U.effectivePrice, discountPct: U.discountPct, parseJSON: U.parseJSON,
    nav: U.categoryTree().top,
    whatsapp: (process.env.WHATSAPP_NUMBER || '27000000000').replace(/\D/g, ''),
    contact: { email: process.env.CONTACT_EMAIL || 'support@chigotech.co.za', phone: process.env.CONTACT_PHONE || '+27 00 000 0000' },
    flash: req.session.flash || null,
    wishIds: user ? q.all('SELECT product_id FROM wishlist WHERE user_id = ?', user.id).map((r) => r.product_id) : [],
    meta: { title: '', description: '', image: '' },
    freeOver: Number(process.env.FREE_SHIPPING_OVER_RANDS || 1500),
  });
  delete req.session.flash;
  req.cart = cart;
  next();
});

app.use(U.csrfCheck(['/payfast/itn']));
app.use(require('./routes/shop'));
app.use(require('./routes/account'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('error', { title: 'Page not found', message: "We couldn't find the page you were looking for." }));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(err);
  if (res.headersSent) return;
  const wantsJson = req.xhr || (req.get('accept') || '').includes('application/json');
  if (wantsJson) return res.status(500).json({ error: 'Something went wrong' });
  res.status(500).render('error', { title: 'Something went wrong', message: 'Sorry, something went wrong on our side. Please try again.' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`CHIGO TECH running on http://localhost:${PORT}`));
}
module.exports = app;
