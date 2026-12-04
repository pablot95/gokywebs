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
  if (img) tl.from(img, { scale: 1.09, duration: 1.8 }, 0);
  const cartel = hero.querySelector('.cartel');
  if (cartel) tl.from(cartel, { y: 36, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.05);
  const postes = hero.querySelectorAll('.cartel__postes span');
  if (postes.length) tl.from(postes, { scaleY: 0, transformOrigin: '50% 0', duration: 1, stagger: 0.08, clearProps: 'transform' }, 0.35);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.58)
    .from(hero.querySelectorAll('.cartel__ficha__fila'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .from(hero.querySelectorAll('.punto span'), { scale: 0.92, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.7)
    .from(hero.querySelectorAll('.hero1__leyenda li, .leyenda__tit'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.75)
    .from(hero.querySelectorAll('.hero1__cota'), { scaleY: 0, transformOrigin: '50% 0', duration: 1.1, clearProps: 'transform' }, 0.6);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const heroImg = document.querySelector('.hero [data-hero-img]');
  if (heroImg) {
    gsap.to(heroImg, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
}

function initPuntos() {
  const hero = document.querySelector('.hero--m1');
  if (!hero) return;
  const todos = [...hero.querySelectorAll('[data-punto]')];
  const marcar = id => todos.forEach(el => el.classList.toggle('activo', el.dataset.punto === id));
  todos.forEach(el => {
    el.addEventListener('mouseenter', () => marcar(el.dataset.punto));
    el.addEventListener('focus', () => marcar(el.dataset.punto));
    el.addEventListener('mouseleave', () => marcar(''));
    el.addEventListener('blur', () => marcar(''));
  });
}

function initTabs(raiz, claseEntra) {
  if (!raiz) return null;
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  if (!tabs.length) return null;
  const activar = (tab, foco) => {
    tabs.forEach(t => {
      const sel = t === tab;
      t.setAttribute('aria-selected', sel ? 'true' : 'false');
      t.tabIndex = sel ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      if (sel) {
        panel.hidden = false;
        if (!reduceMotion) {
          panel.classList.remove(claseEntra);
          void panel.offsetWidth;
          panel.classList.add(claseEntra);
        }
      } else {
        panel.hidden = true;
        panel.classList.remove(claseEntra);
      }
    });
    if (foco) tab.focus();
    refrescar();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activar(tab, false));
    tab.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j === null) return;
      e.preventDefault();
      activar(tabs[j], true);
    });
  });
  return activar;
}

function initTrabajosTabs() {
  const raiz = document.querySelector('[data-tabs]');
  const activar = initTabs(raiz, 'entra');
  if (!activar) return;
  const ir = hash => {
    const destino = hash && document.getElementById(hash.slice(1));
    const panel = destino?.closest('[role="tabpanel"]');
    if (!panel) return false;
    const tab = raiz.querySelector(`[aria-controls="${panel.id}"]`);
    if (tab) activar(tab, false);
    raiz.scrollIntoView({ block: 'start' });
    return true;
  };
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      if (ir(a.getAttribute('href'))) e.preventDefault();
    });
  });
  if (location.hash) ir(location.hash);
}

function initGuia() {
  initTabs(document.querySelector('[data-guia]'), 'entra');
}

function initForm() {
  const f = document.getElementById('form-consulta');
  if (!f) return;
  const reglas = [
    ['nombre', v => v.trim().length >= 2, 'Escribí tu nombre'],
    ['tel', v => v.replace(/\D/g, '').length >= 8, 'Dejanos un WhatsApp para responderte'],
    ['trabajo', v => v !== '', 'Elegí qué trabajo necesitás'],
    ['barrio', v => v.trim().length >= 2, 'Contanos tu barrio o localidad'],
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

initTrabajosTabs();
initGuia();
initPuntos();
initForm();
initReveals();
initNav();
initWspFloat();
initModelBarScroll();
initHeroMotion();
initParallax();
