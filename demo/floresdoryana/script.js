'use strict';

const ES_NAV = typeof window !== 'undefined' && typeof document !== 'undefined' && !!document.documentElement;

if (ES_NAV) {
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('dragstart', e => e.preventDefault());
  document.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
      e.preventDefault();
    }
  });
}

const reduceMotion = ES_NAV && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const WSP = '5493413875455';
const WSP_TEXTO = 'Hola Flores Doryana! Vi la web y quiero consultar por las flores de azúcar.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;
const consultaTexto = p => `Hola Flores Doryana! Quiero consultar por: ${p.nombre} (${p.pres.toLowerCase()}).`;

const CATEGORIAS = [
  { id: 'rosas', nombre: 'Rosas y claveles', bajada: 'Las protagonistas de la torta' },
  { id: 'cinco', nombre: 'Flores de 5 pétalos', bajada: 'Para acompañar a las protagonistas' },
  { id: 'florcitas', nombre: 'Florcitas y margaritas', bajada: 'Para completar los huecos' },
];

const COLORES = [
  { id: 'rosa', nombre: 'Rosa', hex: '#F2A9C4' },
  { id: 'fucsia', nombre: 'Fucsia', hex: '#C9407F' },
  { id: 'lila', nombre: 'Lila', hex: '#BFA2D9' },
  { id: 'amarillo', nombre: 'Amarillo', hex: '#EFC94A' },
  { id: 'celeste', nombre: 'Celeste', hex: '#93C5EA' },
  { id: 'turquesa', nombre: 'Turquesa', hex: '#2D9A9A' },
  { id: 'blanco', nombre: 'Blanco', hex: '#FFFFFF' },
  { id: 'rojo', nombre: 'Rojo', hex: '#CF4B40' },
];

const COLOR_PEDIDO = [{ id: 'foto', nombre: 'Como en la foto' }, ...COLORES.map(c => ({ id: c.id, nombre: c.nombre })), { id: 'otro', nombre: 'Otro color (lo coordinamos)' }];

