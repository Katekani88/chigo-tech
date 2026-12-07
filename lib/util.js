'use strict';
const crypto = require('crypto');
const { q } = require('../db');

const SESSION_DAYS = 30;

const slugify = (s) =>
  String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80) || 'item';

const money = (cents) => {
  const n = Math.round(Number(cents) || 0);
  const neg = n < 0;
  const abs = Math.abs(n);
  const rands = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '-' : ''}R${rands}.${String(abs % 100).padStart(2, '0')}`;
};

const toCents = (v) => {
  const n = parseFloat(String(v ?? '').replace(/[^\d.,-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};

const effectivePrice = (p) => (p.sale_cents && p.sale_cents > 0 && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents);
const discountPct = (p) => (effectivePrice(p) < p.price_cents ? Math.round((1 - effectivePrice(p) / p.price_cents) * 100) : 0);
const parseJSON = (s, fb) => { try { const v = JSON.parse(s); return v ?? fb; } catch { return fb; } };

const uniqueSlug = (table, base, ignoreId) => {
  let slug = slugify(base), i = 2;
  while (q.get(`SELECT id FROM ${table} WHERE slug = ? ${ignoreId ? 'AND id != ' + Number(ignoreId) : ''}`, slug)) slug = `${slugify(base)}-${i++}`;
  return slug;
};

/* ---------- sessions (SQLite-backed) ---------- */
function sessions(secureCookies) {
  return (req, res, next) => {
    let sid = req.cookies && req.cookies.sid;
    let sess = null;
    if (sid && /^[a-f0-9]{48}$/.test(sid)) {
      const row = q.get('SELECT data, expires FROM sessions WHERE id = ?', sid);
      if (row && row.expires > Date.now()) sess = JSON.parse(row.data);
    }
    if (!sess) { sid = crypto.randomBytes(24).toString('hex'); sess = {}; }
    if (!sess.csrf) sess.csrf = crypto.randomBytes(16).toString('hex');
    req.session = sess; req.sid = sid;

    const writeHead = res.writeHead;
    res.writeHead = function (...args) {
      if (!res.__saved) {
        res.__saved = true;
        q.run('INSERT OR REPLACE INTO sessions (id, data, expires) VALUES (?,?,?)', sid, JSON.stringify(req.session), Date.now() + SESSION_DAYS * 864e5);
        if (!req.cookies || req.cookies.sid !== sid) {
          res.cookie('sid', sid, { httpOnly: true, sameSite: 'lax', secure: secureCookies, maxAge: SESSION_DAYS * 864e5 });
        }
      }
      return writeHead.apply(this, args);
    };
    next();
  };
}

function csrfCheck(skipPaths = []) {
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || skipPaths.includes(req.path)) return next();
    const t = req.get('x-csrf-token') || (req.query && req.query._csrf) || (req.body && req.body._csrf);
    if (t && t === req.session.csrf) return next();
    if (req.accepts(['html', 'json']) === 'json' || req.xhr || req.get('x-csrf-token') !== undefined) return res.status(403).json({ error: 'Session expired. Please refresh the page.' });
    res.status(403).render('error', { title: 'Session expired', message: 'Your session expired. Please go back, refresh the page and try again.' });
  };
}

/* ---------- tiny in-memory rate limiter ---------- */
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const key = req.ip + req.path;
    const now = Date.now();
    const h = hits.get(key) || { n: 0, reset: now + windowMs };
    h.n++; hits.set(key, h);
    if (h.n > max) return res.status(429).render('error', { title: 'Too many attempts', message: 'Too many attempts. Please wait a few minutes and try again.' });
    next();
  };
}

/* ---------- category helpers ---------- */
function categoryTree() {
  const all = q.all('SELECT * FROM categories ORDER BY sort, name');
  const top = all.filter((c) => !c.parent_id).map((c) => ({ ...c, children: all.filter((x) => x.parent_id === c.id) }));
  return { all, top };
}
function categoryIdsWithDescendants(id) {
  return [id, ...q.all('SELECT id FROM categories WHERE parent_id = ?', id).map((r) => r.id)];
}

/* ---------- cart pricing ---------- */
function cartKey(pid, variant) { return `${pid}|${variant || ''}`; }

function buildCart(session) {
  const items = [];
  let subtotal = 0, count = 0;
  const raw = Array.isArray(session.cart) ? session.cart : [];
  const kept = [];
  for (const it of raw) {
    const p = q.get('SELECT * FROM products WHERE id = ? AND active = 1', it.pid);
    if (!p || p.stock <= 0) continue;
    const qty = Math.max(1, Math.min(it.qty | 0, p.stock, 99));
    const unit = effectivePrice(p);
    items.push({ key: cartKey(it.pid, it.variant), product: p, variant: it.variant || '', qty, unit, line: unit * qty, capped: qty < it.qty });
    kept.push({ pid: it.pid, variant: it.variant || '', qty });
    subtotal += unit * qty; count += qty;
  }
  session.cart = kept;

  let discount = 0, code = '';
  if (session.discount) {
    const d = q.get('SELECT * FROM discounts WHERE code = ? AND active = 1', session.discount);
    if (d && subtotal >= (d.min_cents || 0) && subtotal > 0) { discount = Math.round((subtotal * d.percent) / 100); code = d.code; }
    else if (!d || subtotal === 0) delete session.discount;
  }
  const freeOver = Number(process.env.FREE_SHIPPING_OVER_RANDS || 1500) * 100;
  const flat = Number(process.env.SHIPPING_FLAT_RANDS || 99) * 100;
  const afterDiscount = subtotal - discount;
  const shipping = items.length === 0 ? 0 : afterDiscount >= freeOver ? 0 : flat;
  return { items, count, subtotal, discount, code, shipping, total: afterDiscount + shipping, freeOver, toFree: Math.max(0, freeOver - afterDiscount) };
}

const orderRef = () => 'CT-' + crypto.randomBytes(4).toString('hex').toUpperCase();

module.exports = { slugify, money, toCents, effectivePrice, discountPct, parseJSON, uniqueSlug, sessions, csrfCheck, rateLimit, categoryTree, categoryIdsWithDescendants, buildCart, cartKey, orderRef };
