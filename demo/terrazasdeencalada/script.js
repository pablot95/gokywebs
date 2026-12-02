const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA_NUMERO = '5492613341302';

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

function waUrl(msg) {
  return `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(msg)}`;
}

function refrescarScroll() {
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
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

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; const header = document.querySelector('.site-header'); (header || document.body).appendChild(bd); }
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

function initWspFloat() {
  const btn = document.getElementById('wsp-float');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 600) btn.classList.add('visible'); else btn.classList.remove('visible');
  }, { passive: true });
}

const isoDia = d => {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return isoDia(d); };
const legible = s => deIso(s).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function initReserva() {
  const form = document.getElementById('reservar');
  if (!form) return;
  const ent = form.querySelector('#rEntrada');
  const sal = form.querySelector('#rSalida');
  const hue = form.querySelector('#rHuespedes');
  const err = form.querySelector('#reservaError');
  if (!ent || !sal || !hue || !err) return;
  const hoy = isoDia(new Date());
  ent.min = hoy;
  sal.min = sumarDias(hoy, 1);
  const limpiar = () => { err.hidden = true; err.textContent = ''; ent.removeAttribute('aria-invalid'); sal.removeAttribute('aria-invalid'); };
  const marcar = (campo, msg) => { err.textContent = msg; err.hidden = false; campo.setAttribute('aria-invalid', 'true'); campo.focus(); };
  ent.addEventListener('change', () => {
    limpiar();
    if (!ent.value) return;
    const minSalida = sumarDias(ent.value, 1);
    sal.min = minSalida;
    if (!sal.value || sal.value <= ent.value) sal.value = minSalida;
  });
  sal.addEventListener('change', limpiar);
  form.addEventListener('submit', e => {
    e.preventDefault();
    limpiar();
    if (!ent.value) { marcar(ent, 'Elegí la fecha de entrada.'); return; }
    if (ent.value < hoy) { marcar(ent, 'La entrada tiene que ser de hoy en adelante.'); return; }
    if (!sal.value) { marcar(sal, 'Elegí la fecha de salida.'); return; }
    if (sal.value <= ent.value) { marcar(sal, 'La salida tiene que ser después de la entrada.'); return; }
    const noches = Math.round((deIso(sal.value) - deIso(ent.value)) / 86400000);
    const n = Number(hue.value) || 2;
    const msg = `Hola, quiero consultar disponibilidad en Terrazas de Encalada: entrada el ${legible(ent.value)}, salida el ${legible(sal.value)} (${noches} ${noches === 1 ? 'noche' : 'noches'}), para ${n} ${n === 1 ? 'persona' : 'personas'}. ¿Tienen lugar?`;
    window.open(waUrl(msg), '_blank', 'noopener');
    showToast('Abrimos WhatsApp con tu consulta lista para enviar.');
  });
  document.querySelectorAll('a[href="#reservar"]').forEach(a => a.addEventListener('click', () => {
    setTimeout(() => ent.focus({ preventScroll: true }), 60);
  }));
}

function initCapacidad() {
  const caps = [...document.querySelectorAll('.cap')];
  const texto = document.getElementById('capTexto');
  const link = document.getElementById('capLink');
  if (!caps.length || !texto || !link) return;
  const hue = document.getElementById('rHuespedes');
  caps.forEach(btn => btn.addEventListener('click', () => {
    const n = btn.dataset.cap;
    caps.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    texto.textContent = btn.dataset.texto || '';
    link.textContent = `Consultar por la cabaña para ${n}`;
    link.href = waUrl(`Hola, quiero consultar por una cabaña para ${n} personas en Terrazas de Encalada.`);
    if (hue) hue.value = n;
  }));
}

function initTabs() {
  const tabs = [...document.querySelectorAll('.amb-tab')];
  if (!tabs.length) return;
  const elegir = (tab, foco) => {
    tabs.forEach(t => {
      const activo = t === tab;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !activo;
    });
    if (foco) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => elegir(tab, false));
    tab.addEventListener('keydown', e => {
      let j = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      elegir(tabs[j], true);
    });
  });
}

