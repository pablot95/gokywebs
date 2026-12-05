const PRODUCTOS = [];
const CATEGORIAS = [];
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const model = document.body.dataset.modelo || "1";
const pageKind = document.body.dataset.pagina;
const catalogURL = model === "2" ? "catalogo-2.html" : "catalogo.html";
const formats = {
  pants: "Pants Ankle",
  tops: "Tops deportivos",
  calzas: "Calzas y bikers",
};
const state = {
  cursor: null,
  busy: false,
  serial: 0,
  count: 0,
  visible: [],
  controller: null,
};
let activeOverlay = null;
let returnFocus = null;
let detailVersion = 0;

function cacheProducts(items) {
  for (const p of items.slice(0, 100)) {
    const index = PRODUCTOS.findIndex((x) => x.id === p.id);
    if (index !== -1) PRODUCTOS.splice(index, 1);
    PRODUCTOS.push(p);
  }
  if (PRODUCTOS.length > 100) PRODUCTOS.splice(0, PRODUCTOS.length - 100);
}

async function api(params = {}, signal) {
  const url = new window.URL("api.php", window.location.href);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined)
      url.searchParams.set(key, String(value));
  });
  const response = await window.fetch(url, { signal, cache: "no-store" });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "No pudimos cargar los productos.");
  if (data.items) cacheProducts(data.items);
  return data;
}

function cleanCartItems(value) {
  if (!Array.isArray(value)) return [];
  const ids = new Set();
  return value
    .filter((item) => {
      if (
        !item ||
        !/^ns-\d{3,6}$/.test(item.id) ||
        !["S", "M", "L", "XL"].includes(String(item.talle)) ||
        ids.has(item.id + ":" + item.talle) ||
        !Number.isFinite(item.qty) ||
        item.qty < 1
      )
        return false;
      ids.add(item.id + ":" + item.talle);
      return true;
    })
    .slice(0, 40)
    .map((item) => ({
      id: item.id,
      talle: String(item.talle),
      qty: Math.min(99, Math.floor(item.qty)),
    }));
}

async function hydrateCart() {
  let original;
  try {
    original = JSON.parse(localStorage.getItem(Cart.KEY) || "[]");
  } catch {
    original = [];
  }
  const items = cleanCartItems(original);
  if (!items.length) {
    try {
      localStorage.setItem(Cart.KEY, "[]");
    } catch {
      showToast("El navegador no permite guardar el carrito.");
    }
    updateCartBadge();
    return;
  }
  const data = await api({ ids: items.map((p) => p.id).join(","), limit: 100 });
  const valid = items
    .filter((i) =>
      data.items.some((p) => p.id === i.id && variantStock(p, i.talle) > 0),
    )
    .map((i) => ({
      id: i.id,
      talle: i.talle,
      qty: Math.min(
        i.qty,
        variantStock(
          data.items.find((p) => p.id === i.id),
          i.talle,
        ),
      ),
    }));
  Cart.save(valid);
}

function cardHTML(p, rail = false) {
  return `<article class="product-card" data-product="${esc(p.id)}" data-animate="${rail ? "der" : "subir"}" style="opacity:0;transform:${rail ? "translateX(40px)" : "translateY(40px)"}"><div class="product-media"><button class="product-photo" type="button" data-open="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${esc(p.imagenes[0])}" width="1024" height="1024" alt="Foto ilustrativa de estilo: ${esc(p.nombre)}"></button><span class="format-tag">${esc(p.color)} · imagen ilustrativa</span><div class="product-info"><h3 class="product-name"><button type="button" data-open="${esc(p.id)}">${esc(p.nombre)}</button></h3><span class="price">${formatearPrecio(precioFinal(p))}</span></div></div><div class="product-copy"><label class="size-label">Talle<select class="product-size" aria-label="Talle de ${esc(p.nombre)}"><option value="">Elegí</option>${p.talles.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select></label><div class="prod-actions"><div class="stepper"><button type="button" data-step="-1" aria-label="Reducir cantidad de ${esc(p.nombre)}">−</button><output class="qty" aria-label="Cantidad">1</output><button type="button" data-step="1" aria-label="Aumentar cantidad de ${esc(p.nombre)}">+</button></div><button class="prod-add" type="button" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar</button><button class="buy-now" type="button" data-buy="${esc(p.id)}">Comprar ahora</button></div></div></article>`;
}

