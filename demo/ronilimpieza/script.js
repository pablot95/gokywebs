const WHATSAPP_NUMBER = "5493413395124";
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
let revealsListos = false;
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const SERVICES = [
  {
    key: "interiores",
    name: "Interiores",
    summary:
      "Cocinas, baños, pisos y escaleras. Una limpieza pensada para los ambientes que usás todos los días.",
    tag: "Dentro de casa",
    image: "servicio-03",
    alt: "Limpieza de una mesada de cocina, imagen ilustrativa",
    details:
      "Contanos qué ambientes necesitás limpiar y qué superficies requieren más atención. El alcance se acuerda según el estado y los materiales de tu casa.",
    items: [
      "Cocinas y superficies de uso diario",
      "Baños y sanitarios",
      "Pisos y escaleras",
      "Muebles y detalles a consultar",
    ],
    photos: ["servicio-03", "servicio-04", "servicio-05", "servicio-07"],
  },
  {
    key: "vidrios",
    name: "Vidrios y aberturas",
    summary:
      "Ventanas, mamparas y marcos. Atención a esos detalles que cambian cómo se ve un espacio.",
    tag: "Que entre la luz",
    image: "servicio-01",
    alt: "Limpieza de un ventanal, imagen ilustrativa",
    details:
      "Mandanos una foto de las aberturas y contanos cómo se accede a ellas. Así podemos evaluar el trabajo y coordinar los detalles antes de la visita.",
    items: [
      "Ventanas y puertas vidriadas",
      "Mamparas y marcos",
      "Detalle de superficies accesibles",
      "Altura y acceso a confirmar",
    ],
    photos: ["servicio-01"],
  },
  {
    key: "exteriores",
    name: "Patios y galerías",
    summary:
      "Terrazas, galerías y espacios al aire libre. También nos ocupamos de lo que está del otro lado de la puerta.",
    tag: "Afuera también",
    image: "servicio-09",
    alt: "Limpieza de un deck exterior, imagen ilustrativa",
    details:
      "Pisos de patio, galerías y mobiliario exterior: indicá qué necesitás limpiar y qué materiales hay. Evaluamos el alcance de cada trabajo por WhatsApp.",
    items: [
      "Patios y terrazas",
      "Galerías y sectores cubiertos",
      "Pisos y superficies exteriores",
      "Mesas y mobiliario a consultar",
    ],
    photos: ["servicio-09", "servicio-06"],
  },
];
const WORKS = [
  {
    key: "cocina",
    name: "Cocina y comedor",
    category: "interiores",
    image: "trabajo-27",
    alt: "Cocina y comedor de una vivienda, trabajo compartido por Roni Limpieza",
    w: 1200,
    h: 1600,
    copy: "Superficies, pisos y espacios de uso diario.",
  },
  {
    key: "terraza",
    name: "Limpieza de terraza",
    category: "exteriores",
    image: "trabajo-13",
    alt: "Integrante de Roni Limpieza trabajando en el piso de una terraza",
    w: 900,
    h: 1600,
    copy: "El trabajo, también del lado de afuera.",
  },
  {
    key: "ventanales",
    name: "Detalle en aberturas",
    category: "interiores",
    image: "trabajo-21",
    alt: "Trabajo real de limpieza de una abertura en un baño",
    w: 901,
    h: 1600,
    copy: "Atención a los marcos y a cada superficie.",
  },
  {
    key: "escalera",
    name: "Pisos y escaleras",
    category: "interiores",
    image: "trabajo-09",
    alt: "Escalera blanca en una vivienda, fotografía enviada por Roni Limpieza",
    w: 1080,
    h: 1080,
    copy: "La limpieza recorre todos los ambientes.",
  },
  {
    key: "bano",
    name: "Limpieza de baño",
    category: "interiores",
    image: "trabajo-07",
    alt: "Integrante del equipo limpiando una mesada de baño",
    w: 960,
    h: 956,
    copy: "El cuidado de los sectores de uso cotidiano.",
  },
  {
    key: "vidrio",
    name: "Superficies de vidrio",
    category: "interiores",
    image: "trabajo-08",
    alt: "Paneles vidriados fotografiados por Roni Limpieza",
    w: 1080,
    h: 1080,
    copy: "Vidrios y aberturas de la vivienda.",
  },
  {
    key: "patio",
    name: "Trabajo en el patio",
    category: "exteriores",
    image: "trabajo-16",
    alt: "Persona limpiando un patio junto al jardín",
    w: 900,
    h: 1600,
    copy: "Pisos exteriores y espacios para disfrutar.",
  },
  {
    key: "galeria",
    name: "Galería de la casa",
    category: "exteriores",
    image: "trabajo-22",
    alt: "Galería vidriada durante un trabajo de limpieza",
    w: 900,
    h: 1600,
    copy: "Interiores y exteriores, conectados.",
  },
];
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("dragstart", (e) => e.preventDefault());
document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (
    k === "f12" ||
    (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) ||
    (e.ctrlKey && k === "u")
  ) {
    e.preventDefault();
  }
});
function showToast(msg) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("hiding");
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}
function initNav() {
  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("mainNav");
  const closeBtn = document.getElementById("navClose");
  if (!toggle || !nav) return;
  let bd = document.querySelector(".nav-backdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.className = "nav-backdrop";
    (document.querySelector(".site-header") || document.body).appendChild(bd);
  }
  const desktopMq = window.matchMedia("(min-width: 769px)"); // el MISMO breakpoint que el media query de abajo, +1px
  const close = () => {
    nav.classList.remove("open");
    bd.classList.remove("open");
    if (!desktopMq.matches) nav.setAttribute("inert", "");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };
  const open = () => {
    nav.classList.add("open");
    bd.classList.add("open");
    nav.removeAttribute("inert");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    nav.querySelector("a")?.focus();
  };
  toggle.addEventListener("click", () =>
    nav.classList.contains("open") ? close() : open(),
  );
  closeBtn?.addEventListener("click", () => {
    close();
    toggle.focus();
  });
  bd.addEventListener("click", close);
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      close();
      toggle.focus();
    }
  });
  const syncInert = () => {
    if (desktopMq.matches) nav.removeAttribute("inert");
    else if (!nav.classList.contains("open")) nav.setAttribute("inert", "");
  };
  desktopMq.addEventListener("change", syncInert);
  syncInert();
}
function initReveals() {
  revealsListos = true;
  const items = document.querySelectorAll("[data-animate]");
  if (!items.length) return;
  if (!("IntersectionObserver" in window) || reduceMotion) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add("in");
    setTimeout(
      () => {
        el.style.transitionDelay = "";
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
    { threshold: 0, rootMargin: "0px 0px -7% 0px" },
  );
  items.forEach((el) => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        entrar(el, n++);
        io.unobserve(el);
      } else pending++;
    });
    if (!pending) {
      window.removeEventListener("scroll", queueSweep);
      window.removeEventListener("resize", queueSweep);
    }
  };
  const queueSweep = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(sweep);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener("load", queueSweep);
  window.addEventListener("scroll", queueSweep, { passive: true });
  window.addEventListener("resize", queueSweep, { passive: true });
}
function initModelBarScroll() {
  const bar = document.querySelector(".gw-modelos");
  if (!bar) return;
  let showTimer = 0;
  let frame = 0;
  const update = () => {
    frame = 0;
    if (window.scrollY <= 8) {
      bar.classList.remove("gw-modelos--scrolling");
      return;
    }
    bar.classList.add("gw-modelos--scrolling");
    clearTimeout(showTimer);
    showTimer = setTimeout(
      () => bar.classList.remove("gw-modelos--scrolling"),
      120,
    );
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
}
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 18, opacity: 0, duration: 0.9 },
    0.1,
  )
    .from(
      hero.querySelectorAll("h1"),
      {
        y: 40,
        opacity: 0,
        filter: "blur(10px)",
        duration: 1.2,
        clearProps: "filter",
      },
      0.2,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 26, opacity: 0, duration: 1 },
      0.45,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 22,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        clearProps: "transform,opacity",
      },
      0.6,
    )
    .from(
      hero.querySelectorAll(".sello, .hero-badge"),
      {
        scale: 0.92,
        opacity: 0,
        duration: 1.1,
        stagger: 0.1,
        clearProps: "transform,opacity",
      },
      0.65,
    );
}

