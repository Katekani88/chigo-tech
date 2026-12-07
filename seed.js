'use strict';
/*
 * First-run seed: categories, SAMPLE products (fictional brands, no images — replace via the admin
 * dashboard or CSV import), a welcome discount code and the first admin account.
 */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { q } = require('./db');
const { slugify } = require('./lib/util');

const TREE = [
  ['Stationery & Office', 'stationery-office', ['Pens', 'Pencils', 'Markers', 'Staplers', 'Staples', 'Scissors', 'Calculators', 'Clipboards', 'Filing Products', 'Envelopes', 'Office Accessories']],
  ['School Essentials', 'school-essentials', ['Exercise Books', 'School Stationery', 'Writing Supplies', 'School Calculators', 'School Accessories']],
  ['Tech & Accessories', 'tech-accessories', ['Headphones', 'Wireless Microphones', 'Webcams', 'Laptop Stands', 'Laptop Bags', 'Computer Accessories', 'Mouse Pads', 'Charging Accessories', 'Phone Accessories', 'Power & Electrical', 'Electronics']],
  ['Promotional Gifts & Branding', 'promotional-gifts', ['Diaries', 'Notebooks', 'Promotional Pens', 'Water Bottles', 'Coffee Mugs', 'Tote Bags', 'Branded Gifts', 'Corporate Stationery']],
  ['Books & Pads', 'books-pads', []],
  ['Copy Paper & More', 'copy-paper', []],
  ['Writing & Correction', 'writing-correction', []],
  ['Adhesives & Tapes', 'adhesives-tapes', []],
];

