import { json, fail, handle, readJson } from '../../../_lib/util.js';
import { requireAdmin } from '../../../_lib/auth.js';
import { validateProduct } from '../../../_lib/products.js';

export const onRequestPut = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const db = ctx.env.DB, id = ctx.params.id;
  if (!(await db.prepare('SELECT 1 x FROM products WHERE id=?').bind(id).first())) return fail(404, 'Product not found.');
  const v = validateProduct(await readJson(ctx.request, 20_000));
  if (v.errors) return json({ ok: false, error: 'Please fix the highlighted fields.', fields: v.errors }, 422);
  const p = v.value;
  await db.prepare(`UPDATE products SET name=?,category=?,product_type=?,pack=?,price=?,original_price=?,track_stock=?,stock=?,description=?,keywords=?,manufacturer=?,composition=?,usage=?,storage=?,warnings=?,images=?,is_featured=?,is_best_seller=?,is_active=?,updated_at=datetime('now') WHERE id=?`)
    .bind(p.name, p.category, p.product_type, p.pack, p.price, p.original_price, p.track_stock, p.stock, p.description, p.keywords, p.manufacturer, p.composition, p.usage, p.storage, p.warnings, JSON.stringify(p.images), p.is_featured, p.is_best_seller, p.is_active, id).run();
  return json({ ok: true });
});

export const onRequestDelete = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  await ctx.env.DB.prepare('DELETE FROM products WHERE id=?').bind(ctx.params.id).run();   // past orders keep their own copy of name/price
  return json({ ok: true });
});
