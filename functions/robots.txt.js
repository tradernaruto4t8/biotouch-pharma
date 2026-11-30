export const onRequestGet = ({ request }) => new Response(
`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /cart\nDisallow: /checkout\nDisallow: /track\nDisallow: /order/\n\nSitemap: ${new URL(request.url).origin}/sitemap.xml\n`,
{ headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