const PRECIOS = [
  { id: 'hasta-5', nombre: 'Hasta $5.000', min: 0, max: 5000 },
  { id: '5-10', nombre: '$5.000 a $10.000', min: 5000, max: 10000 },
  { id: 'mas-10', nombre: 'Más de $10.000', min: 10000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacadas' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const PRODUCTOS = [
  {
    id: 'rosa-hoja', num: 1, nombre: 'Rosa abierta con hoja', cat: 'rosas', colores: ['rosa'], pres: 'Por unidad', unidades: 1,
    precio: 4800, descuento: 0, stock: 24, cm: 6, img: 'p-rosa-hoja', g: ['g-rosa'], destacado: true,
    desc: 'Rosa de pétalos abiertos en rosa suave, con su hoja verde. Es la flor que manda en una torta de cumpleaños, de quince o de casamiento.',
    claves: ['rosa', 'rosas', 'hoja', 'cumpleanos', 'quince', 'casamiento', 'protagonista'],
  },
  {
    id: 'rosas-amarillas', num: 2, nombre: 'Rosas amarillas', cat: 'rosas', colores: ['amarillo'], pres: 'Caja x4', unidades: 4,
    precio: 16800, descuento: 0, stock: 10, cm: 5, img: 'p-rosas-amarillas', g: ['g-amarilla'], destacado: true,
    desc: 'Cuatro rosas de pétalos cerrados en amarillo, para una torta luminosa o para combinar con margaritas blancas.',
    claves: ['rosa', 'rosas', 'amarilla', 'amarillas', 'caja'],
  },
  {
    id: 'claveles-fucsia', num: 3, nombre: 'Claveles fucsia', cat: 'rosas', colores: ['fucsia'], pres: 'Caja x4', unidades: 4,
    precio: 15200, descuento: 0, stock: 4, cm: 5, img: 'p-claveles-fucsia', g: ['g-clavel'], destacado: true,
    desc: 'Cuatro claveles de pétalos rizados en fucsia. Dan volumen y color: con dos o tres alcanza para decorar una torta mediana.',
    claves: ['clavel', 'claveles', 'fucsia', 'rizados', 'caja'],
  },
  {
    id: 'cinco-fucsia', num: 4, nombre: 'Flores de 5 pétalos fucsia con centro celeste', cat: 'cinco', colores: ['fucsia', 'celeste'], pres: 'Caja x4', unidades: 4,
    precio: 6400, descuento: 0, stock: 20, cm: 4, img: 'p-cinco-fucsia', g: ['g-cinco-fucsia'], destacado: true,
    desc: 'Cuatro flores de cinco pétalos en fucsia con un botón celeste en el centro. Acompañan a los claveles o alegran una torta infantil.',
    claves: ['cinco', 'petalos', 'fucsia', 'celeste', 'infantil', 'caja'],
  },
  {
    id: 'cinco-rosa', num: 5, nombre: 'Flores de 5 pétalos rosa con perlitas', cat: 'cinco', colores: ['rosa'], pres: 'Caja x5', unidades: 5,
    precio: 7500, descuento: 0, stock: 18, cm: 3.5, img: 'p-cinco-rosa', g: ['g-cinco-rosa'], destacado: true,
    desc: 'Cinco flores de pétalos finos en rosa empolvado, con tres perlitas de azúcar en el centro. Van con rosas, con florcitas o solas sobre la cobertura.',
    claves: ['cinco', 'petalos', 'rosa', 'perlitas', 'perlas', 'caja'],
  },
  {
    id: 'flor-lila', num: 6, nombre: 'Flor lila con centro de perlas', cat: 'cinco', colores: ['lila'], pres: 'Por unidad', unidades: 1,
    precio: 3900, descuento: 0, stock: 16, cm: 6, img: 'p-flor-lila', g: ['g-lila'], destacado: false,
    desc: 'Flor grande de cinco pétalos en lila, con un ramillete de perlas blancas en el centro. Sola ya hace de protagonista en una torta chica.',
    claves: ['lila', 'violeta', 'cinco', 'petalos', 'perlas', 'grande'],
  },
  {
    id: 'florcitas', num: 7, nombre: 'Florcitas surtidas con estambres', cat: 'florcitas', colores: ['rojo', 'amarillo', 'celeste', 'rosa'], pres: 'Caja x9', unidades: 9,
    precio: 8100, descuento: 0, stock: 14, cm: 2.5, img: 'p-florcitas', g: ['g-flor-roja', 'g-flor-amarilla', 'g-flor-celeste', 'g-flor-rosa'], destacado: true,
    desc: 'Nueve florcitas de colores con estambres: rojas, amarillas, celestes y rosas. Sirven para completar los huecos alrededor de las flores grandes.',
    claves: ['florcitas', 'flores', 'chicas', 'estambres', 'surtidas', 'colores', 'relleno', 'caja'],
  },
  {
    id: 'dobles-turquesa', num: 8, nombre: 'Flores dobles turquesa con perlitas', cat: 'florcitas', colores: ['turquesa'], pres: 'Caja x4', unidades: 4,
    precio: 6800, descuento: 0, stock: 12, cm: 3.5, img: 'p-dobles-turquesa', g: ['g-turquesa'], destacado: true,
    desc: 'Cuatro flores de doble capa en turquesa, salpicadas de perlitas blancas. Combinan con fucsia, con blanco o con celeste.',
    claves: ['turquesa', 'verde', 'agua', 'dobles', 'perlitas', 'caja'],
  },
  {
    id: 'margarita', num: 9, nombre: 'Margarita blanca', cat: 'florcitas', colores: ['blanco', 'amarillo'], pres: 'Por unidad', unidades: 1,
    precio: 2900, descuento: 0, stock: 30, cm: 4.5, img: 'p-margarita', g: ['g-margarita'], destacado: true,
    desc: 'Margarita de pétalos blancos con el centro amarillo. Queda linda en ronda sobre el borde o mezclada con rosas amarillas.',
    claves: ['margarita', 'margaritas', 'blanca', 'blanco', 'amarillo'],
  },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const colorDe = id => COLORES.find(c => c.id === id) || null;
const pedidoDe = id => COLOR_PEDIDO.find(c => c.id === id) || COLOR_PEDIDO[0];
const cmTxt = p => `${String(p.cm).replace('.', ',')} cm aprox.`;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.pres, p.desc, ...(p.colores || []).map(c => colorDe(c)?.nombre), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), color = lista(f.color), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (color.length && !color.some(c => (p.colores || []).includes(c))) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.destacado && !p.destacado) return false;
    if (excluir.includes(p.id)) return false;
    if (ids.length && !ids.includes(p.id)) return false;
    return true;
  }
  function coincideTexto(p, q) {
    const palabras = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
    const v = voces.get(p.id) || [];
    const empieza = w => v.some(x => x.startsWith(w));
    return palabras.every(w => empieza(w) || (w.length > 3 && w.endsWith('s') && v.includes(w.slice(0, -1))) || (w.length > 4 && w.endsWith('es') && v.includes(w.slice(0, -2))));
  }
  function comparador(orden) {
    const desempate = (a, b) => a.id.localeCompare(b.id);
    switch (orden) {
      case 'precio-asc': return (a, b) => precioFinal(a) - precioFinal(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioFinal(b) - precioFinal(a) || desempate(a, b);
      case 'nombre': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
      default: return (a, b) => (a.num || 999) - (b.num || 999) || desempate(a, b);
    }
  }
  const ordenada = orden => {
    const o = ORDENES.some(x => x.id === orden) ? orden : 'destacados';
    if (!cacheOrden.has(o)) cacheOrden.set(o, [...visibles].sort(comparador(o)));
    return cacheOrden.get(o);
  };
  function consultar({ filtros = {}, orden = 'destacados', cursor = null, limite = 16 } = {}) {
    const lim = limitar(limite);
    const { q, ...resto } = filtros;
    const base = ordenada(orden).filter(p => coincide(p, resto));
    let i = 0;
    if (cursor != null) {
      const k = base.findIndex(p => p.id === cursor);
      i = k < 0 ? base.length : k + 1;
    }
    const items = [];
    let leidas = 0;
    let paginas = 0;
    if (!q || !String(q).trim()) {
      items.push(...base.slice(i, i + lim));
      leidas = items.length;
      paginas = items.length ? 1 : 0;
      const hayMas = i + items.length < base.length;
      return { items: items.map(copia), cursor: hayMas && items.length ? items[items.length - 1].id : null, leidas, paginas };
    }
    while (i < base.length && items.length < lim) {
      const tanda = base.slice(i, i + tope);
      leidas += tanda.length;
      paginas++;
      for (const p of tanda) {
        i++;
        if (coincideTexto(p, q)) {
          items.push(p);
          if (items.length === lim) break;
        }
      }
    }
    const quedan = base.slice(i).some(p => coincideTexto(p, q));
    const lleno = items.length === lim && quedan;
    return { items: items.map(copia), cursor: lleno ? items[items.length - 1].id : null, leidas, paginas };
  }
  function contar(filtros = {}) {
    const { q, ...resto } = filtros;
    return visibles.reduce((n, p) => n + (coincide(p, resto) && (!q || coincideTexto(p, q)) ? 1 : 0), 0);
  }
  function obtener(id) {
    const p = visibles.find(x => x.id === id);
    return p ? copia(p) : null;
  }
  return { TOPE: tope, consultar, contar, obtener };
}

