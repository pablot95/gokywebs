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
  KEY: "floreriaclaudio_cart",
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
let PRODUCTOS = [];
let config = null;
let categoryData = [];
let catalogCursor = null;
let catalogShown = 0;
let catalogController = null;
let panelCursor = null;
let panelShown = 0;
let panelQuery = "";
let panelRequest = 0;
let checkoutKey = null;
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const WHATSAPP_NUMBER = "5491149480527";
const catalogURL =
  document.body.dataset.modelo === "2" ? "catalogo-2.html" : "catalogo.html";
const $ = (selector, root = document) => root.querySelector(selector);
const refresh = () => {
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
};
const normalizar = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const safeCart = (value) =>
  Array.isArray(value)
    ? value
        .filter(
          (x) =>
            x &&
            /^fc-\d{3,6}$/.test(x.id) &&
            Number.isInteger(x.qty) &&
            x.qty > 0 &&
            x.qty <= 99,
        )
        .slice(0, 30)
        .filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i)
        .map((x) => ({ id: x.id, qty: x.qty }))
    : [];
async function api(action, params = {}, options = {}) {
  const url = new URL("api.php", location.href);
  url.search = new URLSearchParams({ action, ...params }).toString();
  const res = await window.fetch(url, { credentials: "same-origin", ...options });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("No pudimos cargar la tienda. Volvé a intentarlo.");
  }
  if (!res.ok)
    throw new Error(
      data.error || "Algo no salió como esperábamos. Probá de nuevo.",
    );
  return data;
}
function remember(items) {
  const pins = new Set(Cart.get().map((p) => p.id));
  for (const p of items) {
    PRODUCTOS = PRODUCTOS.filter((old) => old.id !== p.id);
    PRODUCTOS.push(p);
  }
  while (PRODUCTOS.length > 100) {
    const index = PRODUCTOS.findIndex((p) => !pins.has(p.id));
    if (index < 0) break;
    PRODUCTOS.splice(index, 1);
  }
}
async function hydrateCart() {
  const items = Cart.get();
  if (!items.length) return;
  const data = await api("products", {
    ids: items.map((x) => x.id).join(","),
    limit: 30,
  });
  remember(data.items);
  const next = items.flatMap((line) => {
    const p = data.items.find((item) => item.id === line.id);
    return p && p.stock > 0
      ? [{ id: line.id, qty: Math.min(line.qty, p.stock) }]
      : [];
  });
  if (JSON.stringify(next) !== JSON.stringify(items)) Cart.save(next);
}
function protectCart() {
  Cart.get = function () {
    try {
      return safeCart(JSON.parse(localStorage.getItem(this.KEY)));
    } catch {
      return [];
    }
  };
  const save = Cart.save.bind(Cart);
  Cart.save = function (items) {
    try {
      save(safeCart(items));
      checkoutKey = null;
    } catch {
      showToast(
        "Tu navegador no permite guardar el carrito. Habilitá el almacenamiento para probarlo.",
      );
    }
  };
  const add = Cart.add.bind(Cart);
  Cart.add = function (p, qty = 1) {
    if (!p || p.stock <= 0 || !Number.isInteger(qty) || qty < 1) return;
    if (this.get().length >= 30 && !this.get().some((x) => x.id === p.id)) {
      showToast("Podés probar hasta 30 productos distintos.");
      return;
    }
    add(p, qty);
  };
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
function cardHTML(p) {
  const label =
    categoryData.find((c) => c.id === p.categoria)?.nombre || p.categoria;
  return `<article class="prod-card" data-id="${esc(p.id)}" data-animate="subir" style="opacity:0;transform:translateY(32px)"><div class="prod-photo"><a href="${catalogURL}?producto=${esc(p.slug)}" data-product="${esc(p.slug)}" aria-label="Ver ${esc(p.nombre)}"><img src="${esc(p.image)}" width="1024" height="1024" alt="${esc(p.nombre)}"><span class="quick-label" aria-hidden="true">＋</span></a><span class="prod-caption">${esc(label)}</span></div><div class="prod-info"><h3 class="prod-name"><a href="${catalogURL}?producto=${esc(p.slug)}" data-product="${esc(p.slug)}">${esc(p.nombre)}</a></h3><p class="prod-price">${formatearPrecio(precioFinal(p))}</p>${p.stock > 0 ? `<div class="prod-actions"><div class="stepper"><button type="button" data-qty="-1" aria-label="Menos ${esc(p.nombre)}">−</button><output aria-label="Cantidad">1</output><button type="button" data-qty="1" aria-label="Más ${esc(p.nombre)}">+</button></div><button type="button" class="btn prod-add" data-add="${esc(p.id)}">Agregar al carrito</button></div><button type="button" class="prod-buy" data-buy="${esc(p.id)}">Comprar ahora</button>` : '<p class="prod-sold">Sin disponibilidad en la muestra</p>'}</div></article>`;
}
function showDialog(dialog) {
  document.querySelectorAll("dialog[open]").forEach((d) => {
    if (d !== dialog) d.close();
  });
  dialog.showModal();
  document.body.classList.add("no-scroll");
}
function initDialogs() {
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog
      .querySelector("[data-close]")
      ?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (
        !document.querySelector("dialog[open]") &&
        !$("#mainNav")?.classList.contains("open")
      )
        document.body.classList.remove("no-scroll");
      if (dialog.id === "quick-dialog") {
        const url = new URL(location.href);
        url.searchParams.delete("producto");
        window.history.replaceState(null, "", url);
        $("#product-schema")?.remove();
      }
    });
  });
}
async function openProduct(slug) {
  try {
    const data = await api("products", { slug, limit: 1 });
    const p = data.items[0];
    if (!p) return;
    remember([p]);
    const container = $("#quick-content");
    container.innerHTML = `<div class="quick-layout" data-id="${esc(p.id)}"><div><button type="button" class="quick-visual" aria-label="Acercar imagen de ${esc(p.nombre)}"><img src="${esc(p.image)}" width="1024" height="1024" alt="${esc(p.nombre)}"></button><p class="demo-note">Tocá la foto para ver el detalle. Imagen ilustrativa.</p></div><div class="quick-copy"><p class="eyebrow">FLORERÍA CLAUDIO</p><h2>${esc(p.nombre)}</h2><p class="quick-price">${formatearPrecio(precioFinal(p))}</p><p>${esc(p.descripcion)}</p><p class="demo-note">Producto y precio de muestra. Consultá por la composición final.</p>${p.stock > 0 ? `<div class="prod-actions"><div class="stepper"><button type="button" data-qty="-1" aria-label="Quitar una unidad">−</button><output aria-label="Cantidad">1</output><button type="button" data-qty="1" aria-label="Sumar una unidad">+</button></div><button type="button" class="btn prod-add" data-add="${esc(p.id)}">Agregar al carrito</button></div><button type="button" class="prod-buy" data-buy="${esc(p.id)}">Comprar ahora</button>` : '<p class="stock-tag">Sin disponibilidad en la muestra</p>'}<p><a class="text-link" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola, vi ${p.nombre} en la tienda de Florería Claudio. Quisiera consultar las opciones disponibles.`)}" target="_blank" rel="noopener noreferrer">Consultá por este detalle</a></p><div class="similar-products" id="similar-products"></div></div></div>`;
    $(".quick-visual", container).addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const zoom = btn.classList.toggle("zoomed");
      btn.setAttribute("aria-label", zoom ? "Alejar imagen" : "Acercar imagen");
    });
    showDialog($("#quick-dialog"));
    const url = new URL(location.href);
    url.searchParams.set("producto", slug);
    window.history.replaceState(null, "", url);
    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.id = "product-schema";
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nombre,
      description: "Producto ilustrativo de una tienda de demostración.",
      image: new URL(p.image, location.href).href,
    });
    $("#product-schema")?.remove();
    document.head.append(schema);
    const related = await api("products", { cat: p.categoria, limit: 4 });
    if ($("#quick-dialog").open && $(".quick-layout")?.dataset.id === p.id) {
      $("#similar-products").innerHTML =
        "<h3>También puede acompañar</h3>" +
        related.items
          .filter((x) => x.id !== p.id)
          .slice(0, 3)
          .map(
            (x) =>
              `<a href="${catalogURL}?producto=${esc(x.slug)}" data-product="${esc(x.slug)}">${esc(x.nombre)}</a>`,
          )
          .join("");
    }
  } catch (e) {
    showToast(e.message);
  }
}
function renderCart() {
  const items = Cart.get();
  $("#checkout-area").hidden = items.length === 0;
  $("#cart-lines").innerHTML = items.length
    ? items
        .map((item) => {
          const p = getProducto(item.id);
          if (!p) return "";
          return `<div class="cart-line" data-id="${esc(p.id)}"><img src="${esc(p.image)}" width="66" height="78" alt="${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><p>${formatearPrecio(precioFinal(p) * item.qty)}</p><div class="stepper"><button type="button" data-cart-qty="-1" aria-label="Menos ${esc(p.nombre)}">−</button><output>${item.qty}</output><button type="button" data-cart-qty="1" aria-label="Más ${esc(p.nombre)}">+</button></div></div><button type="button" class="icon-btn" data-remove="${esc(p.id)}" aria-label="Quitar ${esc(p.nombre)}">×</button></div>`;
        })
        .join("")
    : `<div class="cart-empty"><h3>¿A quién vas a sorprender?</h3><p>Elegí un detalle y lo guardamos acá.</p><a class="btn" href="${catalogURL}">Explorá los regalos</a></div>`;
  $("#cart-subtotal").textContent = formatearPrecio(Cart.total());
  updateDeliveryTotal();
}
function updateDeliveryTotal() {
  const zone = config?.zones.find(
    (z) => z.id === $("[name=zone]", $("#checkout-form")).value,
  );
  $("#shipping-total").textContent = zone
    ? formatearPrecio(zone.costo)
    : "Elegí una zona";
  $("#cart-total").textContent = formatearPrecio(
    Cart.total() + (zone?.costo || 0),
  );
}
async function openCartDrawer() {
  $("#order-success").hidden = true;
  $("#checkout-error").textContent = "";
  try {
    await hydrateCart();
    renderCart();
    showDialog($("#cart-dialog"));
  } catch (e) {
    showToast(e.message);
  }
}
function initCommerce() {
  document.addEventListener("click", async (e) => {
    const productLink = e.target.closest("[data-product]");
    if (productLink) {
      e.preventDefault();
      await openProduct(productLink.dataset.product);
      return;
    }
    const qty = e.target.closest("[data-qty]");
    if (qty) {
      const parent = qty.closest("[data-id]");
      const p = getProducto(parent?.dataset.id);
      const output = $("output", qty.parentElement);
      output.value = String(
        Math.max(
          1,
          Math.min(
            Number(output.value || output.textContent) +
              Number(qty.dataset.qty),
            p?.stock || 99,
          ),
        ),
      );
      return;
    }
    const add = e.target.closest("[data-add],[data-buy]");
    if (add) {
      const id = add.dataset.add || add.dataset.buy;
      let p = getProducto(id);
      if (!p) {
        const data = await api("products", { ids: id, limit: 1 });
        p = data.items[0];
        remember(data.items);
      }
      if (!p || p.stock <= 0) return;
      const output = $("output", add.closest("[data-id]"));
      const count = Number(output?.value || output?.textContent || 1);
      Cart.add(p, count);
      if (add.hasAttribute("data-buy")) await openCartDrawer();
      else showToast(`${p.nombre} ya está en tu carrito.`);
      return;
    }
    const cartQty = e.target.closest("[data-cart-qty]");
    if (cartQty) {
      const id = cartQty.closest("[data-id]").dataset.id;
      const line = Cart.get().find((x) => x.id === id);
      if (line) Cart.setQty(id, line.qty + Number(cartQty.dataset.cartQty));
      return;
    }
    const remove = e.target.closest("[data-remove]");
    if (remove) {
      Cart.remove(remove.dataset.remove);
      return;
    }
    if (e.target.closest("[data-cart-open]")) await openCartDrawer();
    const panel = e.target.closest("[data-panel-open]");
    if (panel) await openPanel(panel.dataset.panelOpen);
  });
  document.addEventListener("cart:updated", () => {
    renderCart();
    updateCartBadge();
  });
  const form = $("#checkout-form");
  form.zone.addEventListener("change", updateDeliveryTotal);
  form.addEventListener("input", () => {
    checkoutKey = null;
    $("#checkout-error").textContent = "";
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const error = $("#checkout-error");
    const button = $("#checkout-submit");
    const day = new Date(form.date.value + "T12:00:00").getDay();
    if (day === 0) {
      error.textContent =
        "En esta muestra, las entregas son de lunes a sábado. Elegí otro día.";
      form.date.focus();
      return;
    }
    if (!config) {
      error.textContent = "Recargá la tienda para volver a intentar.";
      return;
    }
    button.disabled = true;
    button.textContent = "Registrando la prueba…";
    checkoutKey ||= window.crypto.randomUUID();
    try {
      const payload = {
        ...Object.fromEntries(new window.FormData(form)),
        items: Cart.get(),
        csrf: config.csrf,
        key: checkoutKey,
      };
      const data = await api(
        "orders",
        {},
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      Cart.clear();
      $("#cart-lines").innerHTML = "";
      $("#checkout-area").hidden = true;
      const success = $("#order-success");
      success.hidden = false;
      success.innerHTML = `<div class="success-box"><p class="eyebrow">PEDIDO DE PRUEBA ${esc(data.order.id)}</p><h3>Tu regalo ya tiene su lugar.</h3><p>La prueba quedó registrada en el panel de esta sesión.</p><p><strong>${esc(data.order.date.split("-").reverse().join("/"))} · ${esc(data.order.slot)}</strong><br>${esc(data.order.zone)} · Total ${formatearPrecio(data.order.total)}</p><p class="demo-note">No se realizó ningún cobro ni se enviará el pedido. Mercado Pago y los avisos por correo se activan en producción.</p><button type="button" class="btn" data-panel-open="orders">Ver pedido en el panel</button></div>`;
      success.scrollIntoView({ block: "start" });
      form.reset();
      showToast(
        "¡Genial! El pago online se activa al pasar la web a producción.",
      );
    } catch (err) {
      error.textContent = err.message;
    } finally {
      button.disabled = false;
      button.textContent = "Registrar pedido de prueba";
    }
  });
}
function initCategoryMenu() {
  const menu = $("#category-menu"),
    toggle = $("#category-toggle"),
    wrapper = $(".category-dropdown");
  if (!menu || !toggle) return;
  const cat = new URL(location.href).searchParams.get("cat");
  menu.innerHTML =
    categoryData
      .map(
        (c) =>
          `<a href="${catalogURL}?cat=${esc(c.id)}"${cat === c.id ? ' aria-current="page"' : ""}>${esc(c.nombre)}<small>${c.count}</small></a>`,
      )
      .join("") + `<a href="${catalogURL}">Ver todo el catálogo</a>`;
  let timeout;
  const set = (open) => {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => set(menu.hidden));
  wrapper.addEventListener("pointerenter", (e) => {
    clearTimeout(timeout);
    if (e.pointerType === "mouse" && window.innerWidth > 768) set(true);
  });
  wrapper.addEventListener("pointerleave", () => {
    if (window.innerWidth > 768) timeout = setTimeout(() => set(false), 120);
  });
  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      set(false);
      toggle.focus();
    }
  });
}
function initNavAccess() {
  const nav = $("#mainNav");
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const list = [...nav.querySelectorAll("a,button")].filter(
      (x) => x.getClientRects().length && !x.closest("[hidden]"),
    );
    const first = list[0],
      last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}
