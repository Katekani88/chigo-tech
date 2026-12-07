'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { q, DATA_DIR } = require('../db');
const U = require('../lib/util');
const { markPaid, cancelOrder, STATUSES } = require('../lib/orders');
const { importCSV, syncFromUrl } = require('../lib/feed');

const router = express.Router();
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(10).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 6 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXT[file.mimetype])),
});
const csvUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use((req, res, next) => {
  if (!res.locals.user) return res.redirect('/account/login?next=' + encodeURIComponent(req.originalUrl));
  if (!res.locals.user.is_admin) return res.status(403).render('error', { title: 'Not allowed', message: 'You do not have access to this area.' });
  res.locals.layoutAdmin = true;
  res.locals.meta = { title: 'Admin | CHIGO TECH', description: '', image: '' };
  next();
});
const A = (res, view, data = {}) => res.render('admin/' + view, { section: view.split('-')[0], ...data });
const flash = (req, msg) => { req.session.flash = msg; };

/* ---------- dashboard ---------- */
router.get('/', (req, res) => {
  const s = {
    revenue: q.get("SELECT COALESCE(SUM(total_cents),0) n FROM orders WHERE payment_status='paid'").n,
    paidOrders: q.get("SELECT COUNT(*) n FROM orders WHERE payment_status='paid'").n,
    toFulfil: q.get("SELECT COUNT(*) n FROM orders WHERE payment_status='paid' AND status='processing'").n,
    unpaid: q.get("SELECT COUNT(*) n FROM orders WHERE payment_status!='paid' AND status!='cancelled'").n,
    products: q.get('SELECT COUNT(*) n FROM products WHERE active = 1').n,
    customers: q.get('SELECT COUNT(*) n FROM users WHERE is_admin = 0').n,
    messages: q.get('SELECT COUNT(*) n FROM messages').n,
  };
  const low = q.all('SELECT id, name, stock, sku FROM products WHERE active = 1 AND stock <= 5 ORDER BY stock, name LIMIT 10');
  const recent = q.all('SELECT * FROM orders ORDER BY id DESC LIMIT 8');
  const samples = q.get("SELECT COUNT(*) n FROM products WHERE sku LIKE 'SAMPLE-%'").n;
  A(res, 'dashboard', { s, low, recent, samples });
});

/* ---------- products ---------- */
router.get('/products', (req, res) => {
  const search = String(req.query.q || '').trim();
  const rows = q.all(`SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id
    WHERE (? = '' OR p.name LIKE ? OR p.sku LIKE ?) ORDER BY p.id DESC LIMIT 300`, search, `%${search}%`, `%${search}%`);
  A(res, 'products', { products: rows, search });
});

const variantsToText = (json) => U.parseJSON(json, []).map((v) => `${v.name}: ${v.options.join(' | ')}`).join('\n');
const specsToText = (json) => U.parseJSON(json, []).map(([k, v]) => `${k}: ${v}`).join('\n');
function textToVariants(t) {
  return String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(':'); if (i < 0) return null;
    return { name: l.slice(0, i).trim(), options: l.slice(i + 1).split('|').map((o) => o.trim()).filter(Boolean) };
  }).filter((v) => v && v.name && v.options.length);
}
function textToSpecs(t) {
  return String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i < 0 ? null : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter(Boolean);
}

const productForm = (res, p, errors = []) => A(res, 'product-form', {
  p, errors, cats: q.all('SELECT c.*, (SELECT name FROM categories WHERE id = c.parent_id) AS parent_name FROM categories c ORDER BY COALESCE(parent_id, id), parent_id IS NOT NULL, sort'),
  variantsText: variantsToText(p.variants), specsText: specsToText(p.specs), images: U.parseJSON(p.images, []),
});

router.get('/products/new', (req, res) => productForm(res, { price_cents: 0, stock: 0, active: 1, variants: '[]', specs: '[]', images: '[]' }));
router.get('/products/:id', (req, res) => {
  const p = q.get('SELECT * FROM products WHERE id = ?', req.params.id);
  if (!p) return res.status(404).render('error', { title: 'Not found', message: 'Product not found.' });
  productForm(res, p);
});

