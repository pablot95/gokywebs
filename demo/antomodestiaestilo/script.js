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

const WSP = '5491125722860';
const WSP_TEXTO = 'Hola Anto! Vi la web de Anto Modestia & Estilo y quiero consultar por una prenda.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'vestidos', nombre: 'Vestidos', bajada: 'Largos y de manga larga' },
  { id: 'polleras', nombre: 'Polleras', bajada: 'Midi y maxi, lisas y de jean' },
  { id: 'blusas', nombre: 'Blusas', bajada: 'Cuello alto y puño' },
  { id: 'sacos', nombre: 'Sacos y tejidos', bajada: 'Para sumar abrigo' },
];

const TALLES = ['S', 'M', 'L', 'XL', 'XXL'];

const LARGOS = [
  { id: 'midi', nombre: 'Midi', bajada: 'Por debajo de la rodilla' },
  { id: 'maxi', nombre: 'Maxi', bajada: 'Hasta el tobillo' },
];

const COLORES = [
  { id: 'rosa', nombre: 'Rosa', hex: '#D49AA6' },
  { id: 'bordo', nombre: 'Bordó', hex: '#6E1E30' },
  { id: 'floreado', nombre: 'Floreado', hex: 'linear-gradient(135deg, #8E6B66 0 40%, #E3B7B9 40% 60%, #8E6B66 60%)' },
  { id: 'azul', nombre: 'Azul marino', hex: '#1E2944' },
  { id: 'jean', nombre: 'Jean', hex: '#3D5A82' },
  { id: 'verde', nombre: 'Verde oliva', hex: '#56663A' },
  { id: 'crema', nombre: 'Crema', hex: '#EFE4CC' },
  { id: 'beige', nombre: 'Beige', hex: '#CDB596' },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const talles = (precio, stock) => TALLES.map((t, i) => ({ id: t, nombre: `Talle ${t}`, precio, stock: stock[i] }));

const PRODUCTOS = [
  {
    id: 'vestido-bordo', num: 1, nombre: 'Vestido largo bordó con mangas abullonadas', cat: 'vestidos', largo: 'maxi', color: 'bordo',
    img: 'p-vestido-bordo', alt: 'Vestido largo bordó de manga larga abullonada y cuello redondo, sobre un maniquí',
    manga: 'Larga, abullonada, con puño', cuello: 'Redondo', nuevo: true,
    desc: 'Vestido largo bordó con cuello redondo, cintura marcada y falda amplia hasta el tobillo. Las mangas largas se abullonan y cierran con puño.',
    vars: talles(64900, [2, 3, 3, 1, 1]),
    claves: ['vestido', 'largo', 'bordo', 'vino', 'fiesta', 'culto', 'invierno'],
  },
  {
    id: 'vestido-rosa', num: 2, nombre: 'Vestido rosa viejo con puño y falda amplia', cat: 'vestidos', largo: 'midi', color: 'rosa',
    img: 'p-vestido-rosa', alt: 'Vestido rosa viejo de manga larga con puño, cintura marcada y falda midi amplia, sobre un maniquí',
    imgAlta: 'vestido-rosa-alto', manga: 'Larga, con puño', cuello: 'Redondo', nuevo: true,
    desc: 'Vestido rosa viejo con cuello redondo, cintura marcada y falda amplia por debajo de la rodilla. Manga larga con puño abotonado.',
    vars: talles(62900, [3, 4, 2, 2, 0]),
    claves: ['vestido', 'rosa', 'rosado', 'midi', 'culto', 'domingo'],
  },
  {
    id: 'vestido-floreado', num: 3, nombre: 'Vestido floreado de cuello alto con volado', cat: 'vestidos', largo: 'maxi', color: 'floreado',
    img: 'p-vestido-floreado', alt: 'Vestido largo floreado en tonos rosa y marrón, con cuello alto, manga larga y volado en el ruedo, sobre un maniquí',
    manga: 'Larga, con puño', cuello: 'Alto con volado',
    desc: 'Vestido largo floreado en rosa y marrón, con cuello alto de volado, manga larga con puño y falda que cae hasta el tobillo.',
    vars: talles(67900, [1, 2, 2, 1, 0]),
    claves: ['vestido', 'flores', 'floreado', 'estampado', 'largo', 'cuello alto'],
  },
  {
    id: 'pollera-jean', num: 4, nombre: 'Pollera larga de jean con bolsillos', cat: 'polleras', largo: 'maxi', color: 'jean',
    img: 'p-pollera-jean', alt: 'Pollera larga de jean azul con pretina, bolsillos delanteros y costuras marcadas',
    desc: 'Pollera larga de jean azul, recta y apenas evasé, con pretina, cierre y bolsillos delanteros. Combina con todas las blusas.',
    vars: talles(42900, [2, 4, 4, 2, 2]),
    claves: ['pollera', 'falda', 'jean', 'denim', 'larga', 'maxi', 'azul'],
  },
  {
    id: 'pollera-azul', num: 5, nombre: 'Pollera plisada azul marino', cat: 'polleras', largo: 'midi', color: 'azul',
    img: 'p-pollera-azul', alt: 'Pollera plisada azul marino con cintura elástica, extendida sobre una tela rosada',
    imgAncha: 'pollera-azul-ancho', nuevo: true,
    desc: 'Pollera plisada azul marino con cintura elástica y largo por debajo de la rodilla. Se mueve al caminar y va con blusas claras.',
    vars: talles(38900, [3, 4, 3, 2, 1]),
    claves: ['pollera', 'falda', 'plisada', 'tableada', 'azul', 'marino', 'midi'],
  },
  {
    id: 'pollera-verde', num: 6, nombre: 'Pollera midi evasé verde oliva', cat: 'polleras', largo: 'midi', color: 'verde',
    img: 'p-pollera-verde', alt: 'Pollera midi evasé verde oliva colgada de una percha de madera',
    desc: 'Pollera evasé verde oliva con pretina lisa y largo por debajo de la rodilla. Una base que combina con crema, rosa y beige.',
    vars: talles(36900, [2, 3, 2, 0, 0]),
    claves: ['pollera', 'falda', 'verde', 'oliva', 'evase', 'midi'],
  },
  {
    id: 'blusa-crema', num: 7, nombre: 'Blusa crema de cuello alto con puño', cat: 'blusas', color: 'crema',
    img: 'p-blusa-crema', alt: 'Blusa color crema de cuello alto, manga larga abullonada y puño, colgada de una percha',
    manga: 'Larga, abullonada, con puño', cuello: 'Alto',
    desc: 'Blusa crema de cuello alto con frunce, manga larga abullonada y puño. Suelta, a la altura de la cadera.',
    vars: talles(29900, [3, 4, 4, 2, 1]),
    claves: ['blusa', 'camisa', 'crema', 'blanca', 'cuello alto', 'manga larga'],
  },
  {
    id: 'blusa-rosa', num: 8, nombre: 'Blusa rosa de cuello alto fruncido', cat: 'blusas', color: 'rosa',
    img: 'p-blusa-rosa', alt: 'Blusa rosa de cuello alto fruncido y manga larga con puño, sobre fondo rosado',
    manga: 'Larga, con puño', cuello: 'Alto fruncido',
    desc: 'Blusa rosa con cuello alto fruncido, manga larga con puño y caída suelta. Queda con polleras de jean, azul o verde.',
    vars: talles(29900, [2, 3, 3, 1, 0]),
    claves: ['blusa', 'camisa', 'rosa', 'rosada', 'cuello alto', 'manga larga'],
  },
  {
    id: 'saco-beige', num: 9, nombre: 'Saco largo tejido beige con bolsillos', cat: 'sacos', color: 'beige',
    img: 'p-saco-beige', alt: 'Saco largo tejido color beige, abierto adelante, con bolsillos y manga larga, colgado de una percha',
    manga: 'Larga', cuello: 'Abierto, sin botones',
    desc: 'Saco tejido beige, largo y abierto adelante, con dos bolsillos. Para sumar abrigo arriba de un vestido o una blusa.',
    vars: talles(46900, [2, 3, 3, 2, 1]),
    claves: ['saco', 'cardigan', 'tejido', 'abrigo', 'beige', 'largo', 'hilo'],
  },
];

const MOSAICO = ['vestido-bordo', 'pollera-jean', 'blusa-crema', 'vestido-rosa', 'pollera-verde', 'blusa-rosa', 'saco-beige'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const largoDe = id => LARGOS.find(l => l.id === id) || null;
const colorDe = id => COLORES.find(c => c.id === id) || null;
const varDe = (p, id) => p?.vars?.find(x => x.id === id) || null;
const varInicial = p => p?.vars?.find(x => x.id === 'M' && x.stock > 0) || p?.vars?.find(x => x.stock > 0) || p?.vars?.[0] || null;
const precioDesde = p => Math.min(...(p?.vars || []).map(x => x.precio));
const stockTotal = p => (p?.vars || []).reduce((s, x) => s + Math.max(0, x.stock), 0);
const metaDe = p => [catDe(p.cat).nombre, p.largo ? `Largo ${largoDe(p.largo)?.nombre.toLowerCase()}` : 'Manga larga'].join(' · ');

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, largoDe(p.largo)?.nombre, colorDe(p.color)?.nombre, p.manga, p.cuello,
    ...(p.claves || []), p.desc,
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), talle = lista(f.talle), largo = lista(f.largo), color = lista(f.color), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (talle.length && !p.vars.some(x => talle.includes(x.id) && x.stock > 0)) return false;
    if (largo.length && !largo.includes(p.largo)) return false;
    if (color.length && !color.includes(p.color)) return false;
    if (f.nuevo && !p.nuevo) return false;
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
      case 'precio-asc': return (a, b) => precioDesde(a) - precioDesde(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioDesde(b) - precioDesde(a) || desempate(a, b);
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

const claveLinea = i => `${i.id}|${i.v}`;

const Cart = {
  KEY: 'antomodestiaestilo_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(i => i && getProducto(i.id) && varDe(getProducto(i.id), i.v) && i.qty > 0).map(i => ({ id: i.id, v: i.v, qty: Math.floor(i.qty) }));
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  stock(id, v) { return Math.max(0, Number(varDe(getProducto(id), v)?.stock) || 0); },
  libre(id, v, items) {
    const usado = items.filter(i => i.id === id && i.v === v).reduce((s, i) => s + i.qty, 0);
    return Math.max(0, this.stock(id, v) - usado);
  },
  add(producto, v, qty = 1) {
    if (!producto || !varDe(producto, v)) return 0;
    const items = this.get();
    const n = Math.min(Math.max(1, Math.floor(qty) || 1), this.libre(producto.id, v, items));
    if (!n) return 0;
    const existente = items.find(i => i.id === producto.id && i.v === v);
    if (existente) existente.qty += n;
    else items.push({ id: producto.id, v, qty: n });
    this.save(items);
    return n;
  },
  setQty(clave, qty) {
    const items = this.get();
    const it = items.find(i => claveLinea(i) === clave);
    if (!it) return;
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, this.stock(it.id, it.v)));
    this.save(items);
  },
  remove(clave) { this.save(this.get().filter(i => claveLinea(i) !== clave)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() {
    return this.get().reduce((s, i) => {
      const x = varDe(getProducto(i.id), i.v);
      return x ? s + x.precio * i.qty : s;
    }, 0);
  },
};

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function talleSelectHTML(p, sel, uid) {
  return `<label class="sr-only" for="talle-${uid}">Talle de ${esc(p.nombre)}</label><select class="pc__talle" id="talle-${uid}" data-var-de="${esc(p.id)}">${p.vars.map(x => `<option value="${esc(x.id)}"${x.id === sel.id ? ' selected' : ''}${x.stock > 0 ? '' : ' disabled'}>${esc(x.nombre)}${x.stock > 0 ? '' : ' (sin stock)'}</option>`).join('')}</select>`;
}

function tallesLineaHTML(p) {
  return `<p class="pc__talles" aria-label="Talles con stock">${p.vars.map(x => `<span${x.stock > 0 ? '' : ' class="sin"'}>${esc(x.id)}</span>`).join('')}</p>`;
}

let uidCard = 0;
function cardHTML(p, { tag = 'li', revelar = true, grande = false } = {}) {
  const sel = varInicial(p);
  const uid = `${p.id}-${++uidCard}`;
  const pocos = stockTotal(p) <= 6;
  const a = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(40px)"' : '';
  return `<${tag} class="card${grande ? ' card--grande' : ''}"${a}>
  <article class="pc" data-card="${esc(p.id)}">
    <button type="button" class="pc__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      ${p.nuevo ? '<span class="pc__badge">Nuevo</span>' : ''}
      ${pocos ? '<span class="pc__badge pc__badge--pocos">Últimos talles</span>' : ''}
    </button>
    <div class="pc__info">
      <p class="pc__meta">${esc(metaDe(p))}</p>
      <h3 class="pc__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${tallesLineaHTML(p)}
      <div class="pc__compra">
        <p class="pc__precio">${formatearPrecio(sel.precio)}</p>
        ${talleSelectHTML(p, sel, uid)}
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
      <button type="button" class="pc__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
    </div>
  </article>
</${tag}>`;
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
  if (!bd) {
    bd = document.createElement('div');
    bd.className = 'nav-backdrop';
    const header = document.querySelector('.site-header');
    (header || document.body).appendChild(bd);
  }
  const desktopMq = window.matchMedia('(min-width: 1041px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, button.cats__btn')?.focus();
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
  document.querySelectorAll('[data-cats]').forEach(item => {
    const btn = item.querySelector('[data-cats-btn]');
    const panel = item.querySelector('[data-cats-panel]');
    if (!btn || !panel) return;
    const hover = window.matchMedia('(hover: hover) and (min-width: 1041px)');
    let t = 0;
    const abrir = () => { clearTimeout(t); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); item.classList.add('abierto'); };
    const cerrar = () => { clearTimeout(t); panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); item.classList.remove('abierto'); };
    btn.addEventListener('click', e => { e.preventDefault(); if (panel.hidden) abrir(); else cerrar(); });
    item.addEventListener('mouseenter', () => { if (hover.matches) abrir(); });
    item.addEventListener('mouseleave', () => { if (hover.matches) { clearTimeout(t); t = setTimeout(cerrar, 140); } });
    document.addEventListener('click', e => { if (!item.contains(e.target) && !panel.hidden) cerrar(); });
    item.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { cerrar(); btn.focus(); } });
    item.addEventListener('focusout', e => { if (hover.matches && !item.contains(e.relatedTarget)) cerrar(); });
  });
}