if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());

function refreshLayout() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}

function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  const sync = () => {
    if (window.scrollY > 600) btn.classList.add("visible");
  };
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}

function initGallery() {
  const grid = document.querySelector(".work-grid");
  const more = document.getElementById("more-work");
  const count = document.getElementById("work-count");
  if (!grid || !more || !count) return;
  let category = "todos";
  let limit = 4;
  const cards = [...grid.querySelectorAll(".work-card")];
  const render = () => {
    let shown = 0;
    const matched = cards.filter(
      (c) => category === "todos" || c.dataset.category === category,
    );
    cards.forEach((card) => {
      const show = matched.includes(card) && shown < limit;
      card.hidden = !show;
      if (show) {
        shown++;
        if (revealsListos) card.classList.add("in");
      }
    });
    more.hidden = shown >= matched.length;
    count.textContent = `${shown} de ${matched.length} trabajos`;
    refreshLayout();
  };
  document.querySelectorAll("[data-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      category = button.dataset.filter;
      limit = 4;
      document.querySelectorAll("[data-filter]").forEach((b) => {
        const active = b === button;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      render();
    }),
  );
  more.addEventListener("click", () => {
    const old = cards.filter((c) => !c.hidden);
    limit += 4;
    render();
    cards
      .find((c) => !c.hidden && !old.includes(c))
      ?.querySelector("button")
      ?.focus({ preventScroll: true });
  });
}

