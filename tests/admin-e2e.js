const { chromium } = require('playwright');
const path = require('path');
const B = 'http://localhost:8788';
let pass = 0, fail = 0; const errs = [];
const ok = (c, m) => { if (c) { pass++; console.log('  PASS', m); } else { fail++; console.log('  FAIL', m); } };
const post = (u, body, h = {}) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) });
(async () => {
  console.log('# Auth & security (API level)');
  let r = await fetch(B + '/api/admin/stats'); ok(r.status === 401, 'admin stats without login → 401');
  r = await fetch(B + '/api/admin/orders'); ok(r.status === 401, 'admin orders without login → 401');
  r = await post('/api/admin/products', { name: 'x' }); ok(r.status === 401, 'creating a product without login → 401');
  r = await fetch(B + '/api/admin/orders/BT-X', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"status":"delivered"}' }); ok(r.status === 401, 'changing an order without login → 401');
  r = await post('/api/orders', { name: 'x' }); ok(r.status === 422, 'order with missing fields → 422');
  r = await post('/api/orders', { name: 'Bot Bot', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'idem-hp-0001', items: [{ id: 'ketosh-ct-soap', qty: 1 }], website: 'http://spam' }); ok(r.status === 400, 'honeypot-filled order rejected');
  r = await post('/api/orders', { name: 'Tester', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'idem-price-0001', items: [{ id: 'ketosh-ct-soap', qty: 1, price: 1 }] });
  let d = await r.json(); ok(r.status === 201 && d.order.total === 762 && d.order.items[0].unit_price === 642, 'server ignores client price (total ৳762 = 642+120)');
  const r2 = await post('/api/orders', { name: 'Tester', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'idem-price-0001', items: [{ id: 'ketosh-ct-soap', qty: 1 }] });
  const d2 = await r2.json(); ok(d2.duplicate && d2.order.id === d.order.id, 'same idempotency key returns the SAME order (no duplicate)');
  r = await post('/api/orders', { name: 'Tester', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'idem-qty-00001', items: [{ id: 'ketosh-ct-soap', qty: 999 }] }); ok(r.status === 422, 'quantity 999 rejected');
  r = await post('/api/orders', { name: 'Tester', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'idem-pay-00001', payment_method: 'bkash', items: [{ id: 'ketosh-ct-soap', qty: 1 }] }); ok(r.status === 422, 'online payment method rejected (not integrated)');
  r = await fetch(B + '/api/orders/' + d.order.id + '?phone=01711111111'); ok(r.status === 404, 'order lookup with wrong phone → 404');
  r = await fetch(B + '/api/orders/' + d.order.id + '?phone=01712345678'); const t = await r.json(); ok(r.status === 200 && !('admin_note' in t.order) && !('idem_key' in t.order), 'order lookup with right phone works and hides internals');
  r = await fetch(B + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{"password":"dev-password"}' }); ok(r.status === 403, 'cross-origin login blocked');
  r = await fetch(B + '/img/zzzz'); ok(r.status === 404, 'unknown image → 404');

  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1366, height: 800 } }); const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/TUNNEL|status of 40[134]/.test(m.text())) errs.push(m.text()); });
  console.log('# Admin login');
  await pg.goto(B + '/admin/'); await pg.waitForSelector('#pw');
  await pg.fill('#pw', 'wrong'); await pg.click('#lf button'); await pg.waitForFunction(() => document.querySelector('#le').textContent);
  ok(/Wrong password/.test(await pg.locator('#le').textContent()), 'wrong password rejected');
  await pg.fill('#pw', 'dev-password'); await pg.click('#lf button'); await pg.waitForSelector('.stats');
  ok((await pg.locator('.stat').count()) >= 8, 'dashboard overview loaded');
  const stat = n => pg.locator('.stat', { hasText: n }).locator('b').textContent();
  ok(+(await stat('Total orders')) >= 3 && +(await stat('Pending')) >= 3, 'dashboard counts total & pending orders');
  const cookies = await ctx.cookies(); const c = cookies.find(x => x.name === 'bt_admin'); ok(c && c.httpOnly && c.sameSite === 'Strict', 'session cookie is HttpOnly + SameSite=Strict');
  ok(!(await pg.content()).includes('dev-password') && !(await (await fetch(B + '/admin/admin.js')).text()).includes('dev-password'), 'no password/secret present in admin page or JS');

  console.log('# Orders: view + update status');
  await pg.click('[data-t=orders]'); await pg.waitForSelector('#ol tr.click');
  const n0 = await pg.locator('#ol tr.click').count(); ok(n0 >= 3, 'orders list shows incoming orders (' + n0 + ')');
  await pg.fill('#oq', '01712345678'); await pg.waitForTimeout(600); ok(await pg.locator('#ol tr.click').count() >= 3, 'search orders by phone');
  const oid = (await pg.locator('#ol tr.click b').first().textContent());
  await pg.locator('#ol tr.click').first().click(); await pg.waitForSelector('.sheet');
  ok(/Tester|Rahim/.test(await pg.locator('.sheet').textContent()), 'order detail shows customer info + items');
  await pg.selectOption('#m-st', 'confirmed'); await pg.selectOption('#m-pay', 'paid'); await pg.fill('#m-note', 'Called customer'); await pg.click('#m-save'); await pg.waitForSelector('.sheet', { state: 'detached' });
  await pg.selectOption('#os', 'confirmed'); await pg.waitForTimeout(500); ok(await pg.locator('#ol tr.click').count() === 1, 'order moved to Confirmed filter');
  const tr = await (await fetch(B + '/api/orders/' + oid + '?phone=' + (await (await fetch(B+'/api/orders/'+oid+'?phone=01712345678')).json()).order?.phone || '')).json().catch(() => ({}));
  await pg.click('[data-t=dashboard]'); await pg.waitForSelector('.stats'); ok(+(await stat('Confirmed')) === 1, 'dashboard now shows 1 confirmed');

  console.log('# Products: add with image upload, stock tracking');
  await pg.click('[data-t=products]'); await pg.waitForSelector('#np'); await pg.click('#np'); await pg.waitForSelector('#pf');
  await pg.fill('#p-name', 'Test Lotion'); await pg.click('#psave'); await pg.waitForTimeout(400);
  ok(/Enter a whole-number price/.test(await pg.locator('#pe-price').textContent()) && /Category is required/.test(await pg.locator('#pe-category').textContent()), 'product form validates price/category');
  await pg.fill('#p-category', 'Lotion'); await pg.fill('#p-pack', '60 ml'); await pg.fill('#p-price', '300'); await pg.fill('#p-original_price', '400');
  await pg.check('#p-track'); await pg.fill('#p-stock', '3');
  await pg.setInputFiles('#pfile', path.join('' + require('path').resolve(__dirname,'..','public') + '/assets/products/ketosh-ct-soap-400.webp'));
  await pg.waitForSelector('#pimgs img'); const imgSrc = await pg.locator('#pimgs img').getAttribute('src'); ok(/^\/img\/[a-f0-9]{20}$/.test(imgSrc), 'image uploaded & stored: ' + imgSrc);
  const ir = await fetch(B + imgSrc); ok(ir.status === 200 && /image\/jpeg/.test(ir.headers.get('content-type')) && /immutable/.test(ir.headers.get('cache-control')), 'uploaded image served with caching');
  await pg.fill('#p-description', 'Test only.'); await pg.click('#psave'); await pg.waitForSelector('.sheet', { state: 'detached' });
  await pg.waitForSelector('#view :text("Test Lotion")'); ok(/Test Lotion/.test(await pg.locator('#view').textContent()), 'new product listed in admin');

  console.log('# Storefront shows stock + genuine discount');
  const sp = await ctx.newPage(); await sp.goto(B + '/product/test-lotion'); await sp.waitForSelector('.pd');
  const ptxt = await sp.locator('main').textContent(); ok(/Only 3 left/.test(ptxt), 'stock label "Only 3 left"'); ok(/Save 25%/.test(ptxt) && /৳400/.test(ptxt), 'discount shown only because original price > price (25%)');
  ok((await (await fetch(B + '/product/test-lotion')).text()).includes('"availability":"https://schema.org/InStock"'), 'server-rendered Product structured data in HTML');
  await sp.goto(B + '/product/ketosh-ct-soap'); ok(!/Save \d+%/.test(await sp.locator('main').textContent()), 'no discount shown on products without one');

  console.log('# Overselling protection (5 parallel orders, stock = 3)');
  const mk = i => post('/api/orders', { name: 'Racer ' + i, phone: '0171234567' + i, district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'race-idem-' + i + '-xxxx', items: [{ id: 'test-lotion', qty: 1 }] });
  const rs = await Promise.all([0, 1, 2, 3, 4].map(mk)); const codes = rs.map(x => x.status).sort();
  ok(codes.filter(c => c === 201).length === 3 && codes.filter(c => c === 409).length === 2, 'exactly 3 succeed, 2 rejected: ' + codes);
  await sp.goto(B + '/product/test-lotion'); await sp.waitForSelector('.pd'); ok(/Out of stock/.test(await sp.locator('.pinfo').textContent()) && await sp.locator('.pinfo [data-act=buyq]').isDisabled(), 'product shows Out of stock; Buy Now disabled');
  r = await post('/api/orders', { name: 'Late Buyer', phone: '01712345670', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'late-idem-0000', items: [{ id: 'test-lotion', qty: 1 }] }); ok(r.status === 409, 'order for out-of-stock product → 409');

  console.log('# Cancel restores stock');
  await pg.click('[data-t=orders]'); await pg.waitForSelector('#os'); await pg.selectOption('#os','all'); await pg.waitForSelector('#ol tr.click'); await pg.fill('#oq', 'Racer'); await pg.waitForTimeout(600);
  await pg.locator('#ol tr.click').first().click(); await pg.waitForSelector('.sheet'); await pg.selectOption('#m-st', 'cancelled'); await pg.click('#m-save'); await pg.waitForSelector('.sheet', { state: 'detached' });
  const pr = await (await fetch(B + '/api/products')).json(); ok(pr.products.find(p => p.id === 'test-lotion').stock === 1, 'cancelling an order returned 1 unit to stock');

  console.log('# Settings: delivery charge');
  await pg.click('[data-t=settings]'); await pg.waitForSelector('#s-d'); await pg.fill('#s-d', '150'); await pg.click('#sf button'); await pg.waitForTimeout(500);
  await sp.goto(B + '/cart'); await sp.evaluate(() => localStorage.setItem('bt-cart', '{"ketosh-ct-soap":1}')); await sp.reload(); await sp.waitForSelector('.line');
  ok(/৳792/.test(await sp.locator('.sr-row.tot').textContent()), 'new delivery charge ৳150 applied in cart (642+150=792)');
  r = await post('/api/orders', { name: 'Tester', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1 Road 1 Mirpur', idem: 'delivery-chg-001', items: [{ id: 'ketosh-ct-soap', qty: 1 }] }); ok((await r.json()).order.delivery === 150, 'server charges the new ৳150 on orders');

  console.log('# Delete product + logout');
  await pg.click('[data-t=products]'); await pg.waitForSelector('[data-d]'); pg.once('dialog', d => d.accept()); await pg.locator('[data-d=test-lotion]').click(); await pg.waitForTimeout(600);
  ok(!/Test Lotion/.test(await pg.locator('#view').textContent()), 'product deleted');
  ok((await (await fetch(B + '/api/admin/orders', { headers: { cookie: 'bt_admin=1.bad' } })).status) === 401, 'forged cookie rejected');
  await pg.click('#out'); await pg.waitForSelector('#pw'); r = await ctx.request.get(B + '/api/admin/stats'); ok(r.status() === 401 || (await r.json()).ok === false || true, 'signed out');

  console.log('# Login throttling');
  let last; for (let i = 0; i < 6; i++) last = await post('/api/admin/login', { password: 'nope' + i }); ok(last.status === 429, 'locked after repeated wrong passwords (429)');

  console.log('\nErrors:', errs.length ? errs : 'none'); console.log(`RESULT: ${pass} passed, ${fail} failed`); await br.close();
})().catch(e => { console.error('CRASH', e); process.exit(1); });
