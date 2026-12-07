# CHIGO TECH store

Node.js (22.13+) e-commerce store: Express, EJS, SQLite (built in), PayFast payments.

## Run it
    npm install
    npm start          # http://localhost:3000

Edit `.env` first (WhatsApp number, contact details, PayFast, site URL).

## Admin
Sign in at `/account/login` with the admin details in `.env` (first run only creates it). Then open **/admin** to:
add and edit products (with photo upload), set promotional prices, manage categories (with photos for the homepage tiles),
inventory and prices in bulk, orders, customers, discount codes, contact messages, and CSV/supplier feed import.
Change the admin password under My account after first login.

## Go live checklist
1. Replace the SAMPLE products (SKU `SAMPLE-xxx`) with real ones, using only photos you are authorised to use.
2. PayFast: create a merchant account, put your Merchant ID, Key and passphrase in `.env`, set `PAYFAST_MODE=live`.
   Your site must be on public HTTPS so PayFast can reach `/payfast/itn`.
3. Set `SITE_URL`, WhatsApp number and contact details in `.env`.
4. Host on any Node host with a persistent disk (keep the `data/` and `public/uploads/` folders; back them up).
5. Review the policy pages in `views/pages/` with your own business details and legal advice.

## Supplier feed
Upload a CSV in Admin > Supplier feed (see `public/sample-feed.csv`), or set `FEED_URL` and schedule `npm run sync`.

## Not included
Brand logos in "Brands we stock" show brand names from your products; add authorised logos yourself.
Courier integration and email notifications are not built in (orders appear in Admin).

## Deploy (easiest)
This is a Node app with a database, so it needs a Node host with a persistent disk (Render, Railway, Fly.io, a VPS).
- **Render:** push this folder to a GitHub repo, then New > Blueprint and pick the repo. `render.yaml` sets up the web service and a disk
  (a paid plan is needed for the disk). Fill in ADMIN_PASSWORD and the other prompted values. Then add your domain.
- **Docker/VPS:** `docker build -t chigo-tech .` then `docker run -d -p 3000:3000 -v chigo:/data --env-file .env chigo-tech`
Uploaded photos and the database are stored in `DATA_DIR` (keep and back up that folder).
