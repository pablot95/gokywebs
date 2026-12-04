function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
function sanitizeCart(raw) {
  if (!Array.isArray(raw)) return [];
  const unique = new Map();
  raw.slice(0, 40).forEach((item) => {
    if (
      !item ||
      !/^ehi-\d{3,6}$/.test(item.id) ||
      !Number.isFinite(Number(item.qty))
    )
      return;
    const qty = Math.max(1, Math.min(99, Math.floor(Number(item.qty))));
    unique.set(item.id, { id: item.id, qty });
  });
  return [...unique.values()];
}
function calculateOrder(items, products, mode = "retiro", postal = "") {
  let subtotal = 0,
    portions = 0,
    portionSubtotal = 0;
  sanitizeCart(items).forEach((item) => {
    const p = products.find((product) => product.id === item.id);
    if (!p || p.stock <= 0) return;
    const quantity = Math.min(item.qty, p.stock);
    subtotal += p.precio * quantity;
    if (p.porcion) {
      portions += quantity;
      portionSubtotal += p.precio * quantity;
    }
  });
  const discount = portions === 2 ? Math.round(portionSubtotal * 0.1) : 0;
  const shipping =
    mode === "retiro" ? 0 : postal !== "6600" ? null : portions >= 3 ? 0 : 1500;
  return {
    subtotal,
    portions,
    discount,
    shipping,
    total: shipping === null ? null : subtotal - discount + shipping,
  };
}
if (typeof module !== "undefined")
  module.exports = { normalizeText, sanitizeCart, calculateOrder };
