import { json, fail, handle, readJson } from '../../_lib/util.js';
import { requireAdmin } from '../../_lib/auth.js';

const MAGIC = { 'image/jpeg': [0xFF, 0xD8, 0xFF], 'image/png': [0x89, 0x50, 0x4E, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46] };
export const onRequestPost = handle(async ctx => {
  const bad = await requireAdmin(ctx); if (bad) return bad;
  const { data, mime } = await readJson(ctx.request, 900_000);
  if (!MAGIC[mime] || typeof data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(data)) return fail(400, 'Upload a JPEG, PNG or WebP image.');
  if (data.length > 700_000) return fail(413, 'Image is too large (max about 500 KB after resizing).');
  const head = atob(data.slice(0, 16));
  if (!MAGIC[mime].every((b, i) => head.charCodeAt(i) === b)) return fail(400, 'File content does not match its type.');
  const id = [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
  await ctx.env.DB.prepare('INSERT INTO images (id,mime,data) VALUES (?,?,?)').bind(id, mime, data).run();
  return json({ ok: true, url: `/img/${id}` }, 201);
});
