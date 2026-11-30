export const onRequestGet = async ({ env, params }) => {
  if (!env.DB || !/^[a-f0-9]{20}$/.test(params.id)) return new Response('Not found', { status: 404 });
  const r = await env.DB.prepare('SELECT mime,data FROM images WHERE id=?').bind(params.id).first();
  if (!r) return new Response('Not found', { status: 404 });
  const bin = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
  return new Response(bin, { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
};
