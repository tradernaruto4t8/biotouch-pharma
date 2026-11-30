(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const taka = n => '৳' + Number(n || 0).toLocaleString('en-US');
  const app = $('#app');
  let tab = 'dashboard', toastT;
  function toast(m, err) { const t = $('#toast'); t.textContent = m; t.classList.toggle('err', !!err); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
  async function api(path, opt) {
    opt = opt || {}; const o = { method: opt.method || 'GET', headers: { accept: 'application/json' }, credentials: 'same-origin' };
    if (opt.body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(opt.body); }
    let r; try { r = await fetch('/api/admin' + path, o); } catch (e) { throw new Error('Network error'); }
    const d = await r.json().catch(() => ({ ok: false, error: 'Unexpected response (is the backend deployed?)' }));
    if (r.status === 401 && path !== '/login') { showLogin(); throw new Error('Please sign in'); }
    if (!r.ok || d.ok === false) { const e = new Error(d.error || 'Request failed'); e.fields = d.fields; e.code = d.code; throw e; }
    return d;
  }

  /* ---------- login ---------- */
  async function boot() {
    let me; try { me = await (await fetch('/api/admin/me')).json(); } catch (e) { me = null; }
    if (!me || me.ok === false) return app.innerHTML = '<div class="login"><div class="notice">The admin API is not reachable. Deploy the site to Cloudflare Pages with Functions enabled (see README).</div></div>';
    if (!me.configured) return app.innerHTML = '<div class="login card"><h2>Admin setup needed</h2><p>' + (me.db ? '' : 'The <b>D1 database</b> is not connected. ') + 'Set the secrets <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> in Cloudflare Pages → Settings → Variables and Secrets, bind D1 as <code>DB</code>, then redeploy. See README.md.</p></div>';
    me.signedIn ? showApp() : showLogin();
  }
  function showLogin() {
    app.innerHTML = '<div class="login card"><h2 style="margin-bottom:12px">BioTouch Admin</h2><form id="lf"><div class="fld"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required autofocus></div><div class="err" id="le"></div><button class="btn p" style="width:100%;margin-top:8px" type="submit">Sign in</button></form></div>';
    $('#lf').onsubmit = async e => { e.preventDefault(); try { await api('/login', { method: 'POST', body: { password: $('#pw').value } }); showApp(); } catch (er) { $('#le').textContent = er.message; } };
  }
  function showApp() {
    app.innerHTML = '<header class="top"><b>BioTouch Admin</b><nav id="nav"></nav><a href="/" style="color:#fff" target="_blank" rel="noopener">View site</a><button class="out" id="out" type="button">Sign out</button></header><div class="wrap" id="view"></div>';
    $('#out').onclick = async () => { await fetch('/api/admin/logout', { method: 'POST' }); showLogin(); };
    nav(); load();
  }
  const TABS = [['dashboard', 'Dashboard'], ['orders', 'Orders'], ['products', 'Products'], ['settings', 'Settings']];
  function nav() { $('#nav').innerHTML = TABS.map(t => '<button type="button" data-t="' + t[0] + '" aria-current="' + (tab === t[0]) + '">' + t[1] + '</button>').join(''); $('#nav').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; nav(); load(); } }; }
  function load() { ({ dashboard, orders, products, settings }[tab])().catch(e => { if (e.message !== 'Please sign in') $('#view').innerHTML = '<div class="notice">' + esc(e.message) + '</div>'; }); }

  /* ---------- dashboard ---------- */
  async function dashboard() {
    const s = await api('/stats');
    const st = (k, v, c) => '<div class="card stat ' + (c || '') + '"><small>' + k + '</small><b>' + v + '</b></div>';
    $('#view').innerHTML = '<h2 style="margin-bottom:14px">Overview</h2><div class="stats">' + st('Total orders', s.total) + st('Pending', s.pending, 'p') + st('Confirmed', s.confirmed, 'c') + st('Shipped', s.shipped, 'c') + st('Delivered', s.delivered, 'd') + st('Cancelled', s.cancelled, 'x') + st('Open order value', taka(s.open_value)) + st('Delivered value', taka(s.delivered_value), 'd') + st('Products', s.products) + '</div>' +
      '<div class="card"><h3 style="margin-bottom:10px">Low stock (tracked products, 5 or fewer)</h3>' + (s.low_stock.length ? '<table><tbody>' + s.low_stock.map(p => '<tr><td>' + esc(p.name) + '</td><td><span class="pill ' + (p.stock ? 'pending' : 'cancelled') + '">' + p.stock + ' left</span></td></tr>').join('') + '</tbody></table>' : '<p style="color:var(--muted);margin:0">Nothing is running low.</p>') + '</div>';
  }

  /* ---------- orders ---------- */
  let ofilter = { status: 'all', q: '' };
  async function orders() {
    $('#view').innerHTML = '<h2 style="margin-bottom:14px">Orders</h2><div class="row"><select id="os" style="width:auto"><option value="all">All statuses</option>' + ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(s => '<option' + (ofilter.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><input class="grow" id="oq" placeholder="Search order ID, name or phone" value="' + esc(ofilter.q) + '"><button class="btn" id="orf" type="button">Refresh</button></div><div class="card" id="ol" style="padding:6px 10px;overflow-x:auto"></div>';
    $('#os').onchange = e => { ofilter.status = e.target.value; list(); }; let t; $('#oq').oninput = e => { ofilter.q = e.target.value; clearTimeout(t); t = setTimeout(list, 300); }; $('#orf').onclick = list;
    async function list() {
      const d = await api('/orders?status=' + encodeURIComponent(ofilter.status) + '&q=' + encodeURIComponent(ofilter.q));
      $('#ol').innerHTML = d.orders.length ? '<table><thead><tr><th>Order</th><th>Customer</th><th class="hide-m">District</th><th>Total</th><th>Status</th><th class="hide-m">Payment</th><th class="hide-m">Placed (UTC)</th></tr></thead><tbody>' +
        d.orders.map(o => '<tr class="click" data-id="' + esc(o.id) + '"><td><b>' + esc(o.id) + '</b></td><td>' + esc(o.name) + '<br><small>' + esc(o.phone) + '</small></td><td class="hide-m">' + esc(o.district) + '</td><td>' + taka(o.total) + '</td><td><span class="pill ' + o.status + '">' + o.status + '</span></td><td class="hide-m"><span class="pill ' + o.payment_status + '">' + o.payment_status + '</span></td><td class="hide-m">' + esc(o.created_at) + '</td></tr>').join('') + '</tbody></table>' : '<p style="padding:16px;color:var(--muted)">No orders found.</p>';
      $('#ol').onclick = e => { const tr = e.target.closest('tr[data-id]'); if (tr) orderModal(tr.dataset.id); };
    }
    await list();
  }
  async function orderModal(id) {
    const { order: o } = await api('/orders/' + encodeURIComponent(id));
    const m = document.createElement('div'); m.className = 'modal';
    const opt = (list, cur) => list.map(s => '<option' + (s === cur ? ' selected' : '') + '>' + s + '</option>').join('');
    m.innerHTML = '<div class="sheet"><h2><span>Order ' + esc(o.id) + '</span><button class="btn" data-x type="button">Close</button></h2>' +
      '<div class="grid2"><div><h3 style="font-size:15px;margin-bottom:6px">Customer</h3><dl class="kv"><dt>Name</dt><dd>' + esc(o.name) + '</dd><dt>Mobile</dt><dd><a href="tel:' + esc(o.phone) + '">' + esc(o.phone) + '</a></dd>' + (o.alt_phone ? '<dt>Alt. mobile</dt><dd>' + esc(o.alt_phone) + '</dd>' : '') + '<dt>District</dt><dd>' + esc(o.district) + '</dd><dt>Area</dt><dd>' + esc(o.area) + '</dd><dt>Address</dt><dd>' + esc(o.address) + '</dd>' + (o.notes ? '<dt>Notes</dt><dd>' + esc(o.notes) + '</dd>' : '') + '<dt>Placed</dt><dd>' + esc(o.created_at) + ' UTC</dd></dl></div>' +
      '<div><h3 style="font-size:15px;margin-bottom:6px">Items</h3>' + o.items.map(i => '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0"><span>' + esc(i.name) + ' ' + esc(i.pack || '') + ' × ' + i.qty + '</span><b>' + taka(i.unit_price * i.qty) + '</b></div>').join('') + '<hr style="border:0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between"><span>Subtotal</span>' + taka(o.subtotal) + '</div><div style="display:flex;justify-content:space-between"><span>Delivery</span>' + taka(o.delivery) + '</div><div style="display:flex;justify-content:space-between;font-weight:800;font-size:17px"><span>Total (COD)</span>' + taka(o.total) + '</div></div></div>' +
      '<div class="grid2" style="margin-top:16px"><div class="fld"><label>Order status</label><select id="m-st">' + opt(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], o.status) + '</select><small>Cancelling returns tracked stock.</small></div><div class="fld"><label>Payment status</label><select id="m-pay">' + opt(['unpaid', 'paid', 'refunded'], o.payment_status) + '</select></div></div>' +
      '<div class="fld"><label>Internal note (not shown to customer)</label><textarea id="m-note">' + esc(o.admin_note || '') + '</textarea></div><div class="row"><button class="btn p" id="m-save" type="button">Save changes</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/88' + esc(o.phone) + '?text=' + encodeURIComponent('Hello ' + o.name + ', this is BioTouch Pharma about your order ' + o.id + '.') + '">WhatsApp customer</a></div>' +
      '<h3 style="font-size:15px;margin:10px 0 6px">History</h3><ul style="margin:0;padding-left:18px;color:var(--muted);font-size:13.5px">' + (o.events || []).map(e => '<li>' + esc(e.created_at) + ' UTC · ' + esc(e.event) + '</li>').join('') + '</ul></div>';
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m || e.target.dataset.x !== undefined) m.remove(); };
    $('#m-save', m).onclick = async () => { try { await api('/orders/' + encodeURIComponent(id), { method: 'PATCH', body: { status: $('#m-st', m).value, payment_status: $('#m-pay', m).value, admin_note: $('#m-note', m).value } }); toast('Order updated'); m.remove(); if (tab === 'orders') orders(); else if (tab === 'dashboard') dashboard(); } catch (e) { toast(e.message, true); } };
  }

  /* ---------- products ---------- */
  async function products() {
    const d = await api('/products');
    $('#view').innerHTML = '<div class="row"><h2 class="grow">Products</h2><button class="btn p" id="np" type="button">+ Add product</button></div><div class="card" style="padding:6px 10px;overflow-x:auto"><table><thead><tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th class="hide-m">Sold</th><th>Status</th><th></th></tr></thead><tbody>' +
      d.products.map(p => '<tr><td>' + (p.images[0] ? '<img class="thumb" src="' + esc(p.images[0]) + '" alt="">' : '') + '</td><td><b>' + esc(p.name) + '</b><br><small>' + esc(p.category) + ' · ' + esc(p.pack) + '</small></td><td>' + taka(p.price) + (p.original_price > p.price ? '<br><small><s>' + taka(p.original_price) + '</s></small>' : '') + '</td><td>' + (p.track_stock ? '<span class="pill ' + (p.stock <= 0 ? 'cancelled' : p.stock <= 5 ? 'pending' : 'paid') + '">' + p.stock + '</span>' : '<small>not tracked</small>') + '</td><td class="hide-m">' + p.sold + '</td><td><span class="pill ' + (p.is_active ? 'paid' : '') + '">' + (p.is_active ? 'Live' : 'Hidden') + '</span></td><td style="white-space:nowrap"><button class="btn" data-e="' + esc(p.id) + '" type="button">Edit</button> <button class="btn d" data-d="' + esc(p.id) + '" data-n="' + esc(p.name) + '" type="button">Delete</button></td></tr>').join('') + '</tbody></table></div>';
    $('#np').onclick = () => productModal(null);
    $('#view').onclick = async e => {
      const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]');
      if (ed) productModal(d.products.find(p => p.id === ed.dataset.e));
      if (dl && confirm('Delete “' + dl.dataset.n + '”? Past orders keep their own copy. This cannot be undone.\n\n(To just hide it from the shop, edit it and untick “Show in shop”.)')) { try { await api('/products/' + encodeURIComponent(dl.dataset.d), { method: 'DELETE' }); toast('Product deleted'); products(); } catch (er) { toast(er.message, true); } }
    };
  }
  function productModal(p) {
    const isNew = !p; p = p || { name: '', category: '', product_type: '', pack: '', price: '', original_price: '', track_stock: 0, stock: 0, description: '', keywords: '', manufacturer: '', composition: '', usage: '', storage: '', warnings: '', images: [], is_featured: 0, is_best_seller: 0, is_active: 1 };
    let images = (p.images || []).slice();
    const m = document.createElement('div'); m.className = 'modal';
    const f = (id, label, val, extra) => '<div class="fld"><label for="p-' + id + '">' + label + '</label><input id="p-' + id + '" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + '><div class="err" id="pe-' + id + '"></div></div>';
    const ta = (id, label, val, hint) => '<div class="fld"><label for="p-' + id + '">' + label + '</label><textarea id="p-' + id + '">' + esc(val || '') + '</textarea>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>';
    m.innerHTML = '<div class="sheet"><h2><span>' + (isNew ? 'Add product' : 'Edit product') + '</span><button class="btn" data-x type="button">Close</button></h2><form id="pf" novalidate>' +
      '<div class="grid2">' + f('name', 'Product name', p.name) + f('category', 'Category (e.g. Soap, Cream)', p.category, 'list="cats"') + f('pack', 'Pack size (e.g. 100 gm)', p.pack) + f('product_type', 'Product type (optional filter)', p.product_type) + f('price', 'Price (৳)', p.price, 'type="number" min="0" inputmode="numeric"') + f('original_price', 'Original price (৳) — only for a real discount', p.original_price, 'type="number" min="0" inputmode="numeric"') + '</div>' +
      '<datalist id="cats"></datalist><div class="chk"><input type="checkbox" id="p-track"' + (p.track_stock ? ' checked' : '') + '><label for="p-track" style="margin:0">Track stock for this product (prevents overselling)</label></div>' + '<div id="stockrow" ' + (p.track_stock ? '' : 'hidden') + '>' + f('stock', 'Stock quantity', p.stock, 'type="number" min="0" inputmode="numeric"') + '</div>' +
      '<div class="fld"><label>Images (first is the main image)</label><div class="imgs" id="pimgs"></div><input type="file" id="pfile" accept="image/jpeg,image/png,image/webp" multiple><small>Photos are resized in your browser before upload.</small><div class="err" id="pe-img"></div></div>' +
      ta('description', 'Description (optional)', p.description, 'Write only facts you can verify.') +
      '<div class="grid2">' + f('manufacturer', 'Manufacturer (only if verified)', p.manufacturer) + f('storage', 'Storage (only if verified)', p.storage) + '</div>' +
      ta('composition', 'Ingredients / composition (only if verified from the label)', p.composition) + ta('usage', 'Directions for use (only if verified)', p.usage) + ta('warnings', 'Safety warnings (optional)', p.warnings) + f('keywords', 'Search keywords (space separated)', p.keywords) +
      '<div class="chk"><input type="checkbox" id="p-feat"' + (p.is_featured ? ' checked' : '') + '><label for="p-feat" style="margin:0">Featured on the home page</label></div><div class="chk"><input type="checkbox" id="p-best"' + (p.is_best_seller ? ' checked' : '') + '><label for="p-best" style="margin:0">Best Seller badge</label></div><div class="chk"><input type="checkbox" id="p-act"' + (p.is_active ? ' checked' : '') + '><label for="p-act" style="margin:0">Show in shop</label></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn p" type="submit" id="psave">Save product</button></div></form></div>';
    document.body.appendChild(m);
    const cats = new Set(Array.from(document.querySelectorAll('#view tbody small')).map(s => s.textContent.split(' · ')[0])); $('#cats', m).innerHTML = Array.from(cats).filter(Boolean).map(c => '<option value="' + esc(c) + '">').join('');
    const drawImgs = () => { $('#pimgs', m).innerHTML = images.map((u, i) => '<div><img src="' + esc(u) + '" alt=""><button type="button" data-rm="' + i + '" aria-label="Remove image">×</button></div>').join(''); };
    drawImgs();
    m.onclick = e => { if (e.target === m || e.target.dataset.x !== undefined) m.remove(); const r = e.target.closest('[data-rm]'); if (r) { images.splice(+r.dataset.rm, 1); drawImgs(); } };
    $('#p-track', m).onchange = e => { $('#stockrow', m).hidden = !e.target.checked; };
    $('#pfile', m).onchange = async e => {
      $('#pe-img', m).textContent = '';
      for (const file of Array.from(e.target.files)) {
        try { const b64 = await resize(file); const d = await api('/images', { method: 'POST', body: { data: b64, mime: 'image/jpeg' } }); images.push(d.url); drawImgs(); } catch (er) { $('#pe-img', m).textContent = er.message; }
      }
      e.target.value = '';
    };
    $('#pf', m).onsubmit = async ev => {
      ev.preventDefault(); const v = id => $('#p-' + id, m).value;
      const body = { name: v('name'), category: v('category'), pack: v('pack'), product_type: v('product_type'), price: v('price'), original_price: v('original_price'), track_stock: $('#p-track', m).checked, stock: v('stock'), description: v('description'), keywords: v('keywords'), manufacturer: v('manufacturer'), composition: v('composition'), usage: v('usage'), storage: v('storage'), warnings: v('warnings'), images, is_featured: $('#p-feat', m).checked, is_best_seller: $('#p-best', m).checked, is_active: $('#p-act', m).checked };
      m.querySelectorAll('.err').forEach(x => { if (x.id !== 'pe-img') x.textContent = ''; });
      $('#psave', m).disabled = true;
      try { await api(isNew ? '/products' : '/products/' + encodeURIComponent(p.id), { method: isNew ? 'POST' : 'PUT', body }); toast('Product saved'); m.remove(); products(); }
      catch (er) { $('#psave', m).disabled = false; if (er.fields) Object.keys(er.fields).forEach(k => { const x = $('#pe-' + k, m); if (x) x.textContent = er.fields[k]; }); toast(er.message, true); }
    };
  }
  function resize(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 900, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let q = .85, out; do { out = c.toDataURL('image/jpeg', q); q -= .1; } while (out.length > 600000 && q > .3);
        out.length > 650000 ? rej(new Error('Image is too large even after resizing.')) : res(out.split(',')[1]);
      };
      img.onerror = () => rej(new Error('Could not read that image.')); img.src = url;
    });
  }

  /* ---------- settings ---------- */
  async function settings() {
    const { settings: s } = await api('/settings');
    $('#view').innerHTML = '<h2 style="margin-bottom:14px">Settings</h2><form class="card" id="sf" style="max-width:520px"><div class="fld"><label for="s-d">Delivery charge (৳, all Bangladesh)</label><input id="s-d" type="number" min="0" value="' + esc(s.delivery_charge) + '"></div><div class="fld"><label for="s-w">WhatsApp number (international, e.g. 8801718878735)</label><input id="s-w" value="' + esc(s.whatsapp) + '"></div><div class="fld"><label for="s-p">Phone number shown on the site</label><input id="s-p" value="' + esc(s.phone) + '"></div><div class="fld"><label for="s-a">Top bar announcement</label><input id="s-a" value="' + esc(s.announcement) + '"></div><button class="btn p" type="submit">Save settings</button></form>';
    $('#sf').onsubmit = async e => { e.preventDefault(); try { await api('/settings', { method: 'PUT', body: { delivery_charge: $('#s-d').value, whatsapp: $('#s-w').value, phone: $('#s-p').value, announcement: $('#s-a').value } }); toast('Settings saved'); } catch (er) { toast(er.message, true); } };
  }

  boot();
})();
