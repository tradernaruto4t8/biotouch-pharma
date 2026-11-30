// Admin authentication: password from env secret, HMAC-signed HttpOnly session cookie.
import { fail, needDB } from './util.js';
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let r = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}
export async function makeSession(env, ttlSec = 8 * 3600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = await hmac(env.SESSION_SECRET, 'bt-admin.' + exp);
  return { token: `${exp}.${sig}`, exp };
}
export async function verifySession(env, request) {
  if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)bt_admin=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(env.SESSION_SECRET, 'bt-admin.' + exp));
}
export const sessionCookie = (token, maxAge) => `bt_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

// Require a valid admin session; for writes also require same-origin.
export async function requireAdmin(ctx) {
  const { env, request } = ctx;
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return fail(503, 'Admin is not configured. Set ADMIN_PASSWORD and SESSION_SECRET in Cloudflare.', { code: 'no_admin' });
  if (!(await verifySession(env, request))) return fail(401, 'Please sign in.');
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return fail(403, 'Cross-origin request blocked.');
  }
  needDB(env);
  return null;
}
