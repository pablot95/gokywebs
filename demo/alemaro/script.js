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

const WSP = '5491168476122';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const wspUrl = msg => `https://wa.me/${WSP}?text=${encodeURIComponent(msg)}`;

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

function initWspLinks() {
  document.querySelectorAll('a[data-wsp-msg]').forEach(a => { a.href = wspUrl(a.dataset.wspMsg); });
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
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  const trazo = hero.querySelector('.trazo--hero path');
  if (trazo) tl.fromTo(trazo, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.35);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.sello, .hero-badge'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.65);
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

const SITUACIONES = {
  internacion: {
    servicio: 'Cuidado y kinesiología',
    primero: 'Vemos cómo se mueve, qué puede hacer solo y en qué necesita ayuda durante el día.',
    sigue: 'La kinesiología trabaja la fuerza y la movilidad; la cuidadora acompaña la higiene, las comidas y la medicación indicada mientras recupera su ritmo.',
    msg: 'Hola Alemaro, les escribo porque mi familiar volvió a casa después de una internación. Quería consultar por cuidado y kinesiología.',
  },
  caida: {
    servicio: 'Kinesiología a domicilio',
    primero: 'Miramos el equilibrio, la forma de caminar y los lugares de la casa donde hay más riesgo.',
    sigue: 'Ejercicios de equilibrio y fuerza en su casa, y pautas para moverse más seguro: levantarse, ir al baño, pasar un escalón.',
    msg: 'Hola Alemaro, les escribo porque mi familiar se cayó o tiene miedo de caerse. Quería consultar por kinesiología a domicilio.',
  },
  fractura: {
    servicio: 'Kinesiología a domicilio',
    primero: 'Revisamos la indicación de su médico y cómo se mueve hoy, en su cama, su silla y su baño.',
    sigue: 'Sesiones de rehabilitación en su casa, con objetivos de a uno. Si además necesita ayuda para bañarse o vestirse, se suma el cuidado.',
    msg: 'Hola Alemaro, les escribo porque mi familiar se recupera de una fractura o una cirugía. Quería consultar por kinesiología a domicilio.',
  },
  compania: {
    servicio: 'Cuidado de la persona',
    primero: 'Conocemos su rutina: horarios, comidas, medicación y lo que le gusta hacer.',
    sigue: 'Acompañamiento con la higiene, las comidas, la medicación indicada y salidas cortas, en los días y horarios que la familia necesita.',
    msg: 'Hola Alemaro, les escribo porque mi familiar necesita compañía y ayuda en el día. Quería consultar por el cuidado de la persona.',
  },
  cama: {
    servicio: 'Cuidado y kinesiología',
    primero: 'Vemos cómo pasa el día, qué posiciones usa y qué cuidados necesita su piel y su higiene.',
    sigue: 'La cuidadora ayuda con los cambios de posición, la higiene y el confort; la kinesiología suma movilizaciones para que no pierda movimiento.',
    msg: 'Hola Alemaro, les escribo porque mi familiar pasa muchas horas en cama o en silla. Quería consultar por cuidado y kinesiología.',
  },
};

function initGuia() {
  const chips = document.querySelector('[data-guia-chips]');
  const res = document.querySelector('[data-guia-res]');
  if (!chips || !res) return;
  const servicio = res.querySelector('[data-guia-servicio]');
  const primero = res.querySelector('[data-guia-primero]');
  const sigue = res.querySelector('[data-guia-sigue]');
  const cta = res.querySelector('[data-guia-cta]');
  let timer = 0;
  const pintar = key => {
    const s = SITUACIONES[key];
    if (!s) return;
    if (servicio) servicio.textContent = s.servicio;
    if (primero) primero.textContent = s.primero;
    if (sigue) sigue.textContent = s.sigue;
    if (cta) { cta.dataset.wspMsg = s.msg; cta.href = wspUrl(s.msg); }
  };
  chips.addEventListener('click', e => {
    const btn = e.target.closest('[data-situacion]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    chips.querySelectorAll('[data-situacion]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    const key = btn.dataset.situacion;
    clearTimeout(timer);
    if (reduceMotion) { pintar(key); return; }
    res.classList.add('cambia');
    timer = setTimeout(() => {
      pintar(key);
      res.classList.remove('cambia');
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }, 220);
  });
}

function initForm() {
  const form = document.getElementById('form-consulta');
  if (!form) return;
  const nombre = form.querySelector('#f-nombre');
  const tel = form.querySelector('#f-tel');
  let mask = null;
  if (tel && typeof IMask !== 'undefined') mask = IMask(tel, { mask: '+{54} 9 00 0000-0000' });
  const marcar = (input, errId, ok) => {
    const err = document.getElementById(errId);
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (err) err.hidden = ok;
    return ok;
  };
  const okNombre = () => marcar(nombre, 'e-nombre', nombre.value.trim().length >= 2);
  const okTel = () => {
    const digitos = (mask ? mask.unmaskedValue : tel.value).replace(/\D/g, '');
    return marcar(tel, 'e-tel', digitos.length >= 12 || (!mask && digitos.length >= 10));
  };
  nombre.addEventListener('blur', () => { if (nombre.value) okNombre(); });
  tel.addEventListener('blur', () => { if (tel.value) okTel(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const a = okNombre();
    const b = okTel();
    if (!a || !b) { (a ? tel : nombre).focus(); return; }
    const btn = form.querySelector('button[type="submit"]');
    const texto = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    setTimeout(() => {
      showToast('¡Gracias! El envío de mensajes se activa al pasar la web a producción.');
      form.reset();
      if (mask) mask.updateValue();
      [nombre, tel].forEach(i => i.removeAttribute('aria-invalid'));
      btn.disabled = false;
      btn.innerHTML = texto;
    }, 800);
  });
}

initWspLinks();
initGuia();
initLeeScroll();
initReveals();
initHeroMotion();
initNav();
initWspFloat();
initModelBarScroll();
initForm();
