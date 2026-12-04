const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA = '5493412729466';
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
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.cinta'), { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.55)
    .from(hero.querySelectorAll('.hero__logo, .hero__paso'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.65)
    .from(hero.querySelectorAll('.ficha li'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: 'transform,opacity' }, 0.75);
}

const GUIA = {
  ropero: {
    corto: 'ropero', titulo: 'Ropero o placard', img: 'images/cajon-ropero.webp', alt: 'Cajón de un ropero blanco recién armado',
    lista: ['Foto de la etiqueta de la caja, con marca y modelo', 'Cuántas puertas y cajones tiene', 'La medida de la pared donde va'],
    tip: 'Los roperos altos conviene fijarlos a la pared, sobre todo si hay chicos en casa.',
    msg: 'Hola Sebas! Compré un ropero y necesito armarlo. Te mando fotos de la caja.'
  },
  cama: {
    corto: 'cama', titulo: 'Cama con cajonera', img: 'images/piezas-cama.webp', alt: 'Piezas de una cama blanca listas para armar sobre una manta',
    lista: ['Foto de la caja o del modelo', 'La medida: 1 plaza, 1 ½ o 2 plazas', 'Si tiene cajones o baulera'],
    tip: 'Dejá libre el lugar donde va: la cama se arma en el dormitorio, no en el pasillo.',
    msg: 'Hola Sebas! Compré una cama con cajonera y necesito armarla. Te mando fotos de la caja.'
  },
  comoda: {
    corto: 'cómoda', titulo: 'Cómoda o mesa de luz', img: 'images/cajon-correderas.webp', alt: 'Cajón blanco montado sobre sus correderas metálicas',
    lista: ['Foto de la caja', 'Cuántos cajones tiene', 'Si son varias, cuántas'],
    tip: 'Las correderas se regulan al final, así los cajones corren sin trabarse.',
    msg: 'Hola Sebas! Compré una cómoda (o mesa de luz) y necesito armarla. Te mando fotos de la caja.'
  },
  escritorio: {
    corto: 'escritorio', titulo: 'Escritorio o biblioteca', img: 'images/armado-modulo.webp', alt: 'Armado de un módulo de madera con llave Allen',
    lista: ['Foto de la caja o del modelo', 'Si va contra la pared o en el medio del ambiente', 'Si tiene estantes, cajonera o puertas'],
    tip: 'Las bibliotecas altas también van fijadas a la pared.',
    msg: 'Hola Sebas! Compré un escritorio (o biblioteca) y necesito armarlo. Te mando fotos de la caja.'
  },
  rack: {
    corto: 'rack', titulo: 'Rack o mueble de TV', img: 'images/nivel-estante.webp', alt: 'Nivel apoyado sobre un estante recién colocado',
    lista: ['Foto de la caja', 'El ancho de la tele', 'Si va apoyado en el piso o colgado'],
    tip: 'Si va colgado, mandame una foto de la pared: así veo cómo fijarlo.',
    msg: 'Hola Sebas! Compré un rack de TV y necesito armarlo. Te mando fotos de la caja.'
  },
  alacena: {
    corto: 'alacena', titulo: 'Alacena o cocina en kit', img: 'images/bisagra-ropero.webp', alt: 'Ajuste de una bisagra con destornillador',
    lista: ['Foto de la caja o del modelo', 'Cuántos módulos son', 'Una foto de la pared donde va'],
    tip: 'Las alacenas van colgadas: con la foto de la pared veo qué fijaciones lleva.',
    msg: 'Hola Sebas! Compré una alacena (o cocina en kit) y necesito armarla. Te mando fotos de la caja.'
  }
};

