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
    if (desktopMq.matches) {
      close();
      nav.removeAttribute("inert");
    } else if (!nav.classList.contains("open")) nav.setAttribute("inert", "");
  };
  desktopMq.addEventListener("change", syncInert);
  syncInert();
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
function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  const show = () => {
    if (window.scrollY > 600) btn.classList.add("visible");
  };
  window.addEventListener("scroll", show, { passive: true });
  show();
}
function trapFocus(e, panel) {
  if (e.key !== "Tab") return;
  const items = [
    ...panel.querySelectorAll("a[href],button,input,textarea,select"),
  ].filter((x) => !x.disabled && x.getClientRects().length);
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last?.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first?.focus();
  }
}
function initGallery() {
  const modal = document.querySelector("#lightbox");
  const triggers = [...document.querySelectorAll("[data-gallery]")];
  if (!modal || !triggers.length) return;
  let current = 0;
  let opener;
  const render = () => {
    const source = triggers[current].querySelector("img");
    modal.querySelector("img").src = source.src;
    modal.querySelector("img").alt = source.alt;
    document.querySelector("#lightbox-caption").textContent =
      `${current + 1} / ${triggers.length} · ${triggers[current].parentElement.querySelector("figcaption").textContent}`;
  };
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    opener?.focus();
  };
  const move = (n) => {
    current = (current + n + triggers.length) % triggers.length;
    render();
  };
  triggers.forEach((btn, i) =>
    btn.addEventListener("click", () => {
      current = i;
      opener = btn;
      render();
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      modal.querySelector(".lightbox-close").focus();
    }),
  );
  modal.querySelector(".lightbox-close").addEventListener("click", close);
  modal
    .querySelector(".lightbox-prev")
    .addEventListener("click", () => move(-1));
  modal
    .querySelector(".lightbox-next")
    .addEventListener("click", () => move(1));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") move(-1);
    if (e.key === "ArrowRight") move(1);
    trapFocus(e, modal);
  });
}
function initForm() {
  const form = document.querySelector(".consult-form");
  if (!form) return;
  form.querySelector('[type="submit"]').disabled = false;
  const date = form.querySelector("#fecha");
  const today = new Date();
  const minimum = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  date.min = minimum;
  const phone = form.querySelector("#telefono");
  if (typeof IMask !== "undefined")
    IMask(phone, { mask: "+{54} 0000000000000", lazy: true });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let first;
    form.querySelectorAll("[required]").forEach((input) => {
      let message = "";
      if (!input.value.trim()) message = "Completá este campo.";
      else if (input.id === "nombre" && input.value.trim().length < 2)
        message = "Escribí tu nombre.";
      else if (
        input.id === "telefono" &&
        input.value.replace(/\D/g, "").length < 10
      )
        message = "Incluí el código de área y el número.";
      else if (input.id === "fecha" && input.value < minimum)
        message = "Elegí hoy o una fecha futura.";
      else if (!input.validity.valid) message = "Revisá el valor ingresado.";
      input.setAttribute("aria-invalid", message ? "true" : "false");
      const error = document.getElementById(input.id + "-error");
      if (error) error.textContent = message;
      if (message && !first) first = input;
    });
    if (first) {
      first.focus();
      return;
    }
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      button.disabled = false;
      button.textContent = "Probar consulta";
      form
        .querySelectorAll("[aria-invalid]")
        .forEach((x) => x.removeAttribute("aria-invalid"));
    }, 800);
  });
}
function initMap() {
  const target = document.getElementById("map");
  if (!target || typeof L === "undefined") return;
  const map = L.map(target, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    tap: false,
  }).setView([-31.4167, -64.4972], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  L.circle([-31.4167, -64.4972], {
    radius: 450,
    color: "#626560",
    weight: 1,
    fillColor: "#626560",
    fillOpacity: 0.08,
  }).addTo(map);
  map.on("load", () => map.invalidateSize());
  window.addEventListener("load", () => map.invalidateSize());
}
if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());
initNav();
initGallery();
initForm();
initMap();
initHeroMotion();
initWspFloat();
initModelBarScroll();
initReveals();
document.querySelector("#mainNav")?.addEventListener("keydown", (e) => {
  if (e.currentTarget.classList.contains("open")) trapFocus(e, e.currentTarget);
});
document.querySelectorAll("details").forEach((el) =>
  el.addEventListener("toggle", () => {
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  }),
);