function initCuentas() {
  document.querySelectorAll('[data-cuenta-cat]').forEach(el => {
    const [g, v] = el.dataset.cuentaCat.split(':');
    const n = Tienda.contar({ [g]: [v] });
    el.textContent = el.dataset.sufijo ? `${n} ${n === 1 ? el.dataset.sufijo : el.dataset.sufijoPl || el.dataset.sufijo}` : n;
  });
}

function initMosaico() {
  const cont = document.querySelector('[data-mosaico]');
  if (!cont) return;
  const r = Tienda.consultar({ filtros: { ids: MOSAICO }, limite: MOSAICO.length });
  const orden = new Map(MOSAICO.map((id, i) => [id, i]));
  r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
  cont.insertAdjacentHTML('afterbegin', r.items.map((p, i) => cardHTML(p, { grande: i === 0 })).join(''));
}

function initPorTalle() {
  const raiz = document.querySelector('[data-por-talle]');
  const grid = document.querySelector('[data-talle-grid]');
  if (!raiz || !grid) return;
  const ver = document.querySelector('[data-talle-ver]');
  const verTxt = document.querySelector('[data-talle-ver-txt]');
  const cuenta = document.querySelector('[data-talle-cuenta]');
  const vacio = document.querySelector('[data-talle-vacio]');
  const leer = g => document.querySelector(`input[name="pt-${g}"]:checked`)?.value || '';
  const pintar = () => {
    const f = {};
    ['talle', 'largo', 'cat'].forEach(g => { const v = leer(g); if (v) f[g] = [v]; });
    const r = Tienda.consultar({ filtros: f, limite: 8 });
    grid.innerHTML = r.items.map(p => cardHTML(p)).join('');
    const n = Tienda.contar(f);
    const t = leer('talle');
    const frase = n === 1 ? '1 prenda' : `${n} prendas`;
    if (cuenta) cuenta.textContent = t ? `${frase} con stock en talle ${t}` : `${frase} en el perchero`;
    if (vacio) vacio.hidden = n > 0;
    if (ver) {
      const s = new URLSearchParams(Object.entries(f).map(([k, v]) => [k, v.join(',')]));
      ver.href = `catalogo-2.html${s.toString() ? `?${s}` : ''}`;
      ver.closest('p')?.toggleAttribute('hidden', n === 0);
    }
    if (verTxt) verTxt.textContent = n > 8 ? `Ver las ${n} en el catálogo` : 'Ver en el catálogo, con más filtros';
    revelarNuevos(grid);
    refrescarST();
  };
  document.addEventListener('change', e => {
    if (!e.target.matches('input[type="radio"][name^="pt-"]')) return;
    pintar();
    if (e.target.name === 'pt-talle' && e.target.closest('.cinta') && window.scrollY < raiz.offsetTop - 200) {
      cuenta?.classList.add('talle-cuenta--pulso');
      setTimeout(() => cuenta?.classList.remove('talle-cuenta--pulso'), 700);
    }
  });
  pintar();
}

