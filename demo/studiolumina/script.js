"use strict";
function initFocusTrap() {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const panel = document.querySelector(
      "#studyModal:not([hidden]), .main-nav.open",
    );
    if (!panel) return;
    const items = [
      ...panel.querySelectorAll(
        "a[href],button:not([disabled]),input,textarea",
      ),
    ].filter((el) => el.getClientRects().length);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first) return;
    if (!panel.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}
function initStudies() {
  const modal = document.getElementById("studyModal");
  if (!modal) return;
  let opener = null;
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    opener?.focus();
  };
  document.querySelectorAll("[data-study]").forEach((button) =>
    button.addEventListener("click", () => {
      const study = STUDIES.find((item) => item.id === button.dataset.study);
      if (!study) return;
      opener = button;
      const photo = document.getElementById("modalImage");
      photo.src = `images/${study.img}.webp`;
      photo.alt = study.alt;
      photo.width = study.w;
      photo.height = study.h;
      document.getElementById("modalTitle").textContent = study.title;
      document.getElementById("modalSubtitle").textContent = study.sub;
      document.getElementById("modalDescription").textContent = study.desc;
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      modal.querySelector(".modal-close").focus();
    }),
  );
  modal.querySelector(".modal-close").addEventListener("click", close);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) close();
  });
}
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const fields = [...form.querySelectorAll("input,textarea")];
  const validate = (field) => {
    const value = field.value.trim();
    let message = "";
    if (field.id === "nombre" && value.length < 2)
      message = "Escribí tu nombre (al menos 2 caracteres).";
    if (
      field.id === "email" &&
      (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    )
      message = "Revisá tu email, por ejemplo hola@tumarca.com.";
    if (field.id === "mensaje" && value.length < 10)
      message = "Contanos un poco más (al menos 10 caracteres).";
    field.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(`${field.id}-error`).textContent = message;
    return !message;
  };
  fields.forEach((field) =>
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validate(field);
    }),
  );
  let busy = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;
    const valid = fields.map(validate).every(Boolean);
    if (!valid) {
      fields
        .find((field) => field.getAttribute("aria-invalid") === "true")
        ?.focus();
      return;
    }
    busy = true;
    const button = form.querySelector('button[type="submit"]');
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Enviando…";
    form.setAttribute("aria-busy", "true");
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      fields.forEach((field) => field.removeAttribute("aria-invalid"));
      button.disabled = false;
      button.innerHTML = original;
      form.removeAttribute("aria-busy");
      busy = false;
      button.focus();
    }, 800);
  });
}
window.addEventListener("DOMContentLoaded", () => {
  initNav();
  initModelBarScroll();
  initWspFloat();
  initFocusTrap();
  initStudies();
  initContactForm();
  initHeroMotion();
  initReveals();
  document.querySelectorAll(".faq-list details").forEach((item) =>
    item.addEventListener("toggle", () => {
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    }),
  );
});
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const WHATSAPP_NUMBER = "5492235421248";
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  const desktopMq = window.matchMedia("(min-width: 769px)");
  const close = () => {
    nav.classList.remove("open");
    bd.classList.remove("open");
    nav.removeAttribute("role");
    nav.removeAttribute("aria-modal");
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
    nav.setAttribute("role", "dialog");
    nav.setAttribute("aria-modal", "true");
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
    if (desktopMq.matches) {
      close();
      nav.removeAttribute("inert");
    } else if (!nav.classList.contains("open")) nav.setAttribute("inert", "");
  };
  desktopMq.addEventListener("change", syncInert);
  syncInert();
}
function initReveals() {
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

function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  const url = new URL(btn.href);
  url.pathname = WHATSAPP_NUMBER;
  btn.href = url.href;
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
    },
    { passive: true },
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

const STUDIES = [
  {
    id: "identidad",
    title: "Una identidad que se reconoce",
    sub: "01 / Dirección visual",
    img: "ideas",
    w: 1280,
    h: 1920,
    alt: "Cuaderno de tapa clara sostenido entre las manos, referencia visual ilustrativa",
    desc: "Colores, tipografías y composición pueden construir un lenguaje reconocible. Esta referencia propone una estética simple, con espacio para que el mensaje respire.",
  },
  {
    id: "contenido",
    title: "Algo que vale la pena contar",
    sub: "02 / Contenido cotidiano",
    img: "contenido",
    w: 1920,
    h: 1280,
    alt: "Celular de pantalla vacía junto a una libreta, referencia ilustrativa para contenido",
    desc: "Una publicación puede mostrar lo que hacés, resolver una duda o abrir una conversación. La idea es encontrar el formato adecuado para cada mensaje de tu marca.",
  },
  {
    id: "plan",
    title: "Ideas con una dirección",
    sub: "03 / Planificación",
    img: "planificacion",
    w: 1280,
    h: 1920,
    alt: "Manos tomando notas junto a un teclado, referencia ilustrativa de planificación",
    desc: "Un plan de contenido conecta las ideas con un objetivo. Organizar temas y formatos ayuda a sostener una presencia coherente y a saber qué contar después.",
  },
];
