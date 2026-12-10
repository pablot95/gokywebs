"use strict";

const WHATSAPP_NUMBER = "5493524424665";
let PRODUCTOS = [];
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
const normalize = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

function sanitizeCart(value) {
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const item of value.slice(0, 100)) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !/^mg-\d{3,6}$/.test(item.id) ||
      !Number.isFinite(item.qty) ||
      item.qty < 1
    )
      continue;
    const qty = Math.min(99, Math.floor(item.qty));
    const found = result.find((p) => p.id === item.id);
    if (found) found.qty = Math.min(99, found.qty + qty);
    else if (result.length < 50) result.push({ id: item.id, qty });
  }
  return result;
}

let memoryCart = [];
const Cart = {
  KEY: "martingas_cart",
  get() {
    try {
      return sanitizeCart(JSON.parse(localStorage.getItem(this.KEY)) || []);
    } catch {
      return memoryCart;
    }
  },
  save(items) {
    memoryCart = sanitizeCart(items);
    try {
      localStorage.setItem(this.KEY, JSON.stringify(memoryCart));
    } catch {
      memoryCart = sanitizeCart(items);
    }
    if (typeof document !== "undefined")
      document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  add(producto, qty = 1) {
    if (!producto || producto.stock <= 0) return false;
    const items = this.get();
    const existing = items.find((i) => i.id === producto.id);
    qty = Math.max(1, Math.min(99, Math.floor(Number(qty)) || 1));
    if (existing)
      existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else if (items.length < 50)
      items.push({ id: producto.id, qty: Math.min(qty, producto.stock ?? 99) });
    else return false;
    this.save(items);
    return true;
  },
  setQty(id, qty) {
    const items = this.get();
    const it = items.find((i) => i.id === id);
    if (!it) return;
    const p = getProducto(id);
    it.qty = Math.max(
      1,
      Math.min(Math.floor(Number(qty)) || 1, p?.stock ?? 99),
    );
    this.save(items);
  },
  remove(id) {
    this.save(this.get().filter((i) => i.id !== id));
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

function shippingTotal(subtotal, quote) {
  if (
    !Number.isFinite(subtotal) ||
    subtotal <= 0 ||
    !quote?.available ||
    !Number.isFinite(quote.amount) ||
    quote.amount < 0
  )
    return null;
  return subtotal + quote.amount;
}

function cacheProducts(items) {
  const pinned = new Set(Cart.get().map((i) => i.id));
  const unique = new Map([...PRODUCTOS, ...items].map((p) => [p.id, p]));
  const all = [...unique.values()];
  PRODUCTOS = [
    ...all.filter((p) => pinned.has(p.id)),
    ...all.filter((p) => !pinned.has(p.id)).reverse(),
  ].slice(0, 100);
}

async function api(params, signal) {
  const response = await fetch("api.php?" + new URLSearchParams(params), {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "No pudimos completar la consulta.");
  return data;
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
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("hiding");
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

const animate =
  'data-animate="subir" style="opacity:0;transform:translateY(32px)"';
function stepper(id, qty = 1, context = "product", disabled = false) {
  return `<div class="stepper" data-stepper="${esc(id)}" data-context="${context}"><button type="button" data-step="-1" aria-label="Reducir cantidad de ${esc(id)}" ${disabled ? "disabled" : ""}>−</button><output aria-label="Cantidad">${qty}</output><button type="button" data-step="1" aria-label="Aumentar cantidad de ${esc(id)}" ${disabled ? "disabled" : ""}>+</button></div>`;
}

function cardHTML(p, admin = false) {
  if (admin)
    return `<article class="admin-row" ${animate}><div><small>${esc(p.id)}</small><button type="button" data-detail="${esc(p.id)}">${esc(p.nombre)}</button></div><div><small>Precio de muestra</small>${formatearPrecio(p.precio)}</div><div><small>Stock de muestra</small>${p.stock}</div><div><small>Presentación</small>${p.kg} kg</div></article>`;
  return `<article class="product-card" data-product="${esc(p.id)}" ${animate}><button type="button" class="prod-face" data-kg="${p.kg}" data-detail="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><span class="prod-kind">${p.kg === 45 ? "Tubo" : "Garrafa"} · gas licuado</span><span class="prod-code">MARTÍN GAS</span><span class="capacity">${p.kg}<small>kg</small></span></button><div class="prod-body"><button type="button" class="prod-title" data-detail="${esc(p.id)}">${esc(p.nombre)}</button><div class="prod-price"><strong>${formatearPrecio(precioFinal(p))}</strong><span>${p.stock > 0 ? "Precio de muestra" : "Sin stock de muestra"}</span></div><div class="prod-actions">${stepper(p.id, 1, "product", p.stock <= 0)}<button class="btn btn-buy prod-add" type="button" data-add="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock > 0 ? "Agregar" : "Sin stock"}</button></div><button class="prod-buy-now" type="button" data-buy="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>Comprar ahora</button></div></article>`;
}

let cursor = null;
let requestId = 0;
let searchAbort;
let shown = 0;
let reduceMotion = false;
let revealsListos = false;

function filterParams() {
  const form = document.getElementById("filters");
  const params = Object.fromEntries(new FormData(form));
  const cat = new URLSearchParams(location.search).get("cat");
  if (["garrafas", "tubos"].includes(cat)) params.cat = cat;
  return params;
}

async function renderCatalog(reset = true) {
  const grid = document.getElementById("products");
  if (!grid) return;
  const admin = document.body.dataset.pagina === "admin";
  const more = document.getElementById("loadMore");
  const count = document.getElementById("resultCount");
  searchAbort?.abort();
  searchAbort = new AbortController();
  const token = ++requestId;
  if (reset) {
    cursor = null;
    shown = 0;
  }
  more.disabled = true;
  count.textContent = "Buscando presentaciones…";
  grid.setAttribute("aria-busy", "true");
  const params = { ...filterParams(), limit: admin ? 100 : 16 };
  if (cursor) params.cursor = cursor;
  try {
    const data = await api(params, searchAbort.signal);
    if (token !== requestId) return;
    const first = shown + 1;
    shown += data.items.length;
    cacheProducts(data.items);
    cursor = data.nextCursor;
    if (reset || admin) grid.innerHTML = "";
    grid.insertAdjacentHTML(
      "beforeend",
      data.items.map((p) => cardHTML(p, admin)).join(""),
    );
    while (!admin && grid.children.length > 48) grid.firstElementChild.remove();
    if (!data.total)
      grid.innerHTML =
        '<div class="empty-state"><h3>No encontramos esa presentación.</h3><p>Probá con 10, 15 o 45 kg.</p><button class="btn btn-dark" type="button" data-reset-filters>Ver todos los productos</button></div>';
    count.textContent =
      admin && data.total
        ? `Mostrando ${first}–${shown} de ${data.total}`
        : `${data.total} ${data.total === 1 ? "presentación" : "presentaciones"} · ${Math.min(shown, 48)} visibles`;
    more.hidden = !cursor;
    const url = new URL(location.href);
    ["q", "kg", "orden", "cat"].forEach((key) => {
      const val = data.filters[key];
      if (val && val !== "presentacion") url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    });
    history.replaceState(null, "", url);
    if (revealsListos) revelarNuevos(grid);
    refreshLayout();
  } catch (error) {
    if (error.name === "AbortError") return;
    count.textContent = "No pudimos cargar el catálogo.";
    if (reset)
      grid.innerHTML =
        '<div class="empty-state"><h3>Probemos de nuevo.</h3><p>La conexión tardó más de lo esperado.</p><button type="button" class="btn btn-dark" data-retry>Reintentar</button></div>';
    else showToast("No pudimos cargar esta página. Volvé a intentar.");
  } finally {
    if (token === requestId) {
      more.disabled = false;
      grid.removeAttribute("aria-busy");
    }
  }
}

function resetFilters() {
  const form = document.getElementById("filters");
  if (!form) return;
  form.reset();
  const url = new URL(location.href);
  ["cat", "q", "kg", "orden"].forEach((k) => url.searchParams.delete(k));
  history.replaceState(null, "", url);
  renderCatalog(true);
}

function initCatalog() {
  const form = document.getElementById("filters");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  for (const name of ["q", "kg", "orden"]) {
    const el = form.elements.namedItem(name);
    const value = params.get(name);
    if (
      value &&
      (name === "q" || [...el.options].some((o) => o.value === value))
    )
      el.value = value.slice(0, 100);
  }
  let timer;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    renderCatalog(true);
  });
  form.querySelector("[name=q]").addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => renderCatalog(true), 300);
  });
  form.querySelectorAll("select").forEach((el) =>
    el.addEventListener("change", () => {
      clearTimeout(timer);
      renderCatalog(true);
    }),
  );
  document
    .getElementById("clearFilters")
    ?.addEventListener("click", resetFilters);
  document
    .getElementById("loadMore")
    ?.addEventListener("click", () => renderCatalog(false));
  document.querySelectorAll("[data-capacity]").forEach((el) =>
    el.addEventListener("click", () => {
      form.elements.namedItem("kg").value = el.dataset.capacity;
      renderCatalog(true);
    }),
  );
  return renderCatalog(true);
}

