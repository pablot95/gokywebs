document.documentElement.classList.add('js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA = '5492604572831';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
  const fotos = hero.querySelectorAll('.escuadra__foto img, .dupla img');
  if (fotos.length) tl.from(fotos, { scale: 1.1, duration: 1.8, stagger: 0.12 }, 0);
  tl.from(hero.querySelectorAll('.regla--v'), { scaleY: 0, duration: 1.3, ease: 'power3.inOut', clearProps: 'transform' }, 0.15)
    .from(hero.querySelectorAll('.regla--h'), { scaleX: 0, duration: 1.3, ease: 'power3.inOut', clearProps: 'transform' }, 0.35)
    .from(hero.querySelectorAll('.dupla__junta'), { opacity: 0, duration: 1, clearProps: 'opacity' }, 0.3)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.hero__logo'), { scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.65)
    .from(hero.querySelectorAll('.dupla__tag'), { y: 12, opacity: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.75);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const fotos = hero.querySelectorAll('.escuadra__pie img, .dupla img');
  fotos.forEach(img => {
    gsap.to(img, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });
}

function initVisor() {
  const visor = document.getElementById('visor');
  const btns = [...document.querySelectorAll('.trabajo__btn')];
  if (!visor || !btns.length) return;
  const img = visor.querySelector('.visor__img');
  const tit = visor.querySelector('.visor__pie strong');
  const sub = visor.querySelector('.visor__pie span');
  const wsp = visor.querySelector('.visor__wsp');
  const cerrar = visor.querySelector('.visor__cerrar');
  const prev = visor.querySelector('[data-visor="prev"]');
  const next = visor.querySelector('[data-visor="next"]');
  const items = btns.map(b => {
    const im = b.querySelector('img');
    return { src: im?.getAttribute('src') || '', w: im?.getAttribute('width') || '', h: im?.getAttribute('height') || '', alt: im?.alt || '', t: b.dataset.titulo || '', s: b.dataset.sub || '' };
  });
  let i = 0;
  let origen = null;
  const mostrar = k => {
    i = (k + items.length) % items.length;
    const it = items[i];
    img.src = it.src; img.alt = it.alt;
    if (it.w) img.width = +it.w;
    if (it.h) img.height = +it.h;
    tit.textContent = it.t; sub.textContent = it.s;
    if (wsp) wsp.href = waLink(`Hola Amoblamientos David! Vi la foto «${it.t}» en la web y quiero algo así a medida.`);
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
      const f = [...visor.querySelectorAll('a[href], button')];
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
    { input: form.querySelector('#fNombre'), msg: 'Contanos tu nombre así sabemos a quién le escribimos.', ok: v => v.trim().length >= 2 },
    { input: form.querySelector('#fTel'), msg: 'Pasanos un WhatsApp con código de área, por ejemplo 260 456-7890.', ok: v => v.replace(/\D/g, '').length >= 8 },
    { input: form.querySelector('#fMueble'), msg: 'Elegí qué mueble necesitás, o «Otro».', ok: v => v.trim().length > 0 }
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
    r.input.addEventListener('change', () => { if (r.input.getAttribute('aria-invalid') === 'true') validar(r); });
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
initVisor();
initForm();
initReveals();
initHeroMotion();
initParallax();
