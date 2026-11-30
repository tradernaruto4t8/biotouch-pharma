import { json, handle, getSettings, rowToProduct, publicProduct, PRODUCT_SELECT } from '../_lib/util.js';

// Public catalogue. Falls back to the bundled products.json until the D1 database is connected.
export const onRequestGet = handle(async ({ env, request }) => {
  const settings = await getSettings(env);
  if (!env.DB) {
    const r = await env.ASSETS.fetch(new URL('/data/products.json', request.url));
    const d = await r.json();
    return json({ ok: true, live: false, settings: { ...d.settings, ...settings }, products: d.products }, 200, { 'cache-control': 'no-cache' });
  }
  const { results } = await env.DB.prepare(PRODUCT_SELECT + ' WHERE p.is_active=1 ORDER BY p.created_at DESC').all();
  return json({ ok: true, live: true, settings, products: results.map(rowToProduct).map(publicProduct) }, 200, { 'cache-control': 'no-cache' });
});
