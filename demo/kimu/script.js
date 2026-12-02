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

const WSP = '5492804362355';
const WSP_TEXTO = 'Hola Kimu! Vi la tienda online y quiero consultar por una pieza.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'mdf', nombre: 'MDF', titulo: 'Piezas en MDF', bajada: 'Organizadores, cajas, bandejas y piezas caladas.' },
  { id: '3d', nombre: 'Impresión 3D', titulo: 'Impresiones 3D', bajada: 'Macetas, soportes y lapiceros en filamento de color.' },
];
const USOS = [
  { id: 'escritorio', nombre: 'Escritorio' },
  { id: 'pared-y-deco', nombre: 'Pared y deco' },
  { id: 'mesa-y-cocina', nombre: 'Mesa y cocina' },
  { id: 'cajas-y-regalos', nombre: 'Cajas y regalos' },
];
const PRECIOS = [
  { id: 'hasta-10000', nombre: 'Hasta $10.000', min: 0, max: 10000 },
  { id: '10000-20000', nombre: 'De $10.000 a $20.000', min: 10000, max: 20000 },
  { id: 'mas-20000', nombre: 'Más de $20.000', min: 20000, max: Infinity },
];
const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];
const COLORES_3D = [
  { id: 'salvia', nombre: 'Verde salvia', hex: '#8FA582' },
  { id: 'lila', nombre: 'Lila', hex: '#B9A6D6' },
  { id: 'terracota', nombre: 'Terracota', hex: '#B8643F' },
  { id: 'crudo', nombre: 'Crudo', hex: '#EFE6D6' },
];
const COLORES_IDS = COLORES_3D.map(c => c.id);