function initGuia() {
  const tabs = [...document.querySelectorAll('.guia__tab')];
  const panel = document.getElementById('guiaPanel');
  if (!tabs.length || !panel) return;
  const img = document.getElementById('guiaImg');
  const info = panel.querySelector('.guia__info');
  const titulo = document.getElementById('guiaTitulo');
  const lista = document.getElementById('guiaLista');
  const tip = document.getElementById('guiaTip');
  const cta = document.getElementById('guiaCta');
  const ctaTxt = document.getElementById('guiaCtaTxt');
  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.8 10A10 10 0 1 1 17 3.3"/><path d="m9 11 3 3L22 4"/></svg>';
  let actual = tabs.find(t => t.getAttribute('aria-selected') === 'true')?.dataset.op || 'ropero';
  const pintar = op => {
    const d = GUIA[op];
    if (!d) return;
    titulo.textContent = d.titulo;
    lista.innerHTML = d.lista.map(t => `<li>${check}<span>${esc(t)}</span></li>`).join('');
    tip.textContent = d.tip;
    cta.href = waLink(d.msg);
    ctaTxt.textContent = `Mandar fotos de mi ${d.corto}`;
    img.src = d.img;
    img.alt = d.alt;
  };
  const elegir = (tab, foco) => {
    const op = tab.dataset.op;
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tab.id);
    if (foco) tab.focus();
    if (op === actual) return;
    actual = op;
    if (reduceMotion) { pintar(op); return; }
    info.classList.add('cambiando');
    img.classList.add('cambiando');
    setTimeout(() => {
      pintar(op);
      const listo = () => { img.classList.remove('cambiando'); info.classList.remove('cambiando'); };
      if (img.complete) requestAnimationFrame(listo); else { img.addEventListener('load', listo, { once: true }); setTimeout(listo, 600); }
    }, 220);
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => elegir(tab, false));
    tab.addEventListener('keydown', e => {
      const vertical = window.getComputedStyle(tab.parentElement).flexDirection === 'column';
      const sig = vertical ? 'ArrowDown' : 'ArrowRight';
      const ant = vertical ? 'ArrowUp' : 'ArrowLeft';
      let j = null;
      if (e.key === sig || e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (e.key === ant || e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j === null) return;
      e.preventDefault();
      elegir(tabs[j], true);
    });
  });
  Object.values(GUIA).forEach(d => { const p = new window.Image(); p.src = d.img; });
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

function initForm() {
  const form = document.getElementById('formContacto');
  if (!form) return;
  const reglas = [
    { input: form.querySelector('#fNombre'), msg: 'Contame tu nombre así sé a quién le escribo.', ok: v => v.trim().length >= 2 },
    { input: form.querySelector('#fTel'), msg: 'Pasame un WhatsApp con código de área, por ejemplo 341 555-1234.', ok: v => v.replace(/\D/g, '').length >= 8 },
    { input: form.querySelector('#fMueble'), msg: 'Decime qué mueble hay que armar.', ok: v => v.trim().length >= 2 }
  ].filter(r => r.input);
  const validar = r => {
    const ok = r.ok(r.input.value);
    const err = document.getElementById(r.input.getAttribute('aria-describedby'));
    r.input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (err) err.textContent = ok ? '' : r.msg;
    return ok;
  };
  reglas.forEach(r => {
    r.input.addEventListener('blur', () => { if (r.input.value) validar(r); });
    r.input.addEventListener('input', () => { if (r.input.getAttribute('aria-invalid') === 'true') validar(r); });
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const malos = reglas.filter(r => !validar(r));
    if (malos.length) { malos[0].input.focus(); return; }
    const btn = form.querySelector('button[type="submit"]');
    const txt = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    setTimeout(() => {
      showToast('¡Gracias! El envío de mensajes se activa al pasar la web a producción.');
      form.reset();
      reglas.forEach(r => r.input.removeAttribute('aria-invalid'));
      btn.disabled = false;
      btn.innerHTML = txt;
    }, 800);
  });
}

initWspFloat();
initNav();
initModelBarScroll();
initGuia();
initVisor();
initForm();
initReveals();
initHeroMotion();
