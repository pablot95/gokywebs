"use strict";

const ES_NAV =
  typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  !!document.documentElement;

if (ES_NAV) {
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    const k = (e.key || "").toLowerCase();
    if (
      k === "f12" ||
      (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) ||
      (e.ctrlKey && k === "u")
    ) {
      e.preventDefault();
    }
  });
}

const reduceMotion =
  ES_NAV && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const WSP = "5493865660373";
const WSP_TEXTO =
  "Hola! Vi la web de Mundo shop SG y quiero hacer una consulta.";
const wspLink = (texto = WSP_TEXTO) =>
  `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  {
    id: "cocina",
    nombre: "Cocina",
    bajada: "Frascos, ollas, utensilios y el mate",
  },
  {
    id: "mesa",
    nombre: "Mesa",
    bajada: "Vajilla, cubiertos, vasos y manteles",
  },
  { id: "dormitorio", nombre: "Dormitorio", bajada: "Sábanas y cubrecamas" },
  { id: "bano", nombre: "Baño", bajada: "Toallas y alfombras" },
  {
    id: "living",
    nombre: "Living y orden",
    bajada: "Almohadones, mantas y canastos",
  },
];

const LINEAS = [
  { id: "bazar", nombre: "Bazar", bajada: "Cocina y mesa" },
  { id: "blanqueria", nombre: "Blanquería", bajada: "Cama, baño y textiles" },
];

const PRECIOS = [
  { id: "hasta20", nombre: "Hasta $20.000", min: 0, max: 20000 },
  { id: "20a40", nombre: "$20.000 a $40.000", min: 20000, max: 40000 },
  { id: "mas40", nombre: "Más de $40.000", min: 40000, max: Infinity },
];

const ORDENES = [
  { id: "destacados", nombre: "Destacados" },
  { id: "precio-asc", nombre: "Menor precio" },
  { id: "precio-desc", nombre: "Mayor precio" },
  { id: "nombre", nombre: "Nombre (A-Z)" },
];

const RAIL = [
  "vajilla",
  "toallas",
  "sabanas",
  "frascos",
  "cubiertos",
  "almohadones",
];
const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const formatearPrecio = (n) => "$" + Math.round(n).toLocaleString("es-AR");
const precioFinal = (p) =>
  p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio;
const catDe = (id) => CATEGORIAS.find((c) => c.id === id) || CATEGORIAS[0];
const lineaDe = (id) => LINEAS.find((l) => l.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const cacheProductos = new Map();
const getProducto = (id) => cacheProductos.get(id);
let tiendaConfig = { categories: [], lines: [], total: 0 };
const cachear = (items) => {
  items.forEach((p) => {
    cacheProductos.delete(p.id);
    cacheProductos.set(p.id, p);
  });
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem("mundoshopsg_cart")) || [];
  } catch {
    saved = [];
  }
  const protectedIds = new Set(
    Array.isArray(saved) ? saved.slice(0, 40).map((i) => i?.id) : [],
  );
  items.forEach((p) => protectedIds.add(p.id));
  if (ES_NAV)
    [...document.querySelectorAll("[data-card]")]
      .slice(-32)
      .forEach((el) => protectedIds.add(el.dataset.card));
  while (cacheProductos.size > 100) {
    const id =
      [...cacheProductos.keys()].find((k) => !protectedIds.has(k)) ||
      cacheProductos.keys().next().value;
    cacheProductos.delete(id);
  }
};
const Tienda = {
  async consultar({
    filtros = {},
    orden = "destacados",
    cursor = null,
    limite = 16,
  } = {}) {
    const q = new URLSearchParams({
      action: "products",
      limit: String(Math.min(100, Math.max(1, limite))),
      orden,
    });
    Object.entries(filtros).forEach(([k, v]) => {
      if (v != null && String(v))
        q.set(k, k === "q" ? norm(v) : Array.isArray(v) ? v.join(",") : v);
    });
    if (cursor) q.set("cursor", cursor);
    const response = await window.fetch("api.php?" + q);
    const data = await response.json();
    if (!response.ok || data.error)
      throw new Error(data.error || "No pudimos cargar los productos.");
    cachear(data.items);
    return data;
  },
  contar(f = {}) {
    if (f.cat)
      return tiendaConfig.categories
        .filter((c) => [].concat(f.cat).includes(c.id))
        .reduce((s, c) => s + c.count, 0);
    if (f.linea)
      return tiendaConfig.lines
        .filter((c) => [].concat(f.linea).includes(c.linea))
        .reduce((s, c) => s + Number(c.n), 0);
    return tiendaConfig.total;
  },
};
async function cargarCarrito() {
  try {
    const saved = JSON.parse(localStorage.getItem("mundoshopsg_cart")) || [];
    const ids = Array.isArray(saved)
      ? [
          ...new Set(
            saved
              .filter((i) => i && typeof i.id === "string")
              .slice(0, 40)
              .map((i) => i.id),
          ),
        ]
      : [];
    if (ids.length)
      await Tienda.consultar({ filtros: { ids }, limite: ids.length });
  } catch {
    return;
  }
}
const varValida = (p, v) => (p.variantes.includes(v) ? v : p.variantes[0]);

const Cart = {
  KEY: "mundoshopsg_cart",
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v
        .slice(0, 40)
        .filter(
          (i) => i && getProducto(i.id) && Number.isFinite(i.qty) && i.qty >= 1,
        )
        .map((i) => {
          const p = getProducto(i.id);
          return {
            id: i.id,
            v: varValida(p, i.v),
            qty: Math.min(Math.floor(i.qty), p.stock),
          };
        })
        .filter((i) => i.qty > 0);
    } catch {
      return [];
    }
  },
  save(items) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(items));
    } catch (e) {
      void e;
    }
    if (ES_NAV) document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  add(producto, qty = 1, v) {
    if (!producto) return 0;
    const items = this.get();
    const variante = varValida(producto, v);
    const existing = items.find(
      (i) => i.id === producto.id && i.v === variante,
    );
    const enOtras = items
      .filter((i) => i.id === producto.id && i !== existing)
      .reduce((s, i) => s + i.qty, 0);
    const antes = existing ? existing.qty : 0;
    const max = Math.max(0, (producto.stock ?? 99) - enOtras);
    const despues = Math.min(antes + Math.max(1, Math.floor(qty) || 1), max);
    if (despues <= antes) return 0;
    if (existing) existing.qty = despues;
    else items.push({ id: producto.id, v: variante, qty: despues });
    this.save(items);
    return despues - antes;
  },
  setQty(id, v, qty) {
    const items = this.get();
    const it = items.find((i) => i.id === id && i.v === v);
    if (!it) return;
    const p = getProducto(id);
    const enOtras = items
      .filter((i) => i.id === id && i !== it)
      .reduce((s, i) => s + i.qty, 0);
    it.qty = Math.max(
      1,
      Math.min(Math.floor(qty) || 1, (p?.stock ?? 99) - enOtras),
    );
    this.save(items);
  },
  remove(id, v) {
    this.save(this.get().filter((i) => !(i.id === id && i.v === v)));
  },
  clear() {
    this.save([]);
  },
  count() {
    return this.get().reduce((s, i) => s + i.qty, 0);
  },
  total() {
    return this.get().reduce((s, i) => {
      const p = getProducto(i.id);
      return p ? s + precioFinal(p) * i.qty : s;
    }, 0);
  },
};

const ICO = {
  menos:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () =>
  ES_NAV && document.body?.dataset.modelo === "2" ? "2" : "1";
const catalogoUrl = () =>
  modelo() === "2" ? "catalogo-2.html" : "catalogo.html";

function badgeHTML(p) {
  if (p.descuento > 0)
    return `<span class="ficha__badge ficha__badge--oferta">-${p.descuento}%</span>`;
  if (p.stock <= 3)
    return '<span class="ficha__badge ficha__badge--pocas">Últimas unidades</span>';
  if (p.nuevo) return '<span class="ficha__badge">Nuevo</span>';
  return "";
}

function precioHTML(p, clase = "etiqueta") {
  const orig = p.descuento > 0 ? `<s>${formatearPrecio(p.precio)}</s>` : "";
  return `<span class="${clase}"><span class="etiqueta__precio">${formatearPrecio(precioFinal(p))}</span>${orig}</span>`;
}

function cardHTML(
  p,
  { tag = "li", revelar = true, anim = "subir", clase = "" } = {},
) {
  const estados = {
    subir: "opacity:0;transform:translateY(40px)",
    der: "opacity:0;transform:translateX(48px)",
  };
  const a = revelar
    ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"`
    : "";
  return `<${tag} class="card${clase ? ` ${clase}` : ""}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="1000" height="1000">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__amb">${esc(catDe(p.cat).nombre)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <div class="ficha__compra">
        ${precioHTML(p)}
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
    </div>
  </article>
</${tag}>`;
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