function initVisor() {
  const visor = document.getElementById('visor');
  const tiles = [...document.querySelectorAll('.g-tile')];
  if (!visor || !tiles.length) return;
  const img = document.getElementById('visorImg');
  const cap = document.getElementById('visorCap');
  const num = document.getElementById('visorN');
  const prev = visor.querySelector('.visor__prev');
  const next = visor.querySelector('.visor__next');
  const fotos = tiles.map(t => {
    const im = t.querySelector('img');
    return { src: im?.getAttribute('src') || '', alt: im?.getAttribute('alt') || '', w: im?.getAttribute('width'), h: im?.getAttribute('height'), cap: t.querySelector('.g-cap')?.textContent || '' };
  });
  let i = 0;
  let volver = null;
  const mostrar = n => {
    i = (n + fotos.length) % fotos.length;
    const f = fotos[i];
    img.src = f.src;
    img.alt = f.alt;
    if (f.w && f.h) { img.width = Number(f.w); img.height = Number(f.h); }
    cap.textContent = f.cap;
    num.textContent = `${i + 1} / ${fotos.length}`;
  };
  const focoTrap = e => {
    if (e.key === 'Escape') { cerrar(); return; }
    if (e.key === 'ArrowRight') { mostrar(i + 1); return; }
    if (e.key === 'ArrowLeft') { mostrar(i - 1); return; }
    if (e.key !== 'Tab') return;
    const f = [...visor.querySelectorAll('button')].filter(b => b.offsetParent);
    if (!f.length) return;
    const primero = f[0];
    const ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  };
  const abrir = n => {
    volver = document.activeElement;
    mostrar(n);
    visor.hidden = false;
    document.body.classList.add('no-scroll');
    document.addEventListener('keydown', focoTrap);
    visor.querySelector('.visor__cerrar')?.focus();
  };
  function cerrar() {
    visor.hidden = true;
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', focoTrap);
    if (volver && volver.focus) volver.focus({ preventScroll: true });
  }
  tiles.forEach((t, n) => t.addEventListener('click', () => abrir(n)));
  prev?.addEventListener('click', () => mostrar(i - 1));
  next?.addEventListener('click', () => mostrar(i + 1));
  visor.querySelectorAll('[data-cerrar]').forEach(el => el.addEventListener('click', cerrar));
  let x0 = null;
  visor.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) mostrar(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });
}

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    dragging = true; moved = false; pointerId = e.pointerId;
    startX = e.clientX; startScroll = vp.scrollLeft;
  });
  vp.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < THRESHOLD) return;
    if (!moved) {
      moved = true;
      vp.classList.add('dragging');
      try { vp.setPointerCapture?.(pointerId); } catch (err) { void err; }
    }
    e.preventDefault();
    vp.scrollLeft = startScroll - dx;
  });
  const end = e => {
    if (!dragging || (e && pointerId !== null && e.pointerId !== pointerId)) return;
    dragging = false;
    if (moved) {
      try { vp.releasePointerCapture?.(pointerId); } catch (err) { void err; }
      vp.classList.remove('dragging');
      const kill = ev => { ev.stopPropagation(); ev.preventDefault(); };
      vp.addEventListener('click', kill, { capture: true, once: true });
      setTimeout(() => vp.removeEventListener('click', kill, { capture: true }), 0);
    }
    pointerId = null; moved = false;
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('dragstart', e => e.preventDefault());
}

function initRail() {
  const vp = document.getElementById('rail');
  if (!vp) return;
  initRailDrag(vp);
  const track = vp.querySelector('.rail-track');
  const prev = document.querySelector('[data-rail="prev"]');
  const next = document.querySelector('[data-rail="next"]');
  if (!track || !prev || !next) return;
  const estado = () => {
    const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
    prev.disabled = vp.scrollLeft <= inicio + 2;
    next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
  };
  const mover = dir => vp.scrollBy({ left: dir * vp.clientWidth * 0.7, behavior: reduceMotion ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => mover(-1));
  next.addEventListener('click', () => mover(1));
  vp.addEventListener('scroll', estado, { passive: true });
  window.addEventListener('resize', estado, { passive: true });
  estado();
}

function initMapa() {
  const el = document.getElementById('mapa');
  if (!el || typeof L === 'undefined') return;
  const lat = Number(el.dataset.lat);
  const lng = Number(el.dataset.lng);
  try {
    const mapa = L.map(el, { center: [lat, lng], zoom: 12, scrollWheelZoom: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(mapa);
    const icono = L.divIcon({ className: 'pin-te', html: '<span></span>', iconSize: [32, 32], iconAnchor: [16, 30], popupAnchor: [0, -28] });
    L.marker([lat, lng], { icon: icono, keyboard: false }).addTo(mapa)
      .bindPopup('<strong>Terrazas de Encalada</strong><br>Ruta Provincial 82, km 29');
    el.querySelector('.mapa__fallback')?.remove();
    window.addEventListener('load', () => mapa.invalidateSize());
  } catch (err) { void err; }
}

function initFaq() {
  document.querySelectorAll('.faq__item').forEach(d => d.addEventListener('toggle', refrescarScroll));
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
      trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: .4, invalidateOnRefresh: true,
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
  const terrazas = hero.querySelectorAll('.t');
  if (terrazas.length) tl.from(terrazas, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, stagger: 0.12, clearProps: 'clipPath' }, 0.35);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.sello, .hero-badge'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.65);
  const bar = hero.querySelector('.reserva--hero');
  if (bar) tl.from(bar, { y: 24, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.75);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const km = document.querySelector('.km-gigante');
  if (km) {
    gsap.to(km, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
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

initModelBarScroll();
initNav();
initWspFloat();
initReserva();
initCapacidad();
initTabs();
initVisor();
initRail();
initMapa();
initFaq();
initLeeScroll();
initHeroMotion();
initParallax();
initReveals();
