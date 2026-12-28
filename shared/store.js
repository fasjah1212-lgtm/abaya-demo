/* Shared shop logic for both previews: routing, cart, wishlist, filters, checkout.
   Each store passes its own catalogue and its own views (header, home, card, product...). */
const PATHS = {
  search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5', bag:'M5 8h14l1 13H4L5 8ZM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8',
  heart:'M12 20S4 15.2 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15.2 12 20 12 20Z', user:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 21c.6-4 3.600-6 7.500-6s6.900 2 7.500 6',
  menu:'M4 7h16M4 12h16M4 17h10', x:'M6 6l12 12M18 6 6 18', next:'M19 12H5M11 6l-6 6 6 6', chev:'M14 6l-6 6 6 6', down:'M6 9l6 6 6-6',
  trash:'M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14', plus:'M12 5v14M5 12h14', minus:'M5 12h14', check:'M5 12.500l4.500 4.500L19 7.500',
  box:'M4 8l8-4 8 4v9l-8 4-8-4V8ZM4 8l8 4 8-4M12 12v9', shield:'M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6l7-3ZM9 12l2.200 2.200L15.500 10', back:'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12H8',
  phone:'M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4c0 1.500-1.500 3-3 3C10 21 3 14 3 6c0-1.500 1.500-3 3-3Z', mail:'M3 6h18v12H3V6ZM3 7l9 6 9-6',
  chat:'M4 20l1.300-4A8 8 0 1 1 8.500 19L4 20Z', pin:'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21ZM12 7.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600Z', copy:'M9 9h11v11H9V9ZM5 15H4V4h11v1', ruler:'M3 16 16 3l5 5L8 21l-5-5ZM7 12l2 2M10 9l2 2M13 6l2 2', home:'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z', filter:'M4 7h16M7 12h10M10 17h4'
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
export const money = n => `<span class="money"><bdi>${n}</bdi> ر.س</span>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createStore(cfg) {
  const { id, products, views } = cfg, KEY = `abaya-${id}-v1`;
  const blank = { cart: [{ id: products[0].id, size: cfg.sizes[2], qty: 1 }], wish: [products[2].id], orders: cfg.sampleOrders, info: {} };
  let st = { ...blank };
  try { st = { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch {} };
  const ui = { q: '', cats: [], sort: 'top', max: cfg.maxPrice, sizes: [], step: 1, size: null, qty: 1, err: {}, last: null };

  const S = {
    cfg, products, ui, icon, money, esc, get st() { return st },
    find: x => products.find(p => p.id === x),
    count: () => st.cart.reduce((a, l) => a + l.qty, 0),
    total: () => st.cart.reduce((a, l) => a + l.qty * S.find(l.id).price, 0),
    wished: x => st.wish.includes(x),
    img: (p, cls = '') => `<img class="${cls}" src="img/${p.img}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" decoding="async">`,
    heart: p => `<button class="heart" data-act="wish" data-id="${p.id}" aria-pressed="${S.wished(p.id)}" aria-label="أضيفي ${esc(p.name)} للمفضلة">${icon('heart')}</button>`,
    stepper: (q, attrs) => `<div class="stepper"><button data-act="dec" ${attrs} aria-label="نقّصي الكمية">${icon('minus')}</button><output>${q}</output><button data-act="inc" ${attrs} aria-label="زيدي الكمية">${icon('plus')}</button></div>`,
    filtered() {
      const q = ui.q.trim();
      const r = products.filter(p => (!ui.cats.length || ui.cats.includes(p.cat)) && p.price <= ui.max && (!q || [p.name, p.cat, p.desc, p.fabric, p.tone].join(' ').includes(q)));
      const by = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price }[ui.sort];
      return by ? [...r].sort(by) : r;
    },
    /* gallery: one photo, several framings (full, sleeve, hem...) */
    gallery: p => p.spots.map((s, i) => `<button class="spot" data-act="spot" data-i="${i}" aria-pressed="${!i}" aria-label="${s.l}"><span class="spot-img" style="--x:${s.x}%;--y:${s.y}%;--z:${s.z}">${S.img(p)}</span><span class="spot-l">${s.l}</span></button>`).join(''),
    sizes: () => cfg.sizes.map(s => `<label class="size"><input type="radio" name="size" value="${s}" ${ui.size === s ? 'checked' : ''}><span>${s}</span></label>`).join('')
  };

  /* ---------- pages both stores need, styled separately in each store's CSS ---------- */
  const thumb = p => `<a class="thumb" href="#p-${p.id}" style="--tint:${p.tint}" tabindex="-1" aria-hidden="true">${S.img(p)}</a>`;
  const empty = (t, d) => `<div class="empty"><h2>${t}</h2><p>${d}</p><a class="btn" href="#shop">تصفّحي العبايات ${icon('next')}</a></div>`;
  const summary = (cta, lines) => `<aside class="sum" aria-label="ملخص الطلب"><h2>ملخص الطلب</h2>${lines ? st.cart.map(l => { const p = S.find(l.id); return `<div class="mini">${thumb(p)}<div><b>${p.name}</b><small>${l.size} · ${l.qty} قطعة</small></div>${money(p.price * l.qty)}</div>` }).join('') : ''}
    <dl><div><dt>المنتجات</dt><dd>${money(S.total())}</dd></div><div><dt>الشحن</dt><dd>مجاني</dd></div><div class="tot"><dt>الإجمالي</dt><dd>${money(S.total())}</dd></div></dl>${cta}</aside>`;
  const field = (n, l, a = '') => `<div class="field"><label for="f-${n}">${l}</label><input id="f-${n}" name="${n}" value="${esc(st.info[n])}" ${a} ${ui.err[n] ? `aria-invalid="true" aria-describedby="e-${n}"` : ''}>${ui.err[n] ? `<p class="err" id="e-${n}">${ui.err[n]}</p>` : ''}</div>`;
  const opt = (g, v, t, d, on) => `<label class="opt"><input type="radio" name="${g}" value="${v}" ${on ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`;
  const acctNav = cur => `<nav class="acct-nav" aria-label="حسابي">${[['account', 'user', 'نظرة عامة'], ['orders', 'box', 'طلباتي'], ['wishlist', 'heart', 'المفضلة'], ['contact', 'chat', 'المساعدة']].map(([h, i, t]) => `<a href="#${h}" ${h === cur ? 'aria-current="page"' : ''}>${icon(i)}${t}</a>`).join('')}</nav>`;
  const orderRow = o => `<details class="order"><summary><span class="o-figs">${o.items.map(i => thumb(S.find(i)).replace(/<a /, '<span ').replace(/<\/a>$/, '</span>').replace(/ href="[^"]*" /, ' ')).join('')}</span><span class="o-id"><b><bdi>${o.no}</bdi></b><small><bdi>${o.date}</bdi></small></span><span class="chip ${o.state}">${{ ship: 'قيد الشحن', done: 'تم التسليم', off: 'ملغي', new: 'جديد' }[o.state]}</span>${icon('down')}</summary><ul>${o.items.map(i => `<li>${S.find(i).name}</li>`).join('')}</ul><p>الإجمالي ${money(o.total)}</p></details>`;

  const pages = {
    cart: () => ['سلة التسوق', st.cart.length ? `<div class="page cart"><h1>سلة التسوق <small>(${S.count()})</small></h1><div class="lines">${st.cart.map((l, i) => { const p = S.find(l.id); return `<article class="line">${thumb(p)}<div class="l-main"><h2><a href="#p-${p.id}">${p.name}</a></h2><p>${p.tone} · المقاس ${l.size}</p>${S.stepper(l.qty, `data-line="${i}"`)}</div><div class="l-end">${money(p.price * l.qty)}<button class="icon-btn" data-act="rm" data-line="${i}" aria-label="احذفي ${p.name}">${icon('trash')}</button></div></article>` }).join('')}<a class="more" href="#shop">متابعة التسوق ${icon('next')}</a></div>${summary(`<a class="btn wide" href="#checkout">إتمام الطلب ${icon('next')}</a>`)}</div>` : `<div class="page">${empty('سلتك فاضية', 'اختاري عبايتك وبتلقينها هنا.')}</div>`],
    checkout: () => {
      if (!st.cart.length) return pages.cart();
      const body = [`<h2 tabindex="-1">معلومات الشحن</h2>${field('name', 'الاسم الكامل', 'autocomplete="name" required')}${field('phone', 'رقم الجوال', 'autocomplete="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" required')}${field('city', 'المدينة', 'autocomplete="address-level2" required')}${field('addr', 'العنوان', 'autocomplete="street-address" placeholder="الحي، الشارع، رقم المبنى" required')}<button class="btn wide">متابعة للشحن ${icon('next')}</button>`,
        `<h2 tabindex="-1">طريقة الشحن</h2>${opt('ship', 'home', 'توصيل للبيت', `إلى ${esc(st.info.city)}، ${esc(st.info.addr)}`, true)}${opt('ship', 'point', 'استلام من نقطة قريبة', 'نرسل لك الموقع برسالة', false)}<button class="btn wide">متابعة للدفع ${icon('next')}</button>`,
        `<h2 tabindex="-1">طريقة الدفع</h2>${opt('pay', 'mada', 'مدى أو بطاقة ائتمان', 'تُدخل البيانات في صفحة دفع آمنة', true)}${opt('pay', 'apple', 'Apple Pay', 'من جوالك مباشرة', false)}${opt('pay', 'cod', 'الدفع عند الاستلام', 'تدفعين للمندوب', false)}<p class="note">هذا نموذج عرض. ما راح ينسحب أي مبلغ.</p><button class="btn wide">تأكيد الطلب ${money(S.total())}</button>`][ui.step - 1];
      return ['إتمام الطلب', `<div class="page checkout"><h1>إتمام الطلب</h1><div class="c-main"><ol class="steps">${['المعلومات', 'الشحن', 'الدفع'].map((t, i) => `<li ${ui.step === i + 1 ? 'aria-current="step"' : ''} class="${ui.step > i + 1 ? 'ok' : ''}">${ui.step > i + 1 ? `<button data-act="step" data-i="${i + 1}"><i>${icon('check')}</i>${t}</button>` : `<span><i>${i + 1}</i>${t}</span>`}</li>`).join('')}</ol><form data-form="checkout" novalidate>${body}</form></div>${summary('', true)}</div>`];
    },
    done: () => ui.last ? ['تم تأكيد الطلب', `<div class="page done"><div class="tick">${icon('check')}</div><h1>تم تأكيد طلبك</h1><p>شكراً لك. استلمنا الطلب وبنبدأ نجهّزه لك.</p><button class="copy" data-act="copy" data-text="${ui.last.no}">${icon('copy')}<span>رقم الطلب <b><bdi>${ui.last.no}</bdi></b></span></button><div class="row"><a class="btn" href="#orders">تتبّع الطلب</a><a class="btn alt" href="#shop">العودة للتسوق</a></div></div>`] : pages.orders(),
    account: () => ['حسابي', `<div class="page acct"><h1>حسابي</h1>${acctNav('account')}<div class="acct-main"><section class="hello">${S.img(products[cfg.helloFig], 'hello-fig')}<div><h2>أهلاً ${esc((st.info.name || '').split(' ')[0]) || 'فيك'}</h2><p>طلباتك ومفضلتك في مكان واحد.</p><a class="btn" href="#orders">شوفي طلباتي</a></div></section><div class="stats"><a href="#orders"><b>${st.orders.length}</b>الطلبات</a><a href="#wishlist"><b>${st.wish.length}</b>المفضلة</a><a href="#cart"><b>${S.count()}</b>في السلة</a></div></div></div>`],
    orders: () => ['طلباتي', `<div class="page acct"><h1>طلباتي</h1>${acctNav('orders')}<div class="acct-main orders">${st.orders.map(orderRow).join('')}</div></div>`],
    wishlist: () => ['المفضلة', `<div class="page"><h1>المفضلة <small>(${st.wish.length})</small></h1>${st.wish.length ? `<div class="grid">${st.wish.map(i => views.card(S.find(i), S)).join('')}</div>` : empty('ما حفظتِ شي للحين', 'اضغطي القلب على أي عباية وبتلقينها هنا.')}</div>`],
    ...Object.fromEntries(['home', 'shop', 'about', 'contact'].map(k => [k, () => views[k](S)]))
  };

  /* ---------- rendering ---------- */
  let cleanup = [], lastRoute = '';
  const route = () => (location.hash.slice(1) || 'home');
  function paint(keep) {
    const r = route(); let title, html;
    cleanup.forEach(f => f && f()); cleanup = [];
    if (r.startsWith('p-')) { const p = S.find(+r.slice(2)); if (lastRoute !== r) { ui.size = null; ui.qty = 1; ui.needSize = false } [title, html] = p ? views.product(p, S) : pages.shop(); document.body.style.setProperty('--tint', p ? p.tint : ''); if (p) document.body.style.setProperty('--deep', p.deep || ''); }
    else { if (r.startsWith('shop-')) { const c = cfg.cats[+r.slice(5)]; if (lastRoute !== r) { ui.cats = c ? [c] : []; ui.q = '' } } if (r === 'shop' && lastRoute !== r && !lastRoute.startsWith('p-')) { ui.cats = []; ui.q = '' } [title, html] = (pages[r.split('-')[0]] || pages.home)(); ['--tint', '--deep'].forEach(v => document.body.style.removeProperty(v)); }
    document.body.dataset.page = r.startsWith('p-') ? 'product' : r.split('-')[0];
    $('#main').innerHTML = html; $('#head').innerHTML = views.header(S); document.title = `${title} | ${cfg.name}`;
    $$('#head a, #menu a').forEach(a => { if (a.getAttribute('href') === '#' + r) a.setAttribute('aria-current', 'page') });
    if (!keep) scrollTo(0, 0);
    lastRoute = r; cleanup = [].concat(cfg.mount?.(S, r) || []);
  }
  function go() {
    const m = $('#menu'); if (m.open) m.close();
    const first = !lastRoute;
    const run = () => { paint(); if (!first) { const h = $('#main h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } } };
    if (first || !document.startViewTransition || calm.matches || document.hidden) run(); else document.startViewTransition(run).finished.catch(() => {});
  }
  /* Re-render in place without losing keyboard focus or scroll */
  function refresh() {
    const a = document.activeElement, k = a?.dataset?.act && `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${a.dataset.id}"]` : ''}${a.dataset.line ? `[data-line="${a.dataset.line}"]` : ''}${a.dataset.i ? `[data-i="${a.dataset.i}"]` : ''}`;
    const byId = a?.id, y = scrollY; paint(true); scrollTo(0, y);
    const n = (byId && document.getElementById(byId)) || (k && $(k)); n?.focus({ preventScroll: true });
  }
  S.refresh = refresh;
  let tt; const toast = (html) => { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200) };
  const add = (pid, size, qty = 1) => { const l = st.cart.find(x => x.id === pid && x.size === size); l ? l.qty += qty : st.cart.push({ id: pid, size, qty }); save(); refresh(); const p = S.find(pid); toast(`<span class="thumb" style="--tint:${p.tint}">${S.img(p)}</span><span class="t-add"><small>انضافت لسلتك</small><b>${p.name}</b><small>المقاس ${size}</small></span><a class="btn" href="#cart">شوفي السلة</a>`) };

  const acts = {
    wish: d => { const i = +d.id, on = S.wished(i); st.wish = on ? st.wish.filter(x => x !== i) : [...st.wish, i]; save(); refresh() },
    quick: d => add(+d.id, cfg.sizes[2]),
    buy: d => { if (!ui.size) { ui.needSize = true; refresh(); const f = $('input[name=size]'); f?.focus(); f?.closest('fieldset').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return } add(+d.id, ui.size, ui.qty) },
    inc: d => { if (d.line) st.cart[d.line].qty++; else ui.qty++; save(); refresh() },
    dec: d => { if (d.line) { const l = st.cart[d.line]; if (l.qty > 1) l.qty-- } else ui.qty = Math.max(1, ui.qty - 1); save(); refresh() },
    rm: d => { const [l] = st.cart.splice(+d.line, 1); save(); refresh(); toast(`<span>حذفنا <b>${S.find(l.id).name}</b></span><button class="btn alt" data-act="undo">تراجع</button>`); acts.undo = () => { st.cart.splice(+d.line, 0, l); save(); refresh(); $('#toast').classList.remove('on') } },
    spot: (d, el) => { const p = S.find(+route().slice(2)), s = p.spots[d.i], f = $('.stage-fig'); $$('.spot').forEach(b => b.setAttribute('aria-pressed', b === el)); f.style.setProperty('--x', s.x + '%'); f.style.setProperty('--y', s.y + '%'); f.style.setProperty('--z', s.z) },
    step: d => { ui.step = +d.i; refresh() },
    menu: () => $('#menu').showModal(), close: (d, el) => el.closest('dialog').close(),
    guide: () => $('#guide').showModal(), filters: () => { ui.open = !ui.open; refresh() },
    reset: () => { Object.assign(ui, { cats: [], q: '', max: cfg.maxPrice, sort: 'top' }); lastRoute = 'shop'; location.hash === '#shop' ? refresh() : location.hash = '#shop' },
    copy: async (d, el) => { try { await navigator.clipboard.writeText(d.text); toast('<span>نسخنا رقم الطلب</span>') } catch { toast(`<span>رقم الطلب <b>${d.text}</b></span>`) } },
    search: () => { const f = $('#head form.search'); f.classList.toggle('open'); $('input', f).focus() }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); return acts[b.dataset.act]?.(b.dataset, b) }
    if (e.target.matches('dialog')) e.target.close();
    const a = e.target.closest('a[href="' + (location.hash || '#home') + '"]'); if (a) { e.preventDefault(); $('#menu').open && $('#menu').close(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) }
    if (e.target.closest('#toast a')) $('#toast').classList.remove('on');
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'size') { ui.size = t.value; ui.needSize = false; $('.size-err')?.remove(); const o = $('[data-size-out]'); if (o) o.textContent = t.value }
    if (t.name === 'cat') { ui.cats = t.checked ? [...ui.cats, t.value] : ui.cats.filter(c => c !== t.value); refresh() }
    if (t.name === 'sort') { ui.sort = t.value; refresh() }
    if (t.name === 'max') { ui.max = +t.value; refresh() }
  });
  document.addEventListener('input', e => { if (e.target.name === 'max') $('[data-max-out]').textContent = e.target.value });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if (f.matches('.search')) { ui.q = d.q; ui.cats = []; $('#menu').open && $('#menu').close(); lastRoute = 'shop'; location.hash === '#shop' ? refresh() : location.hash = '#shop'; return }
    if (f.dataset.form === 'contact') { f.innerHTML = '<p class="note" role="status">وصلت رسالتك في النموذج فقط. بعد الربط الفعلي توصلك على بريد المتجر.</p>'; return }
    if (f.dataset.form !== 'checkout') return;
    if (ui.step === 1) {
      Object.assign(st.info, d); ui.err = {};
      if (d.name.trim().length < 3) ui.err.name = 'اكتبي الاسم الكامل';
      if (!/^05\d{8}$/.test(d.phone.replace(/\s/g, ''))) ui.err.phone = 'الرقم يبدأ بـ 05 ويتكون من 10 أرقام';
      if (!d.city.trim()) ui.err.city = 'اكتبي المدينة';
      if (d.addr.trim().length < 5) ui.err.addr = 'اكتبي الحي والشارع';
      save(); if (Object.keys(ui.err).length) { paint(true); $('[aria-invalid]').focus(); return }
    }
    if (ui.step < 3) { ui.step++; paint(); $('.checkout form h2')?.focus({ preventScroll: true }); return }
    const now = new Date(), o = { no: cfg.prefix + (10000 + Math.floor(Math.random() * 89999)), date: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-'), state: 'new', items: st.cart.map(l => l.id), total: S.total() };
    st.orders = [o, ...st.orders]; st.cart = []; ui.last = o; ui.step = 1; save(); location.hash = '#done';
  });
  addEventListener('hashchange', go);
  $('#menu').innerHTML = views.menu(S); $('#foot').innerHTML = views.footer(S); $('#guide').innerHTML = views.guide(S);
  cfg.once?.(S); go();
  return S;
}
