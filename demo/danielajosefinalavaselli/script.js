const reduceMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dragstart', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (
    k === 'f12' ||
    (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) ||
    (e.ctrlKey && k === 'u')
  ) {
    e.preventDefault();
  }
});

function showToast(msg) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'toast-wrap';
    wrap.setAttribute('aria-live', 'polite');
    document.body.appendChild(wrap);
  }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

function initWspFloat() {
  const btn = document.getElementById('wsp-float');
  if (!btn) return;
  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY > 600) btn.classList.add('visible');
    },
    { passive: true },
  );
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
  const desktopMq = window.matchMedia('(min-width: 769px)');
  const close = () => {
    nav.classList.remove('open');
    bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open');
    bd.classList.add('open');
    nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () =>
    nav.classList.contains('open') ? close() : open(),
  );
  closeBtn?.addEventListener('click', () => {
    close();
    toggle.focus();
  });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      close();
      toggle.focus();
    }
  });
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
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(
      () => {
        el.style.transitionDelay = '';
      },
      (d + 1.2) * 1000,
    );
  };
  const io = new IntersectionObserver(
    (entries) => {
      let n = 0;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entrar(entry.target, n++);
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: '0px 0px -7% 0px' },
  );
  items.forEach((el) => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        entrar(el, n++);
        io.unobserve(el);
      } else pending++;
    });
    if (!pending) {
      window.removeEventListener('scroll', queueSweep);
      window.removeEventListener('resize', queueSweep);
    }
  };
  const queueSweep = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(sweep);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener('load', queueSweep);
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep, { passive: true });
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
    showTimer = setTimeout(
      () => bar.classList.remove('gw-modelos--scrolling'),
      120,
    );
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const mark = hero.querySelector('.hero-signature');
  if (mark)
    gsap.from(mark, {
      rotation: 2,
      duration: 1.2,
      ease: 'power2.out',
      clearProps: 'transform',
    });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll('.hero-eyebrow'),
    { y: 18, opacity: 0, duration: 0.9 },
    0.1,
  )
    .from(
      hero.querySelectorAll('h1'),
      {
        y: 40,
        opacity: 0,
        filter: 'blur(10px)',
        duration: 1.2,
        clearProps: 'filter',
      },
      0.2,
    )
    .from(
      hero.querySelectorAll('.hero-lead'),
      { y: 26, opacity: 0, duration: 1 },
      0.45,
    )
    .from(
      hero.querySelectorAll('.hero-ctas .btn'),
      {
        y: 22,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        clearProps: 'transform,opacity',
      },
      0.6,
    )
    .from(
      hero.querySelectorAll('.sello, .hero-badge'),
      {
        scale: 0.92,
        opacity: 0,
        duration: 1.1,
        stagger: 0.1,
        clearProps: 'transform,opacity',
      },
      0.65,
    );
}

function initForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;
  const phone = form.querySelector('#phone');
  if (typeof IMask !== 'undefined') IMask(phone, { mask: '000000000000000' });
  const fields = ['name', 'phone', 'topic'];
  const validate = (id) => {
    const input = form.querySelector(`#${id}`);
    const valid =
      id === 'phone'
        ? /^\d{10,15}$/.test(input.value.replace(/\D/g, ''))
        : input.value.trim().length >= (id === 'name' ? 2 : 1);
    input.setAttribute('aria-invalid', String(!valid));
    form.querySelector(`#${id}-error`).hidden = valid;
    return valid;
  };
  fields.forEach((id) =>
    form.querySelector(`#${id}`).addEventListener('input', () => {
      if (form.querySelector(`#${id}`).hasAttribute('aria-invalid'))
        validate(id);
    }),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = fields.filter((id) => !validate(id));
    if (invalid.length) {
      form.querySelector(`#${invalid[0]}`).focus();
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Enviando…';
    setTimeout(() => {
      showToast(
        '¡Gracias! El envío de mensajes se activa al pasar la web a producción.',
      );
      form.reset();
      phone.dispatchEvent(new window.Event('input', { bubbles: true }));
      fields.forEach((id) => {
        form.querySelector(`#${id}`).removeAttribute('aria-invalid');
        form.querySelector(`#${id}-error`).hidden = true;
      });
      submit.disabled = false;
      submit.textContent = 'Dejar mis datos';
    }, 800);
  });
}

function initMap() {
  const el = document.getElementById('map');
  if (!el || typeof L === 'undefined') return;
  const map = L.map(el, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    tap: false,
  }).setView([-26.8306, -65.2043], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  el.querySelector('.map-fallback')?.remove();
  const refresh = () => map.invalidateSize();
  window.addEventListener('load', refresh);
  window.addEventListener('resize', refresh, { passive: true });
}

function initNavAccessibility() {
  const nav = document.getElementById('mainNav');
  const toggle = document.getElementById('menuToggle');
  if (!nav || !toggle) return;
  const mq = window.matchMedia('(max-width: 768px)');
  const sync = () => {
    const open = mq.matches && nav.classList.contains('open');
    if (open) {
      nav.setAttribute('role', 'dialog');
      nav.setAttribute('aria-modal', 'true');
    } else {
      nav.removeAttribute('role');
      nav.removeAttribute('aria-modal');
    }
    document.querySelector('main').inert = open;
    document.querySelector('.site-footer').inert = open;
    document.querySelector('.gw-modelos').inert = open;
    if (!mq.matches && nav.classList.contains('open')) {
      nav.classList.remove('open');
      document.querySelector('.nav-backdrop')?.classList.remove('open');
      document.body.classList.remove('no-scroll');
      toggle.setAttribute('aria-expanded', 'false');
    }
  };
  new window.MutationObserver(sync).observe(nav, {
    attributes: true,
    attributeFilter: ['class'],
  });
  mq.addEventListener('change', sync);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !nav.classList.contains('open') || !mq.matches)
      return;
    const focusable = [...nav.querySelectorAll('a,button')];
    const first = focusable[0],
      last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  document
    .querySelector('.nav-backdrop')
    ?.addEventListener('click', () => toggle.focus());
  sync();
}

function initFaq() {
  document.querySelectorAll('.faq-list details').forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (detail.open)
        document.querySelectorAll('.faq-list details').forEach((other) => {
          if (other !== detail) other.open = false;
        });
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    });
  });
}

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined')
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined')
  document
    .querySelectorAll('[data-animate]')
    .forEach((el) => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined')
  window.addEventListener('load', () => ScrollTrigger.refresh());
initHeroMotion();
initMap();
initForm();
initFaq();
initReveals();
initNav();
initNavAccessibility();
initWspFloat();
initModelBarScroll();
