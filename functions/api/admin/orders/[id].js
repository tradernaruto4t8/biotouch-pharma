import { json, fail, handle, readJson, clean } from '../../../_lib/util.js';
import { requireAdmin } from '../../../_lib/auth.js';
import { orderView } from '../../../_lib/orders.js';

const STATUS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const PAY = ['unpaid', 'paid', 'refunded'];

export const onRequestGet = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const o = await orderView(ctx.env.DB, ctx.params.id);
  return o ? json({ ok: true, order: o }) : fail(404, 'Order not found.');
});

export const onRequestPatch = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const db = ctx.env.DB, id = ctx.params.id;
  const b = await readJson(ctx.request, 5000);
  const o = await db.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if (!o) return fail(404, 'Order not found.');
  const stmts = [], notes = [];
  let status = o.status, pay = o.payment_status;

  if (b.status !== undefined) {
    if (!STATUS.includes(b.status)) return fail(400, 'Invalid status.');
    status = b.status;
  }
  if (b.payment_status !== undefined) {
    if (!PAY.includes(b.payment_status)) return fail(400, 'Invalid payment status.');
    pay = b.payment_status;
  }
  const { results: items } = await db.prepare('SELECT product_id,qty FROM order_items WHERE order_id=?').bind(id).all();
  let restored = o.stock_restored;
  if (status !== o.status) {
    notes.push(`Status changed: ${o.status} → ${status}`);
    if (status === 'cancelled' && !restored) {                       // give stock back once
      items.forEach(i => stmts.push(db.prepare('UPDATE products SET stock=stock+? WHERE id=? AND track_stock=1').bind(i.qty, i.product_id)));
      restored = 1;
    } else if (o.status === 'cancelled' && status !== 'cancelled' && restored) {   // re-take stock; CHECK aborts if not enough
      items.forEach(i => stmts.push(db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND track_stock=1').bind(i.qty, i.product_id)));
      restored = 0;
    }
  }
  if (pay !== o.payment_status) notes.push(`Payment status: ${o.payment_status} → ${pay}`);
  const adminNote = b.admin_note !== undefined ? clean(b.admin_note, 500) : o.admin_note;
  if (b.admin_note !== undefined && adminNote !== (o.admin_note || '')) notes.push('Admin note updated');
  stmts.push(db.prepare("UPDATE orders SET status=?,payment_status=?,admin_note=?,stock_restored=?,updated_at=datetime('now') WHERE id=?").bind(status, pay, adminNote || null, restored, id));
  notes.forEach(n => stmts.push(db.prepare('INSERT INTO order_events (order_id,event) VALUES (?,?)').bind(id, n)));
  try { await db.batch(stmts); }
  catch (e) { if (/CHECK/i.test(String(e.message))) return fail(409, 'Not enough stock to reopen this order.'); throw e; }
  return json({ ok: true, order: await orderView(db, id) });
});