let revealsListos = false;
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

const refrescarST = () => {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
};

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
    const header = document.querySelector(".site-header");
    (header || document.body).appendChild(bd);
  }
  const desktopMq = window.matchMedia("(min-width: 1025px)");
  const close = () => {
    nav.classList.remove("open");
    bd.classList.remove("open");
    if (!desktopMq.matches) nav.setAttribute("inert", "");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
    nav.removeAttribute("role");
    nav.removeAttribute("aria-modal");
  };
  const open = () => {
    nav.classList.add("open");
    bd.classList.add("open");
    nav.removeAttribute("inert");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    nav.setAttribute("role", "dialog");
    nav.setAttribute("aria-modal", "true");
    nav.querySelector("a, button.cats__btn")?.focus();
  };
  toggle.addEventListener("click", () =>
    nav.classList.contains("open") ? close() : open(),
  );
  closeBtn?.addEventListener("click", () => {
    close();
    toggle.focus();
  });
  bd.addEventListener("click", close);
  nav.addEventListener("keydown", (e) => {
    if (nav.classList.contains("open")) atraparFoco(e, nav);
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      close();
      toggle.focus();
    }
  });
  const syncInert = () => {
    if (desktopMq.matches) {
      nav.removeAttribute("inert");
      if (nav.classList.contains("open")) close();
    } else if (!nav.classList.contains("open")) nav.setAttribute("inert", "");
  };
  desktopMq.addEventListener("change", syncInert);
  syncInert();
}