function adminHTML(p) {
  return `<article class="admin-row" data-animate="subir" style="opacity:0;transform:translateY(24px)"><img src="${esc(p.imagenes[0])}" width="64" height="64" alt="Imagen de muestra de ${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><small>${esc(p.id)} · ${esc(formats[p.categoria])}</small></div><strong>${formatearPrecio(p.precio)}</strong><button class="text-link" type="button" data-open="${esc(p.id)}">Ver ficha</button></article>`;
}

async function initCategories() {
  const data = await api({ action: "config" });
  CATEGORIAS.push(...data.categories);
  const current = new window.URLSearchParams(window.location.search).get("cat");
  const panel = document.getElementById("categoryPanel");
  if (panel)
    panel.innerHTML =
      CATEGORIAS.map(
        (cat) =>
          `<a href="${catalogURL}?cat=${cat.id}"${current === cat.id ? ' aria-current="page"' : ""}><span>${esc(cat.nombre)}</span><span>${cat.count}</span></a>`,
      ).join("") + `<a href="${catalogURL}">Ver todo el catálogo</a>`;
  const index = document.getElementById("categoryIndex");
  if (index)
    index.innerHTML = CATEGORIAS.map(
      (cat) =>
        `<a href="${catalogURL}?cat=${cat.id}"><span>${esc(cat.nombre)}</span><small>${cat.count} opciones</small></a>`,
    ).join("");
  const select = document.getElementById("category");
  if (select)
    select.innerHTML += CATEGORIAS.map(
      (cat) => `<option value="${cat.id}">${esc(cat.nombre)}</option>`,
    ).join("");
}

function initCategoryMenu() {
  const toggle = document.getElementById("categoryToggle");
  const panel = document.getElementById("categoryPanel");
  const menu = toggle?.parentElement;
  if (!toggle || !panel || !menu) return;
  let timer;
  const set = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", (event) => {
    const desktopPointer =
      window.matchMedia("(min-width:769px) and (hover:hover)").matches &&
      event.detail > 0;
    set(desktopPointer || panel.hidden);
  });
  toggle.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      set(true);
      panel.querySelector("a")?.focus();
    }
  });
  menu.addEventListener("mouseenter", () => {
    clearTimeout(timer);
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      set(true);
  });
  menu.addEventListener("mouseleave", () => {
    if (window.innerWidth > 768) timer = setTimeout(() => set(false), 120);
  });
  menu.addEventListener("focusout", () => {
    timer = setTimeout(() => {
      if (!menu.contains(document.activeElement)) set(false);
    }, 120);
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) set(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      set(false);
      toggle.focus();
    }
  });
}

async function initFeatured() {
  const container = document.getElementById("featuredProducts");
  if (!container) return;
  try {
    const data = await api({ featured: 1, limit: 6 });
    container.innerHTML = data.items
      .map((p) => cardHTML(p, model === "1"))
      .join("");
    if (model === "1") {
      const vp = document.getElementById("featureRail");
      initRailDrag(vp);
      const prev = document.getElementById("railPrev");
      const next = document.getElementById("railNext");
      const sync = () => {
        const inicio =
          parseFloat(window.getComputedStyle(container).paddingInlineStart) ||
          0;
        prev.disabled = vp.scrollLeft <= inicio + 2;
        next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
      };
      prev.addEventListener("click", () =>
        vp.scrollBy({
          left: -vp.clientWidth * 0.7,
          behavior: reduceMotion ? "instant" : "smooth",
        }),
      );
      next.addEventListener("click", () =>
        vp.scrollBy({
          left: vp.clientWidth * 0.7,
          behavior: reduceMotion ? "instant" : "smooth",
        }),
      );
      vp.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      sync();
    }
  } catch {
    container.innerHTML = `<div class="empty-state"><p>No pudimos cargar la selección.</p><a class="text-link" href="${catalogURL}">Abrir el catálogo</a></div>`;
  }
}

function readFilters() {
  const form = document.getElementById("filters");
  if (!form) return {};
  return Object.fromEntries(new window.FormData(form));
}

