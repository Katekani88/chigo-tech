'use strict';
const { q } = require('../db');
const { slugify, toCents, uniqueSlug } = require('./util');

/* Minimal RFC-4180 CSV parser (quotes, escaped quotes, CRLF). */
function parseCSV(text) {
  const rows = []; let row = [], cur = '', inQ = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

/*
 * Columns (header row required, any order, case-insensitive):
 *   sku, name, category, price, sale_price, stock, brand, description, image, variants, specs, featured, active
 * - category: slug or name of an existing category
 * - variants: "Colour:Black|Blue|Red;Size:S|M|L"
 * - specs:    "Material:Aluminium;Weight:250 g"
 * - image:    file name inside public/uploads (or a full https:// URL you are licensed to use)
 * Existing products are matched by SKU and updated; new SKUs are created.
 */
function importCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error('CSV needs a header row and at least one product row');
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (r, n) => { const i = head.indexOf(n); return i === -1 ? undefined : (r[i] ?? '').trim(); };
  if (!head.includes('sku') || !head.includes('name') || !head.includes('price')) throw new Error('CSV must include sku, name and price columns');

  const res = { created: 0, updated: 0, errors: [] };
  q.tx(() => {
    rows.slice(1).forEach((r, idx) => {
      const line = idx + 2;
      try {
        const sku = col(r, 'sku'), name = col(r, 'name'), price = toCents(col(r, 'price'));
        if (!sku || !name || price === null || price <= 0) throw new Error('missing sku/name/valid price');
        const catRaw = col(r, 'category');
        const cat = catRaw ? q.get('SELECT id FROM categories WHERE slug = ? OR lower(name) = lower(?)', slugify(catRaw), catRaw) : null;
        if (catRaw && !cat) throw new Error(`unknown category "${catRaw}"`);
        const saleRaw = col(r, 'sale_price');
        const sale = saleRaw ? toCents(saleRaw) : null;
        const stock = Math.max(0, parseInt(col(r, 'stock') || '0', 10) || 0);
        const variants = (col(r, 'variants') || '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
          const [n, o] = s.split(':'); return { name: (n || '').trim(), options: (o || '').split('|').map((x) => x.trim()).filter(Boolean) };
        }).filter((v) => v.name && v.options.length);
        const specs = (col(r, 'specs') || '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
          const i = s.indexOf(':'); return i < 0 ? null : [s.slice(0, i).trim(), s.slice(i + 1).trim()];
        }).filter(Boolean);
        const existing = q.get('SELECT id FROM products WHERE sku = ?', sku);
        const fields = {
          name, description: col(r, 'description') || '', brand: col(r, 'brand') || '', price_cents: price,
          sale_cents: sale && sale < price ? sale : null, stock, category_id: cat ? cat.id : null,
        };
        const image = col(r, 'image');
        if (existing) {
          q.run(`UPDATE products SET name=?, description=COALESCE(NULLIF(?,''),description), brand=COALESCE(NULLIF(?,''),brand),
                 price_cents=?, sale_cents=?, stock=?, category_id=COALESCE(?,category_id),
                 variants=CASE WHEN ?='[]' THEN variants ELSE ? END, specs=CASE WHEN ?='[]' THEN specs ELSE ? END,
                 image=COALESCE(NULLIF(?,''),image), updated_at=datetime('now') WHERE id=?`,
            fields.name, fields.description, fields.brand, fields.price_cents, fields.sale_cents, fields.stock, fields.category_id,
            JSON.stringify(variants), JSON.stringify(variants), JSON.stringify(specs), JSON.stringify(specs), image || '', existing.id);
          res.updated++;
        } else {
          q.run(`INSERT INTO products (sku, slug, name, description, brand, category_id, price_cents, sale_cents, stock, variants, specs, image, featured, active)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            sku, uniqueSlug('products', name), fields.name, fields.description, fields.brand, fields.category_id, fields.price_cents,
            fields.sale_cents, fields.stock, JSON.stringify(variants), JSON.stringify(specs), image || '',
            ['1', 'yes', 'true'].includes((col(r, 'featured') || '').toLowerCase()) ? 1 : 0,
            ['0', 'no', 'false'].includes((col(r, 'active') || '').toLowerCase()) ? 0 : 1);
          res.created++;
        }
      } catch (e) { res.errors.push(`Row ${line}: ${e.message}`); }
    });
  });
  return res;
}

async function syncFromUrl(url) {
  if (!/^https:\/\//i.test(url)) throw new Error('Feed URL must start with https://');
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Feed returned HTTP ${r.status}`);
  return importCSV(await r.text());
}

module.exports = { parseCSV, importCSV, syncFromUrl };
