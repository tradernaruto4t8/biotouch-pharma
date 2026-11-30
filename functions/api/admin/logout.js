import { json } from '../../_lib/util.js';
import { sessionCookie } from '../../_lib/auth.js';
export const onRequestPost = async () => json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });
