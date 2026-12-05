const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const WHATSAPP_NUMBER = "5493878648318";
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
    if (!desktopMq.matches) nav.setAttribute("inert", "");
    nav.removeAttribute("role");
    nav.removeAttribute("aria-modal");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };
  const open = () => {
    nav.setAttribute("role", "dialog");
    nav.setAttribute("aria-modal", "true");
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
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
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
const WORKS = [
  {
    image: "balcon.webp",
    title: "Piso símil madera",
    category: "Balcón",
    description: "Piezas de formato alargado y encuentros con el perímetro.",
  },
  {
    image: "cocina.webp",
    title: "Cerámicos en cocina",
    category: "Revestimiento de pared",
    description: "Colocación de piezas blancas sobre la mesada.",
  },
  {
    image: "ducha.webp",
    title: "Revestimiento en ducha",
    category: "Baño en obra",
    description: "Continuidad de las piezas en paredes y nichos.",
  },
  {
    image: "paredes.webp",
    title: "Paredes de gran formato",
    category: "Colocación en proceso",
    description:
      "Revestimiento claro con sistema de nivelación durante la obra.",
  },
  {
    image: "piso-claro.webp",
    title: "Un piso continuo",
    category: "Ambiente interior",
    description: "Piezas claras y juntas visibles en un ambiente en obra.",
  },
  {
    image: "ambiente.webp",
    title: "Terminación símil madera",
    category: "Piso interior",
    description: "El diseño de las piezas acompaña el recorrido del ambiente.",
  },
  {
    image: "gran-formato.webp",
    title: "El piso, pieza por pieza",
    category: "Colocación en proceso",
    description:
      "Adhesivo y niveladores durante la instalación de piezas de gran formato.",
  },
  {
    image: "colocacion.webp",
    title: "Uniones y nivelación",
    category: "Piso en proceso",
    description:
      "Una vista del trabajo de colocación antes de retirar los niveladores.",
  },
  {
    image: "revestimiento.webp",
    title: "Revestir hasta el encuentro",
    category: "Pared en proceso",
    description: "Recortes y encuentros alrededor de las instalaciones.",
  },
  {
    image: "cocina-obra.webp",
    title: "La cocina en obra",
    category: "Revestimiento en proceso",
    description: "Colocación de cerámicos en el frente de cocina.",
  },
  {
    image: "bano.webp",
    title: "Continuidad en el baño",
    category: "Piso y pared",
    description: "Terminación en tonos claros alrededor de la ducha.",
  },
  {
    image: "piso-madera.webp",
    title: "La trama del piso",
    category: "Ambiente interior",
    description: "Piezas símil madera con juntas trabadas.",
  },
];
function trapFocus(e, root) {
  if (e.key !== "Tab") return;
  const list = [
    ...root.querySelectorAll("a[href],button:not(:disabled),input,textarea"),
  ].filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
  const first = list[0],
    last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last?.focus();
  }
  if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first?.focus();
  }
}
function initGallery() {
  const modal = document.getElementById("workModal");
  if (!modal) return;
  let trigger = null;
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    trigger?.focus({ preventScroll: true });
  };
  document.querySelectorAll("[data-work]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const work = WORKS[Number(btn.dataset.work)];
      if (!work) return;
      trigger = btn;
      const image = document.getElementById("modalImage");
      image.src = `images/${work.image}`;
      image.alt = `${work.title}. Foto real compartida por Nico.`;
      document.getElementById("modalTitle").textContent = work.title;
      document.getElementById("modalCategory").textContent = work.category;
      document.getElementById("modalDescription").textContent =
        work.description;
      document.getElementById("modalConsult").href =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola Nico, vi el trabajo «${work.title}» en tu web y quiero consultar por uno así.`)}`;
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      modal.querySelector(".modal-close").focus();
    }),
  );
  modal.querySelector(".modal-close").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (!modal.hidden) {
      if (e.key === "Escape") close();
      else trapFocus(e, modal);
    } else {
      const nav = document.querySelector(".main-nav.open");
      if (nav) trapFocus(e, nav);
    }
  });
  const more = document.getElementById("moreWorks");
  more?.addEventListener("click", () => {
    const hidden = [...document.querySelectorAll(".work[hidden]")];
    hidden.forEach((el) => {
      el.hidden = false;
      el.classList.add("in");
    });
    document.getElementById("galleryCount").textContent = "12 de 12 fotos";
    hidden[0]?.querySelector("button")?.focus({ preventScroll: true });
    more.hidden = true;
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  });
}
function initForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const phone = document.getElementById("telefono");
  if (typeof IMask !== "undefined")
    IMask(phone, { mask: "+{54} 000000000000" });
  const rules = [
    ["nombre", (value) => value.trim().length >= 2, "Escribí tu nombre."],
    [
      "telefono",
      (value) => value.replace(/\D/g, "").length >= 10,
      "Revisá el teléfono con código de área.",
    ],
    [
      "mensaje",
      (value) => value.trim().length >= 10,
      "Contame un poco más sobre el trabajo.",
    ],
  ];
  form.addEventListener("input", (e) => {
    const field = e.target;
    if (field.id) {
      field.removeAttribute("aria-invalid");
      const error = document.getElementById(`${field.id}Error`);
      if (error) error.textContent = "";
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const invalid = rules.filter(([id, valid, message]) => {
      const input = document.getElementById(id),
        bad = !valid(input.value);
      input.setAttribute("aria-invalid", String(bad));
      document.getElementById(`${id}Error`).textContent = bad ? message : "";
      return bad;
    });
    if (invalid.length) {
      document.getElementById(invalid[0][0]).focus();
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
      form
        .querySelectorAll("[aria-invalid]")
        .forEach((el) => el.removeAttribute("aria-invalid"));
      button.disabled = false;
      button.textContent = "Consultar por la colocación";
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
document.querySelectorAll("details").forEach((el) =>
  el.addEventListener("toggle", () => {
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  }),
);
initGallery();
initForm();
initNav();
initReveals();
initWspFloat();
initModelBarScroll();
initHeroMotion();