function saveProduct(req, res, id) {
  const b = req.body;
  const price = U.toCents(b.price), sale = b.sale_price ? U.toCents(b.sale_price) : null;
  const errors = [];
  if (!String(b.name || '').trim()) errors.push('Product name is required.');
  if (price === null || price <= 0) errors.push('Enter a valid price.');
  if (sale !== null && price !== null && sale >= price) errors.push('Sale price must be lower than the regular price.');
  const sku = String(b.sku || '').trim() || null;
  if (sku && q.get('SELECT id FROM products WHERE sku = ? AND id != ?', sku, id || 0)) errors.push('That SKU is already used by another product.');
  const existing = id ? q.get('SELECT * FROM products WHERE id = ?', id) : null;
  const newImgs = (req.files || []).map((f) => '/uploads/' + f.filename);
  if (errors.length) { newImgs.forEach((n) => fs.unlink(path.join(UPLOAD_DIR, path.basename(n)), () => {})); return productForm(res.status(400), { ...(existing || {}), ...b, id, price_cents: price || 0, sale_cents: sale, variants: JSON.stringify(textToVariants(b.variants)), specs: JSON.stringify(textToSpecs(b.specs)) }, errors); }
  const all = [...(existing ? [existing.image, ...U.parseJSON(existing.images, [])] : []).filter(Boolean), ...newImgs];
  const [main, ...rest] = all;
  const vals = [sku, String(b.name).trim(), String(b.description || '').trim(), JSON.stringify(textToSpecs(b.specs)), JSON.stringify(textToVariants(b.variants)),
    String(b.brand || '').trim(), parseInt(b.category_id, 10) || null, price, sale, Math.max(0, parseInt(b.stock, 10) || 0), main || '', JSON.stringify(rest), b.active ? 1 : 0, b.featured ? 1 : 0];
  if (existing) {
    q.run(`UPDATE products SET sku=?, name=?, description=?, specs=?, variants=?, brand=?, category_id=?, price_cents=?, sale_cents=?, stock=?, image=?, images=?, active=?, featured=?, updated_at=datetime('now') WHERE id=?`, ...vals, id);
    flash(req, 'Product saved.'); return res.redirect('/admin/products/' + id);
  }
  const slug = U.uniqueSlug('products', b.name);
  const nid = q.run(`INSERT INTO products (sku, name, description, specs, variants, brand, category_id, price_cents, sale_cents, stock, image, images, active, featured, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...vals, slug).lastInsertRowid;
  flash(req, 'Product created.'); res.redirect('/admin/products/' + nid);
}
router.post('/products', upload.array('images', 8), (req, res) => saveProduct(req, res, null));
router.post('/products/:id', upload.array('images', 8), (req, res) => saveProduct(req, res, Number(req.params.id)));
router.post('/products/:id/image/remove', (req, res) => {
  const p = q.get('SELECT * FROM products WHERE id = ?', req.params.id);
  if (p) {
    const all = [p.image, ...U.parseJSON(p.images, [])].filter(Boolean).filter((i) => i !== req.body.img);
    q.run('UPDATE products SET image=?, images=? WHERE id=?', all[0] || '', JSON.stringify(all.slice(1)), p.id);
    if (String(req.body.img).startsWith('/uploads/')) fs.unlink(path.join(UPLOAD_DIR, path.basename(req.body.img)), () => {});
  }
  res.redirect('/admin/products/' + req.params.id);
});
router.post('/products/:id/delete', (req, res) => {
  q.run('DELETE FROM products WHERE id = ?', req.params.id);
  flash(req, 'Product deleted.'); res.redirect('/admin/products');
});

/* ---------- inventory (bulk edit) ---------- */
router.get('/inventory', (req, res) => A(res, 'inventory', { products: q.all('SELECT * FROM products ORDER BY stock > 0, stock, name') }));
router.post('/inventory', (req, res) => {
  const ids = [].concat(req.body.id || []), stock = [].concat(req.body.stock || []), price = [].concat(req.body.price || []), sale = [].concat(req.body.sale || []);
  let n = 0;
  q.tx(() => ids.forEach((id, i) => {
    const pc = U.toCents(price[i]); const sc = sale[i] ? U.toCents(sale[i]) : null;
    if (pc === null || pc <= 0) return;
    q.run("UPDATE products SET stock=?, price_cents=?, sale_cents=?, updated_at=datetime('now') WHERE id=?", Math.max(0, parseInt(stock[i], 10) || 0), pc, sc && sc < pc ? sc : null, id); n++;
  }));
  flash(req, `Updated ${n} products.`); res.redirect('/admin/inventory');
});

/* ---------- categories ---------- */
router.get('/categories', (req, res) => {
  const cats = q.all('SELECT c.*, (SELECT COUNT(*) FROM products WHERE category_id = c.id) AS n, (SELECT name FROM categories WHERE id = c.parent_id) AS parent_name FROM categories c ORDER BY COALESCE(parent_id, id), parent_id IS NOT NULL, sort');
  A(res, 'categories', { cats, tops: q.all('SELECT * FROM categories WHERE parent_id IS NULL ORDER BY sort') });
});
router.post('/categories', upload.single('image'), (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) { flash(req, 'Category name is required.'); return res.redirect('/admin/categories'); }
  q.run('INSERT INTO categories (name, slug, parent_id, sort, image) VALUES (?,?,?,?,?)', name, U.uniqueSlug('categories', name), parseInt(req.body.parent_id, 10) || null, parseInt(req.body.sort, 10) || 0, req.file ? '/uploads/' + req.file.filename : '');
  flash(req, 'Category added.'); res.redirect('/admin/categories');
});
router.post('/categories/:id', upload.single('image'), (req, res) => {
  const name = String(req.body.name || '').trim();
  const parent = parseInt(req.body.parent_id, 10) || null;
  if (name && parent !== Number(req.params.id)) {
    q.run('UPDATE categories SET name=?, parent_id=?, sort=? WHERE id=?', name, parent, parseInt(req.body.sort, 10) || 0, req.params.id);
    if (req.file) q.run('UPDATE categories SET image=? WHERE id=?', '/uploads/' + req.file.filename, req.params.id);
  }
  flash(req, 'Category updated.'); res.redirect('/admin/categories');
});
router.post('/categories/:id/delete', (req, res) => {
  if (q.get('SELECT COUNT(*) n FROM products WHERE category_id = ?', req.params.id).n) flash(req, 'Move or delete the products in this category first.');
  else { q.run('UPDATE categories SET parent_id = NULL WHERE parent_id = ?', req.params.id); q.run('DELETE FROM categories WHERE id = ?', req.params.id); flash(req, 'Category deleted.'); }
  res.redirect('/admin/categories');
});

/* ---------- orders ---------- */
router.get('/orders', (req, res) => {
  const st = STATUSES.includes(req.query.status) ? req.query.status : '';
  A(res, 'orders', { orders: q.all(`SELECT * FROM orders WHERE (? = '' OR status = ?) ORDER BY id DESC LIMIT 300`, st, st), st, STATUSES });
});
router.get('/orders/:id', (req, res) => {
  const o = q.get('SELECT * FROM orders WHERE id = ?', req.params.id);
  if (!o) return res.status(404).render('error', { title: 'Not found', message: 'Order not found.' });
  A(res, 'order', { o, items: q.all('SELECT * FROM order_items WHERE order_id = ?', o.id), STATUSES });
});
router.post('/orders/:id/status', (req, res) => {
  const st = req.body.status;
  if (STATUSES.includes(st)) { if (st === 'cancelled') cancelOrder(req.params.id); else q.run('UPDATE orders SET status = ? WHERE id = ?', st, req.params.id); flash(req, 'Order status updated.'); }
  res.redirect('/admin/orders/' + req.params.id);
});
router.post('/orders/:id/paid', (req, res) => { markPaid(req.params.id, 'MANUAL'); flash(req, 'Order marked as paid and stock deducted.'); res.redirect('/admin/orders/' + req.params.id); });

/* ---------- customers / discounts / messages ---------- */
router.get('/customers', (req, res) => A(res, 'customers', { customers: q.all(`SELECT u.*, (SELECT COUNT(*) FROM orders WHERE user_id = u.id) AS orders, (SELECT COALESCE(SUM(total_cents),0) FROM orders WHERE user_id = u.id AND payment_status='paid') AS spent FROM users u WHERE is_admin = 0 ORDER BY id DESC`) }));

router.get('/discounts', (req, res) => A(res, 'discounts', { discounts: q.all('SELECT * FROM discounts ORDER BY code') }));
router.post('/discounts', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const pct = parseInt(req.body.percent, 10);
  if (!code || !(pct >= 1 && pct <= 90)) flash(req, 'Enter a code and a percentage between 1 and 90.');
  else { q.run('INSERT OR REPLACE INTO discounts (code, percent, min_cents, active) VALUES (?,?,?,1)', code, pct, U.toCents(req.body.min) || 0); flash(req, 'Discount code saved.'); }
  res.redirect('/admin/discounts');
});
router.post('/discounts/:code/toggle', (req, res) => { q.run('UPDATE discounts SET active = 1 - active WHERE code = ?', req.params.code); res.redirect('/admin/discounts'); });
router.post('/discounts/:code/delete', (req, res) => { q.run('DELETE FROM discounts WHERE code = ?', req.params.code); res.redirect('/admin/discounts'); });

router.get('/messages', (req, res) => A(res, 'messages', { messages: q.all('SELECT * FROM messages ORDER BY id DESC LIMIT 200') }));

/* ---------- supplier feed ---------- */
router.get('/feed', (req, res) => A(res, 'feed', { result: null, feedUrl: process.env.FEED_URL || '' }));
router.post('/feed/upload', csvUpload.single('csv'), (req, res) => {
  let result;
  try { if (!req.file) throw new Error('Choose a CSV file first'); result = importCSV(req.file.buffer.toString('utf8')); }
  catch (e) { result = { created: 0, updated: 0, errors: [e.message] }; }
  A(res, 'feed', { result, feedUrl: process.env.FEED_URL || '' });
});
router.post('/feed/sync', async (req, res) => {
  let result;
  try { const url = String(req.body.url || process.env.FEED_URL || ''); if (!url) throw new Error('Enter a feed URL'); result = await syncFromUrl(url); }
  catch (e) { result = { created: 0, updated: 0, errors: [e.message] }; }
  A(res, 'feed', { result, feedUrl: process.env.FEED_URL || '' });
});

module.exports = router;
