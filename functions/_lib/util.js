// Shared helpers for BioTouch Pages Functions.
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (status, error, extra = {}) => json({ ok: false, error, ...extra }, status);

export function needDB(env) {
  if (!env.DB) throw Object.assign(new Error('Order database is not configured yet.'), { status: 503, code: 'no_db' });
  return env.DB;
}

export async function readJson(request, max = 2_000_000) {
  const ct = request.headers.get('content-type') || '';
  if (!ct.includes('application/json')) throw Object.assign(new Error('JSON body required'), { status: 415 });
  const text = await request.text();
  if (text.length > max) throw Object.assign(new Error('Request too large'), { status: 413 });
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

// Wrap a handler so thrown errors become JSON responses.
export const handle = fn => async ctx => {
  try { return await fn(ctx); }
  catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    return fail(status, status === 500 ? 'Something went wrong. Please try again.' : e.message, e.code ? { code: e.code } : {});
  }
};

export async function getSettings(env) {
  const out = { delivery_charge: 120, whatsapp: '8801718878735', phone: '01718878735', email: 'biotouchpharma@gmail.com', announcement: 'Delivery all over Bangladesh' };
  if (!env.DB) return out;
  try {
    const { results } = await env.DB.prepare('SELECT key,value FROM settings').all();
    for (const r of results) out[r.key] = r.key === 'delivery_charge' ? Number(r.value) : r.value;
  } catch {}
  return out;
}

export function rowToProduct(r) {
  let images = []; try { images = JSON.parse(r.images || '[]'); } catch {}
  return { ...r, images, sold: r.sold || 0 };
}

export const PRODUCT_SELECT = `SELECT p.*, COALESCE((SELECT SUM(oi.qty) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.status!='cancelled'),0) AS sold FROM products p`;

// Public view of a product (no internal flags beyond what the storefront needs)
export function publicProduct(p) {
  const { is_active, updated_at, ...rest } = p;
  return rest;
}

export const normPhone = s => {
  const d = String(s || '').replace(/[\s\-()]/g, '');
  const m = d.match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  return m ? m[1] : null;
};

export const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newOrderId(now = new Date()) {
  const yy = String(now.getUTCFullYear()).slice(2), mm = String(now.getUTCMonth() + 1).padStart(2, '0'), dd = String(now.getUTCDate()).padStart(2, '0');
  const b = crypto.getRandomValues(new Uint8Array(6));
  return `BT-${yy}${mm}${dd}-${[...b].map(x => ALPHABET[x % ALPHABET.length]).join('')}`;
}

export const DISTRICTS = ['Bagerhat','Bandarban','Barguna','Barishal','Bhola','Bogura','Brahmanbaria','Chandpur','Chattogram','Chuadanga','Cox\'s Bazar','Cumilla','Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj','Habiganj','Jamalpur','Jashore','Jhalokathi','Jhenaidah','Joypurhat','Khagrachhari','Khulna','Kishoreganj','Kurigram','Kushtia','Lakshmipur','Lalmonirhat','Madaripur','Magura','Manikganj','Meherpur','Moulvibazar','Munshiganj','Mymensingh','Naogaon','Narail','Narayanganj','Narsingdi','Natore','Netrokona','Nilphamari','Noakhali','Pabna','Panchagarh','Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur','Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet','Tangail','Thakurgaon'];
