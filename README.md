# BioTouch Pharma — storefront, checkout and order management

Cloudflare Pages (static site) + Pages Functions (the "Worker" code in `/functions`) + D1 (database).
No Node.js is needed to *run* the site. Node is only needed for the optional Wrangler command line tool.

```
public/            ← the website that visitors get (only this folder is published)
  index.html  css/app.css  js/app.js  assets/  data/products.json  _headers
  admin/           ← admin dashboard (index.html, admin.js, admin.css)
functions/         ← backend (runs on Cloudflare): orders, admin API, SEO, sitemap
schema.sql         ← database tables + your 2 existing products
wrangler.toml      ← Cloudflare project config (you must paste your D1 database id)
tools/dev-server.mjs   ← optional offline test server (Node 22.5+)
tests/             ← the browser tests I ran (need Playwright)
```

## Deploy — step by step

> Dashboard **drag-and-drop upload does NOT support the `functions` folder** (Cloudflare docs).
> Use **Git integration (recommended)** or **Wrangler**. Both are below.

### 1. Create the D1 database
Dashboard → **Storage & Databases → D1 SQL Database → Create database**, name it `biotouch`.
Copy its **Database ID**. (CLI alternative: `npx wrangler d1 create biotouch`.)

### 2. Put the Database ID into `wrangler.toml`
```toml
[[d1_databases]]
binding = "DB"                    # keep exactly "DB" – the code uses env.DB
database_name = "biotouch"
database_id = "PASTE-YOUR-ID-HERE"
```
Because `wrangler.toml` exists, it is the source of truth for the binding; you do not add the
binding again in the dashboard.

### 3. Create the tables and load your products
Dashboard → D1 → `biotouch` → **Console**, paste the whole of `schema.sql`, run it.
(CLI alternative: `npx wrangler d1 execute biotouch --remote --file=./schema.sql`.)
It is safe to run twice. It creates the tables and inserts Ketosh CT Soap (৳642) and Lulicad TB Cream (৳450)
with delivery charge ৳120.

### 4. Create the Pages project and deploy
**A. Git (recommended):** push this folder to a GitHub repo → Dashboard → **Workers & Pages → Create → Pages →
Connect to Git** → pick the repo → Framework preset **None**, Build command **empty**, Build output directory **`public`** → Save and Deploy.
**B. Wrangler:** `npm install` then `npx wrangler login` then `npm run deploy`.

### 5. Set the two secrets (admin login)
Pages project → **Settings → Variables and Secrets → Add** (Production), tick **Encrypt**:

| Name | Value |
|---|---|
| `ADMIN_PASSWORD` | a long password only you know (this is your admin login) |
| `SESSION_SECRET` | a random string, e.g. output of `openssl rand -hex 32` (any 40+ random characters) |

(CLI: `npx wrangler pages secret put ADMIN_PASSWORD --project-name biotouch-pharma`.)
**Redeploy** afterwards (Deployments → … → Retry deployment, or push a commit) so the secrets and binding apply.
Never put these in any file in the repo.

### 6. Verify (2 minutes)
1. Open `https://YOUR-SITE.pages.dev/` – products show.
2. Open `/admin/`, sign in with `ADMIN_PASSWORD`. If it says "Admin setup needed", step 2 or 5 is incomplete.
3. Place a test Cash on Delivery order. It must show an Order ID, and appear in **Admin → Orders**.
4. Open `/sitemap.xml` and `/robots.txt`.
5. In Admin → Orders set the test order to *Cancelled*.

### 7. Custom domain
Pages project → **Custom domains**. Sitemap, robots.txt and canonical links use whatever domain the visitor is on.
Submit `https://YOURDOMAIN/sitemap.xml` in Google Search Console.

## Using the admin (`/admin/`)
- **Dashboard** – total / pending / confirmed / shipped / delivered / cancelled, order values, low stock.
- **Orders** – search by ID/name/phone, open an order, set status and payment status (Unpaid / Paid / Refunded), internal note, history log, WhatsApp the customer. Cancelling returns tracked stock automatically.
- **Products** – add / edit / delete, prices, original price (discount badge appears ONLY if original > price), images (resized in the browser, stored in D1), category, featured, Best Seller, show/hide.
- **Stock** – tick *Track stock* and enter the quantity. The shop then blocks overselling atomically. Untracked products show "Available to order".
- **Settings** – delivery charge (default ৳120), WhatsApp number, phone, top-bar text.
- Sessions last 8 hours; 5 wrong passwords lock that IP for 15 minutes.

## Run it locally (optional)
`node tools/dev-server.mjs` (Node 22.5+) → http://localhost:8788, admin password `dev-password`.
This runs the real `/functions` code against a local SQLite file that imitates D1.
Or with Wrangler: copy `.dev.vars.example` to `.dev.vars`, `npm run db:init:local`, `npx wrangler pages dev public`.

## What still needs YOU (manual)
1. **Everything in steps 1–5 above** (D1 database, database id in `wrangler.toml`, schema, Pages project, two secrets).
2. **Product facts** – description, directions for use, storage, warnings are empty and are *hidden* on the site until you enter verified text in Admin → Products. Two items were copied from the pack photos you supplied and shown as "as printed on the pack": Ketosh composition and Lulicad manufacturer (Aroma Remedies, Dabhel, Daman, India). Please confirm they are correct and that you are legally permitted to sell/list them. Add genuine stock numbers if you want stock tracking.
3. **Policies** – Privacy, Terms, Returns, Delivery pages use neutral wording and make no promises (no return-day limit, no delivery-time promise). Have them reviewed and fill your real terms.
4. **Online payment (bKash / Nagad / card)** – NOT implemented. Only Cash on Delivery exists. A real gateway needs a merchant account and integration; nothing fake is shown.
5. **New-order alerts** – the system does not email/SMS/WhatsApp you automatically. Check **Admin → Orders** regularly (or add a notification service later).
6. **Spam control** – protection is a hidden honeypot field + duplicate-order key + server validation. For a busy public site, add Cloudflare Turnstile / WAF rate-limiting rules.
7. **Images** – uploads are stored in D1 (≈500 KB each after resizing). For hundreds of products move images to Cloudflare R2.
8. **Reviews** – none are shown (no genuine reviews exist yet); no review form was built.
9. **Social previews** – add a 1200×630 `public/assets/og.jpg` if you want a branded share image (product pages already use the product photo).