function initDetails() {
  const modal = document.getElementById("detail-modal");
  const content = document.getElementById("modal-content");
  const close = document.getElementById("modal-close");
  if (!modal || !content || !close) return;
  let trigger = null;
  let images = [];
  let imageIndex = 0;
  let activeAlt = "";
  const wa = (text) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  const controls = () =>
    images.length > 1
      ? '<div class="modal-controls"><button type="button" data-photo-prev aria-label="Foto anterior">Anterior</button><span id="photo-position" aria-live="polite"></span><button type="button" data-photo-next aria-label="Foto siguiente">Siguiente</button></div>'
      : "";
  const updatePhoto = () => {
    const img = content.querySelector(".modal-photo img");
    if (!img) return;
    img.src = `images/${images[imageIndex]}.webp`;
    img.alt = `${activeAlt}${images.length > 1 ? ` · foto ${imageIndex + 1} de ${images.length}` : ""}`;
    const position = content.querySelector("#photo-position");
    if (position) position.textContent = `${imageIndex + 1} / ${images.length}`;
    const prev = content.querySelector("[data-photo-prev]");
    const next = content.querySelector("[data-photo-next]");
    if (prev) prev.disabled = imageIndex === 0;
    if (next) next.disabled = imageIndex === images.length - 1;
  };
  const open = (button, title) => {
    trigger = button;
    modal.setAttribute("aria-label", title);
    document.body.classList.add("no-scroll");
    modal.showModal();
    modal.scrollTop = 0;
    close.focus();
    updatePhoto();
  };
  document.querySelectorAll("[data-service]").forEach((button) =>
    button.addEventListener("click", () => {
      const s = SERVICES.find((item) => item.key === button.dataset.service);
      if (!s) return;
      images = s.photos;
      imageIndex = 0;
      activeAlt = `${s.name}, imagen ilustrativa del servicio`;
      modal.classList.remove("photo-modal");
      content.innerHTML = `<div class="modal-layout"><div class="modal-photo-wrap"><div class="modal-photo"><img src="images/${esc(images[0])}.webp" alt="${esc(activeAlt)}" width="1024" height="1024"></div>${controls()}</div><div class="modal-copy"><p class="eyebrow">${esc(s.tag)}</p><h2>${esc(s.name)}</h2><p>${esc(s.details)}</p><ul>${s.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul><a class="btn btn-primary" href="${wa(`Hola Roni Limpieza, quiero pedir presupuesto por ${s.name.toLowerCase()}. ¿Qué información necesitan?`)}" target="_blank" rel="noopener noreferrer">Consultar por este servicio</a><p class="modal-image-note">Imágenes ilustrativas. El alcance y los materiales se acuerdan para cada trabajo.</p></div></div>`;
      open(button, s.name);
    }),
  );
  document.querySelectorAll("[data-work]").forEach((button) =>
    button.addEventListener("click", () => {
      const work = WORKS.find((item) => item.key === button.dataset.work);
      if (!work) return;
      images = [work.image];
      imageIndex = 0;
      activeAlt = work.alt;
      modal.classList.add("photo-modal");
      content.innerHTML = `<div class="modal-layout"><div class="modal-photo"><img src="images/${esc(work.image)}.webp" alt="${esc(work.alt)}" width="${work.w}" height="${work.h}"></div><div class="modal-copy"><p class="modal-real">Fotografía real · Roni Limpieza</p><h2>${esc(work.name)}</h2><p>${esc(work.copy)}</p><a class="btn btn-primary" href="${wa(`Hola Roni Limpieza, vi el trabajo de ${work.name.toLowerCase()} y quiero consultar por una limpieza similar.`)}" target="_blank" rel="noopener noreferrer">Consultar por algo similar</a></div></div>`;
      open(button, work.name);
    }),
  );
  content.addEventListener("click", (event) => {
    if (event.target.closest("[data-photo-prev]"))
      imageIndex = Math.max(0, imageIndex - 1);
    else if (event.target.closest("[data-photo-next]"))
      imageIndex = Math.min(images.length - 1, imageIndex + 1);
    else return;
    updatePhoto();
  });
  modal.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      imageIndex = Math.max(
        0,
        Math.min(
          images.length - 1,
          imageIndex + (event.key === "ArrowLeft" ? -1 : 1),
        ),
      );
      updatePhoto();
    }
  });
  close.addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      modal.close();
  });
  modal.addEventListener("close", () => {
    document.body.classList.remove("no-scroll");
    trigger?.focus({ preventScroll: true });
  });
}