function atraparFoco(e, cont) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  if (!Drawer.el) return;
  Drawer.foco = origen || document.activeElement;
  renderCarrito();
  Drawer.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => Drawer.el.classList.add('abierto')));
  setTimeout(() => Drawer.panel?.querySelector('[data-cerrar-carrito]')?.focus(), 60);
}
function cerrarCarrito() {
  if (!Drawer.el || Drawer.el.hidden) return;
  Drawer.el.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { Drawer.el.hidden = true; }, reduceMotion ? 0 : 360);
  Drawer.foco?.focus?.();
}
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    const x = varDe(p, i.v);
    return `- ${i.qty} x ${p.nombre} (talle ${x.id}): ${formatearPrecio(x.precio * i.qty)}`;
  });
  return `Hola Anto! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
}
function renderCarrito() {
  const lista = document.querySelector('[data-carrito-lista]');
  if (!lista) return;
  const items = Cart.get();
  const vacio = document.querySelector('[data-carrito-vacio]');
  const pie = document.querySelector('[data-carrito-pie]');
  if (vacio) vacio.hidden = items.length > 0;
  if (pie) pie.hidden = !items.length;
  lista.innerHTML = items.map((i, k) => {
    const p = getProducto(i.id);
    const x = varDe(p, i.v);
    const clave = claveLinea(i);
    const libre = Cart.libre(i.id, i.v, items);
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="900" height="900">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${esc(x.nombre)} · ${formatearPrecio(x.precio)}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(clave)}" data-paso="-1" aria-label="Restar una unidad de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(clave)}" data-paso="1" aria-label="Sumar una unidad de ${esc(p.nombre)}"${libre <= 0 ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(x.precio * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(clave)}" aria-label="Quitar ${esc(p.nombre)} talle ${esc(x.id)} del carrito">${ICO.tacho}</button>
      </div>
    </li>`;
  }).join('');
  document.querySelectorAll('[data-carrito-total]').forEach(el => { el.textContent = formatearPrecio(Cart.total()); });
  document.querySelectorAll('[data-carrito-wsp]').forEach(a => { a.href = items.length ? wspLink(pedidoTexto(items)) : wspLink(); });
}
function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}
function initCarrito() {
  Drawer.el = document.querySelector('[data-carrito]');
  Drawer.panel = Drawer.el?.querySelector('.drawer__panel');
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', () => abrirCarrito(b)));
  if (!Drawer.el) return;
  Drawer.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-carrito]') || e.target === Drawer.el.querySelector('.drawer__fondo')) { cerrarCarrito(); return; }
    const paso = e.target.closest('[data-linea]');
    if (paso) {
      const clave = paso.dataset.linea;
      const it = Cart.get().find(x => claveLinea(x) === clave);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(clave); else Cart.setQty(clave, n);
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { Cart.remove(quitar.dataset.quitar); return; }
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  Drawer.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrarCarrito(); else if (Drawer.panel) atraparFoco(e, Drawer.panel);
  });
  document.querySelectorAll('[data-volver-catalogo]').forEach(a => { a.href = catalogoUrl(); });
  document.addEventListener('cart:updated', () => { renderCarrito(); updateCartBadge(); });
  renderCarrito();
  updateCartBadge();
  document.querySelectorAll('[data-cart-count]').forEach(b => b.classList.remove('bump'));
}