function syncFilterURL(filters) {
  const url = new window.URL(window.location.href);
  ["cat", "q", "talle", "marca", "color", "max", "orden", "sub"].forEach(
    (key) => url.searchParams.delete(key),
  );
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "destacados") url.searchParams.set(key, value);
  });
  window.history.replaceState({}, "", url);
  document.querySelectorAll(".gw-modelos__btn").forEach((link) => {
    const target = new window.URL(
      link.getAttribute("href"),
      window.location.href,
    );
    target.search = url.search;
    link.href = target.pathname.split("/").pop() + target.search;
  });
  document.querySelectorAll("#categoryPanel a").forEach((link) => {
    if (
      new window.URL(link.href).searchParams.get("cat") === filters.cat &&
      filters.cat
    )
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

async function loadCatalog(reset = false) {
  const container = document.getElementById("catalogProducts");
  if (!container || (state.busy && !reset)) return;
  if (reset) {
    state.controller?.abort();
    state.cursor = null;
    state.count = 0;
    state.visible = [];
  }
  const controller = new window.AbortController();
  state.controller = controller;
  const serial = ++state.serial;
  state.busy = true;
  const more = document.getElementById("loadMore");
  const count = document.getElementById("resultCount");
  const status = document.getElementById("catalogStatus");
  more.disabled = true;
  container.setAttribute("aria-busy", "true");
  if (reset) {
    container.innerHTML = '<p class="loading">Preparando la selección…</p>';
    count.textContent = "Buscando productos…";
  }
  status.textContent = "";
  try {
    const filters = readFilters();
    const data = await api(
      {
        ...filters,
        limit: pageKind === "admin" ? 100 : 16,
        cursor: state.cursor,
      },
      controller.signal,
    );
    if (serial !== state.serial) return;
    const normalized = data.filters;
    const form = document.getElementById("filters");
    Object.entries(normalized).forEach(([key, value]) => {
      if (form.elements.namedItem(key))
        form.elements.namedItem(key).value = value || "";
    });
    syncFilterURL(normalized);
    const category = CATEGORIAS.find((c) => c.id === normalized.cat);
    document.getElementById("breadcrumbCategory").textContent = category
      ? `Catálogo / ${category.nombre}`
      : "Catálogo";
    if (reset || pageKind === "admin") {
      container.innerHTML = "";
      state.visible = [];
    }
    state.cursor = data.nextCursor;
    state.count += data.items.length;
    state.visible.push(...data.items.map((p) => p.id));
    container.insertAdjacentHTML(
      "beforeend",
      data.items
        .map((p) => (pageKind === "admin" ? adminHTML(p) : cardHTML(p)))
        .join(""),
    );
    while (state.visible.length > (pageKind === "admin" ? 100 : 96)) {
      state.visible.shift();
      container.firstElementChild?.remove();
    }
    count.textContent = `${data.total} ${data.total === 1 ? "producto" : "productos"}${category ? " · " + category.nombre : ""}`;
    more.hidden = !state.cursor;
    more.textContent = "Ver más";
    status.textContent = data.total
      ? `Mostrando ${state.count - state.visible.length + 1}–${state.count} de ${data.total} productos.`
      : "";
    if (!data.items.length && reset)
      container.innerHTML =
        '<div class="empty-state"><h3>Probemos con otra búsqueda.</h3><p>No hay productos que coincidan con esos filtros.</p><button class="btn" type="button" data-reset>Ver todos los productos</button></div>';
    revelarNuevos(container);
    refreshMotion();
  } catch (error) {
    if (error.name === "AbortError" || serial !== state.serial) return;
    if (reset)
      container.innerHTML =
        '<div class="empty-state"><h3>No pudimos abrir el catálogo.</h3><p>Revisá tu conexión y volvé a intentarlo.</p><button class="btn" type="button" data-retry>Reintentar</button></div>';
    status.textContent =
      "No se pudieron cargar los productos. Podés volver a intentarlo.";
    more.hidden = reset;
  } finally {
    if (serial === state.serial) {
      state.busy = false;
      more.disabled = false;
      container.setAttribute("aria-busy", "false");
    }
  }
}

async function initCatalog() {
  const form = document.getElementById("filters");
  if (!form) return;
  const fromURL = new window.URLSearchParams(window.location.search);
  if (fromURL.has("q"))
    form.querySelector("input")?.focus({ preventScroll: true });
  ["cat", "q", "talle", "marca", "color", "orden", "max"].forEach((key) => {
    const el = form.elements.namedItem(key);
    const value = fromURL.get(key);
    if (value !== null && el) el.value = value;
  });
  let timer;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(timer);
    loadCatalog(true);
  });
  form.querySelector("input").addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadCatalog(true), 250);
  });
  form.querySelectorAll("select").forEach((select) =>
    select.addEventListener("change", () => {
      clearTimeout(timer);
      loadCatalog(true);
    }),
  );
  document
    .getElementById("clearFilters")
    .addEventListener("click", clearFilters);
  document
    .getElementById("loadMore")
    .addEventListener("click", () => loadCatalog());
  window.addEventListener("popstate", () => {
    const params = new window.URLSearchParams(window.location.search);
    form.reset();
    ["cat", "q", "talle", "marca", "color", "orden", "max"].forEach((key) => {
      const el = form.elements.namedItem(key);
      if (el && params.has(key)) el.value = params.get(key);
    });
    loadCatalog(true);
  });
  await loadCatalog(true);
}

