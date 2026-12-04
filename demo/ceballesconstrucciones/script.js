const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA = '5492665132260';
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

let revealsListos = false;
function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll('[data-animate]:not(.in)')];
  if (!nuevos.length) return;
  if (reduceMotion) { nuevos.forEach(el => el.classList.add('in')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => nuevos.forEach((el, i) => {
    const d = Math.min(i * 0.06, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  })));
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
  if (hero.classList.contains('hero--cuadra')) {
    tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.05)
      .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(8px)', duration: 1.1, clearProps: 'filter' }, 0.12)
      .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.35)
      .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.45)
      .from(hero.querySelectorAll('.cuadra__linea'), { scaleX: 0, duration: 1.2, ease: 'power3.inOut', clearProps: 'transform' }, 0.2)
      .fromTo(hero.querySelectorAll('.lote__foto, .lote__vacio'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, stagger: 0.1, ease: 'power3.out', clearProps: 'clipPath' }, 0.4)
      .from(hero.querySelectorAll('.lote__foto img'), { scale: 1.14, duration: 1.7, stagger: 0.1, clearProps: 'transform' }, 0.4)
      .from(hero.querySelectorAll('.lote__rotulo, .cuadra__pista'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.8);
    return;
  }
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero__marca'), { y: 18, opacity: 0, duration: 0.9 }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.hero__llave-t, .hero__llave li, .hero__tipos'), { x: 24, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: 'transform,opacity' }, 0.65);
  if (img && typeof ScrollTrigger !== 'undefined') {
    gsap.to(img, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }
}

function initTabs() {
  const tabs = [...document.querySelectorAll('.tab[role="tab"]')];
  if (!tabs.length) return;
  const elegir = (tab, foco) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (foco) tab.focus();
    revelarNuevos(document.getElementById(tab.getAttribute('aria-controls')));
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => elegir(tab, false));
    tab.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j === null) return;
      e.preventDefault();
      elegir(tabs[j], true);
    });
  });
  document.querySelectorAll('[data-tab-ir]').forEach(a => a.addEventListener('click', () => {
    const tab = tabs.find(t => t.dataset.tab === a.dataset.tabIr);
    if (tab) elegir(tab, false);
  }));
}

function initMant() {
  const visor = document.getElementById('mantVisor');
  const btns = [...document.querySelectorAll('.mant__item')];
  if (!visor || !btns.length) return;
  const img = visor.querySelector('img');
  const cap = document.getElementById('mantCap');
  let actual = btns.find(b => b.getAttribute('aria-pressed') === 'true') || btns[0];
  let timer = 0;
  const pintar = b => {
    img.src = b.dataset.src;
    img.alt = b.dataset.alt || '';
    img.style.objectPosition = b.dataset.pos || '';
    if (cap) cap.textContent = b.querySelector('strong')?.textContent || '';
  };
  const elegir = b => {
    if (b === actual) return;
    actual = b;
    btns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    clearTimeout(timer);
    if (reduceMotion) { pintar(b); return; }
    img.classList.add('cambiando');
    timer = setTimeout(() => {
      pintar(b);
      const listo = () => img.classList.remove('cambiando');
      if (img.complete) requestAnimationFrame(listo); else { img.addEventListener('load', listo, { once: true }); setTimeout(listo, 600); }
    }, 200);
  };
  const fino = window.matchMedia('(hover: hover) and (pointer: fine)');
  btns.forEach(b => {
    b.addEventListener('click', () => elegir(b));
    b.addEventListener('focus', () => elegir(b));
    b.addEventListener('mouseenter', () => { if (fino.matches) elegir(b); });
  });
  btns.forEach(b => { const p = new window.Image(); p.src = b.dataset.src; });
}

const OBRAS = {
  casa: { art: 'una casa', titulo: 'Una casa', si: ['convencional', 'metalurgica', 'steel'], nota: 'Las casas las hacemos en los tres sistemas: elegí uno o dejá que te asesoremos.' },
  departamentos: { art: 'departamentos', titulo: 'Departamentos', si: ['convencional'], nota: 'Los departamentos los hacemos en sistema convencional.' },
  edificio: { art: 'un edificio', titulo: 'Un edificio', si: ['convencional'], nota: 'Los edificios los hacemos en sistema convencional.' },
  galpon: { art: 'un galpón', titulo: 'Un galpón', si: ['convencional', 'metalurgica'], nota: 'Los galpones los hacemos en sistema convencional o con estructura metálica.' },
  cochera: { art: 'una cochera', titulo: 'Una cochera', si: ['metalurgica'], nota: 'Las cocheras las hacemos con estructura metálica.' }
};
const SIS = {
  convencional: { en: 'en sistema convencional', nombre: 'el sistema convencional', lista: 'sistema convencional' },
  metalurgica: { en: 'en construcción metalúrgica', nombre: 'la construcción metalúrgica', lista: 'construcción metalúrgica' },
  steel: { en: 'en steel framing', nombre: 'el steel framing', lista: 'steel framing' }
};
const unir = arr => arr.length > 1 ? `${arr.slice(0, -1).join(', ')} o ${arr[arr.length - 1]}` : arr[0];

