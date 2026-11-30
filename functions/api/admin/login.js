import { json, fail, handle, needDB, readJson } from '../../_lib/util.js';
import { makeSession, safeEqual, sessionCookie } from '../../_lib/auth.js';

export const onRequestPost = handle(async ({ request, env }) => {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return fail(503, 'Admin is not configured. Set ADMIN_PASSWORD and SESSION_SECRET in Cloudflare.', { code: 'no_admin' });
  const db = needDB(env);
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail(403, 'Cross-origin request blocked.');
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const now = Math.floor(Date.now() / 1000);
  await db.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - 900).run();
  const n = await db.prepare('SELECT COUNT(*) c FROM login_attempts WHERE ip=?').bind(ip).first();
  if (n.c >= 5) return fail(429, 'Too many failed attempts. Try again in 15 minutes.');
  const { password } = await readJson(request, 2000);
  if (!safeEqual(String(password || ''), env.ADMIN_PASSWORD)) {
    await db.prepare('INSERT INTO login_attempts (ip,at) VALUES (?,?)').bind(ip, now).run();
    return fail(401, 'Wrong password.');
  }
  await db.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip).run();
  const { token } = await makeSession(env);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(token, 8 * 3600) });
});