const PRODUCTOS = [
  { id: 'organizador-escalonado', num: 1, nombre: 'Organizador escalonado de escritorio', cat: 'mdf', uso: 'escritorio', precio: 28500, descuento: 0, stock: 6, img: 'p-organizador.webp', alt: 'Organizador de escritorio de MDF con tres niveles y divisiones para lápices', destacado: true, perso: true, medida: '18 × 16 × 30 cm', desc: 'Tres niveles escalonados y tres divisiones arriba para lápices, reglas y tijeras. Los encastres quedan a la vista.', claves: ['lapicero', 'papeles', 'oficina', 'escalera', 'ordenar'] },
  { id: 'bandeja-asas', num: 2, nombre: 'Bandeja con asas caladas', cat: 'mdf', uso: 'mesa-y-cocina', precio: 26900, descuento: 0, stock: 5, img: 'p-bandeja.webp', alt: 'Bandeja rectangular de MDF con asas caladas y bordes encastrados', destacado: true, perso: true, medida: '40 × 26 × 7 cm', desc: 'Bordes encastrados y asas caladas a los costados. Para el desayuno, el mate o para ordenar la mesada.', claves: ['desayuno', 'mate', 'servir', 'mesada'] },
  { id: 'caja-calada', num: 3, nombre: 'Caja calada con tapa', cat: 'mdf', uso: 'cajas-y-regalos', precio: 18900, descuento: 0, stock: 8, img: 'p-caja-calada.webp', alt: 'Caja cuadrada de MDF con tapa calada en un diseño geométrico', destacado: true, perso: true, medida: '15 × 15 × 8 cm', desc: 'Tapa calada con un diseño geométrico y cuerpo con encastres. Para guardar bijou, saquitos de té o armar un regalo.', claves: ['regalo', 'te', 'bijou', 'alhajero', 'geometrica'] },
  { id: 'portallaves-pared', num: 4, nombre: 'Portallaves de pared con ramita', cat: 'mdf', uso: 'pared-y-deco', precio: 19900, descuento: 0, stock: 7, img: 'p-portallaves.webp', alt: 'Portallaves de MDF en forma de arco con una ramita en relieve y cuatro ganchos', destacado: true, perso: true, medida: '22 × 24 cm · 4 ganchos', desc: 'Forma de arco con una ramita en relieve y cuatro ganchos de metal. Va atornillado a la pared.', claves: ['llaves', 'llavero', 'colgador', 'entrada', 'ganchos'] },
  { id: 'posafuentes-mandala', num: 5, nombre: 'Posafuentes calado mandala', cat: 'mdf', uso: 'mesa-y-cocina', precio: 9800, descuento: 10, stock: 12, img: 'p-posafuentes-mandala.webp', pos: '45% 50%', alt: 'Posafuentes redondo de MDF calado con forma de mandala', destacado: true, perso: false, medida: '20 cm de diámetro', desc: 'Calado en forma de mandala para apoyar fuentes, teteras o macetas. También queda lindo colgado como deco.', claves: ['apoya', 'fuente', 'tetera', 'posavasos', 'mandala'] },
  { id: 'maceta-estriada', num: 6, nombre: 'Maceta estriada 3D', cat: '3d', uso: 'pared-y-deco', precio: 12900, descuento: 0, stock: 9, img: 'p-maceta-estriada.webp', alt: 'Maceta impresa en 3D color verde salvia con estrías verticales', destacado: true, perso: false, colores: COLORES_IDS, color: 'salvia', medida: '12 cm de alto · 13 cm de boca', desc: 'Impresa capa por capa, con estrías verticales. Para suculentas, cactus o como portalápices.', claves: ['planta', 'suculenta', 'cactus', 'maceta', 'filamento'] },
  { id: 'soporte-celular', num: 7, nombre: 'Soporte para celular 3D', cat: '3d', uso: 'escritorio', precio: 8900, descuento: 0, stock: 15, img: 'p-soporte-celular.webp', alt: 'Soporte para celular impreso en 3D color lila', destacado: true, perso: false, badge: 'nuevo', colores: COLORES_IDS, color: 'lila', medida: '9 × 8 × 9 cm', desc: 'Sostiene el celular parado o acostado: para videollamadas, recetas o series mientras cocinás.', claves: ['telefono', 'movil', 'apoya', 'soporte', 'filamento'] },
  { id: 'lapicero-divisiones', num: 8, nombre: 'Lapicero con divisiones 3D', cat: '3d', uso: 'escritorio', precio: 11500, descuento: 0, stock: 8, img: 'p-lapicero.webp', alt: 'Lapicero impreso en 3D color terracota con cuatro divisiones', destacado: true, perso: false, colores: COLORES_IDS, color: 'terracota', medida: '10 × 10 × 9 cm', desc: 'Cuatro divisiones de distinto tamaño para lápices, tijeras, clips y notas.', claves: ['lapices', 'portalapices', 'oficina', 'escritorio', 'filamento'] },
  { id: 'portarretrato-pie', num: 9, nombre: 'Portarretrato con pie', cat: 'mdf', uso: 'pared-y-deco', precio: 14500, descuento: 0, stock: 10, img: 'p-portarretrato.webp', alt: 'Portarretrato cuadrado de MDF con doble borde y pie trasero', destacado: false, perso: true, medida: '20 × 20 cm', desc: 'Marco con doble borde y pie trasero para apoyarlo en un mueble. Se puede grabar un nombre o una fecha en el borde.', claves: ['marco', 'foto', 'cuadro', 'regalo'] },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const usoDe = id => USOS.find(u => u.id === id) || USOS[0];
const colorDe = id => COLORES_3D.find(c => c.id === id) || null;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return false;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const indice = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.desc, catDe(p.cat).nombre, catDe(p.cat).titulo, usoDe(p.uso).nombre, ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const ordenes = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), uso = lista(f.uso), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (uso.length && !uso.includes(p.uso)) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.perso && !p.perso) return false;
    if (f.destacado && !p.destacado) return false;
    if (excluir.includes(p.id)) return false;
    if (ids.length && !ids.includes(p.id)) return false;
    return true;
  }
  function coincideTexto(p, q) {
    const palabras = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
    const voces = indice.get(p.id) || [];
    const empieza = w => voces.some(v => v.startsWith(w));
    return palabras.every(w => empieza(w) || (w.length > 4 && w.endsWith('s') && empieza(w.slice(0, -1))) || (w.length > 5 && w.endsWith('es') && empieza(w.slice(0, -2))));
  }
  function comparador(orden) {
    const desempate = (a, b) => a.id.localeCompare(b.id);
    const agotado = p => ((p.stock ?? 1) > 0 ? 0 : 1);
    switch (orden) {
      case 'precio-asc': return (a, b) => precioFinal(a) - precioFinal(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioFinal(b) - precioFinal(a) || desempate(a, b);
      case 'nombre': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
      default: return (a, b) => agotado(a) - agotado(b) || (a.num || 999) - (b.num || 999) || desempate(a, b);
    }
  }
  const ordenada = orden => {
    const o = ORDENES.some(x => x.id === orden) ? orden : 'destacados';
    if (!ordenes.has(o)) ordenes.set(o, [...visibles].sort(comparador(o)));
    return ordenes.get(o);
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
    let leidas = 0, paginas = 0;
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

const Cart = {
  KEY: 'kimu_cart',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  clave: i => [i.id, i.color || '', i.texto || ''].join('|'),
  add(producto, qty = 1, opciones = {}) {
    const items = this.get();
    const color = producto.colores ? (producto.colores.includes(opciones.color) ? opciones.color : producto.color) : '';
    const texto = producto.perso ? String(opciones.texto || '').trim().slice(0, 30) : '';
    const tope = producto.stock ?? 99;
    const existing = items.find(i => i.id === producto.id && (i.color || '') === color && (i.texto || '') === texto);
    if (existing) existing.qty = Math.min(existing.qty + qty, tope);
    else items.push({ id: producto.id, color, texto, qty: Math.min(qty, tope) });
    this.save(items);
  },
  setQty(clave, qty) {
    const items = this.get();
    const it = items.find(i => this.clave(i) === clave);
    if (!it) return;
    const p = getProducto(it.id);
    it.qty = Math.max(1, Math.min(qty, p?.stock ?? 99));
    this.save(items);
  },
  remove(clave) { this.save(this.get().filter(i => this.clave(i) !== clave)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
};

const ICO = {
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const stepperHTML = (n = 1, max = 99, cls = '') => `<div class="stepper${cls}" data-stepper data-max="${max}"><button type="button" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button><output data-qty>${n}</output><button type="button" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;

function badgesHTML(p) {
  const b = [];
  if (p.descuento > 0) b.push(`<span class="badge badge--off">-${p.descuento}%</span>`);
  if (p.badge === 'nuevo') b.push('<span class="badge badge--nuevo">Nuevo</span>');
  if (p.perso) b.push('<span class="badge badge--perso">Personalizable</span>');
  return b.length ? `<span class="card__badges">${b.join('')}</span>` : '';
}
function precioHTML(p, cls = '') {
  if (p.descuento > 0) return `<p class="precio ${cls}"><span class="precio__final">${formatearPrecio(precioFinal(p))}</span> <s>${formatearPrecio(p.precio)}</s></p>`;
  return `<p class="precio ${cls}"><span class="precio__final">${formatearPrecio(p.precio)}</span></p>`;
}
const matHTML = p => `<p class="card__mat"><span class="mat mat--${p.cat === '3d' ? 'tresd' : 'mdf'}">${esc(catDe(p.cat).nombre)}</span><span>${esc(usoDe(p.uso).nombre)}</span></p>`;

function cardHTML(p, { anim = 'subir', tag = 'li', cls = 'card' } = {}) {
  const estado = anim === 'der' ? 'opacity:0;transform:translateX(56px)' : 'opacity:0;transform:translateY(40px)';
  const a = anim ? ` data-animate="${anim}" style="${estado}"` : '';
  const sinStock = (p.stock ?? 1) <= 0;
  return `<${tag} class="${cls}"${a}><article class="card__in">
<button type="button" class="card__media" data-qv="${p.id}" aria-label="Ver detalle: ${esc(p.nombre)}"><span class="card__foto"><img src="images/${p.img}" alt="${esc(p.alt)}" width="1024" height="1024" decoding="async"${p.pos ? ` style="object-position:${p.pos}"` : ''}></span>${badgesHTML(p)}</button>
<div class="card__body">${matHTML(p)}<h3 class="card__nombre"><button type="button" data-qv="${p.id}">${esc(p.nombre)}</button></h3>${precioHTML(p)}
<div class="prod-actions">${stepperHTML(1, p.stock ?? 99)}<button type="button" class="btn btn--cta prod-add" data-add="${p.id}"${sinStock ? ' disabled' : ''}>Agregar<span class="add-largo">&nbsp;al carrito</span></button></div>
<button type="button" class="card__comprar" data-buy="${p.id}"${sinStock ? ' disabled' : ''}>Comprar ahora</button></div>
</article></${tag}>`;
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
const paginaCatalogo = () => (document.body.dataset.modelo === '2' ? 'catalogo-2.html' : 'catalogo.html');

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
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; const header = document.querySelector('.site-header'); (header || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 1025px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, .nav-cats__btn')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  const syncInert = () => {
    if (desktopMq.matches) nav.removeAttribute('inert');
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initCatsMenu() {
  const caja = document.querySelector('.nav-cats');
  if (!caja) return;
  const btn = caja.querySelector('.nav-cats__btn');
  const panel = caja.querySelector('.nav-cats__panel');
  const lista = caja.querySelector('[data-cats-menu]');
  if (!btn || !panel || !lista) return;
  const base = paginaCatalogo();
  const params = new URLSearchParams(location.search);
  const enCatalogo = document.body.dataset.pagina === 'catalogo';
  const activoCat = enCatalogo ? params.get('cat') : null;
  const activoUso = enCatalogo ? params.get('uso') : null;
  const item = (href, nombre, n, activo) => `<li><a href="${href}"${activo ? ' aria-current="page"' : ''}><span>${esc(nombre)}</span><small>${n}</small></a></li>`;
  lista.innerHTML = `<li class="cats-menu__grupo"><p>Por material</p><ul>${CATEGORIAS.map(c => item(`${base}?cat=${c.id}`, c.nombre, Tienda.contar({ cat: c.id }), activoCat === c.id)).join('')}</ul></li>
<li class="cats-menu__grupo"><p>Por uso</p><ul>${USOS.map(u => item(`${base}?uso=${u.id}`, u.nombre, Tienda.contar({ uso: u.id }), activoUso === u.id)).join('')}</ul></li>
<li class="cats-menu__todo"><a href="${base}">Ver todo el catálogo</a></li>`;
  const desktopMq = window.matchMedia('(min-width: 1025px)');
  let timer = 0;
  const abrir = () => { clearTimeout(timer); caja.classList.add('abierto'); btn.setAttribute('aria-expanded', 'true'); };
  const cerrar = () => { clearTimeout(timer); caja.classList.remove('abierto'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (caja.classList.contains('abierto') ? cerrar() : abrir()));
  caja.addEventListener('mouseenter', () => { if (desktopMq.matches) abrir(); });
  caja.addEventListener('mouseleave', () => { if (desktopMq.matches) { clearTimeout(timer); timer = setTimeout(cerrar, 120); } });
  caja.addEventListener('focusout', e => { if (desktopMq.matches && !caja.contains(e.relatedTarget)) cerrar(); });
  document.addEventListener('click', e => { if (desktopMq.matches && !caja.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && caja.classList.contains('abierto')) { cerrar(); btn.focus(); } });
}

function initCuentas() {
  document.querySelectorAll('[data-cuenta]').forEach(el => {
    let f;
    try { f = JSON.parse(el.dataset.cuenta); } catch { f = {}; }
    const n = Tienda.contar(f);
    el.textContent = n === 1 ? '1 pieza' : `${n} piezas`;
  });
}

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (e.target.closest('button, input, output, a, select')) {
      if (e.target.closest('.prod-actions, .card__comprar')) return;
    }
    dragging = true; moved = false; pointerId = e.pointerId;
    startX = e.clientX; startScroll = vp.scrollLeft;
  });
  vp.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < THRESHOLD) return;
    if (!moved) {
      moved = true;
      vp.classList.add('dragging');
      try { vp.setPointerCapture?.(pointerId); } catch { /* sin capture igual arrastra */ }
    }
    e.preventDefault();
    vp.scrollLeft = startScroll - dx;
  });
  const end = e => {
    if (!dragging || (e && pointerId !== null && e.pointerId !== pointerId)) return;
    dragging = false;
    if (moved) {
      try { vp.releasePointerCapture?.(pointerId); } catch { /* ya liberado */ }
      vp.classList.remove('dragging');
      const kill = ev => { ev.stopPropagation(); ev.preventDefault(); };
      vp.addEventListener('click', kill, { capture: true, once: true });
      setTimeout(() => vp.removeEventListener('click', kill, { capture: true }), 0);
    }
    pointerId = null; moved = false;
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('dragstart', e => e.preventDefault());
}

function initRail() {
  const vp = document.querySelector('[data-rail]');
  if (!vp) return;
  const track = vp.querySelector('[data-rail-track]');
  const res = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  track.innerHTML = res.items.map(p => cardHTML(p, { anim: 'der', cls: 'card rail-item' })).join('');
  initRailDrag(vp);
  const prev = document.querySelector('[data-rail-prev]');
  const next = document.querySelector('[data-rail-next]');
  const sync = () => {
    if (!prev || !next) return;
    const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
    prev.disabled = vp.scrollLeft <= inicio + 2 || vp.scrollLeft <= 2;
    next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
  };
  const paso = () => {
    const card = track.querySelector('.rail-item');
    return card ? card.getBoundingClientRect().width + parseFloat(window.getComputedStyle(track).columnGap || 20) : 300;
  };
  prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  vp.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

function initVistaPrevia() {
  const grid = document.querySelector('[data-preview]');
  if (!grid) return;
  const res = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  grid.innerHTML = res.items.map(p => cardHTML(p)).join('');
}

function leerStepper(cont) {
  const out = cont?.querySelector('[data-stepper] [data-qty]');
  return Math.max(1, parseInt(out?.textContent, 10) || 1);
}

function initStepperDelegado() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-paso]');
    if (!b) return;
    const st = b.closest('[data-stepper]');
    const out = st?.querySelector('[data-qty]');
    if (!out) return;
    const max = Math.max(1, parseInt(st.dataset.max, 10) || 99);
    const n = Math.min(max, Math.max(1, (parseInt(out.textContent, 10) || 1) + Number(b.dataset.paso)));
    if (st.dataset.linea) { Cart.setQty(st.dataset.linea, n); return; }
    out.textContent = n;
  });
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  const d = Drawer.el;
  if (!d) return;
  Drawer.foco = origen || document.activeElement;
  renderCarrito();
  d.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('open')));
  setTimeout(() => d.querySelector('.drawer__cerrar')?.focus(), 60);
}
function cerrarCarrito() {
  const d = Drawer.el;
  if (!d || d.hidden) return;
  d.classList.remove('open');
  if (!QV.el || QV.el.hidden) document.body.classList.remove('no-scroll');
  setTimeout(() => { if (!d.classList.contains('open')) d.hidden = true; }, reduceMotion ? 0 : 380);
  Drawer.foco?.focus?.();
}
function renderCarrito() {
  const d = Drawer.el;
  if (!d) return;
  const lista = d.querySelector('[data-cart-lista]');
  const vacio = d.querySelector('[data-cart-vacio]');
  const pie = d.querySelector('[data-cart-pie]');
  const items = Cart.get().filter(i => getProducto(i.id));
  vacio.hidden = items.length > 0;
  pie.hidden = items.length === 0;
  lista.innerHTML = items.map(i => {
    const p = getProducto(i.id);
    const clave = Cart.clave(i);
    const extra = [];
    if (i.color) extra.push(`Color: ${esc(colorDe(i.color)?.nombre || i.color)}`);
    if (i.texto) extra.push(`Grabado: «${esc(i.texto)}»`);
    return `<li class="linea"><span class="linea__foto"><img src="images/${p.img}" alt="" width="1024" height="1024"></span>
<div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p>${extra.length ? `<p class="linea__extra">${extra.join(' · ')}</p>` : ''}<p class="linea__precio">${formatearPrecio(precioFinal(p) * i.qty)}</p>
<div class="linea__acciones"><div class="stepper stepper--chico" data-stepper data-max="${p.stock ?? 99}" data-linea="${esc(clave)}"><button type="button" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button><output data-qty>${i.qty}</output><button type="button" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button></div>
<button type="button" class="linea__quitar" data-quitar="${esc(clave)}" aria-label="Quitar ${esc(p.nombre)}">${ICO.tacho}</button></div></div></li>`;
  }).join('');
  d.querySelector('[data-cart-total]').textContent = formatearPrecio(Cart.total());
  const n = Cart.count();
  d.querySelector('[data-cart-n]').textContent = n === 1 ? '1 pieza' : `${n} piezas`;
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
  document.addEventListener('click', e => {
    const abre = e.target.closest('[data-cart-open]');
    if (abre) { e.preventDefault(); abrirCarrito(abre); return; }
    if (e.target.closest('[data-cart-cerrar]')) { cerrarCarrito(); return; }
    const q = e.target.closest('[data-quitar]');
    if (q) { Cart.remove(q.dataset.quitar); return; }
    if (e.target.closest('[data-finalizar]')) {
      showToast('¡Genial! El pago online se activa al pasar la web a producción.');
    }
  });
  Drawer.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrarCarrito(); }
    if (e.key === 'Tab') atraparFoco(e, Drawer.panel);
  });
  document.addEventListener('cart:updated', () => { if (!Drawer.el.hidden) renderCarrito(); });
  document.addEventListener('cart:updated', updateCartBadge);
  updateCartBadge();
}

function atraparFoco(e, cont) {
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

function agregar(id, qty, opciones = {}, { comprar = false, boton = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if ((p.stock ?? 1) <= 0) { showToast('Esta pieza está sin stock por ahora. Escribinos y la hacemos.'); return; }
  Cart.add(p, qty, opciones);
  if (boton) {
    boton.classList.add('ok');
    setTimeout(() => boton.classList.remove('ok'), 600);
  }
  if (comprar) {
    let foco = boton;
    if (QV.el && !QV.el.hidden) { foco = QV.foco; cerrarQV(false); }
    abrirCarrito(foco);
  } else {
    showToast(`Sumaste ${qty > 1 ? qty + ' × ' : ''}${p.nombre} al carrito.`);
  }
}

function initAcciones() {
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    const buy = e.target.closest('[data-buy]');
    if (!add && !buy) return;
    const b = add || buy;
    const id = b.dataset.add || b.dataset.buy;
    const cont = b.closest('[data-qv-acciones]') || b.closest('.card__body');
    const qty = leerStepper(cont);
    let opciones = {};
    if (b.closest('[data-qv-acciones]')) opciones = { color: QV.color, texto: QV.el.querySelector('#qv-texto')?.value || '' };
    agregar(id, qty, opciones, { comprar: !!buy, boton: b });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null, color: '', vuelta: 0 };
function qvHTML(p) {
  const colores = p.colores ? `<fieldset class="qv__colores"><legend>Color: <span data-color-nombre>${esc(colorDe(p.color)?.nombre || '')}</span></legend><div class="swatches">${p.colores.map(cid => {
    const c = colorDe(cid);
    return `<label class="swatch" style="--sw:${c.hex}"><input type="radio" name="qv-color" value="${c.id}"${c.id === p.color ? ' checked' : ''}><span class="swatch__punto"></span><span class="sr-only">${esc(c.nombre)}</span></label>`;
  }).join('')}</div><p class="qv__ayuda">La foto muestra el ${esc((colorDe(p.color)?.nombre || '').toLowerCase())}.</p></fieldset>` : '';
  const perso = p.perso ? `<div class="qv__perso"><label for="qv-texto">Texto para grabar <span>(opcional)</span></label><input id="qv-texto" type="text" maxlength="30" autocomplete="off" placeholder="Ej.: Sofi · Casa Pérez · 12.05.26"><p class="qv__ayuda">Hasta 30 caracteres. Para un logo o un diseño propio, escribinos.</p></div>` : '';
  const rel = Tienda.consultar({ filtros: { cat: p.cat, excluir: [p.id] }, limite: 3 }).items;
  const relHTML = rel.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede gustar</p><ul>${rel.map(r => `<li><button type="button" class="mini" data-qv="${r.id}"><span class="mini__foto"><img src="images/${r.img}" alt="" width="1024" height="1024"></span><span class="mini__nombre">${esc(r.nombre)}</span><span class="mini__precio">${formatearPrecio(precioFinal(r))}</span></button></li>`).join('')}</ul></div>` : '';
  const sinStock = (p.stock ?? 1) <= 0;
  const consulta = wspLink(`Hola Kimu! Quiero consultar por «${p.nombre}» que vi en la tienda.`);
  return `<div class="qv__grid"><figure class="qv__foto"><img src="images/${p.img}" alt="${esc(p.alt)}" width="1024" height="1024">${badgesHTML(p)}</figure>
<div class="qv__info">${matHTML(p)}<h2 class="qv__nombre">${esc(p.nombre)}</h2>${precioHTML(p, 'precio--grande')}<p class="qv__desc">${esc(p.desc)}</p>
<dl class="qv__ficha"><div><dt>Material</dt><dd>${esc(catDe(p.cat).titulo)}</dd></div><div><dt>Medida aprox.</dt><dd>${esc(p.medida)}</dd></div><div><dt>Disponibles</dt><dd>${sinStock ? 'Sin stock' : `${p.stock} unidades`}</dd></div></dl>
${colores}${perso}
<div class="qv__acciones" data-qv-acciones>${stepperHTML(1, p.stock ?? 99)}<button type="button" class="btn btn--cta prod-add" data-add="${p.id}"${sinStock ? ' disabled' : ''}>Agregar al carrito</button><button type="button" class="btn btn--linea" data-buy="${p.id}"${sinStock ? ' disabled' : ''}>Comprar ahora</button></div>
<a class="qv__wsp" href="${consulta}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar esta pieza por WhatsApp</span></a></div></div>${relHTML}`;
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.vuelta++;
  QV.id = id;
  QV.color = p.color || '';
  QV.cont.innerHTML = qvHTML(p);
  QV.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('open')));
  QV.panel.scrollTop = 0;
  setTimeout(() => QV.el.querySelector('.qv__cerrar')?.focus(), 60);
  if (url && document.body.dataset.pagina === 'catalogo') {
    const u = new URL(location.href);
    u.searchParams.set('producto', id);
    window.history.replaceState(null, '', u);
  }
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove('open');
  if (!Drawer.el || Drawer.el.hidden) document.body.classList.remove('no-scroll');
  const vuelta = QV.vuelta;
  setTimeout(() => { if (vuelta !== QV.vuelta) return; QV.el.hidden = true; QV.cont.innerHTML = ''; }, reduceMotion ? 0 : 320);
  if (document.body.dataset.pagina === 'catalogo') {
    const u = new URL(location.href);
    if (u.searchParams.has('producto')) { u.searchParams.delete('producto'); window.history.replaceState(null, '', u); }
  }
  if (devolver) QV.foco?.focus?.();
}
function initQuickView() {
  QV.el = document.getElementById('qv');
  if (!QV.el) return;
  QV.panel = QV.el.querySelector('.qv__panel');
  QV.cont = QV.el.querySelector('[data-qv-contenido]');
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-qv]');
    if (t) { e.preventDefault(); abrirQV(t.dataset.qv, t); return; }
    if (e.target.closest('[data-qv-cerrar]')) cerrarQV();
  });
  QV.el.addEventListener('change', e => {
    if (e.target.name !== 'qv-color') return;
    QV.color = e.target.value;
    const n = QV.el.querySelector('[data-color-nombre]');
    if (n) n.textContent = colorDe(QV.color)?.nombre || '';
  });
  QV.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrarQV(); }
    if (e.key === 'Tab') atraparFoco(e, QV.panel);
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