function initNavAccessibility() {
  const nav = document.getElementById("mainNav");
  const toggle = document.getElementById("menuToggle");
  if (!nav || !toggle) return;
  const sync = () => {
    const mobile = !window.matchMedia("(min-width: 769px)").matches;
    if (mobile && nav.classList.contains("open")) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
      if (!mobile && nav.classList.contains("open"))
        document.getElementById("navClose")?.click();
    }
  };
  new window.MutationObserver(sync).observe(nav, {
    attributes: true,
    attributeFilter: ["class"],
  });
  window.addEventListener("resize", sync);
  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !nav.classList.contains("open")) return;
    const items = [...nav.querySelectorAll("button,a")].filter(
      (el) => el.getClientRects().length,
    );
    const first = items[0],
      last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  sync();
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const phone = form.querySelector("#telefono");
  if (typeof window.IMask !== "undefined")
    window.IMask(phone, { mask: /^[+\d\s()-]{0,24}$/ });
  const error = (name, message) => {
    const input = form.elements[name];
    document.getElementById(`${name}-error`).textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  };
  form.addEventListener("input", (event) => {
    if (event.target.name) error(event.target.name, "");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const fields = {
      nombre:
        form.elements.nombre.value.trim().length >= 2
          ? ""
          : "Escribí tu nombre para continuar.",
      telefono:
        /^\+?[\d\s()-]+$/.test(phone.value) &&
        phone.value.replace(/\D/g, "").length >= 10 &&
        phone.value.replace(/\D/g, "").length <= 15
          ? ""
          : "Revisá el número e incluí el código de área.",
      consulta:
        form.elements.consulta.value.trim().length >= 8
          ? ""
          : "Contanos qué necesitás limpiar y en qué zona.",
    };
    Object.entries(fields).forEach(([name, message]) => error(name, message));
    const invalid = Object.keys(fields).find((name) => fields[name]);
    if (invalid) {
      form.elements[invalid].focus();
      return;
    }
    const label = button.textContent;
    button.textContent = "Enviando…";
    button.disabled = true;
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      button.textContent = label;
      button.disabled = false;
      button.focus();
    }, 800);
  });
}

initGallery();
initReveals();
initNav();
initNavAccessibility();
initDetails();
initContactForm();
initWspFloat();
initModelBarScroll();
initHeroMotion();
document
  .querySelectorAll("details")
  .forEach((el) => el.addEventListener("toggle", refreshLayout));
