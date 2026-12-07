'use strict';
const crypto = require('crypto');
const express = require('express');
const { q } = require('../db');
const U = require('../lib/util');
const payfast = require('../lib/payfast');
const { markPaid } = require('../lib/orders');

const router = express.Router();
const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];
const PAGE_SIZE = 12;
const BRANDS_FALLBACK = [];

const withCat = `SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p LEFT JOIN categories c ON c.id = p.category_id`;
const setMeta = (res, title, description, image) => { res.locals.meta = { title, description: description || '', image: image || '' }; };

/* ---------- home ---------- */
router.get('/', (req, res) => {
  const specials = q.all(`${withCat} WHERE p.active = 1 AND p.stock > 0 AND p.sale_cents IS NOT NULL AND p.sale_cents < p.price_cents ORDER BY (1.0 - p.sale_cents * 1.0 / p.price_cents) DESC LIMIT 12`);
  const heroProducts = q.all(`${withCat} WHERE p.active = 1 AND p.featured = 1 AND p.stock > 0 ORDER BY p.id DESC LIMIT 4`);
  const gifts = q.all(`${withCat} WHERE p.active = 1 AND p.stock > 0 AND (c.slug = 'promotional-gifts' OR c.parent_id = (SELECT id FROM categories WHERE slug = 'promotional-gifts')) ORDER BY p.featured DESC, p.id LIMIT 8`);
  const tech = q.all(`${withCat} WHERE p.active = 1 AND p.stock > 0 AND c.slug IN ('headphones','wireless-microphones','webcams','laptop-stands')`);
  const brands = q.all("SELECT DISTINCT brand FROM products WHERE active = 1 AND brand != '' ORDER BY brand").map((r) => r.brand);
  const depts = ['tech-accessories', 'stationery-office', 'school-essentials', 'promotional-gifts', 'computer-accessories', 'electronics']
    .map((s) => q.get('SELECT * FROM categories WHERE slug = ?', s)).filter(Boolean);
  setMeta(res, 'CHIGO TECH | Technology, Stationery & Office Supplies South Africa', 'Discover smarter technology, everyday essentials and innovative accessories at CHIGO TECH. Nationwide delivery across South Africa.');
  res.render('home', { specials, heroProducts, gifts, tech, brands: brands.length ? brands : BRANDS_FALLBACK, depts });
});

/* ---------- catalogue ---------- */
function listing(req, res, catSlug) {
  const cat = catSlug ? q.get('SELECT * FROM categories WHERE slug = ?', catSlug) : null;
  if (catSlug && !cat) return res.status(404).render('error', { title: 'Category not found', message: "We couldn't find that category." });
  const where = ['p.active = 1']; const params = [];
  if (cat) { const ids = U.categoryIdsWithDescendants(cat.id); where.push(`p.category_id IN (${ids.map(() => '?').join(',')})`); params.push(...ids); }
  const search = String(req.query.q || '').trim().slice(0, 80);
  if (search) { for (const w of search.split(/\s+/).slice(0, 5)) { where.push('(p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR p.sku LIKE ?)'); const l = `%${w.replace(/[%_]/g, '')}%`; params.push(l, l, l, l); } }
  const min = U.toCents(req.query.min), max = U.toCents(req.query.max);
  const eff = 'COALESCE(CASE WHEN p.sale_cents < p.price_cents THEN p.sale_cents END, p.price_cents)';
  if (min !== null && req.query.min !== '') { where.push(`${eff} >= ?`); params.push(min); }
  if (max !== null && req.query.max !== '') { where.push(`${eff} <= ?`); params.push(max); }
  if (req.query.sale) where.push('p.sale_cents IS NOT NULL AND p.sale_cents < p.price_cents');
  if (req.query.instock) where.push('p.stock > 0');
  const brand = String(req.query.brand || '');
  if (brand) { where.push('p.brand = ?'); params.push(brand); }
  const sorts = { new: 'p.id DESC', 'price-asc': `${eff} ASC`, 'price-desc': `${eff} DESC`, name: 'p.name COLLATE NOCASE ASC', featured: 'p.featured DESC, p.id DESC' };
  const sort = sorts[req.query.sort] ? req.query.sort : 'featured';
  const total = q.get(`SELECT COUNT(*) n FROM products p WHERE ${where.join(' AND ')}`, ...params).n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), pages);
  const products = q.all(`${withCat} WHERE ${where.join(' AND ')} ORDER BY p.stock = 0, ${sorts[sort]} LIMIT ? OFFSET ?`, ...params, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  const brands = q.all("SELECT DISTINCT brand FROM products WHERE active = 1 AND brand != '' ORDER BY brand").map((r) => r.brand);
  const parent = cat && cat.parent_id ? q.get('SELECT * FROM categories WHERE id = ?', cat.parent_id) : null;
  const subs = cat ? q.all('SELECT * FROM categories WHERE parent_id = ? ORDER BY sort', cat.id) : [];
  const title = search ? `Search results for “${search}”` : cat ? cat.name : 'All Products';
  setMeta(res, `${title} | CHIGO TECH`, cat ? `Shop ${cat.name} at CHIGO TECH with nationwide delivery across South Africa.` : 'Browse the full CHIGO TECH range of technology, stationery, school and promotional products.');
  const qs = new URLSearchParams(Object.entries(req.query).filter(([k, v]) => v !== '' && k !== 'page')).toString();
  res.render('products', { title, cat, parent, subs, products, total, page, pages, search, sort, brands, brand, qs, query: req.query });
}
router.get('/products', (req, res) => listing(req, res, null));
router.get('/search', (req, res) => res.redirect('/products?q=' + encodeURIComponent(req.query.q || '')));
router.get('/category/:slug', (req, res) => listing(req, res, req.params.slug));

