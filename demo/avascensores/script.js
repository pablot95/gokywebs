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
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const precioFinal = (p) =>
  p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio;
const getProducto = (id) => PRODUCTOS.find((p) => p.id === id);

const Cart = {
  KEY: "avascensores_cart",
  get() {
    try {
      const value = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(value)
        ? value
            .filter(
              (i) =>
                i &&
                Number.isInteger(i.id) &&
                i.id > 0 &&
                Number.isInteger(i.qty) &&
                i.qty > 0,
            )
            .slice(0, 50)
            .map((i) => ({ id: i.id, qty: Math.min(99, i.qty) }))
            .filter((i, n, a) => a.findIndex((x) => x.id === i.id) === n)
        : [];
    } catch {
      return [];
    }
  },
  save(items) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(items));
    } catch {
      showToast(
        "El navegador no permite guardar tu selección. Habilitá el almacenamiento para continuar.",
      );
      return;
    }
    document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  add(producto, qty = 1) {
    const items = this.get();
    const existing = items.find((i) => i.id === producto.id);
    if (!existing && items.length >= 50) {
      showToast("Tu lista admite hasta 50 equipos distintos.");
      return;
    }
    qty = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
    if (existing)
      existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else
      items.push({ id: producto.id, qty: Math.min(qty, producto.stock ?? 99) });
    this.save(items);
  },
  setQty(id, qty) {
    const items = this.get();
    const it = items.find((i) => i.id === id);
    if (!it) return;
    const p = getProducto(id);
    it.qty = Math.max(1, Math.min(qty, p?.stock ?? 99));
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

const WHATSAPP_NUMBER = "5493855117042";
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const modelo = document.body.dataset.modelo === "2" ? 2 : 1;
const catalogURL = modelo === 2 ? "catalogo-2.html" : "catalogo.html";
const homeURL = modelo === 2 ? "modelo-2.html" : "./";
const pageType = document.body.dataset.pagina;
const PRODUCTOS = [];
let CATEGORIAS = [];
let revealsListos = false;
let activeOverlay = null;
let previousFocus = null;
let requestSerial = 0;
let nextCursor = null;
let loadedCount = 0;
let catalogController = null;
const refresh = () => {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
};
const labelCategory = (id) => CATEGORIAS.find((c) => c.id === id)?.nombre || id;
const initial =
  'data-animate="subir" style="opacity:0;transform:translateY(32px)"';

function cacheProducts(items) {
  items.forEach((p) => {
    const index = PRODUCTOS.findIndex((x) => x.id === p.id);
    if (index !== -1) PRODUCTOS.splice(index, 1);
    PRODUCTOS.push(p);
  });
  if (PRODUCTOS.length > 100) PRODUCTOS.splice(0, PRODUCTOS.length - 100);
}

async function fetchProducts(params = {}, signal) {
  const query = new URLSearchParams(params);
  const response = await window.fetch(`productos.php?${query}`, { signal });
  const result = await response.json();
  if (!response.ok || !Array.isArray(result.items))
    throw new Error(result.error || "No pudimos cargar los equipos.");
  cacheProducts(result.items);
  return result;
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

function renderCategories(categories) {
  CATEGORIAS = categories;
  const cat = new URLSearchParams(location.search).get("cat");
  const links = categories
    .map(
      (c) =>
        `<a href="${catalogURL}?cat=${encodeURIComponent(c.id)}" ${cat === c.id ? 'aria-current="page"' : ""}><span>${esc(c.nombre)}</span><small>${c.cantidad}</small></a>`,
    )
    .join("");
  const menu = document.getElementById("category-menu");
  if (menu)
    menu.innerHTML = links + `<a href="${catalogURL}">Ver todo el catálogo</a>`;
  document.querySelectorAll("[data-categories]").forEach((el) => {
    el.innerHTML = links;
  });
  const select = document.getElementById("category");
  if (select) {
    const selected = select.value;
    select.innerHTML =
      '<option value="">Todos los equipos</option>' +
      categories
        .map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`)
        .join("");
    select.value = selected;
  }
}

function cardHTML(p) {
  return `<div class="product-wrap" ${initial}><article class="product-card"><div class="product-media"><img src="${esc(p.imagen)}" width="1024" height="1024" alt="${esc(p.nombre)}: imagen ilustrativa"></div><span class="product-tag">${esc(labelCategory(p.categoria))}</span><div class="product-info"><h3><button class="product-title" type="button" data-product="${esc(p.slug)}" aria-label="Ver ${esc(p.nombre)}">${esc(p.nombre)}</button></h3><div class="product-actions"><button type="button" class="btn" data-add="${p.id}" aria-label="Agregar ${esc(p.nombre)} a cotización">Cotizar</button><button type="button" class="detail-btn" data-product="${esc(p.slug)}" aria-label="Ver ficha de ${esc(p.nombre)}">+</button></div></div></article></div>`;
}

function emptyHTML(message, retry = false) {
  return `<div class="empty-state"><h2 ${initial}>${retry ? "No pudimos cargar los equipos." : "Todavía no hay coincidencias."}</h2><p>${esc(message)}</p><button type="button" class="btn btn-buy" ${retry ? "data-retry" : "data-clear"}>${retry ? "Reintentar" : "Ver todos los equipos"}</button></div>`;
}

async function initHome() {
  const featured = document.getElementById("featured");
  if (!featured) return;
  try {
    const result = await fetchProducts({ scope: "home", limit: "6" });
    renderCategories(result.categories);
    featured.innerHTML = result.items.map(cardHTML).join("");
  } catch (error) {
    featured.innerHTML = emptyHTML(error.message, true);
  }
}

function catalogParams() {
  return {
    scope: "catalogo",
    limit: "16",
    q: document.getElementById("query").value.trim(),
    cat: document.getElementById("category").value,
    uso: document.getElementById("usage").value,
    orden: document.getElementById("sort").value,
  };
}

async function loadCatalog(append = false) {
  const grid = document.getElementById("catalog-grid");
  if (!grid) return;
  const serial = ++requestSerial;
  catalogController?.abort();
  catalogController = new window.AbortController();
  const more = document.getElementById("load-more");
  const count = document.getElementById("result-count");
  const params = catalogParams();
  if (append && nextCursor) params.cursor = nextCursor;
  if (!append) {
    loadedCount = 0;
    nextCursor = null;
    grid.innerHTML = '<p role="status">Cargando equipos…</p>';
  }
  more.disabled = true;
  try {
    const result = await fetchProducts(params, catalogController.signal);
    if (serial !== requestSerial) return;
    renderCategories(result.categories);
    document.getElementById("category").value = result.filters.cat;
    document.getElementById("usage").value = result.filters.uso;
    document.getElementById("sort").value = result.filters.orden;
    const url = new URL(location.href);
    ["cat", "uso", "q", "orden"].forEach((key) => {
      const value = key === "q" ? params.q : result.filters[key];
      if (value && !(key === "orden" && value === "id"))
        url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    });
    window.history.replaceState(null, "", url);
    if (!append) grid.innerHTML = "";
    grid.insertAdjacentHTML("beforeend", result.items.map(cardHTML).join(""));
    loadedCount += result.items.length;
    nextCursor = result.nextCursor;
    more.hidden = !nextCursor;
    count.textContent = `${loadedCount} de ${result.total} equipos`;
    document.getElementById("breadcrumb-current").textContent = result.filters
      .cat
      ? `Catálogo / ${labelCategory(result.filters.cat)}`
      : "Catálogo";
    if (!result.total)
      grid.innerHTML = emptyHTML(
        "Probá con otra palabra o limpiá los filtros.",
      );
    revelarNuevos(grid);
    refresh();
  } catch (error) {
    if (error.name === "AbortError" || serial !== requestSerial) return;
    count.textContent = "La carga no se pudo completar.";
    if (!append) grid.innerHTML = emptyHTML(error.message, true);
    else showToast("No se cargó la página. Podés volver a intentar.");
    revelarNuevos(grid);
  } finally {
    if (serial === requestSerial) more.disabled = false;
  }
}

function clearFilters() {
  const form = document.getElementById("catalog-filters");
  if (!form) {
    location.href = catalogURL;
    return;
  }
  form.reset();
  loadCatalog();
}

async function initCatalog() {
  const form = document.getElementById("catalog-filters");
  if (!form) return;
  const query = new URLSearchParams(location.search);
  document.getElementById("query").value = query.get("q") || "";
  const cat = query.get("cat");
  if (["ascensores", "carga", "accesibilidad"].includes(cat)) {
    document
      .getElementById("category")
      .insertAdjacentHTML(
        "beforeend",
        `<option value="${cat}">${cat}</option>`,
      );
    document.getElementById("category").value = cat;
  }
  document.getElementById("usage").value = [
    "residencial",
    "comercial",
    "industrial",
  ].includes(query.get("uso"))
    ? query.get("uso")
    : "";
  document.getElementById("sort").value =
    query.get("orden") === "nombre" ? "nombre" : "id";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    loadCatalog();
  });
  form
    .querySelectorAll("select")
    .forEach((el) => el.addEventListener("change", () => loadCatalog()));
  let timer;
  document.getElementById("query").addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadCatalog(), 300);
  });
  document
    .getElementById("clear-filters")
    .addEventListener("click", clearFilters);
  document
    .getElementById("load-more")
    .addEventListener("click", () => loadCatalog(true));
  await loadCatalog();
}

function openOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  if (activeOverlay) activeOverlay.hidden = true;
  else previousFocus = document.activeElement;
  activeOverlay = overlay;
  overlay.hidden = false;
  document.body.classList.add("no-scroll");
  const dialog = overlay.querySelector('[role="dialog"]');
  dialog.focus();
}

function closeOverlay() {
  if (!activeOverlay) return;
  const productWasOpen = activeOverlay.id === "product-modal";
  activeOverlay.hidden = true;
  activeOverlay = null;
  document.body.classList.remove("no-scroll");
  if (productWasOpen) {
    const url = new URL(location.href);
    url.searchParams.delete("producto");
    window.history.replaceState(null, "", url);
  }
  if (previousFocus?.isConnected) previousFocus.focus();
}

let productRequest = 0;
async function openProduct(slug) {
  const serial = ++productRequest;
  try {
    const result = await fetchProducts({ producto: slug, limit: "1" });
    if (serial !== productRequest) return;
    const p = result.items[0];
    if (!p) return;
    const content = document.getElementById("product-content");
    content.innerHTML = `<div class="product-detail"><div class="detail-photo"><img src="${esc(p.imagen)}" width="1024" height="1024" alt="${esc(p.nombre)} de referencia"></div><div class="detail-copy"><span class="eyebrow">${esc(labelCategory(p.categoria))} · ${esc(p.uso)}</span><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><p class="small">Imagen ilustrativa. Medidas, terminaciones y prestaciones a confirmar.</p><div class="detail-buy"><div class="stepper"><button type="button" data-step="-1" aria-label="Restar cantidad">−</button><input id="detail-qty" type="number" min="1" max="99" value="1" aria-label="Cantidad de equipos"><button type="button" data-step="1" aria-label="Sumar cantidad">+</button></div><button type="button" class="btn btn-buy" data-add="${p.id}" data-quantity="detail-qty">Agregar a cotización</button></div></div><div class="related"><h3>También podés consultar</h3><div class="related-links" id="related-links"></div></div></div>`;
    const url = new URL(location.href);
    url.searchParams.set("producto", slug);
    window.history.replaceState(null, "", url);
    openOverlay("product-modal");
    const related = await fetchProducts({ cat: p.categoria, limit: "4" });
    if (serial !== productRequest) return;
    const list = document.getElementById("related-links");
    if (list) {
      list.innerHTML = related.items
        .filter((x) => x.id !== p.id)
        .slice(0, 3)
        .map(
          (x) =>
            `<button class="text-link" type="button" data-product="${esc(x.slug)}">${esc(x.nombre)}</button>`,
        )
        .join("");
      list.parentElement.hidden = !list.children.length;
    }
  } catch (error) {
    showToast(error.message);
  }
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

let cartRequest = 0;
async function renderCart() {
  const serial = ++cartRequest;
  const wrap = document.getElementById("cart-items");
  if (!wrap) return;
  const items = Cart.get();
  const summary = document.getElementById("cart-summary");
  if (!items.length) {
    wrap.innerHTML = `<div class="empty-state"><h3>Tu lista empieza con una idea.</h3><p>Agregá los equipos que te interesan.</p><a class="btn btn-buy" href="${catalogURL}">Explorá el catálogo</a></div>`;
    summary.hidden = true;
    return;
  }
  summary.hidden = true;
  wrap.innerHTML = '<p role="status">Recuperando tu selección…</p>';
  try {
    const result = await fetchProducts({
      scope: "admin",
      limit: "100",
      ids: items.map((i) => i.id).join(","),
    });
    if (serial !== cartRequest) return;
    const valid = items.filter((i) => result.items.some((p) => p.id === i.id));
    if (valid.length !== items.length) {
      Cart.save(valid);
      return;
    }
    wrap.innerHTML = valid
      .map((i) => {
        const p = result.items.find((x) => x.id === i.id);
        return `<article class="cart-item"><img src="${esc(p?.imagen)}" width="84" height="84" alt="${esc(p?.nombre)}"><div><h3>${esc(p?.nombre)}</h3><div class="cart-line-actions"><div class="stepper"><button type="button" data-cart-change="${i.id}" data-delta="-1" aria-label="Restar ${esc(p?.nombre)}">−</button><span>${i.qty}</span><button type="button" data-cart-change="${i.id}" data-delta="1" aria-label="Sumar ${esc(p?.nombre)}">+</button></div><button type="button" class="text-link" data-cart-remove="${i.id}">Quitar</button></div></div></article>`;
      })
      .join("");
    const lines = [
      "Hola AV-Ascensores, quiero pedir una cotización:",
      "",
      ...valid.map(
        (i) => `${i.qty} × ${result.items.find((p) => p.id === i.id)?.nombre}`,
      ),
      "",
      "¿Podemos conversar sobre el proyecto y coordinar un relevamiento en Neuquén o alrededores?",
    ];
    document.getElementById("quote-send").href =
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
    summary.hidden = false;
  } catch (error) {
    wrap.innerHTML = `<p>${esc(error.message)}</p><button class="btn btn-buy" type="button" data-cart-retry>Reintentar</button>`;
  }
}

function openCartDrawer() {
  const url = new URL(location.href);
  url.searchParams.delete("producto");
  window.history.replaceState(null, "", url);
  openOverlay("cart-modal");
  renderCart();
}

function initFloats() {
  const wsp = document.getElementById("wsp-float");
  const cart = document.getElementById("cart-float");
  let appeared = false;
  const sync = () => {
    appeared = appeared || window.scrollY > 600;
    wsp?.classList.toggle("visible", appeared);
    cart?.classList.toggle("visible", appeared || Cart.count() > 0);
  };
  window.addEventListener("scroll", sync, { passive: true });
  document.addEventListener("cart:updated", sync);
  cart?.addEventListener("click", openCartDrawer);
  sync();
}

function initDropdown() {
  const wrapper = document.querySelector(".category-dropdown");
  const toggle = document.getElementById("category-toggle");
  const menu = document.getElementById("category-menu");
  if (!wrapper || !toggle || !menu) return;
  let timer;
  const setOpen = (open) => {
    clearTimeout(timer);
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setOpen(menu.hidden));
  wrapper.addEventListener("mouseenter", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      setOpen(true);
  });
  wrapper.addEventListener("mouseleave", () => {
    if (window.matchMedia("(min-width:769px)").matches)
      timer = setTimeout(() => setOpen(false), 120);
  });
  wrapper.addEventListener("focusout", (e) => {
    if (!wrapper.contains(e.relatedTarget)) setOpen(false);
  });
  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function trapFocus(event) {
  if (event.key !== "Tab") return;
  const target =
    activeOverlay ||
    (document.getElementById("mainNav")?.classList.contains("open")
      ? document.getElementById("mainNav")
      : null);
  if (!target) return;
  const focusable = [
    ...target.querySelectorAll(
      'a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]',
    ),
  ].filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
  const first = focusable[0];
  const last = focusable.at(-1);
  if (
    event.shiftKey &&
    (document.activeElement === first ||
      !focusable.includes(document.activeElement))
  ) {
    event.preventDefault();
    last?.focus();
  }
  if (
    !event.shiftKey &&
    (document.activeElement === last ||
      !focusable.includes(document.activeElement))
  ) {
    event.preventDefault();
    first?.focus();
  }
}

function initEvents() {
  document.addEventListener("click", async (event) => {
    const target = event.target.closest("button,a");
    if (!target) return;
    if (target.hasAttribute("data-close")) closeOverlay();
    if (target.hasAttribute("data-product"))
      openProduct(target.dataset.product);
    if (target.hasAttribute("data-cart-open")) openCartDrawer();
    if (target.hasAttribute("data-cart-retry")) renderCart();
    if (target.hasAttribute("data-clear")) clearFilters();
    if (target.hasAttribute("data-retry")) {
      if (pageType === "home") {
        await initHome();
        revelarNuevos(document.getElementById("featured"));
      } else loadCatalog();
    }
    if (target.hasAttribute("data-add")) {
      const id = Number(target.dataset.add);
      const quantity = target.dataset.quantity
        ? document.getElementById(target.dataset.quantity)?.value
        : 1;
      let p = getProducto(id);
      if (!p) {
        try {
          p = (await fetchProducts({ ids: String(id), limit: "1" })).items[0];
        } catch (error) {
          showToast(error.message);
          return;
        }
      }
      if (p) {
        Cart.add(p, quantity);
        showToast(`${p.nombre} se agregó a tu cotización.`);
      }
    }
    if (target.hasAttribute("data-step")) {
      const input = document.getElementById("detail-qty");
      input.value = Math.max(
        1,
        Math.min(99, Number(input.value || 1) + Number(target.dataset.step)),
      );
    }
    if (target.hasAttribute("data-cart-remove"))
      Cart.remove(Number(target.dataset.cartRemove));
    if (target.hasAttribute("data-cart-change")) {
      const id = Number(target.dataset.cartChange);
      const qty = Cart.get().find((i) => i.id === id)?.qty || 1;
      Cart.setQty(id, qty + Number(target.dataset.delta));
    }
  });
  document.querySelectorAll(".overlay").forEach((el) =>
    el.addEventListener("click", (e) => {
      if (e.target === el) closeOverlay();
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeOverlay) closeOverlay();
    trapFocus(e);
  });
  document.addEventListener("cart:updated", () => {
    updateCartBadge();
    if (activeOverlay?.id === "cart-modal") renderCart();
  });
  document
    .querySelectorAll("details")
    .forEach((el) => el.addEventListener("toggle", refresh));
  document.querySelectorAll("[data-home-link]").forEach((el) => {
    el.href = homeURL;
  });
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 18, opacity: 0, duration: 0.8, clearProps: "transform,opacity" },
    0.1,
  )
    .from(
      hero.querySelectorAll("h1"),
      {
        clipPath: "inset(0 48% 0 48%)",
        opacity: 0,
        duration: 1.1,
        clearProps: "clipPath,opacity",
      },
      0.15,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 26, opacity: 0, duration: 0.8, clearProps: "transform,opacity" },
      0.3,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        clearProps: "transform,opacity",
      },
      0.45,
    )
    .from(
      hero.querySelectorAll(".hero-side"),
      { opacity: 0, duration: 0.8, clearProps: "opacity" },
      0.6,
    );
}

let adminItems = [];
let adminNext = null;
let adminPage = 1;
let adminRequest = 0;
let adminEditing = null;
const adminEdits = new Map();
async function loadAdmin(append = false) {
  const wrap = document.getElementById("admin-products");
  if (!wrap) return;
  const serial = ++adminRequest;
  const button = document.getElementById("admin-more");
  button.disabled = true;
  const params = {
    scope: "admin",
    limit: "100",
    q: document.getElementById("admin-q").value.trim(),
  };
  if (append && adminNext) params.cursor = adminNext;
  if (!append) adminPage = 1;
  try {
    const result = await fetchProducts(params);
    if (serial !== adminRequest) return;
    adminItems = result.items;
    adminEdits.clear();
    adminNext = result.nextCursor;
    if (append) adminPage += 1;
    renderCategories(result.categories);
    renderAdminRows();
    button.hidden = !adminNext;
    document.getElementById("admin-count").textContent =
      `${result.total} equipos · Página ${adminPage} · ${adminItems.length} visibles`;
  } catch (error) {
    if (serial !== adminRequest) return;
    wrap.innerHTML = `<p>${esc(error.message)}</p>`;
    document.getElementById("admin-count").textContent =
      "No se pudo cargar el catálogo. Volvé a buscar para reintentar.";
  } finally {
    if (serial === adminRequest) button.disabled = false;
  }
}
function renderAdminRows() {
  const wrap = document.getElementById("admin-products");
  wrap.innerHTML =
    adminItems
      .map((original) => {
        const p = adminEdits.get(original.id) || original;
        return `<article class="admin-row" ${initial}><img src="${esc(p.imagen)}" width="72" height="72" alt="${esc(p.nombre)}"><div><h2>${esc(p.nombre)}</h2><p>${esc(labelCategory(p.categoria))}</p></div><p>${esc(p.uso)}</p><button class="text-link" type="button" data-edit="${p.id}" aria-label="Editar ${esc(p.nombre)}">Editar ficha</button></article>`;
      })
      .join("") || "<p>No hay coincidencias. Probá con otra búsqueda.</p>";
  revelarNuevos(wrap);
}
async function initAdmin() {
  const form = document.getElementById("admin-search");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    loadAdmin();
  });
  let timer;
  document.getElementById("admin-q").addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadAdmin(), 300);
  });
  document.getElementById("admin-reset").addEventListener("click", () => {
    form.reset();
    loadAdmin();
  });
  document
    .getElementById("admin-more")
    .addEventListener("click", () => loadAdmin(true));
  document.getElementById("admin-products").addEventListener("click", (e) => {
    const button = e.target.closest("[data-edit]");
    if (!button) return;
    adminEditing = Number(button.dataset.edit);
    const p =
      adminEdits.get(adminEditing) ||
      adminItems.find((i) => i.id === adminEditing);
    if (!p) return;
    document.getElementById("edit-name").value = p.nombre;
    document.getElementById("edit-desc").value = p.descripcion;
    openOverlay("admin-modal");
  });
  ["edit-name", "edit-desc"].forEach((id) =>
    document.getElementById(id).addEventListener("input", () => {
      const original = adminItems.find((p) => p.id === adminEditing);
      const nombre = document.getElementById("edit-name").value.trim();
      if (!original || !nombre) {
        document.getElementById("edit-status").textContent =
          "El nombre no puede quedar vacío.";
        return;
      }
      adminEdits.set(adminEditing, {
        ...original,
        nombre,
        descripcion: document.getElementById("edit-desc").value,
      });
      document.getElementById("edit-status").textContent =
        "Actualizado en esta vista de muestra.";
      renderAdminRows();
    }),
  );
  await loadAdmin();
}

async function init() {
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", refresh);
  initNav();
  initDropdown();
  initModelBarScroll();
  initEvents();
  initFloats();
  updateCartBadge();
  initHeroMotion();
  await Promise.all([initHome(), initCatalog(), initAdmin()]);
  initReveals();
  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
  const slug = new URLSearchParams(location.search).get("producto");
  if (slug && pageType !== "admin") await openProduct(slug);
  refresh();
}
init();