const Tienda = crearTienda(PRODUCTOS, { tope: 100 });
const cacheProductos = new Map();
const getProducto = id => {
  if (!cacheProductos.has(id)) cacheProductos.set(id, Tienda.obtener(id));
  return cacheProductos.get(id);
};

const claveLinea = (id, color) => `${id}|${color || 'foto'}`;
const Cart = {
  KEY: 'floresdoryana_cart',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, qty = 1, color = 'foto') {
    if (!producto || producto.stock <= 0) return false;
    const c = COLOR_PEDIDO.some(x => x.id === color) ? color : 'foto';
    const items = this.get();
    const existing = items.find(i => claveLinea(i.id, i.color) === claveLinea(producto.id, c));
    if (existing) existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else items.push({ id: producto.id, qty: Math.min(qty, producto.stock ?? 99), color: c });
    this.save(items);
    return true;
  },
  setQty(clave, qty) {
    const items = this.get(); const it = items.find(i => claveLinea(i.id, i.color) === clave); if (!it) return;
    const p = getProducto(it.id); it.qty = Math.max(1, Math.min(qty, p?.stock ?? 99)); this.save(items);
  },
  remove(clave) { this.save(this.get().filter(i => claveLinea(i.id, i.color) !== clave)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const p = getProducto(i.id);
      if (!p || p.stock <= 0) { changed = true; return false; }
      if (i.qty > p.stock) { i.qty = p.stock; changed = true; }
      if (!i.color) { i.color = 'foto'; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoPag = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgesHTML(p) {
  if (p.stock > 0 && p.stock <= 4) return '<span class="badge">Últimas cajas</span>';
  return '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function puntosHTML(p) {
  return `<p class="card__puntos" aria-label="Colores: ${esc((p.colores || []).map(c => colorDe(c)?.nombre).join(', '))}">${(p.colores || []).map(c => `<i style="--c:${colorDe(c)?.hex}"></i>`).join('')}</p>`;
}

function cardHTML(p, { estilo = modelo() === '2' ? 'etiqueta' : 'lamina', tag = 'li', revelar = true, acciones = 'simple' } = {}) {
  const reveal = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas"> al carrito</span></span></button>`;
  const completas = acciones === 'completas';
  const botones = completas
    ? `<div class="prod-actions">${stepperHTML(p)}${add}</div><button type="button" class="prod-comprar" data-comprar="${esc(p.id)}">Comprar ahora</button>`
    : `<div class="prod-actions">${add}</div>`;
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button>`;
  const nombre = `<h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>`;
  if (estilo === 'etiqueta') {
    const mas = completas ? '' : `<button type="button" class="card__mas" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">${ICO.mas}</button>`;
    const pie = completas ? botones : '';
    return `<${tag} class="card card--etiqueta"${reveal}><div class="card__marco">${foto}<span class="card__pres">${esc(p.pres)}</span>${mas}</div><div class="card__info"><div class="card__fila">${puntosHTML(p)}${badgesHTML(p)}</div>${nombre}${precioHTML(p)}${pie}</div></${tag}>`;
  }
  return `<${tag} class="card card--lamina"${reveal}><div class="card__marco"><div class="card__cab"><span class="card__num">N.º ${String(p.num).padStart(2, '0')}</span><span class="card__pres">${esc(p.pres)}</span></div>${foto}</div><div class="card__info"><p class="card__meta">${esc(catDe(p.cat).nombre)} · ${cmTxt(p)}</p>${nombre}<div class="card__fila">${precioHTML(p)}${badgesHTML(p)}</div>${botones}</div></${tag}>`;
}

function showToast(msg) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => { toast.classList.add('hiding'); setTimeout(() => toast.remove(), 220); }, 3200);
}

let revealsListos = false;
function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll('[data-animate]:not(.in)')];
  if (!nuevos.length) return;
  if (reduceMotion) { nuevos.forEach(el => el.classList.add('in')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => nuevos.forEach((el, i) => {
    const d = Math.min(i * 0.06, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  })));
}

function initReveals() {
  revealsListos = true;
  const items = document.querySelectorAll('[data-animate]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach(el => el.classList.add('in'));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  };
  const io = new IntersectionObserver(entries => {
    let n = 0;
    entries.forEach(entry => {
      if (entry.isIntersecting) { entrar(entry.target, n++); io.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -7% 0px' });
  items.forEach(el => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) { entrar(el, n++); io.unobserve(el); }
      else pending++;
    });
    if (!pending) {
      window.removeEventListener('scroll', queueSweep);
      window.removeEventListener('resize', queueSweep);
    }
  };
  const queueSweep = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener('load', queueSweep);
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep, { passive: true });
}

const refrescarST = () => { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); };

function initModelBarScroll() {
  const bar = document.querySelector('.gw-modelos');
  if (!bar) return;
  let showTimer = 0;
  let frame = 0;
  const update = () => {
    frame = 0;
    if (window.scrollY <= 8) {
      bar.classList.remove('gw-modelos--scrolling');
      return;
    }
    bar.classList.add('gw-modelos--scrolling');
    clearTimeout(showTimer);
    showTimer = setTimeout(() => bar.classList.remove('gw-modelos--scrolling'), 120);
  };
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; (document.querySelector('.site-header') || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 1081px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, .cats__btn')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  const syncInert = () => {
    if (desktopMq.matches) { nav.removeAttribute('inert'); if (nav.classList.contains('open')) close(); }
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initCatsMenu() {
  document.querySelectorAll('[data-cats]').forEach(wrap => {
    const btn = wrap.querySelector('.cats__btn');
    const panel = wrap.querySelector('.cats__panel');
    if (!btn || !panel) return;
    const hover = window.matchMedia('(hover: hover) and (min-width: 1081px)');
    let t = 0;
    const abrir = () => { clearTimeout(t); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
    const cerrar = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
    wrap.addEventListener('mouseenter', () => { if (hover.matches) abrir(); });
    wrap.addEventListener('mouseleave', () => { if (hover.matches) { clearTimeout(t); t = setTimeout(cerrar, 140); } });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) cerrar(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); cerrar(); btn.focus(); } });
    const cat = new URLSearchParams(location.search).get('cat');
    if (document.body.dataset.pagina === 'catalogo' && cat) panel.querySelector(`a[data-cat="${window.CSS.escape(cat)}"]`)?.setAttribute('aria-current', 'page');
  });
}