function initCatsMenu() {
  document.querySelectorAll("[data-cats]").forEach((item) => {
    const btn = item.querySelector("[data-cats-btn]");
    const panel = item.querySelector("[data-cats-panel]");
    if (!btn || !panel) return;
    const hover = window.matchMedia("(hover: hover) and (min-width: 1025px)");
    let t = 0;
    const abrir = () => {
      clearTimeout(t);
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      item.classList.add("abierto");
    };
    const cerrar = () => {
      clearTimeout(t);
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      item.classList.remove("abierto");
    };
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (panel.hidden) abrir();
      else cerrar();
    });
    item.addEventListener("mouseenter", () => {
      if (hover.matches) abrir();
    });
    item.addEventListener("mouseleave", () => {
      if (hover.matches) {
        clearTimeout(t);
        t = setTimeout(cerrar, 140);
      }
    });
    document.addEventListener("click", (e) => {
      if (!item.contains(e.target) && !panel.hidden) cerrar();
    });
    item.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        cerrar();
        btn.focus();
      }
    });
    item.addEventListener("focusout", (e) => {
      if (hover.matches && !item.contains(e.relatedTarget)) cerrar();
    });
  });
}

function initCuentas() {
  document.querySelectorAll("[data-cuenta-cat]").forEach((el) => {
    const n = Tienda.contar({ cat: [el.dataset.cuentaCat] });
    el.textContent =
      el.dataset.sufijo === "no"
        ? String(n)
        : plural(n, "producto", "productos");
  });
  document.querySelectorAll("[data-cuenta-linea]").forEach((el) => {
    const n = Tienda.contar({ linea: [el.dataset.cuentaLinea] });
    el.textContent =
      el.dataset.sufijo === "no"
        ? String(n)
        : plural(n, "producto", "productos");
  });
  document.querySelectorAll("[data-cuenta-total]").forEach((el) => {
    el.textContent = String(Tienda.contar({}));
  });
}

