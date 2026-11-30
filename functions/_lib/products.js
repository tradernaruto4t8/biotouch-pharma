import { clean } from './util.js';
export const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const nul = (s, n) => { const v = clean(s, n); return v || null; };
const int = v => (v === '' || v === null || v === undefined ? NaN : Number(v));

export function validateProduct(b) {
  const e = {};
  const name = clean(b.name, 120), category = clean(b.category, 40);
  if (name.length < 2) e.name = 'Name is required.';
  if (!category) e.category = 'Category is required.';
  const price = int(b.price);
  if (!Number.isInteger(price) || price < 0 || price > 10_000_000) e.price = 'Enter a whole-number price in ৳.';
  let orig = int(b.original_price); orig = Number.isInteger(orig) && orig > price ? orig : null;   // only keep a genuine discount
  const track = b.track_stock ? 1 : 0;
  let stock = int(b.stock); if (!Number.isInteger(stock) || stock < 0) stock = track ? NaN : 0;
  if (track && !Number.isInteger(stock)) e.stock = 'Enter the stock quantity (0 or more).';
  const images = (Array.isArray(b.images) ? b.images : []).map(x => clean(x, 300)).filter(x => /^(\/|https:\/\/)/.test(x)).slice(0, 8);
  if (Object.keys(e).length) return { errors: e };
  return { value: {
    name, category, product_type: nul(b.product_type, 40), pack: clean(b.pack, 40), price, original_price: orig,
    track_stock: track, stock: Number.isInteger(stock) ? stock : 0,
    description: nul(b.description, 2000), keywords: nul(b.keywords, 200), manufacturer: nul(b.manufacturer, 200), composition: nul(b.composition, 1000),
    usage: nul(b.usage, 1000), storage: nul(b.storage, 500), warnings: nul(b.warnings, 1000), images,
    is_featured: b.is_featured ? 1 : 0, is_best_seller: b.is_best_seller ? 1 : 0, is_active: b.is_active === false || b.is_active === 0 ? 0 : 1
  } };
}
