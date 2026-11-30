import { json, fail, handle, readJson, getSettings, clean, normPhone } from '../../_lib/util.js';
import { requireAdmin } from '../../_lib/auth.js';
export const onRequestGet = handle(async ctx => { const bad = await requireAdmin(ctx); if (bad) return bad; return json({ ok: true, settings: await getSettings(ctx.env) }); });
export const onRequestPut = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const b = await readJson(ctx.request, 3000);
  const d = Number(b.delivery_charge);
  if (!Number.isInteger(d) || d < 0 || d > 5000) return fail(422, 'Delivery charge must be a whole number from 0 to 5000.');
  const wa = String(b.whatsapp || '').replace(/\D/g, '');
  if (!/^8801[3-9]\d{8}$/.test(wa)) return fail(422, 'WhatsApp number must look like 8801XXXXXXXXX.');
  const phone = normPhone(b.phone); if (!phone) return fail(422, 'Enter a valid phone number.');
  const kv = { delivery_charge: String(d), whatsapp: wa, phone, announcement: clean(b.announcement, 120) };
  await ctx.env.DB.batch(Object.entries(kv).map(([k, v]) => ctx.env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k, v)));
  return json({ ok: true, settings: await getSettings(ctx.env) });
});