async function porIds(ids) {
  const r = await Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

async function initRailProductos() {
  const tracks = document.querySelectorAll("[data-rail-productos]");
  if (!tracks.length) return;
  const items = await porIds(RAIL);
  tracks.forEach((track) => {
    track.innerHTML = items.map((p) => cardHTML(p, { anim: "der" })).join("");
  });
}

function atraparFoco(e, cont) {
  if (e.key !== "Tab") return;
  const f = [
    ...cont.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((x) => x.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0],
    ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primero.focus();
  }
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  if (!Drawer.el) return;
  Drawer.foco = origen || document.activeElement;
  renderCarrito();
  Drawer.el.hidden = false;
  document.body.classList.add("no-scroll");
  requestAnimationFrame(() =>
    requestAnimationFrame(() => Drawer.el.classList.add("abierto")),
  );
  setTimeout(
    () => Drawer.panel?.querySelector("[data-cerrar-carrito]")?.focus(),
    60,
  );
}
function cerrarCarrito() {
  if (!Drawer.el || Drawer.el.hidden) return;
  Drawer.el.classList.remove("abierto");
  document.body.classList.remove("no-scroll");
  setTimeout(
    () => {
      Drawer.el.hidden = true;
    },
    reduceMotion ? 0 : 360,
  );
  Drawer.foco?.focus?.();
}
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map((i) => {
    const p = getProducto(i.id);
    const v =
      p.variantes.length > 1 ? ` (${p.varTipo.toLowerCase()}: ${i.v})` : "";
    return `- ${i.qty} x ${p.nombre}${v}: ${formatearPrecio(precioFinal(p) * i.qty)}`;
  });
  return `Hola! Quiero hacer este pedido en Mundo shop SG:\n${lineas.join("\n")}\nTotal: ${formatearPrecio(Cart.total())}`;
}
function renderCarrito() {
  const lista = document.querySelector("[data-carrito-lista]");
  if (!lista) return;
  const items = Cart.get();
  const vacio = document.querySelector("[data-carrito-vacio]");
  const pie = document.querySelector("[data-carrito-pie]");
  if (vacio) vacio.hidden = items.length > 0;
  if (pie) pie.hidden = !items.length;
  lista.innerHTML = items
    .map((i, k) => {
      const p = getProducto(i.id);
      const total = items
        .filter((x) => x.id === i.id)
        .reduce((s, x) => s + x.qty, 0);
      const v =
        p.variantes.length > 1 ? `${esc(p.varTipo)}: ${esc(i.v)} · ` : "";
      return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="1000" height="1000">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${v}${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-v="${esc(i.v)}" data-paso="-1" aria-label="Restar uno de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-v="${esc(i.v)}" data-paso="1" aria-label="Sumar uno de ${esc(p.nombre)}"${total >= p.stock ? " disabled" : ""}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(p.id)}" data-v="${esc(i.v)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
      </div>
    </li>`;
    })
    .join("");
  document.querySelectorAll("[data-carrito-total]").forEach((el) => {
    el.textContent = formatearPrecio(Cart.total());
  });
  document.querySelectorAll("[data-carrito-wsp]").forEach((a) => {
    a.href = items.length ? wspLink(pedidoTexto(items)) : wspLink();
  });
}
function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll("[data-cart-count]").forEach((b) => {
    b.textContent = n;
    b.hidden = n === 0;
    b.classList.remove("bump");
    void b.offsetWidth;
    if (n) b.classList.add("bump");
  });
}
function initCarrito() {
  Drawer.el = document.querySelector("[data-carrito]");
  Drawer.panel = Drawer.el?.querySelector(".drawer__panel");
  document
    .querySelectorAll("[data-abrir-carrito]")
    .forEach((b) => b.addEventListener("click", () => abrirCarrito(b)));
  if (!Drawer.el) return;
  Drawer.el.addEventListener("click", (e) => {
    if (
      e.target.closest("[data-cerrar-carrito]") ||
      e.target === Drawer.el.querySelector(".drawer__fondo")
    ) {
      cerrarCarrito();
      return;
    }
    const paso = e.target.closest("[data-linea]");
    if (paso) {
      const id = paso.dataset.linea;
      const v = paso.dataset.v;
      const it = Cart.get().find((x) => x.id === id && x.v === v);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(id, v);
        else Cart.setQty(id, v, n);
      }
      return;
    }
    const quitar = e.target.closest("[data-quitar]");
    if (quitar) {
      Cart.remove(quitar.dataset.quitar, quitar.dataset.v);
      return;
    }
    if (e.target.closest("[data-finalizar]"))
      showToast(
        "¡Genial! El pago online se activa al pasar la web a producción.",
      );
  });
  Drawer.el.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarCarrito();
    else if (Drawer.panel) atraparFoco(e, Drawer.panel);
  });
  document.querySelectorAll("[data-volver-catalogo]").forEach((a) => {
    a.href = catalogoUrl();
  });
  document.addEventListener("cart:updated", () => {
    renderCarrito();
    updateCartBadge();
  });
  renderCarrito();
  updateCartBadge();
  document
    .querySelectorAll("[data-cart-count]")
    .forEach((b) => b.classList.remove("bump"));
}

function agregar(id, qty, { v, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (Cart.get().length >= 40 && !Cart.get().some((i) => i.id === id)) {
    showToast(
      "Tu selección llegó a 40 artículos. Revisá el carrito antes de seguir.",
    );
    return;
  }
  if (p.stock <= 0) {
    showToast(
      "Ese producto se agotó por ahora. Preguntanos por WhatsApp cuándo vuelve.",
    );
    return;
  }
  const variante = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), variante);
  const extra = p.variantes.length > 1 ? ` (${variante})` : "";
  if (!n)
    showToast(`Ya tenés las ${p.stock} unidades disponibles en el carrito.`);
  else if (!comprar) showToast(`${p.nombre}${extra} quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
}

function initAcciones() {
  document.addEventListener("click", (e) => {
    const paso = e.target.closest("[data-stepper] [data-paso]");
    if (paso) {
      const input = paso.closest("[data-stepper]").querySelector("[data-cant]");
      if (!input) return;
      const max = Number(input.max) || 99;
      input.value = Math.min(
        max,
        Math.max(1, (Number(input.value) || 1) + Number(paso.dataset.paso)),
      );
      return;
    }
    const btn = e.target.closest("[data-add], [data-comprar]");
    if (btn && !btn.closest(".qv")) {
      const card = btn.closest("[data-card]");
      const id = btn.dataset.add || btn.dataset.comprar;
      const cant = card?.querySelector("[data-cant]");
      agregar(id, Number(cant?.value) || 1, {
        comprar: btn.hasAttribute("data-comprar"),
        origen: btn,
      });
      if (cant) cant.value = 1;
    }
  });
  document.addEventListener("input", (e) => {
    const input = e.target.closest("[data-cant]");
    if (!input) return;
    const max = Number(input.max) || 99;
    if (Number(input.value) > max) input.value = max;
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p, relacionados = []) {
  const datos = [
    ["Incluye", p.formato],
    [p.varTipo, p.variantes.join(" · ")],
    ["Ambiente", `${catDe(p.cat).nombre} · ${lineaDe(p.linea)?.nombre || ""}`],
    [
      "Disponibilidad",
      p.stock <= 3 ? `Quedan ${p.stock}` : `${p.stock} unidades`,
    ],
  ];
  const vars =
    p.variantes.length > 1
      ? `<fieldset class="qv__vars"><legend>Elegí ${esc(p.varTipo.toLowerCase())}</legend><div class="qv__chips">${p.variantes.map((v, i) => `<label class="var-chip"><input type="radio" name="qv-var" value="${esc(v)}"${i === 0 ? " checked" : ""}><span>${esc(v)}</span></label>`).join("")}</div></fieldset>`
      : "";
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="1000" height="1000">${badgeHTML(p)}<p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)} · ${esc(lineaDe(p.linea)?.nombre || "")}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    ${precioHTML(p, "etiqueta etiqueta--grande")}
    ${vars}
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola! Quiero consultar por «${p.nombre}» que vi en la web de Mundo shop SG.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por este producto</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También para ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map((r) => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="1000" height="1000"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join("")}</ul></div>` : ""}
  </div>`;
}
async function abrirQV(id, origen, { url = true } = {}) {
  const requestId = ++QV.request;
  let p = getProducto(id);
  let relacionados;
  try {
    if (!p)
      p = (await Tienda.consultar({ filtros: { ids: [id] }, limite: 1 }))
        .items[0];
    if (!p) return;
    relacionados = (
      await Tienda.consultar({
        filtros: { cat: p.cat, excluir: p.id },
        limite: 3,
      })
    ).items;
  } catch (e) {
    showToast(e.message);
    return;
  }
  if (requestId !== QV.request) return;
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p, relacionados);
  let schema = document.getElementById("product-schema");
  if (!schema) {
    schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.id = "product-schema";
    document.head.appendChild(schema);
  }
  schema.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nombre,
    image: new URL("images/" + p.img + ".webp", location.href).href,
    description: "Producto ilustrativo de la demo. " + p.desc,
    offers: {
      "@type": "Offer",
      price: precioFinal(p),
      priceCurrency: "ARS",
      availability:
        p.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: location.href,
    },
  });
  QV.panel?.setAttribute("aria-label", `Ficha: ${p.nombre}`);
  QV.cont.scrollTop = 0;
  QV.cont.querySelector(".qv__info")?.scrollTo?.(0, 0);
  QV.el.hidden = false;
  document.body.classList.add("no-scroll");
  requestAnimationFrame(() =>
    requestAnimationFrame(() => QV.el.classList.add("abierto")),
  );
  if (url) {
    const u = new URL(location.href);
    u.searchParams.set("producto", id);
    window.history.replaceState(null, "", u);
  }
  setTimeout(() => QV.panel?.querySelector("[data-cerrar-qv]")?.focus(), 60);
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove("abierto");
  document.body.classList.remove("no-scroll");
  setTimeout(
    () => {
      QV.el.hidden = true;
    },
    reduceMotion ? 0 : 320,
  );
  const u = new URL(location.href);
  u.searchParams.delete("producto");
  window.history.replaceState(null, "", u);
  if (devolver) QV.foco?.focus?.();
}
function initQuickView() {
  QV.request = 0;
  QV.el = document.querySelector("[data-qv-modal]");
  QV.panel = QV.el?.querySelector(".qv__panel");
  QV.cont = QV.el?.querySelector("[data-qv-cont]");
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-qv]");
    if (b && !b.closest(".dragging")) {
      e.preventDefault();
      abrirQV(b.dataset.qv, b);
    }
  });
  if (!QV.el) return;
  QV.el.addEventListener("click", (e) => {
    if (
      e.target.closest("[data-cerrar-qv]") ||
      e.target === QV.el.querySelector(".qv__fondo")
    ) {
      cerrarQV();
      return;
    }
    if (
      e.target.closest("[data-qv-add]") ||
      e.target.closest("[data-qv-comprar]")
    ) {
      const comprar = !!e.target.closest("[data-qv-comprar]");
      const cant = QV.cont.querySelector("[data-cant]");
      const v = QV.cont.querySelector('input[name="qv-var"]:checked')?.value;
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, Number(cant?.value) || 1, { v, comprar, origen: QV.foco });
      if (cant) cant.value = 1;
    }
  });
  QV.el.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarQV();
    else if (QV.panel) atraparFoco(e, QV.panel);
  });
  const pid = new URLSearchParams(location.search).get("producto");
  if (pid) abrirQV(pid, null, { url: false });
}

