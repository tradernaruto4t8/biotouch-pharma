-- BioTouch Pharma · Cloudflare D1 schema (safe to re-run)
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,                 -- url slug, e.g. ketosh-ct-soap
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  product_type TEXT,
  pack TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  original_price INTEGER,              -- only shown when greater than price
  track_stock INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  description TEXT,
  keywords TEXT,
  manufacturer TEXT,
  composition TEXT,
  usage TEXT,
  storage TEXT,
  warnings TEXT,
  images TEXT NOT NULL DEFAULT '[]',   -- JSON array of image URLs
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_best_seller INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS images (
  id TEXT PRIMARY KEY, mime TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,                 -- BT-YYMMDD-XXXXXX
  idem_key TEXT UNIQUE,
  name TEXT NOT NULL, phone TEXT NOT NULL, alt_phone TEXT,
  district TEXT NOT NULL, area TEXT NOT NULL, address TEXT NOT NULL, notes TEXT,
  subtotal INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',     -- unpaid | paid | refunded
  status TEXT NOT NULL DEFAULT 'pending',            -- pending | confirmed | shipped | delivered | cancelled
  stock_restored INTEGER NOT NULL DEFAULT 0,
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL, name TEXT NOT NULL, pack TEXT, unit_price INTEGER NOT NULL, qty INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);

INSERT OR IGNORE INTO settings(key,value) VALUES
  ('delivery_charge','120'),('whatsapp','8801718878735'),('phone','01718878735'),
  ('email','biotouchpharma@gmail.com'),
  ('announcement','Delivery all over Bangladesh');

-- Existing products from the original site (prices, pack sizes and photos preserved)
INSERT OR IGNORE INTO products (id,name,category,pack,price,manufacturer,composition,images,is_featured,keywords) VALUES
 ('ketosh-ct-soap','Ketosh CT Soap','Soap','100 gm',642,NULL,
  'Ketoconazole 2%, Cetrimide 0.5%, Clobetasol propionate 0.05% (as printed on the pack)',
  '["/assets/products/ketosh-ct-soap.webp","/assets/products/ketosh-ct-soap-photo.webp"]',1,'ketosh soap ct glamorous'),
 ('lulicad-tb-cream','Lulicad TB Cream','Cream','30 gm',450,
  'Aroma Remedies, Dabhel, Daman, India (as printed on the pack)',NULL,
  '["/assets/products/lulicad-tb-cream.webp","/assets/products/lulicad-tb-cream-photo.webp"]',1,'lulicad tb cream glamorous');
