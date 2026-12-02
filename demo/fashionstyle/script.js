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
  KEY: "fashionstyle_cart",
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
  add(producto, qty = 1) {
    const items = this.get();
    const existing = items.find((i) => i.id === producto.id);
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
const PRODUCTOS = [];
const WHATSAPP_NUMBER = "5493815104516";
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const isModel2 = document.body.dataset.modelo === "2";
const catalogUrl = isModel2 ? "catalogo-2.html" : "catalogo.html";
let CATEGORIAS = [];
const normalizeText = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const cleanCart = (items) =>
  Array.isArray(items)
    ? items
        .filter(
          (i) =>
            i &&
            /^fs-\d{3,6}$/.test(i.id) &&
            Number.isInteger(i.qty) &&
            i.qty > 0,
        )
        .slice(0, 30)
        .filter((i, n, a) => a.findIndex((x) => x.id === i.id) === n)
        .map((i) => ({ id: i.id, qty: Math.min(i.qty, 99) }))
    : [];
function remember(products) {
  for (const p of products) {
    const index = PRODUCTOS.findIndex((x) => x.id === p.id);
    if (index >= 0) PRODUCTOS.splice(index, 1);
    PRODUCTOS.push(p);
  }
  if (PRODUCTOS.length > 100) PRODUCTOS.splice(0, PRODUCTOS.length - 100);
}
async function api(params, signal) {
  const response = await window.fetch(
    "api.php?" + new URLSearchParams(params),
    {
      signal,
      cache: "no-store",
    },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "No pudimos cargar los productos.");
  return data;
}
async function products(params, signal) {
  const data = await api(
    {
      action: "products",
      ...params,
      limit: Math.min(100, Math.max(1, Number(params.limit) || 16)),
    },
    signal,
  );
  remember(data.items);
  return data;
}
function categoryName(id) {
  return CATEGORIAS.find((c) => c.id === id)?.nombre || id;
}
function refresh() {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
}
function stepper(id, max, qty = 1) {
  return `<div class="stepper" data-max="${max}"><button type="button" data-step="-1" aria-label="Quitar una unidad de ${esc(id)}">−</button><output aria-label="Cantidad">${qty}</output><button type="button" data-step="1" aria-label="Sumar una unidad de ${esc(id)}">+</button></div>`;
}
function card(p, rail = false) {
  return `<article class="prod-card" data-id="${esc(p.id)}" data-animate="${rail ? "der" : "subir"}" style="opacity:0;transform:translate${rail ? "X" : "Y"}(32px)"><button type="button" class="prod-photo" data-product="${esc(p.slug)}" aria-label="Ver ${esc(p.nombre)}"><img src="${esc(p.image)}" width="1024" height="1024" alt="${esc(p.nombre)}"><span class="photo-peek">Mirar de cerca</span></button>${p.stock === 0 ? '<span class="prod-stock">No disponible</span>' : ""}<div class="prod-info"><div class="prod-meta"><span class="prod-cat">${esc(categoryName(p.categoria))}</span><span class="prod-price">${formatearPrecio(precioFinal(p))}</span></div><h3><a class="prod-name" href="${catalogUrl}?producto=${esc(p.slug)}" data-product="${esc(p.slug)}">${esc(p.nombre)}</a></h3><div class="prod-actions">${stepper(p.nombre, p.stock)}<button type="button" class="btn btn-primary prod-add" data-add="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock > 0 ? 'Agregar<span class="add-label"> al carrito</span>' : "Agotado"}</button></div><button type="button" class="text-link prod-buy" data-buy="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>Comprar ahora</button></div></article>`;
}
function initCategories() {
  const params = new URLSearchParams(location.search);
  const make = (c) =>
    `<a href="${catalogUrl}?cat=${esc(c.id)}" ${params.get("cat") === c.id ? 'aria-current="page"' : ""}>${esc(c.nombre)}<span>${c.count}</span></a>`;
  document.querySelector("#category-menu").innerHTML =
    CATEGORIAS.map(make).join("") +
    `<a href="${catalogUrl}">Ver todo el catálogo</a>`;
  document.querySelectorAll("[data-categories]").forEach((el) => {
    el.innerHTML = CATEGORIAS.map(
      (c) =>
        `<a href="${catalogUrl}?cat=${esc(c.id)}">${esc(c.nombre)}<small>${c.count}</small></a>`,
    ).join("");
  });
  const select = document.querySelector("#catalog-form [name=cat]");
  if (select)
    select.insertAdjacentHTML(
      "beforeend",
      CATEGORIAS.map(
        (c) => `<option value="${c.id}">${esc(c.nombre)}</option>`,
      ).join(""),
    );
  const button = document.querySelector("#category-toggle"),
    menu = document.querySelector("#category-menu"),
    wrap = button.parentElement;
  let timer;
  const set = (open) => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", () => set(menu.hidden));
  wrap.addEventListener("mouseenter", () => {
    clearTimeout(timer);
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      set(true);
  });
  wrap.addEventListener("mouseleave", () => {
    if (window.matchMedia("(min-width:769px) and (hover:hover)").matches)
      timer = setTimeout(() => set(false), 120);
  });
  wrap.addEventListener("focusout", (e) => {
    if (!wrap.contains(e.relatedTarget)) set(false);
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      set(false);
      button.focus();
    }
  });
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
async function initFeatured() {
  const el = document.querySelector("#featured");
  if (!el) return;
  try {
    const data = await products({ featured: 1, limit: 6 });
    el.innerHTML =
      (isModel2 ? "" : '<div class="rail-track">') +
      data.items.map((p) => card(p, !isModel2)).join("") +
      (isModel2 ? "" : "</div>");
    if (!isModel2) {
      initRailDrag(el);
      const prev = document.querySelector("#rail-prev"),
        next = document.querySelector("#rail-next");
      const sync = () => {
        const track = el.querySelector(".rail-track");
        const start =
          parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
        prev.disabled = el.scrollLeft <= start + 2;
        next.disabled = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      };
      prev.addEventListener("click", () =>
        el.scrollBy({
          left: -el.clientWidth * 0.7,
          behavior: reduceMotion ? "instant" : "smooth",
        }),
      );
      next.addEventListener("click", () =>
        el.scrollBy({
          left: el.clientWidth * 0.7,
          behavior: reduceMotion ? "instant" : "smooth",
        }),
      );
      el.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      sync();
    }
  } catch (e) {
    el.innerHTML = `<div class="container"><p>${esc(e.message)}</p><a class="text-link" href="${catalogUrl}">Volver a intentar en el catálogo</a></div>`;
  }
}
const catalogState = {
  cursor: null,
  shown: 0,
  start: 1,
  controller: null,
  serial: 0,
};
function catalogParams() {
  const form = document.querySelector("#catalog-form");
  const data = new window.FormData(form);
  const result = {};
  for (const [key, val] of data) if (val) result[key] = val;
  return result;
}
function syncModelLinks() {
  const params = new URLSearchParams(location.search);
  params.delete("buscar");
  document.querySelectorAll(".gw-modelos__btn").forEach((a) => {
    const url = new URL(a.href);
    url.search = params.toString();
    a.href = url.pathname + (url.search || "");
  });
}
async function loadCatalog(more = false) {
  const grid = document.querySelector("#catalog-grid");
  if (!grid) return;
  catalogState.controller?.abort();
  const controller = new window.AbortController();
  catalogState.controller = controller;
  const serial = ++catalogState.serial;
  const moreButton = document.querySelector("#load-more");
  moreButton.disabled = true;
  grid.setAttribute("aria-busy", "true");
  const params = catalogParams();
  const url = new URL(location.href);
  const detail = url.searchParams.get("producto");
  url.search = new URLSearchParams(params).toString();
  if (detail) url.searchParams.set("producto", detail);
  window.history.replaceState(null, "", url);
  syncModelLinks();
  try {
    const data = await products(
      {
        ...params,
        limit: 16,
        ...(more && catalogState.cursor ? { cursor: catalogState.cursor } : {}),
      },
      controller.signal,
    );
    if (serial !== catalogState.serial) return;
    if (!more) {
      grid.innerHTML = "";
      catalogState.shown = 0;
      catalogState.start = 1;
    }
    if (grid.childElementCount + data.items.length > 96) {
      grid.innerHTML = "";
      catalogState.start = catalogState.shown + 1;
    }
    grid.insertAdjacentHTML(
      "beforeend",
      data.items.map((p) => card(p)).join(""),
    );
    catalogState.shown += data.items.length;
    catalogState.cursor = data.nextCursor;
    const empty = document.querySelector("#empty-state");
    empty.hidden = data.items.length > 0 || more;
    moreButton.hidden = !data.nextCursor;
    document.querySelector("#result-count").textContent = data.total
      ? `${catalogState.start}–${catalogState.shown} de ${data.total} productos`
      : "Sin coincidencias";
    document.querySelector("#breadcrumb-current").textContent = params.cat
      ? categoryName(params.cat)
      : "Catálogo";
    revelarNuevos(grid);
    if (!empty.hidden) revelarNuevos(empty.parentElement);
    refresh();
  } catch (e) {
    if (e.name !== "AbortError") {
      showToast(e.message);
      if (!more)
        grid.innerHTML = `<p class="load-error">${esc(e.message)} <button type="button" class="text-link" data-retry>Reintentar</button></p>`;
    }
  } finally {
    if (serial === catalogState.serial) {
      grid.setAttribute("aria-busy", "false");
      moreButton.disabled = false;
    }
  }
}
async function initCatalog() {
  const form = document.querySelector("#catalog-form");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  for (const [key, val] of params) {
    const el = form.elements.namedItem(key);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = val === "1";
    else if (el.tagName === "SELECT") {
      if ([...el.options].some((o) => o.value === val)) el.value = val;
    } else el.value = val.slice(0, 100);
  }
  let timer;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    loadCatalog();
  });
  form.addEventListener("input", (e) => {
    if (e.target.name === "q") {
      clearTimeout(timer);
      timer = setTimeout(() => loadCatalog(), 280);
    }
  });
  form.addEventListener("change", (e) => {
    if (e.target.name !== "q") loadCatalog();
  });
  const clear = () => {
    form.reset();
    loadCatalog();
  };
  document.querySelector("#clear-filters").addEventListener("click", clear);
  document.querySelector("[data-clear]").addEventListener("click", clear);
  document
    .querySelector("#load-more")
    .addEventListener("click", () => loadCatalog(true));
  await loadCatalog();
  if (params.get("buscar")) document.querySelector("#catalog-search").focus();
}
const dialogOpeners = new WeakMap();
function openDialog(dialog) {
  const opener = document.activeElement;
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  dialogOpeners.set(dialog, opener);
  dialog.showModal();
  document.body.classList.add("no-scroll");
  dialog.querySelector("[data-close]")?.focus();
}
function initDialogs() {
  document.querySelectorAll("dialog").forEach((d) => {
    d.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => d.close()),
    );
    d.addEventListener("click", (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          d.close();
      }
    });
    d.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]")) {
        document.body.classList.remove("no-scroll");
        const opener = dialogOpeners.get(d);
        if (opener?.isConnected) opener.focus();
      }
      if (d.id === "quick-dialog") {
        const url = new URL(location.href);
        url.searchParams.delete("producto");
        window.history.replaceState(null, "", url);
        syncModelLinks();
      }
    });
  });
  const nav = document.querySelector("#mainNav");
  const mq = window.matchMedia("(max-width:768px)");
  const sync = () => {
    if (mq.matches) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
  };
  mq.addEventListener("change", sync);
  sync();
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const focusable = [...nav.querySelectorAll("a,button")].filter(
      (x) => x.getClientRects().length && !x.closest("[hidden]"),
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
}
async function openQuick(slug, updateUrl = true) {
  try {
    let p = PRODUCTOS.find((x) => x.slug === slug);
    if (!p) p = (await products({ slug, limit: 1 })).items[0];
    if (!p) return;
    const related = (await products({ cat: p.categoria, limit: 4 })).items
      .filter((x) => x.id !== p.id)
      .slice(0, 3);
    const message = `Hola Fashion_style, quiero consultar por el producto ${p.nombre}. ¿Podés confirmarme las características, el precio y la disponibilidad?`;
    document.querySelector("#quick-content").innerHTML =
      `<div class="quick-layout" data-id="${p.id}"><div><button type="button" class="quick-visual" aria-label="Ampliar la imagen de ${esc(p.nombre)}" aria-pressed="false"><img src="${esc(p.image)}" alt="${esc(p.nombre)}" width="1024" height="1024"></button><p class="small">Tocá la imagen para mirar los detalles.</p></div><div class="quick-copy"><p class="eyebrow">${esc(categoryName(p.categoria))}</p><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><dl><dt>Color</dt><dd>${esc(p.color)}</dd><dt>Presentación</dt><dd>${esc(p.medida)}</dd><dt>Disponibilidad de muestra</dt><dd>${p.stock ? "Disponible" : "No disponible"}</dd></dl><strong class="quick-price">${formatearPrecio(precioFinal(p))}</strong><p class="small">Producto ilustrativo. Foto, precio y disponibilidad de ejemplo; confirmalos con Fashion_style antes de comprar.</p><div class="quick-actions">${stepper(p.nombre, p.stock)}<button type="button" class="btn btn-primary" data-add="${p.id}" ${p.stock ? "" : "disabled"}>Agregar al carrito</button></div><button type="button" class="btn btn-line full-width" data-buy="${p.id}" ${p.stock ? "" : "disabled"}>Comprar ahora</button><a class="text-link" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">Consultar por este producto</a></div></div>${related.length ? `<div class="quick-related"><h3>También te puede gustar</h3><div class="related-list">${related.map((x) => `<a class="related-item" href="${catalogUrl}?producto=${esc(x.slug)}" data-product="${esc(x.slug)}"><img src="${esc(x.image)}" alt="${esc(x.nombre)}" width="1024" height="1024"><span>${esc(x.nombre)}<br>${formatearPrecio(precioFinal(x))}</span></a>`).join("")}</div></div>` : ""}`;
    const dialog = document.querySelector("#quick-dialog");
    if (!dialog.open) openDialog(dialog);
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set("producto", p.slug);
      window.history.replaceState(null, "", url);
      syncModelLinks();
    }
    const old = document.querySelector("#product-schema");
    old?.remove();
    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.id = "product-schema";
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nombre + " (muestra)",
      description: "Imagen y precio demostrativos. " + p.descripcion,
      image: new URL(p.image, location.href).href,
      offers: {
        "@type": "Offer",
        price: p.precio,
        priceCurrency: "ARS",
        availability: p.stock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    });
    document.head.appendChild(schema);
  } catch (e) {
    showToast(e.message);
  }
}
async function hydrateCart() {
  const lines = Cart.get();
  if (!lines.length) return;
  const data = await products({
    ids: lines.map((i) => i.id).join(","),
    limit: 100,
  });
  const valid = lines
    .filter((i) => data.items.some((p) => p.id === i.id && p.stock > 0))
    .map((i) => ({
      id: i.id,
      qty: Math.min(i.qty, data.items.find((p) => p.id === i.id)?.stock || 1),
    }));
  if (JSON.stringify(lines) !== JSON.stringify(valid)) Cart.save(valid);
}
function renderCart() {
  const lines = Cart.get();
  const el = document.querySelector("#cart-lines");
  if (!lines.length) {
    el.innerHTML = `<div class="cart-empty"><h3>Todavía hay lugar para un accesorio.</h3><p>Explorá los accesorios y guardá acá los que te gusten.</p><a class="btn btn-primary" href="${catalogUrl}">Volver al catálogo</a></div>`;
    document.querySelector("#cart-summary").hidden = true;
    return;
  }
  el.innerHTML = lines
    .map((i) => {
      const p = getProducto(i.id);
      if (!p) return "";
      return `<div class="cart-line" data-cart-id="${p.id}"><img src="${esc(p.image)}" alt="${esc(p.nombre)}" width="1024" height="1024"><div><h3>${esc(p.nombre)}</h3><p>${formatearPrecio(precioFinal(p) * i.qty)}</p>${stepper(p.nombre, p.stock, i.qty)}</div><button type="button" class="icon-btn" data-remove="${p.id}" aria-label="Quitar ${esc(p.nombre)}">×</button></div>`;
    })
    .join("");
  document.querySelector("#cart-summary").hidden = false;
  document.querySelector("#cart-total").textContent = formatearPrecio(
    Cart.total(),
  );
  const message = [
    "Hola Fashion_style, me interesan estos accesorios:",
    ...lines.map((i) => `${i.qty} × ${getProducto(i.id)?.nombre || i.id}`),
    "¿Podés confirmarme los precios reales y la disponibilidad?",
  ].join("\n");
  document.querySelector(".cart-whatsapp").href =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  updateShippingTotal();
}
const shippingState = { cp: "", cost: null };
function updateShippingTotal() {
  const total = document.querySelector("#cart-grand-total");
  if (total)
    total.textContent = formatearPrecio(
      Cart.total() + (shippingState.cost || 0),
    );
}
function initShipping() {
  document.querySelectorAll("[data-shipping-form]").forEach((form) => {
    let serial = 0;
    const input = form.querySelector("input"),
      output = form.querySelector("[data-shipping-result]"),
      button = form.querySelector("button");
    input.addEventListener("input", () => {
      serial++;
      button.disabled = false;
      input.setCustomValidity("");
      output.textContent = "Calculá nuevamente para actualizar el costo.";
      if (form.closest("#cart-dialog")) {
        shippingState.cost = null;
        shippingState.cp = "";
        updateShippingTotal();
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const cp = input.value.trim();
      if (!/^[1-9][0-9]{3}$/.test(cp)) {
        input.setCustomValidity("Ingresá un código postal de 4 números.");
        input.reportValidity();
        return;
      }
      const current = ++serial;
      button.disabled = true;
      output.textContent = "Calculando…";
      try {
        const data = await api({ action: "shipping", cp });
        if (current !== serial) return;
        output.textContent = `CP ${data.cp} · Envío estimado ${formatearPrecio(data.cost)}`;
        if (form.closest("#cart-dialog")) {
          shippingState.cp = data.cp;
          shippingState.cost = data.cost;
          updateShippingTotal();
        }
      } catch (error) {
        if (current === serial) output.textContent = error.message;
      } finally {
        if (current === serial) button.disabled = false;
      }
    });
  });
}
async function openCartDrawer() {
  try {
    await hydrateCart();
    renderCart();
    openDialog(document.querySelector("#cart-dialog"));
  } catch (e) {
    showToast(e.message);
  }
}
const panelState = {
  cursor: null,
  shown: 0,
  query: "",
  controller: null,
  serial: 0,
};
async function loadPanel(more = false) {
  const button = document.querySelector("#panel-more"),
    el = document.querySelector("#panel-products");
  panelState.controller?.abort();
  panelState.controller = new window.AbortController();
  const serial = ++panelState.serial;
  if (!more) {
    panelState.query = document.querySelector("#panel-query").value.trim();
    panelState.shown = 0;
    panelState.cursor = null;
  }
  button.disabled = true;
  el.setAttribute("aria-busy", "true");
  try {
    const data = await api(
      {
        action: "products",
        limit: 100,
        q: panelState.query,
        ...(more && panelState.cursor ? { cursor: panelState.cursor } : {}),
      },
      panelState.controller.signal,
    );
    if (serial !== panelState.serial) return;
    const start = panelState.shown + 1;
    panelState.shown += data.items.length;
    panelState.cursor = data.nextCursor;
    el.innerHTML =
      data.items
        .map(
          (p) =>
            `<article class="panel-product"><img src="${esc(p.image)}" alt="${esc(p.nombre)}" width="1024" height="1024"><div><h3>${esc(p.nombre)}</h3><p>${esc(categoryName(p.categoria))} · ${p.stock ? "Disponible" : "No disponible"} · Datos de muestra</p></div><strong>${formatearPrecio(p.precio)}</strong></article>`,
        )
        .join("") || "<p>No hay coincidencias. Probá otra palabra.</p>";
    document.querySelector("#panel-count").textContent = data.total
      ? `Mostrando ${start}–${panelState.shown} de ${data.total} productos`
      : "Sin resultados";
    button.hidden = !data.nextCursor;
  } catch (e) {
    if (e.name !== "AbortError") {
      el.innerHTML = `<p>${esc(e.message)}</p>`;
      showToast(e.message);
    }
  } finally {
    if (serial === panelState.serial) {
      button.disabled = false;
      el.setAttribute("aria-busy", "false");
    }
  }
}
function initInteractions() {
  document
    .querySelectorAll("[data-cart-open]")
    .forEach((b) => b.addEventListener("click", openCartDrawer));
  document.querySelectorAll("[data-panel-open]").forEach((b) =>
    b.addEventListener("click", () => {
      openDialog(document.querySelector("#panel-dialog"));
      loadPanel();
    }),
  );
  document.querySelector("#panel-search").addEventListener("submit", (e) => {
    e.preventDefault();
    loadPanel();
  });
  document
    .querySelector("#panel-more")
    .addEventListener("click", () => loadPanel(true));
  document.querySelector("#checkout").addEventListener("click", () => {
    if (shippingState.cost === null && Cart.count()) {
      showToast(
        "Calculá el envío con tu código postal para ver el total estimado.",
      );
      document.querySelector("#cart-cp").focus();
      return;
    }
    if (Cart.count())
      showToast(
        "¡Genial! El pago online se activa al pasar la web a producción.",
      );
  });
  document.addEventListener("cart:updated", () => {
    if (document.querySelector("#cart-dialog").open) renderCart();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === Cart.KEY)
      hydrateCart()
        .then(() => {
          updateCartBadge();
          if (document.querySelector("#cart-dialog").open) renderCart();
        })
        .catch(() => {});
  });
  document.addEventListener("click", async (e) => {
    const detail = e.target.closest("[data-product]");
    if (detail) {
      e.preventDefault();
      openQuick(detail.dataset.product);
      return;
    }
    const zoom = e.target.closest(".quick-visual");
    if (zoom) {
      const on = zoom.classList.toggle("zoomed");
      zoom.setAttribute("aria-pressed", String(on));
      return;
    }
    const step = e.target.closest("[data-step]");
    if (step) {
      const group = step.closest(".stepper"),
        output = group.querySelector("output"),
        max = Number(group.dataset.max) || 1;
      const n = Math.max(
        1,
        Math.min(
          max,
          Number(output.value || output.textContent) +
            Number(step.dataset.step),
        ),
      );
      const line = step.closest("[data-cart-id]");
      if (line) Cart.setQty(line.dataset.cartId, n);
      else output.value = n;
      return;
    }
    const remove = e.target.closest("[data-remove]");
    if (remove) {
      Cart.remove(remove.dataset.remove);
      return;
    }
    const add = e.target.closest("[data-add],[data-buy]");
    if (add && !add.disabled) {
      try {
        const id = add.dataset.add || add.dataset.buy;
        let p = getProducto(id);
        if (!p) p = (await products({ ids: id, limit: 1 })).items[0];
        if (!p || p.stock <= 0) {
          showToast("Consultá con Fashion_style por este producto.");
          return;
        }
        const wrap = add.closest("[data-id]");
        const qty = Number(wrap?.querySelector("output")?.value) || 1;
        if (Cart.get().length >= 30 && !Cart.get().some((i) => i.id === id)) {
          showToast("Podés guardar hasta 30 productos en esta selección.");
          return;
        }
        const current = Cart.get().find((i) => i.id === id)?.qty || 0;
        Cart.add(p, qty);
        if (add.dataset.buy) openCartDrawer();
        else
          showToast(
            current >= p.stock
              ? "Ya agregaste todas las unidades disponibles."
              : `${p.nombre} se agregó al carrito.`,
          );
      } catch (error) {
        showToast(error.message);
      }
      return;
    }
    if (e.target.closest("[data-retry]")) loadCatalog();
  });
}
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  const img = hero.querySelector("[data-hero-img]");
  if (img)
    tl.from(img, { scale: 1.07, duration: 1.7, clearProps: "transform" }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow,.hero-brand"),
    {
      y: 16,
      opacity: 0,
      duration: 0.8,
      stagger: 0.08,
      clearProps: "transform,opacity",
    },
    0.05,
  )
    .from(
      hero.querySelectorAll("h1"),
      { y: 24, opacity: 0, duration: 1.1, clearProps: "transform,opacity" },
      0.15,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 20, opacity: 0, duration: 0.9, clearProps: "transform,opacity" },
      0.3,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      {
        y: 16,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        clearProps: "transform,opacity",
      },
      0.45,
    );
}
async function start() {
  Cart.get = function () {
    try {
      return cleanCart(JSON.parse(localStorage.getItem(this.KEY)));
    } catch {
      return [];
    }
  };
  Cart.save = function (items) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(cleanCart(items)));
    } catch {
      showToast(
        "Tu navegador no permite guardar el carrito. Habilitá el almacenamiento para continuar.",
      );
    }
    document.dispatchEvent(new CustomEvent("cart:updated"));
  };
  initNav();
  initDialogs();
  initInteractions();
  initShipping();
  initFloats();
  initModelBarScroll();
  initHeroMotion();
  updateCartBadge();
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  if (typeof ScrollTrigger !== "undefined")
    window.addEventListener("load", () => ScrollTrigger.refresh());
  try {
    const config = await api({ action: "config" });
    CATEGORIAS = config.categories;
    initCategories();
    await hydrateCart();
    await Promise.all([initFeatured(), initCatalog()]);
  } catch (e) {
    showToast(e.message);
  } finally {
    initReveals();
    if (typeof gsap === "undefined")
      document
        .querySelectorAll("[data-animate]")
        .forEach((el) => el.classList.add("in"));
    syncModelLinks();
    refresh();
  }
  const slug = new URLSearchParams(location.search).get("producto");
  if (slug) openQuick(slug, false);
}
start();
