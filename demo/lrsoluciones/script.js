const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let revealsListos = false;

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

function refrescarScroll() {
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
      if (r.bottom > 0 && r.top < window.innerHeight && (r.width || r.height)) { entrar(el, n++); io.unobserve(el); }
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

function initDestello(tl, en) {
  const lineas = document.querySelectorAll('.hero .destello line');
  const puntos = document.querySelectorAll('.hero .destello circle');
  if (!lineas.length) return;
  lineas.forEach(l => {
    const largo = Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value);
    l.style.strokeDasharray = `${largo}`;
    l.style.strokeDashoffset = `${largo}`;
  });
  tl.to(lineas, { strokeDashoffset: 0, duration: 1.1, ease: 'expo.out', stagger: { each: 0.025, from: 'random' } }, en);
  tl.from(puntos, { opacity: 0, scale: 0, transformOrigin: '50% 50%', duration: 0.6, stagger: 0.06 }, en + 0.5);
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  hero.querySelectorAll('[data-hero-img]').forEach((img, i) => tl.from(img, { scale: 1.1, duration: 1.8 }, i * 0.12));
  tl.from(hero.querySelectorAll('.hero__logo'), { opacity: 0, scale: 0.94, duration: 1.1, clearProps: 'transform,opacity' }, 0.05);
  initDestello(tl, 0.15);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.25)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.hero__indice li'), { x: 32, opacity: 0, duration: 1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hero__organismos p, .hero__organismos li'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: 'transform,opacity' }, 0.75)
    .from(hero.querySelectorAll('.hero__foto figcaption'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.8)
    .from(hero.querySelectorAll('.hero__folio'), { scale: 0.92, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.9);
}

function normalizar(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}

let tabsApi = null;

function initTabs() {
  const lista = document.querySelector('.areas__tabs');
  if (!lista) return;
  const tabs = [...lista.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  panels.forEach((p, i) => {
    if (!p) return;
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', tabs[i].id);
    p.tabIndex = -1;
  });
  let activo = 0;
  const mostrar = (i, foco) => {
    activo = i;
    tabs.forEach((t, k) => {
      const sel = k === i;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      if (panels[k]) panels[k].hidden = !sel;
    });
    if (foco) tabs[i].focus();
    revelarNuevos(panels[i]);
    refrescarScroll();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      if (buscadorApi) buscadorApi.limpiar(false);
      mostrar(i, false);
      const r = tabs[i].getBoundingClientRect();
      if (window.innerWidth <= 900) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      else if (r.top < 0) document.getElementById('areas')?.scrollIntoView();
    });
    t.addEventListener('keydown', e => {
      const mapa = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let n = null;
      if (e.key in mapa) n = (i + mapa[e.key] + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault();
      if (buscadorApi) buscadorApi.limpiar(false);
      mostrar(n, true);
    });
  });
  mostrar(0, false);
  tabsApi = {
    restaurar: () => mostrar(activo, false),
    irA: id => { const i = panels.findIndex(p => p && p.id === id); if (i >= 0) mostrar(i, false); }
  };
}

function initLinksArea() {
  document.querySelectorAll('a[href^="#area-"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href').slice(1);
      const destino = document.getElementById(id);
      if (!destino) return;
      if (tabsApi) {
        e.preventDefault();
        if (buscadorApi) buscadorApi.limpiar(false);
        tabsApi.irA(id);
        document.getElementById('areas')?.scrollIntoView();
        window.history.replaceState(null, '', '#' + id);
      }
    });
  });
  if (tabsApi && location.hash.startsWith('#area-')) tabsApi.irA(location.hash.slice(1));
}

let buscadorApi = null;