function initCuentas() {
  document.querySelectorAll('[data-n-cat]').forEach(el => {
    const n = Tienda.contar({ cat: [el.dataset.nCat] });
    el.textContent = el.dataset.conTexto !== undefined ? `${n} ${n === 1 ? 'flor' : 'flores'}` : n;
  });
}

function initRailDrag(vp) {
  let x0 = 0, s0 = 0, pointerId = null, moved = false, down = false;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; x0 = e.clientX; s0 = vp.scrollLeft; pointerId = e.pointerId;
  });
  vp.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      vp.classList.add('dragging');
      try { vp.setPointerCapture?.(pointerId); } catch { /* sin capture igual arrastra */ }
    }
    if (moved) vp.scrollLeft = s0 - dx;
  });
  const end = () => {
    if (!down) return;
    down = false;
    try { vp.releasePointerCapture?.(pointerId); } catch { /* ya liberado */ }
    if (moved) {
      vp.classList.remove('dragging');
      const kill = ev => { ev.stopPropagation(); ev.preventDefault(); };
      vp.addEventListener('click', kill, { capture: true, once: true });
      setTimeout(() => vp.removeEventListener('click', kill, { capture: true }), 60);
    }
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('lostpointercapture', () => vp.classList.remove('dragging'));
}

function initRail() {
  const rail = document.querySelector('[data-rail]');
  if (!rail) return;
  const vp = rail.querySelector('.rail__vp');
  const track = rail.querySelector('.rail__track');
  const sec = rail.closest('section');
  const prev = sec?.querySelector('[data-rail-prev]');
  const next = sec?.querySelector('[data-rail-next]');
  const { items } = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  track.innerHTML = items.map(p => `<li class="rail__item" data-animate="der" style="opacity:0;transform:translateX(40px)">${cardHTML(p, { tag: 'article', revelar: false, estilo: 'lamina' })}</li>`).join('');
  initRailDrag(vp);
  const paso = () => (track.querySelector('.rail__item')?.getBoundingClientRect().width || 280) + 20;
  const estado = () => {
    const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
    if (prev) prev.disabled = vp.scrollLeft <= inicio + 2;
    if (next) next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
  };
  prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  vp.addEventListener('scroll', estado, { passive: true });
  window.addEventListener('resize', estado, { passive: true });
  estado();
}

function initPorColor() {
  const ul = document.querySelector('[data-por-color]');
  if (!ul) return;
  const chips = [...document.querySelectorAll('[data-colores] .color-chip')];
  const cuenta = document.querySelector('[data-color-cuenta]');
  const ver = document.querySelector('[data-color-ver]');
  let actual = '';
  const pintar = primera => {
    const f = actual ? { color: [actual] } : {};
    const { items } = Tienda.consultar({ filtros: f, limite: 8 });
    ul.innerHTML = items.map(p => cardHTML(p, { estilo: 'etiqueta' })).join('');
    const n = Tienda.contar(f);
    const c = colorDe(actual);
    if (cuenta) cuenta.textContent = c ? `${n} ${n === 1 ? 'flor' : 'flores'} en ${c.nombre.toLowerCase()}, listas para tu torta` : `Las ${n} flores de la tienda`;
    if (ver) {
      ver.href = c ? `catalogo-2.html?color=${c.id}` : 'catalogo-2.html';
      ver.innerHTML = `${c ? `Ver las de color ${esc(c.nombre.toLowerCase())}` : 'Ver todas en el catálogo'} ${ICO.flecha}`;
    }
    if (!primera) { revelarNuevos(ul); refrescarST(); }
  };
  chips.forEach(b => b.addEventListener('click', () => {
    actual = b.dataset.color || '';
    chips.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    pintar(false);
    const sec = ul.closest('section');
    if (sec && ul.getBoundingClientRect().top > window.innerHeight * 0.72) sec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }));
  pintar(true);
}

const GUIA = {
  unidades: { 15: [1, 3, 5], 20: [2, 5, 7], 24: [3, 6, 9], 30: [4, 8, 12] },
  factor: { ramito: [1, 1, 1], corona: [1, 1.5, 1.6], cascada: [1, 1.3, 1.4] },
  combos: { rosa: ['rosa-hoja', 'cinco-rosa', 'florcitas'], fucsia: ['claveles-fucsia', 'cinco-fucsia', 'dobles-turquesa'], amarillo: ['rosas-amarillas', 'margarita', 'florcitas'] },
  nombres: { ramito: 'Ramito', corona: 'Corona', cascada: 'Cascada' },
  combosNombre: { rosa: 'rosa y perlas', fucsia: 'fucsia y turquesa', amarillo: 'amarillo y blanco' },
  roles: ['Protagonistas', 'Acompañan', 'Completan'],
  visible: 0.74,
};