function initFloats() {
  const wsp = document.getElementById("wsp-float");
  const cart = document.getElementById("cart-float");
  const sync = () => {
    const scrolled = window.scrollY > 600;
    if (scrolled) wsp?.classList.add("visible");
    cart?.classList.toggle("visible", scrolled || Cart.count() > 0);
  };
  window.addEventListener("scroll", sync, { passive: true });
  document.addEventListener("cart:updated", sync);
  sync();
}

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false,
    moved = false,
    startX = 0,
    startScroll = 0,
    pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    if (e.target.closest("input, select")) return;
    dragging = true;
    moved = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startScroll = vp.scrollLeft;
  });
  vp.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < THRESHOLD) return;
    if (!moved) {
      moved = true;
      vp.classList.add("dragging");
      try {
        vp.setPointerCapture?.(pointerId);
      } catch (err) {
        void err;
      }
    }
    e.preventDefault();
    vp.scrollLeft = startScroll - dx;
  });
  const end = (e) => {
    if (!dragging || (e && pointerId !== null && e.pointerId !== pointerId))
      return;
    dragging = false;
    if (moved) {
      try {
        vp.releasePointerCapture?.(pointerId);
      } catch (err) {
        void err;
      }
      vp.classList.remove("dragging");
      const kill = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      vp.addEventListener("click", kill, { capture: true, once: true });
      setTimeout(
        () => vp.removeEventListener("click", kill, { capture: true }),
        0,
      );
    }
    pointerId = null;
    moved = false;
  };
  vp.addEventListener("pointerup", end);
  vp.addEventListener("pointercancel", end);
  vp.addEventListener("dragstart", (e) => e.preventDefault());
}

