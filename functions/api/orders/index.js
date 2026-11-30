import { json, fail, handle, needDB, readJson, getSettings, normPhone, clean, newOrderId, DISTRICTS } from '../../_lib/util.js';
import { orderView } from '../../_lib/orders.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const db = needDB(env);
  const b = await readJson(request, 60_000);
  if (b.website) return fail(400, 'Invalid request.');           // honeypot field, humans leave it empty

  // ---- validate customer ----
  const errors = {};
  const name = clean(b.name, 80);
  const phone = normPhone(b.phone);
  const altRaw = clean(b.alt_phone, 20);
  const alt = altRaw ? normPhone(altRaw) : null;
  const district = clean(b.district, 40), area = clean(b.area, 80), address = clean(b.address, 300), notes = clean(b.notes, 300);
  if (name.length < 2) errors.name = 'Enter your full name.';
  if (!phone) errors.phone = 'Enter a valid Bangladesh mobile number, like 01XXXXXXXXX.';
  if (altRaw && !alt) errors.alt_phone = 'Alternative number is not valid.';
  if (!DISTRICTS.includes(district)) errors.district = 'Choose your district.';
  if (area.length < 2) errors.area = 'Enter your upazila or area.';
  if (address.length < 10) errors.address = 'Enter your full delivery address (house, road, area).';
  if (b.payment_method && b.payment_method !== 'cod') errors.payment_method = 'Only Cash on Delivery is available.';
  const idem = clean(b.idem, 64);
  if (idem.length < 8) errors.idem = 'Missing order token. Please reload the page.';

  // ---- validate items ----
  const want = new Map();
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) errors.items = 'Your order is empty.';
  else for (const it of b.items) {
    const q = Number(it.qty), id = clean(it.id, 80);
    if (!id || !Number.isInteger(q) || q < 1 || q > 20) { errors.items = 'Invalid quantity.'; break; }
    want.set(id, Math.min(20, (want.get(id) || 0) + q));
  }
  if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });

  // ---- idempotency: a repeated submit returns the same order ----
  const dup = await db.prepare('SELECT id FROM orders WHERE idem_key=?').bind(idem).first();
  if (dup) return json({ ok: true, duplicate: true, order: await orderView(db, dup.id) });

  // ---- price from the database, never from the browser ----
  const ids = [...want.keys()];
  const { results: prods } = await db.prepare(`SELECT * FROM products WHERE is_active=1 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
  const byId = Object.fromEntries(prods.map(p => [p.id, p]));
  for (const id of ids) {
    const p = byId[id];
    if (!p) return fail(409, 'A product in your order is no longer available. Please review your cart.', { code: 'unavailable', product: id });
    if (p.track_stock && p.stock < want.get(id)) return fail(409, p.stock > 0 ? `Only ${p.stock} of “${p.name}” left in stock.` : `“${p.name}” is out of stock.`, { code: 'stock', product: id, available: p.stock });
  }
  const settings = await getSettings(env);
  const lines = ids.map(id => ({ p: byId[id], q: want.get(id) }));
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.q, 0);
  const delivery = settings.delivery_charge, total = subtotal + delivery;

  // ---- atomic write: order + items + stock decrement (CHECK stock>=0 aborts the whole batch on oversell) ----
  for (let attempt = 0; attempt < 4; attempt++) {
    const id = newOrderId();
    const stmts = [
      db.prepare(`INSERT INTO orders (id,idem_key,name,phone,alt_phone,district,area,address,notes,subtotal,delivery,total,payment_method,payment_status,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'cod','unpaid','pending')`)
        .bind(id, idem, name, phone, alt, district, area, address, notes || null, subtotal, delivery, total),
      ...lines.map(l => db.prepare('INSERT INTO order_items (order_id,product_id,name,pack,unit_price,qty) VALUES (?,?,?,?,?,?)').bind(id, l.p.id, l.p.name, l.p.pack, l.p.price, l.q)),
      ...lines.filter(l => l.p.track_stock).map(l => db.prepare('UPDATE products SET stock = stock - ?, updated_at=datetime(\'now\') WHERE id=?').bind(l.q, l.p.id)),
      db.prepare('INSERT INTO order_events (order_id,event) VALUES (?,?)').bind(id, 'Order placed (Cash on Delivery)')
    ];
    try { await db.batch(stmts); return json({ ok: true, order: await orderView(db, id) }, 201); }
    catch (e) {
      const m = String(e.message || e);
      if (/idem_key/.test(m)) { const d = await db.prepare('SELECT id FROM orders WHERE idem_key=?').bind(idem).first(); if (d) return json({ ok: true, duplicate: true, order: await orderView(db, d.id) }); }
      if (/CHECK/i.test(m)) return fail(409, 'Sorry, someone just bought the last items. Please review your cart.', { code: 'stock' });
      if (/UNIQUE/i.test(m) && /orders\.id/.test(m)) continue;     // extremely rare ID clash: try a new ID
      throw e;
    }
  }
  return fail(500, 'Could not create the order. Please try again.');
});
