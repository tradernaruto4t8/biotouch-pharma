import { json, handle } from '../../_lib/util.js';
import { requireAdmin } from '../../_lib/auth.js';
export const onRequestGet = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const db = ctx.env.DB;
  const { results } = await db.prepare('SELECT status, COUNT(*) c, COALESCE(SUM(total),0) t FROM orders GROUP BY status').all();
  const by = Object.fromEntries(results.map(r => [r.status, r]));
  const g = s => by[s]?.c || 0;
  const total = results.reduce((s, r) => s + r.c, 0);
  const low = await db.prepare('SELECT id,name,stock FROM products WHERE track_stock=1 AND stock<=5 AND is_active=1 ORDER BY stock').all();
  const prods = await db.prepare('SELECT COUNT(*) c FROM products').first();
  return json({ ok: true, total, pending: g('pending'), confirmed: g('confirmed'), shipped: g('shipped'), delivered: g('delivered'), cancelled: g('cancelled'),
    delivered_value: by.delivered?.t || 0, open_value: (by.pending?.t || 0) + (by.confirmed?.t || 0) + (by.shipped?.t || 0), products: prods.c, low_stock: low.results });
});