function initRails() {
  document.querySelectorAll("[data-rail-vp]").forEach((vp) => {
    initRailDrag(vp);
    const sec = vp.closest("section");
    const prev = sec?.querySelector("[data-rail-prev]");
    const next = sec?.querySelector("[data-rail-next]");
    const track = vp.querySelector(".rail-track");
    if (!prev || !next || !track) return;
    const paso = () => {
      const card = track.firstElementChild;
      const gap = parseFloat(window.getComputedStyle(track).columnGap) || 20;
      const w = card
        ? card.getBoundingClientRect().width + gap
        : vp.clientWidth * 0.8;
      return w * Math.max(1, Math.floor(vp.clientWidth / w) - 1);
    };
    const sync = () => {
      const inicio =
        parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
      prev.disabled = vp.scrollLeft <= inicio + 2;
      next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
    };
    prev.addEventListener("click", () =>
      vp.scrollBy({
        left: -paso(),
        behavior: reduceMotion ? "auto" : "smooth",
      }),
    );
    next.addEventListener("click", () =>
      vp.scrollBy({ left: paso(), behavior: reduceMotion ? "auto" : "smooth" }),
    );
    vp.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    sync();
  });
}

async function initCatalogo() {
  const raiz = document.querySelector("[data-catalogo]");
  if (!raiz) return;
  const grid = raiz.querySelector("[data-grid]");
  const mas = raiz.querySelector("[data-mas]");
  const contador = raiz.querySelector("[data-contador]");
  const vacio = raiz.querySelector("[data-vacio]");
  const buscador = document.querySelector("[data-buscar]");
  const orden = raiz.querySelector("[data-orden]");
  const limpiar = document.querySelectorAll("[data-limpiar]");
  const titulo = document.querySelector("[data-cat-titulo]");
  const miga = document.querySelector("[data-miga-cat]");
  const filtrosBtn = raiz.querySelector("[data-filtros-btn]");
  const filtrosPanel = raiz.querySelector("[data-filtros]");
  const POR_PAGINA = 16;
  const grupos = ["cat", "linea", "precio"];
  const validos = {
    cat: CATEGORIAS.map((c) => c.id),
    linea: LINEAS.map((l) => l.id),
    precio: PRECIOS.map((p) => p.id),
  };
  const estado = {
    cat: [],
    linea: [],
    precio: [],
    q: "",
    orden: "destacados",
    cursor: null,
  };

  const params = new URLSearchParams(location.search);
  grupos.forEach((g) => {
    estado[g] = [
      ...new Set(
        (params.get(g) || "").split(",").filter((v) => validos[g].includes(v)),
      ),
    ];
  });
  estado.q = (params.get("q") || "").slice(0, 60);
  estado.orden = ORDENES.some((o) => o.id === params.get("orden"))
    ? params.get("orden")
    : "destacados";

  const filtros = () => {
    const f = {};
    grupos.forEach((g) => {
      if (estado[g].length) f[g] = estado[g];
    });
    if (estado.q.trim()) f.q = estado.q.trim();
    return f;
  };
  const syncUrl = () => {
    const u = new URL(location.href);
    grupos.forEach((g) =>
      estado[g].length
        ? u.searchParams.set(g, estado[g].join(","))
        : u.searchParams.delete(g),
    );
    if (estado.q.trim()) u.searchParams.set("q", estado.q.trim());
    else u.searchParams.delete("q");
    if (estado.orden !== "destacados")
      u.searchParams.set("orden", estado.orden);
    else u.searchParams.delete("orden");
    window.history.replaceState(null, "", u);
    document
      .querySelectorAll(".gw-modelos__btn:not([aria-current])")
      .forEach((a) => {
        const s = new URLSearchParams(u.search);
        s.delete("producto");
        const qs = s.toString();
        a.href = a.getAttribute("href").split("?")[0] + (qs ? `?${qs}` : "");
      });
  };
  const syncControles = () => {
    raiz.querySelectorAll("input[data-f]").forEach((i) => {
      i.checked = estado[i.dataset.f].includes(i.value);
    });
    if (buscador && document.activeElement !== buscador)
      buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const lin =
      !cat && estado.linea.length === 1 ? lineaDe(estado.linea[0]) : null;
    if (titulo)
      titulo.textContent = cat
        ? cat.nombre
        : lin
          ? lin.nombre
          : estado.q.trim()
            ? `Resultados para «${estado.q.trim()}»`
            : "Toda la tienda";
    if (miga) {
      miga.textContent = cat ? cat.nombre : lin ? lin.nombre : "";
      miga.hidden = !(cat || lin);
    }
    const activos =
      grupos.reduce((n, g) => n + estado[g].length, 0) +
      (estado.q.trim() ? 1 : 0);
    limpiar.forEach((b) => {
      b.hidden = !activos;
    });
    if (filtrosBtn) {
      const a = filtrosBtn.querySelector("[data-activos]");
      if (a) a.textContent = activos ? `(${activos})` : "";
    }
    raiz.querySelectorAll("[data-desp-n]").forEach((el) => {
      const n = estado[el.dataset.despN].length;
      el.textContent = n ? `(${n})` : "";
    });
    raiz.querySelectorAll("[data-cuenta]").forEach((el) => {
      const [g, v] = el.dataset.cuenta.split(":");
      const f = filtros();
      f[g] = [v];
      const n = Tienda.contar(f);
      el.textContent = n;
      el.closest("label")?.classList.toggle(
        "chk--cero",
        n === 0 && !estado[g].includes(v),
      );
    });
    document.querySelectorAll("[data-cat-link]").forEach((a) => {
      const v = a.dataset.catLink;
      if (
        estado.cat.length === 1 &&
        estado.cat[0] === v &&
        !estado.linea.length &&
        !estado.precio.length
      )
        a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };
  let request = 0;
  let busy = false;
  const pintar = async (reiniciar = true) => {
    if (busy && !reiniciar) return;
    const ticket = ++request;
    busy = true;
    const f = filtros();
    if (reiniciar) {
      estado.cursor = null;
      grid.innerHTML = "";
    }
    grid.setAttribute("aria-busy", "true");
    if (mas) mas.disabled = true;
    try {
      const r = await Tienda.consultar({
        filtros: f,
        orden: estado.orden,
        cursor: estado.cursor,
        limite: POR_PAGINA,
      });
      if (ticket !== request) return;
      grid.insertAdjacentHTML(
        "beforeend",
        r.items.map((p) => cardHTML(p)).join(""),
      );
      while (grid.children.length > 48) grid.firstElementChild.remove();
      estado.cursor = r.cursor;
      if (contador)
        contador.textContent =
          plural(r.total, "producto", "productos") +
          " · " +
          grid.children.length +
          " en esta vista";
      if (vacio) vacio.hidden = r.total > 0;
      if (mas) {
        mas.hidden = !estado.cursor;
        mas.textContent = "Ver más";
      }
      revelarNuevos(grid);
      refrescarST();
    } catch (e) {
      if (ticket === request) {
        if (contador) contador.textContent = "No pudimos cargar los productos.";
        if (mas) {
          mas.hidden = false;
          mas.textContent = "Reintentar";
        }
        showToast(e.message);
      }
    } finally {
      if (ticket === request) {
        busy = false;
        grid.setAttribute("aria-busy", "false");
        if (mas) mas.disabled = false;
      }
    }
  };
  const cambiar = () => {
    syncUrl();
    syncControles();
    pintar(true);
  };

  raiz.querySelectorAll("input[data-f]").forEach((i) =>
    i.addEventListener("change", () => {
      const g = i.dataset.f;
      estado[g] = i.checked
        ? [...new Set([...estado[g], i.value])]
        : estado[g].filter((v) => v !== i.value);
      cambiar();
    }),
  );
  let tBus = 0;
  buscador?.addEventListener("input", () => {
    clearTimeout(tBus);
    tBus = setTimeout(() => {
      estado.q = buscador.value.slice(0, 60);
      cambiar();
    }, 180);
  });
  buscador?.closest("form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    estado.q = buscador.value.slice(0, 60);
    cambiar();
  });
  orden?.addEventListener("change", () => {
    estado.orden = orden.value;
    cambiar();
  });
  limpiar.forEach((b) =>
    b.addEventListener("click", () => {
      grupos.forEach((g) => {
        estado[g] = [];
      });
      estado.q = "";
      if (buscador) buscador.value = "";
      cambiar();
      buscador?.focus();
    }),
  );
  mas?.addEventListener("click", () => pintar(false));
  if (filtrosBtn && filtrosPanel) {
    filtrosBtn.addEventListener("click", () => {
      const abierto = filtrosBtn.getAttribute("aria-expanded") === "true";
      filtrosBtn.setAttribute("aria-expanded", String(!abierto));
      filtrosPanel.classList.toggle("abierto", !abierto);
      refrescarST();
    });
  }
  const desps = [...raiz.querySelectorAll("[data-desp]")];
  desps.forEach((d) =>
    d.addEventListener("toggle", () => {
      if (d.open)
        desps.forEach((o) => {
          if (o !== d) o.open = false;
        });
    }),
  );
  document.addEventListener("click", (e) => {
    desps.forEach((d) => {
      if (d.open && !d.contains(e.target)) d.open = false;
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape")
      desps.forEach((d) => {
        if (d.open) {
          d.open = false;
          d.querySelector("summary")?.focus();
        }
      });
  });
  syncUrl();
  syncControles();
  await pintar(true);
  if (location.hash === "#buscar" && buscador)
    setTimeout(() => buscador.focus(), 120);
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img)
    tl.from(img, { scale: 1.08, duration: 1.8, clearProps: "transform" }, 0);
  const toldo = hero.querySelector(".toldo__lona");
  if (toldo)
    tl.from(
      toldo,
      {
        scaleY: 0,
        transformOrigin: "50% 0%",
        duration: 0.8,
        ease: "power3.out",
        clearProps: "transform",
      },
      0,
    );
  const cartel = hero.querySelector(".cartel");
  if (cartel)
    tl.from(
      cartel,
      {
        y: -36,
        rotation: -3,
        opacity: 0,
        transformOrigin: "50% 0%",
        duration: 1.2,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity",
      },
      0.25,
    );
  const sello = hero.querySelector(".sello");
  if (sello)
    tl.from(
      sello,
      {
        scale: 0.92,
        rotation: -40,
        opacity: 0,
        duration: 1.3,
        clearProps: "transform,opacity",
      },
      0.3,
    );
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 18, opacity: 0, duration: 0.9 },
    0.35,
  )
    .from(
      hero.querySelectorAll("h1"),
      {
        y: 36,
        opacity: 0,
        filter: "blur(8px)",
        duration: 1.2,
        clearProps: "filter",
      },
      0.42,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 22, opacity: 0, duration: 1 },
      0.6,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 20,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        clearProps: "transform,opacity",
      },
      0.72,
    );
  const tags = hero.querySelectorAll(".tag-vid");
  if (tags.length)
    tl.from(
      tags,
      {
        rotation: -16,
        y: -14,
        opacity: 0,
        transformOrigin: "18px 0%",
        duration: 1.4,
        ease: "elastic.out(1, 0.55)",
        stagger: 0.14,
        clearProps: "transform,opacity",
      },
      0.85,
    );
  const filas = hero.querySelectorAll(".indice__fila");
  if (filas.length)
    tl.from(
      filas,
      {
        x: -28,
        opacity: 0,
        duration: 1,
        stagger: 0.08,
        clearProps: "transform,opacity",
      },
      0.7,
    );
}