if (typeof window !== "undefined") {
  const PRODUCTOS = [];
  let CATEGORIAS = [];
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let revealsListos = false;
  const modelo = document.body.dataset.modelo || "1";
  const catalogUrl = modelo === "2" ? "catalogo-2.html" : "catalogo.html";
  const page = document.body.dataset.pagina;
  const $ = (selector) => document.querySelector(selector);
  let deliveryPostal = "";
  let activeOverlay = null;
  let returnFocus = null;
  let modalRequest = 0;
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
    KEY: "elhornodeines_cart",
    get() {
      try {
        return sanitizeCart(JSON.parse(localStorage.getItem(this.KEY)));
      } catch {
        return [];
      }
    },
    save(items) {
      try {
        localStorage.setItem(this.KEY, JSON.stringify(sanitizeCart(items)));
      } catch {
        showToast(
          "Tu navegador no pudo guardar el pedido. Habilitá el almacenamiento para continuar.",
        );
        return;
      }
      document.dispatchEvent(new CustomEvent("cart:updated"));
    },
    add(producto, qty = 1) {
      const items = this.get();
      const existing = items.find((i) => i.id === producto.id);
      if (existing)
        existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
      else
        items.push({
          id: producto.id,
          qty: Math.min(qty, producto.stock ?? 99),
        });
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
    nav
      .querySelectorAll("a")
      .forEach((a) => a.addEventListener("click", close));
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
      const scrolled =
        window.scrollY > 600 || wsp?.classList.contains("visible");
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

  function cacheProducts(items) {
    items.slice(0, 100).forEach((p) => {
      const existing = PRODUCTOS.findIndex((x) => x.id === p.id);
      if (existing >= 0) PRODUCTOS.splice(existing, 1);
      PRODUCTOS.push(p);
      if (PRODUCTOS.length > 100) PRODUCTOS.shift();
    });
  }
  async function requestProducts(params = {}, signal) {
    const url = new URL("api.php", window.location.href);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined)
        url.searchParams.set(key, String(value));
    });
    const response = await window.fetch(url, { signal });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "No pudimos cargar las porciones.");
    if (data.items) cacheProducts(data.items);
    return data;
  }
  function refreshScroll() {
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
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
  function stepper(id, qty = 1) {
    return `<div class="stepper" data-product="${esc(id)}"><button type="button" data-qty="-1" aria-label="Quitar una unidad">−</button><output>${qty}</output><button type="button" data-qty="1" aria-label="Sumar una unidad">+</button></div>`;
  }
  function cardHTML(p, rail = false) {
    return `<article class="product-card" data-product="${esc(p.id)}" data-animate="${rail ? "der" : "subir"}" style="opacity:0;transform:translate${rail ? "X(40px)" : "Y(32px)"}"><button type="button" class="product-picture" data-detail="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${esc(p.imagen)}" width="600" height="768" alt="${esc(p.nombre)}"><span class="product-label">${esc(p.formato)}</span></button><div class="product-info"><h3><button type="button" class="product-name" data-detail="${esc(p.id)}">${esc(p.nombre)}</button></h3><div class="product-price"><span>${formatearPrecio(p.precio)}</span>${p.precioDemo ? "<small>Precio de ejemplo</small>" : "<small>Por presentación</small>"}</div><div class="prod-actions">${stepper(p.id)}<button type="button" class="btn prod-add" data-add="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock <= 0 ? "Sin stock" : "Agregar"}</button></div><button type="button" class="buy-now" data-buy="${esc(p.id)}">Comprar ahora</button></div></article>`;
  }
  async function loadHome() {
    const target = $("#homeProducts");
    if (!target) return;
    try {
      const data = await requestProducts({ featured: 1, limit: 8 });
      target.innerHTML = data.items
        .map((p) => cardHTML(p, modelo === "1"))
        .join("");
      if (modelo === "1") initRailDrag(target);
    } catch {
      target.innerHTML =
        '<p>No pudimos cargar los sabores. <button type="button" class="text-link" data-retry-home>Volver a intentar</button></p>';
    }
  }
  function initRailDrag(vp) {
    if (!vp) return;
    let dragging = false,
      moved = false,
      startX = 0,
      startScroll = 0,
      pointerId = null;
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
      if (!moved && Math.abs(dx) < 6) return;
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
    const prev = $("#railPrev"),
      next = $("#railNext");
    const sync = () => {
      if (prev) prev.disabled = vp.scrollLeft <= 2;
      if (next)
        next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
    };
    prev?.addEventListener("click", () =>
      vp.scrollBy({
        left: -310,
        behavior: reduceMotion ? "instant" : "smooth",
      }),
    );
    next?.addEventListener("click", () =>
      vp.scrollBy({ left: 310, behavior: reduceMotion ? "instant" : "smooth" }),
    );
    vp.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }
  let catalogCursor = null,
    catalogController = null,
    catalogLoaded = 0;
  function currentFilters() {
    const form = $("#filters");
    if (!form) return {};
    return Object.fromEntries(new window.FormData(form).entries());
  }
  async function loadCatalog(append = false) {
    const target = $("#catalogProducts");
    if (!target) return;
    catalogController?.abort();
    catalogController = new window.AbortController();
    const control = catalogController;
    const params = { ...currentFilters(), limit: 16 };
    if (append) params.cursor = catalogCursor;
    $("#loadMore").disabled = true;
    $("#resultCount").textContent = "Buscando cosas ricas…";
    target.setAttribute("aria-busy", "true");
    try {
      const data = await requestProducts(params, control.signal);
      if (control !== catalogController) return;
      if (!append) {
        target.innerHTML = "";
        catalogLoaded = 0;
      }
      target.insertAdjacentHTML(
        "beforeend",
        data.items.map((p) => cardHTML(p)).join(""),
      );
      catalogLoaded += data.items.length;
      while (target.children.length > 96) target.firstElementChild.remove();
      catalogCursor = data.nextCursor;
      $("#loadMore").hidden = !catalogCursor;
      $("#resultCount").textContent =
        `${data.total} ${data.total === 1 ? "sabor para elegir" : "sabores para elegir"}`;
      $("#pageStatus").textContent =
        `${Math.min(catalogLoaded, data.total)} de ${data.total} productos${catalogLoaded > 96 ? " · Se muestran los últimos 96 de esta búsqueda." : ""}`;
      $("#emptyResults").hidden = data.total > 0;
      const f = data.filters;
      const url = new URL(window.location.href);
      ["cat", "q", "sabor", "orden", "max"].forEach((key) => {
        const val = f[key];
        if (val && val !== "destacados") url.searchParams.set(key, String(val));
        else url.searchParams.delete(key);
      });
      window.history.replaceState({}, "", url);
      document.querySelectorAll('.gw-modelos a').forEach(a => { a.search = url.search; });
      const cat = CATEGORIAS.find((c) => c.id === f.cat);
      $("#crumb").textContent = cat ? `Catálogo / ${cat.nombre}` : "Catálogo";
      revealNewVisible(target);
      refreshScroll();
    } catch (error) {
      if (error.name === "AbortError") return;
      $("#resultCount").innerHTML =
        'No pudimos cargar las porciones. <button type="button" class="text-link" data-retry-catalog>Volver a intentar</button>';
    } finally {
      if (control === catalogController) {
        $("#loadMore").disabled = false;
        target.removeAttribute("aria-busy");
      }
    }
  }
  function revealNewVisible(target) {
    if (!revealsListos) return;
    if (target.getBoundingClientRect().top < window.innerHeight)
      revelarNuevos(target);
    else initReveals();
  }
  function initCatalog() {
    const form = $("#filters");
    if (!form) return;
    const params = new URLSearchParams(window.location.search);
    for (const key of ["q", "cat", "sabor", "max", "orden"]) {
      const input = form.elements.namedItem(key);
      const value = params.get(key);
      if (
        value !== null &&
        (input.tagName !== "SELECT" ||
          [...input.options].some((o) => o.value === value))
      )
        input.value = value;
    }
    let timer;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearTimeout(timer);
      loadCatalog();
    });
    form.addEventListener("change", () => {
      clearTimeout(timer);
      loadCatalog();
    });
    form.addEventListener("input", (e) => {
      if (e.target.name !== "q") return;
      clearTimeout(timer);
      timer = setTimeout(() => loadCatalog(), 300);
    });
    form.addEventListener("reset", () => {
      clearTimeout(timer);
      setTimeout(() => loadCatalog(), 0);
    });
    $("#loadMore").addEventListener("click", () => loadCatalog(true));
    $(".gw-modelos")
      .querySelectorAll("a")
      .forEach((a) => {
        a.search = window.location.search;
      });
  }
  let adminCursor = null,
    adminController = null;
  async function loadAdmin(append = false) {
    if (!$("#adminProducts")) return;
    adminController?.abort();
    adminController = new window.AbortController();
    const control = adminController;
    const params = { limit: 100, q: $("#adminSearch").elements.q.value };
    if (append) params.cursor = adminCursor;
    $("#adminMore").disabled = true;
    try {
      const data = await requestProducts(params, control.signal);
      if (control !== adminController) return;
      $("#adminProducts").innerHTML = data.items
        .map(
          (p) =>
            `<article class="admin-row" data-animate="subir" style="opacity:0;transform:translateY(24px)"><img src="${esc(p.imagen)}" width="70" height="80" alt="${esc(p.nombre)}"><div><h2>${esc(p.nombre)}</h2><small>${esc(p.formato)} · Disponibilidad de muestra</small></div><p class="admin-price">${formatearPrecio(p.precio)}${p.precioDemo ? "<small>Precio de ejemplo</small>" : ""}</p><button type="button" class="btn" data-detail="${esc(p.id)}">Ver ficha</button></article>`,
        )
        .join("");
      adminCursor = data.nextCursor;
      $("#adminMore").hidden = !adminCursor;
      $("#adminCount").textContent =
        `${data.total} coincidencias · ${data.items.length} productos en esta página`;
      revealNewVisible($("#adminProducts"));
      refreshScroll();
    } catch (error) {
      if (error.name !== "AbortError")
        $("#adminCount").innerHTML =
          'No se pudo cargar el catálogo. <button type="button" class="text-link" data-retry-admin>Volver a intentar</button>';
    } finally {
      if (control === adminController) $("#adminMore").disabled = false;
    }
  }
  function initAdmin() {
    const form = $("#adminSearch");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      loadAdmin();
    });
    form.addEventListener("reset", () => setTimeout(() => loadAdmin(), 0));
    $("#adminMore").addEventListener("click", () => loadAdmin(true));
  }
  function openOverlay(overlay) {
    const trigger = activeOverlay ? returnFocus : document.activeElement;
    if (activeOverlay) closeOverlay(false);
    returnFocus = trigger;
    activeOverlay = overlay;
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    document
      .querySelectorAll(".site-header,main,.site-footer")
      .forEach((el) => (el.inert = true));
    overlay.querySelector("button,a,input,select")?.focus();
  }
  function closeOverlay(focus = true) {
    if (!activeOverlay) return;
    activeOverlay.hidden = true;
    activeOverlay = null;
    modalRequest++;
    document.body.classList.remove("no-scroll");
    document
      .querySelectorAll(".site-header,main,.site-footer")
      .forEach((el) => (el.inert = false));
    if (focus) returnFocus?.focus();
  }
  async function ensureProduct(id) {
    let p = getProducto(id);
    if (!p) p = (await requestProducts({ ids: id, limit: 1 })).items[0];
    return p;
  }
  async function showProduct(id) {
    try {
      const p = await ensureProduct(id);
      if (!p) return;
      const overlay = $("#productOverlay");
      const photos = [p.imagen, ...p.galeria.filter((x) => x !== p.imagen)];
      $("#productDetail").innerHTML =
        `<div class="detail-layout" data-product="${esc(p.id)}"><div><img class="detail-main-photo" id="detailImage" src="${esc(photos[0])}" width="600" height="700" alt="${esc(p.nombre)}"><div class="gallery-thumbs">${photos.map((src, i) => `<button type="button" data-gallery="${esc(src)}" aria-label="Ver imagen ${i + 1}" aria-pressed="${i === 0}"><img src="${esc(src)}" width="60" height="70" alt="${i === 0 ? "Presentación del producto" : "Imagen enviada por el negocio"}"></button>`).join("")}</div><p class="fineprint">${p.ilustrativa ? "Primera foto ilustrativa. La segunda fue compartida por el negocio." : "Imagen compartida por El horno de Inés."}</p></div><div class="detail-copy"><p class="eyebrow">${esc(p.formato.toUpperCase())}</p><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><p class="detail-price">${formatearPrecio(p.precio)}</p><p class="fineprint">${p.precioDemo ? "Precio de ejemplo, a confirmar con Inés." : "Precio tomado del material enviado por el negocio. Confirmá su vigencia al pedir."}</p><p class="fineprint">Disponibilidad de muestra. Si tenés alguna alergia, consultá antes de comprar.</p><div class="prod-actions">${stepper(p.id)}<button type="button" class="btn prod-add" data-add="${esc(p.id)}">Agregar al carrito</button></div><button type="button" class="buy-now" data-buy="${esc(p.id)}">Comprar ahora</button><div class="related"><h3>También puede gustarte</h3><div class="related-items" id="relatedItems"></div></div></div></div>`;
      overlay
        .querySelector("[role=dialog]")
        .setAttribute("aria-label", p.nombre);
      openOverlay(overlay);
      const token = ++modalRequest;
      const data = await requestProducts({ cat: p.categoria, limit: 4 });
      if (token === modalRequest && activeOverlay === overlay)
        $("#relatedItems").innerHTML = data.items
          .filter((x) => x.id !== p.id)
          .slice(0, 3)
          .map(
            (x) =>
              `<button type="button" data-detail="${esc(x.id)}">${esc(x.nombre)}</button>`,
          )
          .join("");
      const schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.nombre,
        image: new URL(p.imagen, window.location.href).href,
        description: p.descripcion,
        offers: {
          "@type": "Offer",
          priceCurrency: "ARS",
          price: p.precio,
          availability: "https://schema.org/PreOrder",
          url: new URL(catalogUrl + "?producto=" + p.slug, window.location.href)
            .href,
        },
      };
      let node = $("#productSchema");
      if (!node) {
        node = document.createElement("script");
        node.id = "productSchema";
        node.type = "application/ld+json";
        document.head.appendChild(node);
      }
      node.textContent = JSON.stringify(schema);
    } catch {
      showToast("No pudimos abrir esta porción. Volvé a intentar.");
    }
  }
  async function syncCartProducts() {
    const items = Cart.get();
    if (!items.length) return;
    const data = await requestProducts({
      ids: items.map((i) => i.id).join(","),
      limit: 40,
    });
    const valid = items
      .filter((i) => data.items.some((p) => p.id === i.id && p.stock > 0))
      .map((i) => ({
        id: i.id,
        qty: Math.min(i.qty, data.items.find((p) => p.id === i.id).stock),
      }));
    if (JSON.stringify(valid) !== JSON.stringify(items)) Cart.save(valid);
  }
  async function openCartDrawer() {
    try {
      await syncCartProducts();
      renderCart();
      openOverlay($("#cartOverlay"));
    } catch {
      showToast(
        "No pudimos actualizar los precios. Volvé a abrir el carrito en un momento.",
      );
    }
  }
  function renderCart() {
    const items = Cart.get();
    const target = $("#cartItems");
    $("#cartCheckout").hidden = !items.length;
    if (!items.length) {
      target.innerHTML = `<div class="cart-empty"><h3>Un antojo pendiente.</h3><p>Tu pedido todavía está vacío. Elegí la primera porción.</p><a class="btn" href="${catalogUrl}">Ver las porciones</a></div>`;
      return;
    }
    target.innerHTML = items
      .map((item) => {
        const p = getProducto(item.id);
        if (!p) return "";
        return `<article class="cart-line" data-product="${esc(p.id)}"><img src="${esc(p.imagen)}" width="68" height="86" alt="${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><p class="line-price">${formatearPrecio(p.precio * item.qty)}</p>${stepper(p.id, item.qty)}</div><button type="button" class="icon-btn" data-remove="${esc(p.id)}" aria-label="Quitar ${esc(p.nombre)}">×</button></article>`;
      })
      .join("");
    renderTotals();
  }
  function renderTotals() {
    const mode = $("#deliveryMode").value;
    const order = calculateOrder(Cart.get(), PRODUCTOS, mode, deliveryPostal);
    $("#shippingForm").hidden = mode !== "envio";
    $("#cartTotals").innerHTML =
      `<div class="total-line"><span>Subtotal</span><span>${formatearPrecio(order.subtotal)}</span></div>${order.discount ? `<div class="total-line discount"><span>Promo 2 porciones · 10%</span><span>−${formatearPrecio(order.discount)}</span></div>` : ""}<div class="total-line"><span>${mode === "retiro" ? "Retiro a coordinar" : "Envío"}</span><span>${order.shipping === null ? "Calculá tu envío" : order.shipping === 0 ? "Sin cargo" : formatearPrecio(order.shipping) + " (ejemplo)"}</span></div>${order.portions >= 3 && mode === "envio" && deliveryPostal === "6600" ? '<p class="fineprint">Promo de 3 porciones: envío gratis aplicado.</p>' : ""}<div class="total-line grand-total"><span>Total${order.total === null ? " sin envío" : ""}</span><span>${formatearPrecio(order.total ?? order.subtotal - order.discount)}</span></div>`;
    $("#checkout").disabled = order.total === null;
  }
  function quantityFor(button) {
    return (
      Number(
        button.closest("[data-product]")?.querySelector("output")?.textContent,
      ) || 1
    );
  }
  async function addProduct(id, qty, buy) {
    try {
      const p = await ensureProduct(id);
      if (!p || p.stock <= 0) {
        showToast("Esta porción no está disponible.");
        return;
      }
      if (Cart.get().length >= 40 && !Cart.get().some((i) => i.id === id)) {
        showToast("Podés sumar hasta 40 sabores distintos por pedido.");
        return;
      }
      Cart.add(p, Math.max(1, Math.min(qty, p.stock)));
      if (buy) await openCartDrawer();
      else showToast(`${p.nombre} se sumó a tu pedido.`);
    } catch {
      showToast("No pudimos agregar esta porción. Volvé a intentar.");
    }
  }
  function initEvents() {
    document.addEventListener("click", async (e) => {
      const button = e.target.closest("button,a");
      if (!button) return;
      if (button.hasAttribute("data-open-cart")) openCartDrawer();
      if (button.hasAttribute("data-close")) closeOverlay();
      if (button.dataset.detail) showProduct(button.dataset.detail);
      if (button.dataset.add)
        addProduct(button.dataset.add, quantityFor(button), false);
      if (button.dataset.buy)
        addProduct(button.dataset.buy, quantityFor(button), true);
      if (button.dataset.remove) {
        Cart.remove(button.dataset.remove);
        renderCart();
      }
      if (button.dataset.qty) {
        const holder = button.closest(".stepper"),
          id = holder.dataset.product;
        const p = await ensureProduct(id);
        if (!p) return;
        const next = Math.max(
          1,
          Math.min(
            Number(holder.querySelector("output").textContent) +
              Number(button.dataset.qty),
            p.stock,
          ),
        );
        if (button.closest("#cartItems")) {
          Cart.setQty(id, next);
          renderCart();
        } else holder.querySelector("output").textContent = next;
      }
      if (button.dataset.gallery) {
        $("#detailImage").src = button.dataset.gallery;
        $(".gallery-thumbs")
          .querySelectorAll("button")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      }
      if (button.hasAttribute("data-clear")) $("#filters")?.reset();
      if (button.hasAttribute("data-retry-catalog")) loadCatalog();
      if (button.hasAttribute("data-retry-admin")) loadAdmin();
      if (button.hasAttribute("data-retry-home")) {
        await loadHome();
        initReveals();
      }
    });
    document.querySelectorAll(".overlay").forEach((overlay) =>
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeOverlay();
      }),
    );
    document.addEventListener("keydown", (e) => {
      const menu = $("#mainNav");
      const area =
        activeOverlay || (menu?.classList.contains("open") ? menu : null);
      if (e.key === "Escape" && activeOverlay) {
        e.preventDefault();
        closeOverlay();
      }
      if (e.key !== "Tab" || !area) return;
      const focusable = [
        ...area.querySelectorAll(
          "a[href],button:not([disabled]),input,select,summary",
        ),
      ].filter((el) => el.getClientRects().length);
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    });
    $("#deliveryMode").addEventListener("change", renderTotals);
    $("#postalCode").addEventListener("input", () => {
      deliveryPostal = "";
      $("#shippingError").textContent = "";
      renderTotals();
    });
    $("#shippingForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const postal = $("#postalCode").value.trim();
      if (!/^\d{4}$/.test(postal)) {
        $("#shippingError").textContent =
          "Ingresá un código postal de 4 números.";
        return;
      }
      deliveryPostal = postal === "6600" ? postal : "";
      $("#shippingError").textContent =
        postal === "6600"
          ? "Envío calculado para Mercedes. Tarifa de demostración."
          : "Consultale a Inés por esta zona. Podés elegir retiro a coordinar.";
      renderTotals();
    });
    $("#checkout").addEventListener("click", () =>
      showToast(
        "¡Genial! El pago online se activa al pasar la web a producción.",
      ),
    );
    window.addEventListener("storage", (e) => {
      if (e.key === Cart.KEY) {
        updateCartBadge();
        if (activeOverlay === $("#cartOverlay"))
          syncCartProducts()
            .then(renderCart)
            .catch(() =>
              showToast("Reabrí el carrito para actualizar el pedido."),
            );
      }
    });
    document
      .querySelectorAll("details")
      .forEach((d) => d.addEventListener("toggle", refreshScroll));
  }
  function initCategories() {
    const toggle = $("#categoryToggle"),
      panel = $("#categoryPanel");
    if (!toggle || !panel) return;
    let timer;
    const set = (open) => {
      clearTimeout(timer);
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => set(panel.hidden));
    toggle.parentElement.addEventListener("mouseenter", () => {
      if (window.matchMedia("(hover:hover) and (min-width:769px)").matches)
        set(true);
    });
    toggle.parentElement.addEventListener("mouseleave", () => {
      if (window.matchMedia("(min-width:769px)").matches)
        timer = setTimeout(() => set(false), 120);
    });
    toggle.parentElement.addEventListener("focusout", (e) => {
      if (!toggle.parentElement.contains(e.relatedTarget)) set(false);
    });
    document.addEventListener("click", (e) => {
      if (!toggle.parentElement.contains(e.target)) set(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        set(false);
        toggle.focus();
      }
    });
  }
  function initHeroMotion() {
    if (reduceMotion || typeof gsap === "undefined") return;
    const hero = $(".hero");
    if (!hero) return;
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(
      hero.querySelector(".hero-brand"),
      { y: 12, opacity: 0, duration: 0.6, clearProps: "all" },
      0,
    )
      .from(
        hero.querySelector(".hero-eyebrow"),
        { opacity: 0, y: 14, duration: 0.7, clearProps: "all" },
        0.08,
      )
      .from(
        hero.querySelector("h1"),
        { opacity: 0, y: 24, duration: 0.9, clearProps: "all" },
        0.16,
      )
      .from(
        hero.querySelector(".hero-lead"),
        { opacity: 0, y: 18, duration: 0.8, clearProps: "all" },
        0.3,
      )
      .from(
        hero.querySelector(".hero-ctas"),
        { opacity: 0, y: 18, duration: 0.8, clearProps: "all" },
        0.4,
      );
    if (modelo === "1")
      tl.from(
        hero.querySelectorAll(".cake-photo"),
        {
          rotation: 0,
          y: 28,
          duration: 1.3,
          stagger: 0.1,
          clearProps: "transform",
        },
        0.3,
      );
  }
  async function start() {
    if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
      gsap.registerPlugin(ScrollTrigger);
    if (typeof gsap === "undefined")
      document
        .querySelectorAll("[data-animate]")
        .forEach((el) => el.classList.add("in"));
    if (typeof ScrollTrigger !== "undefined")
      window.addEventListener("load", () => ScrollTrigger.refresh());
    initNav();
    initCategories();
    initModelBarScroll();
    initFloats();
    initEvents();
    initCatalog();
    initAdmin();
    updateCartBadge();
    initHeroMotion();
    try {
      const data = await requestProducts({ action: "config" });
      CATEGORIAS = data.categories;
      document.querySelectorAll("[data-category-count]").forEach((el) => {
        el.textContent =
          CATEGORIAS.find((c) => c.id === el.dataset.categoryCount)?.count ??
          "";
      });
      const cat = new URLSearchParams(window.location.search).get("cat");
      document.querySelectorAll("[data-category]").forEach((a) => {
        if (a.dataset.category === cat) a.setAttribute("aria-current", "page");
      });
    } catch {
      CATEGORIAS = [];
    }
    if (page === "home") await loadHome();
    if (page === "catalogo") await loadCatalog();
    if (page === "admin") await loadAdmin();
    initReveals();
    refreshScroll();
    const slug = new URLSearchParams(window.location.search).get("producto");
    if (slug) {
      try {
        const data = await requestProducts({ slug, limit: 1 });
        if (data.items[0]) await showProduct(data.items[0].id);
      } catch {
        showToast("No pudimos abrir el producto. Probá desde el catálogo.");
      }
    }
  }
  start().catch(() => {
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
    showToast("Recargá la página para volver a intentarlo.");
  });
}