router.get('/api/search', (req, res) => {
  const s = String(req.query.q || '').trim().slice(0, 60).replace(/[%_]/g, '');
  if (s.length < 2) return res.json([]);
  const rows = q.all('SELECT id, slug, name, price_cents, sale_cents, image FROM products WHERE active = 1 AND (name LIKE ? OR brand LIKE ?) ORDER BY stock = 0, name LIMIT 6', `%${s}%`, `%${s}%`);
  res.json(rows.map((p) => ({ name: p.name, url: '/product/' + p.slug, price: U.money(U.effectivePrice(p)), image: p.image || `/placeholder/${p.slug}.svg` })));
});

/* ---------- product page ---------- */
router.get('/product/:slug', (req, res) => {
  const p = q.get(`${withCat} WHERE p.slug = ? AND p.active = 1`, req.params.slug);
  if (!p) return res.status(404).render('error', { title: 'Product not found', message: 'This product is no longer available.' });
  const related = q.all(`${withCat} WHERE p.active = 1 AND p.id != ? AND p.category_id = ? AND p.stock > 0 ORDER BY p.featured DESC, RANDOM() LIMIT 8`, p.id, p.category_id);
  const extra = related.length < 4 ? q.all(`${withCat} WHERE p.active = 1 AND p.id != ? AND p.stock > 0 ORDER BY p.featured DESC LIMIT ?`, p.id, 8 - related.length) : [];
  const gallery = [p.image, ...U.parseJSON(p.images, [])].filter(Boolean);
  setMeta(res, `${p.name} | CHIGO TECH`, (p.description || '').slice(0, 155), gallery[0]);
  res.render('product', { p, gallery, variants: U.parseJSON(p.variants, []), specs: U.parseJSON(p.specs, []), related: [...related, ...extra].slice(0, 8) });
});

/* ---------- cart (JSON API used by drawer + pages) ---------- */
const cartJSON = (req) => {
  const c = U.buildCart(req.session);
  return {
    count: c.count, subtotal: U.money(c.subtotal), discount: c.discount ? U.money(c.discount) : null, code: c.code, shipping: c.shipping ? U.money(c.shipping) : 'FREE', total: U.money(c.total),
    toFree: c.toFree ? U.money(c.toFree) : null, freeProgress: Math.min(100, Math.round(((c.subtotal - c.discount) / c.freeOver) * 100)),
    items: c.items.map((i) => ({ key: i.key, pid: i.product.id, name: i.product.name, slug: i.product.slug, variant: i.variant, qty: i.qty, max: i.product.stock, unit: U.money(i.unit), line: U.money(i.line), image: i.product.image || `/placeholder/${i.product.slug}.svg` })),
  };
};
router.get('/api/cart', (req, res) => res.json(cartJSON(req)));