function clearFilters() {
  document.getElementById("filters")?.reset();
  loadCatalog(true);
}

function refreshMotion() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}

function focusables(container) {
  return [
    ...container.querySelectorAll(
      'a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]',
    ),
  ].filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
}

function openOverlay(overlay) {
  if (activeOverlay === overlay) return;
  if (activeOverlay) activeOverlay.hidden = true;
  else returnFocus = document.activeElement;
  activeOverlay = overlay;
  overlay.hidden = false;
  document.body.classList.add("no-scroll");
  document.querySelector("main").inert = true;
  document.querySelector(".site-header").inert = true;
  document.querySelector(".site-footer").inert = true;
  document.querySelector(".gw-modelos")?.setAttribute("inert", "");
  document.querySelector(".floats")?.setAttribute("inert", "");
  focusables(overlay)[0]?.focus();
}

function closeOverlay() {
  if (!activeOverlay) return;
  const wasProduct = activeOverlay.id === "productOverlay";
  activeOverlay.hidden = true;
  activeOverlay = null;
  detailVersion++;
  document.body.classList.remove("no-scroll");
  document.querySelector("main").inert = false;
  document.querySelector(".site-header").inert = false;
  document.querySelector(".site-footer").inert = false;
  document.querySelector(".gw-modelos")?.removeAttribute("inert");
  document.querySelector(".floats")?.removeAttribute("inert");
  if (wasProduct) {
    const url = new window.URL(window.location.href);
    url.searchParams.delete("producto");
    window.history.replaceState({}, "", url);
  }
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  else document.querySelector(".brand")?.focus({ preventScroll: true });
}

async function resolveProduct(id) {
  const cached = getProducto(id);
  if (cached) return cached;
  const data = await api({ ids: id, limit: 1 });
  return data.items[0];
}

