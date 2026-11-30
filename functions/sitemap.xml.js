import { PAGES, NOINDEX } from './_lib/seo.js';
export const onRequestGet = async ({ env, request }) => {
  const o = new URL(request.url).origin; const urls = [];
  for (const k of Object.keys(PAGES)) if (!NOINDEX.has(k)) urls.push([k ? `${o}/${k}` : `${o}/`, null]);
  try {
    let rows;
    if (env.DB) rows = (await env.DB.prepare('SELECT id, updated_at FROM products WHERE is_active=1').all()).results;
    else rows = (await (await env.ASSETS.fetch(new URL('/data/products.json', request.url))).json()).products.map(p => ({ id: p.id }));
    rows.forEach(r => urls.push([`${o}/product/${r.id}`, r.updated_at ? r.updated_at.slice(0, 10) : null]));
  } catch {}
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