function initCatalogo() {
  const raiz = document.querySelector('[data-catalogo]');
  if (!raiz) return;
  const POR_PAGINA = 16;
  const grid = raiz.querySelector('[data-grid]');
  const verMas = raiz.querySelector('[data-ver-mas]');
  const vacio = raiz.querySelector('[data-vacio]');
  const cuenta = raiz.querySelector('[data-cuenta-res]');
  const activos = raiz.querySelector('[data-activos]');
  const input = raiz.querySelector('#q');
  const form = raiz.querySelector('[data-buscador]');
  const orden = raiz.querySelector('#orden');
  const panel = raiz.querySelector('#filtros');
  const btnFiltros = raiz.querySelector('[data-abrir-filtros]');
  const titulo = document.querySelector('[data-cat-titulo]');
  const miga = document.querySelector('[data-miga]');
  const estado = { cat: [], uso: [], precio: [], perso: false, q: '', orden: 'destacados' };
  const validos = { cat: CATEGORIAS.map(c => c.id), uso: USOS.map(u => u.id), precio: PRECIOS.map(r => r.id) };

  raiz.querySelectorAll('[data-f]').forEach(inp => {
    const f = inp.dataset.f;
    const filtro = f === 'perso' ? { perso: true } : { [f]: inp.value };
    const n = inp.closest('label')?.querySelector('[data-n]');
    if (n) n.textContent = Tienda.contar(filtro);
  });

  const params = new URLSearchParams(location.search);
  ['cat', 'uso', 'precio'].forEach(k => {
    estado[k] = (params.get(k) || '').split(',').map(s => s.trim()).filter(v => validos[k].includes(v));
  });
  estado.perso = params.get('perso') === '1';
  estado.q = (params.get('q') || '').slice(0, 60);
  estado.orden = ORDENES.some(o => o.id === params.get('orden')) ? params.get('orden') : 'destacados';

  const filtros = () => ({ cat: estado.cat, uso: estado.uso, precio: estado.precio, perso: estado.perso, q: estado.q.trim() });
  const hayFiltros = () => estado.cat.length || estado.uso.length || estado.precio.length || estado.perso || estado.q.trim();

  function syncControles() {
    raiz.querySelectorAll('[data-f]').forEach(inp => {
      const f = inp.dataset.f;
      inp.checked = f === 'perso' ? estado.perso : estado[f].includes(inp.value);
    });
    if (input) input.value = estado.q;
    if (orden) orden.value = estado.orden;
  }
  function escribirURL() {
    const u = new URL(location.href);
    ['cat', 'uso', 'precio'].forEach(k => { if (estado[k].length) u.searchParams.set(k, estado[k].join(',')); else u.searchParams.delete(k); });
    if (estado.perso) u.searchParams.set('perso', '1'); else u.searchParams.delete('perso');
    if (estado.q.trim()) u.searchParams.set('q', estado.q.trim()); else u.searchParams.delete('q');
    if (estado.orden !== 'destacados') u.searchParams.set('orden', estado.orden); else u.searchParams.delete('orden');
    u.searchParams.delete('buscar');
    window.history.replaceState(null, '', u);
  }
  function pintarEncabezado() {
    let nombre = 'Todo el catálogo';
    if (estado.cat.length === 1 && !estado.uso.length) nombre = catDe(estado.cat[0]).titulo;
    else if (estado.uso.length === 1 && !estado.cat.length) nombre = usoDe(estado.uso[0]).nombre;
    if (miga) miga.textContent = nombre;
    if (titulo) titulo.textContent = nombre === 'Todo el catálogo' ? 'Piezas en MDF e impresiones 3D' : nombre;
    document.querySelectorAll('.cats-menu a[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    if (estado.cat.length === 1 && !estado.uso.length) document.querySelector(`.cats-menu a[href$="?cat=${estado.cat[0]}"]`)?.setAttribute('aria-current', 'page');
    if (estado.uso.length === 1 && !estado.cat.length) document.querySelector(`.cats-menu a[href$="?uso=${estado.uso[0]}"]`)?.setAttribute('aria-current', 'page');
  }
  function pintarActivos() {
    if (!activos) return;
    const chips = [];
    estado.cat.forEach(v => chips.push(['cat', v, catDe(v).nombre]));
    estado.uso.forEach(v => chips.push(['uso', v, usoDe(v).nombre]));
    estado.precio.forEach(v => chips.push(['precio', v, PRECIOS.find(r => r.id === v)?.nombre || v]));
    if (estado.perso) chips.push(['perso', '1', 'Personalizables']);
    if (estado.q.trim()) chips.push(['q', '', `«${estado.q.trim()}»`]);
    activos.innerHTML = chips.map(([k, v, t]) => `<button type="button" class="chip-activo" data-quitar-f="${k}" data-v="${esc(v)}" aria-label="Quitar filtro ${esc(t)}">${esc(t)} ${ICO.cerrar}</button>`).join('');
    activos.hidden = !chips.length;
    const n = (estado.cat.length + estado.uso.length + estado.precio.length + (estado.perso ? 1 : 0));
    const badge = raiz.querySelector('[data-filtros-n]');
    if (badge) { badge.textContent = n; badge.hidden = !n; }
    raiz.querySelectorAll('[data-limpiar]').forEach(b => { b.disabled = !hayFiltros(); });
  }
  let cursor = null, mostrados = 0;
  const medidaHTML = span => `<li class="card-medida" style="grid-column:span ${span}"><div class="card-medida__in"><p class="card-medida__tit">¿Otra medida o un diseño propio?</p><p>Contanos la idea y la hacemos a medida, en MDF o en 3D.</p><a class="btn btn--cta" href="${wspLink('Hola Kimu! Quiero pedir una pieza a medida. Les cuento la idea:')}" target="_blank" rel="noopener">Pedila a medida</a></div></li>`;
  function rellenar() {
    grid.querySelector('.card-medida')?.remove();
    if (cursor || !mostrados) return;
    const cols = window.getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    const resto = mostrados % cols;
    if (resto) grid.insertAdjacentHTML('beforeend', medidaHTML(cols - resto));
  }
  let tr = 0;
  window.addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(rellenar, 150); }, { passive: true });
  function pintar(reiniciar) {
    if (reiniciar) { cursor = null; mostrados = 0; grid.innerHTML = ''; }
    const res = Tienda.consultar({ filtros: filtros(), orden: estado.orden, cursor, limite: POR_PAGINA });
    grid.querySelector('.card-medida')?.remove();
    grid.insertAdjacentHTML('beforeend', res.items.map(p => cardHTML(p)).join(''));
    mostrados += res.items.length;
    cursor = res.cursor;
    rellenar();
    const total = Tienda.contar(filtros());
    cuenta.textContent = total === 0 ? 'Sin piezas para mostrar' : `${total === 1 ? '1 pieza' : total + ' piezas'}${mostrados < total ? ` · mostrando ${mostrados}` : ''}`;
    vacio.hidden = total > 0;
    verMas.hidden = !cursor;
    if (reiniciar) { pintarEncabezado(); pintarActivos(); escribirURL(); }
    revelarNuevos(grid);
    refrescarST();
  }
  raiz.addEventListener('change', e => {
    const inp = e.target.closest('[data-f]');
    if (inp) {
      const f = inp.dataset.f;
      if (f === 'perso') estado.perso = inp.checked;
      else estado[f] = [...raiz.querySelectorAll(`[data-f="${f}"]:checked`)].map(x => x.value);
      pintar(true);
      return;
    }
    if (e.target === orden) { estado.orden = orden.value; pintar(true); }
  });
  let t = 0;
  input?.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { estado.q = input.value.slice(0, 60); pintar(true); }, 220);
  });
  form?.addEventListener('submit', e => { e.preventDefault(); clearTimeout(t); estado.q = input.value.slice(0, 60); pintar(true); input.blur(); });
  verMas?.addEventListener('click', () => pintar(false));
  raiz.addEventListener('click', e => {
    const q = e.target.closest('[data-quitar-f]');
    if (q) {
      const k = q.dataset.quitarF, v = q.dataset.v;
      if (k === 'perso') estado.perso = false;
      else if (k === 'q') estado.q = '';
      else estado[k] = estado[k].filter(x => x !== v);
      syncControles(); pintar(true);
      return;
    }
    if (e.target.closest('[data-limpiar]')) {
      estado.cat = []; estado.uso = []; estado.precio = []; estado.perso = false; estado.q = '';
      syncControles(); pintar(true);
      if (e.target.closest('[data-vacio]')) input?.focus();
    }
  });
  if (panel && btnFiltros) {
    const fondo = raiz.querySelector('[data-filtros-fondo]');
    const mq = window.matchMedia('(max-width: 960px)');
    const cerrar = () => {
      panel.classList.remove('open'); fondo?.classList.remove('open');
      btnFiltros.setAttribute('aria-expanded', 'false');
      if (mq.matches) panel.setAttribute('inert', '');
      document.body.classList.remove('no-scroll');
    };
    const abrir = () => {
      panel.removeAttribute('inert');
      panel.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
      panel.classList.add('open'); fondo?.classList.add('open');
      btnFiltros.setAttribute('aria-expanded', 'true');
      document.body.classList.add('no-scroll');
      panel.querySelector('button, input')?.focus();
    };
    btnFiltros.addEventListener('click', abrir);
    raiz.querySelectorAll('[data-cerrar-filtros]').forEach(b => b.addEventListener('click', () => { cerrar(); btnFiltros.focus(); }));
    fondo?.addEventListener('click', cerrar);
    panel.addEventListener('keydown', e => {
      if (!panel.classList.contains('open')) return;
      if (e.key === 'Escape') { cerrar(); btnFiltros.focus(); }
      if (e.key === 'Tab') atraparFoco(e, panel);
    });
    const sync = () => {
      if (mq.matches && !panel.classList.contains('open')) panel.setAttribute('inert', '');
      if (!mq.matches) { panel.removeAttribute('inert'); panel.classList.remove('open'); fondo?.classList.remove('open'); }
    };
    mq.addEventListener('change', sync);
    sync();
  }
  syncControles();
  pintar(true);
  if (params.get('buscar') === '1' && input) setTimeout(() => input.focus({ preventScroll: true }), 300);
}

