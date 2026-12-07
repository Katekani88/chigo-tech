/* CHIGO TECH storefront behaviour — no dependencies */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const csrf = document.querySelector('meta[name="csrf"]').content;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---- toast ---- */
  const toast = $('#toast');
  let tt;
  const say = (msg, err) => { toast.textContent = msg; toast.classList.toggle('err', !!err); toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2800); };

  const api = async (url, data) => {
    const r = await fetch(url, { method: data ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, Accept: 'application/json' }, body: data ? JSON.stringify(data) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Something went wrong'); e.status = r.status; e.data = j; throw e; }
    return j;
  };

  /* ---- scroll reveal ---- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el, i) => { el.style.setProperty('--d', (i % 4) * 0.07 + 's'); io.observe(el); });
  } else revealEls.forEach((el) => el.classList.add('in'));

  /* ---- 3D tilt on cards/tiles (desktop pointers only) ---- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach((el) => {
      let raf;
      el.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(0)`;
        });
      });
      el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.style.transform = ''; });
    });
    /* hero parallax */
    const stage = $('.stage');
    if (stage) {
      const hero = $('.hero'); const floats = $$('.float', stage);
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
        floats.forEach((f, i) => { const d = (i + 1) * 9; f.style.setProperty('--px', (x * d).toFixed(1) + 'px'); f.style.setProperty('--py', (y * d).toFixed(1) + 'px'); });
      });
    }
  }

  /* ---- mobile nav + mega menu ---- */
  const toggle = $('#menu-toggle'), nav = $('#catnav'), mega = $('#mega'), browse = $('#browse-btn');
  if (toggle) toggle.addEventListener('click', () => { const o = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', o); });
  if (browse) {
    browse.addEventListener('click', (e) => { e.stopPropagation(); const o = mega.classList.toggle('open'); browse.setAttribute('aria-expanded', o); });
    document.addEventListener('click', (e) => { if (!mega.contains(e.target)) { mega.classList.remove('open'); browse.setAttribute('aria-expanded', false); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { mega.classList.remove('open'); closeDrawer(); } });
  }

  /* ---- live search suggestions ---- */
  const si = $('#search-input'), box = $('#suggest');
  if (si) {
    let t, seq = 0, idx = -1;
    si.addEventListener('input', () => {
      clearTimeout(t); const v = si.value.trim();
      if (v.length < 2) { box.classList.remove('open'); return; }
      t = setTimeout(async () => {
        const n = ++seq;
        try {
          const rows = await api('/api/search?q=' + encodeURIComponent(v));
          if (n !== seq) return; idx = -1;
          box.innerHTML = rows.length ? rows.map((r) => `<a role="option" href="${esc(r.url)}"><img src="${esc(r.image)}" alt="" width="40" height="40" loading="lazy"><span>${esc(r.name)}</span><span class="pr">${esc(r.price)}</span></a>`).join('') + `<a href="/products?q=${encodeURIComponent(v)}"><span>See all results for “${esc(v)}”</span></a>` : '<a><span class="muted">No matches — try another word</span></a>';
          box.classList.add('open');
        } catch { /* ignore */ }
      }, 200);
    });
    si.addEventListener('keydown', (e) => {
      const links = $$('a[href]', box); if (!box.classList.contains('open') || !links.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.classList.toggle('on', i === idx)); }
      else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); location.href = links[idx].href; }
      else if (e.key === 'Escape') box.classList.remove('open');
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.classList.remove('open'); });
  }

  /* ---- cart drawer ---- */
  const drawer = $('#drawer'), scrim = $('#scrim');
  const openDrawer = () => { drawer.classList.add('open'); scrim.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); };
  function closeDrawer() { drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
  scrim.addEventListener('click', closeDrawer); $('#drawer-close').addEventListener('click', closeDrawer);

  const renderLine = (i) => `<div class="line" data-key="${esc(i.key)}"><a href="/product/${esc(i.slug)}"><img src="${esc(i.image)}" alt="" loading="lazy"></a>
    <div><h3><a href="/product/${esc(i.slug)}">${esc(i.name)}</a></h3>${i.variant ? `<div class="muted small">${esc(i.variant)}</div>` : ''}<div class="muted small">${esc(i.unit)} each</div>
    <div class="qty" style="margin-top:.4rem"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="${i.max}" value="${i.qty}" aria-label="Quantity" data-qty><button type="button" data-q="1" aria-label="Increase quantity">+</button></div></div>
    <div class="end"><b>${esc(i.line)}</b><button class="linkbtn" data-remove>Remove</button></div></div>`;

  const renderCart = (c) => {
    $$('[data-cart-count]').forEach((b) => { b.textContent = c.count; b.dataset.n = c.count; });
    const items = $('#drawer-items'), foot = $('#drawer-foot');
    if (!items) return;
    if (!c.items.length) { items.innerHTML = '<div class="empty"><p class="muted">Your cart is empty.</p><a class="btn" href="/products">Start shopping</a></div>'; foot.hidden = true; }
    else {
      items.innerHTML = c.items.map(renderLine).join(''); foot.hidden = false;
      $('#drawer-sub').textContent = c.subtotal;
      $('#drawer-ship').innerHTML = c.toFree ? `Add <b>${esc(c.toFree)}</b> more for free delivery <div class="meter"><i style="width:${c.freeProgress}%"></i></div>` : '🎉 You qualify for free delivery';
    }
    // keep full cart page in sync if open
    if ($('#cart-page')) location.reload();
  };
  const refresh = async () => renderCart(await api('/api/cart'));
  $$('[data-open-cart]').forEach((b) => b.addEventListener('click', (e) => { if ($('#cart-page')) return; e.preventDefault(); refresh(); openDrawer(); }));

  const cartAction = async (url, data) => { try { const r = await api(url, data); renderCart(r.cart); if (r.note) say(r.note); return r; } catch (e) { say(e.message, true); } };
  document.addEventListener('click', (e) => {
    const line = e.target.closest('.line'); if (!line) return;
    const key = line.dataset.key;
    if (e.target.closest('[data-remove]')) cartAction('/cart/remove', { key });
    const q = e.target.closest('[data-q]');
    if (q) { const inp = $('[data-qty]', line); const v = Math.max(1, Math.min(+inp.max || 99, (+inp.value || 1) + +q.dataset.q)); inp.value = v; cartAction('/cart/update', { key, qty: v }); }
  });
  document.addEventListener('change', (e) => { const inp = e.target.closest('[data-qty]'); if (!inp) return; const line = inp.closest('.line'); cartAction('/cart/update', { key: line.dataset.key, qty: inp.value }); });

  /* ---- add to cart (cards + product page) ---- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault();
    const scope = b.closest('[data-product]') || document;
    const variant = {};
    $$('[data-variant]', scope).forEach((g) => { const c = $('input:checked', g); if (c) variant[g.dataset.variant] = c.value; });
    const qtyEl = $('[data-pqty]', scope);
    b.disabled = true;
    try {
      const r = await api('/cart/add', { productId: b.dataset.add, variant, qty: qtyEl ? qtyEl.value : 1 });
      renderCart(r.cart); say(r.note || 'Added to cart'); openDrawer();
    } catch (err) {
      if (err.message.startsWith('Please choose') && !$('[data-variant]', scope)) location.href = b.dataset.href; else say(err.message, true);
    } finally { b.disabled = false; }
  });

  /* ---- wishlist ---- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-wish]'); if (!b) return; e.preventDefault();
    try { const r = await api('/wishlist/toggle', { productId: b.dataset.wish }); b.classList.toggle('on', r.wished); b.setAttribute('aria-pressed', r.wished); $$('[data-wish-count]').forEach((n) => { n.textContent = r.count; n.dataset.n = r.count; }); say(r.wished ? 'Saved to wishlist' : 'Removed from wishlist'); }
    catch (err) { if (err.status === 401 && err.data.login) location.href = err.data.login; else say(err.message, true); }
  });

  /* ---- carousels ---- */
  $$('[data-carousel]').forEach((c) => {
    const track = $('.track', c);
    $$('[data-dir]', c.parentElement).forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: +b.dataset.dir * (track.clientWidth * 0.85), behavior: reduce ? 'auto' : 'smooth' })));
  });

  /* ---- product page: qty, gallery, zoom ---- */
  $$('.qty[data-pq]').forEach((q) => {
    const inp = $('input', q);
    q.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; inp.value = Math.max(1, Math.min(+inp.max || 99, (+inp.value || 1) + (b.dataset.d === '+' ? 1 : -1))); });
  });
  const main = $('.gallery .main img');
  if (main) {
    $$('.thumbs button').forEach((b) => b.addEventListener('click', () => { main.src = b.dataset.src; $$('.thumbs button').forEach((x) => x.setAttribute('aria-current', x === b)); }));
    const box = $('.gallery .main');
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); main.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%'); main.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%'); });
  }

  /* ---- cart page: discount code ---- */
  const dform = $('#discount-form');
  if (dform) dform.addEventListener('submit', async (e) => { e.preventDefault(); try { await api('/cart/discount', { code: $('input', dform).value }); location.reload(); } catch (err) { say(err.message, true); } });

  /* ---- catalogue filter toggle ---- */
  const ft = $('#filter-toggle'); if (ft) ft.addEventListener('click', () => { const o = $('#filters').classList.toggle('open'); ft.setAttribute('aria-expanded', o); });
  const sortSel = $('#sort'); if (sortSel) sortSel.addEventListener('change', () => { const u = new URL(location.href); u.searchParams.set('sort', sortSel.value); u.searchParams.delete('page'); location.href = u; });

  /* ---- smooth page transition ---- */
  if (!reduce) document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    e.preventDefault(); document.body.classList.add('leaving'); setTimeout(() => { location.href = u.href; }, 160);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('leaving'); });
})();
