const ARTICLES = [
  {
    id: "la-cancha",
    category: "Fútbol",
    image: "estadio",
    title: "La cancha, ese lugar donde empieza todo",
    intro:
      "La previa, la tribuna y esa conversación que sigue mucho después del último silbato.",
    body: [
      "Hay una forma de vivir el fútbol que no entra en un resultado. Está en el camino a la cancha, en la charla antes de que ruede la pelota y en las ganas de volver a hablar del partido cuando ya terminó.",
      "Mirar un encuentro también puede ser un ejercicio de atención: seguir a quien se mueve sin la pelota, observar cómo se ocupa un espacio o detenerse en una jugada que pasó casi inadvertida. Cada mirada encuentra una historia distinta.",
      "Y después llega la conversación. La jugada que cada uno vio de otra manera, el recuerdo que aparece sin aviso, las opiniones que nunca coinciden del todo. Ahí, entre amigos, el partido tiene un tiempo más.",
    ],
    width: 1600,
    height: 900,
  },
  {
    id: "basquet-en-equipo",
    category: "Básquet",
    image: "basquet",
    title: "El juego también está en lo que pasa sin la pelota",
    intro: "Una mirada a los movimientos que conectan a todo un equipo.",
    body: [
      "Seguir solamente la pelota es una manera de mirar básquet. Otra es elegir a un jugador durante una posesión y observar qué hace cuando no la tiene: dónde espera, cuándo corta y cómo se ofrece como opción.",
      "Esa pequeña decisión cambia el partido que vemos. Un espacio libre, un compañero que arrastra una marca o una ayuda defensiva pueden pasar desapercibidos si nuestros ojos solo persiguen el lanzamiento.",
      "La propuesta para la próxima vez es sencilla: alterná las dos miradas. La del aro y la del equipo. Después, compartí qué descubriste.",
    ],
    width: 900,
    height: 1600,
  },
  {
    id: "tenis-cada-punto",
    category: "Tenis",
    image: "tenis",
    title: "Un punto termina. Otro empieza.",
    intro: "La pausa entre los puntos también forma parte del partido.",
    body: [
      "El tenis invita a mirar los intercambios, pero también lo que sucede entre uno y otro. El regreso a la línea de fondo, la preparación del saque y ese instante antes de volver a jugar tienen su propio ritmo.",
      "Una forma de seguir un encuentro es prestar atención a esas transiciones. ¿Cambia la velocidad de la preparación? ¿Se repite una rutina? ¿Cómo se retoma el juego después de una pelota larga?",
      "No hace falta adivinar lo que piensa un jugador para disfrutar esos detalles. Alcanza con observar, dejar preguntas abiertas y volver al siguiente punto.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "rugby-juntos",
    category: "Rugby",
    image: "rugby",
    title: "Avanzar es una tarea compartida",
    intro: "El esfuerzo colectivo como punto de partida para mirar rugby.",
    body: [
      "Hay deportes que invitan a seguir una figura. En el rugby también vale la pena abrir el plano: mirar a quienes acompañan una carrera, se preparan para recibir o vuelven a organizarse.",
      "La fotografía de una jugada puede concentrar la mirada en una persona, pero alrededor hay un equipo en movimiento. Observar esas relaciones permite disfrutar otra dimensión del encuentro.",
      "Para la próxima charla sobre rugby, probá empezar por una acción colectiva que te haya llamado la atención. A veces, la mejor historia está lejos del nombre que recordamos primero.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "atletismo-salida",
    category: "Atletismo",
    image: "atletismo",
    title: "Todo lo que cabe en una línea de salida",
    intro: "El instante previo, la concentración y el comienzo de una carrera.",
    body: [
      "Antes de una carrera hay un momento que parece suspendido. Las miradas se orientan hacia adelante y el movimiento todavía no empezó. La línea de salida reúne muchas historias en un mismo lugar.",
      "Como espectadores, solemos recordar la llegada. Volver a mirar el comienzo permite encontrar otros detalles: las posiciones, el silencio de la espera y la manera en que el grupo se pone en movimiento.",
      "Esta lectura propone disfrutar ambos extremos de una carrera. La expectativa del inicio y la emoción de la llegada, sin que una borre a la otra.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "voley-conexion",
    category: "Vóley",
    image: "voley",
    title: "Cuando una jugada conecta a todo el equipo",
    intro: "Mirar la construcción del punto, además de su definición.",
    body: [
      "Un remate puede quedarse con toda nuestra atención. Pero una manera distinta de mirar vóley es retroceder mentalmente la jugada y recordar cómo comenzó.",
      "Prestá atención a los desplazamientos, a las miradas entre compañeros y a la reorganización después de cada acción. El punto se vuelve más interesante cuando lo vemos como una secuencia.",
      "La próxima vez que compartas un partido, elegí una jugada y comentá su recorrido completo. Hay mucho para conversar antes del golpe que todos recuerdan.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "motor-otra-mirada",
    category: "Motor",
    image: "motor",
    title: "Una carrera se puede mirar de muchas maneras",
    intro: "Más allá del auto que va primero, hay detalles para descubrir.",
    body: [
      "Seguir una carrera puede ser mucho más que esperar la bandera final. Una curva, una trayectoria o la distancia entre dos autos ofrecen otros puntos de atención.",
      "Elegir un sector del circuito y observar cómo lo recorren distintos vehículos es una forma de cambiar la mirada. También lo es seguir durante un rato una disputa que sucede lejos de la punta.",
      "No se trata de sacar conclusiones con una sola imagen. Se trata de mirar con curiosidad y encontrar nuevas preguntas para la conversación después de la carrera.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "ciclismo-camino",
    category: "Ciclismo",
    image: "ciclismo",
    title: "El camino también forma parte de la historia",
    intro: "Paisajes, recorridos y la experiencia de pedalear en compañía.",
    body: [
      "En una imagen de ciclismo conviven el movimiento y el paisaje. Mirar el camino, además de a quien pedalea, cambia la forma de entender la escena.",
      "Una salida compartida puede recordarse por una charla, una pausa o un tramo que sorprendió al grupo. No todos los recuerdos necesitan una clasificación ni un tiempo.",
      "Esta es una invitación a contar también esas historias: qué viste durante el recorrido, con quién lo compartiste y qué momento te dieron ganas de volver a vivir.",
    ],
    width: 1024,
    height: 1024,
  },
  {
    id: "natacion-ritmo",
    category: "Natación",
    image: "natacion",
    title: "Encontrar el ritmo, dentro del agua",
    intro: "Una invitación a observar el movimiento desde otra perspectiva.",
    body: [
      "El agua transforma la escena deportiva. Desde afuera vemos una parte del movimiento; otra queda bajo la superficie. Esa mezcla de lo visible y lo que imaginamos hace especial a la natación.",
      "Al mirar una prueba o una sesión de práctica, podés detenerte en la continuidad de los gestos, en el avance por el carril o en la diferencia entre una vista cercana y una toma amplia.",
      "No hace falta convertir cada observación en una explicación técnica. A veces, disfrutar un deporte empieza simplemente por dedicarle una mirada más atenta.",
    ],
    width: 1024,
    height: 1024,
  },
];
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
let revealsListos = false;
const normalizar = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const POLIDEPORTIVO = ["Rugby", "Atletismo", "Vóley", "Natación", "Ciclismo"];
function filtrarLecturas(items, category, query) {
  const text = normalizar(query);
  const words = text.split(/\s+/).filter(Boolean);
  return items.filter((a) => {
    const categoryMatch =
      category === "Todos" ||
      a.category === category ||
      (category === "Polideportivo" && POLIDEPORTIVO.includes(a.category));
    const haystack = normalizar([a.title, a.intro, a.category].join(" "));
    return categoryMatch && words.every((word) => haystack.includes(word));
  });
}
function storyHTML(a) {
  return `<article class="story" data-id="${esc(a.id)}" data-animate="subir" style="opacity:0;transform:translateY(32px)"><a class="story-link" href="?lectura=${encodeURIComponent(a.id)}" data-article="${esc(a.id)}"><span class="story-photo photo"><img src="images/${esc(a.image)}.webp" width="${a.width}" height="${a.height}" alt="Imagen ilustrativa de ${esc(a.category.toLowerCase())}" decoding="async"></span><span class="story-copy"><span class="story-meta">${esc(a.category)} <span>Lectura de muestra</span></span><span class="story-title">${esc(a.title)}</span><span class="story-intro">${esc(a.intro)}</span><span class="read-link">Leer la historia <span aria-hidden="true">+</span></span></span></a></article>`;
}
function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll("[data-animate]:not(.in)")];
  if (!nuevos.length) return;
  if (reduceMotion) {
    nuevos.forEach((el) => el.classList.add("in"));
    return;
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      nuevos.forEach((el, i) => {
        const d = Math.min(i * 0.06, 0.6);
        el.style.transitionDelay = `${d}s`;
        el.classList.add("in");
        setTimeout(
          () => {
            el.style.transitionDelay = "";
          },
          (d + 1.2) * 1000,
        );
      }),
    ),
  );
}
function refreshLayout() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}
function initReadings() {
  const input = document.getElementById("buscar");
  const grid = document.getElementById("stories");
  if (!input || !grid) return;
  let category = "Todos";
  const filters = [...document.querySelectorAll("[data-filter]")];
  const render = () => {
    const items = input.value.trim() ? ARTICLES : ARTICLES.slice(1);
    const found = filtrarLecturas(items, category, input.value);
    grid.innerHTML = found.map(storyHTML).join("");
    document.getElementById("empty-state").hidden = found.length > 0;
    document.getElementById("result-count").textContent =
      `${found.length} ${found.length === 1 ? "lectura disponible" : "lecturas para descubrir"}`;
    revelarNuevos(grid);
    refreshLayout();
  };
  filters.forEach((button) =>
    button.addEventListener("click", () => {
      category = button.dataset.filter;
      filters.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      render();
    }),
  );
  input.addEventListener("input", render);
  input.form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  document.getElementById("clear-search").addEventListener("click", () => {
    category = "Todos";
    input.value = "";
    filters.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === "Todos")),
    );
    render();
    input.focus();
  });
}
function trapFocus(e) {
  if (e.key !== "Tab" || !e.currentTarget.classList.contains("open")) return;
  const items = [
    ...e.currentTarget.querySelectorAll("a[href],button:not([disabled]),input"),
  ].filter(
    (el) =>
      el.getClientRects().length &&
      window.getComputedStyle(el).visibility !== "hidden",
  );
  const first = items[0],
    last = items.at(-1);
  if (e.shiftKey && document.activeElement === first) {
    last?.focus();
    e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === last) {
    first?.focus();
    e.preventDefault();
  }
}
function initReader() {
  const dialog = document.getElementById("reader");
  if (!dialog) return;
  let trigger = null;
  let currentArticle = null;
  let ownedHistory = false;
  const openArticle = (id, source, push = true) => {
    const a = ARTICLES.find((item) => item.id === id);
    if (!a) return false;
    trigger = source || document.activeElement;
    currentArticle = a;
    document.getElementById("reader-content").innerHTML =
      `<div class="reader-heading"><p class="story-meta">${esc(a.category)} <span>Lectura de muestra</span></p><h2>${esc(a.title)}</h2><p class="reader-intro">${esc(a.intro)}</p></div><div class="reader-photo"><img src="images/${esc(a.image)}.webp" width="${a.width}" height="${a.height}" alt="Imagen ilustrativa de ${esc(a.category.toLowerCase())}"></div><p class="reader-caption">Fotografía ilustrativa · Edición de muestra</p><div class="reader-body">${a.body.map((p) => `<p>${esc(p)}</p>`).join("")}<p class="reader-note">Esta lectura atemporal muestra el formato del diario. No es una noticia ni una publicación real de Deportes y Amigos.</p></div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add("no-scroll");
    document.getElementById("reader-close").focus();
    if (push) {
      const url = new URL(location.href);
      url.searchParams.set("lectura", a.id);
      window.history.pushState({ lectura: a.id }, "", url);
      ownedHistory = true;
    }
    return true;
  };
  const closeReader = (fromHistory = false) => {
    if (dialog.open) dialog.close();
    document.body.classList.remove("no-scroll");
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    if (!fromHistory) {
      if (ownedHistory) {
        ownedHistory = false;
        window.history.back();
      } else {
        const url = new URL(location.href);
        url.searchParams.delete("lectura");
        window.history.replaceState(null, "", url);
      }
    }
  };
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-article]");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openArticle(link.dataset.article, link);
  });
  document
    .getElementById("reader-close")
    .addEventListener("click", () => closeReader());
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeReader();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeReader();
  });
  window.addEventListener("popstate", () => {
    const id = new URLSearchParams(location.search).get("lectura");
    if (id && openArticle(id, null, false)) return;
    closeReader(true);
  });
  document
    .getElementById("share-article")
    .addEventListener("click", async () => {
      if (!currentArticle) return;
      try {
        await navigator.clipboard.writeText(location.href);
        showToast("Enlace copiado. La charla sigue entre amigos.");
      } catch {
        showToast("Podés copiar el enlace desde la barra del navegador.");
      }
    });
  const initial = new URLSearchParams(location.search).get("lectura");
  if (initial && !openArticle(initial, null, false)) {
    const url = new URL(location.href);
    url.searchParams.delete("lectura");
    window.history.replaceState(null, "", url);
    showToast("Esa lectura no está disponible. Explorá la selección.");
  }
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
  nav.addEventListener("keydown", trapFocus);
  desktopMq.addEventListener("change", () => {
    close();
    syncInert();
  });
  syncInert();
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
initReadings();
initNav();
initWspFloat();
initModelBarScroll();
initReveals();
initHeroMotion();
initReader();
