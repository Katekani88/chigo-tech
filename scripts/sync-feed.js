'use strict';
/* Usage:  node scripts/sync-feed.js [file.csv]      (or set FEED_URL for a remote https CSV) */
try { require('fs').readFileSync('.env', 'utf8').split('\n').forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); } catch { /* none */ }
const fs = require('fs');
const { seed } = require('../seed');
const { importCSV, syncFromUrl } = require('../lib/feed');
(async () => {
  seed();
  const file = process.argv[2];
  const res = file ? importCSV(fs.readFileSync(file, 'utf8')) : await syncFromUrl(process.env.FEED_URL || '');
  console.log(`Created ${res.created}, updated ${res.updated}`);
  res.errors.forEach((e) => console.warn('  ! ' + e));
  process.exit(res.errors.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
