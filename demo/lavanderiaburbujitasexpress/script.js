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
    nav.setAttribute("role", "dialog");
    nav.setAttribute("aria-modal", "true");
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
  desktopMq.addEventListener("change", () => {
    close();
    syncInert();
  });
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
  const sync = () => {
    if (window.scrollY > 600) btn.classList.add("visible");
  };
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}
function initNavFocus() {
  const nav = document.getElementById("mainNav");
  if (!nav) return;
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const items = [...nav.querySelectorAll("a,button")].filter(
      (el) => el.getClientRects().length,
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
}
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(
    hero.querySelector("[data-hero-img]"),
    { scale: 1.07, duration: 1.7, clearProps: "transform" },
    0,
  )
    .from(
      hero.querySelector(".hero-brand"),
      { y: 12, opacity: 0, duration: 0.8, clearProps: "all" },
      0.05,
    )
    .from(
      hero.querySelector(".hero-eyebrow"),
      { y: 14, opacity: 0, duration: 0.7, clearProps: "all" },
      0.1,
    )
    .from(
      hero.querySelector("h1"),
      { scaleY: 0.94, y: 22, opacity: 0, duration: 1, clearProps: "all" },
      0.18,
    )
    .from(
      hero.querySelector(".hero-lead"),
      { y: 16, opacity: 0, duration: 0.8, clearProps: "all" },
      0.3,
    )
    .from(
      hero.querySelectorAll(".hero-ctas > *"),
      { y: 14, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: "all" },
      0.42,
    )
    .from(
      hero.querySelector(".hero-badge"),
      { y: 12, opacity: 0, duration: 0.7, clearProps: "all" },
      0.55,
    );
}
function initForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const fields = ["nombre", "consulta"].map((id) =>
    document.getElementById(id),
  );
  fields.forEach((field) =>
    field.addEventListener("input", () => {
      field.removeAttribute("aria-invalid");
      document.getElementById(field.id + "Error").hidden = true;
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let firstInvalid = null;
    fields.forEach((field) => {
      const invalid = !field.value.trim();
      field.setAttribute("aria-invalid", String(invalid));
      document.getElementById(field.id + "Error").hidden = !invalid;
      if (invalid && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    const text = button.innerHTML;
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      button.disabled = false;
      button.innerHTML = text;
      fields.forEach((field) => field.removeAttribute("aria-invalid"));
    }, 800);
  });
}
function initFaq() {
  document.querySelectorAll(".faq-list details").forEach((item) =>
    item.addEventListener("toggle", () => {
      if (item.open)
        document.querySelectorAll(".faq-list details").forEach((other) => {
          if (other !== item) other.open = false;
        });
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    }),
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
initReveals();
initNav();
initNavFocus();
initHeroMotion();
initWspFloat();
initModelBarScroll();
initForm();
initFaq();
