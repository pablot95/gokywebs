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

const WSP = '5493413645222';
const wspUrl = msg => `https://wa.me/${WSP}?text=${encodeURIComponent(msg)}`;
const refrescar = () => { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); };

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

function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll('[data-animate]:not(.in)')].filter(el => el.getClientRects().length);
  if (!nuevos.length) return;
  if (reduceMotion) { nuevos.forEach(el => el.classList.add('in')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => nuevos.forEach((el, i) => {
    const d = Math.min(i * 0.06, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  })));
}

function initHeroMotion() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const estela = hero.querySelector('.estela');
  if (reduceMotion || typeof gsap === 'undefined') { estela?.classList.add('in'); return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.sello'), { scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.25)
    .from(hero.querySelectorAll('.hero-kicker span'), { y: 20, opacity: 0, duration: 0.9 }, 0.45)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.55)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.65);
  const trazo = estela?.querySelector('path');
  if (trazo) tl.fromTo(trazo, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 0.6);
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
      trigger: el, start: 'top 85%', end: 'bottom 50%', scrub: .4, invalidateOnRefresh: true,
      onUpdate: self => {
        const hasta = self.progress * ws.length;
        ws.forEach((w, i) => w.classList.toggle('on', i < hasta));
      },
    });
  });
}

function initTabs() {
  const lista = document.querySelector('[role="tablist"]');
  if (!lista) return;
  const tabs = [...lista.querySelectorAll('[role="tab"]')];
  const elegir = (tab, foco) => {
    tabs.forEach(t => {
      const activo = t === tab;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      if (activo && panel.hidden) {
        panel.hidden = false;
        panel.classList.remove('cambia');
        void panel.offsetWidth;
        panel.classList.add('cambia');
      } else if (!activo) {
        panel.hidden = true;
      }
    });
    if (foco) tab.focus();
    refrescar();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => elegir(tab, false));
    tab.addEventListener('keydown', e => {
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      elegir(tabs[j], true);
    });
  });
  document.querySelectorAll('[data-tab-go]').forEach(a => {
    a.addEventListener('click', () => {
      const tab = document.getElementById(`t-${a.dataset.tabGo}`);
      if (tab) elegir(tab, false);
    });
  });
}

function initFiltro() {
  const grupo = document.querySelector('.filtros');
  const muro = document.querySelector('.muro');
  if (!grupo || !muro) return;
  const items = [...muro.querySelectorAll('.trabajo')];
  grupo.addEventListener('click', e => {
    const btn = e.target.closest('[data-filtro]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    grupo.querySelectorAll('[data-filtro]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    const f = btn.dataset.filtro;
    items.forEach(li => {
      const ve = f === 'todo' || li.dataset.cat === f;
      li.hidden = !ve;
      if (ve) {
        const inn = li.querySelector('[data-animate]');
        if (inn && !reduceMotion) {
          inn.classList.remove('in');
          inn.style.opacity = '0';
          inn.style.transform = 'translateY(44px)';
        }
      }
    });
    muro.classList.toggle('filtrado', f !== 'todo');
    revelarNuevos(muro);
    refrescar();
  });
}

function initVisor() {
  const visor = document.getElementById('visor');
  const datos = window.FENIX_TRABAJOS;
  if (!visor || !Array.isArray(datos) || !datos.length) return;
  const img = visor.querySelector('[data-visor-img]');
  const tag = visor.querySelector('[data-visor-tag]');
  const titulo = visor.querySelector('[data-visor-titulo]');
  const desc = visor.querySelector('[data-visor-desc]');
  const cta = visor.querySelector('[data-visor-cta]');
  const cuenta = visor.querySelector('[data-visor-cuenta]');
  const btnCerrar = visor.querySelector('[data-visor-cerrar]');
  let actual = 0;
  let volver = null;
  const visibles = () => [...document.querySelectorAll('[data-visor]')].filter(b => !b.closest('[hidden]')).map(b => Number(b.dataset.visor));
  const pintar = i => {
    const t = datos[i];
    if (!t) return;
    actual = i;
    img.src = `images/${t.img}`;
    img.width = t.w;
    img.height = t.h;
    img.alt = t.alt;
    tag.textContent = t.tag;
    titulo.textContent = t.titulo;
    desc.textContent = t.desc;
    cta.href = wspUrl(`Hola Fénix, vi el trabajo «${t.titulo}» en la web y quiero algo así.`);
    const lista = visibles();
    cuenta.textContent = `${lista.indexOf(i) + 1} de ${lista.length}`;
    visor.classList.remove('cambia');
    void visor.offsetWidth;
    visor.classList.add('cambia');
  };
  const mover = paso => {
    const lista = visibles();
    const pos = lista.indexOf(actual);
    pintar(lista[(pos + paso + lista.length) % lista.length]);
  };
  const abrir = (i, origen) => {
    volver = origen;
    pintar(i);
    visor.hidden = false;
    document.body.classList.add('no-scroll');
    btnCerrar.focus();
  };
  const cerrar = () => {
    visor.hidden = true;
    document.body.classList.remove('no-scroll');
    volver?.focus();
  };
  document.querySelectorAll('[data-visor]').forEach(b => b.addEventListener('click', () => abrir(Number(b.dataset.visor), b)));
  btnCerrar.addEventListener('click', cerrar);
  visor.querySelector('[data-visor-prev]')?.addEventListener('click', () => mover(-1));
  visor.querySelector('[data-visor-next]')?.addEventListener('click', () => mover(1));
  visor.addEventListener('click', e => { if (e.target === visor) cerrar(); });
  document.addEventListener('keydown', e => {
    if (visor.hidden) return;
    if (e.key === 'Escape') { cerrar(); return; }
    if (e.key === 'ArrowRight') { mover(1); return; }
    if (e.key === 'ArrowLeft') { mover(-1); return; }
    if (e.key === 'Tab') {
      const f = [...visor.querySelectorAll('a[href], button:not([disabled])')].filter(el => el.getClientRects().length);
      if (!f.length) return;
      const primero = f[0];
      const ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    }
  });
}

initLeeScroll();
initReveals();
initHeroMotion();
initNav();
initTabs();
initFiltro();
initVisor();
initWspFloat();
initModelBarScroll();