function initBuscarHeader() {
  document.querySelectorAll('[data-buscar]').forEach(a => {
    a.addEventListener('click', e => {
      const input = document.querySelector('#q');
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
}

function initHeroMotion() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  if (reduceMotion || typeof gsap === 'undefined') { hero.classList.add('hero--listo'); return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => hero.classList.add('hero--listo') });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.06, duration: 1.7, clearProps: 'transform' }, 0);
  tl.from(hero.querySelectorAll('.hero-sello'), { scale: 0.92, opacity: 0, rotate: -8, duration: 1.1, clearProps: 'transform,opacity' }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.15, clearProps: 'filter' }, 0.2)
    .fromTo(hero.querySelectorAll('.h1-foto'), { clipPath: 'inset(0% 50% 0% 50% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: 1, stagger: 0.12, clearProps: 'clipPath' }, 0.5)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.pieza'), { y: 22, duration: 1.1, stagger: 0.08, clearProps: 'transform' }, 0.35)
    .from(hero.querySelectorAll('.hero-chip'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: 'transform,opacity' }, 0.75);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    const d = parseFloat(el.dataset.parallax) || 5;
    gsap.fromTo(el, { yPercent: d }, { yPercent: -d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  initModelBarScroll();
  initCuentas();
  initCatsMenu();
  initRail();
  initVistaPrevia();
  initCatalogo();
  initStepperDelegado();
  initAcciones();
  initCarrito();
  initQuickView();
  initFloats();
  initBuscarHeader();
  initReveals();
  initNav();
  initHeroMotion();
  initParallax();
  document.addEventListener('toggle', e => { if (e.target.matches?.('details')) refrescarST(); }, true);
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}
