"use strict";
const WHATSAPP_NUMBER = "5491131471902";
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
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
  btn.href = `https://wa.me/${WHATSAPP_NUMBER}${new URL(btn.href).search}`;
  const show = () => {
    if (window.scrollY > 600) {
      btn.classList.add("visible");
      window.removeEventListener("scroll", show);
    }
  };
  window.addEventListener("scroll", show, { passive: true });
  show();
}
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from(
    hero.querySelector("[data-hero-img]"),
    { scale: 1.06, duration: 1.8 },
    0,
  )
    .from(
      hero.querySelector(".hero-eyebrow"),
      { y: 18, opacity: 0, duration: 0.8 },
      0.1,
    )
    .from(
      hero.querySelector("h1"),
      { y: 30, opacity: 0, duration: 1.1, clearProps: "transform,opacity" },
      0.2,
    )
    .from(
      hero.querySelector(".hero-lead"),
      { y: 20, opacity: 0, duration: 0.9 },
      0.35,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 16,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        clearProps: "transform,opacity",
      },
      0.5,
    )
    .from(hero.querySelector(".hero-note"), { opacity: 0, duration: 0.7 }, 0.6);
}
function initServices() {
  const services = document.querySelectorAll(".service");
  services.forEach((el) =>
    el.addEventListener("toggle", () => {
      if (el.open && document.body.classList.contains("m1"))
        services.forEach((other) => {
          if (other !== el) other.open = false;
        });
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    }),
  );
  document.querySelectorAll(".faq details").forEach((el) =>
    el.addEventListener("toggle", () => {
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    }),
  );
}
function initNavFocus() {
  const nav = document.getElementById("mainNav");
  const mq = window.matchMedia("(max-width: 768px)");
  if (!nav) return;
  const sync = () => {
    if (mq.matches && nav.classList.contains("open")) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
  };
  new window.MutationObserver(sync).observe(nav, {
    attributes: true,
    attributeFilter: ["class"],
  });
  mq.addEventListener("change", () => {
    document.getElementById("navClose")?.click();
    sync();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !mq.matches || !nav.classList.contains("open"))
      return;
    const items = [...nav.querySelectorAll("a,button")];
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}
function initMap() {
  const el = document.getElementById("map");
  if (!el || typeof L === "undefined") return;
  const map = L.map(el, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    zoomControl: false,
  }).setView([-34.5972, -58.3791], 16);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  L.circle([-34.5972, -58.3791], {
    radius: 85,
    color: "#795039",
    weight: 1,
    fillColor: "#b9682e",
    fillOpacity: 0.17,
  }).addTo(map);
  L.control.zoom({ position: "bottomright" }).addTo(map);
}
function initForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = [
      [form.elements.nombre, "nombre-error", 2],
      [form.elements.consulta, "consulta-error", 5],
    ];
    let first = null;
    fields.forEach(([field, id, min]) => {
      const invalid = field.value.trim().length < min;
      field.setAttribute("aria-invalid", String(invalid));
      document.getElementById(id).hidden = !invalid;
      if (invalid && !first) first = field;
    });
    if (first) {
      first.focus();
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      btn.disabled = false;
      btn.textContent = "Dejar mi consulta";
    }, 800);
  });
}
if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());
initHeroMotion();
initServices();
initNav();
initNavFocus();
initMap();
initForm();
initReveals();
initWspFloat();
initModelBarScroll();
