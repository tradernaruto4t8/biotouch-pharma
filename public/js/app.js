/* BioTouch Pharma storefront — vanilla JS, no dependencies. */
(function () {
  'use strict';

  /* ================= Business facts (kept from the original site) ================= */
  const BRAND = 'BioTouch Pharma', COMPANY = 'Glamorous Health Care', TAGLINE = 'Your Health, Our Priority';
  const ADDRESS = 'Ejab Super Market, Gareya Road, Thakurgaon, Bangladesh';
  const FB = 'https://www.facebook.com/share/1ACioZqK5y/?mibextid=wwXIfr';
  const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ADDRESS);
  const MAXQ = 20;
  const DISTRICTS = ['Bagerhat','Bandarban','Barguna','Barishal','Bhola','Bogura','Brahmanbaria','Chandpur','Chattogram',"Chuadanga","Cox's Bazar",'Cumilla','Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj','Habiganj','Jamalpur','Jashore','Jhalokathi','Jhenaidah','Joypurhat','Khagrachhari','Khulna','Kishoreganj','Kurigram','Kushtia','Lakshmipur','Lalmonirhat','Madaripur','Magura','Manikganj','Meherpur','Moulvibazar','Munshiganj','Mymensingh','Naogaon','Narail','Narayanganj','Narsingdi','Natore','Netrokona','Nilphamari','Noakhali','Pabna','Panchagarh','Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur','Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet','Tangail','Thakurgaon'];

  const S = { settings: { delivery_charge: 120, whatsapp: '8801718878735', phone: '01718878735', email: 'biotouchpharma@gmail.com', announcement: 'Delivery all over Bangladesh' }, products: [], loaded: false, failed: false };

  /* ================= Helpers ================= */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const taka = n => '৳' + Number(n).toLocaleString('en-US');
  const mem = {};
  const store = (kind) => ({
    get(k) { try { const v = window[kind].getItem(k); return v === null ? (mem[kind + k] || null) : v; } catch (e) { return mem[kind + k] || null; } },
    set(k, v) { mem[kind + k] = v; try { window[kind].setItem(k, v); } catch (e) {} },
    del(k) { delete mem[kind + k]; try { window[kind].removeItem(k); } catch (e) {} }
  });
  const ls = store('localStorage'), ss = store('sessionStorage');
  const jparse = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const waLink = text => 'https://wa.me/' + S.settings.whatsapp + '?text=' + encodeURIComponent(text);
  const phoneOK = v => /^(?:\+?88)?01[3-9]\d{8}$/.test(String(v).replace(/[\s\-()]/g, ''));
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  const P = {
    cart: '<path d="M3 4h2.5l2.2 11h10.6l2-8H6.5"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    truck: '<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4V5z"/><path d="M8.5 10h7M8.5 13h4"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>', file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
    soap: '<rect x="4" y="9" width="16" height="9" rx="4" transform="rotate(-8 12 13)"/><path d="M8 6.5h.01M13 4.5h.01M16 7h.01"/>',
    tube: '<path d="M8 3h8v3l-1 1v12a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V7L8 6V3z"/>',
    pill: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9.5 9.5l5 5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    undo: '<path d="M9 7H5v4"/><path d="M5 11a8 8 0 1 1 2 6"/>', star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5z"/>'
  };
  const ic = (n, s) => '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>';
  const OI = {
    wa: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
    fb: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
    gm: 'M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z'
  };
  const oi = (n, s) => '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + OI[n] + '"/></svg>';
  const logoMark = s => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#087F8C"/><rect x="20.5" y="9" width="7" height="30" rx="3.5" fill="#fff"/><rect x="9" y="20.5" width="30" height="7" rx="3.5" fill="#fff"/><circle cx="37" cy="37" r="7" fill="#176B45" stroke="#fff" stroke-width="2.5"/></svg>';
  const logoHTML = s => logoMark(s || 44) + '<span class="brand-t"><b>' + BRAND + '</b><small>' + COMPANY + '</small></span>';

  /* ================= Product helpers ================= */
  const find = id => S.products.find(p => p.id === id) || null;
  const imgOf = p => (p.images && p.images[0]) || '';
  const trackStock = p => !!p.track_stock;
  const maxQty = p => trackStock(p) ? Math.max(0, Math.min(MAXQ, p.stock)) : MAXQ;
  const discount = p => (p.original_price && p.original_price > p.price) ? Math.round((1 - p.price / p.original_price) * 100) : 0;
  const isNew = p => { const t = Date.parse(String(p.created_at || '').replace(' ', 'T') + 'Z'); return t && (Date.now() - t) < 30 * 864e5; };
  function availability(p) {
    if (trackStock(p)) { if (p.stock <= 0) return { k: 'out', t: 'Out of stock' }; if (p.stock <= 5) return { k: 'low', t: 'Only ' + p.stock + ' left' }; return { k: 'in', t: 'In stock' }; }
    return { k: 'in', t: 'Available to order' };
  }
  const delivery = () => S.settings.delivery_charge;

  /* ================= Cart + Buy Now (independent state) ================= */
  let cart = (() => { const r = jparse(ls.get('bt-cart'), {}), o = {}; Object.keys(r).forEach(k => { const q = parseInt(r[k], 10); if (q > 0) o[k] = Math.min(q, MAXQ); }); return o; })();
  let buyNow = jparse(ss.get('bt-buy'), null);
  const saveCart = () => { ls.set('bt-cart', JSON.stringify(cart)); updateCount(true); };
  const cartCount = () => Object.keys(cart).reduce((n, k) => n + cart[k], 0);
  function lineItems(buyMode) {
    if (buyMode) { const p = buyNow && find(buyNow.id); return p ? [{ p, q: Math.min(buyNow.q, Math.max(1, maxQty(p))) }] : []; }
    return Object.keys(cart).map(id => ({ p: find(id), q: cart[id] })).filter(l => l.p);
  }
  const sumLines = ls_ => ls_.reduce((s, l) => s + l.p.price * l.q, 0);
  function sanitizeCart() {
    let ch = false;
    Object.keys(cart).forEach(id => { const p = find(id); if (!p || maxQty(p) < 1) { delete cart[id]; ch = true; } else if (cart[id] > maxQty(p)) { cart[id] = maxQty(p); ch = true; } });
    if (ch) saveCart();
    if (buyNow && !find(buyNow.id)) { buyNow = null; ss.del('bt-buy'); }
  }
  function updateCount(bump) {
    const el = $('#cart-count'), n = cartCount();
    el.textContent = n; el.hidden = n === 0;
    $('#cart-link').setAttribute('aria-label', 'Shopping cart, ' + n + (n === 1 ? ' item' : ' items'));
    if (bump && n) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  let toastT;
  function toast(msg, isErr) {
    const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function addToCart(id, q, btn) {
    const p = find(id); if (!p) return;
    const max = maxQty(p);
    if (max < 1) { toast(p.name + ' is out of stock', true); return; }
    const cur = cart[id] || 0;
    if (cur >= max) { toast('Maximum available quantity is already in your cart', true); return; }
    cart[id] = Math.min(cur + (q || 1), max); saveCart();
    toast('Added ' + p.name + ' to your cart');
    if (btn) { const old = btn.innerHTML; btn.classList.add('added'); btn.innerHTML = ic('check', 18) + ' Added'; setTimeout(() => { btn.classList.remove('added'); btn.innerHTML = old; }, 1300); }
  }
  function startBuyNow(id, q) {
    const p = find(id); if (!p) return;
    if (maxQty(p) < 1) { toast(p.name + ' is out of stock', true); return; }
    buyNow = { id, q: Math.min(q || 1, maxQty(p)) }; ss.set('bt-buy', JSON.stringify(buyNow));
    ss.del('bt-idem'); go('/checkout?buy=1');
  }

  /* ================= Data loading ================= */
  async function loadProducts() {
    let d = null;
    try { const r = await fetch('/api/products', { headers: { accept: 'application/json' } }); if (r.ok) d = await r.json(); } catch (e) {}
    if (!d || !d.products) { try { const r = await fetch('/data/products.json'); if (r.ok) d = await r.json(); } catch (e) {} }
    if (d && d.products) {
      S.products = d.products; S.settings = Object.assign(S.settings, d.settings || {}); S.loaded = true; S.failed = false;
      sanitizeCart();
    } else { S.failed = true; S.loaded = true; }
    applySettings(); renderChrome(); updateCount(); render(true);
  }
  function applySettings() {
    $('#tb1').innerHTML = '<b>' + esc(S.settings.announcement || 'Delivery all over Bangladesh') + '</b> · ' + taka(delivery()) + ' delivery charge';
    const a = $('#tb-phone'); a.textContent = S.settings.phone; a.href = 'tel:' + S.settings.phone;
  }

  /* ================= Chrome: header nav, drawer, footer, dock ================= */
  const categories = () => { const m = {}; S.products.forEach(p => { m[p.category] = (m[p.category] || 0) + 1; }); return Object.keys(m).sort().map(k => ({ name: k, n: m[k] })); };
  const catIcon = n => /soap/i.test(n) ? 'soap' : /cream|gel|ointment|lotion/i.test(n) ? 'tube' : 'pill';
  const catHref = n => '/shop?cat=' + encodeURIComponent(n);

  function renderChrome() {
    const cs = categories();
    $('#catnav-in').innerHTML = '<a href="/" data-nav="home">Home</a><a href="/shop" data-nav="shop">All products</a>' +
      cs.map(c => '<a href="' + catHref(c.name) + '" data-cat="' + esc(c.name) + '">' + esc(c.name) + 's</a>').join('') +
      '<span class="sp"></span><a href="/delivery" data-nav="delivery">Delivery</a><a href="/faq" data-nav="faq">FAQ</a><a href="/contact" data-nav="contact">Contact</a><span class="ct">' + ic('phone', 15) + ' ' + esc(S.settings.phone) + '</span>';
    $('#drawer').innerHTML = '<div class="drawer-h"><a class="brand" href="/">' + logoHTML(38) + '</a><button class="x" type="button" data-act="closedrawer" aria-label="Close menu">' + ic('close', 20) + '</button></div>' +
      '<h4>Shop</h4><a href="/">' + ic('home', 20) + ' Home</a><a href="/shop">' + ic('box', 20) + ' All products</a>' +
      cs.map(c => '<a href="' + catHref(c.name) + '">' + ic(catIcon(c.name), 20) + ' ' + esc(c.name) + 's <small style="margin-left:auto;color:var(--muted)">' + c.n + '</small></a>').join('') +
      '<h4>Help</h4><a href="/track">' + ic('truck', 20) + ' Track my order</a><a href="/delivery">' + ic('file', 20) + ' Delivery information</a><a href="/faq">' + ic('info', 20) + ' FAQ</a><a href="/contact">' + ic('phone', 20) + ' Contact us</a><a href="/safety">' + ic('shield', 20) + ' Medicine safety</a>' +
      '<div class="soc">' + socials() + '</div>';
    renderFooter();
  }
  function socials() {
    return '<a class="s-wa" href="' + waLink('Hello ' + BRAND + ', I need some help.') + '" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">' + oi('wa', 22) + '</a>' +
      '<a class="s-fb" href="' + FB + '" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">' + oi('fb', 22) + '</a>' +
      '<a class="s-gm" href="mailto:' + esc(S.settings.email) + '" aria-label="Email (Gmail)" title="Gmail">' + oi('gm', 22) + '</a>';
  }
  function renderFooter() {
    $('#footer').innerHTML = '<div class="wrap"><div class="fg"><div><a class="brand" href="/" aria-label="BioTouch Pharma home">' + logoHTML(44) + '</a><address>' + esc(TAGLINE) + '.<br>' + esc(ADDRESS) + '</address><div class="soc">' + socials() + '</div></div>' +
      '<div><h4>Shop</h4><ul><li><a href="/shop">All products</a></li>' + categories().map(c => '<li><a href="' + catHref(c.name) + '">' + esc(c.name) + 's</a></li>').join('') + '<li><a href="/cart">Cart</a></li><li><a href="/track">Track order</a></li></ul></div>' +
      '<div><h4>Help</h4><ul><li><a href="/delivery">Delivery</a></li><li><a href="/faq">FAQ</a></li><li><a href="/contact">Contact</a></li><li><a href="/safety">Medicine safety</a></li><li><a href="/about">About us</a></li></ul></div>' +
      '<div><h4>Legal</h4><ul><li><a href="/privacy">Privacy Policy</a></li><li><a href="/terms">Terms &amp; Conditions</a></li><li><a href="/returns">Return &amp; Refund Policy</a></li></ul></div></div>' +
      '<div class="fbot"><span>© ' + new Date().getFullYear() + ' ' + BRAND + ' · ' + COMPANY + '</span><span>Call or WhatsApp ' + esc(S.settings.phone) + '</span></div></div>';
  }
  function renderDock() {
    $('#dock-items').innerHTML =
      '<a href="' + FB + '" target="_blank" rel="noopener noreferrer" class="s-fb" aria-label="Facebook" title="Facebook">' + oi('fb', 22) + '</a>' +
      '<a href="mailto:' + esc(S.settings.email) + '?subject=Message%20to%20BioTouch%20Pharma" class="s-gm" aria-label="Email (Gmail)" title="Gmail">' + oi('gm', 22) + '</a>' +
      '<a href="#" id="dock-wa" class="s-wa dock-wa" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">' + oi('wa', 26) + '</a>';
    $('#dock-btn').innerHTML = ic('chat', 22);
  }

  /* ================= SEO (client side, mirrors the server-rendered tags) ================= */
  function setMeta(m) {
    document.title = m.title;
    const set = (sel, attr, val, create) => { let el = $(sel); if (!el && create) { el = document.createElement(create.tag); Object.keys(create.attrs).forEach(k => el.setAttribute(k, create.attrs[k])); document.head.appendChild(el); } if (el) el.setAttribute(attr, val); };
    const url = location.origin + (m.canon || location.pathname);
    set('meta[name="description"]', 'content', m.desc, { tag: 'meta', attrs: { name: 'description' } });
    set('link[rel="canonical"]', 'href', url, { tag: 'link', attrs: { rel: 'canonical' } });
    set('meta[property="og:title"]', 'content', m.title, { tag: 'meta', attrs: { property: 'og:title' } });
    set('meta[property="og:description"]', 'content', m.desc, { tag: 'meta', attrs: { property: 'og:description' } });
    set('meta[property="og:url"]', 'content', url, { tag: 'meta', attrs: { property: 'og:url' } });
    if (m.image) set('meta[property="og:image"]', 'content', location.origin + m.image, { tag: 'meta', attrs: { property: 'og:image' } });
    let rb = $('meta[name="robots"]');
    if (m.noindex) { if (!rb) { rb = document.createElement('meta'); rb.name = 'robots'; document.head.appendChild(rb); } rb.content = 'noindex,follow'; } else if (rb) rb.remove();
    const old = $('#ld-page'); if (old) old.remove();
    if (m.ld) { const s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-page'; s.textContent = JSON.stringify(m.ld); document.head.appendChild(s); }
  }

  /* ================= Components ================= */
  function badges(p) {
    let t = '';
    if (p.is_best_seller) t = '<span class="tag best">Best Seller</span>'; else if (isNew(p)) t = '<span class="tag new">New</span>'; else if (p.is_featured) t = '<span class="tag feat">Featured</span>';
    return (t ? '<div class="tags">' + t + '</div>' : '') + (discount(p) ? '<span class="off">-' + discount(p) + '%</span>' : '');
  }
  function productCard(p, first) {
    const a = availability(p), out = a.k === 'out', href = '/product/' + encodeURIComponent(p.id);
    return '<article class="pc"><a class="pc-img" href="' + href + '" aria-label="View ' + esc(p.name) + '">' + (imgOf(p) ? '<img src="' + esc(imgOf(p)) + '" alt="' + esc(p.name + (p.pack ? ', ' + p.pack : '')) + '" width="600" height="600" decoding="async"' + (first ? '' : ' loading="lazy"') + '>' : '') + badges(p) + '</a>' +
      '<div class="pc-b"><span class="pc-cat">' + esc(p.category) + (p.pack ? ' · ' + esc(p.pack) : '') + '</span>' +
      '<h3><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
      '<div class="pc-price"><b>' + taka(p.price) + '</b>' + (discount(p) ? '<s>' + taka(p.original_price) + '</s>' : '') + '</div>' +
      '<div class="stock ' + a.k + '">' + a.t + '</div>' +
      '<div class="pc-act"><button class="btn btn-o" type="button" data-act="add" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + ic('cart', 17) + ' Add to Cart</button>' +
      '<button class="btn btn-p" type="button" data-act="buy" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>Buy Now</button></div></div></article>';
  }
  const skeletons = n => '<div class="pgrid">' + Array(n).fill('<div class="pc skel"><div class="pc-img"><div class="sk"></div></div><div class="pc-b"><div class="sk" style="height:12px;width:40%"></div><div class="sk" style="height:34px"></div><div class="sk" style="height:22px;width:50%"></div><div class="sk" style="height:42px"></div></div></div>').join('') + '</div>';
  const grid = (list, firstEager) => '<div class="pgrid">' + list.map((p, i) => productCard(p, firstEager && i < 2)).join('') + '</div>';
  const qtyCtl = (id, q, p) => '<div class="qty" role="group" aria-label="Quantity"><button type="button" data-act="dec" data-id="' + esc(id) + '" aria-label="Decrease quantity"' + (q <= 1 ? '' : '') + '>&minus;</button><output aria-live="polite">' + q + '</output><button type="button" data-act="inc" data-id="' + esc(id) + '" aria-label="Increase quantity"' + (p && q >= maxQty(p) ? ' disabled' : '') + '>+</button></div>';
  const secHead = (eyebrow, title, link, linkText) => '<div class="sec-h"><div><span class="eyebrow">' + eyebrow + '</span><h2>' + title + '</h2></div>' + (link ? '<a class="link" href="' + link + '">' + linkText + ' →</a>' : '') + '</div>';
  const crumbs = parts => '<nav class="crumbs" aria-label="Breadcrumb">' + parts.map((x, i) => i < parts.length - 1 ? '<a href="' + x[1] + '">' + esc(x[0]) + '</a><span aria-hidden="true">/</span>' : '<span aria-current="page">' + esc(x[0]) + '</span>').join('') + '</nav>';
  const loadErr = () => '<div class="wrap page"><div class="empty"><h3>We couldn’t load the products</h3><p>Please check your connection and try again, or WhatsApp us on ' + esc(S.settings.phone) + '.</p><p style="margin-top:16px"><button class="btn btn-t" type="button" data-act="retry">Try again</button></p></div></div>';

  /* ================= Views ================= */
  function heroArt() {
    return '<svg viewBox="0 0 520 460" role="img" aria-label="Illustration of a pharmacy pack, capsule and leaf"><circle cx="270" cy="230" r="205" fill="#D5ECE8"/><circle cx="270" cy="230" r="150" fill="#EAF6F4"/><g class="float"><rect x="150" y="70" width="240" height="310" rx="30" fill="#fff" stroke="#D3E4E2" stroke-width="2"/><circle cx="270" cy="178" r="56" fill="#087F8C"/><rect x="262" y="148" width="16" height="60" rx="8" fill="#fff"/><rect x="240" y="170" width="60" height="16" rx="8" fill="#fff"/><rect x="190" y="262" width="160" height="12" rx="6" fill="#D3E4E2"/><rect x="190" y="286" width="110" height="12" rx="6" fill="#D3E4E2"/><rect x="190" y="320" width="84" height="30" rx="15" fill="#176B45"/></g><g class="float b"><g transform="rotate(-28 100 290)"><rect x="40" y="268" width="124" height="46" rx="23" fill="#fff" stroke="#087F8C" stroke-width="3"/><path d="M63 268H102V314H63A23 23 0 0 1 63 268Z" fill="#087F8C"/></g></g><g class="float c"><path d="M410 96C470 82 494 142 470 190C422 190 396 154 410 96Z" fill="#176B45"/><path d="M414 104C432 130 450 160 466 184" fill="none" stroke="#EAF6F4" stroke-width="3" stroke-linecap="round"/></g></svg>';
  }

  function viewHome() {
    const meta = { title: 'BioTouch Pharma – Glamorous Health Care | Online Pharmacy in Bangladesh', desc: 'Order healthcare products from BioTouch Pharma, Thakurgaon. Cash on Delivery all over Bangladesh.' };
    const hero = '<section class="hero"><div class="wrap"><div><span class="chip">' + COMPANY + ' · Thakurgaon</span><h1>Your Health,<br><em>Our Priority.</em></h1>' +
      '<p class="lede">' + BRAND + ' brings healthcare products to your door, all over Bangladesh. Order online and pay in cash when it arrives.</p>' +
      '<div class="cta"><a class="btn btn-p btn-lg" href="/shop">Shop Now</a><a class="btn btn-wa btn-lg" href="' + waLink('Hello ' + BRAND + ', I would like to ask about your products.') + '" target="_blank" rel="noopener noreferrer">' + oi('wa', 20) + ' Chat on WhatsApp</a></div></div><div class="hero-art">' + heroArt() + '</div></div></section>' +
      '<div class="wrap"><div class="trust">' +
      '<div><span class="ic">' + ic('truck', 22) + '</span><p><b>Delivery all over Bangladesh</b><span>One flat charge of ' + taka(delivery()) + '</span></p></div>' +
      '<div><span class="ic">' + ic('cash', 22) + '</span><p><b>Cash on Delivery</b><span>Pay when your parcel arrives</span></p></div>' +
      '<div><span class="ic">' + ic('shield', 22) + '</span><p><b>Safety checked</b><span>Batch, expiry &amp; storage checks</span></p></div>' +
      '<div><span class="ic">' + ic('chat', 22) + '</span><p><b>WhatsApp support</b><span>' + esc(S.settings.phone) + '</span></p></div></div></div>';
    if (!S.loaded) return { ...meta, html: hero + '<div class="wrap sec">' + secHead('Products', 'Loading…') + skeletons(5) + '</div>' };
    if (S.failed) return { ...meta, html: hero + loadErr() };
    const all = S.products, shown = new Set(); let body = '';
    const cs = categories();
    if (cs.length) body += '<section class="wrap sec rv">' + secHead('Categories', 'Shop by category') + '<div class="cats">' + cs.map(c => '<a class="cat" href="' + catHref(c.name) + '"><span class="ci">' + ic(catIcon(c.name), 30) + '</span><b>' + esc(c.name) + 's</b><span>' + c.n + ' product' + (c.n === 1 ? '' : 's') + '</span></a>').join('') + '</div></section>';
    const sec = (eyebrow, title, list, link, text, eager) => {
      const fresh = list.filter(p => !shown.has(p.id)); if (!fresh.length) return;
      fresh.forEach(p => shown.add(p.id));
      body += '<section class="wrap sec rv">' + secHead(eyebrow, title, link, text) + grid(fresh, eager) + '</section>';
    };
    const feat = all.filter(p => p.is_featured);
    sec('Featured products', feat.length ? 'Featured products' : 'Our products', feat.length ? feat : all, '/shop', 'View all products', true);
    sec('Just in', 'New arrivals', all.filter(isNew), '/shop?sort=new', 'See newest');
    sec('Customer favourites', 'Best-selling products', all.filter(p => p.is_best_seller), '/shop?sort=popular', 'See all');
    sec('Limited-time prices', 'Special offers', all.filter(p => discount(p) > 0), '/shop', 'See all');
    sec('Most ordered', 'Popular products', all.filter(p => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 10), '/shop?sort=popular', 'See all');
    sec('Latest additions', 'Recently added', all.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 10), '/shop?sort=new', 'See all');
    body += '<section class="wrap sec rv"><div class="grid3">' +
      '<div class="panel info"><span class="ic">' + ic('truck') + '</span><h3>Nationwide delivery</h3><p>We deliver to every district for a flat <b>' + taka(delivery()) + '</b>. We confirm your delivery by phone or WhatsApp.</p><a class="link" href="/delivery">Delivery details</a></div>' +
      '<div class="panel info"><span class="ic">' + ic('shield') + '</span><h3>Medicine safety first</h3><p>Authenticity, DGDA authorisation, batch, expiry, storage and prescription rules are checked before sale.</p><a class="link" href="/safety">Read safety information</a></div>' +
      '<div class="panel info"><span class="ic">' + ic('pin') + '</span><h3>Visit the pharmacy</h3><p>' + esc(ADDRESS) + '</p><a class="link" href="' + MAPS + '" target="_blank" rel="noopener noreferrer">Open in Maps</a></div></div></section>';
    return { ...meta, html: hero + body };
  }

  /* ----- Shop with search / filter / sort ----- */
  const SORTS = { new: 'Newest first', popular: 'Popular products', 'price-asc': 'Price: Low to High', 'price-desc': 'Price: High to Low' };
  const readFilters = qs => ({ q: qs.get('q') || '', cat: qs.get('cat') || '', type: qs.get('type') || '', min: qs.get('min') || '', max: qs.get('max') || '', avail: qs.get('avail') === '1', sort: SORTS[qs.get('sort')] ? qs.get('sort') : 'new' });
  let F = readFilters(new URLSearchParams());
  const hay = p => [p.name, p.category, p.product_type, p.pack, p.keywords, p.manufacturer, p.description].join(' ').toLowerCase();
  function filtered() {
    const toks = F.q.toLowerCase().split(/\s+/).filter(Boolean), min = F.min === '' ? null : Number(F.min), max = F.max === '' ? null : Number(F.max);
    let l = S.products.filter(p => (!F.cat || p.category === F.cat) && (!F.type || p.product_type === F.type) && (!F.avail || availability(p).k !== 'out') &&
      (min == null || isNaN(min) || p.price >= min) && (max == null || isNaN(max) || p.price <= max) && toks.every(t => hay(p).indexOf(t) > -1));
    const by = { 'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price, popular: (a, b) => (b.sold - a.sold) || String(b.created_at).localeCompare(String(a.created_at)), new: (a, b) => String(b.created_at).localeCompare(String(a.created_at)) };
    return l.sort(by[F.sort]);
  }
  function filterQuery() {
    const u = new URLSearchParams();
    if (F.q) u.set('q', F.q); if (F.cat) u.set('cat', F.cat); if (F.type) u.set('type', F.type); if (F.min !== '') u.set('min', F.min); if (F.max !== '') u.set('max', F.max);
    if (F.avail) u.set('avail', '1'); if (F.sort !== 'new') u.set('sort', F.sort);
    const s = u.toString(); return s ? '?' + s : '';
  }
  function viewShop(qs) {
    F = readFilters(qs);
    const title = F.cat ? F.cat + 's | Shop | BioTouch Pharma' : F.q ? 'Search: ' + F.q + ' | BioTouch Pharma' : 'Shop all products | BioTouch Pharma';
    const meta = { title, desc: F.cat ? 'Buy ' + F.cat.toLowerCase() + ' products from BioTouch Pharma. Cash on Delivery all over Bangladesh.' : 'Browse BioTouch Pharma healthcare products. Search, filter and order with Cash on Delivery across Bangladesh.', canon: F.cat ? '/shop?cat=' + encodeURIComponent(F.cat) : '/shop', noindex: !!F.q };
    if (!S.loaded) return { ...meta, html: '<div class="wrap"><div class="shop"><div></div><div>' + skeletons(4) + '</div></div></div>' };
    if (S.failed) return { ...meta, html: loadErr() };
    const cs = categories(), types = Array.from(new Set(S.products.map(p => p.product_type).filter(Boolean))).sort();
    const prices = S.products.map(p => p.price), lo = Math.min.apply(null, prices), hi = Math.max.apply(null, prices);
    const opt = (name, val, label, n, checked, type) => '<label class="opt"><input type="' + (type || 'radio') + '" name="' + name + '" value="' + esc(val) + '"' + (checked ? ' checked' : '') + '> ' + esc(label) + (n != null ? '<small>' + n + '</small>' : '') + '</label>';
    const panel = '<aside class="filters panel" id="filters" aria-label="Filters"><div class="fsheet-h"><b>Filters</b><button class="btn btn-g" type="button" data-act="closefilters" style="min-height:38px;padding:0 14px">Close</button></div>' +
      '<h3>Filters <button class="link" type="button" data-act="clearfilters" style="border:0;background:none;font-size:13px">Clear all</button></h3><div class="fbody">' +
      '<div class="fgroup"><h4>Category</h4>' + opt('cat', '', 'All categories', S.products.length, !F.cat) + cs.map(c => opt('cat', c.name, c.name + 's', c.n, F.cat === c.name)).join('') + '</div>' +
      (types.length > 1 ? '<div class="fgroup"><h4>Product type</h4>' + opt('type', '', 'Any type', null, !F.type) + types.map(t => opt('type', t, t, null, F.type === t)).join('') + '</div>' : '') +
      '<div class="fgroup"><h4>Price (৳)</h4><div class="range"><input type="number" inputmode="numeric" min="0" name="min" placeholder="' + lo + '" value="' + esc(F.min) + '" aria-label="Minimum price"><span>–</span><input type="number" inputmode="numeric" min="0" name="max" placeholder="' + hi + '" value="' + esc(F.max) + '" aria-label="Maximum price"></div></div>' +
      '<div class="fgroup"><h4>Availability</h4>' + opt('avail', '1', 'In stock only', null, F.avail, 'checkbox') + '</div></div>' +
      '<div class="fsheet-f"><button class="btn btn-o" type="button" data-act="clearfilters">Clear all</button><button class="btn btn-t" style="flex:1" type="button" data-act="closefilters" id="show-n">Show results</button></div></aside>';
    const html = '<div class="wrap">' + crumbs([['Home', '/'], [F.cat ? F.cat + 's' : 'Shop', '/shop']]) + '<div class="shop">' + panel +
      '<section class="shop-main" aria-label="Products"><div class="toolbar"><div class="cnt" id="cnt" aria-live="polite"></div><div style="display:flex;gap:8px"><button class="btn btn-g fbtn" type="button" data-act="openfilters" style="min-height:42px;padding:0 14px">' + ic('filter', 18) + ' Filters</button>' +
      '<label class="sr" for="sort">Sort by</label><select class="sel" id="sort">' + Object.keys(SORTS).map(k => '<option value="' + k + '"' + (F.sort === k ? ' selected' : '') + '>' + SORTS[k] + '</option>').join('') + '</select></div></div>' +
      '<div class="active" id="active"></div><div id="results"></div></section></div></div>';
    return { ...meta, html, after: renderResults };
  }
  function renderResults() {
    const box = $('#results'); if (!box) return;
    const list = filtered();
    $('#cnt').innerHTML = list.length + ' product' + (list.length === 1 ? '' : 's') + (F.q ? ' <small>for “' + esc(F.q) + '”</small>' : '');
    const sn = $('#show-n'); if (sn) sn.textContent = 'Show ' + list.length + ' result' + (list.length === 1 ? '' : 's');
    const chips = [];
    if (F.q) chips.push(['q', 'Search: ' + F.q]); if (F.cat) chips.push(['cat', F.cat]); if (F.type) chips.push(['type', F.type]);
    if (F.min !== '' || F.max !== '') chips.push(['price', 'Price: ' + (F.min !== '' ? taka(F.min) : '৳0') + ' – ' + (F.max !== '' ? taka(F.max) : 'any')]); if (F.avail) chips.push(['avail', 'In stock only']);
    $('#active').innerHTML = chips.map(c => '<button type="button" data-act="rmfilter" data-k="' + c[0] + '">' + esc(c[1]) + ' ' + ic('close', 14) + '</button>').join('');
    box.innerHTML = list.length ? grid(list) : '<div class="empty"><h3>No products found</h3><p>' + (F.q ? 'Nothing matches “' + esc(F.q) + '”. Check the spelling or try fewer words.' : 'Try changing or clearing your filters.') + '</p><p style="margin-top:16px"><button class="btn btn-t" type="button" data-act="clearfilters">Clear search and filters</button></p></div>';
    history.replaceState(null, '', '/shop' + filterQuery());
    const qi = $('#q'); if (qi && document.activeElement !== qi) { qi.value = F.q; $('#qclr').hidden = !F.q; }
    markNav();
  }

  /* ----- Product page ----- */
  const ui = { pq: 1, pid: null };
  function viewProduct(id) {
    if (!S.loaded) return { title: 'BioTouch Pharma', desc: '', html: '<div class="wrap page">' + skeletons(2) + '</div>' };
    if (S.failed) return { title: 'BioTouch Pharma', desc: '', html: loadErr() };
    const p = find(id);
    if (!p) return { title: 'Product not found | BioTouch Pharma', desc: 'This product is not available.', noindex: true, html: view404Html('We couldn’t find that product') };
    if (ui.pid !== p.id) { ui.pid = p.id; ui.pq = 1; }
    const a = availability(p), out = a.k === 'out', imgs = (p.images || []).filter(Boolean), main = imgs[0];
    ui.pq = Math.max(1, Math.min(ui.pq, Math.max(1, maxQty(p))));
    const desc = p.description || (p.name + (p.pack ? ', ' + p.pack : '') + ' – ' + p.category + ' from ' + BRAND + '. Cash on Delivery all over Bangladesh.');
    const wa = 'Hello ' + BRAND + ', I would like to ask about ' + p.name + (p.pack ? ' (' + p.pack + ')' : '') + ', ' + taka(p.price) + '.\n' + location.origin + '/product/' + p.id;
    const rows = [['Product', esc(p.name)], p.pack && ['Pack size', esc(p.pack)], ['Category', esc(p.category)], p.product_type && ['Type', esc(p.product_type)], p.manufacturer && ['Manufacturer', esc(p.manufacturer)],
      p.composition && ['Ingredients / composition', esc(p.composition)], p.usage && ['Directions for use', esc(p.usage)], p.storage && ['Storage', esc(p.storage)], ['Price', taka(p.price) + ' per pack'], ['Availability', a.t]].filter(Boolean);
    const related = S.products.filter(x => x.id !== p.id).sort((x, y) => (y.category === p.category) - (x.category === p.category)).slice(0, 5);
    const actions = (cls) => '<div class="buy ' + cls + '"><div class="qty" role="group" aria-label="Quantity"><button type="button" data-act="pqd" aria-label="Decrease quantity">&minus;</button><output data-qty aria-live="polite">' + ui.pq + '</output><button type="button" data-act="pqu" aria-label="Increase quantity">+</button></div>' +
      '<button class="btn btn-t btn-lg" type="button" data-act="addq" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + ic('cart', 20) + ' ADD TO CART</button><button class="btn btn-p btn-lg" type="button" data-act="buyq" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>BUY NOW</button></div>';
    const html = '<div class="wrap">' + crumbs([['Home', '/'], ['Shop', '/shop'], [p.category + 's', catHref(p.category)], [p.name, '']]) +
      '<section class="pd"><div class="gal"><div class="gal-main">' + (main ? '<img id="gmain" src="' + esc(main) + '" alt="' + esc(p.name + (p.pack ? ', ' + p.pack : '')) + '" width="800" height="800" fetchpriority="high" decoding="async">' : '') + badges(p) + '</div>' +
      (imgs.length > 1 ? '<div class="thumbs">' + imgs.map((u, i) => '<button type="button" data-act="thumb" data-src="' + esc(u) + '" aria-label="Show image ' + (i + 1) + '" aria-current="' + (i === 0) + '"><img src="' + esc(u) + '" alt="" width="72" height="72" loading="lazy"></button>').join('') + '</div>' : '') + '</div>' +
      '<div class="pinfo panel"><a class="chip" href="' + catHref(p.category) + '">' + esc(p.category) + '</a><h1>' + esc(p.name) + '</h1>' +
      '<div class="facts">' + (p.pack ? '<span>Pack size: <b>' + esc(p.pack) + '</b></span>' : '') + '<span class="stock ' + a.k + '">' + a.t + '</span></div>' +
      '<div class="pbox"><span class="now">' + taka(p.price) + '</span>' + (discount(p) ? '<s>' + taka(p.original_price) + '</s><span class="save">Save ' + discount(p) + '%</span>' : '') + '</div>' +
      actions('inl') + '<a class="btn btn-o full" href="' + waLink(wa) + '" target="_blank" rel="noopener noreferrer" data-wa-product>' + oi('wa', 18) + ' Ask about this product on WhatsApp</a>' +
      '<div class="mini" style="margin-top:18px"><div>' + ic('truck', 20) + '<span><b>Delivery ' + taka(delivery()) + '</b> all over Bangladesh. We confirm your order by phone or WhatsApp.</span></div><div>' + ic('cash', 20) + '<span><b>Cash on Delivery.</b> Pay when your parcel arrives.</span></div><div>' + ic('undo', 20) + '<span><b>Wrong or damaged item?</b> <a class="link" href="/returns">See return policy</a></span></div></div></div></section>' +
      '<section class="psec panel"><h2>Description</h2><p>' + esc(desc) + '</p></section>' +
      '<section class="psec panel"><h2>Specifications</h2><dl class="spec">' + rows.map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl><p class="hint" style="margin-top:10px">Only confirmed details are shown. Batch number and expiry date are checked on every pack we dispatch.</p></section>' +
      '<section class="psec panel"><h2>Safety information</h2>' + (p.warnings ? '<div class="notice bad" style="margin-bottom:12px">' + ic('info') + '<div>' + esc(p.warnings) + '</div></div>' : '') +
      '<div class="notice">' + ic('info') + '<div><b>Verify before use.</b> Always read the label and leaflet. Do not self-medicate. If this product needs a prescription we will ask for it before dispatch. <a class="link" href="/safety">Medicine safety information</a></div></div></section>' +
      '<section class="psec panel"><h2>Delivery &amp; returns</h2><div class="cols"><div><b>Delivery</b><p class="hint" style="font-size:14.5px;margin-top:4px">All over Bangladesh for ' + taka(delivery()) + '. Payment is Cash on Delivery. We contact you to confirm the order and delivery time. <a class="link" href="/delivery">Details</a></p></div><div><b>Returns</b><p class="hint" style="font-size:14.5px;margin-top:4px">Report a wrong or damaged item on WhatsApp with your Order ID and a photo. <a class="link" href="/returns">Return &amp; refund policy</a></p></div></div></section>' +
      '<section class="psec panel"><h2>Customer reviews</h2><p class="hint" style="font-size:14.5px">No customer reviews yet. We publish only reviews written by real customers.</p></section>' +
      (related.length ? '<section class="sec">' + secHead('You may also like', 'Related products') + grid(related) + '</section>' : '') + '</div>' +
      '<div class="stickybar" id="stickybar"><div class="qty" role="group" aria-label="Quantity"><button type="button" data-act="pqd" aria-label="Decrease quantity">&minus;</button><output data-qty aria-live="polite">' + ui.pq + '</output><button type="button" data-act="pqu" aria-label="Increase quantity">+</button></div>' +
      '<button class="btn btn-o" type="button" data-act="addq" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>Add to Cart</button><button class="btn btn-p" type="button" data-act="buyq" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>Buy Now</button></div>';
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, category: p.category, description: desc, image: main ? [location.origin + main] : undefined, brand: { '@type': 'Brand', name: COMPANY },
      offers: { '@type': 'Offer', url: location.origin + '/product/' + p.id, priceCurrency: 'BDT', price: String(p.price), availability: out ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } };
    return { title: p.name + (p.pack ? ' ' + p.pack : '') + ' – ' + taka(p.price) + ' | BioTouch Pharma', desc: desc.slice(0, 300), canon: '/product/' + p.id, image: main, ld, html, bar: true, product: p };
  }

  /* ----- Cart ----- */
  function summaryBox(items, opts) {
    opts = opts || {};
    const sub = sumLines(items), d = delivery();
    return '<aside class="sum panel" aria-label="Order summary"><h2>Order summary</h2>' +
      (opts.lines ? items.map(l => '<div class="it"><img src="' + esc(imgOf(l.p)) + '" alt="" width="56" height="56"><div class="n">' + esc(l.p.name) + '<small>' + esc(l.p.pack) + ' · ' + taka(l.p.price) + '</small>' + qtyCtl(l.p.id, l.q, l.p) + '</div><b>' + taka(l.p.price * l.q) + '</b></div>').join('') : '') +
      '<div class="sr-row"><span>Subtotal (' + items.reduce((n, l) => n + l.q, 0) + ' item' + (items.reduce((n, l) => n + l.q, 0) === 1 ? '' : 's') + ')</span><b>' + taka(sub) + '</b></div>' +
      '<div class="sr-row"><span>Delivery charge</span><b>' + taka(d) + '</b></div><div class="sr-row tot"><span>Total</span><span>' + taka(sub + d) + '</span></div>' + (opts.extra || '') + '</aside>';
  }
  function viewCart() {
    const meta = { title: 'Your cart | BioTouch Pharma', desc: 'Review your cart.', noindex: true };
    if (!S.loaded) return { ...meta, html: '<div class="wrap page"><h1>Your cart</h1>' + skeletons(2) + '</div>' };
    const items = lineItems(false);
    if (!items.length) return { ...meta, html: '<div class="wrap page"><h1>Your cart</h1><div class="empty" style="margin-top:18px"><h3>Your cart is empty</h3><p>Add a product to get started.</p><p style="margin-top:16px"><a class="btn btn-t" href="/shop">Shop Now</a></p></div></div>' };
    const n = cartCount(), tot = sumLines(items) + delivery();
    return { ...meta, bar: true, html: '<div class="wrap page"><h1>Your cart</h1><p class="hint">' + n + (n === 1 ? ' item' : ' items') + '</p><div class="two"><div class="panel" style="padding:6px 20px">' +
      items.map(l => '<div class="line"><a href="/product/' + encodeURIComponent(l.p.id) + '"><img src="' + esc(imgOf(l.p)) + '" alt="' + esc(l.p.name) + '" width="84" height="84" loading="lazy"></a><div><h3><a href="/product/' + encodeURIComponent(l.p.id) + '">' + esc(l.p.name) + '</a></h3><p class="m">' + esc(l.p.pack) + ' · ' + taka(l.p.price) + ' each</p>' + qtyCtl(l.p.id, l.q, l.p) + '</div><div class="lt"><b>' + taka(l.p.price * l.q) + '</b><button class="rm" type="button" data-act="remove" data-id="' + esc(l.p.id) + '" aria-label="Remove ' + esc(l.p.name) + '">Remove</button></div></div>').join('') + '</div>' +
      summaryBox(items, { extra: '<a class="btn btn-p btn-lg full" style="margin-top:16px" href="/checkout">Proceed to checkout</a><p class="hint" style="text-align:center">Payment: Cash on Delivery</p>' }) + '</div></div>' +
      '<div class="stickybar"><div class="tot"><small>Total</small><b>' + taka(tot) + '</b></div><a class="btn btn-p" href="/checkout" style="flex:1.4">Checkout</a></div>' };
  }

  /* ----- Checkout ----- */
  function viewCheckout(qs) {
    const meta = { title: 'Checkout | BioTouch Pharma', desc: 'Enter your delivery details and place your Cash on Delivery order.', noindex: true };
    const buyMode = qs.get('buy') === '1';
    if (!S.loaded) return { ...meta, html: '<div class="wrap page"><h1>Checkout</h1>' + skeletons(2) + '</div>' };
    const items = lineItems(buyMode);
    if (!items.length) return { ...meta, html: '<div class="wrap page"><h1>Checkout</h1><div class="empty" style="margin-top:18px"><h3>Nothing to check out</h3><p>Your ' + (buyMode ? 'selection' : 'cart') + ' is empty.</p><p style="margin-top:16px"><a class="btn btn-t" href="/shop">Browse products</a></p></div></div>' };
    if (!ss.get('bt-idem')) ss.set('bt-idem', uid());
    const sv = jparse(ls.get('bt-cust'), {}), tot = sumLines(items) + delivery();
    const fld = (id, label, extra, html) => '<div class="field' + (extra || '') + '"><label for="f-' + id + '">' + label + '</label>' + html + '<div class="err" id="e-' + id + '"></div></div>';
    const html = '<div class="wrap page">' + crumbs([[buyMode ? 'Buy Now' : 'Cart', buyMode ? '/shop' : '/cart'], ['Checkout', '']]) + '<h1>Checkout</h1>' +
      (buyMode ? '<div class="notice good" style="margin-top:10px">' + ic('check') + '<div><b>Buy Now order.</b> Only this product will be ordered. Your cart is not affected.</div></div>' : '') +
      '<div class="two"><form class="panel form" id="checkout-form" novalidate data-buy="' + (buyMode ? 1 : 0) + '"><h2 style="font-size:19px;margin-bottom:14px">Delivery information</h2><div class="fgrid">' +
      fld('name', 'Full name', '', '<input id="f-name" name="name" autocomplete="name" required value="' + esc(sv.name || '') + '">') +
      fld('phone', 'Mobile number', '', '<input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required value="' + esc(sv.phone || '') + '">') +
      fld('alt_phone', 'Alternative mobile <i>(optional)</i>', '', '<input id="f-alt_phone" name="alt_phone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" value="' + esc(sv.alt_phone || '') + '">') +
      fld('district', 'District', '', '<select id="f-district" name="district" autocomplete="address-level1" required><option value="">Select district</option>' + DISTRICTS.map(d => '<option' + (sv.district === d ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select>') +
      fld('area', 'Upazila / Area', ' full', '<input id="f-area" name="area" autocomplete="address-level2" placeholder="e.g. Thakurgaon Sadar" required value="' + esc(sv.area || '') + '">') +
      fld('address', 'Complete delivery address', ' full', '<textarea id="f-address" name="address" autocomplete="street-address" placeholder="House, road, village / mohalla, landmark" required>' + esc(sv.address || '') + '</textarea>') +
      fld('notes', 'Order notes <i>(optional)</i>', ' full', '<textarea id="f-notes" name="notes" style="min-height:72px" maxlength="300"></textarea>') +
      '<div class="field full hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '</div><h2 style="font-size:19px;margin:22px 0 12px">Payment method</h2><label class="pay"><input type="radio" name="pay" value="cod" checked><span><b>Cash on Delivery</b><span>Pay in cash when your order arrives. You are not charged online.</span></span></label>' +
      '<div id="form-err" role="alert"></div>' +
      '<button class="btn btn-p btn-lg full noprint" id="place" type="submit" style="margin-top:18px">' + ic('lock', 18) + ' Place order · ' + taka(tot) + '</button><p class="hint" style="text-align:center;margin-top:8px">By placing your order you agree to our <a class="link" href="/terms">Terms</a> and <a class="link" href="/privacy">Privacy Policy</a>. Our team will contact you to confirm.</p></form>' +
      '<div id="co-sum">' + summaryBox(items, { lines: true }) + '</div></div></div>' +
      '<div class="stickybar"><div class="tot"><small>Total payable</small><b id="bar-tot">' + taka(tot) + '</b></div><button class="btn btn-p" type="submit" form="checkout-form" style="flex:1.4">Place order</button></div>';
    return { ...meta, html, bar: true, buyMode };
  }
  function refreshCheckoutSummary() {
    const form = $('#checkout-form'); if (!form) return;
    const buy = form.dataset.buy === '1', items = lineItems(buy);
    if (!items.length) { render(); return; }
    $('#co-sum').innerHTML = summaryBox(items, { lines: true });
    const tot = taka(sumLines(items) + delivery());
    $('#place').innerHTML = ic('lock', 18) + ' Place order · ' + tot; $('#bar-tot').textContent = tot;
  }
  const FIELD_IDS = ['name', 'phone', 'alt_phone', 'district', 'area', 'address'];
  function setErr(f, msg) { const i = $('#f-' + f), e = $('#e-' + f); if (!i) return; e.textContent = msg || ''; if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
  let submitting = false;
  async function submitOrder(form) {
    if (submitting) return;
    const buy = form.dataset.buy === '1', items = lineItems(buy);
    const v = {}; FIELD_IDS.concat(['notes']).forEach(f => { v[f] = ($('#f-' + f).value || '').trim(); });
    const errs = {};
    if (v.name.length < 2) errs.name = 'Enter your full name.';
    if (!phoneOK(v.phone)) errs.phone = 'Enter a valid Bangladesh mobile number, like 01XXXXXXXXX.';
    if (v.alt_phone && !phoneOK(v.alt_phone)) errs.alt_phone = 'Alternative number is not valid.';
    if (!v.district) errs.district = 'Choose your district.';
    if (v.area.length < 2) errs.area = 'Enter your upazila or area.';
    if (v.address.length < 10) errs.address = 'Enter your full address (house, road, area).';
    FIELD_IDS.forEach(f => setErr(f, errs[f]));
    $('#form-err').innerHTML = '';
    const firstBad = FIELD_IDS.find(f => errs[f]);
    if (firstBad) { $('#f-' + firstBad).focus(); $('#f-' + firstBad).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (!items.length) { render(); return; }
    submitting = true;
    const btn = $('#place'), old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Placing order…';
    const bar = $('.stickybar .btn'); if (bar) bar.disabled = true;
    const body = { ...v, payment_method: 'cod', idem: ss.get('bt-idem'), website: form.elements.website.value, items: items.map(l => ({ id: l.p.id, qty: l.q })) };
    let res = null, data = null;
    try { res = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) }); data = await res.json().catch(() => null); } catch (e) { res = null; }
    submitting = false;
    if (res && res.ok && data && data.ok) {
      ls.set('bt-cust', JSON.stringify({ name: v.name, phone: v.phone, alt_phone: v.alt_phone, district: v.district, area: v.area, address: v.address }));
      if (buy) { buyNow = null; ss.del('bt-buy'); } else { cart = {}; saveCart(); }
      ss.del('bt-idem'); ss.set('bt-last', JSON.stringify(data.order)); ss.set('bt-just', data.order.id);
      go('/order/' + data.order.id, true); return;
    }
    btn.disabled = false; btn.innerHTML = old; if (bar) bar.disabled = false;
    if (res && data && data.fields) { Object.keys(data.fields).forEach(f => setErr(f, data.fields[f])); const f = FIELD_IDS.find(x => data.fields[x]); if (f) $('#f-' + f).focus(); if (data.fields.items) $('#form-err').innerHTML = '<div class="notice bad" style="margin-top:14px">' + esc(data.fields.items) + '</div>'; return; }
    if (res && data && (res.status === 409)) { $('#form-err').innerHTML = '<div class="notice bad" style="margin-top:14px">' + ic('info') + '<div>' + esc(data.error) + '</div></div>'; await refreshProductsQuiet(); refreshCheckoutSummary(); return; }
    if (res && data && data.error && res.status < 500 && res.status !== 404 && res.status !== 503) { $('#form-err').innerHTML = '<div class="notice bad" style="margin-top:14px">' + ic('info') + '<div>' + esc(data.error) + '</div></div>'; return; }
    // Backend unreachable / not configured: never pretend the order was placed.
    const msg = 'Hello ' + BRAND + ', I would like to order:\n' + items.map(l => '• ' + l.p.name + (l.p.pack ? ' (' + l.p.pack + ')' : '') + ' × ' + l.q + ' = ' + taka(l.p.price * l.q)).join('\n') + '\n\nDelivery: ' + taka(delivery()) + '\nTotal: ' + taka(sumLines(items) + delivery()) + '\nPayment: Cash on Delivery\n\nName: ' + v.name + '\nPhone: ' + v.phone + '\nAddress: ' + v.address + ', ' + v.area + ', ' + v.district + (v.notes ? '\nNotes: ' + v.notes : '') + '\n\nPlease confirm availability and delivery.';
    $('#form-err').innerHTML = '<div class="notice bad" style="margin-top:14px">' + ic('info') + '<div><b>Your order was NOT placed.</b> We couldn’t reach our order system just now. Please try again, or send this order to us on WhatsApp. It is confirmed only after our team replies.<p style="margin-top:10px"><a class="btn btn-wa" href="' + waLink(msg) + '" target="_blank" rel="noopener noreferrer">' + oi('wa', 18) + ' Send order on WhatsApp</a></p></div></div>';
  }
  async function refreshProductsQuiet() { try { const r = await fetch('/api/products'); const d = await r.json(); if (d && d.products) { S.products = d.products; sanitizeCart(); updateCount(); } } catch (e) {} }

  /* ----- Order confirmation / tracking ----- */
  const STEPS = [['pending', 'Order placed'], ['confirmed', 'Confirmed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
  const PAYL = { unpaid: 'Unpaid – pay on delivery', paid: 'Paid', refunded: 'Refunded' };
  function orderDetail(o, justPlaced) {
    const idx = STEPS.findIndex(s => s[0] === o.status);
    const msg = 'Hello ' + BRAND + ', about my order ' + o.id + ':\n' + o.items.map(i => '• ' + i.name + (i.pack ? ' (' + i.pack + ')' : '') + ' × ' + i.qty).join('\n') + '\nTotal: ' + taka(o.total) + '\nName: ' + o.name + '\nPhone: ' + o.phone;
    return '<div class="wrap page" style="max-width:900px">' +
      (justPlaced ? '<div class="ok-head"><div class="ok-ic">' + ic('check', 38) + '</div><h1>Thank you, your order is placed!</h1><p class="hint" style="font-size:15px;margin-top:6px">Our team will contact you on <b>' + esc(o.phone) + '</b> to confirm your order.</p>' : '<div class="ok-head"><h1>Order status</h1>') +
      '<div class="oid"><span id="oid-t">' + esc(o.id) + '</span><button type="button" data-act="copyid" data-id="' + esc(o.id) + '">Copy</button></div><p class="hint" style="margin-top:6px">Keep this Order ID. You will need it with your mobile number to track the order.</p></div>' +
      '<section class="panel psec" style="margin-top:14px"><h2>Order status</h2>' +
      (o.status === 'cancelled' ? '<div class="notice bad">' + ic('info') + '<div><b>This order was cancelled.</b> Contact us on WhatsApp if you have questions.</div></div>' :
        '<ol class="tl">' + STEPS.map((s, i) => '<li class="' + (i <= idx ? 'done' : '') + (i === idx ? ' cur' : '') + '">' + s[1] + '</li>').join('') + '</ol>') +
      '<ul class="ev">' + (o.events || []).map(e => '<li>' + esc(e.created_at) + ' UTC · ' + esc(e.event) + '</li>').join('') + '</ul></section>' +
      '<div class="cols" style="margin-top:16px"><section class="panel psec" style="margin:0"><h2>Order summary</h2>' + o.items.map(i => '<div class="sr-row"><span>' + esc(i.name) + (i.pack ? ' <small>(' + esc(i.pack) + ')</small>' : '') + ' × ' + i.qty + '</span><b>' + taka(i.unit_price * i.qty) + '</b></div>').join('') +
      '<div class="sr-row" style="border-top:1px solid var(--line);margin-top:6px"><span>Subtotal</span><b>' + taka(o.subtotal) + '</b></div><div class="sr-row"><span>Delivery</span><b>' + taka(o.delivery) + '</b></div><div class="sr-row tot"><span>Total payable</span><span>' + taka(o.total) + '</span></div></section>' +
      '<section class="panel psec" style="margin:0"><h2>Delivery details</h2><div class="kv"><div><b>Name</b> ' + esc(o.name) + '</div><div><b>Mobile</b> ' + esc(o.phone) + '</div>' + (o.alt_phone ? '<div><b>Alt. mobile</b> ' + esc(o.alt_phone) + '</div>' : '') + '<div><b>District</b> ' + esc(o.district) + '</div><div><b>Area</b> ' + esc(o.area) + '</div><div><b>Address</b> ' + esc(o.address) + '</div>' + (o.notes ? '<div><b>Notes</b> ' + esc(o.notes) + '</div>' : '') + '<div><b>Payment</b> Cash on Delivery</div><div><b>Payment status</b> ' + esc(PAYL[o.payment_status] || o.payment_status) + '</div></div></section></div>' +
      '<div class="cta noprint" style="margin-top:20px"><a class="btn btn-wa btn-lg" href="' + waLink(msg) + '" target="_blank" rel="noopener noreferrer">' + oi('wa', 20) + ' WhatsApp support</a><a class="btn btn-o btn-lg" href="/shop">Continue shopping</a><button class="btn btn-g btn-lg" type="button" data-act="print">Print</button></div></div>';
  }
  function lookupForm(id, err) {
    return '<form class="panel form" id="track-form" novalidate style="margin-top:16px;max-width:520px"><div class="fgrid" style="grid-template-columns:1fr">' +
      '<div class="field"><label for="t-id">Order ID</label><input id="t-id" name="oid" placeholder="BT-261122-ABC123" autocomplete="off" autocapitalize="characters" value="' + esc(id || '') + '"></div>' +
      '<div class="field"><label for="t-phone">Mobile number used for the order</label><input id="t-phone" name="phone" type="tel" inputmode="tel" placeholder="01XXXXXXXXX"></div></div>' +
      '<div id="t-err" role="alert">' + (err ? '<div class="notice bad" style="margin-top:12px">' + esc(err) + '</div>' : '') + '</div><button class="btn btn-t btn-lg full" style="margin-top:14px" type="submit">Track order</button></form>';
  }
  function viewOrder(id) {
    const meta = { title: 'Your order | BioTouch Pharma', desc: 'Order status.', noindex: true };
    const last = jparse(ss.get('bt-last'), null);
    if (last && last.id === id) return { ...meta, html: orderDetail(last, ss.get('bt-just') === id) };
    return { ...meta, html: '<div class="wrap page"><h1>Your order</h1><p class="lede hint" style="font-size:15px;margin-top:6px">Enter the mobile number used at checkout to view order <b>' + esc(id) + '</b>.</p>' + lookupForm(id) + '</div>' };
  }
  function viewTrack() { return { title: 'Track your order | BioTouch Pharma', desc: 'Check the status of your order.', noindex: true, html: '<div class="wrap page"><h1>Track your order</h1><p class="hint" style="font-size:15px;margin-top:6px">Enter your Order ID and the mobile number you used at checkout.</p>' + lookupForm('') + '<div id="track-out"></div></div>' }; }
  async function doTrack(form) {
    const id = form.elements.oid.value.trim().toUpperCase(), phone = form.elements.phone.value.trim();
    const errBox = $('#t-err');
    if (!id || !phoneOK(phone)) { errBox.innerHTML = '<div class="notice bad" style="margin-top:12px">Enter your Order ID and a valid mobile number.</div>'; return; }
    errBox.innerHTML = '';
    const b = form.querySelector('button[type=submit]'); b.disabled = true;
    try {
      const r = await fetch('/api/orders/' + encodeURIComponent(id) + '?phone=' + encodeURIComponent(phone)); const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) { ss.set('bt-last', JSON.stringify(d.order)); ss.del('bt-just'); if (location.pathname === '/order/' + d.order.id) { render(); } else go('/order/' + d.order.id); return; }
      errBox.innerHTML = '<div class="notice bad" style="margin-top:12px">' + esc((d && d.error) || 'Order tracking is unavailable right now. Please WhatsApp us.') + '</div>';
    } catch (e) { errBox.innerHTML = '<div class="notice bad" style="margin-top:12px">Could not connect. Please try again.</div>'; }
    b.disabled = false;
  }

  /* ----- Content pages ----- */
  const prose = (eyebrow, h1, body) => '<div class="wrap page"><div class="prose"><span class="chip">' + eyebrow + '</span><h1 style="margin-top:10px">' + h1 + '</h1>' + body + '</div></div>';
  const wl = t => '<a class="link" href="' + waLink('Hello ' + BRAND + ', ' + t) + '" target="_blank" rel="noopener noreferrer">WhatsApp ' + esc(S.settings.phone) + '</a>';
  function faqs() {
    return [
      ['How do I place an order?', 'Add products to your cart (or tap Buy Now), enter your name, mobile number and delivery address, and place the order. You pay in cash when it arrives.'],
      ['Is my order confirmed when I place it?', 'We receive your order immediately and give you an Order ID. Our team then contacts you by phone or WhatsApp to confirm availability and delivery.'],
      ['How much is delivery?', 'Delivery is ' + taka(delivery()) + ' and we deliver all over Bangladesh.'],
      ['How can I pay?', 'Cash on Delivery. Online payment such as bKash, Nagad or cards is not available yet. It will be added only when a real payment gateway is connected.'],
      ['How do I track my order?', 'Open Track order and enter your Order ID with the mobile number used at checkout, or message us on WhatsApp.'],
      ['Do I need a prescription?', 'Some medicines can be sold only with a valid prescription. We will tell you if one is needed. Please do not self-medicate. Read the label and ask a doctor or pharmacist if you are unsure.'],
      ['Where is the pharmacy?', ADDRESS + '.']
    ];
  }
  const faqHtml = () => faqs().map((x, i) => '<details class="faq"' + (i === 0 ? ' open' : '') + '><summary>' + esc(x[0]) + '</summary><p>' + esc(x[1]) + '</p></details>').join('');
  const STATIC = {
    about: () => ({ title: 'About BioTouch Pharma | Glamorous Health Care, Thakurgaon', desc: 'BioTouch Pharma – Glamorous Health Care, Ejab Super Market, Gareya Road, Thakurgaon.', html: prose('About us', 'About ' + BRAND, '<p style="margin-top:12px;font-size:17px">' + BRAND + ' – ' + COMPANY + ' is a healthcare and pharmacy business based in Thakurgaon, Bangladesh. Our promise is simple: <b>' + TAGLINE + '.</b></p><h2>What we do</h2><p>We bring healthcare products to customers all over Bangladesh. You order online, our team confirms the order with you, and you pay in cash when the parcel arrives.</p><h2>Safety comes first</h2><p>Before a medicine is sold we check its authenticity, DGDA authorisation, batch number, expiry date, storage needs and any prescription rules. <a class="link" href="/safety">Read more</a>.</p><h2>Visit or contact us</h2><p>' + esc(ADDRESS) + '<br>Phone / WhatsApp: ' + esc(S.settings.phone) + '<br>Email: ' + esc(S.settings.email) + '</p><p style="margin-top:16px"><a class="btn btn-t" href="/contact">Contact us</a></p>') }),
    faq: () => ({ title: 'Frequently asked questions | BioTouch Pharma', desc: 'Answers about ordering, delivery, payment and prescriptions at BioTouch Pharma.', html: '<div class="wrap page" style="max-width:860px"><span class="chip">FAQ</span><h1 style="margin:10px 0 20px">Frequently asked questions</h1>' + faqHtml() + '</div>' }),
    delivery: () => ({ title: 'Delivery information | BioTouch Pharma', desc: 'We deliver all over Bangladesh. Flat delivery charge and Cash on Delivery.', html: '<div class="wrap page"><div class="prose"><span class="chip">Delivery</span><h1 style="margin:10px 0 18px">Delivery information</h1></div><div class="grid3"><div class="panel info"><span class="ic">' + ic('truck') + '</span><h3>Where</h3><p>All over Bangladesh.</p></div><div class="panel info"><span class="ic">' + ic('file') + '</span><h3>Charge</h3><p>' + taka(delivery()) + ' flat delivery charge per order.</p></div><div class="panel info"><span class="ic">' + ic('cash') + '</span><h3>Payment</h3><p>Cash on Delivery.</p></div></div><div class="prose"><h2>Delivery time</h2><p>We confirm the expected delivery time with you when we contact you to confirm your order.</p><h2>How an order is confirmed</h2><p>After you place an order you receive an Order ID. Our team then contacts you by phone or WhatsApp to confirm availability, the total and delivery.</p><h2>Order tracking</h2><p>Use <a class="link" href="/track">Track order</a> with your Order ID and mobile number, or message us on WhatsApp.</p><h2>On arrival</h2><p>Please check the seal, batch number and expiry date when your parcel arrives.</p></div></div>' }),
    returns: () => ({ title: 'Return & Refund Policy | BioTouch Pharma', desc: 'How to report a wrong or damaged item and how returns and refunds are handled.', html: prose('Policy', 'Return and Refund Policy', '<h2>Wrong or damaged items</h2><p>If you receive the wrong item or a damaged pack, message us on WhatsApp (' + esc(S.settings.phone) + ') as soon as possible with your Order ID and a photo.</p><h2>Medicines and safety</h2><p>For safety, medicines and some personal-care items may not be returnable once delivered.</p><h2>How we handle a problem</h2><p>We review each case individually and tell you the outcome. Orders are paid in cash on delivery, so if a refund applies we will agree the refund method with you.</p>') }),
    privacy: () => ({ title: 'Privacy Policy | BioTouch Pharma', desc: 'What information BioTouch Pharma collects at checkout and how it is used.', html: prose('Policy', 'Privacy Policy', '<h2>What we collect</h2><p>Only what you enter at checkout: your name, mobile number(s), delivery address and any order note. Your cart and the details you type are also saved in your own browser to make ordering faster.</p><h2>How we use it</h2><ul><li>To process your order and contact you about it.</li><li>To arrange delivery and answer your questions.</li></ul><h2>Who sees it</h2><p>Your order is stored in our order system and seen only by ' + BRAND + ' staff. If you message us on WhatsApp, that message is handled under WhatsApp’s own terms. We do not sell your information.</p><h2>Prescriptions and health information</h2><p>If we ask for a prescription we use it only to check whether a medicine can be sold to you.</p><h2>Your choices</h2><p>To ask us to correct or delete your details, contact us on ' + esc(S.settings.phone) + '.</p>') }),
    terms: () => ({ title: 'Terms & Conditions | BioTouch Pharma', desc: 'Terms for ordering from BioTouch Pharma.', html: prose('Policy', 'Terms and Conditions', '<h2>Orders</h2><p>When you place an order you receive an Order ID. An order is confirmed when ' + BRAND + ' contacts you and confirms availability, the total and delivery. We may cancel an order that cannot be fulfilled.</p><h2>Prices and payment</h2><p>Prices are in Bangladeshi Taka (৳). A delivery charge of ' + taka(delivery()) + ' applies. Payment is by Cash on Delivery. Online payment is not available yet.</p><h2>Medicines and prescriptions</h2><p>Medicines are sold only after checks of authenticity, DGDA authorisation, batch number, expiry date and storage, and only as the law allows. Prescription-only medicines need a valid prescription. We may refuse or cancel any order that does not meet these rules.</p><h2>Product information</h2><p>Information on this site does not replace advice from a doctor or pharmacist. Do not self-medicate.</p><h2>Delivery and returns</h2><p>See the <a class="link" href="/delivery">delivery</a> and <a class="link" href="/returns">return</a> pages.</p>') }),
    safety: () => ({ title: 'Product safety information | BioTouch Pharma', desc: 'Medicine safety checks and advice from BioTouch Pharma.', html: prose('Safety', 'Medicine safety information', '<p style="margin-top:10px;font-size:17px">Your safety comes before a sale.</p><h2>Checked before any medicine is sold</h2><ul><li><b>Authenticity</b> of the product and its supply source.</li><li><b>DGDA authorisation</b> for the product.</li><li><b>Batch number</b> and <b>expiry date</b> on every pack.</li><li><b>Storage requirements</b>, so the product is kept as its label says.</li><li><b>Prescription restrictions.</b> Some medicines can be sold only with a valid prescription.</li></ul><h2>Please remember</h2><ul><li>Do not self-medicate. Ask a doctor or pharmacist if you are unsure.</li><li>Read the label and the leaflet before use.</li><li>Check the seal, batch number and expiry date when your parcel arrives.</li><li>In an emergency, contact a doctor or hospital. This website is not for emergencies.</li></ul><h2>About this website</h2><p>Information here is general. It does not diagnose, treat or replace professional medical advice.</p>') }),
    contact: () => ({ title: 'Contact BioTouch Pharma', desc: 'Call, WhatsApp, email or visit BioTouch Pharma at Ejab Super Market, Gareya Road, Thakurgaon.', html: '<div class="wrap page"><span class="chip">Contact</span><h1 style="margin:10px 0 6px">Contact ' + BRAND + '</h1><p class="hint" style="font-size:15px;margin-bottom:20px">' + COMPANY + ' · ' + TAGLINE + '</p><div class="grid3">' +
      '<div class="panel info"><span class="ic" style="color:#128C4A">' + oi('wa', 24) + '</span><h3>WhatsApp</h3><p><b style="font-size:18px;color:var(--ink)">' + esc(S.settings.phone) + '</b><br>Quick message about products or orders.</p><a class="btn btn-wa" href="' + waLink('Hello ' + BRAND + ', I need some help.') + '" target="_blank" rel="noopener noreferrer">' + oi('wa', 18) + ' Message on WhatsApp</a></div>' +
      '<div class="panel info"><span class="ic" style="color:#1877F2">' + oi('fb', 24) + '</span><h3>Facebook</h3><p>Visit our Facebook page and message us.</p><a class="btn btn-t" href="' + FB + '" target="_blank" rel="noopener noreferrer">' + oi('fb', 18) + ' Open Facebook</a></div>' +
      '<div class="panel info"><span class="ic" style="color:#EA4335">' + oi('gm', 24) + '</span><h3>Email</h3><p><b style="overflow-wrap:anywhere">' + esc(S.settings.email) + '</b><br>Send us your question by email.</p><a class="btn btn-o" href="mailto:' + esc(S.settings.email) + '?subject=Message%20to%20BioTouch%20Pharma">' + ic('mail', 18) + ' Send Email</a></div>' +
      '<div class="panel info"><span class="ic">' + ic('phone') + '</span><h3>Call us</h3><p><b style="font-size:18px;color:var(--ink)">' + esc(S.settings.phone) + '</b></p><a class="btn btn-o" href="tel:' + esc(S.settings.phone) + '">' + ic('phone', 18) + ' Call now</a></div>' +
      '<div class="panel info"><span class="ic">' + ic('pin') + '</span><h3>Pharmacy address</h3><p>' + esc(ADDRESS) + '</p><a class="link" href="' + MAPS + '" target="_blank" rel="noopener noreferrer">Open in Maps</a></div>' +
      '<div class="panel info"><span class="ic">' + ic('truck') + '</span><h3>Delivery</h3><p>All over Bangladesh. ' + taka(delivery()) + ' delivery charge.</p></div></div></div>' })
  };
  const view404Html = t => '<div class="wrap page" style="text-align:center;padding-top:60px"><span class="chip">Page not found</span><h1 style="margin:12px 0">' + (t || 'We could not find that page') + '</h1><p class="hint" style="font-size:15px;margin-bottom:20px">The link may be old or mistyped.</p><a class="btn btn-t" href="/">Back to home</a></div>';

  /* ================= Router ================= */
  let lastKey = '';
  function parseRoute() {
    const path = location.pathname.replace(/\/+$/, '') || '/', seg = path.split('/').filter(Boolean), qs = new URLSearchParams(location.search);
    return { path, seg, qs };
  }
  function render(soft) {
    const r = parseRoute(), s0 = r.seg[0] || '';
    let v;
    if (!s0) v = viewHome();
    else if (s0 === 'shop' && r.seg.length === 1) v = viewShop(r.qs);
    else if (s0 === 'product' && r.seg.length === 2) v = viewProduct(decodeURIComponent(r.seg[1]));
    else if (s0 === 'cart' && r.seg.length === 1) v = viewCart();
    else if (s0 === 'checkout' && r.seg.length === 1) v = viewCheckout(r.qs);
    else if (s0 === 'order' && r.seg.length === 2) v = viewOrder(decodeURIComponent(r.seg[1]).toUpperCase());
    else if (s0 === 'track' && r.seg.length === 1) v = viewTrack();
    else if (STATIC[s0] && r.seg.length === 1) v = STATIC[s0]();
    else v = { title: 'Page not found | BioTouch Pharma', desc: 'Page not found.', noindex: true, html: view404Html() };
    const key = location.pathname + location.search;
    const keepScroll = soft && key === lastKey;
    const y = window.scrollY;
    $('#main').innerHTML = v.html;
    const m = $('#main'); m.classList.remove('page-in'); void m.offsetWidth; if (!soft) m.classList.add('page-in');
    setMeta(v);
    document.body.classList.toggle('has-bar', !!v.bar && matchMedia('(max-width:820px)').matches);
    document.body.dataset.page = s0 || 'home'; document.body.dataset.pid = v.product ? v.product.id : '';
    closeOverlays(); markNav(); updateWaDock(v);
    if (v.after) v.after();
    if (keepScroll) window.scrollTo(0, y); else if (!soft) window.scrollTo(0, 0);
    lastKey = location.pathname + location.search; initReveal();
  }
  function go(url, replace) { if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url); render(); }
  function markNav() {
    const r = parseRoute(), s0 = r.seg[0] || '', cat = r.qs.get('cat') || '';
    $$('#catnav-in a').forEach(a => {
      const nav = a.dataset.nav, c = a.dataset.cat; let on = false;
      if (c) on = (s0 === 'shop' && cat === c) || (s0 === 'product' && document.body.dataset.pid && (find(document.body.dataset.pid) || {}).category === c);
      else if (nav === 'home') on = !s0; else if (nav === 'shop') on = (s0 === 'shop' && !cat);
      else on = nav === s0;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function updateWaDock(v) {
    const a = $('#dock-wa'); if (!a) return;
    let t = 'Hello ' + BRAND + ', I would like some help.';
    if (v && v.product) t = 'Hello ' + BRAND + ', I would like to ask about ' + v.product.name + (v.product.pack ? ' (' + v.product.pack + ')' : '') + ', ' + taka(v.product.price) + '.\n' + location.origin + '/product/' + v.product.id;
    else if (/^\/order\//.test(location.pathname)) t = 'Hello ' + BRAND + ', I need help with my order ' + decodeURIComponent(location.pathname.split('/')[2] || '') + '.';
    a.href = waLink(t);
  }
  let revealIO = null;
  function initReveal() {
    const els = $$('.rv:not(.in)'); if (!els.length) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(e => e.classList.add('in')); return; }
    if (!revealIO) revealIO = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); } }), { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach(e => revealIO.observe(e));
  }

  /* ================= Overlays: drawer, filters, dropdowns, suggestions ================= */
  function closeOverlays() {
    $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); $('#menu-btn').setAttribute('aria-expanded', 'false');
    const f = $('#filters'); if (f) f.classList.remove('on');
    $('#acct-menu').hidden = true; $('#acct-btn').setAttribute('aria-expanded', 'false'); hideSugg();
    $('#dock').classList.remove('open'); $('#dock-btn').setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  function openDrawer() { $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#menu-btn').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; }
  function openFilters() { $('#filters').classList.add('on'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; }

  let suggIdx = -1, suggItems = [];
  function hideSugg() { const s = $('#sugg'); s.hidden = true; $('#q').setAttribute('aria-expanded', 'false'); suggIdx = -1; }
  function showSugg() {
    const q = $('#q').value.trim().toLowerCase(), box = $('#sugg');
    $('#qclr').hidden = !$('#q').value;
    if (!q || !S.loaded) { hideSugg(); return; }
    const toks = q.split(/\s+/);
    const score = p => { const n = p.name.toLowerCase(); return n.startsWith(q) ? 3 : n.indexOf(q) > -1 ? 2 : 1; };
    const prods = S.products.filter(p => toks.every(t => hay(p).indexOf(t) > -1)).sort((a, b) => score(b) - score(a)).slice(0, 6);
    const cats = categories().filter(c => c.name.toLowerCase().indexOf(q) > -1).slice(0, 2);
    suggItems = [];
    let h = cats.map(c => { suggItems.push(catHref(c.name)); return '<a href="' + catHref(c.name) + '" role="option"><span class="s1">' + ic(catIcon(c.name), 18) + '</span><span><span class="s1">' + esc(c.name) + 's</span><span class="s2">Category · ' + c.n + ' product' + (c.n === 1 ? '' : 's') + '</span></span></a>'; }).join('');
    h += prods.map(p => { const u = '/product/' + encodeURIComponent(p.id); suggItems.push(u); return '<a href="' + u + '" role="option"><img src="' + esc(imgOf(p)) + '" alt="" width="44" height="44"><span><span class="s1">' + esc(p.name) + '</span><span class="s2">' + esc(p.category) + (p.pack ? ' · ' + esc(p.pack) : '') + '</span></span><span class="pr">' + taka(p.price) + '</span></a>'; }).join('');
    if (!prods.length && !cats.length) h = '<div class="none">No products match “' + esc($('#q').value.trim()) + '”</div>';
    else { suggItems.push('/shop?q=' + encodeURIComponent($('#q').value.trim())); h += '<a class="all" href="/shop?q=' + encodeURIComponent($('#q').value.trim()) + '">See all results</a>'; }
    box.innerHTML = h; box.hidden = false; $('#q').setAttribute('aria-expanded', 'true'); suggIdx = -1;
  }

  /* ================= Events ================= */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !a.target && !a.hasAttribute('download')) {
      const h = a.getAttribute('href');
      if (h && h[0] === '/' && h[1] !== '/' && !/^\/(admin|api|img)(\/|$)/.test(h) && !/\.[a-z0-9]+(\?|$)/i.test(h)) {
        e.preventDefault(); const same = h === location.pathname + location.search; if (!same) go(h); else window.scrollTo({ top: 0, behavior: 'smooth' }); return;
      }
    }
    const t = e.target.closest('[data-act]');
    if (!t) {
      if (!e.target.closest('#acct-menu,#acct-btn')) { $('#acct-menu').hidden = true; $('#acct-btn').setAttribute('aria-expanded', 'false'); }
      if (!e.target.closest('#search')) hideSugg();
      if (!e.target.closest('#dock')) { $('#dock').classList.remove('open'); $('#dock-btn').setAttribute('aria-expanded', 'false'); }
      return;
    }
    const act = t.dataset.act, id = t.dataset.id, p = id && find(id);
    switch (act) {
      case 'add': addToCart(id, 1, t); break;
      case 'buy': startBuyNow(id, 1); break;
      case 'addq': addToCart(id, ui.pq, t); break;
      case 'buyq': startBuyNow(id, ui.pq); break;
      case 'pqu': case 'pqd': { const pr = find(ui.pid); if (!pr) break; const max = Math.max(1, maxQty(pr)); ui.pq = Math.max(1, Math.min(max, ui.pq + (act === 'pqu' ? 1 : -1))); $$('[data-qty]').forEach(o => { o.textContent = ui.pq; }); if (act === 'pqu' && ui.pq === max && max < MAXQ) toast('Only ' + max + ' available'); break; }
      case 'inc': case 'dec': {
        if (!p) break; const form = $('#checkout-form'), buy = form && form.dataset.buy === '1', d = act === 'inc' ? 1 : -1;
        if (buy) { buyNow.q = Math.max(1, Math.min(maxQty(p), buyNow.q + d)); ss.set('bt-buy', JSON.stringify(buyNow)); refreshCheckoutSummary(); }
        else { const nq = (cart[id] || 0) + d; if (nq > maxQty(p)) { toast('Only ' + maxQty(p) + ' available', true); break; } if (nq <= 0) delete cart[id]; else cart[id] = nq; saveCart(); if (form) refreshCheckoutSummary(); else render(true); }
        break;
      }
      case 'remove': delete cart[id]; saveCart(); toast('Removed from your cart'); render(true); break;
      case 'thumb': { const m = $('#gmain'); if (m) m.src = t.dataset.src; $$('.thumbs button').forEach(b => b.setAttribute('aria-current', String(b === t))); break; }
      case 'menu': openDrawer(); break;
      case 'closedrawer': closeOverlays(); break;
      case 'openfilters': openFilters(); break;
      case 'closefilters': closeOverlays(); break;
      case 'clearfilters': F = readFilters(new URLSearchParams()); $$('.filters input').forEach(i => { if (i.type === 'radio') i.checked = i.value === ''; else if (i.type === 'checkbox') i.checked = false; else i.value = ''; }); $('#sort') && ($('#sort').value = 'new'); renderResults(); break;
      case 'rmfilter': { const k = t.dataset.k; if (k === 'price') { F.min = ''; F.max = ''; $('[name=min]').value = ''; $('[name=max]').value = ''; } else if (k === 'avail') { F.avail = false; $('[name=avail]').checked = false; } else { F[k] = ''; const r = $('.filters input[name=' + k + '][value=""]'); if (r) r.checked = true; } renderResults(); break; }
      case 'copyid': { const txt = t.dataset.id; const ok = () => toast('Order ID copied'); try { navigator.clipboard.writeText(txt).then(ok, () => toast('Select and copy the ID manually')); } catch (er) { toast('Select and copy the ID manually'); } break; }
      case 'print': window.print(); break;
      case 'retry': S.loaded = false; render(true); loadProducts(); break;
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.closest('#filters')) {
      if (t.name === 'cat') F.cat = t.value; else if (t.name === 'type') F.type = t.value; else if (t.name === 'avail') F.avail = t.checked; else if (t.name === 'min') F.min = t.value; else if (t.name === 'max') F.max = t.value;
      renderResults(); if (t.name === 'cat') markNav();
    } else if (t.id === 'sort') { F.sort = t.value; renderResults(); }
  });
  document.addEventListener('input', debounce(e => {
    const t = e.target;
    if ((t.name === 'min' || t.name === 'max') && t.closest('#filters')) { F[t.name] = t.value; renderResults(); }
  }, 300));
  document.addEventListener('submit', e => {
    const f = e.target;
    const fid = f.getAttribute('id');
    if (fid === 'checkout-form') { e.preventDefault(); submitOrder(f); }
    else if (fid === 'track-form') { e.preventDefault(); doTrack(f); }
  });
  $('#sform').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value.trim(); hideSugg(); $('#q').blur(); go('/shop' + (v ? '?q=' + encodeURIComponent(v) : '')); });
  $('#q').addEventListener('input', showSugg);
  $('#q').addEventListener('focus', showSugg);
  $('#q').addEventListener('keydown', e => {
    const box = $('#sugg'); const links = $$('a', box);
    if (e.key === 'Escape') { hideSugg(); return; }
    if (box.hidden || !links.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); suggIdx = (suggIdx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.setAttribute('aria-selected', String(i === suggIdx))); }
    else if (e.key === 'Enter' && suggIdx > -1) { e.preventDefault(); const h = links[suggIdx].getAttribute('href'); hideSugg(); go(h); }
  });
  $('#qclr').addEventListener('click', () => { $('#q').value = ''; $('#qclr').hidden = true; hideSugg(); $('#q').focus(); if (location.pathname === '/shop' && F.q) { F.q = ''; renderResults(); } });
  $('#acct-btn').addEventListener('click', () => { const m = $('#acct-menu'); m.hidden = !m.hidden; $('#acct-btn').setAttribute('aria-expanded', String(!m.hidden)); });
  $('#menu-btn').addEventListener('click', openDrawer);
  $('#scrim').addEventListener('click', closeOverlays);
  $('#dock-btn').addEventListener('click', () => { const d = $('#dock'); d.classList.toggle('open'); $('#dock-btn').setAttribute('aria-expanded', String(d.classList.contains('open'))); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOverlays(); });
  window.addEventListener('popstate', () => render());
  window.addEventListener('pageshow', ev => { if (ev.persisted) { buyNow = jparse(ss.get('bt-buy'), null); updateCount(); } });
  window.addEventListener('storage', e => { if (e.key === 'bt-cart') { cart = jparse(e.newValue, {}); updateCount(); if (parseRoute().seg[0] === 'cart') render(true); } });
  window.addEventListener('resize', debounce(() => { document.body.classList.toggle('has-bar', !!$('.stickybar') && matchMedia('(max-width:820px)').matches); }, 150));

  /* ================= Boot ================= */
  $('.brand').innerHTML = logoHTML(44);
  $('#menu-btn').innerHTML = ic('menu', 24);
  renderDock(); renderChrome(); updateCount(); applySettings();
  // Old single-page links (#product-xyz, #shop, #cart …) keep working
  (function legacyHash() {
    const h = location.hash.replace(/^#/, ''); if (!h) return;
    const known = ['shop', 'cart', 'checkout', 'delivery', 'faq', 'contact', 'privacy', 'terms', 'returns', 'safety'];
    if (/^product-/.test(h)) history.replaceState(null, '', '/product/' + encodeURIComponent(h.slice(8)));
    else if (known.indexOf(h) > -1) history.replaceState(null, '', '/' + h);
  })();
  render();
  loadProducts();
})();