function initMicro() {
  if (
    reduceMotion ||
    typeof gsap === "undefined" ||
    typeof ScrollTrigger === "undefined"
  )
    return;
  document.querySelectorAll("[data-parallax]").forEach((el) => {
    gsap.fromTo(
      el,
      { yPercent: -3 },
      {
        yPercent: 3,
        ease: "none",
        scrollTrigger: {
          trigger: el.closest("section") || el,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
  });
}

async function initAdmin() {
  const root = document.querySelector("[data-admin]");
  if (!root) return;
  const list = root.querySelector("[data-admin-list]");
  const search = root.querySelector("[data-admin-search]");
  const more = root.querySelector("[data-admin-more]");
  const back = root.querySelector("[data-admin-back]");
  const status = root.querySelector("[data-admin-status]");
  const cursors = [];
  let cursor = null,
    previous = null,
    request = 0,
    busy = false;
  const render = async (after = null) => {
    const ticket = ++request;
    busy = true;
    more.disabled = true;
    back.disabled = true;
    list.setAttribute("aria-busy", "true");
    try {
      const res = await Tienda.consultar({
        filtros: { q: search.value.trim().slice(0, 100) },
        cursor: after,
        limite: 100,
      });
      if (ticket !== request) return;
      previous = after;
      cursor = res.cursor;
      list.innerHTML = res.items
        .map(
          (p) =>
            `<div class="admin-row"><img src="images/${esc(p.img)}.webp" width="80" height="80" alt=""><div><strong>${esc(p.nombre)}</strong><small>${esc(catDe(p.cat).nombre)} · ${esc(p.id)}</small></div><span>${formatearPrecio(precioFinal(p))}</span><span>${p.stock} un.</span></div>`,
        )
        .join("");
      status.textContent = res.items.length
        ? `${res.items.length} productos en esta página · ${res.total} coincidencias`
        : "No encontramos productos. Probá otra búsqueda.";
      more.hidden = !cursor;
      more.textContent = "Ver más";
      back.hidden = !cursors.length;
    } catch (e) {
      status.textContent = e.message;
      more.hidden = false;
      more.textContent = "Reintentar";
    } finally {
      if (ticket === request) {
        busy = false;
        list.setAttribute("aria-busy", "false");
        more.disabled = false;
        back.disabled = false;
      }
    }
  };
  more.addEventListener("click", () => {
    if (!busy) {
      if (cursor) cursors.push(previous);
      render(cursor);
    }
  });
  back.addEventListener("click", () => {
    if (!busy && cursors.length) render(cursors.pop());
  });
  let timer;
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      cursors.length = 0;
      render(null);
    }, 250);
  });
  search.closest("form").addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    cursors.length = 0;
    render(null);
  });
  await render();
}

async function iniciar() {
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", () => ScrollTrigger.refresh());
  try {
    const response = await window.fetch("api.php?action=config");
    if (!response.ok) throw new Error("No pudimos cargar la tienda.");
    tiendaConfig = await response.json();
    initCuentas();
    await cargarCarrito();
    await initRailProductos();
    await initCatalogo();
    await initAdmin();
  } catch (e) {
    showToast(e.message);
  }
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initRails();
  initHeroMotion();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
}
