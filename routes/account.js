'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { q } = require('../db');
const U = require('../lib/util');

const router = express.Router();
const limiter = U.rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const emailOk = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const meta = (res, title) => { res.locals.meta = { title: `${title} | CHIGO TECH`, description: '', image: '' }; };
const safeNext = (n) => (typeof n === 'string' && /^\/(?!\/)[\w\-/?=&.%]*$/.test(n) ? n : '/account');
const requireUser = (req, res, next) => (res.locals.user ? next() : res.redirect('/account/login?next=' + encodeURIComponent(req.originalUrl)));

router.get('/account/login', (req, res) => {
  if (res.locals.user) return res.redirect('/account');
  meta(res, 'Sign in'); res.render('login', { errors: [], form: {}, next: req.query.next || '' });
});
router.post('/account/login', limiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const u = q.get('SELECT * FROM users WHERE email = ?', email);
  const ok = u && bcrypt.compareSync(String(req.body.password || ''), u.pass_hash);
  if (!ok) { meta(res, 'Sign in'); return res.status(401).render('login', { errors: ['Incorrect email or password.'], form: { email }, next: req.body.next || '' }); }
  req.session.userId = u.id;
  res.redirect(u.is_admin && !req.body.next ? '/admin' : safeNext(req.body.next));
});

router.get('/account/register', (req, res) => { meta(res, 'Create account'); res.render('register', { errors: [], form: {} }); });
router.post('/account/register', limiter, (req, res) => {
  const f = { name: String(req.body.name || '').trim().slice(0, 100), email: String(req.body.email || '').trim().toLowerCase().slice(0, 150), phone: String(req.body.phone || '').trim().slice(0, 30) };
  const pw = String(req.body.password || '');
  const errors = [];
  if (f.name.length < 2) errors.push('Please enter your name.');
  if (!emailOk(f.email)) errors.push('Please enter a valid email address.');
  if (pw.length < 8) errors.push('Password must be at least 8 characters.');
  if (!errors.length && q.get('SELECT id FROM users WHERE email = ?', f.email)) errors.push('An account with that email already exists. Try signing in.');
  if (errors.length) { meta(res, 'Create account'); return res.status(400).render('register', { errors, form: f }); }
  const id = q.run('INSERT INTO users (name, email, phone, pass_hash) VALUES (?,?,?,?)', f.name, f.email, f.phone, bcrypt.hashSync(pw, 12)).lastInsertRowid;
  // claim earlier guest orders placed with this email
  q.run('UPDATE orders SET user_id = ? WHERE user_id IS NULL AND lower(email) = ?', id, f.email);
  req.session.userId = Number(id);
  res.redirect('/account');
});

router.post('/account/logout', (req, res) => { delete req.session.userId; res.redirect('/'); });

router.get('/account', requireUser, (req, res) => {
  meta(res, 'My account');
  const orders = q.all('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', res.locals.user.id);
  res.render('account', { orders, errors: [], saved: req.query.saved === '1' });
});
router.post('/account/profile', requireUser, (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 100), phone = String(req.body.phone || '').trim().slice(0, 30);
  const pw = String(req.body.password || '');
  const errors = [];
  if (name.length < 2) errors.push('Please enter your name.');
  if (pw && pw.length < 8) errors.push('New password must be at least 8 characters.');
  if (errors.length) { meta(res, 'My account'); return res.status(400).render('account', { orders: q.all('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', res.locals.user.id), errors, saved: false }); }
  q.run('UPDATE users SET name = ?, phone = ? WHERE id = ?', name, phone, res.locals.user.id);
  if (pw) q.run('UPDATE users SET pass_hash = ? WHERE id = ?', bcrypt.hashSync(pw, 12), res.locals.user.id);
  res.redirect('/account?saved=1');
});

/* ---------- wishlist ---------- */
router.get('/wishlist', requireUser, (req, res) => {
  meta(res, 'Wishlist');
  const products = q.all(`SELECT p.*, c.name AS category_name FROM wishlist w JOIN products p ON p.id = w.product_id LEFT JOIN categories c ON c.id = p.category_id WHERE w.user_id = ? AND p.active = 1 ORDER BY p.name`, res.locals.user.id);
  res.render('wishlist', { products });
});
router.post('/wishlist/toggle', (req, res) => {
  if (!res.locals.user) return res.status(401).json({ login: '/account/login?next=' + encodeURIComponent(req.get('referer') ? new URL(req.get('referer')).pathname : '/') });
  const pid = parseInt(req.body.productId, 10);
  if (!q.get('SELECT id FROM products WHERE id = ?', pid)) return res.status(404).json({ error: 'Not found' });
  const has = q.get('SELECT 1 x FROM wishlist WHERE user_id = ? AND product_id = ?', res.locals.user.id, pid);
  if (has) q.run('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?', res.locals.user.id, pid);
  else q.run('INSERT INTO wishlist (user_id, product_id) VALUES (?,?)', res.locals.user.id, pid);
  res.json({ ok: true, wished: !has, count: q.get('SELECT COUNT(*) n FROM wishlist WHERE user_id = ?', res.locals.user.id).n });
});

module.exports = router;
