import { json, handle } from '../../_lib/util.js';
import { verifySession } from '../../_lib/auth.js';
export const onRequestGet = handle(async ({ env, request }) =>
  json({ ok: true, configured: !!(env.ADMIN_PASSWORD && env.SESSION_SECRET && env.DB), db: !!env.DB, signedIn: await verifySession(env, request) }));
