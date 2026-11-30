import { json, handle } from '../../../_lib/util.js';
import { requireAdmin } from '../../../_lib/auth.js';
export const onRequestGet = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const u = new URL(ctx.request.url).searchParams;
  const status = u.get('status'), q = (u.get('q') || '').trim().slice(0, 60);
  const where = [], args = [];
  if (status && status !== 'all') { where.push('status=?'); args.push(status); }
  if (q) { where.push('(id LIKE ? OR name LIKE ? OR phone LIKE ? OR alt_phone LIKE ?)'); const l = `%${q}%`; args.push(l, l, l, l); }
  const sql = `SELECT id,name,phone,district,total,status,payment_status,created_at,(SELECT SUM(qty) FROM order_items WHERE order_id=orders.id) AS qty FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC LIMIT 200`;
  const { results } = await ctx.env.DB.prepare(sql).bind(...args).all();
  return json({ ok: true, orders: results });
});