router.post('/cart/add', (req, res) => {
  const pid = parseInt(req.body.productId, 10);
  const p = q.get('SELECT * FROM products WHERE id = ? AND active = 1', pid);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const defs = U.parseJSON(p.variants, []);
  const chosen = (typeof req.body.variant === 'object' && req.body.variant) || {};
  const parts = [];
  for (const d of defs) {
    const v = chosen[d.name];
    if (!v || !d.options.includes(v)) return res.status(400).json({ error: `Please choose ${d.name.toLowerCase()}` });
    parts.push(`${d.name}: ${v}`);
  }
  const variant = parts.join(', ');
  const qty = Math.max(1, Math.min(parseInt(req.body.qty, 10) || 1, 99));
  req.session.cart = req.session.cart || [];
  const existing = req.session.cart.find((i) => i.pid === pid && i.variant === variant);
  const want = (existing ? existing.qty : 0) + qty;
  if (p.stock <= 0) return res.status(400).json({ error: 'Sorry, this item is out of stock' });
  if (existing) existing.qty = Math.min(want, p.stock); else req.session.cart.push({ pid, variant, qty: Math.min(qty, p.stock) });
  const note = want > p.stock ? `Only ${p.stock} in stock — quantity adjusted` : null;
  res.json({ ok: true, note, cart: cartJSON(req) });
});

router.post('/cart/update', (req, res) => {
  const it = (req.session.cart || []).find((i) => U.cartKey(i.pid, i.variant) === req.body.key);
  if (it) it.qty = Math.max(1, Math.min(parseInt(req.body.qty, 10) || 1, 99));
  res.json({ ok: true, cart: cartJSON(req) });
});
router.post('/cart/remove', (req, res) => {
  req.session.cart = (req.session.cart || []).filter((i) => U.cartKey(i.pid, i.variant) !== req.body.key);
  res.json({ ok: true, cart: cartJSON(req) });
});
router.post('/cart/discount', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) { delete req.session.discount; return res.json({ ok: true, cart: cartJSON(req) }); }
  const d = q.get('SELECT * FROM discounts WHERE code = ? AND active = 1', code);
  const c = U.buildCart(req.session);
  if (!d) return res.status(400).json({ error: 'That discount code is not valid' });
  if (c.subtotal < (d.min_cents || 0)) return res.status(400).json({ error: `Spend at least ${U.money(d.min_cents)} to use this code` });
  req.session.discount = d.code;
  res.json({ ok: true, cart: cartJSON(req) });
});

router.get('/cart', (req, res) => {
  setMeta(res, 'Your Cart | CHIGO TECH', '');
  res.render('cart', { cart: req.cart });
});

/* ---------- checkout ---------- */
router.get('/checkout', (req, res) => {
  if (!req.cart.items.length) return res.redirect('/cart');
  setMeta(res, 'Checkout | CHIGO TECH', '');
  res.render('checkout', { cart: req.cart, provinces: PROVINCES, form: {}, errors: [] });
});