let openedOverlay = null;
let returnFocus = null;
function setPageInert(enabled) {
  document
    .querySelectorAll(
      "body > header, body > main, body > footer, .floats, .gw-modelos",
    )
    .forEach((el) => {
      el.inert = enabled;
    });
}
function openOverlay(id) {
  if (!openedOverlay) returnFocus = document.activeElement;
  if (openedOverlay) openedOverlay.hidden = true;
  openedOverlay = document.getElementById(id);
  if (!openedOverlay) return;
  openedOverlay.hidden = false;
  document.body.classList.add("no-scroll");
  setPageInert(true);
  openedOverlay.querySelector("[role=dialog]")?.focus();
}
function closeOverlay() {
  if (!openedOverlay) return;
  const wasProduct = openedOverlay.id === "productOverlay";
  openedOverlay.hidden = true;
  openedOverlay = null;
  document.body.classList.remove("no-scroll");
  setPageInert(false);
  if (wasProduct) {
    const url = new URL(location.href);
    url.searchParams.delete("producto");
    history.replaceState(null, "", url);
  }
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  else document.querySelector("[data-open-cart]")?.focus();
}
function trapFocus(e, root) {
  if (e.key !== "Tab") return;
  const focusable = [
    ...root.querySelectorAll(
      'a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]',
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
    (document.activeElement === first || document.activeElement === root)
  ) {
    e.preventDefault();
    last.focus();
  } else if (
    !e.shiftKey &&
    (document.activeElement === last || !root.contains(document.activeElement))
  ) {
    e.preventDefault();
    first.focus();
  }
}

async function ensureProduct(id) {
  let p = getProducto(id);
  if (p) return p;
  const data = await api({ ids: id, limit: 1 });
  cacheProducts([...PRODUCTOS, ...data.items]);
  return data.items[0];
}

async function openProduct(id) {
  try {
    const p = await ensureProduct(id);
    if (!p) {
      showToast("Esta presentación ya no está disponible.");
      return;
    }
    const related = PRODUCTOS.filter(
      (x) => x.categoria === p.categoria && x.id !== p.id,
    ).slice(0, 2);
    document.getElementById("productDetail").innerHTML =
      `<div class="detail-layout" data-product="${esc(p.id)}"><div class="detail-capacity" aria-label="${p.kg} kilogramos">${p.kg}<small>kg</small></div><div class="detail-copy"><p class="eyebrow">MARTÍN GAS · GAS LICUADO</p><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><p class="detail-price">${formatearPrecio(precioFinal(p))}</p><p class="demo-note">Precio y disponibilidad de muestra. La presentación se identifica por su capacidad; no se muestra una foto específica del envase.</p><div class="prod-actions">${stepper(p.id, 1, "product", p.stock <= 0)}<button type="button" class="btn btn-buy prod-add" data-add="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock > 0 ? "Agregar" : "Sin stock"}</button></div><button type="button" class="btn btn-outline" data-buy="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>Comprar ahora</button></div></div>${related.length ? `<div class="related-products"><p>Otra presentación</p>${related.map((r) => `<button type="button" data-detail="${esc(r.id)}">${esc(r.nombre)}</button>`).join("")}</div>` : ""}`;
    const url = new URL(location.href);
    url.searchParams.set("producto", p.slug);
    history.replaceState(null, "", url);
    openOverlay("productOverlay");
  } catch {
    showToast("No pudimos abrir el producto. Probá de nuevo.");
  }
}

let quote = null;
let selectedZone = "";
let shippingRequest = 0;
function paintShipping() {
  const result = document.getElementById("shippingResult");
  const label = quote
    ? quote.available
      ? formatearPrecio(quote.amount)
      : "A consultar"
    : "Elegí tu zona";
  if (result)
    result.innerHTML = `<span>Costo de envío</span><strong>${label}</strong>`;
  const select = document.getElementById("cartZone");
  if (select) select.value = selectedZone;
  const mainSelect = document.getElementById("shippingZone");
  if (mainSelect) mainSelect.value = selectedZone;
  updateCartTotals();
}
function updateCartTotals() {
  const subtotal = Cart.total();
  const total = shippingTotal(subtotal, quote);
  document.getElementById("cartSubtotal").textContent =
    formatearPrecio(subtotal);
  document.getElementById("cartShipping").textContent = quote
    ? quote.available
      ? formatearPrecio(quote.amount)
      : "A consultar"
    : "A calcular";
  document.getElementById("cartTotal").textContent =
    total === null ? "A calcular" : formatearPrecio(total);
  document.getElementById("checkout").disabled = total === null;
  document.getElementById("cartShippingStatus").textContent = quote?.available
    ? "Tarifa de ejemplo, a confirmar con el negocio."
    : quote
      ? "Consultá con Martín GAS la cobertura de esa localidad."
      : "Elegí tu zona para conocer el total.";
}
async function calculateShipping(zone) {
  const token = ++shippingRequest;
  selectedZone = zone;
  quote = null;
  paintShipping();
  if (!zone) {
    try {
      localStorage.removeItem("martingas_zone");
    } catch {
      selectedZone = "";
    }
    return;
  }
  const button = document.querySelector("#shippingForm button");
  if (button) {
    button.disabled = true;
    button.textContent = "Calculando…";
  }
  document.getElementById("cartShippingStatus").textContent =
    "Calculando envío…";
  try {
    const data = await api({ action: "shipping", zone });
    if (token !== shippingRequest) return;
    quote = data;
    try {
      localStorage.setItem("martingas_zone", zone);
    } catch {
      selectedZone = zone;
    }
    paintShipping();
  } catch (error) {
    if (token !== shippingRequest) return;
    selectedZone = "";
    quote = null;
    paintShipping();
    document.getElementById("cartShippingStatus").textContent =
      "No pudimos calcular el envío. Volvé a elegir la zona.";
    showToast(error.message || "No pudimos calcular el envío.");
  } finally {
    if (token === shippingRequest && button) {
      button.disabled = false;
      button.textContent = "Calcular envío";
    }
  }
}
function initShipping() {
  document.getElementById("shippingForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    calculateShipping(document.getElementById("shippingZone").value);
  });
  document
    .getElementById("shippingZone")
    ?.addEventListener("change", (e) => calculateShipping(e.target.value));
  document
    .getElementById("cartZone")
    ?.addEventListener("change", (e) => calculateShipping(e.target.value));
  try {
    const saved = localStorage.getItem("martingas_zone");
    if (["centro", "barrios", "otra"].includes(saved)) calculateShipping(saved);
  } catch {
    selectedZone = "";
  }
}
function renderCart() {
  const items = Cart.get();
  const box = document.getElementById("cartItems");
  box.innerHTML = items.length
    ? items
        .map((i) => {
          const p = getProducto(i.id);
          if (!p) return "";
          return `<article class="cart-item"><div class="cart-capacity">${p.kg}<span>kg</span></div><div><h3>${esc(p.nombre)}</h3><p>${formatearPrecio(precioFinal(p) * i.qty)}</p><div class="cart-item-controls">${stepper(p.id, i.qty, "cart")}<button class="cart-remove" type="button" data-remove="${esc(p.id)}">Quitar</button></div></div></article>`;
        })
        .join("")
    : '<div class="cart-empty"><h3>Tu pedido empieza acá.</h3><p>Elegí una garrafa o un tubo y calculá el envío.</p><button class="btn btn-buy" type="button" data-back-products>Ver productos</button></div>';
  document.getElementById("cartSummary").hidden = !items.length;
  updateCartTotals();
}
function openCartDrawer() {
  renderCart();
  const url = new URL(location.href);
  url.searchParams.delete("producto");
  history.replaceState(null, "", url);
  openOverlay("cartOverlay");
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
async function hydrateCart() {
  const ids = Cart.get().map((i) => i.id);
  if (!ids.length) return;
  try {
    const data = await api({ ids: ids.join(","), limit: 100 });
    cacheProducts([...PRODUCTOS, ...data.items]);
    Cart.syncStock(data.items);
  } catch {
    Cart.clear();
    showToast(
      "No pudimos recuperar el pedido guardado. Volvé a elegir los productos.",
    );
  }
}
function initInteractions() {
  document.addEventListener("click", async (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-reset-filters")) {
      resetFilters();
      return;
    }
    if (button.hasAttribute("data-retry")) {
      renderCatalog(true);
      return;
    }
    if (button.hasAttribute("data-open-cart")) {
      openCartDrawer();
      return;
    }
    if (button.hasAttribute("data-close-overlay")) {
      closeOverlay();
      return;
    }
    if (button.hasAttribute("data-back-products")) {
      closeOverlay();
      document.getElementById("productos")?.scrollIntoView();
      return;
    }
    if (button.dataset.detail) {
      openProduct(button.dataset.detail);
      return;
    }
    if (button.dataset.remove) {
      Cart.remove(button.dataset.remove);
      return;
    }
    if (button.dataset.step) {
      const control = button.closest("[data-stepper]");
      const p = getProducto(control.dataset.stepper);
      const output = control.querySelector("output");
      const n = Math.max(
        1,
        Math.min(
          Number(output.textContent) + Number(button.dataset.step),
          p?.stock ?? 99,
        ),
      );
      if (control.dataset.context === "cart") {
        const id = control.dataset.stepper,
          step = button.dataset.step;
        Cart.setQty(id, n);
        document
          .querySelector(
            `#cartItems [data-stepper="${id}"] [data-step="${step}"]`,
          )
          ?.focus();
      } else output.textContent = n;
      return;
    }
    const id = button.dataset.add || button.dataset.buy;
    if (id) {
      try {
        const p = await ensureProduct(id);
        const qty = Number(
          button.closest("[data-product]")?.querySelector("output")
            ?.textContent || 1,
        );
        const before = Cart.get().find((i) => i.id === id)?.qty || 0;
        if (!Cart.add(p, qty)) {
          showToast("No pudimos agregar esa presentación.");
          return;
        }
        const after = Cart.get().find((i) => i.id === id)?.qty || 0;
        showToast(
          after === before
            ? "Llegaste al stock de muestra de esta presentación."
            : `${p.nombre} agregada al pedido.`,
        );
        if (button.dataset.buy) openCartDrawer();
      } catch {
        showToast("No pudimos agregar el producto. Volvé a intentar.");
      }
    }
  });
  document.querySelectorAll(".overlay").forEach((el) =>
    el.addEventListener("click", (e) => {
      if (e.target === el) closeOverlay();
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (openedOverlay) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeOverlay();
      } else trapFocus(e, openedOverlay.querySelector("[role=dialog]"));
    }
    const nav = document.getElementById("mainNav");
    if (nav?.classList.contains("open")) trapFocus(e, nav);
  });
  document.getElementById("checkout").addEventListener("click", () => {
    if (shippingTotal(Cart.total(), quote) === null) return;
    showToast(
      "¡Genial! El pago online se activa al pasar la web a producción.",
    );
  });
  document.addEventListener("cart:updated", () => {
    updateCartBadge();
    if (openedOverlay?.id === "cartOverlay") renderCart();
  });
  window.addEventListener("storage", async (e) => {
    if (e.key === Cart.KEY) {
      await hydrateCart();
      updateCartBadge();
      if (openedOverlay?.id === "cartOverlay") renderCart();
    }
  });
  document
    .querySelectorAll("details")
    .forEach((el) => el.addEventListener("toggle", refreshLayout));
}
function refreshLayout() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    WHATSAPP_NUMBER,
    sanitizeCart,
    normalize,
    shippingTotal,
    Cart,
    precioFinal,
    formatearPrecio,
    cacheProducts,
    getProducto,
  };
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
    document.body.appendChild(bd);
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

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll("[data-hero-eyebrow]"),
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
      hero.querySelectorAll(".hero-actions > *"),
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
      hero.querySelectorAll(".hero-note, .hero-logo"),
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