async function openProduct(id) {
  try {
    const p = await resolveProduct(id);
    if (!p) {
      showToast("Ese producto ya no está en el catálogo.");
      return;
    }
    const version = ++detailVersion;
    const detail = document.getElementById("productDetail");
    detail.innerHTML = `<div class="detail-grid"><figure class="detail-photo"><img src="${esc(p.imagenes[0])}" alt="Foto ilustrativa de estilo: ${esc(p.nombre)}" width="1024" height="1024"></figure><div class="detail-copy"><p class="eyebrow">${esc(formats[p.categoria])} · ${esc(p.marca)}</p><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><span class="price">${formatearPrecio(p.precio)}</span><p class="demo-note">Foto de estilo ilustrativa: no representa el modelo ni su color exacto. Precio, talles y stock de muestra; consultá los datos reales.</p><label class="size-label">Elegí tu talle<select class="product-size"><option value="">Seleccionar talle</option>${p.talles.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select></label><div class="stepper"><button type="button" data-step="-1" aria-label="Reducir cantidad">−</button><output class="qty">1</output><button type="button" data-step="1" aria-label="Aumentar cantidad">+</button></div><button class="prod-add" type="button" data-add="${esc(p.id)}">Agregar al carrito</button><button class="btn" type="button" data-buy="${esc(p.id)}">Comprar ahora</button></div></div><div class="detail-service"><p>¿Querés conocer este modelo?</p><a class="text-link" href="https://wa.me/5491128624692?text=${encodeURIComponent("Hola Neutral Sports, quiero consultar por " + p.nombre + ".")}" target="_blank" rel="noopener noreferrer">Consultar por este modelo</a></div><div class="similar" id="similarProducts" hidden></div>`;
    document
      .querySelector(".product-dialog")
      .setAttribute("aria-label", p.nombre);
    let schema = document.getElementById("productSchema");
    if (!schema) {
      schema = document.createElement("script");
      schema.id = "productSchema";
      schema.type = "application/ld+json";
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nombre,
      image: new window.URL(p.imagenes[0], window.location.href).href,
      description: "Producto de demostración, sin venta real. " + p.descripcion,
      offers: {
        "@type": "Offer",
        priceCurrency: "ARS",
        price: p.precio,
        availability: "https://schema.org/OutOfStock",
        url: new window.URL(
          catalogURL + "?producto=" + p.slug,
          window.location.href,
        ).href,
      },
    });
    if (p.imagenes.length > 1) {
      const photo = detail.querySelector(".detail-photo");
      const gallery = document.createElement("div");
      gallery.className = "gallery-thumbs";
      gallery.innerHTML = p.imagenes
        .map(
          (src, i) =>
            `<button type="button" aria-label="Ver foto ${i + 1}"><img src="${esc(src)}" width="64" height="64" alt="Vista ${i + 1}"></button>`,
        )
        .join("");
      gallery.querySelectorAll("button").forEach((b, i) =>
        b.addEventListener("click", () => {
          photo.querySelector("img").src = p.imagenes[i];
        }),
      );
      photo.appendChild(gallery);
    }
    openOverlay(document.getElementById("productOverlay"));
    const url = new window.URL(window.location.href);
    url.searchParams.set("producto", p.slug);
    window.history.replaceState({}, "", url);
    const data = await api({ cat: p.categoria, limit: 4 });
    if (version !== detailVersion) return;
    const similar = data.items.filter((x) => x.id !== p.id).slice(0, 3);
    const container = document.getElementById("similarProducts");
    if (container && similar.length) {
      container.hidden = false;
      container.innerHTML =
        "<h3>Para seguir explorando</h3>" +
        similar
          .map(
            (x) =>
              `<button type="button" data-open="${esc(x.id)}">${esc(x.nombre)} · ${formatearPrecio(x.precio)}</button>`,
          )
          .join("");
    }
  } catch {
    showToast("No pudimos cargar la ficha. Probá de nuevo.");
  }
}

function renderCart() {
  const items = cleanCartItems(Cart.get());
  const container = document.getElementById("cartItems");
  document.getElementById("cartSummary").hidden = !items.length;
  document.getElementById("checkout").disabled = !items.length;
  document.getElementById("cartTotal").textContent = formatearPrecio(
    Cart.total(),
  );
  container.innerHTML = items.length
    ? items
        .map((item) => {
          const p = getProducto(item.id);
          if (!p) return "";
          return `<article class="cart-line"><img src="${esc(p.imagenes[0])}" alt="${esc(p.nombre)}" width="72" height="72"><div><h3>${esc(p.nombre)}</h3><p class="cart-size">Talle ${esc(item.talle)}</p><strong>${formatearPrecio(precioFinal(p))}</strong><div class="cart-stepper"><button type="button" data-cart-qty="${esc(p.id)}" data-talle="${esc(item.talle)}" data-delta="-1" aria-label="Reducir ${esc(p.nombre)} talle ${esc(item.talle)}">−</button><span>${item.qty}</span><button type="button" data-cart-qty="${esc(p.id)}" data-talle="${esc(item.talle)}" data-delta="1" aria-label="Aumentar ${esc(p.nombre)} talle ${esc(item.talle)}">+</button></div></div><button class="icon-btn" type="button" data-remove="${esc(p.id)}" data-talle="${esc(item.talle)}" aria-label="Quitar ${esc(p.nombre)} talle ${esc(item.talle)}">×</button></article>`;
        })
        .join("")
    : `<div class="empty-state"><h3>Tus próximos pasos empiezan acá.</h3><p>Elegí tus favoritos y sumalos al carrito.</p><a class="btn" href="${catalogURL}">Explorar el catálogo</a></div>`;
}

