const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

function refrescar() {
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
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
  if (!bd) {
    bd = document.createElement('div');
    bd.className = 'nav-backdrop';
    (document.querySelector('.site-header') || document.body).appendChild(bd);
  }
  const desktopMq = window.matchMedia('(min-width: 1081px)');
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

let revealsListos = false;
function initReveals() {
  revealsListos = true;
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
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.pill'), { scale: 0.92, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.5)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.sello'), { y: 24, scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.65)
    .from(hero.querySelectorAll('.hero-chip'), { y: 14, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: 'transform,opacity' }, 0.8);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const heroImg = document.querySelector('.hero1__foto img');
  if (heroImg) {
    gsap.to(heroImg, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.hero1__foto', start: 'top top', end: 'bottom top', scrub: true } });
  }
  const pano = document.querySelector('[data-parallax]');
  if (pano) {
    gsap.fromTo(pano, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: pano.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
}

function estacionActual() {
  const mes = new Date().getMonth();
  if (mes === 11 || mes <= 1) return 'verano';
  if (mes <= 4) return 'otono';
  if (mes <= 7) return 'invierno';
  return 'primavera';
}

function initEstaciones() {
  const box = document.querySelector('[data-estaciones]');
  if (!box) return;
  const tabs = [...box.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  if (!tabs.length || panels.some(p => !p)) return;
  const activar = (i, animar, foco) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
      panels[k].classList.remove('entra');
    });
    if (animar && !reduceMotion) { void panels[i].offsetWidth; panels[i].classList.add('entra'); }
    if (foco) tabs[i].focus();
    refrescar();
  };
  const actual = estacionActual();
  tabs.forEach((t, i) => {
    if (t.dataset.estacion === actual) t.querySelector('.est-tab__ahora')?.removeAttribute('hidden');
    t.addEventListener('click', () => { if (t.getAttribute('aria-selected') !== 'true') activar(i, true, false); });
    t.addEventListener('keydown', e => {
      let j = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      activar(j, true, true);
    });
  });
  const ini = tabs.findIndex(t => t.dataset.estacion === actual);
  activar(ini < 0 ? 0 : ini, false, false);
}

function initRail() {
  const vp = document.querySelector('[data-rail]');
  if (!vp) return;
  const prev = document.querySelector('[data-rail-prev]');
  const next = document.querySelector('[data-rail-next]');
  const paso = () => {
    const li = vp.querySelector('li');
    const gap = parseFloat(getComputedStyle(vp).columnGap) || 16;
    return (li ? li.getBoundingClientRect().width : 260) + gap;
  };
  const mover = dir => vp.scrollBy({ left: dir * paso(), behavior: reduceMotion ? 'auto' : 'smooth' });
  prev?.addEventListener('click', () => mover(-1));
  next?.addEventListener('click', () => mover(1));
  const estado = () => {
    const max = vp.scrollWidth - vp.clientWidth - 2;
    if (prev) prev.disabled = vp.scrollLeft <= 2;
    if (next) next.disabled = vp.scrollLeft >= max;
  };
  vp.addEventListener('scroll', estado, { passive: true });
  window.addEventListener('resize', estado, { passive: true });
  estado();
  let x0 = 0;
  let s0 = 0;
  let apretado = false;
  let movio = false;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    x0 = e.clientX; s0 = vp.scrollLeft; apretado = true; movio = false;
  });
  window.addEventListener('pointermove', e => {
    if (!apretado) return;
    const dx = e.clientX - x0;
    if (!movio && Math.abs(dx) > 6) { movio = true; vp.classList.add('arrastrando'); }
    if (movio) vp.scrollLeft = s0 - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!apretado) return;
    apretado = false;
    if (movio) {
      const p = paso();
      const destino = Math.round(vp.scrollLeft / p) * p;
      vp.classList.remove('arrastrando');
      vp.scrollTo({ left: destino, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  });
  vp.addEventListener('click', e => {
    if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; }
  }, true);
}

function initPreguntas() {
  document.querySelectorAll('.preg__item').forEach(d => d.addEventListener('toggle', refrescar));
}

function initForm() {
  const f = document.getElementById('form-consulta');
  if (!f) return;
  const reglas = [
    ['nombre', v => v.trim().length >= 2, 'Escribí tu nombre'],
    ['barrio', v => v.trim().length >= 2, 'Contanos tu barrio o zona'],
    ['trabajo', v => v !== '', 'Elegí qué necesita tu jardín'],
  ];
  const marcar = (el, msg) => {
    const err = document.getElementById(`${el.id}-error`);
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (err) err.textContent = msg || '';
  };
  reglas.forEach(([n, ok]) => {
    const el = f.elements[n];
    if (!el) return;
    const limpiar = () => { if (el.getAttribute('aria-invalid') === 'true' && ok(el.value)) marcar(el, ''); };
    el.addEventListener('input', limpiar);
    el.addEventListener('change', limpiar);
  });
  f.addEventListener('submit', e => {
    e.preventDefault();
    let primero = null;
    reglas.forEach(([n, ok, msg]) => {
      const el = f.elements[n];
      if (!el) return;
      const bien = ok(el.value);
      marcar(el, bien ? '' : msg);
      if (!bien && !primero) primero = el;
    });
    if (primero) { primero.focus(); return; }
    const btn = f.querySelector('button[type="submit"]');
    const texto = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    setTimeout(() => {
      showToast('¡Gracias! El envío de mensajes se activa al pasar la web a producción.');
      f.reset();
      btn.disabled = false;
      btn.textContent = texto;
    }, 800);
  });
}

initEstaciones();
initRail();
initPreguntas();
initForm();
initReveals();
initNav();
initWspFloat();
initModelBarScroll();
initHeroMotion();
initParallax();