function initFloats() {
  const wsp = document.getElementById("wsp-float");
  const cart = document.getElementById("cart-float");
  let hasScrolled = false;
  const sync = () => {
    const scrolled = hasScrolled || window.scrollY > 600;
    if (scrolled) hasScrolled = true;
    wsp?.classList.toggle("visible", scrolled);
    cart?.classList.toggle("visible", scrolled || Cart.count() > 0);
  };
  window.addEventListener("scroll", sync, { passive: true });
  document.addEventListener("cart:updated", sync);
  cart?.addEventListener("click", openCartDrawer);
  sync();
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

async function initApp() {
  reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", () => ScrollTrigger.refresh());
  initNav();
  initModelBarScroll();
  initInteractions();
  initHeroMotion();
  initShipping();
  initFloats();
  const nav = document.getElementById("mainNav");
  const navObserver = new MutationObserver(() => {
    const open = nav.classList.contains("open");
    if (open) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
    document.querySelector("main").inert = open;
    document.querySelector("footer").inert = open;
  });
  navObserver.observe(nav, { attributes: true, attributeFilter: ["class"] });
  const catalogPromise = initCatalog();
  await hydrateCart();
  updateCartBadge();
  await catalogPromise;
  initReveals();
  const slug = new URLSearchParams(location.search).get("producto");
  if (slug) {
    try {
      const data = await api({ slug, limit: 1 });
      if (data.items.length) {
        cacheProducts(data.items);
        openProduct(data.items[0].id);
      }
    } catch {
      showToast("No pudimos abrir ese producto.");
    }
  }
  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
}

if (typeof document !== "undefined") {
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (
      k === "f12" ||
      (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) ||
      (e.ctrlKey && k === "u")
    )
      e.preventDefault();
  });
  initApp().catch(() => {
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
    showToast(
      "Hubo un problema al iniciar. Recargá la página para volver a probar.",
    );
  });
}