router.post('/checkout', (req, res) => {
  const cart = req.cart;
  if (!cart.items.length) return res.redirect('/cart');
  const f = {}; for (const k of ['name', 'email', 'phone', 'address1', 'address2', 'suburb', 'city', 'province', 'postal_code', 'notes']) f[k] = String(req.body[k] || '').trim().slice(0, 200);
  const errors = [];
  if (f.name.length < 2) errors.push('Please enter your full name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) errors.push('Please enter a valid email address.');
  if (!/^\+?[\d\s()-]{9,16}$/.test(f.phone)) errors.push('Please enter a valid phone number.');
  if (f.address1.length < 3) errors.push('Please enter your street address.');
  if (!f.suburb) errors.push('Please enter your suburb.');
  if (!f.city) errors.push('Please enter your city or town.');
  if (!PROVINCES.includes(f.province)) errors.push('Please choose your province.');
  if (!/^\d{4}$/.test(f.postal_code)) errors.push('Please enter a 4-digit postal code.');
  if (req.body.terms !== 'on') errors.push('Please accept the Terms & Conditions.');
  if (errors.length) { setMeta(res, 'Checkout | CHIGO TECH', ''); return res.status(400).render('checkout', { cart, provinces: PROVINCES, form: f, errors }); }

  let order;
  try {
    order = q.tx(() => {
      // re-validate stock inside the transaction
      for (const it of cart.items) {
        const cur = q.get('SELECT stock FROM products WHERE id = ?', it.product.id);
        if (!cur || cur.stock < it.qty) throw new Error(`Sorry, only ${cur ? cur.stock : 0} of “${it.product.name}” are left in stock.`);
      }
      const ref = U.orderRef(), token = crypto.randomBytes(16).toString('hex');
      const id = q.run(`INSERT INTO orders (ref, token, user_id, name, email, phone, address1, address2, suburb, city, province, postal_code, notes,
        subtotal_cents, discount_cents, shipping_cents, total_cents, discount_code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ref, token, res.locals.user ? res.locals.user.id : null, f.name, f.email, f.phone, f.address1, f.address2, f.suburb, f.city, f.province, f.postal_code, f.notes,
      cart.subtotal, cart.discount, cart.shipping, cart.total, cart.code).lastInsertRowid;
      for (const it of cart.items) q.run('INSERT INTO order_items (order_id, product_id, name, variant, qty, unit_cents) VALUES (?,?,?,?,?,?)', id, it.product.id, it.product.name, it.variant, it.qty, it.unit);
      return { id, ref, token };
    });
  } catch (e) {
    setMeta(res, 'Checkout | CHIGO TECH', '');
    return res.status(400).render('checkout', { cart, provinces: PROVINCES, form: f, errors: [e.message] });
  }
  req.session.cart = []; delete req.session.discount;
  res.redirect(`/pay/${order.ref}?t=${order.token}`);
});

const loadOrder = (ref, t) => {
  const o = q.get('SELECT * FROM orders WHERE ref = ?', String(ref));
  if (!o || !t || o.token.length !== String(t).length || !crypto.timingSafeEqual(Buffer.from(o.token), Buffer.from(String(t)))) return null;
  return o;
};
const canSimulate = () => process.env.ALLOW_SIMULATED_PAYMENT === '1' && payfast.mode() === 'sandbox';

router.get('/pay/:ref', (req, res) => {
  const o = loadOrder(req.params.ref, req.query.t);
  if (!o) return res.status(404).render('error', { title: 'Order not found', message: 'We could not find that order.' });
  if (o.payment_status === 'paid') return res.redirect(`/order/${o.ref}?t=${o.token}`);
  let form;
  try { form = payfast.buildForm(o, res.locals.baseUrl); }
  catch (e) { return res.status(500).render('error', { title: 'Payments unavailable', message: 'Online payments are not configured yet. Please contact us and quote order ' + o.ref + '.' }); }
  setMeta(res, 'Secure payment | CHIGO TECH', '');
  res.render('pay', { o, form, sandbox: payfast.mode() === 'sandbox', canSimulate: canSimulate() });
});

router.post('/pay/:ref/simulate', (req, res) => {
  const o = loadOrder(req.params.ref, req.query.t);
  if (!o || !canSimulate()) return res.status(404).render('error', { title: 'Not available', message: 'This action is not available.' });
  markPaid(o.id, 'SIMULATED');
  res.redirect(`/order/${o.ref}?t=${o.token}`);
});

router.get('/order/:ref', (req, res) => {
  const o = loadOrder(req.params.ref, req.query.t);
  if (!o) return res.status(404).render('error', { title: 'Order not found', message: 'We could not find that order.' });
  setMeta(res, `Order ${o.ref} | CHIGO TECH`, '');
  res.render('order', { o, items: q.all('SELECT * FROM order_items WHERE order_id = ?', o.id) });
});

router.get('/payfast/return', (req, res) => res.redirect(`/order/${encodeURIComponent(req.query.ref || '')}?t=${encodeURIComponent(req.query.t || '')}`));
router.get('/payfast/cancel', (req, res) => { req.session.flash = 'Payment was cancelled. Your order is saved — you can complete payment below.'; res.redirect(`/pay/${encodeURIComponent(req.query.ref || '')}?t=${encodeURIComponent(req.query.t || '')}`); });

router.post('/payfast/itn', (req, res) => {
  res.sendStatus(200); // PayFast requires an immediate 200
  const body = req.body || {};
  const o = q.get('SELECT * FROM orders WHERE ref = ?', String(body.m_payment_id || ''));
  if (!o) return;
  payfast.verifyItn(body, req.ip, o).then((problems) => {
    if (problems.length) return console.warn(`[payfast] ITN rejected for ${o.ref}: ${problems.join('; ')}`);
    if (body.payment_status === 'COMPLETE') markPaid(o.id, String(body.pf_payment_id || ''));
    else if (['FAILED', 'CANCELLED'].includes(body.payment_status)) q.run("UPDATE orders SET payment_status='failed' WHERE id=? AND payment_status!='paid'", o.id);
  }).catch((e) => console.error('[payfast] ITN error', e));
});

/* ---------- contact + static pages ---------- */
router.get('/contact', (req, res) => { setMeta(res, 'Contact Us | CHIGO TECH', 'Get in touch with the CHIGO TECH support team.'); res.render('contact', { sent: req.query.sent === '1', errors: [], form: {} }); });
router.post('/contact', (req, res) => {
  const f = { name: String(req.body.name || '').trim().slice(0, 100), email: String(req.body.email || '').trim().slice(0, 150), subject: String(req.body.subject || '').trim().slice(0, 150), body: String(req.body.body || '').trim().slice(0, 4000) };
  const errors = [];
  if (req.body.website) return res.redirect('/contact?sent=1'); // honeypot
  if (f.name.length < 2) errors.push('Please enter your name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) errors.push('Please enter a valid email address.');
  if (f.body.length < 10) errors.push('Please enter a message of at least 10 characters.');
  if (errors.length) { setMeta(res, 'Contact Us | CHIGO TECH', ''); return res.status(400).render('contact', { sent: false, errors, form: f }); }
  q.run('INSERT INTO messages (name, email, subject, body) VALUES (?,?,?,?)', f.name, f.email, f.subject, f.body);
  res.redirect('/contact?sent=1');
});

const PAGES = {
  about: 'About CHIGO TECH', shipping: 'Shipping & Delivery', returns: 'Returns & Refunds', privacy: 'Privacy Policy', terms: 'Terms & Conditions', support: 'Customer Support',
};
for (const [slug, title] of Object.entries(PAGES)) {
  router.get(`/${slug}`, (req, res) => { setMeta(res, `${title} | CHIGO TECH`, `${title} — CHIGO TECH, South Africa.`); res.render(`pages/${slug}`, { title }); });
}

/* ---------- SEO + assets ---------- */
router.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /pay/\nDisallow: /order/\nSitemap: ${res.locals.baseUrl}/sitemap.xml\n`));
router.get('/sitemap.xml', (req, res) => {
  const b = res.locals.baseUrl;
  const urls = ['/', '/products', '/contact', '/about', '/shipping', '/returns', '/privacy', '/terms', '/support',
    ...q.all('SELECT slug FROM categories').map((c) => '/category/' + c.slug),
    ...q.all('SELECT slug FROM products WHERE active = 1').map((p) => '/product/' + p.slug)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${b}${u}</loc></url>`).join('\n')}\n</urlset>`);
});

router.get('/placeholder/:slug.svg', (req, res) => {
  const slug = req.params.slug;
  const hue = 200 + (parseInt(crypto.createHash('md5').update(slug).digest('hex').slice(0, 4), 16) % 60);
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="Product image coming soon">
<defs><radialGradient id="g" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="hsl(${hue},90%,38%)" stop-opacity=".55"/><stop offset="1" stop-color="#0b1222"/></radialGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a47"/><stop offset="1" stop-color="#0d1527"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#g)"/>
<g transform="translate(300 300) rotate(-8)"><rect x="-120" y="-150" width="240" height="300" rx="28" fill="url(#b)" stroke="hsl(${hue},100%,60%)" stroke-opacity=".6" stroke-width="2"/>
<rect x="-96" y="-122" width="192" height="130" rx="14" fill="hsl(${hue},100%,55%)" fill-opacity=".14"/>
<circle cx="0" cy="-57" r="26" fill="none" stroke="hsl(${hue},100%,65%)" stroke-width="3" stroke-opacity=".9"/>
<rect x="-96" y="30" width="120" height="10" rx="5" fill="#8994a8" fill-opacity=".5"/><rect x="-96" y="54" width="80" height="10" rx="5" fill="#8994a8" fill-opacity=".3"/></g>
<text x="300" y="560" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" letter-spacing="6" fill="#8994a8">IMAGE COMING SOON</text></svg>`);
});

module.exports = router;