// [name, category slug, price R, sale R|null, stock, brand, variants, description, specs]
const COLOURS = [{ name: 'Colour', options: ['Black', 'Blue', 'Red'] }];
const P = [
  ['Ballpoint Pens 50-Pack', 'pens', 89, 69, 120, 'Nimbus', [{ name: 'Ink', options: ['Blue', 'Black', 'Red'] }], 'Smooth-writing 1.0 mm ballpoints in a value box. Ideal for offices and classrooms.', [['Tip', '1.0 mm'], ['Pack size', '50']]],
  ['Gel Ink Pens 12-Pack', 'pens', 79, null, 90, 'Nimbus', [{ name: 'Ink', options: ['Black', 'Blue'] }], 'Quick-drying gel ink with a comfortable rubber grip.', [['Tip', '0.7 mm'], ['Pack size', '12']]],
  ['HB Pencils 24-Pack', 'pencils', 59, null, 150, 'Apex', [], 'Pre-sharpened HB pencils with soft erasers.', [['Grade', 'HB'], ['Pack size', '24']]],
  ['Permanent Markers 8-Pack', 'markers', 99, 79, 60, 'Apex', [], 'Bold chisel-tip permanent markers in assorted colours.', [['Tip', 'Chisel'], ['Pack size', '8']]],
  ['Heavy-Duty Desk Stapler', 'staplers', 149, null, 40, 'Forma', COLOURS, 'Metal desk stapler, 40-sheet capacity, with built-in staple remover.', [['Capacity', '40 sheets'], ['Material', 'Metal']]],
  ['Staples 26/6 (5000)', 'staples', 29, null, 200, 'Forma', [], 'Galvanised staples that suit most standard staplers.', [['Size', '26/6'], ['Quantity', '5000']]],
  ['Office Scissors 21 cm', 'scissors', 45, null, 70, 'Forma', [], 'Stainless-steel blades with ergonomic handles.', [['Length', '21 cm']]],
  ['12-Digit Desktop Calculator', 'calculators', 189, 159, 35, 'Calcus', [], 'Dual-power desktop calculator with large display.', [['Digits', '12'], ['Power', 'Solar + battery']]],
  ['Scientific Calculator', 'school-calculators', 249, null, 55, 'Calcus', [], '240 functions, perfect for high-school mathematics and science.', [['Functions', '240'], ['Display', 'Two-line']]],
  ['A4 Clipboard with Cover', 'clipboards', 55, null, 80, 'Forma', [], 'Hardboard clipboard with a cover that keeps paper tidy.', [['Size', 'A4']]],
  ['Lever Arch Files 10-Pack', 'filing-products', 289, 249, 45, 'Forma', [{ name: 'Colour', options: ['Black', 'Blue', 'Red', 'Green'] }], 'Sturdy A4 lever arch files with a robust mechanism.', [['Size', 'A4'], ['Spine', '70 mm']]],
  ['DL Envelopes 500-Pack', 'envelopes', 119, null, 60, 'Apex', [], 'Self-seal white DL envelopes.', [['Size', 'DL'], ['Quantity', '500']]],
  ['Mesh Desk Organiser', 'office-accessories', 199, null, 30, 'Forma', COLOURS, 'Multi-compartment organiser for pens, notes and cards.', [['Material', 'Steel mesh']]],
  ['A4 Exercise Books 72pg (10-Pack)', 'exercise-books', 149, null, 100, 'Scholar', [{ name: 'Ruling', options: ['Feint & margin', 'Squared', 'Blank'] }], 'Durable covers and 72 pages of quality paper.', [['Pages', '72'], ['Size', 'A4']]],
  ['School Stationery Starter Set', 'school-stationery', 169, 139, 50, 'Scholar', [], 'Pens, pencils, ruler, eraser and sharpener in one pack.', [['Items', '10']]],
  ['Fineliner Colour Set (24)', 'writing-supplies', 129, null, 65, 'Apex', [], 'Fine 0.4 mm liners in 24 vivid colours.', [['Tip', '0.4 mm'], ['Colours', '24']]],
  ['Pencil Case Pouch', 'school-accessories', 69, null, 90, 'Scholar', COLOURS, 'Zip pouch with roomy main compartment.', [['Material', 'Polyester']]],
  ['Over-Ear Wireless Headphones', 'headphones', 899, 749, 25, 'Pulsar', COLOURS, 'Bluetooth 5.3 over-ear headphones with deep bass and long battery life.', [['Connectivity', 'Bluetooth 5.3'], ['Battery', 'Up to 40 hours'], ['Weight', '240 g']]],
  ['Wired Earphones with Mic', 'headphones', 99, null, 80, 'Pulsar', [], 'In-ear earphones with in-line microphone.', [['Connector', '3.5 mm']]],
  ['Dual Wireless Lavalier Microphones', 'wireless-microphones', 749, 649, 20, 'Vox', [], 'Clip-on wireless microphone kit for video, interviews and streaming.', [['Range', 'Up to 50 m'], ['Receiver', 'USB-C / Lightning']]],
  ['Full HD 1080p Webcam', 'webcams', 549, null, 30, 'Lumen', [], 'Autofocus webcam with built-in dual microphones.', [['Resolution', '1080p / 30 fps'], ['Mount', 'Clip / tripod']]],
  ['Aluminium Laptop Stand', 'laptop-stands', 349, 299, 40, 'Elevate', [{ name: 'Finish', options: ['Silver', 'Space Grey'] }], 'Adjustable foldable stand that improves posture and cooling.', [['Material', 'Aluminium'], ['Fits', '10"–17"']]],
  ['15.6" Laptop Backpack', 'laptop-bags', 499, null, 35, 'Elevate', COLOURS, 'Water-resistant backpack with padded laptop sleeve and USB charging port.', [['Capacity', '25 L'], ['Fits', 'Up to 15.6"']]],
  ['Wireless Mouse 2.4 GHz', 'computer-accessories', 189, 149, 70, 'Lumen', COLOURS, 'Compact silent-click wireless mouse.', [['DPI', '1600'], ['Connectivity', '2.4 GHz USB']]],
  ['Mechanical-Feel Keyboard', 'computer-accessories', 399, null, 28, 'Lumen', [], 'Full-size keyboard with responsive keys and numeric pad.', [['Layout', 'Full size'], ['Connection', 'USB']]],
  ['Extended Gaming Mouse Pad XL', 'mouse-pads', 179, null, 45, 'Lumen', [], 'Stitched-edge desk mat, 80 × 30 cm.', [['Size', '800 × 300 mm']]],
  ['20W USB-C Fast Charger', 'charging-accessories', 199, null, 100, 'Pulsar', [], 'Compact USB-C wall charger for phones and tablets.', [['Output', '20 W']]],
  ['10,000 mAh Power Bank', 'charging-accessories', 349, 299, 50, 'Pulsar', COLOURS, 'Slim power bank with dual output and LED indicator.', [['Capacity', '10 000 mAh']]],
  ['Adjustable Phone Holder', 'phone-accessories', 119, null, 85, 'Elevate', [], 'Desk phone stand, folds flat for travel.', [['Fits', '4"–7" phones']]],
  ['4-Way Surge-Protected Adaptor', 'power-electrical', 229, null, 60, 'Voltex', [], 'Surge-protected multi-plug with 1.8 m cable.', [['Outlets', '4'], ['Cable', '1.8 m']]],
  ['Bluetooth Speaker Mini', 'electronics', 399, 349, 30, 'Pulsar', COLOURS, 'Portable speaker with big sound and 8-hour battery.', [['Battery', '8 hours']]],
  ['A5 Branded Diary 2027', 'diaries', 129, null, 75, 'Corporo', [{ name: 'Cover', options: ['Black', 'Navy', 'Burgundy'] }], 'Week-to-view diary with ribbon marker; ideal for corporate gifting.', [['Size', 'A5'], ['Year', '2027']]],
  ['Hardcover Notebook A5', 'notebooks', 89, null, 110, 'Corporo', COLOURS, 'Ruled hardcover notebook with elastic closure.', [['Pages', '192'], ['Size', 'A5']]],
  ['Promotional Metal Pen (Branding Available)', 'promotional-pens', 25, 19, 500, 'Corporo', COLOURS, 'Metal ballpoint pen. Logo branding available on bulk orders.', [['Min. branded qty', '50']]],
  ['750 ml Stainless Water Bottle', 'water-bottles', 189, 159, 90, 'Corporo', COLOURS, 'Double-wall vacuum insulated bottle.', [['Capacity', '750 ml'], ['Material', 'Stainless steel']]],
  ['Ceramic Coffee Mug 350 ml', 'coffee-mugs', 59, null, 140, 'Corporo', [{ name: 'Colour', options: ['White', 'Black'] }], 'Dishwasher-safe mug, ready for logo printing.', [['Capacity', '350 ml']]],
  ['Cotton Tote Bag', 'tote-bags', 49, null, 200, 'Corporo', [{ name: 'Colour', options: ['Natural', 'Black'] }], 'Reusable cotton tote with reinforced handles.', [['Material', '100% cotton']]],
  ['Executive Gift Set', 'branded-gifts', 599, 549, 20, 'Corporo', [], 'Pen, notebook and card holder in a presentation box.', [['Items', '3']]],
  ['Letterhead Pad A4 (100 sheets)', 'corporate-stationery', 99, null, 55, 'Corporo', [], 'Quality bond paper pad, suitable for custom printing.', [['Sheets', '100']]],
  ['A4 Hardcover Counter Book 192pg', 'books-pads', 119, null, 60, 'Scholar', [], 'Casebound ruled book for accounts and records.', [['Pages', '192']]],
  ['A4 Copy Paper 80gsm (Ream of 500)', 'copy-paper', 99, 89, 400, 'Papyrus', [], 'Bright-white multipurpose paper for printers and copiers.', [['Weight', '80 gsm'], ['Sheets', '500']]],
  ['Correction Tape 5 mm (6-Pack)', 'writing-correction', 69, null, 90, 'Apex', [], 'Smooth, instant dry correction tape.', [['Width', '5 mm'], ['Pack size', '6']]],
  ['Clear Packaging Tape 48 mm (6-Pack)', 'adhesives-tapes', 99, null, 85, 'Forma', [], 'Strong clear tape for parcels and boxes.', [['Width', '48 mm'], ['Length', '66 m']]],
  ['Glue Sticks 21 g (12-Pack)', 'adhesives-tapes', 79, 65, 75, 'Apex', [], 'Non-toxic washable glue sticks.', [['Weight', '21 g'], ['Pack size', '12']]],
];