function agregar(id, vId, qty, { comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const x = varDe(p, vId) || varInicial(p);
  if (!x || x.stock <= 0) { showToast('Ese talle no tiene stock por ahora. Consultanos por WhatsApp.'); return; }
  const n = Cart.add(p, x.id, Math.max(1, qty || 1));
  if (!n) showToast(`Ya tenés todo el stock del talle ${x.id} en el carrito.`);
  else if (!comprar) showToast(`${p.nombre} (talle ${x.id}) quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
}

function syncCard(card) {
  const p = getProducto(card.dataset.card);
  if (!p) return;
  const sel = card.querySelector('[data-var-de]');
  const x = sel ? varDe(p, sel.value) : varInicial(p);
  const cant = card.querySelector('[data-cant]');
  if (cant && x) { cant.max = Math.max(1, x.stock); if (+cant.value > x.stock) cant.value = Math.max(1, x.stock); }
}

function initAcciones() {
  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-var-de]');
    if (sel) { const card = sel.closest('[data-card]'); if (card) syncCard(card); }
  });
  document.addEventListener('click', e => {
    const paso = e.target.closest('[data-stepper] [data-paso]');
    if (paso) {
      const input = paso.closest('[data-stepper]').querySelector('[data-cant]');
      const max = Number(input.max) || 99;
      input.value = Math.min(max, Math.max(1, (Number(input.value) || 1) + Number(paso.dataset.paso)));
      return;
    }
    const btn = e.target.closest('[data-add], [data-comprar]');
    if (btn && !btn.closest('.qv')) {
      const card = btn.closest('[data-card]');
      const id = btn.dataset.add || btn.dataset.comprar;
      const sel = card?.querySelector('[data-var-de]');
      const cant = card?.querySelector('[data-cant]');
      const p = getProducto(id);
      agregar(id, sel ? sel.value : varInicial(p)?.id, Number(cant?.value) || 1, { comprar: btn.hasAttribute('data-comprar'), origen: btn });
      if (cant) cant.value = 1;
    }
  });
  document.addEventListener('input', e => {
    const input = e.target.closest('[data-cant]');
    if (!input) return;
    const max = Number(input.max) || 99;
    if (Number(input.value) > max) input.value = max;
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const sel = varInicial(p);
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const extra = relacionados.length < 3 ? Tienda.consultar({ filtros: { excluir: [p.id, ...relacionados.map(r => r.id)] }, limite: 3 - relacionados.length }).items : [];
  const rel = [...relacionados, ...extra];
  const datos = [
    ['Prenda', catDe(p.cat).nombre],
    p.largo ? ['Largo', `${largoDe(p.largo).nombre} · ${largoDe(p.largo).bajada.toLowerCase()}`] : null,
    p.manga ? ['Manga', p.manga] : null,
    p.cuello ? ['Cuello', p.cuello] : null,
    ['Color', colorDe(p.color)?.nombre || ''],
  ].filter(Boolean);
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio">${formatearPrecio(sel.precio)}</p>
    <fieldset class="qv__talles">
      <legend>Talle</legend>
      <div class="talle-ops">${p.vars.map(x => `<label class="talle-op${x.stock > 0 ? '' : ' talle-op--sin'}"><input type="radio" name="qv-talle" value="${esc(x.id)}"${x.id === sel.id ? ' checked' : ''}${x.stock > 0 ? '' : ' disabled'}><span>${esc(x.id)}</span></label>`).join('')}</div>
    </fieldset>
    <p class="qv__stock" data-qv-stock></p>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink()}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar medidas por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${rel.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede gustar</p><ul>${rel.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioDesde(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function qvVar() {
  const p = getProducto(QV.id);
  const v = QV.cont?.querySelector('input[name="qv-talle"]:checked')?.value;
  return varDe(p, v) || varInicial(p);
}
function syncQv() {
  const p = getProducto(QV.id);
  if (!p || !QV.cont) return;
  const x = qvVar();
  const stock = QV.cont.querySelector('[data-qv-stock]');
  if (stock) stock.textContent = x.stock <= 0 ? 'Sin stock en este talle' : x.stock <= 2 ? `Quedan ${x.stock} en talle ${x.id}` : `Hay stock en talle ${x.id}`;
  const cant = QV.cont.querySelector('[data-cant]');
  if (cant) { cant.max = Math.max(1, x.stock); if (+cant.value > x.stock) cant.value = Math.max(1, x.stock); }
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Anto! Quiero consultar por ${p.nombre} en talle ${x.id}. Me pasás las medidas?`);
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
  QV.panel?.setAttribute('aria-label', `Ficha: ${p.nombre}`);
  QV.cont.scrollTop = 0;
  QV.cont.querySelector('.qv__info')?.scrollTo?.(0, 0);
  syncQv();
  QV.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('abierto')));
  if (url) { const u = new URL(location.href); u.searchParams.set('producto', id); history.replaceState(null, '', u); }
  setTimeout(() => QV.panel?.querySelector('[data-cerrar-qv]')?.focus(), 60);
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { QV.el.hidden = true; }, reduceMotion ? 0 : 320);
  const u = new URL(location.href); u.searchParams.delete('producto'); history.replaceState(null, '', u);
  if (devolver) QV.foco?.focus?.();
}
function initQuickView() {
  QV.el = document.querySelector('[data-qv-modal]');
  QV.panel = QV.el?.querySelector('.qv__panel');
  QV.cont = QV.el?.querySelector('[data-qv-cont]');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-qv]');
    if (b && !b.closest('.dragging')) { e.preventDefault(); abrirQV(b.dataset.qv, b); }
  });
  if (!QV.el) return;
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-qv]') || e.target === QV.el.querySelector('.qv__fondo')) { cerrarQV(); return; }
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, qvVar().id, Number(cant?.value) || 1, { comprar, origen: QV.foco });
      if (cant) cant.value = 1;
    }
  });
  QV.el.addEventListener('change', e => { if (e.target.name === 'qv-talle') syncQv(); });
  QV.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarQV(); else if (QV.panel) atraparFoco(e, QV.panel); });
  const pid = new URLSearchParams(location.search).get('producto');
  if (pid && getProducto(pid)) abrirQV(pid, null, { url: false });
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

