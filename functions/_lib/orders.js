export async function orderView(db, id, withEvents = true) {
  const o = await db.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if (!o) return null;
  const { results: items } = await db.prepare('SELECT product_id,name,pack,unit_price,qty FROM order_items WHERE order_id=? ORDER BY id').bind(id).all();
  const out = { ...o, items };
  delete out.idem_key; delete out.stock_restored;
  if (withEvents) { const { results } = await db.prepare('SELECT event,created_at FROM order_events WHERE order_id=? ORDER BY id').bind(id).all(); out.events = results; }
  return out;
}