function initObra() {
  const sec = document.getElementById('tu-obra');
  if (!sec) return;
  const titulo = document.getElementById('obraTitulo');
  const nota = document.getElementById('obraNota');
  const cta = document.getElementById('obraCta');
  const msgEl = document.getElementById('obraMsg');
  const m2 = document.getElementById('obraM2');
  const sisOpts = [...sec.querySelectorAll('.opt--sis')];
  let primera = true;
  const leer = () => {
    const tipo = sec.querySelector('input[name="obra-tipo"]:checked')?.value || 'casa';
    const sis = sec.querySelector('input[name="obra-sis"]:checked')?.value || 'asesor';
    const n = parseInt((m2?.value || '').replace(/\D/g, ''), 10);
    return { tipo, sis, n: n > 0 && n <= 100000 ? n : 0 };
  };
  const pintar = () => {
    const { tipo, sis, n } = leer();
    const o = OBRAS[tipo] || OBRAS.casa;
    sisOpts.forEach(op => {
      const k = op.dataset.sis;
      if (k === 'asesor') return;
      const ok = o.si.includes(k);
      op.classList.toggle('es-consulta', !ok);
      const est = op.querySelector('.opt__estado');
      if (est) est.textContent = ok ? 'Lo hacemos' : 'A consultar';
    });
    const sup = n ? `, de unos ${n.toLocaleString('es-AR')} m²` : '';
    let t, nt, msg;
    if (sis === 'asesor' || !SIS[sis]) {
      t = `${o.titulo}, con el sistema que nos recomienden`;
      nt = o.nota;
      msg = `Hola! Quiero construir ${o.art}${sup} y que me asesoren sobre el sistema. Les paso la ubicación y lo que tengo (plano, medidas o fotos).`;
    } else if (o.si.includes(sis)) {
      t = `${o.titulo}, ${SIS[sis].en}`;
      nt = o.nota;
      msg = `Hola! Quiero construir ${o.art} ${SIS[sis].en}${sup}. Les paso la ubicación y lo que tengo (plano, medidas o fotos).`;
    } else {
      t = `${o.titulo} ${SIS[sis].en}: lo consultamos`;
      nt = `Para ${o.art} solemos trabajar con ${unir(o.si.map(k => SIS[k].lista))}. Igual consultanos por ${SIS[sis].nombre}.`;
      msg = `Hola! Quiero construir ${o.art}${sup} y me interesa ${SIS[sis].nombre}: se puede hacer? Les paso la ubicación y lo que tengo.`;
    }
    if (n) t += ` · ${n.toLocaleString('es-AR')} m²`;
    cta.href = waLink(msg);
    msgEl.textContent = msg;
    if (primera || reduceMotion || titulo.textContent === t) {
      titulo.textContent = t; nota.textContent = nt; primera = false;
      return;
    }
    titulo.classList.add('cambiando'); nota.classList.add('cambiando');
    setTimeout(() => {
      titulo.textContent = t; nota.textContent = nt;
      titulo.classList.remove('cambiando'); nota.classList.remove('cambiando');
    }, 200);
  };
  sec.addEventListener('change', pintar);
  m2?.addEventListener('input', pintar);
  pintar();
}

function initForm() {
  const form = document.getElementById('formContacto');
  if (!form) return;
  const reglas = [
    { input: form.querySelector('#fNombre'), msg: 'Contanos tu nombre así sabemos a quién escribirle.', ok: v => v.trim().length >= 2 },
    { input: form.querySelector('#fTel'), msg: 'Pasanos un WhatsApp con código de área, por ejemplo 266 555-1234.', ok: v => v.replace(/\D/g, '').length >= 8 },
    { input: form.querySelector('#fObra'), msg: 'Contanos qué querés construir o reparar.', ok: v => v.trim().length >= 3 }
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
initTabs();
initMant();
initObra();
initForm();
initReveals();
initHeroMotion();
