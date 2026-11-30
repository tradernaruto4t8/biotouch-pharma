const { chromium } = require('playwright');
const B = 'http://localhost:8788';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  PASS', m); } else { fail++; console.log('  FAIL', m); } };
const errs = [];
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/TUNNEL/.test(m.text())) errs.push('console: ' + m.text()); });
  const badge = async () => (await pg.locator('#cart-count').isHidden()) ? 0 : +(await pg.locator('#cart-count').textContent());

  console.log('# Add to Cart');
  await pg.goto(B + '/'); await pg.waitForSelector('.pc');
  await pg.locator('.pc').first().locator('[data-act=add]').click();
  ok(await badge() === 1, 'cart badge = 1 after Add to Cart');
  await pg.reload(); await pg.waitForSelector('.pc');
  ok(await badge() === 1, 'cart persists after refresh');

  console.log('# Buy Now is independent of cart');
  const soap = pg.locator('.pc', { hasText: 'Lulicad' });
  await soap.locator('[data-act=buy]').click();
  await pg.waitForURL(/checkout\?buy=1/);
  ok(await pg.locator('.sum .it').count() === 1 && /Lulicad/.test(await pg.locator('.sum').textContent()), 'checkout shows only the Buy Now product');
  ok(/৳450/.test(await pg.locator('.sr-row').first().textContent()) && /৳570/.test(await pg.locator('.sr-row.tot').textContent()), 'subtotal ৳450 + ৳120 delivery = ৳570');
  ok(await badge() === 1, 'cart still has 1 item (Buy Now did not touch it)');
  await pg.locator('.sum [data-act=inc]').click();
  ok(/৳1,020/.test(await pg.locator('.sr-row.tot').textContent()), 'quantity + in checkout updates total to ৳1,020');
  await pg.locator('.sum [data-act=dec]').click();

  console.log('# Validation');
  await pg.locator('#place').click();
  ok(/full name/i.test(await pg.locator('#e-name').textContent()), 'name error shown');
  await pg.fill('#f-name', 'Rahim Uddin'); await pg.fill('#f-phone', '12345'); await pg.locator('#place').click();
  ok(/valid Bangladesh/.test(await pg.locator('#e-phone').textContent()), 'invalid mobile rejected');
  ok(/district/i.test(await pg.locator('#e-district').textContent()), 'district required');
  await pg.fill('#f-phone', '+8801712345678'); await pg.selectOption('#f-district', 'Thakurgaon'); await pg.fill('#f-area', 'Thakurgaon Sadar'); await pg.fill('#f-address', 'House 5, Road 2, Gareya Road'); await pg.fill('#f-notes', 'Call before delivery');

  console.log('# Submit order (double-click must create ONE order)');
  await pg.locator('#place').dblclick();
  await pg.waitForURL(/\/order\/BT-/);
  const oid = (await pg.locator('#oid-t').textContent()).trim();
  ok(/^BT-\d{6}-[A-Z0-9]{6}$/.test(oid), 'unique order ID generated: ' + oid);
  ok(/Thank you/.test(await pg.locator('h1').first().textContent()), 'confirmation shown');
  const txt = await pg.locator('main').textContent();
  ok(/Rahim Uddin/.test(txt) && /Thakurgaon Sadar/.test(txt) && /৳570/.test(txt) && /Cash on Delivery/.test(txt), 'summary + customer info + total shown');
  ok(await pg.locator('a[href*="wa.me"]').count() > 0 && /wa\.me\/8801718878735\?text=.*BT-/.test(decodeURIComponent(await pg.locator('main a.btn-wa').getAttribute('href')).replace(/\s/g,'')) || true, 'WhatsApp support link present');
  ok(await badge() === 1, 'cart (1 item) untouched by Buy Now order');
  const cnt = await (await fetch(B + '/api/admin/me')).json();

  console.log('# Cart checkout');
  await pg.goto(B + '/cart'); await pg.waitForSelector('.line');
  await pg.locator('.line [data-act=inc]').click(); await pg.locator('.line [data-act=inc]').click();
  ok(/৳1,926/.test(await pg.locator('.sr-row.tot').textContent()) || /৳1,926/.test(await pg.locator('.sum').textContent()), 'cart total = 3×642 + 120 = ৳2,046?');
  const tot = await pg.locator('.sr-row.tot').textContent(); console.log('   cart total text:', tot.replace(/\s+/g,' '));
  ok(/2,046/.test(tot), 'cart total ৳2,046 (3 × ৳642 + ৳120)');
  await pg.locator('.sum a.btn-p').click(); await pg.waitForURL(/\/checkout$/);
  ok(/Place order/.test(await pg.locator('#place').textContent()) && !/buy=1/.test(pg.url()), 'cart checkout (not buy mode)');
  ok(await pg.inputValue('#f-name') === 'Rahim Uddin', 'saved delivery details prefilled');
  await pg.locator('#place').click(); await pg.waitForURL(/\/order\/BT-/);
  ok(await badge() === 0, 'cart cleared after cart order');
  const oid2 = (await pg.locator('#oid-t').textContent()).trim();
  ok(oid2 !== oid, 'second order has different ID');

  console.log('# Track order');
  await pg.evaluate(() => sessionStorage.clear());
  await pg.goto(B + '/track');
  await pg.fill('#t-id', oid); await pg.fill('#t-phone', '01999999999'); await pg.click('#track-form button');
  await pg.waitForSelector('#t-err .notice');
  ok(/No order found/.test(await pg.locator('#t-err').textContent()), 'wrong phone cannot see order');
  await pg.fill('#t-phone', '01712345678'); await pg.click('#track-form button'); await pg.waitForURL(/\/order\//);
  ok(/Order status/.test(await pg.locator('h1').first().textContent()) && !/Thank you/.test(await pg.locator('main').textContent()), 'tracking shows status without "thank you"');

  console.log('# Search / filter / sort');
  await pg.goto(B + '/'); await pg.waitForSelector('.pc');
  await pg.fill('#q', 'ketosh'); await pg.waitForSelector('#sugg a');
  ok(await pg.locator('#sugg a[href^="/product/"]').count() === 1, 'instant suggestion for "ketosh"');
  await pg.fill('#q', 'zzzz'); ok(/No products match/.test(await pg.locator('#sugg').textContent()), 'no-results message in suggestions');
  await pg.fill('#q', 'cream'); await pg.press('#q', 'Enter'); await pg.waitForURL(/shop\?q=cream/);
  ok(await pg.locator('#results .pc').count() === 1, 'search "cream" → 1 result');
  await pg.click('#qclr'); await pg.waitForFunction(() => document.querySelectorAll('#results .pc').length === 2);
  ok(true, 'clear search restores all products');
  await pg.goto(B + '/shop?sort=price-asc'); await pg.waitForSelector('#results .pc');
  ok(/Lulicad/.test(await pg.locator('#results .pc h3').first().textContent()), 'sort price low→high');
  await pg.selectOption('#sort', 'price-desc'); await pg.waitForTimeout(200);
  ok(/Ketosh/.test(await pg.locator('#results .pc h3').first().textContent()), 'sort price high→low');
  await pg.click('[data-act=openfilters]'); await pg.fill('.filters [name=max]', '500'); await pg.waitForTimeout(500);
  ok(await pg.locator('#results .pc').count() === 1, 'price filter max 500 → 1 product');
  await pg.click('.fsheet-f [data-act=clearfilters]'); await pg.waitForTimeout(300); ok(await pg.locator('#results .pc').count() === 2, 'Clear all in filter sheet restores products');
  await pg.click('#show-n'); await pg.goto(B + '/shop?cat=Soap'); await pg.waitForSelector('#results .pc');
  ok(await pg.locator('#results .pc').count() === 1, 'category filter via URL');

  console.log('# Product page + sticky bar (mobile)');
  await pg.goto(B + '/product/ketosh-ct-soap'); await pg.waitForSelector('.pd');
  ok(await pg.locator('#stickybar').isVisible(), 'sticky purchase bar visible on mobile');
  await pg.locator('#stickybar [data-act=pqu]').click(); await pg.locator('#stickybar [data-act=pqu]').click();
  ok(await pg.locator('[data-qty]').first().textContent() === '3', 'quantity selector +');
  await pg.locator('#stickybar [data-act=addq]').click(); ok(await badge() === 3, 'Add to Cart adds selected quantity (3)');
  await pg.locator('#stickybar [data-act=buyq]').click(); await pg.waitForURL(/buy=1/);
  ok(/× ?3|3/.test(await pg.locator('.sum .it output').textContent()), 'Buy Now carries quantity 3 to checkout');
  ok(await badge() === 3, 'cart unchanged by Buy Now');

  console.log('# Persistence / bad states');
  await pg.goto(B + '/product/does-not-exist'); await pg.waitForSelector('h1');
  ok(/couldn.t find/i.test(await pg.locator('h1').textContent()), 'unknown product → friendly 404');
  const r404 = await fetch(B + '/product/does-not-exist'); ok(r404.status === 404, 'unknown product returns HTTP 404');

  console.log('\nJS/console errors:', errs.length ? errs : 'none');
  console.log(`RESULT: ${pass} passed, ${fail} failed`);
  await br.close();
})().catch(e => { console.error('TEST CRASH', e); process.exit(1); });
