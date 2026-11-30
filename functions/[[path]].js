// Serves index.html for every storefront URL with server-rendered SEO tags (title, description,
// canonical, Open Graph and Product structured data) so Google and social previews work.
import { PAGES, NOINDEX, seoBlock } from './_lib/seo.js';
import { PRODUCT_SELECT, rowToProduct } from './_lib/util.js';

export const onRequestGet = async ctx => {
  const { request, env } = ctx;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (/\.[a-z0-9]+$/i.test(path) || path.startsWith('/api') || path.startsWith('/admin') || path.startsWith('/img/')) return ctx.next();

  const seg = path.split('/').filter(Boolean);
  const origin = url.origin;
  let status = 200, meta;

  if (seg[0] === 'product' && seg.length === 2) {
    const p = await loadProduct(env, request, decodeURIComponent(seg[1]));
    if (p) {
      const img = p.images[0] ? new URL(p.images[0], origin).href : null;
      const avail = !p.track_stock || p.stock > 0;
      const desc = (p.description || `${p.name}${p.pack ? ', ' + p.pack : ''} – ${p.category} from BioTouch Pharma. Cash on Delivery all over Bangladesh.`).slice(0, 300);
      meta = seoBlock({ title: `${p.name}${p.pack ? ' ' + p.pack : ''} – ৳${p.price} | BioTouch Pharma`, desc, url: `${origin}/product/${p.id}`, image: img, type: 'product',
        ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, category: p.category, description: desc, ...(img ? { image: [img] } : {}),
          ...(p.manufacturer ? { manufacturer: { '@type': 'Organization', name: p.manufacturer } } : {}), brand: { '@type': 'Brand', name: 'Glamorous Health Care' },
          offers: { '@type': 'Offer', url: `${origin}/product/${p.id}`, priceCurrency: 'BDT', price: String(p.price), availability: avail ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'BioTouch Pharma' } } } });
    } else { status = 404; meta = seoBlock({ title: 'Product not found | BioTouch Pharma', desc: 'This product is not available.', url: origin + path, noindex: true }); }
  } else if (seg[0] === 'order' && seg.length === 2) {
    meta = seoBlock({ title: 'Your order | BioTouch Pharma', desc: 'Order confirmation.', url: origin + '/track', noindex: true });
  } else {
    const key = seg.join('/');
    if (key in PAGES && seg.length <= 1) {
      const [title, desc] = PAGES[key];
      meta = seoBlock({ title, desc, url: origin + (key ? '/' + key : '/'), noindex: NOINDEX.has(key) });
    } else { status = 404; meta = seoBlock({ title: 'Page not found | BioTouch Pharma', desc: 'Page not found.', url: origin + path, noindex: true }); }
  }

  const res = await env.ASSETS.fetch(new URL('/', request.url));
  let html = await res.text();
  html = html.replace(/<!--SEO_START-->[\s\S]*?<!--SEO_END-->/, () => meta);
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
};

async function loadProduct(env, request, id) {
  try {
    if (env.DB) { const r = await env.DB.prepare(PRODUCT_SELECT + ' WHERE p.id=? AND p.is_active=1').bind(id).first(); return r ? rowToProduct(r) : null; }
    const d = await (await env.ASSETS.fetch(new URL('/data/products.json', request.url))).json();
    return d.products.find(p => p.id === id) || null;
  } catch { return null; }
}