async function openCartDrawer() {
  try {
    await hydrateCart();
    renderCart();
    openOverlay(document.getElementById("cartOverlay"));
  } catch {
    showToast("No pudimos actualizar el carrito. Revisá tu conexión.");
  }
}

async function addProduct(id, open = false, qty = 1, talle = "") {
  try {
    const p = await resolveProduct(id);
    if (!p || p.stock <= 0) {
      showToast("Este producto no está disponible.");
      return;
    }
    if (!p.talles.includes(talle)) {
      showToast("Elegí tu talle para agregar esta prenda.");
      return;
    }
    if (variantStock(p, talle) < 1) {
      showToast("Ese talle no está disponible.");
      return;
    }
    Cart.add(p, qty, talle);
    if (open) {
      closeOverlay();
      await openCartDrawer();
    } else showToast("Se agregó a tu carrito.");
  } catch {
    showToast(
      "No pudimos guardar tu selección. Revisá el almacenamiento del navegador.",
    );
  }
}

function initActions() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button,a");
    if (!target) return;
    if (target.dataset.open) openProduct(target.dataset.open);
    const scope = target.closest(".product-card,.detail-copy");
    const qty = Number(scope?.querySelector(".qty")?.textContent || 1);
    const talle = scope?.querySelector(".product-size")?.value || "";
    if (target.dataset.step) {
      const output = target.parentElement.querySelector(".qty");
      output.textContent = Math.max(
        1,
        Math.min(99, Number(output.textContent) + Number(target.dataset.step)),
      );
    }
    if (target.dataset.cartQty) {
      const line = Cart.get().find(
        (i) =>
          i.id === target.dataset.cartQty && i.talle === target.dataset.talle,
      );
      if (line)
        Cart.setQty(
          line.id,
          line.qty + Number(target.dataset.delta),
          line.talle,
        );
      renderCart();
      document.querySelector("#cartOverlay [data-close]")?.focus();
    }
    if (target.dataset.add) addProduct(target.dataset.add, false, qty, talle);
    if (target.dataset.buy) addProduct(target.dataset.buy, true, qty, talle);
    if (target.dataset.remove) {
      Cart.remove(target.dataset.remove, target.dataset.talle);
      renderCart();
      document.querySelector("#cartOverlay [data-close]")?.focus();
    }
    if (target.hasAttribute("data-cart-open")) openCartDrawer();
    if (target.hasAttribute("data-close")) closeOverlay();
    if (target.hasAttribute("data-reset")) clearFilters();
    if (target.hasAttribute("data-retry")) loadCatalog(true);
  });
  document.querySelectorAll(".overlay").forEach((overlay) =>
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeOverlay();
    }),
  );
  document.addEventListener("keydown", (event) => {
    const nav = document.querySelector(".main-nav.open");
    const container = activeOverlay || nav;
    if (!container) return;
    if (event.key === "Escape" && activeOverlay) closeOverlay();
    if (event.key === "Tab") {
      const els = focusables(container),
        first = els[0],
        last = els[els.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !container.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !container.contains(document.activeElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
  document.getElementById("checkout").addEventListener("click", () => {
    if (Cart.count() > 0)
      showToast(
        "¡Genial! El pago online se activa al pasar la web a producción.",
      );
  });
  document.addEventListener("cart:updated", () => {
    renderCart();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === Cart.KEY)
      hydrateCart()
        .then(renderCart)
        .catch(() => {});
  });
  document
    .querySelectorAll(".faq details")
    .forEach((el) => el.addEventListener("toggle", refreshMotion));
  document.querySelectorAll(".more-styles").forEach((el) =>
    el.addEventListener("toggle", () => {
      if (el.open) revelarNuevos(el);
      refreshMotion();
    }),
  );
}

async function boot() {
  initModelBarScroll();
  initNav();
  initCategoryMenu();
  initActions();
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  initHeroMotion();
  initAnkle();
  try {
    await initCategories();
  } catch {
    showToast(
      "No pudimos cargar las categorías. Podés reintentar desde el catálogo.",
    );
  }
  await Promise.allSettled([initFeatured(), initCatalog(), hydrateCart()]);
  initReveals();
  updateCartBadge();
  initFloats();

  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
  window.addEventListener("load", refreshMotion);
  refreshMotion();
  const slug = new window.URLSearchParams(window.location.search).get(
    "producto",
  );
  if (slug) {
    try {
      const data = await api({ slug, limit: 1 });
      if (data.items[0]) openProduct(data.items[0].id);
    } catch {
      showToast("No pudimos abrir el producto del enlace.");
    }
  }
}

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
function variantStock(p, talle) {
  return p?.variantes?.find((v) => v.talle === talle)?.stock ?? 0;
}

const Cart = {
  KEY: "neutralsports_cart",
  get() {
    try {
      return cleanCartItems(JSON.parse(localStorage.getItem(this.KEY)));
    } catch {
      return [];
    }
  },
  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(cleanCartItems(items)));
    document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  add(producto, qty = 1, talle = "") {
    const items = this.get();
    const stock = variantStock(producto, talle);
    if (stock < 1 || !Number.isFinite(qty) || qty < 1) return;
    qty = Math.floor(qty);
    const existing = items.find(
      (i) => i.id === producto.id && i.talle === talle,
    );
    if (existing) existing.qty = Math.min(existing.qty + qty, stock);
    else items.push({ id: producto.id, talle, qty: Math.min(qty, stock) });
    this.save(items);
  },
  setQty(id, qty, talle) {
    const items = this.get();
    const it = items.find((i) => i.id === id && i.talle === talle);
    if (!it) return;
    const p = getProducto(id);
    it.qty = Math.max(1, Math.min(Math.floor(qty), variantStock(p, talle)));
    this.save(items);
  },
  remove(id, talle) {
    this.save(this.get().filter((i) => !(i.id === id && i.talle === talle)));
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
      if (!p || variantStock(p, i.talle) <= 0) {
        changed = true;
        return false;
      }
      if (i.qty > variantStock(p, i.talle)) {
        i.qty = variantStock(p, i.talle);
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
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) close();
  });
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

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  const photo = hero.querySelector("[data-hero-img]");
  if (photo)
    tl.from(
      photo,
      { clipPath: "inset(0 100% 0 0)", duration: 1.3, clearProps: "clipPath" },
      0,
    );
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { opacity: 0, y: 12, duration: 0.7 },
    0.1,
  )
    .from(
      hero.querySelector("h1"),
      { opacity: 0, x: 18, duration: 0.9, clearProps: "transform,opacity" },
      0.15,
    )
    .from(
      hero.querySelectorAll(".hero-lead,.hero-ctas"),
      {
        opacity: 0,
        y: 18,
        duration: 0.7,
        stagger: 0.08,
        clearProps: "transform,opacity",
      },
      0.35,
    )
    .from(
      hero.querySelectorAll(".hero-logo"),
      {
        opacity: 0,
        rotation: -8,
        duration: 0.8,
        clearProps: "transform,opacity",
      },
      0.3,
    );
}
function initAnkle() {
  const choices = document.querySelectorAll("[data-ankle-color]");
  const link = document.getElementById("ankleLink");
  if (!link) return;
  choices.forEach((button) =>
    button.addEventListener("click", () => {
      choices.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      document.getElementById("ankleColor").textContent =
        button.dataset.ankleColor;
      link.href =
        catalogURL +
        "?cat=pants&color=" +
        encodeURIComponent(button.dataset.ankleColor);
    }),
  );
}

function initFloats() {
  const wsp = document.getElementById("wsp-float");
  const cart = document.getElementById("cart-float");
  let seen = false;
  const sync = () => {
    seen = seen || window.scrollY > 600;
    const scrolled = seen;
    wsp?.classList.toggle("visible", scrolled);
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
        void 0;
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
        void 0;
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

boot();
