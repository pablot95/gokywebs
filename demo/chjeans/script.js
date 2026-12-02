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

const WSP = '5493512727580';
const WSP_TEXTO = 'Hola Ch jeans! Vi la tienda online y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'jeans', nombre: 'Jeans', tipo: 'num' },
  { id: 'shorts', nombre: 'Shorts', tipo: 'num' },
  { id: 'pantalones', nombre: 'Pantalones', tipo: 'num' },
  { id: 'camperas', nombre: 'Camperas', tipo: 'letra' },
  { id: 'camisas', nombre: 'Camisas', tipo: 'letra' },
  { id: 'remeras', nombre: 'Remeras', tipo: 'letra' },
  { id: 'buzos', nombre: 'Buzos', tipo: 'letra' },
];
const LAVADOS = [
  { id: 'negro', nombre: 'Negro' },
  { id: 'oscuro', nombre: 'Índigo' },
  { id: 'medio', nombre: 'Azul medio' },
  { id: 'claro', nombre: 'Celeste' },
];
const TALLES = {
  num: ['36', '38', '40', '42', '44', '46', '48'],
  letra: ['S', 'M', 'L', 'XL', 'XXL'],
};
const PRECIOS = [
  { id: 'hasta-30', nombre: 'Hasta $30.000', min: 0, max: 30000 },
  { id: '30-50', nombre: '$30.000 a $50.000', min: 30000, max: 50000 },
  { id: 'mas-50', nombre: 'Más de $50.000', min: 50000, max: Infinity },
];
const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const PRODUCTOS = [
  {
    id: 'jean-recto', num: 1, nombre: 'Jean recto azul medio', cat: 'jeans', linea: 'denim', lavado: 'medio',
    calce: 'Recto', tela: 'Denim de algodón', precio: 54900, descuento: 0, destacado: true, nuevo: false,
    talles: { 36: 2, 38: 4, 40: 5, 42: 4, 44: 3, 46: 2, 48: 1 },
    img: 'p-jean-recto-cuadrada', foco: '52% 22%',
    desc: 'El jean de todos los días: tiro medio, calce recto de la cadera al ruedo y cinco bolsillos. Lavado azul medio, con botón y remaches de metal.',
    detalles: ['Tiro medio', 'Calce recto', 'Cinco bolsillos', 'Botón y remaches de metal'],
    claves: ['pantalon', 'denim', 'vaquero', 'azul'],
  },
  {
    id: 'campera-jean', num: 2, nombre: 'Campera de jean índigo', cat: 'camperas', linea: 'denim', lavado: 'oscuro',
    calce: 'Clásico', tela: 'Denim de algodón', precio: 79900, descuento: 0, destacado: true, nuevo: false,
    talles: { S: 2, M: 4, L: 3, XL: 2, XXL: 1 },
    img: 'p-campera-jean-cuadrada', foco: '50% 34%',
    desc: 'La campera de jean clásica: botones de metal, dos bolsillos con tapa al pecho y bolsillos a los costados. Lavado índigo, va con todo.',
    detalles: ['Botones de metal', 'Bolsillos con tapa', 'Puños con botón', 'Lavado índigo'],
    claves: ['abrigo', 'denim', 'chaqueta', 'azul'],
  },
  {
    id: 'remera-blanca', num: 3, nombre: 'Remera blanca básica', cat: 'remeras', linea: 'basicos', lavado: '',
    calce: 'Regular', tela: 'Algodón', precio: 18900, descuento: 0, destacado: true, nuevo: false,
    talles: { S: 6, M: 8, L: 7, XL: 4, XXL: 2 },
    img: 'p-remera-blanca', foco: '50% 16%',
    desc: 'Cuello redondo y manga corta. La base de cualquier look: sola, abajo de una camisa o con la campera de jean.',
    detalles: ['Cuello redondo', 'Manga corta', 'Algodón'],
    claves: ['remera', 'basica', 'blanca', 'algodon'],
  },
  {
    id: 'jean-negro', num: 4, nombre: 'Jean negro recto', cat: 'jeans', linea: 'denim', lavado: 'negro',
    calce: 'Recto', tela: 'Denim de algodón', precio: 56900, descuento: 0, destacado: true, nuevo: true,
    talles: { 36: 1, 38: 3, 40: 4, 42: 4, 44: 2, 46: 1, 48: 0 },
    img: 'p-jean-negro', foco: '30% 16%',
    desc: 'Negro profundo para usar de día o de noche. Tiro medio, calce recto y cinco bolsillos, con botón de metal.',
    detalles: ['Tiro medio', 'Calce recto', 'Cinco bolsillos', 'Lavado negro'],
    claves: ['pantalon', 'denim', 'vaquero', 'negro'],
  },
  {
    id: 'buzo-capucha', num: 5, nombre: 'Buzo con capucha azul marino', cat: 'buzos', linea: 'basicos', lavado: '',
    calce: 'Regular', tela: 'Frisa', precio: 52900, descuento: 0, destacado: true, nuevo: false,
    talles: { S: 2, M: 5, L: 4, XL: 3, XXL: 1 },
    img: 'p-buzo-capucha', foco: '50% 40%',
    desc: 'Frisa por dentro y capucha con cordón. Azul marino, para los días frescos con jean o con chino.',
    detalles: ['Capucha con cordón', 'Frisa por dentro', 'Azul marino'],
    claves: ['hoodie', 'canguro', 'abrigo', 'frisa', 'azul'],
  },
  {
    id: 'short-jean', num: 6, nombre: 'Short de jean celeste', cat: 'shorts', linea: 'denim', lavado: 'claro',
    calce: 'Recto', tela: 'Denim de algodón', precio: 36900, descuento: 10, destacado: true, nuevo: false,
    talles: { 36: 3, 38: 4, 40: 4, 42: 3, 44: 2, 46: 1 },
    img: 'p-short-jean', foco: '40% 22%',
    desc: 'Lavado celeste, tiro medio y cinco bolsillos. Para el calor, con una remera blanca o con la camisa de jean abierta.',
    detalles: ['Tiro medio', 'Cinco bolsillos', 'Lavado claro'],
    claves: ['bermuda', 'denim', 'verano', 'celeste'],
  },
  {
    id: 'camisa-jean', num: 7, nombre: 'Camisa de jean', cat: 'camisas', linea: 'denim', lavado: 'medio',
    calce: 'Regular', tela: 'Denim liviano', precio: 49900, descuento: 0, destacado: true, nuevo: true,
    talles: { S: 2, M: 3, L: 3, XL: 2, XXL: 0 },
    img: 'p-camisa-jean', foco: '62% 36%',
    desc: 'Manga larga, bolsillo al pecho y botones a la vista. Cerrada como camisa o abierta sobre una remera.',
    detalles: ['Manga larga', 'Bolsillo al pecho', 'Denim liviano'],
    claves: ['camisa', 'denim', 'manga larga', 'azul'],
  },
  {
    id: 'buzo-gris', num: 8, nombre: 'Buzo gris cuello redondo', cat: 'buzos', linea: 'basicos', lavado: '',
    calce: 'Regular', tela: 'Frisa', precio: 44900, descuento: 0, destacado: true, nuevo: false,
    talles: { S: 3, M: 4, L: 4, XL: 2, XXL: 2 },
    img: 'p-buzo-gris', foco: '50% 30%',
    desc: 'Gris melange, cuello redondo y puños con elástico. El buzo que combina con cualquier jean.',
    detalles: ['Cuello redondo', 'Puños con elástico', 'Gris melange'],
    claves: ['buzo', 'frisa', 'gris', 'abrigo'],
  },
  {
    id: 'chino-beige', num: 9, nombre: 'Pantalón chino beige', cat: 'pantalones', linea: 'basicos', lavado: '',
    calce: 'Recto', tela: 'Gabardina', precio: 47900, descuento: 0, destacado: false, nuevo: false,
    talles: { 38: 2, 40: 3, 42: 3, 44: 2, 46: 1, 48: 1 },
    img: 'p-chino-beige', foco: '30% 18%',
    desc: 'Gabardina beige, calce recto y bolsillos al costado. Para cuando querés algo más arreglado que un jean.',
    detalles: ['Calce recto', 'Gabardina', 'Bolsillos al costado'],
    claves: ['pantalon', 'chino', 'gabardina', 'beige'],
  },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const lavadoDe = id => LAVADOS.find(l => l.id === id) || null;
const tipoTalle = p => catDe(p.cat).tipo;
const listaTalles = p => TALLES[tipoTalle(p)].filter(t => Object.prototype.hasOwnProperty.call(p.talles, t));
const stockTalle = (p, t) => Math.max(0, Number(p?.talles?.[t]) || 0);
const stockTotal = p => listaTalles(p).reduce((s, t) => s + stockTalle(p, t), 0);
const rangoTalles = p => {
  const ts = listaTalles(p);
  return ts.length > 1 ? `Talles ${ts[0]} al ${ts[ts.length - 1]}` : `Talle ${ts[0] || '-'}`;
};
const metaDe = p => [catDe(p.cat).nombre, p.lavado ? lavadoDe(p.lavado)?.nombre : p.tela].filter(Boolean).join(' · ');
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return false;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.lavado ? lavadoDe(p.lavado)?.nombre : '', p.tela, p.calce, p.linea === 'denim' ? 'denim' : 'basicos', ...(p.detalles || []), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), lavado = lista(f.lavado), talle = lista(f.talle), precio = lista(f.precio);
    const excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (lavado.length && !lavado.includes(p.lavado)) return false;
    if (talle.length && !talle.some(t => stockTalle(p, t) > 0)) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.linea && p.linea !== f.linea) return false;
    if (f.destacado && !p.destacado) return false;
    if (excluir.includes(p.id)) return false;
    if (ids.length && !ids.includes(p.id)) return false;
    return true;
  }
  function coincideTexto(p, q) {
    const palabras = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
    const v = voces.get(p.id) || [];
    const empieza = w => v.some(x => x.startsWith(w));
    return palabras.every(w => empieza(w) || (w.length > 3 && w.endsWith('s') && empieza(w.slice(0, -1))) || (w.length > 4 && w.endsWith('es') && empieza(w.slice(0, -2))));
  }
  function comparador(orden) {
    const desempate = (a, b) => a.id.localeCompare(b.id);
    const agotado = p => (stockTotal(p) > 0 ? 0 : 1);
    switch (orden) {
      case 'precio-asc': return (a, b) => precioFinal(a) - precioFinal(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioFinal(b) - precioFinal(a) || desempate(a, b);
      case 'nombre': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
      default: return (a, b) => agotado(a) - agotado(b) || (a.num || 999) - (b.num || 999) || desempate(a, b);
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

const Cart = {
  KEY: 'chjeans_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(v) ? v.filter(i => i && getProducto(i.id) && i.talle && i.qty > 0) : [];
    } catch { return []; }
  },
  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    if (typeof document !== 'undefined' && document.dispatchEvent) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  clave: i => `${i.id}|${i.talle}`,
  add(producto, qty = 1, talle = '') {
    const p = producto && getProducto(producto.id);
    const max = p ? stockTalle(p, talle) : 0;
    if (!p || !max) return false;
    const items = this.get();
    const existente = items.find(i => i.id === p.id && i.talle === talle);
    if (existente) existente.qty = Math.min(existente.qty + qty, max);
    else items.push({ id: p.id, talle, qty: Math.min(Math.max(1, qty), max) });
    this.save(items);
    return true;
  },
  setQty(clave, qty) {
    const items = this.get();
    const it = items.find(i => this.clave(i) === clave);
    if (!it) return;
    const p = getProducto(it.id);
    it.qty = Math.max(1, Math.min(qty, stockTalle(p, it.talle) || 1));
    this.save(items);
  },
  remove(clave) { this.save(this.get().filter(i => this.clave(i) !== clave)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
};

const TalleGuardado = {
  KEY: 'chjeans_talle',
  get(tipo) {
    try { return (JSON.parse(localStorage.getItem(this.KEY)) || {})[tipo] || ''; } catch { return ''; }
  },
  set(tipo, talle) {
    let v;
    try { v = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch { v = {}; }
    v[tipo] = talle;
    try { localStorage.setItem(this.KEY, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
  },
};

const GUIA = {
  num: {
    medida: 'cintura', min: 64, max: 100, inicial: 80,
    filas: [['36', 70, 73], ['38', 74, 77], ['40', 78, 81], ['42', 82, 85], ['44', 86, 89], ['46', 90, 93], ['48', 94, 97]],
  },
  letra: {
    medida: 'pecho', min: 84, max: 126, inicial: 100,
    filas: [['S', 86, 93], ['M', 94, 101], ['L', 102, 109], ['XL', 110, 117], ['XXL', 118, 125]],
  },
};
function talleSugerido(tipo, cm, holgado = false) {
  const g = GUIA[tipo];
  if (!g) return null;
  let k = g.filas.findIndex(f => cm <= f[2]);
  if (k < 0) k = g.filas.length - 1;
  if (holgado && k < g.filas.length - 1) k++;
  const f = g.filas[k];
  return { talle: f[0], desde: f[1], hasta: f[2], fueraDeTabla: cm > g.filas[g.filas.length - 1][2] };
}

const ICO = {
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  basura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
  bolsa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const paginaCatalogo = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');
const paginaHome = () => (modelo() === '2' ? 'modelo-2.html' : './');

function badgesHTML(p) {
  const b = [];
  if (p.descuento > 0) b.push(`<span class="badge badge--off">-${p.descuento}%</span>`);
  else if (p.nuevo) b.push('<span class="badge badge--nuevo">Nuevo</span>');
  const total = stockTotal(p);
  if (total > 0 && total <= 6) b.push('<span class="badge badge--pocas">Últimas unidades</span>');
  return b.length ? `<span class="badges">${b.join('')}</span>` : '';
}
function precioHTML(p, cls = '') {
  const f = precioFinal(p);
  return `<p class="precio${cls}"><span class="precio__final">${formatearPrecio(f)}</span>${p.descuento > 0 ? `<s class="precio__antes">${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}
function talleSelectHTML(p) {
  const guardado = TalleGuardado.get(tipoTalle(p));
  const ops = listaTalles(p).map(t => {
    const st = stockTalle(p, t);
    return `<option value="${esc(t)}"${st ? '' : ' disabled'}${guardado === t && st ? ' selected' : ''}>${esc(t)}${st ? '' : ' (sin stock)'}</option>`;
  }).join('');
  return `<label class="talle-sel"><span class="sr-only">Talle de ${esc(p.nombre)}</span><select data-talle><option value="">Talle</option>${ops}</select></label>`;
}
function cardHTML(p, { anim = 'subir', tag = 'li', revelar = true } = {}) {
  const estados = {
    subir: 'data-animate="subir" style="opacity:0;transform:translateY(40px)"',
    der: 'data-animate="der" style="opacity:0;transform:translateX(56px)"',
  };
  const a = revelar ? (estados[anim] || estados.subir) : '';
  const agotado = stockTotal(p) === 0;
  const foto = `<button class="card__foto" type="button" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="${imgChica(p)}" alt="${esc(p.nombre)} sobre fondo gris" width="600" height="600" decoding="async">
      ${badgesHTML(p)}
    </button>`;
  if (modelo() === '2') {
    return `<${tag} class="card card--foto" ${a} data-id="${esc(p.id)}">
    ${foto}
    <div class="card__info">
      <p class="card__meta">${esc(metaDe(p))}</p>
      <h3 class="card__nombre">${esc(p.nombre)}</h3>
      <div class="card__pie">${precioHTML(p)}<button class="card__elegir" type="button" data-quick="${esc(p.id)}"${agotado ? ' disabled' : ''}><span class="card__elegir-txt">${agotado ? 'Sin stock' : 'Elegir talle'}</span>${ICO.mas}</button></div>
    </div>
  </${tag}>`;
  }
  return `<${tag} class="card card--etiqueta" ${a} data-id="${esc(p.id)}">
    ${foto}
    <div class="card__info">
      <p class="card__meta">${esc(metaDe(p))}</p>
      <h3 class="card__nombre"><button type="button" data-quick="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="card__talles">${esc(rangoTalles(p))}</p>
      <div class="card__fila">${precioHTML(p)}<button class="card__comprar" type="button" data-buy="${esc(p.id)}"${agotado ? ' disabled' : ''}>Comprar ahora</button></div>
      <div class="prod-actions">${talleSelectHTML(p)}<button class="btn btn--cta prod-add" type="button" data-add="${esc(p.id)}"${agotado ? ' disabled' : ''}><span class="solo-desk">Agregar</span><span class="solo-movil">Elegir talle</span></button></div>
    </div>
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
  const desktopMq = window.matchMedia('(min-width: 1080px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, button:not(.nav-close)')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  const syncInert = () => {
    if (desktopMq.matches) { nav.removeAttribute('inert'); close(); }
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initCatsMenu() {
  const cats = document.querySelector('.cats');
  if (!cats) return;
  const btn = cats.querySelector('.cats__btn');
  const panel = cats.querySelector('.cats__panel');
  if (!btn || !panel) return;
  const desktopMq = window.matchMedia('(min-width: 1080px) and (hover: hover)');
  let timer = 0;
  const abrir = () => { clearTimeout(timer); cats.classList.add('abierto'); btn.setAttribute('aria-expanded', 'true'); };
  const cerrar = () => { clearTimeout(timer); cats.classList.remove('abierto'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (cats.classList.contains('abierto') ? cerrar() : abrir()));
  cats.addEventListener('mouseenter', () => { if (desktopMq.matches) abrir(); });
  cats.addEventListener('mouseleave', () => { if (desktopMq.matches) { clearTimeout(timer); timer = setTimeout(cerrar, 120); } });
  cats.addEventListener('focusout', e => { if (desktopMq.matches && !cats.contains(e.relatedTarget)) cerrar(); });
  document.addEventListener('click', e => { if (desktopMq.matches && !cats.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cats.classList.contains('abierto')) { cerrar(); btn.focus(); }
  });
  const actual = ES_NAV ? new URLSearchParams(location.search).get('cat') : '';
  if (document.body.dataset.pagina === 'catalogo' && actual) {
    panel.querySelectorAll('a').forEach(a => {
      if (new URL(a.href, location.href).searchParams.get('cat') === actual) a.setAttribute('aria-current', 'page');
    });
  }
}

function initRailDrag(vp) {
  let down = false, moved = false, x0 = 0, s0 = 0, pid = 0, matar = false;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('select, input, label')) return;
    down = true; moved = false; x0 = e.clientX; s0 = vp.scrollLeft; pid = e.pointerId;
  });
  vp.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      vp.classList.add('dragging');
      try { vp.setPointerCapture?.(pid); } catch { /* sin capture igual arrastra */ }
    }
    if (moved) vp.scrollLeft = s0 - dx;
  });
  const fin = () => {
    if (!down) return;
    down = false;
    try { vp.releasePointerCapture?.(pid); } catch { /* ya liberado */ }
    if (moved) { matar = true; setTimeout(() => { matar = false; }, 60); }
    vp.classList.remove('dragging');
  };
  vp.addEventListener('pointerup', fin);
  vp.addEventListener('pointercancel', fin);
  vp.addEventListener('lostpointercapture', fin);
  vp.addEventListener('click', e => { if (matar) { e.preventDefault(); e.stopPropagation(); matar = false; } }, true);
}

function initHomeProductos() {
  const cont = document.querySelector('[data-home-productos]');
  if (!cont) return;
  const lim = Math.min(parseInt(cont.dataset.limite, 10) || 8, 8);
  const vista = cont.dataset.vista || 'grid';
  const res = Tienda.consultar({ filtros: { destacado: true }, limite: lim });
  cont.innerHTML = res.items.map(p => cardHTML(p, { anim: vista === 'rail' ? 'der' : 'subir' })).join('');
  if (vista !== 'rail') return;
  const vp = cont.closest('.rail__vp');
  if (!vp) return;
  initRailDrag(vp);
  const prev = document.querySelector('[data-rail-prev]');
  const next = document.querySelector('[data-rail-next]');
  const paso = () => (cont.querySelector('.card')?.getBoundingClientRect().width || 300) + 20;
  const sync = () => {
    const inicio = parseFloat(window.getComputedStyle(cont).paddingInlineStart) || 0;
    if (prev) prev.disabled = vp.scrollLeft <= inicio + 2;
    if (next) next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
  };
  prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  vp.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

function atraparFoco(e, cont) {
  if (e.key !== 'Tab' || !cont) return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null || el === document.activeElement);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  const d = Drawer.el;
  if (!d) return;
  cerrarQV(false);
  Drawer.foco = origen || document.activeElement;
  renderCarrito();
  d.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('open')));
  setTimeout(() => d.querySelector('[data-close-cart]')?.focus(), 60);
}
function cerrarCarrito() {
  const d = Drawer.el;
  if (!d || d.hidden) return;
  d.classList.remove('open');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { d.hidden = true; }, reduceMotion ? 0 : 360);
  Drawer.foco?.focus?.();
}
function pedidoWsp() {
  const items = Cart.get();
  if (!items.length) return wspLink();
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${p.nombre}, talle ${i.talle} x ${i.qty} (${formatearPrecio(precioFinal(p) * i.qty)})`;
  });
  return wspLink(`Hola Ch jeans! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`);
}
function renderCarrito() {
  const d = Drawer.el;
  if (!d) return;
  const items = Cart.get();
  const lista = d.querySelector('[data-cart-lines]');
  const vacio = d.querySelector('[data-cart-empty]');
  const pie = d.querySelector('[data-cart-foot]');
  vacio.hidden = items.length > 0;
  pie.hidden = items.length === 0;
  lista.hidden = items.length === 0;
  lista.innerHTML = items.map((i, k) => {
    const p = getProducto(i.id);
    const clave = Cart.clave(i);
    const max = stockTalle(p, i.talle);
    return `<li class="linea" style="--k:${k}">
      <img src="${imgChica(p)}" alt="" width="600" height="600">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__talle">Talle ${esc(i.talle)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="linea__fila">
          <div class="stepper" data-linea="${esc(clave)}">
            <button type="button" data-paso="-1" aria-label="Restar una unidad"${i.qty <= 1 ? ' disabled' : ''}>${ICO.menos}</button>
            <output>${i.qty}</output>
            <button type="button" data-paso="1" aria-label="Sumar una unidad"${i.qty >= max ? ' disabled' : ''}>${ICO.mas}</button>
          </div>
          <p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p>
        </div>
      </div>
      <button class="linea__quitar" type="button" data-quitar="${esc(clave)}" aria-label="Quitar ${esc(p.nombre)} talle ${esc(i.talle)}">${ICO.basura}</button>
    </li>`;
  }).join('');
  d.querySelector('[data-cart-total]').textContent = formatearPrecio(Cart.total());
  const n = Cart.count();
  d.querySelector('[data-cart-cuenta]').textContent = n === 1 ? '1 prenda' : `${n} prendas`;
  const w = d.querySelector('[data-cart-wsp]');
  if (w) w.href = pedidoWsp();
}
function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n;
    b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}
function initCarrito() {
  Drawer.el = document.getElementById('carrito');
  if (!Drawer.el) return;
  Drawer.panel = Drawer.el.querySelector('.drawer__panel');
  document.querySelectorAll('[data-open-cart]').forEach(b => b.addEventListener('click', () => abrirCarrito(b)));
  Drawer.el.addEventListener('click', e => {
    if (e.target === Drawer.el || e.target.closest('[data-close-cart]')) { cerrarCarrito(); return; }
    const paso = e.target.closest('[data-paso]');
    const st = paso?.closest('[data-linea]');
    if (paso && st) {
      const it = Cart.get().find(i => Cart.clave(i) === st.dataset.linea);
      if (it) Cart.setQty(st.dataset.linea, it.qty + Number(paso.dataset.paso));
      return;
    }
    const q = e.target.closest('[data-quitar]');
    if (q) { Cart.remove(q.dataset.quitar); showToast('Listo, la sacamos del carrito.'); return; }
    if (e.target.closest('[data-checkout]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  Drawer.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { cerrarCarrito(); return; }
    atraparFoco(e, Drawer.panel);
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function avisarTalle(sel) {
  if (!sel) return;
  sel.setAttribute('aria-invalid', 'true');
  sel.closest('.talle-sel')?.classList.add('falta');
  sel.focus();
  setTimeout(() => { sel.removeAttribute('aria-invalid'); sel.closest('.talle-sel')?.classList.remove('falta'); }, 2200);
}
function agregar(id, qty, talle, { comprar = false, boton = null } = {}) {
  const p = getProducto(id);
  if (!p) return false;
  if (!talle) { showToast('Elegí un talle para sumarla al carrito.'); return false; }
  if (!stockTalle(p, talle)) { showToast(`No nos queda talle ${talle} de esta prenda.`); return false; }
  const ok = Cart.add(p, qty, talle);
  if (!ok) return false;
  TalleGuardado.set(tipoTalle(p), talle);
  if (boton) { boton.classList.remove('ok'); void boton.offsetWidth; boton.classList.add('ok'); }
  if (comprar) abrirCarrito(boton);
  else showToast(`Sumaste ${p.nombre}, talle ${talle}.`);
  return true;
}
function initAcciones() {
  document.addEventListener('click', e => {
    const quick = e.target.closest('[data-quick]');
    if (quick && !quick.closest('#vista')) { abrirQV(quick.dataset.quick, quick); return; }
    const add = e.target.closest('[data-add], [data-buy]');
    if (add && !add.closest('#vista')) {
      const card = add.closest('.card');
      const id = add.dataset.add || add.dataset.buy;
      const sel = card?.querySelector('[data-talle]');
      if (!sel || !sel.offsetParent) { abrirQV(id, add); return; }
      if (!sel.value) { avisarTalle(sel); showToast('Elegí un talle para sumarla al carrito.'); return; }
      agregar(id, 1, sel.value, { comprar: !!add.dataset.buy, boton: add });
    }
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const tipo = tipoTalle(p);
  const guardado = TalleGuardado.get(tipo);
  const elegido = stockTalle(p, guardado) ? guardado : '';
  const talles = listaTalles(p).map(t => {
    const st = stockTalle(p, t);
    return `<label class="talle-op${st ? '' : ' sin'}"><input type="radio" name="qv-talle" value="${esc(t)}"${st ? '' : ' disabled'}${elegido === t ? ' checked' : ''}><span>${esc(t)}</span>${st && st <= 2 ? '<small>últimas</small>' : ''}</label>`;
  }).join('');
  const relacionados = Tienda.consultar({ filtros: { linea: p.linea, excluir: [p.id] }, limite: 3 }).items;
  const guia = `${paginaHome()}#talles`;
  const agotado = stockTotal(p) === 0;
  return `<div class="qv__galeria">
      <figure class="qv__foto" style="--foco:${esc(p.foco)}"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1024" height="1024" data-qv-img></figure>
      <div class="qv__vistas" role="group" aria-label="Vistas de la prenda">
        <button type="button" class="qv__vista activa" data-vista="entera" aria-pressed="true"><span class="qv__mini"><img src="${imgChica(p)}" alt="" width="600" height="600"></span><span>Prenda</span></button>
        <button type="button" class="qv__vista" data-vista="detalle" aria-pressed="false" style="--foco:${esc(p.foco)}"><span class="qv__mini"><img src="${imgChica(p)}" alt="" width="600" height="600"></span><span>Detalle</span></button>
      </div>
    </div>
    <div class="qv__info">
      <p class="qv__meta">${esc(metaDe(p))}</p>
      <h2 class="qv__nombre">${esc(p.nombre)}</h2>
      ${precioHTML(p, ' precio--grande')}
      <p class="qv__desc">${esc(p.desc)}</p>
      <ul class="qv__detalles">${p.detalles.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      <fieldset class="qv__talles">
        <legend>Talle <a href="${guia}" data-cerrar-qv>Guía de talles</a></legend>
        <div class="talle-ops">${talles}</div>
      </fieldset>
      <div class="qv__acciones">
        <div class="stepper" data-qv-stepper>
          <button type="button" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
          <output data-qv-qty>1</output>
          <button type="button" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
        </div>
        <button class="btn btn--cta" type="button" data-qv-add${agotado ? ' disabled' : ''}>Agregar al carrito</button>
      </div>
      <button class="btn btn--linea btn--ancho" type="button" data-qv-buy${agotado ? ' disabled' : ''}>Comprar ahora</button>
      <a class="qv__wsp" href="${wspLink(`Hola Ch jeans! Quiero consultar por ${p.nombre}.`)}" target="_blank" rel="noopener" data-qv-wsp>${ICO.wsp}<span>Consultar esta prenda por WhatsApp</span></a>
      ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También va con esto</p><ul>${relacionados.map(r => `<li><button type="button" data-qv-otro="${esc(r.id)}"><img src="${imgChica(r)}" alt="" width="600" height="600"><span>${esc(r.nombre)}</span><b>${formatearPrecio(precioFinal(r))}</b></button></li>`).join('')}</ul></div>` : ''}
    </div>`;
}
function qvTalle() { return QV.cont?.querySelector('input[name="qv-talle"]:checked')?.value || ''; }
function qvSyncWsp() {
  const p = getProducto(QV.id);
  const a = QV.cont?.querySelector('[data-qv-wsp]');
  if (!p || !a) return;
  const t = qvTalle();
  a.href = wspLink(`Hola Ch jeans! Quiero consultar por ${p.nombre}${t ? `, talle ${t}` : ''}.`);
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  const yaAbierto = !QV.el.hidden;
  if (!yaAbierto) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
  QV.panel.scrollTop = 0;
  if (!yaAbierto) {
    QV.el.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('open')));
  }
  setTimeout(() => QV.el.querySelector('[data-close-qv]')?.focus(), 60);
  if (url && document.body.dataset.pagina === 'catalogo') {
    const u = new URL(location.href);
    u.searchParams.set('producto', id);
    window.history.replaceState(null, '', u);
  }
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove('open');
  setTimeout(() => { QV.el.hidden = true; QV.cont.innerHTML = ''; }, reduceMotion ? 0 : 320);
  if (Drawer.el?.hidden !== false) document.body.classList.remove('no-scroll');
  if (document.body.dataset.pagina === 'catalogo') {
    const u = new URL(location.href);
    if (u.searchParams.has('producto')) { u.searchParams.delete('producto'); window.history.replaceState(null, '', u); }
  }
  if (devolver) QV.foco?.focus?.();
}
function initQuickView() {
  QV.el = document.getElementById('vista');
  if (!QV.el) return;
  QV.panel = QV.el.querySelector('.qv__panel');
  QV.cont = QV.el.querySelector('[data-qv-body]');
  QV.el.addEventListener('click', e => {
    if (e.target === QV.el || e.target.closest('[data-close-qv]')) { cerrarQV(); return; }
    if (e.target.closest('[data-cerrar-qv]')) { cerrarQV(false); return; }
    const vista = e.target.closest('[data-vista]');
    if (vista) {
      QV.cont.querySelectorAll('[data-vista]').forEach(b => { const on = b === vista; b.classList.toggle('activa', on); b.setAttribute('aria-pressed', String(on)); });
      QV.cont.querySelector('.qv__foto')?.classList.toggle('detalle', vista.dataset.vista === 'detalle');
      return;
    }
    const paso = e.target.closest('[data-qv-stepper] [data-paso]');
    if (paso) {
      const out = QV.cont.querySelector('[data-qv-qty]');
      const p = getProducto(QV.id);
      const max = stockTalle(p, qvTalle()) || 10;
      out.textContent = Math.max(1, Math.min(max, (parseInt(out.textContent, 10) || 1) + Number(paso.dataset.paso)));
      return;
    }
    const otro = e.target.closest('[data-qv-otro]');
    if (otro) { abrirQV(otro.dataset.qvOtro, null); return; }
    const add = e.target.closest('[data-qv-add], [data-qv-buy]');
    if (add) {
      const t = qvTalle();
      if (!t) {
        const fs = QV.cont.querySelector('.qv__talles');
        fs?.classList.remove('falta'); void fs?.offsetWidth; fs?.classList.add('falta');
        QV.cont.querySelector('input[name="qv-talle"]:not([disabled])')?.focus();
        showToast('Elegí un talle para sumarla al carrito.');
        return;
      }
      const qty = parseInt(QV.cont.querySelector('[data-qv-qty]')?.textContent, 10) || 1;
      const comprar = add.hasAttribute('data-qv-buy');
      if (agregar(QV.id, qty, t, { comprar, boton: add }) && !comprar) cerrarQV();
    }
  });
  QV.el.addEventListener('change', e => {
    if (e.target.name === 'qv-talle') {
      QV.cont.querySelector('.qv__talles')?.classList.remove('falta');
      const out = QV.cont.querySelector('[data-qv-qty]');
      const max = stockTalle(getProducto(QV.id), e.target.value);
      if (out && max) out.textContent = Math.min(parseInt(out.textContent, 10) || 1, max);
      qvSyncWsp();
    }
  });
  QV.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { cerrarQV(); return; }
    atraparFoco(e, QV.panel);
  });
  if (document.body.dataset.pagina === 'catalogo') {
    const pid = new URLSearchParams(location.search).get('producto');
    if (pid && getProducto(pid)) setTimeout(() => abrirQV(pid, null, { url: false }), 350);
  }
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
  const raiz = document.getElementById('catalogo');
  if (!raiz) return;
  const grid = document.getElementById('catGrid');
  const verMas = document.getElementById('catVerMas');
  const vacio = document.getElementById('catVacio');
  const form = document.getElementById('catFiltros');
  const buscar = document.getElementById('catBuscar');
  const orden = document.getElementById('catOrden');
  const contador = raiz.querySelector('[data-cat-contador]');
  const activos = document.getElementById('catActivos');
  const titulo = document.querySelector('[data-cat-titulo]');
  const miga = document.querySelector('[data-cat-miga]');
  const btnFiltros = document.getElementById('catFiltrosBtn');
  const panel = document.getElementById('catFiltrosPanel');
  const POR_PAGINA = 16;
  const GRUPOS = {
    cat: CATEGORIAS.map(c => c.id),
    lavado: LAVADOS.map(l => l.id),
    talle: [...TALLES.num, ...TALLES.letra],
    precio: PRECIOS.map(p => p.id),
  };
  const params = new URLSearchParams(location.search);
  const leer = k => (params.get(k) || '').split(',').map(s => s.trim()).filter(v => GRUPOS[k].includes(v));
  const estado = {
    cat: leer('cat'), lavado: leer('lavado'), talle: leer('talle'), precio: leer('precio'),
    q: (params.get('q') || '').slice(0, 60),
    orden: ORDENES.some(o => o.id === params.get('orden')) ? params.get('orden') : 'destacados',
  };
  const filtros = () => ({ cat: estado.cat, lavado: estado.lavado, talle: estado.talle, precio: estado.precio, q: estado.q });

  function syncControles() {
    form?.querySelectorAll('input[data-f]').forEach(i => { i.checked = (estado[i.dataset.f] || []).includes(i.value); });
    if (buscar) buscar.value = estado.q;
    if (orden) orden.value = estado.orden;
  }
  function escribirURL() {
    const u = new URL(location.href);
    ['cat', 'lavado', 'talle', 'precio'].forEach(k => { if (estado[k].length) u.searchParams.set(k, estado[k].join(',')); else u.searchParams.delete(k); });
    if (estado.q) u.searchParams.set('q', estado.q); else u.searchParams.delete('q');
    if (estado.orden !== 'destacados') u.searchParams.set('orden', estado.orden); else u.searchParams.delete('orden');
    window.history.replaceState(null, '', u);
  }
  function pintarEncabezado() {
    const uno = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    if (titulo) titulo.textContent = uno ? uno.nombre : 'Tienda';
    if (miga) {
      miga.textContent = uno ? uno.nombre : 'Todas las prendas';
    }
    document.title = uno ? `${uno.nombre} — Tienda Ch jeans` : 'Tienda Ch jeans — Jeans, camperas, camisas y básicos';
  }
  function pintarActivos() {
    if (!activos) return;
    const chips = [];
    estado.cat.forEach(v => chips.push(['cat', v, catDe(v).nombre]));
    estado.lavado.forEach(v => chips.push(['lavado', v, `Lavado ${lavadoDe(v)?.nombre}`]));
    estado.talle.forEach(v => chips.push(['talle', v, `Talle ${v}`]));
    estado.precio.forEach(v => chips.push(['precio', v, PRECIOS.find(p => p.id === v)?.nombre]));
    if (estado.q) chips.push(['q', estado.q, `"${estado.q}"`]);
    activos.innerHTML = chips.map(([k, v, t]) => `<li><button type="button" class="chip-activo" data-quitar-f="${esc(k)}" data-v="${esc(v)}" aria-label="Quitar filtro ${esc(t)}">${esc(t)}${ICO.x}</button></li>`).join('')
      + (chips.length ? '<li><button type="button" class="limpiar" data-limpiar>Limpiar filtros</button></li>' : '');
    activos.hidden = !chips.length;
  }
  let cursor = null;
  let mostrados = 0;
  function pintar(reiniciar) {
    if (reiniciar) { cursor = null; mostrados = 0; grid.innerHTML = ''; }
    const res = Tienda.consultar({ filtros: filtros(), orden: estado.orden, cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', res.items.map(p => cardHTML(p)).join(''));
    mostrados += res.items.length;
    cursor = res.cursor;
    const total = Tienda.contar(filtros());
    if (contador) contador.textContent = total === 1 ? '1 prenda' : `${total} prendas`;
    document.querySelectorAll('[data-cat-ver]').forEach(b => { b.textContent = total === 1 ? 'Ver 1 prenda' : `Ver ${total} prendas`; });
    verMas.hidden = !cursor;
    vacio.hidden = mostrados > 0;
    grid.hidden = mostrados === 0;
    revelarNuevos(grid);
    refrescarST();
  }
  function aplicar() {
    escribirURL();
    pintarEncabezado();
    pintarActivos();
    pintar(true);
  }
  form?.addEventListener('change', e => {
    const i = e.target.closest('input[data-f]');
    if (!i) return;
    const k = i.dataset.f;
    estado[k] = [...form.querySelectorAll(`input[data-f="${k}"]:checked`)].map(x => x.value);
    aplicar();
  });
  let tBuscar = 0;
  buscar?.addEventListener('input', () => {
    clearTimeout(tBuscar);
    tBuscar = setTimeout(() => { estado.q = buscar.value.trim().slice(0, 60); aplicar(); }, 220);
  });
  buscar?.closest('form')?.addEventListener('submit', e => { e.preventDefault(); estado.q = buscar.value.trim().slice(0, 60); aplicar(); });
  orden?.addEventListener('change', () => { estado.orden = orden.value; aplicar(); });
  verMas?.addEventListener('click', () => pintar(false));
  const limpiar = () => {
    estado.cat = []; estado.lavado = []; estado.talle = []; estado.precio = []; estado.q = '';
    syncControles();
    aplicar();
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-limpiar]')) { limpiar(); return; }
    const q = e.target.closest('[data-quitar-f]');
    if (q) {
      const k = q.dataset.quitarF;
      if (k === 'q') estado.q = '';
      else estado[k] = estado[k].filter(v => v !== q.dataset.v);
      syncControles();
      aplicar();
    }
  });
  if (btnFiltros && panel) {
    const mq = window.matchMedia('(max-width: 900px)');
    const bd = document.createElement('div');
    bd.className = 'filtros-backdrop';
    panel.parentNode.insertBefore(bd, panel);
    const abrir = () => { panel.classList.add('abierto'); bd.classList.add('abierto'); btnFiltros.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll'); panel.removeAttribute('inert'); setTimeout(() => panel.querySelector('button, input')?.focus(), 60); };
    const cerrar = (devolver = true) => { panel.classList.remove('abierto'); bd.classList.remove('abierto'); btnFiltros.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll'); if (mq.matches) panel.setAttribute('inert', ''); if (devolver) btnFiltros.focus(); };
    btnFiltros.addEventListener('click', () => (panel.classList.contains('abierto') ? cerrar() : abrir()));
    bd.addEventListener('click', () => cerrar());
    panel.querySelectorAll('[data-cerrar-filtros]').forEach(b => b.addEventListener('click', () => cerrar()));
    panel.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('abierto')) cerrar(); if (mq.matches) atraparFoco(e, panel); });
    const sync = () => { if (mq.matches) { if (!panel.classList.contains('abierto')) panel.setAttribute('inert', ''); } else { panel.removeAttribute('inert'); if (panel.classList.contains('abierto')) cerrar(false); } };
    mq.addEventListener('change', sync);
    sync();
  }
  syncControles();
  pintarEncabezado();
  pintarActivos();
  pintar(true);
  if (params.has('q') && buscar) setTimeout(() => buscar.focus({ preventScroll: true }), 120);
}

function initGuiaTalles() {
  const g = document.querySelector('[data-guia]');
  if (!g) return;
  const rango = g.querySelector('#guiaMedida');
  const cm = g.querySelector('[data-guia-cm]');
  const que = g.querySelectorAll('[data-guia-que]');
  const talle = g.querySelector('[data-guia-talle]');
  const desde = g.querySelector('[data-guia-rango]');
  const hay = g.querySelector('[data-guia-hay]');
  const link = g.querySelector('[data-guia-link]');
  const tabs = [...g.querySelectorAll('[data-guia-tab]')];
  let tipo = 'num';
  const valores = { num: GUIA.num.inicial, letra: GUIA.letra.inicial };
  const holgado = () => g.querySelector('input[name="guia-calce"]:checked')?.value === 'holgado';
  function pintar(guardar = false) {
    const def = GUIA[tipo];
    const v = Number(rango.value);
    valores[tipo] = v;
    cm.textContent = `${v} cm`;
    rango.setAttribute('aria-valuetext', `${v} centímetros de ${def.medida}`);
    const r = talleSugerido(tipo, v, holgado());
    talle.textContent = r.talle;
    desde.textContent = r.fueraDeTabla ? `Tu medida pasa la tabla: escribinos y vemos la prenda justa.` : `Para ${def.medida} de ${r.desde} a ${r.hasta} cm${holgado() ? ', un talle más holgado' : ''}.`;
    const n = Tienda.contar({ talle: [r.talle], cat: CATEGORIAS.filter(c => c.tipo === tipo).map(c => c.id) });
    hay.textContent = n === 1 ? 'Hay 1 prenda en tu talle.' : `Hay ${n} prendas en tu talle.`;
    link.href = `${paginaCatalogo()}?talle=${encodeURIComponent(r.talle)}`;
    link.querySelector('span').textContent = `Ver prendas en talle ${r.talle}`;
    g.querySelectorAll('[data-fila]').forEach(f => f.classList.toggle('activa', f.dataset.fila === r.talle && f.closest('[data-tabla]')?.dataset.tabla === tipo));
    if (guardar) TalleGuardado.set(tipo, r.talle);
  }
  function cambiar(t) {
    tipo = t;
    const def = GUIA[t];
    tabs.forEach(b => { const on = b.dataset.guiaTab === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    g.querySelectorAll('[data-tabla]').forEach(tb => { tb.hidden = tb.dataset.tabla !== t; });
    que.forEach(q => { q.textContent = def.medida; });
    rango.min = def.min; rango.max = def.max; rango.value = valores[t];
    g.dataset.tipo = t;
    pintar();
    refrescarST();
  }
  tabs.forEach((b, k) => {
    b.addEventListener('click', () => cambiar(b.dataset.guiaTab));
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const otro = tabs[(k + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      otro.focus(); cambiar(otro.dataset.guiaTab);
    });
  });
  rango.addEventListener('input', () => pintar(true));
  g.querySelectorAll('input[name="guia-calce"]').forEach(r => r.addEventListener('change', () => pintar(true)));
  cambiar('num');
}

function initFicha() {
  const ficha = document.querySelector('[data-ficha]');
  if (!ficha) return;
  const puntos = [...ficha.querySelectorAll('.ficha__punto')];
  ficha.querySelectorAll('.ficha__nota').forEach(n => {
    const on = v => puntos.forEach(p => p.classList.toggle('activo', v && p.dataset.punto === n.dataset.punto));
    n.addEventListener('mouseenter', () => on(true));
    n.addEventListener('mouseleave', () => on(false));
    n.addEventListener('focusin', () => on(true));
    n.addEventListener('focusout', () => on(false));
  });
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8, clearProps: 'transform' }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter,transform,opacity' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead, .hero-pista'), { y: 26, opacity: 0, duration: 1, stagger: 0.3, clearProps: 'transform,opacity' }, 0.45)
    .from(hero.querySelectorAll('.hero-ctas > *'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6);
  const pila = [...hero.querySelectorAll('.pila__item')].reverse();
  if (pila.length) tl.from(pila, { y: -46, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.35);
  tl.from(hero.querySelectorAll('.hero-chips > li'), { y: 14, opacity: 0, duration: 0.7, stagger: 0.05, clearProps: 'transform,opacity' }, 0.75)
    .from(hero.querySelectorAll('.ficha__nota'), { x: 28, opacity: 0, duration: 0.9, stagger: 0.09, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.ficha__punto'), { scale: 0.92, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: 'transform,opacity' }, 0.8)
    .from(hero.querySelectorAll('.sello-wrap, .hero-badge'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.9);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    const d = parseFloat(el.dataset.parallax) || 4;
    gsap.fromTo(el, { yPercent: d }, { yPercent: -d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initModelBarScroll();
  initHomeProductos();
  initCatalogo();
  initReveals();
  initNav();
  initCatsMenu();
  initCarrito();
  initQuickView();
  initAcciones();
  initFloats();
  initGuiaTalles();
  initFicha();
  initHeroMotion();
  initParallax();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}