async function initFeatured() {
  const cont = $("#featured");
  if (!cont) return;
  const data = await api("products", { featured: 1, limit: 6 });
  remember(data.items);
  cont.innerHTML = data.items.map(cardHTML).join("");
  const vp = $("#selection-vp");
  if (document.body.dataset.modelo === "2") {
    initRailDrag(vp);
    const prev = $("#rail-prev"),
      next = $("#rail-next");
    const sync = () => {
      prev.disabled = vp.scrollLeft <= 2;
      next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
    };
    prev.addEventListener("click", () =>
      vp.scrollBy({
        left: -vp.clientWidth * 0.75,
        behavior: reduceMotion ? "instant" : "smooth",
      }),
    );
    next.addEventListener("click", () =>
      vp.scrollBy({
        left: vp.clientWidth * 0.75,
        behavior: reduceMotion ? "instant" : "smooth",
      }),
    );
    vp.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }
}
function catalogParams() {
  const form = $("#catalog-form");
  const data = Object.fromEntries(new window.FormData(form));
  for (const k of Object.keys(data)) if (data[k] === "") delete data[k];
  return data;
}
async function loadCatalog(more = false) {
  const grid = $("#catalog-grid");
  if (!grid) return;
  catalogController?.abort();
  catalogController = new window.AbortController();
  const signal = catalogController.signal;
  const button = $("#load-more");
  button.disabled = true;
  const params = catalogParams();
  const url = new URL(location.href);
  for (const key of ["q", "cat", "ocasion", "max", "stock", "orden"])
    url.searchParams.delete(key);
  for (const [key, value] of Object.entries(params))
    if (value && value !== "destacados") url.searchParams.set(key, value);
  window.history.replaceState(null, "", url);
  if (!more) {
    catalogCursor = null;
    catalogShown = 0;
    grid.innerHTML = '<p class="loading-state">Buscando ese detalle…</p>';
    $("#empty-state").hidden = true;
  }
  try {
    const data = await api(
      "products",
      {
        ...params,
        limit: 16,
        ...(more && catalogCursor ? { cursor: catalogCursor } : {}),
      },
      { signal },
    );
    if (signal.aborted) return;
    remember(data.items);
    if (!more || grid.children.length + data.items.length > 100)
      grid.innerHTML = "";
    grid.insertAdjacentHTML("beforeend", data.items.map(cardHTML).join(""));
    catalogShown += data.items.length;
    catalogCursor = data.nextCursor;
    button.hidden = !catalogCursor;
    $("#empty-state").hidden = data.total !== 0;
    $("#result-count").textContent =
      `${data.total} ${data.total === 1 ? "detalle para elegir" : "detalles para elegir"}`;
    $("#page-progress").textContent =
      `${Math.min(catalogShown, data.total)} de ${data.total} productos explorados`;
    $("#crumb-category").textContent =
      categoryData.find((c) => c.id === data.filters.cat)?.nombre || "Catálogo";
    const initial = Object.fromEntries(new window.FormData($("#catalog-form")));
    if (initial.cat !== data.filters.cat) {
      $("#catalog-form").cat.value = data.filters.cat;
      url.searchParams.delete("cat");
      window.history.replaceState(null, "", url);
    }
    revelarNuevos(grid);
    if (!$("#empty-state").hidden) revelarNuevos($(".catalog-section"));
    refresh();
  } catch (e) {
    if (e.name !== "AbortError") {
      $("#result-count").textContent = e.message;
      grid.innerHTML =
        '<button type="button" class="btn" data-retry>Volver a intentar</button>';
    }
  } finally {
    if (!signal.aborted) button.disabled = false;
  }
}
async function initCatalog() {
  const form = $("#catalog-form");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  for (const name of ["q", "cat", "ocasion", "max", "orden"]) {
    const input = form.elements.namedItem(name);
    const value = params.get(name) || "";
    if (input.tagName === "SELECT") {
      input.value = [...input.options].some((o) => o.value === value)
        ? value
        : input.options[0].value;
    } else input.value = value.slice(0, 100);
  }
  form.stock.checked = params.get("stock") === "1";
  const clear = () => {
    form.reset();
    void loadCatalog();
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    void loadCatalog();
  });
  let timer;
  form.q.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => void loadCatalog(), 300);
  });
  form
    .querySelectorAll("select,input[type=checkbox]")
    .forEach((el) => el.addEventListener("change", () => void loadCatalog()));
  $("#clear-filters").addEventListener("click", clear);
  $("[data-clear]").addEventListener("click", clear);
  $("#load-more").addEventListener("click", () => void loadCatalog(true));
  $("#catalog-grid").addEventListener("click", (e) => {
    if (e.target.closest("[data-retry]")) void loadCatalog();
  });
  $("#empty-state").setAttribute("data-animate", "subir");
  $("#empty-state").style.cssText = "opacity:0;transform:translateY(32px)";
  await loadCatalog();
  if (params.has("q")) form.q.focus({ preventScroll: true });
}
async function openPanel(tab = "orders") {
  showDialog($("#panel-dialog"));
  await panelTab(tab);
}
async function panelTab(tab) {
  document
    .querySelectorAll("[data-panel-tab]")
    .forEach((btn) =>
      btn.setAttribute("aria-pressed", String(btn.dataset.panelTab === tab)),
    );
  $("#panel-orders").hidden = tab !== "orders";
  $("#panel-products").hidden = tab !== "products";
  if (tab === "products") {
    await loadPanelProducts(false);
    return;
  }
  const cont = $("#panel-orders");
  cont.innerHTML = "<p>Cargando tus pedidos de prueba…</p>";
  try {
    const data = await api("orders");
    cont.innerHTML = data.items.length
      ? data.items
          .map(
            (o) =>
              `<article class="order-card"><h3>${esc(o.id)} · ${formatearPrecio(o.total)}</h3><span class="order-status">${esc(o.status)}</span><p><strong>${esc(o.name)}</strong> · ${esc(o.date.split("-").reverse().join("/"))}, ${esc(o.slot)}</p><p>${esc(o.zone)} · ${esc(o.address)}</p><ul>${o.items.map((i) => `<li>${esc(i.nombre)} × ${i.qty} · ${formatearPrecio(i.precio * i.qty)}</li>`).join("")}</ul><p>Productos ${formatearPrecio(o.subtotal)} + envío ${formatearPrecio(o.shipping)}</p>${o.note ? `<p>Dedicatoria: ${esc(o.note)}</p>` : ""}<p class="demo-note">${esc(o.payment)}. No se realizó ningún cobro.</p></article>`,
          )
          .join("")
      : '<div class="cart-empty"><h3>Todavía no hay pedidos de prueba.</h3><p>Probá una compra con datos ficticios y volvé acá para verla.</p><a class="btn" href="' +
        catalogURL +
        '">Elegí un regalo</a></div>';
  } catch (e) {
    cont.textContent = e.message;
  }
}
async function loadPanelProducts(more) {
  const request = ++panelRequest;
  const button = $("#panel-more");
  button.disabled = true;
  if (!more) {
    panelCursor = null;
    panelShown = 0;
    panelQuery = $("#panel-search").q.value.trim();
  }
  try {
    const data = await api("products", {
      limit: 100,
      q: panelQuery,
      ...(more && panelCursor ? { cursor: panelCursor } : {}),
    });
    if (request !== panelRequest) return;
    const from = panelShown + 1;
    panelShown += data.items.length;
    panelCursor = data.nextCursor;
    $("#panel-product-list").innerHTML = data.items
      .map(
        (p) =>
          `<div class="panel-product"><img src="${esc(p.image)}" width="54" height="62" alt="${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><small>${esc(p.id)} · ${esc(p.categoria)}</small></div><strong>${formatearPrecio(p.precio)}</strong><span class="panel-stock">Stock de prueba: ${p.stock}</span></div>`,
      )
      .join("");
    $("#panel-count").textContent = data.total
      ? `Mostrando ${from}–${panelShown} de ${data.total} productos. Precios y stock de muestra.`
      : "No hay coincidencias. Probá otra búsqueda.";
    button.hidden = !panelCursor;
  } catch (e) {
    $("#panel-count").textContent = e.message;
  } finally {
    if (request === panelRequest) button.disabled = false;
  }
}
function initPanel() {
  document
    .querySelectorAll("[data-panel-tab]")
    .forEach((btn) =>
      btn.addEventListener("click", () => void panelTab(btn.dataset.panelTab)),
    );
  $("#panel-search").addEventListener("submit", (e) => {
    e.preventDefault();
    void loadPanelProducts(false);
  });
  $("#panel-more").addEventListener(
    "click",
    () => void loadPanelProducts(true),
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
      } catch { moved = true; }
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
      } catch { dragging = false; }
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
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = $(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from(
    hero.querySelector("[data-hero-img]"),
    { scale: 1.035, duration: 1.8 },
    0,
  )
    .from(
      hero.querySelectorAll(".hero-sign,.hero-eyebrow"),
      { y: 12, opacity: 0, duration: 0.7, stagger: 0.08 },
      0.05,
    )
    .from(hero.querySelector("h1"), { y: 24, opacity: 0, duration: 1 }, 0.18)
    .from(
      hero.querySelector(".hero-lead"),
      { y: 20, opacity: 0, duration: 0.8 },
      0.28,
    )
    .from(
      hero.querySelectorAll(".hero-ctas>*"),
      {
        y: 16,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        clearProps: "transform,opacity",
      },
      0.4,
    )
    .from(
      hero.querySelector(".hero-badge"),
      { opacity: 0, duration: 0.6 },
      0.6,
    );
}
async function init() {
  protectCart();
  initDialogs();
  initNav();
  initNavAccess();
  initCommerce();
  initPanel();
  initModelBarScroll();
  initFloats();
  updateCartBadge();
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
    gsap.registerPlugin(ScrollTrigger);
  initHeroMotion();
  try {
    config = await api("config");
    categoryData = config.categories;
    initCategoryMenu();
    const form = $("#checkout-form");
    form.zone.insertAdjacentHTML(
      "beforeend",
      config.zones
        .map(
          (z) =>
            `<option value="${esc(z.id)}">${esc(z.nombre)} · ${formatearPrecio(z.costo)}</option>`,
        )
        .join("") +
        '<option value="otra" disabled>Otra zona · consultanos por WhatsApp</option>',
    );
    form.elements
      .namedItem("slot")
      .insertAdjacentHTML(
        "beforeend",
        config.slots
          .map((s) => `<option value="${esc(s)}">${esc(s)}</option>`)
          .join(""),
      );
    form.date.min = config.minDate;
    form.date.max = config.maxDate;
    await hydrateCart();
    await Promise.all([initFeatured(), initCatalog()]);
    const slug = new URLSearchParams(location.search).get("producto");
    if (slug) await openProduct(slug);
  } catch (e) {
    showToast(e.message);
    document
      .querySelectorAll(".loading-state")
      .forEach(
        (el) =>
          (el.textContent =
            "La selección no pudo cargar. Actualizá la página para volver a intentar."),
      );
  }
  initReveals();
  if (typeof gsap === "undefined")
    document
      .querySelectorAll("[data-animate]")
      .forEach((el) => el.classList.add("in"));
  renderCart();
  refresh();
  window.addEventListener("load", refresh);
}
void init();
