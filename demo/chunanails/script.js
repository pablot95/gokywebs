const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA = '5491137559420';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = msg => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

function showToast(msg) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => { toast.classList.add('hiding'); setTimeout(() => toast.remove(), 220); }, 3200);
}

function initWspFloat() {
  const btn = document.getElementById('wsp-float');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 600) btn.classList.add('visible'); else btn.classList.remove('visible');
  }, { passive: true });
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; (document.querySelector('.site-header') || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 1101px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  const syncInert = () => {
    if (desktopMq.matches) nav.removeAttribute('inert');
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initModelBarScroll() {
  const bar = document.querySelector('.gw-modelos');
  if (!bar) return;
  let showTimer = 0;
  let frame = 0;
  const update = () => {
    frame = 0;
    if (window.scrollY <= 8) {
      bar.classList.remove('gw-modelos--scrolling');
      return;
    }
    bar.classList.add('gw-modelos--scrolling');
    clearTimeout(showTimer);
    showTimer = setTimeout(() => bar.classList.remove('gw-modelos--scrolling'), 120);
  };
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
}

function initReveals() {
  const items = document.querySelectorAll('[data-animate]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach(el => el.classList.add('in'));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  };
  const io = new IntersectionObserver(entries => {
    let n = 0;
    entries.forEach(entry => {
      if (entry.isIntersecting) { entrar(entry.target, n++); io.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -7% 0px' });
  items.forEach(el => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) { entrar(el, n++); io.unobserve(el); }
      else pending++;
    });
    if (!pending) {
      window.removeEventListener('scroll', queueSweep);
      window.removeEventListener('resize', queueSweep);
    }
  };
  const queueSweep = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener('load', queueSweep);
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep, { passive: true });
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.05)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.15)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.38)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.5)
    .from(hero.querySelectorAll('.hero__datos li'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.64);

  const abanico = hero.querySelector('.abanico');
  if (abanico) {
    tl.from(abanico.querySelector('.abanico__remache'), { scale: 0.6, opacity: 0, duration: 1.1, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.3)
      .from(abanico.querySelectorAll('.tip'), { rotation: 0, y: 80, opacity: 0, duration: 1.4, stagger: { each: 0.07, from: 'center' }, clearProps: 'transform,opacity' }, 0.42);
  }

  const escena = hero.querySelector('.escena');
  if (escena) {
    const tarjeta = escena.querySelector('.tarjeta');
    const c = tarjeta.getBoundingClientRect();
    const cx = c.left + c.width / 2;
    const cy = c.top + c.height / 2;
    tl.from(tarjeta, { y: 60, rotation: -9, opacity: 0, duration: 1.2, clearProps: 'transform,opacity' }, 0.3);
    escena.querySelectorAll('.tip').forEach((t, i) => {
      const r = t.getBoundingClientRect();
      tl.from(t, { x: (cx - (r.left + r.width / 2)) * 0.75, y: (cy - (r.top + r.height / 2)) * 0.75, rotation: 0, scale: 0.7, opacity: 0, duration: 1.3, clearProps: 'transform,opacity' }, 0.55 + i * 0.07);
    });
  }
}

function initPedido() {
  const box = document.getElementById('pedido');
  if (!box) return;
  let ops = {};
  try { ops = JSON.parse(box.dataset.opciones || '{}'); } catch (e) { ops = {}; }
  const msgEl = document.getElementById('pedidoMsg');
  const cta = document.getElementById('pedidoCta');
  const barrioBox = document.getElementById('pedidoBarrio');
  const barrio = document.getElementById('barrio');
  if (!msgEl || !cta) return;
  const val = n => box.querySelector(`input[name="${n}"]:checked`)?.value || '';
  const armar = () => {
    const s = val('servicio');
    const dom = s === 'alisado-dom';
    if (barrioBox) barrioBox.hidden = !dom;
    const partes = [ops.servicios?.[s] || 'uñas gelificadas', ops.franjas?.[val('franja')] || 'de 14 a 16 hs', ops.cuando?.[val('cuando')] || 'lo antes posible'];
    let m = `Hola! Quiero pedir turno para ${partes.join(', ')}.`;
    if (dom) {
      const b = (barrio?.value || '').trim();
      m += b ? ` Mi barrio es ${b}.` : ' Te paso mi barrio.';
    }
    return m;
  };
  let t = 0;
  const pintar = anim => {
    const m = armar();
    cta.href = waLink(m);
    if (!anim || reduceMotion) { msgEl.textContent = m; return; }
    msgEl.classList.add('cambiando');
    clearTimeout(t);
    t = setTimeout(() => { msgEl.textContent = m; msgEl.classList.remove('cambiando'); }, 160);
  };
  box.addEventListener('change', e => {
    if (e.target.name === 'servicio') {
      pintar(true);
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
      if (val('servicio') === 'alisado-dom') barrio?.focus({ preventScroll: true });
    } else if (e.target.type === 'radio') pintar(true);
  });
  barrio?.addEventListener('input', () => pintar(false));
  cta.addEventListener('click', () => showToast('Listo: te abrimos WhatsApp con el pedido armado.'));
  pintar(false);
}

function initVisor() {
  const visor = document.getElementById('visor');
  const btns = [...document.querySelectorAll('.trabajo__btn')];
  if (!visor || !btns.length) return;
  const img = visor.querySelector('.visor__img');
  const tit = visor.querySelector('.visor__pie strong');
  const sub = visor.querySelector('.visor__pie span');
  const cerrar = visor.querySelector('.visor__cerrar');
  const prev = visor.querySelector('[data-visor="prev"]');
  const next = visor.querySelector('[data-visor="next"]');
  const items = btns.map(b => ({ src: b.querySelector('img')?.getAttribute('src') || '', alt: b.querySelector('img')?.alt || '', t: b.dataset.titulo || '', s: b.dataset.sub || '' }));
  let i = 0;
  let origen = null;
  const mostrar = k => {
    i = (k + items.length) % items.length;
    const it = items[i];
    img.src = it.src; img.alt = it.alt; tit.textContent = it.t; sub.textContent = it.s;
  };
  const abrir = (k, btn) => {
    origen = btn; mostrar(k);
    visor.hidden = false; document.body.classList.add('no-scroll');
    cerrar.focus();
  };
  const cerrarVisor = () => {
    visor.hidden = true; document.body.classList.remove('no-scroll');
    origen?.focus();
  };
  btns.forEach((b, k) => b.addEventListener('click', () => abrir(k, b)));
  cerrar.addEventListener('click', cerrarVisor);
  prev.addEventListener('click', () => mostrar(i - 1));
  next.addEventListener('click', () => mostrar(i + 1));
  visor.addEventListener('click', e => { if (e.target === visor) cerrarVisor(); });
  document.addEventListener('keydown', e => {
    if (visor.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarVisor(); }
    else if (e.key === 'ArrowRight') mostrar(i + 1);
    else if (e.key === 'ArrowLeft') mostrar(i - 1);
    else if (e.key === 'Tab') {
      const f = [...visor.querySelectorAll('button')];
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

function initMapa() {
  const el = document.getElementById('mapa');
  if (!el || typeof L === 'undefined') return;
  const centro = L.latLng(-34.6406, -58.5214);
  const mapa = L.map(el, { center: centro, zoom: 14, scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomControl: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(mapa);
  const oscuro = document.body.classList.contains('m2');
  L.circle(centro, { radius: 850, color: oscuro ? '#E7A6C7' : '#9C2768', weight: 1, fillColor: oscuro ? '#E7A6C7' : '#9C2768', fillOpacity: 0.14 }).addTo(mapa);
  L.circleMarker(centro, { radius: 7, color: '#fff', weight: 2, fillColor: '#9C2768', fillOpacity: 1 }).addTo(mapa)
    .bindTooltip('Liniers, CABA', { permanent: true, direction: 'top', offset: [0, -10], className: 'mapa__etiqueta' });
  mapa.fitBounds(centro.toBounds(2300));
  window.addEventListener('load', () => mapa.invalidateSize());
}

[initWspFloat, initNav, initModelBarScroll, initPedido, initVisor, initMapa, initReveals, initHeroMotion].forEach(fn => {
  try { fn(); } catch (e) { console.error(e); }
});