function initCatalogo() {
  const raiz = document.querySelector('[data-catalogo]');
  if (!raiz) return;
  const grid = raiz.querySelector('[data-grid]');
  const mas = raiz.querySelector('[data-mas]');
  const contador = raiz.querySelector('[data-contador]');
  const vacio = raiz.querySelector('[data-vacio]');
  const buscador = raiz.querySelector('[data-buscar]');
  const orden = raiz.querySelector('[data-orden]');
  const limpiar = raiz.querySelectorAll('[data-limpiar]');
  const titulo = document.querySelector('[data-cat-titulo]');
  const miga = document.querySelector('[data-miga-cat]');
  const filtrosBtn = raiz.querySelector('[data-filtros-btn]');
  const filtrosPanel = raiz.querySelector('[data-filtros]');
  const POR_PAGINA = 16;
  const grupos = ['cat', 'talle', 'largo', 'color'];
  const validos = { cat: CATEGORIAS.map(c => c.id), talle: TALLES, largo: LARGOS.map(l => l.id), color: COLORES.map(c => c.id) };
  const estado = { cat: [], talle: [], largo: [], color: [], q: '', orden: 'destacados', cursor: null };

  const params = new URLSearchParams(location.search);
  grupos.forEach(g => { estado[g] = [...new Set((params.get(g) || '').split(',').filter(v => validos[g].includes(v)))]; });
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
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => {
      const s = new URLSearchParams(u.search); s.delete('producto');
      const qs = s.toString();
      a.href = a.getAttribute('href').split('?')[0] + (qs ? `?${qs}` : '');
    });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador && document.activeElement !== buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const tal = estado.talle.length === 1 ? estado.talle[0] : '';
    if (titulo) titulo.textContent = cat ? (tal ? `${cat.nombre} en talle ${tal}` : cat.nombre) : (tal ? `Prendas en talle ${tal}` : 'Todas las prendas');
    if (miga) { miga.textContent = cat ? cat.nombre : ''; miga.hidden = !cat; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) { const a = filtrosBtn.querySelector('[data-activos]'); if (a) a.textContent = activos ? `(${activos})` : ''; }
    raiz.querySelectorAll('[data-desp-n]').forEach(el => { const n = estado[el.dataset.despN].length; el.textContent = n ? `(${n})` : ''; });
    raiz.querySelectorAll('[data-cuenta]').forEach(el => {
      const [g, v] = el.dataset.cuenta.split(':');
      const f = filtros();
      f[g] = [v];
      const n = Tienda.contar(f);
      el.textContent = n;
      el.closest('label')?.classList.toggle('chk--cero', n === 0 && !estado[g].includes(v));
    });
    document.querySelectorAll('[data-cat-link]').forEach(a => {
      const [g, v] = a.dataset.catLink.split(':');
      if (estado[g]?.length === 1 && estado[g][0] === v && grupos.every(x => x === g || !estado[x].length)) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p)).join(''));
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = total === 1 ? '1 prenda' : `${total} prendas`;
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
  const barral = hero.querySelector('[data-barral]');
  if (barral) tl.from(barral, { scaleX: 0, transformOrigin: '0% 50%', duration: 1.2, ease: 'power3.inOut', clearProps: 'transform' }, 0);
  const prendas = hero.querySelectorAll('[data-colgada]');
  if (prendas.length) {
    tl.from(prendas, { y: -36, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'power2.out', clearProps: 'opacity' }, 0.35);
    tl.fromTo(prendas, { rotation: i => (i % 2 ? 5 : -5) }, { rotation: 0, duration: 2.1, stagger: 0.09, ease: 'elastic.out(1, 0.32)', clearProps: 'transform' }, 0.35);
  }
  const cinta = hero.querySelector('[data-cinta]');
  if (cinta) tl.from(cinta, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.3, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.1);
  tl.from(hero.querySelectorAll('.hero__logo'), { scale: 0.94, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.1)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, duration: 1.2 }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.5)
    .from(hero.querySelectorAll('.cinta__marca, .probador__grupo'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.07, clearProps: 'transform,opacity' }, 0.6);
}

function initMicro() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  document.querySelectorAll('[data-hilo]').forEach(path => {
    const largo = path.getTotalLength?.() || 0;
    if (!largo) return;
    gsap.fromTo(path, { strokeDasharray: largo, strokeDashoffset: largo }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: path.closest('section') || path, start: 'top 85%', end: 'top 30%', scrub: 0.6 } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initMosaico();
  initPorTalle();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initHeroMotion();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, TALLES, LARGOS, COLORES, ORDENES, MOSAICO, Cart, varDe, varInicial, precioDesde, getProducto, Tienda, claveLinea };
}
