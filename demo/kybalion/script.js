const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUMERO_WSP = '5493544432090';

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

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

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.className = 'nav-backdrop';
    const header = document.querySelector('.site-header');
    (header || document.body).appendChild(bd);
  }
  const desktopMq = window.matchMedia('(min-width: 901px)');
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
    if (desktopMq.matches) { nav.removeAttribute('inert'); if (nav.classList.contains('open')) close(); }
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

function initWspFloat() {
  const btn = document.getElementById('wsp-float');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 600) btn.classList.add('visible'); else btn.classList.remove('visible');
  }, { passive: true });
}

function initReserva() {
  const form = document.getElementById('reserva-form');
  if (!form) return;
  const llegada = form.querySelector('#r-llegada');
  const salida = form.querySelector('#r-salida');
  const huespedes = form.querySelector('#r-huespedes');
  const resumen = form.querySelector('#reserva-resumen');
  const error = form.querySelector('#reserva-error');
  if (!llegada || !salida || !huespedes || !resumen || !error) return;
  const habs = [...document.querySelectorAll('.hab')];
  const textoInicial = resumen.textContent;
  const DIA = 86400000;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
  const fmt = v => { const [y, m, d] = v.split('-'); return `${d}/${m}/${y}`; };
  llegada.min = iso(hoy);
  salida.min = iso(new Date(hoy.getTime() + DIA));

  const sugerida = n => habs.filter(h => Number(h.dataset.cap) >= n).sort((a, b) => Number(a.dataset.cap) - Number(b.dataset.cap))[0];
  const nombreHab = h => (h?.querySelector('h3')?.textContent || '').trim().toLowerCase();
  const noches = () => {
    if (!llegada.value || !salida.value) return 0;
    return Math.round((parse(salida.value) - parse(llegada.value)) / DIA);
  };

  const marcar = () => {
    const hab = sugerida(Number(huespedes.value));
    habs.forEach(h => {
      const on = h === hab;
      h.classList.toggle('is-sugerida', on);
      const tag = h.querySelector('.hab__tag');
      if (tag) tag.hidden = !on;
    });
  };

  const pintar = () => {
    const n = Number(huespedes.value);
    const nn = noches();
    const nombre = nombreHab(sugerida(n));
    if (nn > 0) {
      resumen.innerHTML = `<strong>${nn} ${nn === 1 ? 'noche' : 'noches'}</strong> · ${n} ${n === 1 ? 'huésped' : 'huéspedes'} · habitación ${esc(nombre)} sugerida`;
    } else {
      resumen.textContent = textoInicial;
    }
  };

  const limpiarError = () => {
    error.hidden = true;
    error.textContent = '';
    [llegada, salida].forEach(i => i.removeAttribute('aria-invalid'));
  };
  const fallar = (input, msg) => {
    error.textContent = msg;
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return false;
  };
  const validar = () => {
    limpiarError();
    if (!llegada.value) return fallar(llegada, 'Elegí la fecha de llegada.');
    if (!salida.value) return fallar(salida, 'Elegí la fecha de salida.');
    if (parse(llegada.value) < hoy) return fallar(llegada, 'La llegada no puede ser antes de hoy.');
    if (parse(salida.value) <= parse(llegada.value)) return fallar(salida, 'La salida tiene que ser después de la llegada.');
    return true;
  };

  llegada.addEventListener('change', () => {
    limpiarError();
    if (llegada.value) {
      const min = new Date(parse(llegada.value).getTime() + DIA);
      salida.min = iso(min);
      if (salida.value && parse(salida.value) <= parse(llegada.value)) salida.value = iso(min);
    }
    pintar();
  });
  salida.addEventListener('change', () => { limpiarError(); pintar(); });
  huespedes.addEventListener('change', () => { marcar(); pintar(); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validar()) return;
    const n = Number(huespedes.value);
    const nn = noches();
    const nombre = nombreHab(sugerida(n));
    marcar();
    const msg = `Hola! Quiero consultar disponibilidad en la Pousada Kybalion: llegada ${fmt(llegada.value)}, salida ${fmt(salida.value)} (${nn} ${nn === 1 ? 'noche' : 'noches'}), ${n} ${n === 1 ? 'huésped' : 'huéspedes'}. Habitación sugerida: ${nombre}.`;
    window.open(`https://wa.me/${NUMERO_WSP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    showToast('Te abrimos WhatsApp con tu consulta armada.');
  });
}

function initVisor() {
  const visor = document.getElementById('visor');
  const btns = [...document.querySelectorAll('.g-btn')];
  if (!visor || !btns.length) return;
  const img = visor.querySelector('#visor-img');
  const cap = visor.querySelector('#visor-cap');
  const cont = visor.querySelector('#visor-cont');
  const cerrarBtn = visor.querySelector('.visor__cerrar');
  if (!img || !cap || !cont || !cerrarBtn) return;
  const items = btns.map(b => {
    const im = b.querySelector('img');
    return {
      src: im?.getAttribute('src') || '', alt: im?.alt || '',
      w: im?.getAttribute('width') || '', h: im?.getAttribute('height') || '',
      cap: (b.closest('figure')?.querySelector('figcaption')?.textContent || '').trim(),
    };
  });
  let i = 0;
  let ultimo = null;
  const mostrar = k => {
    i = (k + items.length) % items.length;
    const it = items[i];
    img.src = it.src; img.alt = it.alt;
    if (it.w) img.setAttribute('width', it.w);
    if (it.h) img.setAttribute('height', it.h);
    cap.textContent = it.cap;
    cont.textContent = `${i + 1} / ${items.length}`;
  };
  const abrir = k => {
    ultimo = document.activeElement;
    mostrar(k);
    visor.hidden = false;
    document.body.classList.add('no-scroll');
    cerrarBtn.focus();
  };
  const cerrar = () => {
    visor.hidden = true;
    document.body.classList.remove('no-scroll');
    ultimo?.focus?.();
  };
  btns.forEach((b, k) => b.addEventListener('click', () => abrir(k)));
  cerrarBtn.addEventListener('click', cerrar);
  visor.querySelector('.visor__prev')?.addEventListener('click', () => mostrar(i - 1));
  visor.querySelector('.visor__next')?.addEventListener('click', () => mostrar(i + 1));
  visor.addEventListener('click', e => { if (e.target === visor) cerrar(); });
  document.addEventListener('keydown', e => {
    if (visor.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    else if (e.key === 'ArrowLeft') mostrar(i - 1);
    else if (e.key === 'ArrowRight') mostrar(i + 1);
    else if (e.key === 'Tab') {
      const f = [...visor.querySelectorAll('button')].filter(b => b.offsetParent);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

function initRail() {
  if (!document.body.classList.contains('m2')) return;
  const vp = document.querySelector('.rail-vp');
  const track = vp?.querySelector('.galeria');
  if (!vp || !track) return;
  const prev = document.querySelector('.rail-prev');
  const next = document.querySelector('.rail-next');
  const paso = () => {
    const li = track.querySelector('li');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 16;
    return li ? li.getBoundingClientRect().width + gap : 320;
  };
  const flechas = () => {
    if (!prev || !next) return;
    prev.disabled = vp.scrollLeft <= 2;
    next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
  };
  prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  vp.addEventListener('scroll', flechas, { passive: true });
  window.addEventListener('resize', flechas, { passive: true });
  flechas();

  let down = false;
  let moved = false;
  let x0 = 0;
  let s0 = 0;
  let pointerId = null;
  let matarClick = false;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; x0 = e.clientX; s0 = vp.scrollLeft; pointerId = e.pointerId;
  });
  vp.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      vp.classList.add('dragging');
      try { vp.setPointerCapture?.(pointerId); } catch (err) { /* sin capture el arrastre igual funciona */ }
    }
    if (moved) { vp.scrollLeft = s0 - dx; e.preventDefault(); }
  });
  const end = () => {
    if (!down) return;
    down = false;
    if (moved) { matarClick = true; setTimeout(() => { matarClick = false; }, 60); }
    vp.classList.remove('dragging');
    try { vp.releasePointerCapture?.(pointerId); } catch (err) { /* ya liberado */ }
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('click', e => { if (matarClick) { e.preventDefault(); e.stopPropagation(); } }, true);
}

function initMapa() {
  const el = document.getElementById('mapa');
  if (!el || typeof L === 'undefined') return;
  let hecho = false;
  const crear = () => {
    if (hecho) return;
    hecho = true;
    const casa = [-22.7595, -41.8935];
    const playa = [-22.7564, -41.9036];
    const centro = [-22.7553, -41.8876];
    const mapa = L.map(el, { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(mapa);
    const icono = cls => L.divIcon({ className: `pin ${cls}`, html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 14] });
    const etiqueta = (pos, cls, texto, dir) => L.marker(pos, { icon: icono(cls), keyboard: false })
      .addTo(mapa)
      .bindTooltip(texto, { permanent: true, direction: dir, className: 'pin-label', offset: dir === 'top' ? [0, -14] : [0, 14] });
    L.polyline([playa, casa, centro], { color: '#974315', weight: 2, dashArray: '4 7', opacity: 0.85 }).addTo(mapa);
    etiqueta(casa, 'pin--casa', 'Kybalion', 'top');
    etiqueta(playa, '', 'Praia da Tartaruga', 'bottom');
    etiqueta(centro, '', 'Rua das Pedras', 'bottom');
    mapa.fitBounds(L.latLngBounds([playa, casa, centro]), { padding: [56, 56] });
  };
  if (!('IntersectionObserver' in window)) { crear(); return; }
  const io = new IntersectionObserver(entries => {
    if (entries.some(en => en.isIntersecting)) { crear(); io.disconnect(); }
  }, { rootMargin: '400px 0px' });
  io.observe(el);
}

function initLeeScroll() {
  const els = document.querySelectorAll('[data-lee]');
  if (!els.length) return;
  els.forEach(el => {
    const palabras = el.textContent.trim().split(/\s+/);
    if (palabras.length < 2) return;
    el.textContent = '';
    palabras.forEach((palabra, i) => {
      const s = document.createElement('span');
      s.className = 'lee-w';
      s.textContent = palabra;
      el.appendChild(s);
      if (i < palabras.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduceMotion) {
    document.querySelectorAll('.lee-w').forEach(w => w.classList.add('on'));
    return;
  }
  els.forEach(el => {
    const ws = el.querySelectorAll('.lee-w');
    if (!ws.length) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: 0.4, invalidateOnRefresh: true,
      onUpdate: self => {
        const hasta = self.progress * ws.length;
        ws.forEach((w, i) => w.classList.toggle('on', i < hasta));
      },
    });
  });
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.sello, .hero-badge'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.65)
    .from(hero.querySelectorAll('.hero-ficha .reserva'), { y: 34, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.75)
    .from(hero.querySelectorAll('.beiral'), { scaleX: 0, transformOrigin: '0% 50%', duration: 1.3, ease: 'power3.out', clearProps: 'transform' }, 0.55);
  if (img && typeof ScrollTrigger !== 'undefined' && hero.classList.contains('hero-m1')) {
    gsap.to(img, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }
}

function initDetalles() {
  document.querySelectorAll('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }));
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

initNav();
initModelBarScroll();
initWspFloat();
initReserva();
initVisor();
initRail();
initMapa();
initLeeScroll();
initDetalles();
initHeroMotion();
initReveals();
