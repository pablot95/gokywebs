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

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img) tl.from(img, { scale: 1.06, duration: 1.6 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 12, opacity: 0, duration: 0.7, clearProps: "all" },
    0.05,
  )
    .from(
      hero.querySelector("h1"),
      { y: 24, opacity: 0, duration: 0.9, clearProps: "all" },
      0.15,
    )
    .from(
      hero.querySelector(".hero-lead"),
      { y: 20, opacity: 0, duration: 0.8, clearProps: "all" },
      0.25,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      { y: 12, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: "all" },
      0.35,
    )
    .from(
      hero.querySelector(".hero-stamp"),
      { opacity: 0, scale: 0.96, duration: 0.7, clearProps: "opacity,scale" },
      0.45,
    );
  hero
    .querySelectorAll(".car-shot")
    .forEach((el, i) =>
      tl.from(
        el,
        { x: i ? 12 : -12, opacity: 0, duration: 0.9, clearProps: "all" },
        0.3,
      ),
    );
  const note = hero.querySelector(".hero-footnote");
  if (note)
    tl.from(note, { opacity: 0, duration: 0.6, clearProps: "opacity" }, 0.6);
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const fields = ["name", "email", "message"].map((id) =>
    document.getElementById(id),
  );
  const messages = [
    "Escribí tu nombre.",
    "Escribí un email válido.",
    "Contanos qué necesitás limpiar.",
  ];
  fields.forEach((field) =>
    field.addEventListener("input", () => {
      field.removeAttribute("aria-invalid");
      document.getElementById(`${field.id}-error`).textContent = "";
    }),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let invalid = null;
    fields.forEach((field, i) => {
      const valid = field.value.trim() && field.checkValidity();
      field.setAttribute("aria-invalid", String(!valid));
      document.getElementById(`${field.id}-error`).textContent = valid
        ? ""
        : messages[i];
      if (!valid && !invalid) invalid = field;
    });
    if (invalid) {
      invalid.focus();
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      fields.forEach((field) => field.removeAttribute("aria-invalid"));
      button.disabled = false;
      button.textContent = "Probar consulta";
    }, 800);
  });
}

function initFaq() {
  const items = document.querySelectorAll(".faq-item");
  items.forEach((item) =>
    item.addEventListener("toggle", () => {
      if (item.open)
        items.forEach((other) => {
          if (other !== item) other.open = false;
        });
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    }),
  );
}

function initAccessibleNav() {
  const nav = document.getElementById("mainNav");
  const toggle = document.getElementById("menuToggle");
  if (!nav || !toggle) return;
  const sync = () => {
    if (nav.classList.contains("open")) {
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
  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !nav.classList.contains("open")) return;
    const links = [...nav.querySelectorAll("a,button")].filter(
      (el) => el.offsetParent,
    );
    const first = links[0],
      last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  window.matchMedia("(min-width:769px)").addEventListener("change", (event) => {
    if (event.matches && nav.classList.contains("open")) {
      nav.classList.remove("open");
      document.querySelector(".nav-backdrop")?.classList.remove("open");
      document.body.classList.remove("no-scroll");
      toggle.setAttribute("aria-expanded", "false");
      nav.removeAttribute("inert");
    }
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
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
    },
    { passive: true },
  );
}
initHeroMotion();
initReveals();
initNav();
initAccessibleNav();
initWspFloat();
initModelBarScroll();
initContactForm();
initFaq();