function azar(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function semilla(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function planGuia(diam, diseno, combo) {
  const d = GUIA.unidades[diam] ? diam : 20;
  const dis = GUIA.factor[diseno] ? diseno : 'ramito';
  const com = GUIA.combos[combo] ? combo : 'rosa';
  const base = GUIA.unidades[d];
  const fx = GUIA.factor[dis];
  const cant = base.map((n, i) => Math.ceil(n * fx[i]));
  const lineas = GUIA.combos[com].map((id, rol) => {
    const p = getProducto(id);
    const unidades = cant[rol];
    const paquetes = Math.ceil(unidades / p.unidades);
    return { p, rol, unidades, paquetes, subtotal: paquetes * precioFinal(p) };
  });
  const r = azar(semilla(`${d}-${dis}-${com}`));
  const flores = [];
  lineas.forEach(l => {
    for (let k = 0; k < l.unidades; k++) {
      const dv = l.p.cm / d;
      flores.push({ id: l.p.id, rol: l.rol, g: l.p.g[(k + flores.length) % l.p.g.length], dv, s: dv / GUIA.visible, x: 0.5, y: 0.5, rot: Math.round(r() * 70 - 35) });
    }
  });
  const meter = f => {
    const vx = f.x - 0.5, vy = f.y - 0.5;
    const L = Math.hypot(vx, vy);
    const max = 0.47 - f.dv / 2;
    if (L > max && L > 0) { f.x = 0.5 + vx * max / L; f.y = 0.5 + vy * max / L; }
  };
  if (dis === 'ramito') {
    const cx = 0.5 + 0.07, cy = 0.5 + 0.08;
    let area = 0;
    flores.forEach((f, k) => {
      const ang = k * 2.39996 + r() * 0.5;
      const rad = k === 0 ? 0 : Math.sqrt(area / Math.PI) * 0.9 + f.dv * 0.2;
      f.x = cx + Math.cos(ang) * rad;
      f.y = cy + Math.sin(ang) * rad;
      area += Math.PI * (f.dv / 2) ** 2;
      meter(f);
    });
  } else if (dis === 'corona') {
    const n = flores.length;
    const maxD = Math.max(...flores.map(f => f.dv));
    const R = 0.5 - maxD / 2 - 0.03;
    const slots = new Array(n).fill(null);
    const colocar = (lista, cuantos) => {
      lista.forEach((f, j) => {
        let idx = Math.round(j * n / cuantos) % n;
        while (slots[idx]) idx = (idx + 1) % n;
        slots[idx] = f;
      });
    };
    const porRol = rol => flores.filter(f => f.rol === rol);
    colocar(porRol(0), porRol(0).length);
    const libres = () => slots.map((s, i) => (s ? -1 : i)).filter(i => i >= 0);
    const sec = porRol(1);
    const l1 = libres();
    sec.forEach((f, j) => { const idx = l1[Math.floor(j * l1.length / sec.length)]; if (!slots[idx]) slots[idx] = f; else { const otro = libres()[0]; slots[otro] = f; } });
    porRol(2).forEach(f => { const idx = libres()[0]; slots[idx] = f; });
    slots.forEach((f, i) => {
      if (!f) return;
      const ang = -Math.PI / 2 + i * 2 * Math.PI / n + (r() - 0.5) * 0.12;
      const rr = R + (f.rol === 0 ? 0 : f.rol === 1 ? (i % 2 ? -0.025 : 0.02) : (i % 2 ? 0.045 : -0.05));
      f.x = 0.5 + Math.cos(ang) * rr;
      f.y = 0.5 + Math.sin(ang) * rr;
      meter(f);
    });
  } else {
    const p0 = [0.2, 0.18], c = [0.8, 0.36], p2 = [0.56, 0.86];
    const punto = t => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1]];
    const normal = t => {
      const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]);
      const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]);
      const L = Math.hypot(dx, dy) || 1;
      return [-dy / L, dx / L];
    };
    const rango = [[0.42, 0.58], [0.24, 0.76], [0.02, 0.98]];
    [0, 1, 2].forEach(rol => {
      const grupo = flores.filter(f => f.rol === rol);
      grupo.forEach((f, j) => {
        const [a, b] = rango[rol];
        const t = grupo.length === 1 ? (a + b) / 2 : a + (b - a) * (j / (grupo.length - 1));
        const [x, y] = punto(t);
        const [nx, ny] = normal(t);
        const off = (rol === 0 ? 0.02 : rol === 1 ? 0.07 : 0.1) * (j % 2 ? 1 : -1) * (0.5 + r() * 0.5);
        f.x = x + nx * off;
        f.y = y + ny * off;
        meter(f);
      });
    });
  }
  flores.sort((a, b) => b.rol - a.rol);
  const total = lineas.reduce((s, l) => s + l.subtotal, 0);
  return { diam: d, diseno: dis, combo: com, lineas, flores, total };
}

function resumenGuia(plan) {
  return plan.lineas.map(l => `${l.unidades} ${l.p.nombre.toLowerCase()}`).join(', ');
}

