import { json, handle, readJson, rowToProduct, PRODUCT_SELECT } from '../../../_lib/util.js';
import { requireAdmin } from '../../../_lib/auth.js';
import { validateProduct, slugify } from '../../../_lib/products.js';

export const onRequestGet = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const { results } = await ctx.env.DB.prepare(PRODUCT_SELECT + ' ORDER BY p.created_at DESC').all();
  return json({ ok: true, products: results.map(rowToProduct) });
});

export const onRequestPost = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const db = ctx.env.DB;
  const v = validateProduct(await readJson(ctx.request, 20_000));
  if (v.errors) return json({ ok: false, error: 'Please fix the highlighted fields.', fields: v.errors }, 422);
  const p = v.value;
  const base = slugify(p.name) || 'product'; let id = base, n = 1;
  while (await db.prepare('SELECT 1 x FROM products WHERE id=?').bind(id).first()) id = `${base}-${++n}`;
  await db.prepare(`INSERT INTO products (id,name,category,product_type,pack,price,original_price,track_stock,stock,description,keywords,manufacturer,composition,usage,storage,warnings,images,is_featured,is_best_seller,is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(id, p.name, p.category, p.product_type, p.pack, p.price, p.original_price, p.track_stock, p.stock, p.description, p.keywords, p.manufacturer, p.composition, p.usage, p.storage, p.warnings, JSON.stringify(p.images), p.is_featured, p.is_best_seller, p.is_active).run();
  return json({ ok: true, id }, 201);
});