function seed() {
  if (q.get('SELECT COUNT(*) n FROM categories').n === 0) {
    q.tx(() => {
      TREE.forEach(([name, slug, subs], i) => {
        const id = q.run('INSERT INTO categories (name, slug, sort) VALUES (?,?,?)', name, slug, i).lastInsertRowid;
        subs.forEach((s, j) => q.run('INSERT INTO categories (parent_id, name, slug, sort) VALUES (?,?,?,?)', id, s, slugify(s), j));
      });
      const FEATURED = new Set(['over-ear-wireless-headphones', 'dual-wireless-lavalier-microphones', 'full-hd-1080p-webcam', 'aluminium-laptop-stand', 'a5-branded-diary-2027', '750-ml-stainless-water-bottle', '10000-mah-power-bank', 'wireless-mouse-24-ghz', 'bluetooth-speaker-mini', 'executive-gift-set']);
      P.forEach(([name, cat, price, sale, stock, brand, variants, description, specs], i) => {
        const c = q.get('SELECT id FROM categories WHERE slug = ?', cat);
        if (!c) throw new Error('Seed category missing: ' + cat);
        const slug = slugify(name);
        q.run(`INSERT INTO products (sku, slug, name, description, specs, variants, brand, category_id, price_cents, sale_cents, stock, featured)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
          `SAMPLE-${String(i + 1).padStart(3, '0')}`, slug, name, description, JSON.stringify(specs), JSON.stringify(variants), brand, c.id,
          price * 100, sale ? sale * 100 : null, stock, FEATURED.has(slug) || sale ? 1 : 0);
      });
      q.run("INSERT OR IGNORE INTO discounts (code, percent, min_cents, active) VALUES ('WELCOME10', 10, 20000, 1)");
    });
    console.log('[seed] Categories and sample products created.');
  }

  const email = (process.env.ADMIN_EMAIL || 'admin@chigotech.co.za').toLowerCase();
  if (!q.get('SELECT id FROM users WHERE is_admin = 1')) {
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
    q.run('INSERT OR IGNORE INTO users (name, email, pass_hash, is_admin) VALUES (?,?,?,1)', 'Store Admin', email, bcrypt.hashSync(password, 12));
    q.run('UPDATE users SET is_admin = 1 WHERE email = ?', email);
    console.log('\n================ FIRST-RUN ADMIN ACCOUNT ================');
    console.log(`  Email:    ${email}`);
    console.log(`  Password: ${generated ? password + '   (generated — shown once, change it after login)' : '(from ADMIN_PASSWORD)'}`);
    console.log('  Admin dashboard: /admin');
    console.log('=========================================================\n');
  }
}

module.exports = { seed };