function initGuia() {
  const form = document.querySelector('[data-guia]');
  const torta = document.querySelector('[data-torta]');
  if (!form || !torta) return;
  const rotulo = document.querySelector('[data-torta-rotulo]');
  const lista = document.querySelector('[data-guia-lista]');
  const total = document.querySelector('[data-guia-total]');
  const sumar = document.querySelector('[data-guia-sumar]');
  const wsp = document.querySelector('[data-guia-wsp]');
  let plan = null;
  const leer = () => ({ d: Number(form.querySelector('input[name="g-tam"]:checked')?.value || 20), dis: form.querySelector('input[name="g-dis"]:checked')?.value || 'ramito', com: form.querySelector('input[name="g-com"]:checked')?.value || 'rosa' });
  const pintar = () => {
    const { d, dis, com } = leer();
    plan = planGuia(d, dis, com);
    const pct = v => `${(v * 100).toFixed(2)}%`;
    torta.innerHTML = plan.flores.map((f, i) => `<img class="torta__flor" src="images/${f.g}.webp" alt="" width="260" height="260" style="--x:${pct(f.x)};--y:${pct(f.y)};--s:${pct(f.s)};--r:${f.rot}deg;--d:${Math.min(i * 22, 700)}ms">`).join('');
    const nombreDis = GUIA.nombres[plan.diseno];
    torta.setAttribute('aria-label', `Vista desde arriba de una torta de ${plan.diam} cm con un diseño ${nombreDis.toLowerCase()}: ${resumenGuia(plan)}`);
    if (rotulo) rotulo.textContent = `Torta de ${plan.diam} cm · ${nombreDis}`;
    if (lista) {
      lista.innerHTML = plan.lineas.map(l => {
        const que = l.p.unidades > 1 ? `${l.paquetes} ${l.paquetes === 1 ? 'caja' : 'cajas'} de ${l.p.unidades}` : `${l.paquetes} ${l.paquetes === 1 ? 'flor' : 'flores'}`;
        const usa = l.p.unidades > 1 ? ` · usás ${l.unidades}` : '';
        return `<li class="guia__linea"><img src="${imgChica(l.p)}" alt="" width="560" height="560"><span class="guia__linea-txt"><b>${esc(l.p.nombre)}</b><small>${GUIA.roles[l.rol]} · ${que}${usa}</small></span><span class="guia__linea-p">${formatearPrecio(l.subtotal)}</span></li>`;
      }).join('');
    }
    if (total) total.textContent = formatearPrecio(plan.total);
    if (wsp) {
      const items = plan.lineas.map(l => `- ${l.p.nombre} (${l.p.pres.toLowerCase()}): ${l.paquetes}`).join('\n');
      wsp.href = wspLink(`Hola Flores Doryana! Quiero decorar una torta de ${plan.diam} cm con un diseño ${nombreDis.toLowerCase()} en ${GUIA.combosNombre[plan.combo]}. La guía de la web me sugiere:\n${items}\nMe ayudás a confirmarlo?`);
    }
  };
  form.addEventListener('change', pintar);
  sumar?.addEventListener('click', () => {
    if (!plan) return;
    let ok = 0;
    plan.lineas.forEach(l => { if (Cart.add(l.p, l.paquetes, 'foto')) ok++; });
    if (ok) showToast(`Sumaste las flores para tu torta de ${plan.diam} cm al carrito.`);
    else showToast('No pudimos sumar estas flores. Escribinos y lo armamos por WhatsApp.');
  });
  pintar();
}

function atraparFoco(e, cont) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  if (!Drawer.el) return;
  Drawer.foco = origen instanceof window.HTMLElement ? origen : document.activeElement;
  renderCarrito();
  Drawer.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => Drawer.el.classList.add('open')));
  setTimeout(() => Drawer.panel.querySelector('.drawer__cerrar')?.focus(), 60);
}
function cerrarCarrito() {
  if (!Drawer.el || Drawer.el.hidden) return;
  Drawer.el.classList.remove('open');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { Drawer.el.hidden = true; }, reduceMotion ? 0 : 360);
  Drawer.foco?.focus?.();
}

function pedidoWsp() {
  const items = Cart.get();
  if (!items.length) return wspLink();
  const lineas = items.map(i => { const p = getProducto(i.id); return p ? `- ${i.qty} x ${p.nombre} (${p.pres.toLowerCase()}, color: ${pedidoDe(i.color).nombre.toLowerCase()}): ${formatearPrecio(precioFinal(p) * i.qty)}` : ''; }).filter(Boolean);
  return wspLink(`Hola Flores Doryana! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}\nCoordinamos la entrega?`);
}

