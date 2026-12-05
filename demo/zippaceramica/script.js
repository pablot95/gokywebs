const WHATSAPP_NUMBER = "5491168256578";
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
const money = (n) => "$" + Math.round(n).toLocaleString("es-AR");
const normalize = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const PAGE = document.body.dataset.pagina;
const MODEL = document.body.dataset.modelo === "2" ? 2 : 1;
const CATALOG = MODEL === 2 ? "catalogo-2.html" : "catalogo.html";
const requestedSlug = new URLSearchParams(location.search).get("producto");
const cache = new Map();
let CATEGORIES = [];
let activeProduct = null;
let modalTrigger = null;
let catalogAbort = null;
let modalAbort = null;
let searchTimer = 0;
const state = {
  cursor: null,
  busy: false,
  sequence: 0,
  shown: 0,
  total: 0,
  page: 0,
};
function remember(items) {
  for (const p of items.slice(0, 100)) {
    cache.delete(p.id);
    cache.set(p.id, p);
    while (cache.size > 100) cache.delete(cache.keys().next().value);
  }
}
function whatsapp(p, quantity = 1, design = "") {
  const qty = Math.max(1, Math.min(99, Math.floor(Number(quantity)) || 1));
  const text = [
    "Hola Zippa Cerámica, quiero consultar por esta pieza:",
    `${qty} × ${p.nombre}`,
    design ? `Diseño: ${design}` : "",
    p.precio === null
      ? "¿Me confirmás el precio vigente?"
      : `Precio por pieza o juego: ${money(p.precio)}`,
    "¿Me confirmás diseños, disponibilidad y cómo coordinar el pedido?",
  ]
    .filter(Boolean)
    .join("\n");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
async function api(params, signal) {
  const r = await window.fetch("api.php?" + new URLSearchParams(params), {
    signal,
    cache: "no-store",
  });
  let data;
  try {
    data = await r.json();
  } catch {
    throw new Error("No pudimos cargar las piezas. Intentá nuevamente.");
  }
  if (!r.ok) throw new Error(data.error || "No pudimos cargar las piezas.");
  if (Array.isArray(data.items)) {
    if (data.items.length > 100)
      throw new Error("La respuesta del catálogo superó el límite permitido.");
    remember(data.items);
  }
  return data;
}
function photo(p, detail = false) {
  return p.imagen
    ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)} de cerámica artesanal pintada a mano" width="680" height="680"${detail ? ' id="detailImage"' : ""}>`
    : '<div class="pending-photo"><span>zippa.</span><span>Consultá los diseños</span></div>';
}
function card(p, rail = false) {
  return `<article class="product-card" data-product-id="${esc(p.id)}" data-animate="${rail ? "der" : "subir"}" style="opacity:0;transform:translate${rail ? "X(36px)" : "Y(32px)"}"><button type="button" class="product-photo" data-detail="${esc(p.id)}" aria-label="Ver detalles de ${esc(p.nombre)}">${photo(p)}<span class="detail-hint" aria-hidden="true">+</span></button><div class="product-info"><h3 class="product-title"><button type="button" data-detail="${esc(p.id)}">${esc(p.nombre)}</button></h3><strong class="product-price">${p.precio === null ? "Consultar" : money(p.precio)}</strong>${p.lista ? `<s class="product-old">${money(p.lista)}</s>` : ""}<a class="product-request" href="${whatsapp(p)}" target="_blank" rel="noopener noreferrer"><span>Pedir por WhatsApp</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/></svg></a></div></article>`;
}
function adminRow(p) {
  const cat =
    CATEGORIES.find((c) => c.id === p.categoria)?.nombre || p.categoria;
  return `<article class="admin-row" data-product-id="${esc(p.id)}" data-animate="subir" style="opacity:0;transform:translateY(24px)">${p.imagen ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" width="64" height="64">` : '<span class="admin-photo-placeholder">z.</span>'}<div><h2>${esc(p.nombre)}</h2><p>${esc(cat)}</p></div><strong class="admin-price">${p.precio === null ? "Consultar" : money(p.precio)}</strong><button type="button" class="text-link" data-edit="${esc(p.id)}">Editar muestra</button></article>`;
}
function refresh() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}
function initCategories() {
  const links = CATEGORIES.map(
    (c) =>
      `<a href="${CATALOG}?cat=${encodeURIComponent(c.id)}" data-cat="${esc(c.id)}"><span>${esc(c.nombre)}</span><small>${c.count}</small></a>`,
  ).join("");
  document.querySelectorAll("[data-category-menu]").forEach((el) => {
    el.innerHTML =
      links +
      `<a class="all-category" href="${CATALOG}">Ver todo el catálogo</a>`;
  });
  document.querySelectorAll("[data-category-index]").forEach((el) => {
    el.innerHTML = links;
  });
  const filter = document.getElementById("categoryFilter");
  if (filter)
    filter.insertAdjacentHTML(
      "beforeend",
      CATEGORIES.map(
        (c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`,
      ).join(""),
    );
}
function initCategoryMenu() {
  const toggle = document.getElementById("categoryToggle");
  const panel = document.getElementById("categoryPanel");
  if (!toggle || !panel) return;
  const menu = toggle.parentElement;
  let timer;
  let openedByHover = false;
  const set = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (!open) openedByHover = false;
  };
  toggle.addEventListener("click", () => {
    const open = openedByHover || panel.hidden;
    openedByHover = false;
    set(open);
  });
  menu.addEventListener("mouseenter", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches) {
      clearTimeout(timer);
      if (panel.hidden) openedByHover = true;
      set(true);
    }
  });
  menu.addEventListener("mouseleave", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      timer = setTimeout(() => set(false), 120);
  });
  menu.addEventListener("focusout", (e) => {
    if (!menu.contains(e.relatedTarget)) set(false);
  });
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      set(false);
      toggle.focus();
    }
  });
}
function readFilters() {
  const form = document.getElementById("filters");
  if (!form) return {};
  return {
    q: form.elements.q.value.trim().slice(0, 100),
    cat: form.elements.cat.value,
    max: form.elements.max.value,
    orden: form.elements.orden.value,
  };
}
function syncURL(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== "0" && v !== "destacados") params.set(k, v);
  });
  window.history.replaceState(
    null,
    "",
    location.pathname + (params.size ? "?" + params : ""),
  );
  document.querySelectorAll(".gw-modelos__btn").forEach((a) => {
    if (PAGE === "catalogo") a.search = params.toString();
  });
  document.querySelectorAll("[data-cat]").forEach((a) => {
    if (a.dataset.cat === filters.cat) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const breadcrumb = document.getElementById("breadcrumbCategory");
  if (breadcrumb)
    breadcrumb.textContent =
      CATEGORIES.find((c) => c.id === filters.cat)?.nombre || "Catálogo";
}
async function loadPage(append = false) {
  const grid = document.getElementById(
    PAGE === "admin" ? "adminProducts" : "catalogProducts",
  );
  if (!grid) return;
  if (append && (state.busy || !state.cursor)) return;
  if (catalogAbort) catalogAbort.abort();
  catalogAbort = new window.AbortController();
  const seq = ++state.sequence;
  const filters = readFilters();
  state.busy = true;
  const more = document.getElementById("loadMore");
  more.disabled = true;
  more.textContent = "Cargando…";
  grid.setAttribute("aria-busy", "true");
  if (!append) {
    state.cursor = null;
    state.shown = 0;
    state.page = 0;
    cache.clear();
  }
  syncURL(filters);
  try {
    const params = {
      action: "products",
      view: PAGE === "admin" ? "admin" : "catalogo",
      limit: PAGE === "admin" ? 100 : 16,
      ...filters,
      q: normalize(filters.q),
    };
    if (append) params.cursor = state.cursor;
    const data = await api(params, catalogAbort.signal);
    if (seq !== state.sequence) return;
    state.cursor = data.nextCursor;
    state.total = data.total;
    state.page++;
    state.shown += data.items.length;
    if (!append || PAGE === "admin") grid.innerHTML = "";
    if (!data.items.length && !append)
      grid.innerHTML =
        '<div class="empty-state"><h2>No encontramos esa pieza.</h2><p>Probá otro nombre o explorá todas las categorías.</p><button type="button" class="btn" data-reset>Ver todas las piezas</button></div>';
    else
      grid.insertAdjacentHTML(
        "beforeend",
        data.items
          .map((p) => (PAGE === "admin" ? adminRow(p) : card(p)))
          .join(""),
      );
    while (grid.children.length > (PAGE === "admin" ? 100 : 96))
      grid.firstElementChild.remove();
    document.getElementById("resultsCount").textContent =
      `${data.total} ${data.total === 1 ? "pieza" : "piezas"}${filters.q ? " para “" + filters.q + "”" : ""}`;
    document.getElementById("pageStatus").textContent = data.total
      ? `Mostrando ${Math.max(1, state.shown - grid.querySelectorAll("[data-product-id]").length + 1)}–${state.shown} de ${data.total} piezas`
      : "";
    more.hidden = !state.cursor;
    document.getElementById("restart").hidden = state.page <= 1;
    if (append) revelarNuevos(grid);
    else if (revealsListos) initReveals();
    refresh();
    if (append && PAGE === "admin") grid.scrollIntoView({ block: "start" });
  } catch (e) {
    if (e.name === "AbortError") return;
    if (append) showToast(e.message);
    else {
      grid.innerHTML =
        '<div class="error-state"><h2>La mesa espera un momento.</h2><p>No pudimos cargar las piezas.</p><button type="button" class="btn" data-retry>Volver a intentar</button></div>';
      document.getElementById("resultsCount").textContent =
        "No se pudo cargar el catálogo";
    }
  } finally {
    if (seq === state.sequence) {
      state.busy = false;
      grid.removeAttribute("aria-busy");
      more.disabled = false;
      more.textContent = "Ver más";
    }
  }
}
function resetFilters() {
  const form = document.getElementById("filters");
  if (!form) return;
  clearTimeout(searchTimer);
  form.reset();
  loadPage();
}
async function initCatalog() {
  const form = document.getElementById("filters");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  form.elements.q.value = (params.get("q") || "").slice(0, 100);
  form.elements.cat.value = CATEGORIES.some((c) => c.id === params.get("cat"))
    ? params.get("cat")
    : "";
  for (const name of ["max", "orden"]) {
    const el = form.elements[name];
    if ([...el.options].some((o) => o.value === params.get(name)))
      el.value = params.get(name);
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(searchTimer);
    loadPage();
  });
  form.addEventListener("change", (e) => {
    if (e.target.tagName === "SELECT") {
      clearTimeout(searchTimer);
      loadPage();
    }
  });
  form.elements.q.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadPage(), 250);
  });
  document
    .getElementById("clearFilters")
    .addEventListener("click", resetFilters);
  document
    .getElementById("loadMore")
    .addEventListener("click", () => loadPage(true));
  document
    .getElementById("restart")
    .addEventListener("click", () => loadPage());
  await loadPage();
}
async function initHome() {
  const grid = document.getElementById("homeProducts");
  if (!grid) return;
  try {
    const data = await api({ view: "home", limit: 6 });
    grid.innerHTML = data.items.map((p) => card(p, MODEL === 1)).join("");
  } catch {
    grid.innerHTML = `<p>No pudimos cargar esta selección. <a class="text-link" href="${CATALOG}">Abrir el catálogo</a></p>`;
  }
}
function initRail() {
  const vp = document.querySelector(".rail-vp");
  if (!vp) return;
  const prev = document.querySelector("[data-rail-prev]");
  const next = document.querySelector("[data-rail-next]");
  let start = 0,
    left = 0,
    pointerId = null,
    moved = false,
    blockClick = false;
  const update = () => {
    const padding =
      parseFloat(
        window.getComputedStyle(vp.firstElementChild).paddingInlineStart,
      ) || 0;
    prev.disabled = vp.scrollLeft <= padding + 2;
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
  vp.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  vp.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    start = e.clientX;
    left = vp.scrollLeft;
    pointerId = e.pointerId;
    moved = false;
  });
  vp.addEventListener("pointermove", (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - start;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      vp.classList.add("dragging");
      try {
        vp.setPointerCapture?.(pointerId);
      } catch {
        void 0;
      }
    }
    if (moved) {
      e.preventDefault();
      vp.scrollLeft = left - dx;
    }
  });
  const end = () => {
    if (pointerId === null) return;
    blockClick = moved;
    try {
      vp.releasePointerCapture?.(pointerId);
    } catch {
      void 0;
    }
    vp.classList.remove("dragging");
    pointerId = null;
    setTimeout(() => {
      blockClick = false;
    }, 0);
  };
  vp.addEventListener("pointerup", end);
  vp.addEventListener("pointercancel", end);
  vp.addEventListener("lostpointercapture", end);
  vp.addEventListener(
    "click",
    (e) => {
      if (blockClick) {
        e.preventDefault();
        e.stopPropagation();
        blockClick = false;
      }
    },
    true,
  );
  update();
}
function openDialog(trigger) {
  const dialog = document.getElementById("productDialog");
  if (!dialog.open) {
    modalTrigger = trigger || document.activeElement;
    dialog.showModal();
  }
  document.body.classList.add("no-scroll");
  dialog.querySelector("[data-close-dialog]").focus();
}
function closeDialog() {
  document.getElementById("productDialog").close();
}
function updateInquiry() {
  if (!activeProduct) return;
  const qty = document.getElementById("detailQty");
  const design = document.getElementById("detailDesign");
  const link = document.getElementById("detailWhatsapp");
  if (link) link.href = whatsapp(activeProduct, qty?.value, design?.value);
}
async function openProduct(id, trigger, slug = false) {
  if (modalAbort) modalAbort.abort();
  modalAbort = new window.AbortController();
  const signal = modalAbort.signal;
  try {
    let p = !slug ? cache.get(id) : null;
    if (!p)
      p = (await api({ [slug ? "slug" : "id"]: id, limit: 1 }, signal))
        .items[0];
    if (!p || signal.aborted) return;
    activeProduct = p;
    let schema = document.getElementById("productSchema");
    if (!schema) {
      schema = document.createElement("script");
      schema.id = "productSchema";
      schema.type = "application/ld+json";
      document.head.append(schema);
    }
    const productURL = `https://gokywebs.com/demo/zippaceramica/catalogo.html?producto=${encodeURIComponent(p.slug)}`;
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nombre,
      description: p.descripcion,
      url: productURL,
      brand: { "@type": "Brand", name: "Zippa Cerámica" },
      ...(p.imagen
        ? { image: `https://gokywebs.com/demo/zippaceramica/${p.imagen}` }
        : {}),
      ...(p.precio === null
        ? {}
        : {
            offers: {
              "@type": "Offer",
              url: productURL,
              priceCurrency: "ARS",
              price: p.precio,
            },
          }),
    });
    const cat = CATEGORIES.find((c) => c.id === p.categoria)?.nombre || "";
    const designs =
      p.galeria.length > 1
        ? ["A confirmar", "Peces / azul", "Flora verde"]
        : ["A confirmar", "Como en la foto", "Consultar otros diseños"];
    document.getElementById("productDetail").innerHTML =
      `<div class="detail-layout"><div class="detail-visual"><div class="detail-image">${photo(p, true)}</div>${p.galeria.length > 1 ? `<div class="detail-thumbs" aria-label="Fotos de la pieza">${p.galeria.map((src, i) => `<button type="button" data-image="${esc(src)}" aria-label="Ver foto ${i + 1}" aria-pressed="${i === 0}"><img src="${esc(src)}" alt="${esc(p.nombre)}, diseño ${i + 1}" width="64" height="64"></button>`).join("")}</div>` : ""}</div><div class="detail-copy"><p class="eyebrow">${esc(cat)}</p><h2>${esc(p.nombre)}</h2><div class="detail-prices"><strong>${p.precio === null ? "Consultar precio" : money(p.precio)}</strong>${p.lista ? `<s>${money(p.lista)}</s><span class="discount-tag">20% OFF</span>` : ""}</div><p class="detail-description">${esc(p.descripcion)}</p><p class="detail-note">Piezas artesanales. El diseño y la disponibilidad se confirman por WhatsApp.</p><div class="detail-options"><label>Diseño<select id="detailDesign">${designs.map((d) => `<option>${esc(d)}</option>`).join("")}</select></label><label>Cantidad<input id="detailQty" type="number" value="1" min="1" max="99" inputmode="numeric"></label></div><a class="btn" id="detailWhatsapp" href="${whatsapp(p)}" target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a><p class="detail-note">3 cuotas sin interés · 10% por transferencia. Consultá las condiciones y la combinación de promociones.</p></div></div><div class="detail-related" id="related" hidden><h3>Otras piezas para conocer</h3><div class="related-links"></div></div>`;
    openDialog(trigger);
    updateInquiry();
    const related = await api({ cat: p.categoria, limit: 3 }, signal);
    if (signal.aborted || activeProduct?.id !== p.id) return;
    const matches = related.items
      .filter((item) => item.id !== p.id)
      .slice(0, 2);
    const relatedEl = document.getElementById("related");
    if (matches.length && relatedEl) {
      relatedEl.hidden = false;
      relatedEl.querySelector(".related-links").innerHTML = matches
        .map(
          (item) =>
            `<button type="button" data-detail="${esc(item.id)}">${esc(item.nombre)}</button>`,
        )
        .join("");
    }
  } catch (e) {
    if (e.name !== "AbortError") showToast(e.message);
  }
}
function openEditor(id, trigger) {
  const p = cache.get(id);
  if (!p) return;
  activeProduct = p;
  document.getElementById("productDetail").innerHTML =
    `<form class="edit-form" id="editForm"><p class="eyebrow">VISTA PREVIA DE EDICIÓN</p><h2>${esc(p.nombre)}</h2><p>Probá un cambio. Se muestra en este listado y se descarta al recargar; no se publica.</p><label>Nombre de la pieza<input id="editName" name="nombre" value="${esc(p.nombre)}" maxlength="100" required></label><label>Precio final en pesos<input id="editPrice" name="precio" type="number" min="1" max="10000000" step="1" value="${p.precio ?? ""}" placeholder="Vacío: consultar precio"></label><p class="detail-note" id="editStatus" role="status">Los cambios se reflejan automáticamente en esta muestra.</p><button type="button" class="btn" data-close-dialog>Volver al listado</button></form>`;
  openDialog(trigger);
  const form = document.getElementById("editForm");
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", () => {
    if (!form.checkValidity()) {
      document.getElementById("editStatus").textContent =
        "Revisá el nombre y el precio ingresados.";
      return;
    }
    const updated = {
      ...p,
      nombre: form.elements.nombre.value.trim(),
      precio:
        form.elements.precio.value === ""
          ? null
          : Number(form.elements.precio.value),
    };
    if (!updated.nombre) return;
    remember([updated]);
    const row = document.querySelector(
      `.admin-row[data-product-id="${window.CSS.escape(p.id)}"]`,
    );
    if (row) {
      row.querySelector("h2").textContent = updated.nombre;
      row.querySelector(".admin-price").textContent =
        updated.precio === null ? "Consultar" : money(updated.precio);
    }
    document.getElementById("editStatus").textContent =
      "Cambio aplicado en esta muestra. No se publicó.";
  });
}
function initEvents() {
  document.addEventListener("click", (e) => {
    const detail = e.target.closest("[data-detail]");
    if (detail) openProduct(detail.dataset.detail, detail);
    const edit = e.target.closest("[data-edit]");
    if (edit) openEditor(edit.dataset.edit, edit);
    if (e.target.closest("[data-reset]")) resetFilters();
    if (e.target.closest("[data-retry]")) loadPage();
    if (e.target.closest("[data-close-dialog]")) closeDialog();
    const thumb = e.target.closest("[data-image]");
    if (thumb) {
      const image = document.getElementById("detailImage");
      if (image) {
        image.src = thumb.dataset.image;
        image.alt = `${activeProduct?.nombre || "Pieza Zippa"}, ${thumb.getAttribute("aria-label")}`;
      }
      thumb.parentElement
        .querySelectorAll("button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === thumb)));
    }
  });
  const dialog = document.getElementById("productDialog");
  dialog.addEventListener("input", updateInquiry);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeDialog();
    }
  });
  dialog.addEventListener("close", () => {
    modalAbort?.abort();
    activeProduct = null;
    document.body.classList.remove("no-scroll");
    if (modalTrigger?.isConnected) modalTrigger.focus();
  });
  document.addEventListener("keydown", (e) => {
    const nav = document.getElementById("mainNav");
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const focusable = [...nav.querySelectorAll("a,button")].filter(
      (el) => el.getClientRects().length && !el.closest("[hidden]"),
    );
    const first = focusable[0],
      last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  document
    .querySelectorAll("details")
    .forEach((d) => d.addEventListener("toggle", refresh));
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
async function boot() {
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  initNav();
  initCategoryMenu();
  initEvents();
  initModelBarScroll();
  initWspFloat();
  initHeroMotion();
  try {
    CATEGORIES = (await api({ action: "config" })).categories;
    initCategories();
  } catch {
    document.querySelector("[data-category-menu]").innerHTML =
      `<a href="${CATALOG}">Ver todo el catálogo</a>`;
  }
  await Promise.all([initHome(), initCatalog()]);
  initReveals();
  initRail();
  refresh();
  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", () => ScrollTrigger.refresh());
  if (requestedSlug) openProduct(requestedSlug, null, true);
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
  const desktopMq = window.matchMedia("(min-width: 769px)"); // el MISMO breakpoint que el media query de abajo, +1px
  const close = () => {
    nav.removeAttribute("role");
    nav.removeAttribute("aria-modal");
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

boot().catch(() => {
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
});
