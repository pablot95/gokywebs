"use strict";

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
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

if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());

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

function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
    },
    { passive: true }
  );
  if (window.scrollY > 600) btn.classList.add("visible");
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
      120
    );
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true }
  );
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
    nav.removeAttribute("role");
    nav.removeAttribute("aria-modal");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };
  const open = () => {
    nav.classList.add("open");
    bd.classList.add("open");
    nav.removeAttribute("inert");
    nav.setAttribute("role", "dialog");
    nav.setAttribute("aria-modal", "true");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    nav.querySelector("a")?.focus();
  };
  toggle.addEventListener("click", () =>
    nav.classList.contains("open") ? close() : open()
  );
  closeBtn?.addEventListener("click", () => {
    close();
    toggle.focus();
  });
  bd.addEventListener("click", () => {
    close();
    toggle.focus();
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      close();
      toggle.focus();
    }
  });
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const items = [...nav.querySelectorAll("a[href], button")].filter(
      (el) => el.offsetParent !== null
    );
    const first = items[0],
      last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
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
      (d + 1.2) * 1000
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
    { threshold: 0, rootMargin: "0px 0px -7% 0px" }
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
  window.addEventListener("resize", queueSweep);
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow, .hero-brand"),
    { y: 18, opacity: 0, duration: 0.8, clearProps: "all" },
    0.1
  )
    .from(
      hero.querySelectorAll("h1"),
      { x: -24, opacity: 0, duration: 1.1, clearProps: "all" },
      0.2
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 26, opacity: 0, duration: 0.9, clearProps: "all" },
      0.35
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 22,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        clearProps: "transform,opacity"
      },
      0.5
    )
    .from(
      hero.querySelectorAll(".discipline-strip, .hero-caption"),
      { opacity: 0, duration: 0.7, clearProps: "opacity" },
      0.65
    );
}

function initServiceTabs() {
  const list = document.querySelector(".service-tabs");
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const activate = (tab) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(item.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (e) => {
      let next;
      if (e.key === "ArrowRight" || e.key === "ArrowDown")
        next = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = tabs.length - 1;
      if (next === undefined) return;
      e.preventDefault();
      tabs[next].focus();
      activate(tabs[next]);
    });
  });
}

function initComparison() {
  const range = document.getElementById("compare-range");
  const comparison = document.getElementById("comparison");
  if (!range || !comparison) return;
  const update = () => {
    const value = Math.max(0, Math.min(100, Number(range.value) || 0));
    comparison.style.setProperty("--split", `${value}%`);
    range.setAttribute(
      "aria-valuetext",
      `${value} por ciento antes, ${100 - value} por ciento después`
    );
  };
  range.addEventListener("input", update);
  update();
}

function initGallery() {
  const dialog = document.getElementById("photo-dialog");
  const img = document.getElementById("dialog-image");
  const caption = document.getElementById("dialog-caption");
  if (!dialog || !img || !caption) return;
  let trigger;
  document.querySelectorAll(".gallery-open").forEach((button) =>
    button.addEventListener("click", () => {
      trigger = button;
      img.src = button.dataset.photo;
      img.alt =
        button.querySelector("img")?.alt || "Fotografía real del taller";
      caption.textContent = button.dataset.caption;
      dialog.showModal();
      document.body.classList.add("no-scroll");
      dialog.querySelector("button")?.focus();
    })
  );
  dialog
    .querySelector(".dialog-close")
    ?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("no-scroll");
    trigger?.focus({ preventScroll: true });
  });
}

function initForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const phone = form.querySelector("#telefono");
  const mask =
    typeof IMask !== "undefined"
      ? IMask(phone, { mask: "+{54} 9 0000000000" })
      : null;
  const fields = [...form.querySelectorAll("[required]")];
  const valid = (field) => {
    let ok = field.value.trim().length >= (field.id === "mensaje" ? 6 : 2);
    if (field.id === "telefono") {
      const digits = (mask?.unmaskedValue || field.value).replace(/\D/g, "");
      ok = /^(?:549)?\d{10}$/.test(digits) || /^54\d{10}$/.test(digits);
    }
    field.setAttribute("aria-invalid", String(!ok));
    const error = document.getElementById(
      field.getAttribute("aria-describedby")
    );
    if (error) error.hidden = ok;
    return ok;
  };
  fields.forEach((field) =>
    field.addEventListener("blur", () => {
      if (field.value || field.getAttribute("aria-invalid") === "true")
        valid(field);
    })
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const errors = fields.filter((field) => !valid(field));
    if (errors.length) {
      errors[0].focus();
      return;
    }
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción."
      );
      form.reset();
      if (mask) mask.value = "";
      fields.forEach((field) => field.removeAttribute("aria-invalid"));
      button.disabled = false;
      button.textContent = "Consultar por mi auto";
    }, 800);
  });
}

function initFaq() {
  document.querySelectorAll(".faq-list details").forEach((item) =>
    item.addEventListener("toggle", () => {
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    })
  );
}

initServiceTabs();
initComparison();
initGallery();
initForm();
initFaq();
initReveals();
initNav();
initWspFloat();
initModelBarScroll();
initHeroMotion();
