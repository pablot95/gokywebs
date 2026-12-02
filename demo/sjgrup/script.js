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
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const els = [...nav.querySelectorAll("a[href], button")].filter(
      (el) => el.offsetParent !== null,
    );
    const first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  const syncInert = () => {
    if (desktopMq.matches && nav.classList.contains("open")) close();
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
function initModelos() {
  const bar = document.querySelector(".gw-modelos");
  if (!bar) return;
  let m = bar.querySelector('[aria-current="page"]')?.dataset.modelo;
  try {
    if (m) window.sessionStorage.setItem("gw-modelo", m);
    else m = window.sessionStorage.getItem("gw-modelo") || "1";
  } catch {
    m = m || "1";
  }
  if (bar.hasAttribute("data-interna"))
    bar
      .querySelector(`[data-modelo="${m}"]`)
      ?.setAttribute("aria-current", "true");
  if (m === "2")
    document
      .querySelectorAll('a[href="./"], a[href="index.html"]')
      .forEach((a) => {
        if (!a.closest(".gw-modelos")) a.setAttribute("href", "modelo-2.html");
      });
}

function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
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
  const tl = gsap.timeline({
    defaults: { ease: "power3.out", clearProps: "transform,opacity,filter" },
  });
  const img = hero.querySelector("[data-hero-img] img");
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 14, opacity: 0, duration: 0.65 },
    0.05,
  )
    .from(
      hero.querySelectorAll("h1"),
      { y: 28, opacity: 0, duration: 0.95 },
      0.15,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 22, opacity: 0, duration: 0.8 },
      0.3,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      { y: 18, opacity: 0, duration: 0.7, stagger: 0.08 },
      0.45,
    )
    .from(
      hero.querySelectorAll(".hero-badge"),
      { y: 20, opacity: 0, duration: 0.8 },
      0.55,
    );
}
function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const phone = form.querySelector("#telefono");
  let phoneMask;
  if (typeof IMask !== "undefined")
    phoneMask = IMask(phone, { mask: "+{54} 9 000 000 0000" });
  const fields = [...form.querySelectorAll("[required]")];
  const check = (field) => {
    const phoneDigits = (phoneMask?.unmaskedValue || phone.value).replace(
      /\D/g,
      "",
    );
    const valid =
      field.checkValidity() &&
      field.value.trim().length > 0 &&
      (field !== phone || phoneDigits.length >= 10) &&
      (field.id !== "mensaje" || field.value.trim().length >= 10);
    field.setAttribute("aria-invalid", String(!valid));
    document.getElementById(field.id + "-error").hidden = valid;
    return valid;
  };
  fields.forEach((field) =>
    field.addEventListener("blur", () => {
      if (field.value || field.getAttribute("aria-invalid") === "true")
        check(field);
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const invalid = fields.filter((field) => !check(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Enviando…";
    setTimeout(() => {
      form.reset();
      if (phoneMask) phoneMask.value = "";
      btn.disabled = false;
      btn.textContent = "Enviar consulta";
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
    }, 800);
  });
}
function initMap() {
  const el = document.getElementById("map");
  if (!el || typeof L === "undefined") return;
  const map = L.map(el, { scrollWheelZoom: false }).setView(
    [-31.5375, -68.5364],
    12,
  );
  L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    },
  ).addTo(map);
  L.circle([-31.5375, -68.5364], {
    radius: 650,
    color: "#2457A7",
    weight: 1,
    fillColor: "#2457A7",
    fillOpacity: 0.1,
  })
    .addTo(map)
    .bindPopup("San Juan · ubicación de referencia");
}
function initServiceLink() {
  const value = new URLSearchParams(location.search).get("servicio");
  if (
    !value ||
    !["carteleria", "electricidad", "metalurgia", "incendios"].includes(value)
  )
    return;
  const target = document.getElementById(value);
  if (target) setTimeout(() => target.scrollIntoView({ behavior: "auto" }), 80);
}
if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());
initModelos();
initModelBarScroll();
initNav();
initWspFloat();
initHeroMotion();
initContactForm();
initMap();
initReveals();
initServiceLink();