function renderCarrito() {
  if (!Drawer.panel) return;
  const items = Cart.get();
  const lista = Drawer.panel.querySelector('.drawer__lista');
  const pie = Drawer.panel.querySelector('.drawer__pie');
  const vacio = Drawer.panel.querySelector('.drawer__vacio');
  if (!items.length) {
    lista.innerHTML = '';
    pie.hidden = true;
    vacio.hidden = false;
    return;
  }
  vacio.hidden = true;
  pie.hidden = false;
  lista.innerHTML = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    const clave = claveLinea(i.id, i.color);
    return `<li class="linea" data-linea="${esc(clave)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">${esc(p.pres)} · Color: ${esc(pedidoDe(i.color).nombre.toLowerCase())}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  const sub = Cart.total();
  Drawer.panel.querySelector('[data-resumen]').innerHTML = `<div><dt>Flores</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Entrega</dt><dd>La coordinamos por WhatsApp</dd></div><div class="drawer__total"><dt>Total</dt><dd>${formatearPrecio(sub)}</dd></div>`;
  const w = Drawer.panel.querySelector('[data-pedido-wsp]');
  if (w) w.href = pedidoWsp();
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}

function initCarrito() {
  Drawer.el = document.getElementById('carrito');
  if (!Drawer.el) return;
  Drawer.panel = Drawer.el.querySelector('.drawer__panel');
  Cart.syncStock();
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', () => abrirCarrito(b)));
  Drawer.el.querySelectorAll('[data-cerrar-carrito]').forEach(b => b.addEventListener('click', cerrarCarrito));
  Drawer.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarCarrito(); atraparFoco(e, Drawer.panel); });
  Drawer.panel.addEventListener('click', e => {
    const li = e.target.closest('[data-linea]');
    const step = e.target.closest('[data-linea-step]');
    if (li && step) {
      const it = Cart.get().find(i => claveLinea(i.id, i.color) === li.dataset.linea);
      if (it) Cart.setQty(li.dataset.linea, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty = 1, { comprar = false, color = 'foto' } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty, color)) { showToast('Esta flor está sin stock por ahora. Escribinos y te avisamos.'); return; }
  if (comprar) abrirCarrito(QV.el && !QV.el.hidden ? QV.foco : document.activeElement);
  else showToast(`Sumaste ${qty > 1 ? qty + ' x ' : ''}${p.nombre} al carrito.`);
}

function initAcciones() {
  document.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const st = step.closest('[data-stepper]');
      const p = getProducto(st?.dataset.stepper);
      const n = st?.querySelector('.stepper__n');
      if (p && n) n.textContent = Math.max(1, Math.min((parseInt(n.textContent, 10) || 1) + Number(step.dataset.step), p.stock || 1));
      return;
    }
    const add = e.target.closest('[data-add]');
    const comprar = e.target.closest('[data-comprar]');
    const b = add || comprar;
    if (!b || b.disabled) return;
    const id = b.dataset.add || b.dataset.comprar;
    const cont = b.closest('.card, .qv__datos') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    const color = cont.querySelector('[data-color-sel]')?.value || 'foto';
    agregar(id, n, { comprar: !!comprar, color });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const colores = (p.colores || []).map(c => colorDe(c)?.nombre.toLowerCase()).filter(Boolean);
  const porUnidad = p.unidades > 1 ? `<small>${formatearPrecio(precioFinal(p) / p.unidades)} cada flor</small>` : '<small>cada flor</small>';
  const opciones = COLOR_PEDIDO.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('');
  return `<div class="qv__grid">
    <div class="qv__foto"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000"><span class="card__pres">${esc(p.pres)}</span></div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)}</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      <p class="qv__precio"><span>${formatearPrecio(precioFinal(p))}</span>${porUnidad}</p>
      <p class="qv__desc">${esc(p.desc)}</p>
      <div class="qv__color"><label for="qv-color-${esc(p.id)}">Color</label><select id="qv-color-${esc(p.id)}" data-color-sel>${opciones}</select><p class="qv__color-nota">Si la querés en otro tono, lo coordinamos por WhatsApp antes de prepararla.</p></div>
      <div class="qv__compra">${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <dl class="qv__specs"><div><dt>Presentación</dt><dd>${esc(p.pres)}</dd></div><div><dt>Medida</dt><dd>${cmTxt(p)}</dd></div><div><dt>Material</dt><dd>Pasta de azúcar, hecha a mano</dd></div><div><dt>Colores de la foto</dt><dd>${esc(colores.join(', '))}</dd></div></dl>
      <a class="qv__wsp" href="${wspLink(consultaTexto(p))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">Van bien en la misma torta</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(precioFinal(o))} · ${esc(o.pres.toLowerCase())}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre,
    image: `https://gokywebs.com/demo/floresdoryana/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'Flores Doryana' }, material: 'Pasta de azúcar',
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: precioFinal(p), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
  });
}

function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen instanceof window.HTMLElement ? origen : document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
  QV.cont.scrollTop = 0;
  QV.el.hidden = false;
  document.body.classList.add('no-scroll');
  ldProducto(p);
  requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('open')));
  setTimeout(() => QV.panel.querySelector('.qv__cerrar')?.focus(), 60);
  if (url) {
    const u = new URL(location.href);
    u.searchParams.set('producto', id);
    window.history.replaceState(null, '', u);
  }
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove('open');
  if (!Drawer.el || Drawer.el.hidden) document.body.classList.remove('no-scroll');
  setTimeout(() => { QV.el.hidden = true; }, reduceMotion ? 0 : 320);
  ldProducto(null);
  const u = new URL(location.href);
  if (u.searchParams.has('producto')) { u.searchParams.delete('producto'); window.history.replaceState(null, '', u); }
  if (devolver) QV.foco?.focus?.();
}

function initQuickView() {
  QV.el = document.getElementById('vista');
  if (!QV.el) return;
  QV.panel = QV.el.querySelector('.qv__panel');
  QV.cont = QV.el.querySelector('.qv__cont');
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-quick]');
    if (!q) return;
    e.preventDefault();
    abrirQV(q.dataset.quick, q);
  });
  QV.el.querySelectorAll('[data-cerrar-qv]').forEach(b => b.addEventListener('click', () => cerrarQV()));
  QV.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarQV(); atraparFoco(e, QV.panel); });
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-comprar]')) setTimeout(() => cerrarQV(false), 10);
  });
  const id = new URLSearchParams(location.search).get('producto');
  if (id && getProducto(id)) abrirQV(id, null, { url: false });
}

function initFloats() {
  const wsp = document.getElementById('wsp-float');
  const cart = document.getElementById('cart-float');
  const sync = () => {
    const scrolled = window.scrollY > 600;
    wsp?.classList.toggle('visible', scrolled);
    cart?.classList.toggle('visible', scrolled || Cart.count() > 0);
  };
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('cart:updated', sync);
  sync();
}

function initFaq() {
  document.querySelectorAll('.faq details').forEach(d => d.addEventListener('toggle', refrescarST));
}

function initCatalogo() {
  const raiz = document.querySelector('[data-catalogo]');
  if (!raiz) return;
  const grid = raiz.querySelector('[data-grid]');
  const mas = raiz.querySelector('[data-mas]');
  const contador = raiz.querySelector('[data-contador]');
  const vacio = raiz.querySelector('[data-vacio]');
  const buscador = document.querySelector('[data-buscar]');
  const orden = raiz.querySelector('[data-orden]');
  const limpiar = raiz.querySelectorAll('[data-limpiar]');
  const titulo = document.querySelector('[data-cat-titulo]');
  const miga = document.querySelector('[data-miga-cat]');
  const filtrosBtn = raiz.querySelector('[data-filtros-btn]');
  const filtrosPanel = raiz.querySelector('[data-filtros]');
  const POR_PAGINA = 16;
  const grupos = ['cat', 'color', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), color: COLORES.map(c => c.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], color: [], precio: [], q: '', orden: 'destacados', cursor: null };

  const params = new URLSearchParams(location.search);
  grupos.forEach(g => { estado[g] = (params.get(g) || '').split(',').filter(v => validos[g].includes(v)); });
  estado.q = (params.get('q') || '').slice(0, 60);
  estado.orden = ORDENES.some(o => o.id === params.get('orden')) ? params.get('orden') : 'destacados';

  const filtros = () => {
    const f = {};
    grupos.forEach(g => { if (estado[g].length) f[g] = estado[g]; });
    if (estado.q.trim()) f.q = estado.q.trim();
    return f;
  };
  const syncUrl = () => {
    const u = new URL(location.href);
    grupos.forEach(g => (estado[g].length ? u.searchParams.set(g, estado[g].join(',')) : u.searchParams.delete(g)));
    if (estado.q.trim()) u.searchParams.set('q', estado.q.trim()); else u.searchParams.delete('q');
    if (estado.orden !== 'destacados') u.searchParams.set('orden', estado.orden); else u.searchParams.delete('orden');
    window.history.replaceState(null, '', u);
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + u.search; });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador && document.activeElement !== buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const color = !cat && estado.color.length === 1 ? colorDe(estado.color[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : color ? `Flores de color ${color.nombre.toLowerCase()}` : 'Todas las flores';
    if (miga) { miga.textContent = cat ? cat.nombre : ''; miga.hidden = !cat; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) filtrosBtn.querySelector('[data-activos]').textContent = activos ? `(${activos})` : '';
    raiz.querySelectorAll('[data-desp-n]').forEach(el => { const n = estado[el.dataset.despN].length; el.textContent = n ? `(${n})` : ''; });
    raiz.querySelectorAll('[data-cuenta]').forEach(el => {
      const [g, v] = el.dataset.cuenta.split(':');
      const f = filtros();
      f[g] = [v];
      el.textContent = Tienda.contar(f);
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p, { acciones: 'completas' })).join(''));
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = total === 1 ? '1 flor' : `${total} flores`;
    if (vacio) vacio.hidden = total > 0;
    if (mas) mas.hidden = !estado.cursor;
    revelarNuevos(grid);
    refrescarST();
  };
  const cambiar = () => { syncUrl(); syncControles(); pintar(true); };

  raiz.querySelectorAll('input[data-f]').forEach(i => i.addEventListener('change', () => {
    const g = i.dataset.f;
    estado[g] = i.checked ? [...new Set([...estado[g], i.value])] : estado[g].filter(v => v !== i.value);
    cambiar();
  }));
  let tBus = 0;
  buscador?.addEventListener('input', () => { clearTimeout(tBus); tBus = setTimeout(() => { estado.q = buscador.value.slice(0, 60); cambiar(); }, 180); });
  buscador?.closest('form')?.addEventListener('submit', e => { e.preventDefault(); estado.q = buscador.value.slice(0, 60); cambiar(); });
  orden?.addEventListener('change', () => { estado.orden = orden.value; cambiar(); });
  limpiar.forEach(b => b.addEventListener('click', () => { grupos.forEach(g => { estado[g] = []; }); estado.q = ''; if (buscador) buscador.value = ''; cambiar(); buscador?.focus(); }));
  mas?.addEventListener('click', () => pintar(false));
  if (filtrosBtn && filtrosPanel) {
    filtrosBtn.addEventListener('click', () => {
      const abierto = filtrosBtn.getAttribute('aria-expanded') === 'true';
      filtrosBtn.setAttribute('aria-expanded', String(!abierto));
      filtrosPanel.classList.toggle('abierto', !abierto);
      refrescarST();
    });
  }
  const desps = [...raiz.querySelectorAll('[data-desp]')];
  desps.forEach(d => d.addEventListener('toggle', () => { if (d.open) desps.forEach(o => { if (o !== d) o.open = false; }); }));
  document.addEventListener('click', e => { desps.forEach(d => { if (d.open && !d.contains(e.target)) d.open = false; }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') desps.forEach(d => { if (d.open) { d.open = false; d.querySelector('summary')?.focus(); } }); });
  syncUrl();
  syncControles();
  pintar(true);
  if (location.hash === '#buscar' && buscador) setTimeout(() => buscador.focus(), 120);
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, rotate: -26, duration: 1.8, clearProps: 'transform' }, 0);
  const arco = hero.querySelectorAll('.arco__flor img');
  if (arco.length) tl.from(arco, { scale: 0.55, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, 0.05);
  const logo = hero.querySelectorAll('.ha__logo');
  if (logo.length) tl.from(logo, { scale: 0.92, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.1);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 34, opacity: 0, rotate: -1.5, transformOrigin: '0% 100%', duration: 1.2, clearProps: 'transform,opacity' }, 0.25)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.42)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hero-dato, .color-chip'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.035, clearProps: 'transform,opacity' }, 0.62);
  const sello = hero.querySelector('.hf__sello');
  if (sello) tl.from(sello, { scale: 0.92, opacity: 0, rotate: -6, duration: 1.2, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, 0.72);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const flor = document.querySelector('[data-hero-flor]');
  if (flor) gsap.to(flor, { rotate: 16, yPercent: 6, ease: 'none', scrollTrigger: { trigger: flor.closest('.hero'), start: 'top top', end: 'bottom top', scrub: true } });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initRail();
  initPorColor();
  initGuia();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initFaq();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initHeroMotion();
  initParallax();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}