function initBuscador() {
  const input = document.getElementById('buscarTramite');
  const seccion = document.getElementById('areas');
  if (!input || !seccion) return;
  const estado = document.getElementById('buscadorEstado');
  const vacio = document.getElementById('areasVacio');
  const vacioWsp = document.getElementById('vacioWsp');
  const areas = [...seccion.querySelectorAll('.area')];
  const datos = areas.map(area => ({
    area,
    items: [...area.querySelectorAll('.tramite')].map(li => ({ li, texto: li.textContent, hay: normalizar(li.textContent + ' ' + (li.dataset.k || '')) }))
  }));
  const baseWsp = vacioWsp?.getAttribute('href') || '';
  let timer = 0;

  const pintar = (q) => {
    const tokens = normalizar(q).split(' ').filter(Boolean);
    let total = 0;
    datos.forEach(({ area, items }) => {
      let n = 0;
      items.forEach(({ li, texto, hay }) => {
        const ok = !tokens.length || tokens.every(t => hay.includes(t));
        li.hidden = !ok;
        li.textContent = texto;
        if (ok && tokens.length) {
          const norm = normalizar(texto);
          const t = tokens.find(tk => norm.includes(tk));
          if (t) {
            const i = norm.indexOf(t);
            li.innerHTML = esc(texto.slice(0, i)) + '<mark>' + esc(texto.slice(i, i + t.length)) + '</mark>' + esc(texto.slice(i + t.length));
          }
        }
        if (ok) n++;
      });
      total += n;
      if (tokens.length) area.hidden = n === 0;
    });
    if (!tokens.length) {
      seccion.classList.remove('is-buscando');
      if (tabsApi) tabsApi.restaurar(); else areas.forEach(a => { a.hidden = false; });
      estado.textContent = '';
      vacio.hidden = true;
    } else {
      seccion.classList.add('is-buscando');
      estado.textContent = total ? `${total} ${total === 1 ? 'trámite coincide' : 'trámites coinciden'} con «${q.trim()}»` : `Ningún trámite de la lista coincide con «${q.trim()}»`;
      vacio.hidden = total > 0;
      if (vacioWsp && !total) vacioWsp.setAttribute('href', baseWsp.replace(/\.$/, '') + encodeURIComponent(': ' + q.trim()));
    }
    revelarNuevos(seccion);
    refrescarScroll();
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => pintar(input.value), 140);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape' && input.value) { input.value = ''; pintar(''); }
  });
  input.addEventListener('search', () => pintar(input.value));
  buscadorApi = {
    limpiar: (repintar = true) => {
      if (!input.value && !seccion.classList.contains('is-buscando')) return;
      input.value = '';
      datos.forEach(({ items }) => items.forEach(({ li, texto }) => { li.hidden = false; li.textContent = texto; }));
      areas.forEach(a => { a.hidden = false; });
      seccion.classList.remove('is-buscando');
      estado.textContent = '';
      vacio.hidden = true;
      if (repintar && tabsApi) tabsApi.restaurar();
    }
  };
}

function initIndiceFondos() {
  const indice = document.querySelector('.hero__indice');
  const fondos = [...document.querySelectorAll('.hero__fondo')];
  if (!indice || !fondos.length) return;
  const links = [...indice.querySelectorAll('a[data-fondo]')];
  const poner = n => {
    fondos.forEach(f => f.classList.toggle('is-on', f.dataset.fondo === String(n)));
    links.forEach(a => a.classList.toggle('is-on', a.dataset.fondo === String(n)));
  };
  links.forEach(a => {
    a.addEventListener('mouseenter', () => poner(a.dataset.fondo));
    a.addEventListener('focus', () => poner(a.dataset.fondo));
  });
  indice.addEventListener('mouseleave', () => poner(0));
  indice.addEventListener('focusout', e => { if (!indice.contains(e.relatedTarget)) poner(0); });
}

function initForm() {
  const form = document.getElementById('formContacto');
  if (!form) return;
  const tel = document.getElementById('fTel');
  let mascara = null;
  if (tel && typeof IMask !== 'undefined') {
    mascara = IMask(tel, { mask: [
      { mask: '+{54} 9 (00) 0000-0000' },
      { mask: '+{54} 9 (000) 000-0000' },
      { mask: '+{54} 9 (0000) 00-0000' }
    ] });
  }
  const reglas = [
    { el: document.getElementById('fNombre'), err: document.getElementById('fNombreError'), ok: v => v.trim().length >= 3, msg: 'Contame tu nombre para saber a quién responder.' },
    { el: tel, err: document.getElementById('fTelError'), ok: v => (mascara ? mascara.unmaskedValue : v.replace(/\D/g, '')).length >= 12, msg: 'Revisá el número: con código de área, sin 0 ni 15.' },
    { el: document.getElementById('fMensaje'), err: document.getElementById('fMensajeError'), ok: v => v.trim().length >= 8, msg: 'Contame en una línea qué trámite necesitás.' }
  ];
  const validar = r => {
    if (!r.el) return true;
    const bien = r.ok(r.el.value);
    r.el.setAttribute('aria-invalid', bien ? 'false' : 'true');
    if (r.err) {
      r.err.textContent = bien ? '' : r.msg;
      if (bien) r.el.removeAttribute('aria-describedby'); else r.el.setAttribute('aria-describedby', r.err.id);
    }
    return bien;
  };
  reglas.forEach(r => r.el?.addEventListener('blur', () => { if (r.el.value) validar(r); }));
  reglas.forEach(r => r.el?.addEventListener('input', () => { if (r.el.getAttribute('aria-invalid') === 'true') validar(r); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const resultados = reglas.map(validar);
    const primero = reglas.find((r, i) => !resultados[i]);
    if (primero) { primero.el.focus(); return; }
    const btn = form.querySelector('.form__enviar');
    const txt = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    setTimeout(() => {
      showToast('¡Gracias! El envío de mensajes se activa al pasar la web a producción.');
      form.reset();
      if (mascara) mascara.updateValue();
      reglas.forEach(r => r.el?.removeAttribute('aria-invalid'));
      btn.disabled = false;
      btn.textContent = txt;
    }, 800);
  });
}

initTabs();
initBuscador();
initLinksArea();
initReveals();
initNav();
initWspFloat();
initModelBarScroll();
initHeroMotion();
initIndiceFondos();
initForm();
