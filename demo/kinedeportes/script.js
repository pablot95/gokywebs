document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const refrescar = () => { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); };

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
  const desktopMq = window.matchMedia('(min-width: 961px)');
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
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const listo = () => hero.classList.add('listo');
  if (reduceMotion || typeof gsap === 'undefined') { listo(); return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-logo'), { y: 18, opacity: 0, duration: 0.9 }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.25)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.ficha-item, .ficha-cab'), { y: 16, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .call(listo, null, 0.2);
}

function initPasos() {
  const lista = document.getElementById('pasos');
  if (!lista) return;
  const medidor = document.getElementById('metodoTransportador');
  const num = document.getElementById('metodoNum');
  const nombre = document.getElementById('metodoNombre');
  const pasos = [...lista.querySelectorAll('.paso')];
  const abrir = paso => {
    pasos.forEach(p => {
      const btn = p.querySelector('.paso-btn');
      const panel = p.querySelector('.paso-panel');
      const activo = p === paso;
      btn.setAttribute('aria-expanded', activo ? 'true' : 'false');
      if (panel) panel.hidden = !activo;
    });
    if (medidor) medidor.style.setProperty('--ang', `${paso.dataset.ang || 30}deg`);
    if (num) num.textContent = paso.querySelector('.paso-n')?.textContent || '';
    if (nombre) nombre.textContent = paso.querySelector('.paso-t')?.textContent || '';
    refrescar();
  };
  pasos.forEach(p => {
    p.querySelector('.paso-btn')?.addEventListener('click', () => {
      if (p.querySelector('.paso-btn')?.getAttribute('aria-expanded') === 'true') return;
      abrir(p);
    });
  });
}

function initFaq() {
  document.querySelectorAll('.faq-item').forEach(d => d.addEventListener('toggle', refrescar));
}

function initSedes() {
  const cont = document.getElementById('mapa');
  const lista = document.querySelector('.sedes-lista');
  if (!lista) return;
  const sedes = [...lista.querySelectorAll('.sede')];
  let mapa = null;
  const marcas = new Map();
  if (cont && typeof L !== 'undefined') {
    mapa = L.map(cont, { scrollWheelZoom: false, zoomControl: false, attributionControl: true });
    mapa.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(mapa);
    sedes.forEach((s, i) => {
      const b = s.querySelector('.sede-btn');
      const lat = parseFloat(b?.dataset.lat);
      const lng = parseFloat(b?.dataset.lng);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;
      const icon = L.divIcon({ className: '', html: `<span class="marca-sede${s.classList.contains('activa') ? ' activa' : ''}">${i + 1}</span>`, iconSize: [34, 34], iconAnchor: [17, 17] });
      const nombre = s.querySelector('.sede-nombre')?.firstChild?.textContent?.trim() || '';
      const dir = s.querySelector('.sede-dir')?.textContent || '';
      const m = L.marker([lat, lng], { icon, title: nombre, keyboard: false }).addTo(mapa);
      m.bindPopup(`<strong>${esc(nombre)}</strong>${esc(dir)}`);
      m.on('click', () => seleccionar(s, false));
      marcas.set(s, m);
    });
    const inicial = () => encuadrar(sedes.filter(s => s.dataset.zona === sedes[0].dataset.zona), false);
    inicial();
    const visible = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { mapa.invalidateSize(); inicial(); visible.disconnect(); }
    });
    visible.observe(cont);
    window.addEventListener('resize', () => mapa.invalidateSize(), { passive: true });
  }
  function margen() {
    const panel = document.querySelector('.sedes-panel');
    const sobre = panel && window.getComputedStyle(panel).position === 'absolute';
    return { paddingTopLeft: [sobre ? panel.offsetWidth + 64 : 48, 48], paddingBottomRight: [48, 48] };
  }
  function encuadrar(grupo, animar, zoom) {
    if (!mapa) return;
    const puntos = grupo.map(s => marcas.get(s)?.getLatLng()).filter(Boolean);
    if (!puntos.length) return;
    const op = { ...margen(), maxZoom: zoom || 14 };
    if (animar) mapa.flyToBounds(L.latLngBounds(puntos), { ...op, duration: 1.1 });
    else mapa.fitBounds(L.latLngBounds(puntos), { ...op, animate: false });
  }
  const ruta = document.getElementById('sedeRuta');
  const wsp = document.getElementById('sedeWsp');
  const etiqueta = document.getElementById('sedeNombre');
  function marcar(s) {
    sedes.forEach(x => {
      const act = x === s;
      x.classList.toggle('activa', act);
      x.querySelector('.sede-btn')?.setAttribute('aria-pressed', act ? 'true' : 'false');
      const el = marcas.get(x)?.getElement()?.querySelector('.marca-sede');
      if (el) el.classList.toggle('activa', act);
    });
    const b = s.querySelector('.sede-btn');
    if (ruta && b?.dataset.ruta) ruta.href = b.dataset.ruta;
    if (wsp && b?.dataset.wsp) wsp.href = b.dataset.wsp;
    if (etiqueta) etiqueta.textContent = s.querySelector('.sede-nombre')?.firstChild?.textContent?.trim() || '';
  }
  function seleccionar(s, mover) {
    marcar(s);
    const m = marcas.get(s);
    if (mapa && m) {
      if (mover) encuadrar([s], !reduceMotion, 15);
      m.openPopup();
    }
  }
  sedes.forEach(s => s.querySelector('.sede-btn')?.addEventListener('click', () => seleccionar(s, true)));
}

function initForm() {
  const form = document.getElementById('formConsulta');
  if (!form) return;
  const tel = form.querySelector('#fTel');
  const reglas = [
    { el: form.querySelector('#fNombre'), ok: v => v.trim().length >= 2, msg: 'Contanos tu nombre.' },
    { el: tel, ok: v => v.replace(/\D/g, '').length >= 8, msg: 'Dejanos un WhatsApp con código de área.' }
  ];
  const validar = r => {
    if (!r.el) return true;
    const ok = r.ok(r.el.value);
    r.el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    const err = document.getElementById(r.el.getAttribute('aria-describedby'));
    if (err) err.textContent = ok ? '' : r.msg;
    return ok;
  };
  reglas.forEach(r => r.el?.addEventListener('blur', () => validar(r)));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const okTodo = reglas.map(validar).every(Boolean);
    if (!okTodo) { reglas.find(r => r.el?.getAttribute('aria-invalid') === 'true')?.el.focus(); return; }
    const btn = form.querySelector('button[type="submit"]');
    const txt = btn.textContent;
    btn.disabled = true; btn.textContent = 'Enviando…';
    setTimeout(() => {
      showToast('¡Gracias! El envío de mensajes se activa al pasar la web a producción.');
      form.reset();
      reglas.forEach(r => r.el?.setAttribute('aria-invalid', 'false'));
      btn.disabled = false; btn.textContent = txt;
    }, 800);
  });
}

const anio = document.getElementById('anio');
if (anio) anio.textContent = String(new Date().getFullYear());

initModelBarScroll();
initNav();
initWspFloat();
initPasos();
initFaq();
initSedes();
initForm();
initReveals();
initHeroMotion();
