import { json, fail, handle, needDB, normPhone } from '../../_lib/util.js';
import { orderView } from '../../_lib/orders.js';

// Customer order tracking: needs the order ID and the mobile number used at checkout.
export const onRequestGet = handle(async ({ params, request, env }) => {
  const db = needDB(env);
  const id = String(params.id || '').toUpperCase().slice(0, 30);
  const phone = normPhone(new URL(request.url).searchParams.get('phone'));
  const o = phone && await orderView(db, id);
  if (!o || (o.phone !== phone && o.alt_phone !== phone)) return fail(404, 'No order found with that ID and mobile number.');
  delete o.admin_note;
  return json({ ok: true, order: o });
});
