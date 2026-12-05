const BASE = location.pathname.includes("/producto/") ? "../" : "";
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
const getProducto = (id) => PRODUCTOS.find((p) => p.id === id);

const Cart = {
  KEY: "diblaatextil_cart",
  get() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch {
      return [];
    }
  },
  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  add(producto, qty = 1, talle) {
    if (!producto.stock || !producto.talles.includes(talle)) return false;
    const items = this.get();
    const reserved = items
      .filter((i) => i.id === producto.id)
      .reduce((sum, i) => sum + i.qty, 0);
    const available = Math.max(0, producto.stock - reserved);
    if (!available) return false;
    qty = safeQty(qty, available);
    const existing = items.find(
      (i) => i.id === producto.id && i.talle === talle,
    );
    if (existing)
      existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else
      items.push({
        id: producto.id,
        talle,
        qty: Math.min(qty, producto.stock ?? 99),
      });
    this.save(items);
    return true;
  },
  setQty(id, qty, talle) {
    const items = this.get();
    const it = items.find((i) => i.id === id && i.talle === talle);
    if (!it) return;
    const p = getProducto(id);
    const reserved = items
      .filter((i) => i.id === id && i.talle !== talle)
      .reduce((sum, i) => sum + i.qty, 0);
    it.qty = safeQty(qty, Math.max(1, (p?.stock ?? 99) - reserved));
    this.save(items);
  },
  remove(id, talle) {
    this.save(this.get().filter((i) => i.id !== id || i.talle !== talle));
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
  syncStock(productos) {
    const items = this.get();
    let changed = false;
    const filtered = items.filter((i) => {
      const p = productos.find((x) => x.id === i.id);
      if (!p || p.stock <= 0) {
        changed = true;
        return false;
      }
      if (i.qty > p.stock) {
        i.qty = p.stock;
        changed = true;
      }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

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

function initFloats() {
  const wsp = document.getElementById("wsp-float");
  const cart = document.getElementById("cart-float");
  const sync = () => {
    const scrolled = window.scrollY > 600 || wsp?.classList.contains("visible");
    wsp?.classList.toggle(
      "visible",
      scrolled || wsp.classList.contains("visible"),
    );
    cart?.classList.toggle("visible", scrolled || Cart.count() > 0);
  };
  window.addEventListener("scroll", sync, { passive: true });
  document.addEventListener("cart:updated", sync);
  cart?.addEventListener("click", openCartDrawer);
  sync();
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
document.addEventListener("cart:updated", updateCartBadge);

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
      } catch {
        vp.classList.add("dragging");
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
      } catch {
        vp.classList.remove("dragging");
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

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const WHATSAPP_NUMBER = "5491138226033";
let PRODUCTOS = [];
let CATEGORIAS = [];
const isModel2 = document.body.classList.contains("m2");
const pagina = document.body.dataset.pagina;
const catalogURL = isModel2 ? "catalogo-2.html" : "catalogo.html";
const state = {
  busy: false,
  cursor: null,
  items: [],
  total: 0,
  offset: 0,
  request: 0,
  controller: null,
};
const iconArrow =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
const safeQty = (qty, stock = 99) =>
  Math.max(1, Math.min(Math.floor(Number(qty) || 1), Math.max(1, stock), 99));
const catName = (id) =>
  CATEGORIAS.find((c) => c.id === id)?.nombre || "Productos";
function refresh() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}
function syncCache(extras = []) {
  const cartIds = new Set(Cart.get().map((i) => i.id));
  const selected = PRODUCTOS.filter((p) => cartIds.has(p.id));
  const visible = pagina === "admin" ? [] : state.items;
  PRODUCTOS = [
    ...new Map(
      [...selected, ...visible, ...extras.slice(0, 100)].map((p) => [p.id, p]),
    ).values(),
  ].slice(-100);
}

async function api(params = {}, signal) {
  const url = new URL(BASE + "api.php", window.location.href);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined)
      url.searchParams.set(k, String(v));
  });
  const res = await window.fetch(url, { signal, cache: "no-store" });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("No pudimos leer el catálogo. Probá de nuevo.");
  }
  if (!res.ok || data.error)
    throw new Error(data.error || "No pudimos cargar los productos.");
  return data;
}
function readFilters() {
  const form = document.getElementById("filters");
  if (!form) return {};
  return Object.fromEntries(new window.FormData(form).entries());
}
function applyFilters(filters) {
  const form = document.getElementById("filters");
  if (!form) return;
  ["cat", "q", "color", "max", "stock", "orden", "corte", "talle"].forEach(
    (key) => {
      const input = form.elements.namedItem(key);
      if (input)
        input.value = filters[key] || (key === "orden" ? "destacados" : "");
    },
  );
}
function updateURL(filters) {
  if (pagina === "home") return;
  const url = new URL(window.location.href);
  [
    "cat",
    "q",
    "color",
    "max",
    "stock",
    "orden",
    "corte",
    "talle",
    "cursor",
    "buscar",
  ].forEach((k) => url.searchParams.delete(k));
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== "destacados") url.searchParams.set(k, v);
  });
  window.history.replaceState({}, "", url);
  const crumb = document.getElementById("crumbCategory");
  if (crumb)
    crumb.textContent = filters.cat
      ? `Catálogo / ${catName(filters.cat)}`
      : "Catálogo";
  document.querySelectorAll("[data-category-links] a").forEach((a) => {
    if (new URL(a.href).searchParams.get("cat") === filters.cat)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.querySelectorAll(".gw-modelos__btn").forEach((a) => {
    const to = new URL(a.href);
    to.search = url.search;
    a.href = to.pathname + to.search;
  });
}
function stepper(p, cart = false, talle = "", initial = 1) {
  const qty = cart
    ? Cart.get().find((i) => i.id === p.id && i.talle === talle)?.qty || 1
    : initial;
  return `<div class="stepper" ${cart ? `data-cart-line="${esc(p.id)}" data-talle="${esc(talle)}"` : ""}><button type="button" data-qty="-1" aria-label="Restar una unidad de ${esc(p.nombre)}" ${qty <= 1 ? "disabled" : ""}>−</button><output aria-label="Cantidad">${qty}</output><button type="button" data-qty="1" aria-label="Sumar una unidad de ${esc(p.nombre)}" ${qty >= p.stock || p.stock <= 0 ? "disabled" : ""}>+</button></div>`;
}
function productCard(p, rail = false) {
  const entry = rail ? "der" : "subir";
  const motion = rail ? "translateX(40px)" : "translateY(32px)";
  return `<div class="prod-wrap" data-animate="${entry}" style="opacity:0;transform:${motion}"><article class="product-card" data-product="${esc(p.id)}"><div class="prod-photo ${p.referencia ? "reference-photo" : ""}"><button type="button" data-detail="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${esc(p.imagenes[0])}" width="1000" height="1000" alt="${esc(p.nombre)} — ${p.referencia ? "referencia compartida por la marca" : "fotografía ilustrativa"}"></button>${p.stock === 0 ? '<span class="prod-badge">Sin stock de muestra</span>' : ""}<span class="quick-label">VER PRENDA</span></div><div class="prod-info"><div class="prod-meta"><span>${esc(catName(p.categoria))}</span><span>${esc(p.color)}</span></div><h3><button class="prod-name" type="button" data-detail="${esc(p.id)}">${esc(p.nombre)}</button></h3><span class="prod-price">${formatearPrecio(precioFinal(p))}</span><div class="prod-actions">${stepper(p)}<button type="button" class="btn btn-buy prod-add" data-add="${esc(p.id)}" ${!p.stock ? "disabled" : ""}>${p.stock ? "Agregar" : "Sin stock"}</button></div><button class="prod-buy" type="button" data-buy="${esc(p.id)}" ${!p.stock ? "disabled" : ""}>Comprar ahora</button></div></article></div>`;
}
function adminRow(p) {
  return `<article class="admin-row" data-animate="subir" style="opacity:0;transform:translateY(32px)"><img src="${esc(p.imagenes[0])}" width="64" height="64" alt="${esc(p.nombre)}"><div><small>${esc(p.codigo)} / ${esc(catName(p.categoria))}</small><h3>${esc(p.nombre)}</h3></div><strong>${formatearPrecio(p.precio)}</strong><span class="admin-stock">${p.stock} un.<small>Stock de muestra</small></span><button type="button" class="icon-btn" data-detail="${esc(p.id)}" aria-label="Ver ficha de ${esc(p.nombre)}">${iconArrow}</button></article>`;
}
function renderProducts(items, append = false) {
  const target = document.getElementById("products");
  if (!target) return;
  if (!items.length && !append) {
    target.innerHTML =
      '<div class="empty-state" data-animate="subir" style="opacity:0;transform:translateY(32px)"><h3>Todavía no encontramos esa remera.</h3><p>Probá otro nombre o quitá algún filtro para volver a ver el catálogo.</p><button type="button" class="btn btn-dark" data-clear>Limpiar búsqueda</button></div>';
  } else {
    const html = items
      .map((p) =>
        pagina === "admin"
          ? adminRow(p)
          : productCard(p, pagina === "home" && !isModel2),
      )
      .join("");
    if (append) target.insertAdjacentHTML("beforeend", html);
    else target.innerHTML = html;
  }
  revelarNuevos(target);
  refresh();
}
async function loadProducts(more = false) {
  if (more && (state.busy || !state.cursor)) return;
  state.controller?.abort();
  state.controller = new window.AbortController();
  const request = ++state.request;
  state.busy = true;
  const moreButton = document.getElementById("loadMore");
  if (moreButton) moreButton.disabled = true;
  document.getElementById("products")?.setAttribute("aria-busy", "true");
  const params =
    pagina === "home"
      ? { featured: 1, limit: 6 }
      : { ...readFilters(), limit: pagina === "admin" ? 100 : 16 };
  if (more) params.cursor = state.cursor;
  try {
    const data = await api(params, state.controller.signal);
    if (request !== state.request) return;
    const append =
      more &&
      pagina !== "admin" &&
      state.items.length + data.items.length <= 48;
    if (!more) state.offset = 0;
    else if (!append) state.offset += state.items.length;
    state.items = append ? [...state.items, ...data.items] : data.items;
    state.total = data.total;
    state.cursor = data.nextCursor;
    syncCache();
    renderProducts(data.items, append);
    if (pagina !== "home") {
      applyFilters(data.filters);
      updateURL(data.filters);
      const count = document.getElementById("resultCount");
      if (count)
        count.textContent = data.total
          ? `${state.offset + 1}–${state.offset + state.items.length} de ${data.total} productos`
          : "0 productos";
    }
    if (moreButton) moreButton.hidden = !state.cursor;
    if (more && !append)
      document
        .getElementById("products")
        ?.scrollIntoView({ block: "start", behavior: "instant" });
  } catch (error) {
    if (error.name === "AbortError" || request !== state.request) return;
    if (!more)
      document.getElementById("products").innerHTML =
        `<div class="empty-state"><h3>El catálogo se está haciendo esperar.</h3><p>${esc(error.message)}</p><button type="button" class="btn btn-dark" data-retry>Volver a intentar</button></div>`;
    else showToast(error.message);
    const count = document.getElementById("resultCount");
    if (count) count.textContent = "No se pudo completar la consulta.";
  } finally {
    if (request === state.request) {
      state.busy = false;
      document.getElementById("products")?.removeAttribute("aria-busy");
      if (moreButton) moreButton.disabled = false;
    }
  }
}
function renderCategories() {
  document.querySelectorAll("[data-category-links]").forEach((el) => {
    el.innerHTML = CATEGORIAS.map(
      (c) =>
        `<a href="${catalogURL}?cat=${esc(c.id)}">${esc(c.nombre)}<span>${c.count}</span></a>`,
    ).join("");
  });
  const index = document.querySelector("[data-category-index]");
  if (index)
    index.innerHTML = CATEGORIAS.map(
      (c, i) =>
        `<div data-animate="escala" style="opacity:0;transform:scale(.94)"><a class="category-link" href="${catalogURL}?cat=${esc(c.id)}"><strong>${esc(c.nombre)}</strong><small>${["El punto de partida", "Textura con carácter", "Un toque propio", "Llevá más libertad"][i]}</small></a></div>`,
    ).join("");
  const select = document.getElementById("categoryFilter");
  if (select)
    select.insertAdjacentHTML(
      "beforeend",
      CATEGORIAS.map(
        (c) =>
          `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.count})</option>`,
      ).join(""),
    );
}
function initCategoriesMenu() {
  const button = document.getElementById("categoryToggle");
  const menu = document.getElementById("categoryMenu");
  if (!button || !menu) return;
  let timer;
  const open = () => {
    clearTimeout(timer);
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
  };
  const close = () => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  };
  button.addEventListener("click", () => (menu.hidden ? open() : close()));
  button.parentElement.addEventListener("mouseenter", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      open();
  });
  button.parentElement.addEventListener("mouseleave", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      timer = setTimeout(close, 140);
  });
  document.addEventListener("click", (e) => {
    if (!button.parentElement.contains(e.target)) close();
  });
  button.parentElement.addEventListener("focusout", (e) => {
    if (!button.parentElement.contains(e.relatedTarget)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      close();
      button.focus();
    }
  });
}
function initFilters() {
  const form = document.getElementById("filters");
  if (!form) return;
  const params = Object.fromEntries(
    new URL(window.location.href).searchParams.entries(),
  );
  applyFilters(params);
  let timer;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    loadProducts();
  });
  form.addEventListener("change", (e) => {
    if (e.target.tagName === "SELECT") {
      clearTimeout(timer);
      loadProducts();
    }
  });
  document.getElementById("search")?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadProducts(), 300);
  });
  document
    .getElementById("clearFilters")
    ?.addEventListener("click", clearFilters);
  document
    .getElementById("loadMore")
    ?.addEventListener("click", () => loadProducts(true));
  const toggle = document.getElementById("filterToggle");
  toggle?.addEventListener("click", () => {
    const open = form.classList.toggle("expanded");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Cerrar filtros −" : "Filtros +";
    if (open) form.scrollIntoView({ block: "start", behavior: "instant" });
    refresh();
  });
  if (params.buscar)
    document.getElementById("search")?.focus({ preventScroll: true });
}
function clearFilters() {
  document.getElementById("filters")?.reset();
  loadProducts();
}
let activeOverlay = null;
let previousFocus = null;
let detailRequest = 0;
function openOverlay(id) {
  if (activeOverlay) closeOverlay(false);
  if (document.getElementById("mainNav")?.classList.contains("open"))
    document.getElementById("navClose")?.click();
  previousFocus = document.activeElement;
  activeOverlay = document.getElementById(id);
  if (!activeOverlay) return;
  activeOverlay.hidden = false;
  document.body.classList.add("no-scroll");
  document
    .querySelectorAll("body > main,body > header,body > footer")
    .forEach((el) => (el.inert = true));
  activeOverlay.querySelector('[role="dialog"]')?.focus();
}
function closeOverlay(restore = true) {
  if (!activeOverlay) return;
  activeOverlay.hidden = true;
  activeOverlay = null;
  detailRequest++;
  document.body.classList.remove("no-scroll");
  document
    .querySelectorAll("body > main,body > header,body > footer")
    .forEach((el) => (el.inert = false));
  if (restore && previousFocus?.isConnected)
    previousFocus.focus({ preventScroll: true });
}
function trapFocus(e) {
  const nav = document.getElementById("mainNav");
  const scope = activeOverlay || (nav?.classList.contains("open") ? nav : null);
  if (!scope) return;
  if (e.key === "Escape" && activeOverlay) {
    closeOverlay();
    return;
  }
  if (e.key !== "Tab") return;
  const focusable = [
    ...scope.querySelectorAll(
      'a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]',
    ),
  ].filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
  const first = focusable[0],
    last = focusable.at(-1);
  if (!first) {
    e.preventDefault();
    return;
  }
  if (
    e.shiftKey &&
    (document.activeElement === first ||
      !focusable.includes(document.activeElement))
  ) {
    e.preventDefault();
    last.focus();
  } else if (
    !e.shiftKey &&
    (document.activeElement === last ||
      !focusable.includes(document.activeElement))
  ) {
    e.preventDefault();
    first.focus();
  }
}
async function hydrateCart() {
  const current = Cart.get();
  if (!current.length) return;
  const data = await api({
    ids: current.map((i) => i.id).join(","),
    limit: 100,
  });
  syncCache(data.items);
  const reserved = new Map();
  const cleaned = current.flatMap((line) => {
    const p = data.items.find((x) => x.id === line.id);
    const available = p ? p.stock - (reserved.get(p.id) || 0) : 0;
    if (!p || available <= 0 || !p.talles.includes(line.talle)) return [];
    const qty = safeQty(line.qty, available);
    reserved.set(p.id, (reserved.get(p.id) || 0) + qty);
    return [{ id: p.id, talle: line.talle, qty }];
  });
  if (JSON.stringify(cleaned) !== JSON.stringify(current)) Cart.save(cleaned);
}
function renderCart() {
  const target = document.getElementById("cartItems");
  if (!target) return;
  const lines = Cart.get();
  target.innerHTML = lines.length
    ? lines
        .map((i) => {
          const p = getProducto(i.id);
          if (!p) return "";
          return `<article class="cart-item"><img src="${esc(p.imagenes[0])}" width="80" height="90" alt="${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><p>Talle ${esc(i.talle)} · ${esc(p.color)}</p><p class="price">${formatearPrecio(precioFinal(p) * i.qty)}</p><div class="cart-item-controls">${stepper(p, true, i.talle)}<button type="button" class="text-link" data-remove="${esc(p.id)}" data-talle="${esc(i.talle)}">Quitar</button></div></div></article>`;
        })
        .join("")
    : `<div class="empty-state"><h3>Un lugar para tus favoritas.</h3><p>Elegí una remera y su talle para empezar.</p><a class="btn btn-dark" href="${catalogURL}">Volver al catálogo</a></div>`;
  document.getElementById("cartSummary").hidden = !lines.length;
  document.getElementById("cartTotal").textContent = formatearPrecio(
    Cart.total(),
  );
}
async function openCartDrawer() {
  openOverlay("cartOverlay");
  document.getElementById("cartItems").innerHTML =
    '<p class="loading-message">Actualizando tu selección…</p>';
  document.getElementById("cartSummary").hidden = true;
  try {
    await hydrateCart();
    renderCart();
  } catch (error) {
    document.getElementById("cartItems").innerHTML =
      `<div class="empty-state"><p>${esc(error.message)}</p><button type="button" class="btn btn-dark" data-cart-retry>Volver a intentar</button></div>`;
  }
}
async function showDetail(id, slug = false, initialQty = 1, buyNow = false) {
  openOverlay("productOverlay");
  const request = ++detailRequest;
  const target = document.getElementById("productDetail");
  target.innerHTML = '<p class="loading-message">Buscando el producto…</p>';
  try {
    const data = await api(
      slug ? { slug: id, limit: 1 } : { ids: id, limit: 1 },
    );
    if (request !== detailRequest) return;
    const p = data.items[0];
    if (!p) {
      closeOverlay();
      return;
    }
    syncCache([p]);
    const message = encodeURIComponent(
      `Hola DIBLAA TEXTIL, quiero consultar medidas y disponibilidad de ${p.nombre} (${p.codigo}).`,
    );
    target.innerHTML = `<div class="product-detail-grid" data-product="${esc(p.id)}"><div class="detail-photo ${p.referencia ? "reference-photo" : ""}"><img src="${esc(p.imagenes[0])}" width="1000" height="1000" alt="${esc(p.nombre)} — imagen de referencia"></div><div class="detail-copy"><span class="eyebrow">${esc(catName(p.categoria))} / ${esc(p.codigo)}</span><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><strong class="detail-price">${formatearPrecio(precioFinal(p))}</strong><p>Precio y stock de muestra.</p><dl><dt>Corte / color</dt><dd>${p.corte === "oversize" ? "Oversize" : "Clásico"} / ${esc(p.color)}</dd></dl><div class="field size-field"><label for="detailSize">Elegí tu talle</label><select id="detailSize" name="talle" required aria-describedby="sizeError"><option value="">Seleccioná un talle</option>${p.talles.map((s) => `<option>${esc(s)}</option>`).join("")}</select><span id="sizeError" role="alert" hidden>Elegí un talle antes de agregar.</span></div><div class="prod-actions">${stepper(p, false, "", initialQty)}<button class="btn btn-buy prod-add" type="button" ${buyNow ? "data-buy" : "data-add"}="${esc(p.id)}" ${!p.stock ? "disabled" : ""}>${buyNow ? "Comprar ahora" : "Agregar al carrito"}</button></div>${!buyNow ? `<button class="prod-buy" type="button" data-buy="${esc(p.id)}" ${!p.stock ? "disabled" : ""}>Comprar ahora</button>` : ""}<a class="text-link" href="https://wa.me/${WHATSAPP_NUMBER}?text=${message}" target="_blank" rel="noopener noreferrer">Consultar esta remera</a></div></div><div class="related" id="related" hidden><h3>También te puede interesar</h3><div class="related-items"></div></div>`;
    document
      .querySelector(".product-modal")
      .setAttribute("aria-label", p.nombre);
    let schema = document.getElementById("productSchema");
    if (!schema) {
      schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.id = "productSchema";
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nombre,
      description: "Producto y precio de muestra. " + p.descripcion,
      image: new URL(p.imagenes[0], window.location.href).href,
      offers: {
        "@type": "Offer",
        priceCurrency: "ARS",
        description: "Precio ilustrativo de demo; confirmar con la marca",
        price: precioFinal(p),
        availability:
          "https://schema.org/" + (p.stock ? "InStock" : "OutOfStock"),
      },
    });
    const similar = await api({ cat: p.categoria, limit: 3 });
    if (request !== detailRequest) return;
    const related = similar.items.filter((x) => x.id !== p.id).slice(0, 2);
    syncCache([p, ...related]);
    const relatedEl = document.getElementById("related");
    if (related.length && relatedEl) {
      relatedEl.hidden = false;
      relatedEl.querySelector(".related-items").innerHTML = related
        .map(
          (x) =>
            `<button type="button" class="related-item" data-detail="${esc(x.id)}"><img src="${esc(x.imagenes[0])}" width="50" height="50" alt="${esc(x.nombre)}"><span>${esc(x.nombre)}<strong>${formatearPrecio(precioFinal(x))}</strong></span></button>`,
        )
        .join("");
    }
  } catch (error) {
    if (request === detailRequest)
      target.innerHTML = `<div class="empty-state"><h3>La ficha no está disponible.</h3><p>${esc(error.message)}</p><button type="button" class="btn btn-dark" data-close-overlay>Volver al catálogo</button></div>`;
  }
}
function initInteractions() {
  document.addEventListener("keydown", trapFocus);
  document.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (
      button.hasAttribute("data-open-cart") ||
      button.hasAttribute("data-cart-retry")
    ) {
      openCartDrawer();
      return;
    }
    if (button.hasAttribute("data-close-overlay")) {
      closeOverlay();
      return;
    }
    if (button.dataset.detail) {
      showDetail(button.dataset.detail);
      return;
    }
    if (button.hasAttribute("data-clear")) {
      clearFilters();
      return;
    }
    if (button.hasAttribute("data-retry")) {
      loadProducts();
      return;
    }
    if (button.dataset.remove) {
      Cart.remove(button.dataset.remove, button.dataset.talle);
      renderCart();
      return;
    }
    if (button.dataset.qty) {
      const control = button.closest(".stepper");
      const cartId = control.dataset.cartLine;
      const p = getProducto(
        cartId || button.closest("[data-product]")?.dataset.product,
      );
      if (!p || !p.stock) return;
      const output = control.querySelector("output");
      const qty = safeQty(
        Number(output.value) + Number(button.dataset.qty),
        p.stock,
      );
      if (cartId) {
        Cart.setQty(cartId, qty, control.dataset.talle);
        renderCart();
      } else {
        output.value = qty;
        control.querySelector('[data-qty="-1"]').disabled = qty <= 1;
        control.querySelector('[data-qty="1"]').disabled = qty >= p.stock;
      }
      return;
    }
    if (button.dataset.add || button.dataset.buy) {
      const p = getProducto(button.dataset.add || button.dataset.buy);
      if (!p?.stock) return;
      if (Cart.get().length >= 40 && !Cart.get().some((i) => i.id === p.id)) {
        showToast(
          "Tu selección llegó a 40 productos distintos. Podés consultar el pedido por WhatsApp.",
        );
        return;
      }
      const qty = safeQty(
        button.closest("[data-product]")?.querySelector("output")?.value,
        p.stock,
      );
      const size = button
        .closest("[data-product]")
        ?.querySelector("#detailSize");
      if (!size) {
        showDetail(p.id, false, qty, Boolean(button.dataset.buy));
        return;
      }
      if (!p.talles.includes(size.value)) {
        size.setAttribute("aria-invalid", "true");
        document.getElementById("sizeError").hidden = false;
        size.focus();
        return;
      }
      size.removeAttribute("aria-invalid");
      document.getElementById("sizeError").hidden = true;
      if (!Cart.add(p, qty, size.value)) {
        showToast(
          "Ya seleccionaste todo el stock de muestra disponible de esta remera.",
        );
        return;
      }
      if (button.dataset.buy) openCartDrawer();
      else showToast(`${p.nombre}: se agregó a tu carrito.`);
    }
  });
  document.querySelectorAll(".overlay").forEach((el) =>
    el.addEventListener("click", (e) => {
      if (e.target === el) closeOverlay();
    }),
  );
  document.getElementById("checkout")?.addEventListener("click", () => {
    if (!Cart.count()) return;
    showToast(
      "¡Genial! El pago online se activa al pasar la web a producción.",
    );
  });
  document
    .querySelectorAll(".faq details")
    .forEach((el) => el.addEventListener("toggle", refresh));
  const nav = document.getElementById("mainNav");
  const syncNavRole = () => {
    const mobile = window.matchMedia("(max-width:768px)").matches;
    if (mobile) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
  };
  syncNavRole();
  window.addEventListener("resize", syncNavRole);
}
function initRailControls() {
  if (isModel2) return;
  const vp = document.getElementById("featuredViewport");
  if (!vp) return;
  initRailDrag(vp);
  const prev = document.getElementById("railPrev"),
    next = document.getElementById("railNext");
  if (!prev || !next) return;
  const sync = () => {
    prev.disabled = vp.scrollLeft <= 2;
    next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
  };
  prev.addEventListener("click", () =>
    vp.scrollBy({ left: -310, behavior: reduceMotion ? "instant" : "smooth" }),
  );
  next.addEventListener("click", () =>
    vp.scrollBy({ left: 310, behavior: reduceMotion ? "instant" : "smooth" }),
  );
  vp.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync);
  sync();
}
function initZoneMap() {
  const el = document.getElementById("zoneMap");
  if (!el || typeof L === "undefined") return;
  const center = [-34.658, -58.505];
  const map = L.map(el, {
    scrollWheelZoom: false,
    dragging: !window.matchMedia("(pointer: coarse)").matches,
    zoomControl: false,
  }).setView(center, 13);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  L.circle(center, {
    radius: 750,
    color: "#2B2A29",
    weight: 1,
    fillColor: "#C29B38",
    fillOpacity: 0.18,
    interactive: false,
  }).addTo(map);
  new window.ResizeObserver(() => map.invalidateSize()).observe(el);
}
async function initApp() {
  const canonicalGet = Cart.get.bind(Cart);
  let memoryCart = [];
  Cart.get = () => {
    const raw = canonicalGet();
    if (!Array.isArray(raw)) return [];
    const cleaned = [],
      seen = new Set();
    for (const line of raw.slice(0, 40)) {
      if (
        !line ||
        !/^dbl-\d{3,6}$/.test(line.id) ||
        !["S", "M", "L", "XL"].includes(line.talle) ||
        seen.has(line.id + ":" + line.talle) ||
        !Number.isFinite(line.qty) ||
        line.qty <= 0
      )
        continue;
      seen.add(line.id + ":" + line.talle);
      cleaned.push({ id: line.id, talle: line.talle, qty: safeQty(line.qty) });
    }
    return cleaned.length || raw.length ? cleaned : memoryCart;
  };
  Cart.save = (items) => {
    memoryCart = items;
    try {
      localStorage.setItem(Cart.KEY, JSON.stringify(items));
    } catch {
      memoryCart = items;
    }
    document.dispatchEvent(new CustomEvent("cart:updated"));
  };
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", refresh);
  initNav();
  initZoneMap();
  initCategoriesMenu();
  initModelBarScroll();
  initFloats();
  initInteractions();
  updateCartBadge();
  initHeroMotion();
  try {
    const config = await api({ action: "config" });
    CATEGORIAS = config.categories;
    renderCategories();
    initFilters();
    await loadProducts();
    initRailControls();
    hydrateCart()
      .then(updateCartBadge)
      .catch(() => {});
    const slug = new URL(window.location.href).searchParams.get("producto");
    if (slug && pagina !== "admin") showDetail(slug, true);
  } catch (error) {
    document.getElementById("products").innerHTML =
      `<div class="empty-state"><h3>No pudimos cargar el catálogo.</h3><p>${esc(error.message)}</p><a class="btn btn-dark" href="${esc(window.location.pathname)}">Volver a intentar</a></div>`;
  } finally {
    initReveals();
    if (typeof gsap === "undefined")
      document
        .querySelectorAll("[data-animate]")
        .forEach((el) => el.classList.add("in"));
  }
}
initApp();
