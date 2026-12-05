"use strict";
const WHATSAPP_NUMBER = "5492254411803";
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
document.querySelectorAll('a[href*="wa.me"]').forEach((a) => {
  if (!a.href.includes(WHATSAPP_NUMBER))
    a.href = `https://wa.me/${WHATSAPP_NUMBER}`;
});
if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());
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
function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
    },
    { passive: true },
  );
}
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
        clearProps: "filter,transform,opacity",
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
      hero.querySelectorAll(".sello"),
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
function initAccessibility() {
  const nav = document.getElementById("mainNav");
  const toggle = document.getElementById("menuToggle");
  if (!nav || !toggle) return;
  const update = () => {
    if (nav.classList.contains("open")) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
  };
  new window.MutationObserver(update).observe(nav, {
    attributes: true,
    attributeFilter: ["class"],
  });
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const items = [...nav.querySelectorAll("button,a")].filter(
      (el) => el.getClientRects().length,
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
    if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  window.matchMedia("(min-width:769px)").addEventListener("change", (e) => {
    if (e.matches && nav.classList.contains("open")) {
      document.getElementById("navClose").click();
      nav.removeAttribute("inert");
    }
  });
}

function initThemes() {
  const photo = document.getElementById("experience-image");
  if (!photo) return;
  document.querySelectorAll(".theme").forEach((detail) => {
    detail.addEventListener("toggle", () => {
      if (detail.open) {
        photo.src = `images/${detail.dataset.photo}`;
        photo.alt = detail.dataset.alt;
      }
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    });
  });
  document.querySelectorAll(".faq-list details").forEach((detail) => {
    detail.addEventListener("toggle", () => {
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    });
  });
}

function initFlyers() {
  const modal = document.getElementById("flyer-modal");
  if (!modal) return;
  const photo = document.getElementById("flyer-image");
  const caption = document.getElementById("flyer-caption");
  const closeButton = modal.querySelector(".modal-close");
  let trigger = null;
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    trigger?.focus();
  };
  document.querySelectorAll("[data-flyer]").forEach((button) => {
    button.addEventListener("click", () => {
      trigger = button;
      photo.src = `images/${button.dataset.flyer}`;
      photo.alt = `Flyer original de ${button.dataset.person}`;
      caption.textContent = button.dataset.person;
      modal.setAttribute(
        "aria-label",
        `Flyer original de ${button.dataset.person}`,
      );
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      closeButton.focus();
    });
  });
  closeButton.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  modal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
    if (e.key === "Tab") {
      e.preventDefault();
      closeButton.focus();
    }
  });
}

function initMap() {
  const element = document.getElementById("event-map");
  if (!element || typeof L === "undefined") return;
  element.innerHTML = "";
  const map = L.map(element, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    tap: false,
  }).setView([-37.1115, -56.865], 12);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 18,
  }).addTo(map);
  const icon = L.divIcon({
    className: "city-marker",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
  L.marker([-37.1115, -56.865], {
    icon,
    title: "Pinamar, referencia de ciudad",
  })
    .addTo(map)
    .bindPopup(
      "Pinamar · Referencia de ciudad.<br>La sede del evento está por confirmar.",
    );
  new window.ResizeObserver(() => map.invalidateSize()).observe(element);
}

function initForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const phone = document.getElementById("phone");
  const mask =
    typeof IMask !== "undefined"
      ? IMask(phone, { mask: "+{54} 9 0000000000" })
      : null;
  const validate = (field) => {
    const value = field.value.trim();
    const digits = mask
      ? mask.unmaskedValue.replace(/^54/, "")
      : value
          .replace(/\D/g, "")
          .replace(/^549(?=\d{10}$)/, "")
          .replace(/^54(?=\d{10}$)/, "");
    let message = "";
    if (field.id === "name" && value.length < 2)
      message = "Escribí tu nombre (al menos 2 letras).";
    if (field.id === "phone" && (digits.length !== 10 || !/\d/.test(value)))
      message = "Ingresá el código de área y número, sin 0 ni 15.";
    if (field.id === "message" && value.length < 5)
      message = "Contanos un poquito más sobre tu consulta.";
    field.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(`${field.id}-error`).textContent = message;
    return !message;
  };
  const fields = [...form.querySelectorAll("input,textarea")];
  fields.forEach((field) =>
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validate(field);
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = fields.map(validate);
    if (results.includes(false)) {
      fields[results.indexOf(false)].focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    const initial = button.innerHTML;
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      if (mask) mask.value = "";
      fields.forEach((field) => field.removeAttribute("aria-invalid"));
      button.disabled = false;
      button.innerHTML = initial;
    }, 800);
  });
}

function initHorizon() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const photo = document.querySelector(".m1 .hero-photo");
  if (photo)
    gsap.from(photo, {
      clipPath: "inset(0 40% 0 40%)",
      duration: 1.7,
      ease: "power3.out",
      clearProps: "clipPath",
    });
}

initNav();
initAccessibility();
initWspFloat();
initModelBarScroll();
initHeroMotion();
initHorizon();
initThemes();
initFlyers();
initMap();
initForm();
initReveals();
