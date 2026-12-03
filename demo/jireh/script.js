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

const WSP = '5492616226753';
const WSP_TEXTO = 'Hola Jireh! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'mujer', nombre: 'Ropa de mujer', corto: 'Mujer', bajada: 'Blusas, sweaters, pantalones y vestidos' },
  { id: 'escolar', nombre: 'Conjuntos escolares', corto: 'Escolar', bajada: 'Gimnasia, chombas y educación física' },
  { id: 'lenceria', nombre: 'Lencería', corto: 'Lencería', bajada: 'Conjuntos de satén y de algodón' },
];

const TALLES = {
  letras: ['S', 'M', 'L', 'XL', 'XXL'],
  escolar: ['4', '6', '8', '10', '12', '14', '16'],
  corpino: ['85', '90', '95', '100'],
};
const TODOS_LOS_TALLES = [...TALLES.letras, ...TALLES.escolar, ...TALLES.corpino];

const NOTAS_TALLE = {
  letras: 'Si dudás entre dos talles, escribinos y te pasamos las medidas de la prenda.',
  escolar: 'El talle escolar va con la edad: si está entre dos, elegí el más grande.',
  corpino: 'El talle del corpiño es el de siempre. Si dudás, escribinos y te ayudamos.',
};

const PRECIOS = [
  { id: 'hasta-20', nombre: 'Hasta $20.000', min: 0, max: 20000 },
  { id: '20-35', nombre: '$20.000 a $35.000', min: 20000, max: 35000 },
  { id: 'mas-35', nombre: 'Más de $35.000', min: 35000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const PRODUCTOS = [
  {
    id: 'conjunto-saten', num: 1, nombre: 'Conjunto de satén negro con aro', cat: 'lenceria', sistema: 'corpino',
    precio: 21900, descuento: 0, talles: { 85: 2, 90: 4, 95: 3, 100: 2 }, color: 'Negro', img: 'p-conjunto-saten',
    desc: 'Corpiño con aro y taza soft de satén negro, breteles regulables y moño al centro, con bombacha al tono terminada en puntilla.',
    detalles: ['Corpiño con aro y taza soft', 'Breteles regulables', 'Bombacha al tono con puntilla'],
    claves: ['corpino', 'bombacha', 'conjunto', 'saten', 'aro', 'lenceria', 'ropa interior', 'negro', 'brasier', 'sosten'],
  },
  {
    id: 'sweater-rosa', num: 2, nombre: 'Sweater de punto rosa viejo', cat: 'mujer', sistema: 'letras',
    precio: 34500, descuento: 10, talles: { S: 2, M: 4, L: 4, XL: 3, XXL: 1 }, color: 'Rosa viejo', img: 'p-sweater-rosa',
    desc: 'Sweater de punto suave con cuello redondo, puños y cintura con elástico. Abriga sin pesar y va con todo.',
    detalles: ['Punto suave', 'Cuello redondo', 'Puños y cintura con elástico'],
    claves: ['sweater', 'sueter', 'pullover', 'tejido', 'punto', 'rosa', 'abrigo', 'invierno'],
  },
  {
    id: 'chomba-escolar', num: 3, nombre: 'Chomba escolar blanca con cuello azul', cat: 'escolar', sistema: 'escolar',
    precio: 16900, descuento: 0, talles: { 4: 4, 6: 5, 8: 6, 10: 6, 12: 4, 14: 3, 16: 2 }, color: 'Blanca y azul marino', img: 'p-chomba-escolar',
    desc: 'Chomba de piqué blanca con cuello y puños azul marino y dos botones. Para todos los días del colegio.',
    detalles: ['Piqué de algodón', 'Cuello y puños azul marino', 'Dos botones'],
    claves: ['chomba', 'polo', 'remera', 'colegio', 'escuela', 'uniforme', 'blanca', 'cuello'],
  },
  {
    id: 'vestido-azul', num: 4, nombre: 'Vestido largo azul con escote cruzado', cat: 'mujer', sistema: 'letras',
    precio: 42900, descuento: 0, talles: { S: 2, M: 3, L: 2, XL: 1 }, color: 'Azul marino', img: 'p-vestido-azul',
    desc: 'Vestido largo de tela fluida con escote cruzado, mangas cortas con vuelo y cintura fruncida con elástico.',
    detalles: ['Tela fluida', 'Escote cruzado', 'Cintura con elástico'],
    claves: ['vestido', 'largo', 'azul', 'escote', 'fiesta', 'verano'],
  },
  {
    id: 'conjunto-algodon', num: 5, nombre: 'Camiseta y bombacha de algodón nude', cat: 'lenceria', sistema: 'letras',
    precio: 14900, descuento: 0, talles: { S: 3, M: 5, L: 4, XL: 2 }, color: 'Nude', img: 'p-conjunto-algodon',
    desc: 'Camiseta de breteles finos y bombacha clásica de algodón suave, en color nude. Para usar todos los días.',
    detalles: ['Algodón suave', 'Breteles finos', 'Bombacha clásica'],
    claves: ['camiseta', 'bombacha', 'algodon', 'conjunto', 'lenceria', 'ropa interior', 'nude', 'musculosa'],
  },
  {
    id: 'pantalon-vestir', num: 6, nombre: 'Pantalón de vestir recto negro', cat: 'mujer', sistema: 'letras',
    precio: 36900, descuento: 0, talles: { S: 2, M: 3, L: 4, XL: 3, XXL: 2 }, color: 'Negro', img: 'p-pantalon-vestir',
    desc: 'Pantalón recto de tiro alto con pinzas al frente, bolsillos y botón. Para la oficina o para salir.',
    detalles: ['Tiro alto', 'Pinzas al frente', 'Bolsillos y botón'],
    claves: ['pantalon', 'vestir', 'recto', 'negro', 'oficina', 'sastrero'],
  },
  {
    id: 'educacion-fisica', num: 7, nombre: 'Remera y short de educación física', cat: 'escolar', sistema: 'escolar',
    precio: 24900, descuento: 0, talles: { 4: 3, 6: 4, 8: 5, 10: 5, 12: 4, 14: 2, 16: 2 }, color: 'Blanca y azul marino', img: 'p-educacion-fisica',
    desc: 'Remera blanca de algodón y short azul marino con cintura elástica, para la clase de educación física.',
    detalles: ['Remera de algodón', 'Short con cintura elástica', 'Remera y short juntos'],
    claves: ['remera', 'short', 'educacion fisica', 'gimnasia', 'colegio', 'escuela', 'uniforme', 'deporte'],
  },
  {
    id: 'conjunto-escolar', num: 8, nombre: 'Conjunto de gimnasia escolar azul marino', cat: 'escolar', sistema: 'escolar',
    precio: 46900, descuento: 0, talles: { 4: 3, 6: 4, 8: 5, 10: 5, 12: 4, 14: 3, 16: 2 }, color: 'Azul marino', img: 'p-conjunto-escolar', imgAncha: 'f-escolar',
    desc: 'Campera con cierre y cuello alto y pantalón recto con cintura elástica, en frisa liviana azul marino.',
    detalles: ['Campera con cierre', 'Pantalón con cintura elástica', 'Frisa liviana'],
    claves: ['conjunto', 'gimnasia', 'jogging', 'campera', 'pantalon', 'colegio', 'escuela', 'uniforme', 'azul', 'buzo'],
  },
  {
    id: 'blusa-lino', num: 9, nombre: 'Blusa de lino con cuello partido', cat: 'mujer', sistema: 'letras',
    precio: 28900, descuento: 0, talles: { S: 3, M: 5, L: 4, XL: 2 }, color: 'Crudo', img: 'p-blusa-lino',
    desc: 'Blusa holgada de lino liviano con cuello partido, frunce en los hombros y puños con elástico.',
    detalles: ['Lino liviano', 'Cuello partido', 'Puños con elástico'],
    claves: ['blusa', 'camisa', 'lino', 'cruda', 'blanca', 'manga larga'],
  },
];

const RAIL = ['conjunto-saten', 'sweater-rosa', 'chomba-escolar', 'vestido-azul', 'conjunto-algodon', 'pantalon-vestir', 'educacion-fisica', 'conjunto-escolar'];
const GRILLA = ['blusa-lino', 'conjunto-escolar', 'conjunto-saten', 'sweater-rosa', 'chomba-escolar', 'vestido-azul', 'conjunto-algodon', 'pantalon-vestir'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const stockTalle = (p, t) => Math.max(0, Number(p?.talles?.[t]) || 0);
const stockTotal = p => Object.values(p?.talles || {}).reduce((s, n) => s + (Number(n) || 0), 0);
const listaTalles = p => (TALLES[p.sistema] || []).filter(t => Object.prototype.hasOwnProperty.call(p.talles || {}, t));
const conStock = p => listaTalles(p).filter(t => stockTalle(p, t) > 0);
const rangoTalles = p => {
  const t = conStock(p);
  if (!t.length) return 'Sin stock';
  return t.length === 1 ? `Talle ${t[0]}` : `Talles ${t[0]} a ${t[t.length - 1]}`;
};
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.color, ...(p.detalles || []), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), talle = lista(f.talle), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (talle.length && !talle.some(t => stockTalle(p, t) > 0)) return false;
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

const Cart = {
  KEY: 'jireh_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(v) ? v.filter(i => i && i.id && i.talle && i.qty > 0) : [];
    } catch { return []; }
  },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, qty = 1, talle = '') {
    const p = producto && getProducto(producto.id);
    const max = p ? stockTalle(p, talle) : 0;
    if (!p || !talle || max <= 0) return false;
    const items = this.get();
    const existing = items.find(i => i.id === p.id && i.talle === talle);
    if (existing) existing.qty = Math.min(existing.qty + qty, max);
    else items.push({ id: p.id, talle, qty: Math.min(Math.max(1, qty), max) });
    this.save(items);
    return true;
  },
  setQty(id, talle, qty) {
    const items = this.get(); const it = items.find(i => i.id === id && i.talle === talle); if (!it) return;
    const p = getProducto(id); it.qty = Math.max(1, Math.min(qty, stockTalle(p, talle) || 1)); this.save(items);
  },
  remove(id, talle) { this.save(this.get().filter(i => !(i.id === id && i.talle === talle))); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const p = getProducto(i.id);
      const max = stockTalle(p, i.talle);
      if (!p || max <= 0) { changed = true; return false; }
      if (i.qty > max) { i.qty = max; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  punto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5l10 -10"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const TalleGuardado = {
  KEY: 'jireh_talle',
  get(sistema) { try { return (JSON.parse(localStorage.getItem(this.KEY)) || {})[sistema] || ''; } catch { return ''; } },
  set(sistema, talle) {
    try { const v = JSON.parse(localStorage.getItem(this.KEY)) || {}; v[sistema] = talle; localStorage.setItem(this.KEY, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
  },
};

function badgesHTML(p) {
  const b = [];
  if (p.descuento > 0) b.push(`<span class="badge badge--oferta">-${Math.round(p.descuento)}%</span>`);
  const total = stockTotal(p);
  if (total > 0 && total <= 8) b.push('<span class="badge">Pocas unidades</span>');
  return b.length ? `<div class="card__badges">${b.join('')}</div>` : '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function talleSelectHTML(p) {
  const guardado = TalleGuardado.get(p.sistema);
  const ops = listaTalles(p).map(t => {
    const s = stockTalle(p, t);
    return `<option value="${esc(t)}"${s <= 0 ? ' disabled' : ''}${guardado === t && s > 0 ? ' selected' : ''}>${esc(t)}${s <= 0 ? ' (sin stock)' : ''}</option>`;
  }).join('');
  return `<label class="talle-sel"><span class="sr">Talle de ${esc(p.nombre)}</span><select data-talle-de="${esc(p.id)}"><option value="">Talle</option>${ops}</select></label>`;
}

function cardHTML(p, { estilo = modelo() === '2' ? 'etiqueta' : 'percha', tag = 'li', revelar = 'subir' } = {}) {
  const reveal = revelar === 'der'
    ? ' data-animate="der" style="opacity:0;transform:translateX(56px)"'
    : revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(40px)"' : '';
  const agotado = conStock(p).length === 0;
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"${agotado ? ' disabled' : ''}><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt solo-desk">Agregar<span class="prod-add__mas"> al carrito</span></span><span class="prod-add__txt solo-movil">Elegir talle</span></button>`;
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="600" height="600" decoding="async"></button>`;
  const gancho = estilo === 'percha' ? '<span class="card__gancho" aria-hidden="true"></span>' : '';
  const etq = estilo === 'etiqueta' ? `<span class="card__etq">${esc(catDe(p.cat).corto)}</span>` : '';
  return `<${tag} class="card card--${estilo}"${reveal}>${gancho}<div class="card__marco">${foto}${badgesHTML(p)}${etq}</div><div class="card__info"><p class="card__meta">${estilo === 'etiqueta' ? esc(rangoTalles(p)) : esc(catDe(p.cat).nombre)}</p><h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>${estilo === 'percha' ? `<p class="card__talles">${esc(rangoTalles(p))}</p>` : ''}${precioHTML(p)}<div class="prod-actions">${talleSelectHTML(p)}${add}</div></div></${tag}>`;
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
  const desktopMq = window.matchMedia('(min-width: 1001px)');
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 1001px)');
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
    el.textContent = el.dataset.conTexto !== undefined ? `${n} ${n === 1 ? 'prenda' : 'prendas'}` : n;
  });
  document.querySelectorAll('[data-n-talle]').forEach(el => {
    const [cat, talle] = el.dataset.nTalle.split(':');
    const n = Tienda.contar({ cat: [cat], talle: talle.split(',') });
    el.textContent = n ? `${n} ${n === 1 ? 'prenda' : 'prendas'}` : 'Consultar';
  });
}

function pintarLista(ids, cont, opciones) {
  const { items } = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  cont.innerHTML = ids.map(id => items.find(p => p.id === id)).filter(Boolean).map(p => cardHTML(p, opciones)).join('');
}

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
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
      try { vp.setPointerCapture?.(pointerId); } catch { /* sin capture el drag igual funciona */ }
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
  const track = document.querySelector('[data-rail]');
  if (!track) return;
  pintarLista(RAIL, track, { estilo: 'percha', revelar: 'der' });
  const vp = document.querySelector('[data-rail-vp]');
  initRailDrag(vp);
  const prev = document.querySelector('[data-rail-prev]');
  const next = document.querySelector('[data-rail-next]');
  const paso = () => (track.querySelector('.card')?.getBoundingClientRect().width || 280) + 24;
  const sync = () => {
    if (!prev || !next) return;
    const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
    prev.disabled = vp.scrollLeft <= inicio + 2;
    next.disabled = vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2;
  };
  prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  vp.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

function initGrilla() {
  const ul = document.querySelector('[data-grilla]');
  if (!ul) return;
  pintarLista(GRILLA, ul, { estilo: 'etiqueta' });
}

function initTabs() {
  document.querySelectorAll('[data-tabs]').forEach(cont => {
    const botones = [...cont.querySelectorAll('[role="tab"]')];
    const activar = (tab, foco = false) => {
      botones.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) {
          panel.hidden = !on;
          if (on && !reduceMotion) { panel.classList.remove('entra'); void panel.offsetWidth; panel.classList.add('entra'); }
        }
      });
      if (foco) tab.focus();
      refrescarST();
    };
    botones.forEach((t, i) => {
      t.addEventListener('click', () => activar(t));
      t.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); activar(botones[(i + d + botones.length) % botones.length], true); }
      });
    });
  });
}

function atraparFoco(e, cont) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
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
  const lineas = items.map(i => { const p = getProducto(i.id); return p ? `- ${i.qty} x ${p.nombre} (talle ${i.talle}): ${formatearPrecio(precioFinal(p) * i.qty)}` : ''; }).filter(Boolean);
  return wspLink(`Hola Jireh! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`);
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
    return `<li class="linea" data-linea="${esc(p.id)}" data-linea-talle="${esc(i.talle)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">Talle ${esc(i.talle)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno"${i.qty <= 1 ? ' disabled' : ''}>${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= stockTalle(p, i.talle) ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)} talle ${esc(i.talle)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  const sub = Cart.total();
  const n = Cart.count();
  Drawer.panel.querySelector('[data-resumen]').innerHTML = `<div><dt>${n} ${n === 1 ? 'prenda' : 'prendas'}</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Envío</dt><dd>Lo coordinamos por WhatsApp</dd></div><div class="drawer__total"><dt>Total</dt><dd>${formatearPrecio(sub)}</dd></div>`;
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
      const it = Cart.get().find(i => i.id === li.dataset.linea && i.talle === li.dataset.lineaTalle);
      if (it) Cart.setQty(it.id, it.talle, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea, li.dataset.lineaTalle);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty, talle, { comprar = false } = {}) {
  const p = getProducto(id);
  if (!p) return false;
  if (!talle) { abrirQV(id, document.activeElement); setTimeout(() => showToast('Elegí el talle y la sumamos al carrito.'), 80); return false; }
  if (!Cart.add(p, qty, talle)) { showToast('Ese talle se agotó. Escribinos y te avisamos cuando vuelva.'); return false; }
  TalleGuardado.set(p.sistema, talle);
  if (comprar) abrirCarrito(QV.el && !QV.el.hidden ? QV.foco : document.activeElement);
  else showToast(`Sumaste ${qty > 1 ? qty + ' x ' : ''}${p.nombre}, talle ${talle}.`);
  return true;
}

function initAcciones() {
  document.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const st = step.closest('[data-stepper]');
      const p = getProducto(st?.dataset.stepper);
      const n = st?.querySelector('.stepper__n');
      const talle = st?.closest('.qv__compra')?.querySelector('input[name="qv-talle"]:checked')?.value;
      const max = talle ? stockTalle(p, talle) : Math.max(1, ...conStock(p || {}).map(t => stockTalle(p, t)));
      if (p && n) n.textContent = Math.max(1, Math.min((parseInt(n.textContent, 10) || 1) + Number(step.dataset.step), max || 1));
      return;
    }
    const add = e.target.closest('[data-add]');
    const comprar = e.target.closest('[data-comprar]');
    const b = add || comprar;
    if (!b || b.disabled) return;
    const id = b.dataset.add || b.dataset.comprar;
    const cont = b.closest('.card, .qv__compra') || document;
    const sel = cont.querySelector(`select[data-talle-de="${window.CSS.escape(id)}"]`);
    const talle = (sel && sel.offsetParent !== null ? sel.value : '') || cont.querySelector('input[name="qv-talle"]:checked')?.value || '';
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    if (agregar(id, n, talle, { comprar: !!comprar })) cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const guardado = TalleGuardado.get(p.sistema);
  const talles = listaTalles(p).map(t => {
    const s = stockTalle(p, t);
    const marcado = guardado === t && s > 0 ? ' checked' : '';
    return `<label class="qv__talle${s <= 0 ? ' qv__talle--sin' : ''}"><input type="radio" name="qv-talle" value="${esc(t)}"${s <= 0 ? ' disabled' : ''}${marcado}><span>${esc(t)}</span>${s > 0 && s <= 2 ? '<small>Quedan ' + s + '</small>' : s <= 0 ? '<small>Sin stock</small>' : ''}</label>`;
  }).join('');
  return `<div class="qv__grid">
    <div class="qv__galeria">
      <div class="qv__foto"><img src="images/${esc(p.img)}.webp" alt="${esc(p.nombre)}" width="1000" height="1000">${badgesHTML(p)}</div>
    </div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)} · ${esc(p.color)}</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      ${precioHTML(p, 'qv__precio')}
      <p class="qv__desc">${esc(p.desc)}</p>
      <div class="qv__compra">
        <fieldset class="qv__talles"><legend>Elegí el talle</legend><div class="qv__talles-ops">${talles}</div></fieldset>
        <p class="qv__nota">${esc(NOTAS_TALLE[p.sistema] || '')}</p>
        <div class="qv__botones">${`<div class="stepper" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      </div>
      <ul class="qv__detalles">${(p.detalles || []).map(d => `<li>${ICO.punto}<span>${esc(d)}</span></li>`).join('')}</ul>
      <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Jireh! Quiero consultar por: ${p.nombre}.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">También te puede gustar</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(precioFinal(o))}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre, color: p.color,
    image: `https://gokywebs.com/demo/jireh/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'Jireh' },
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: precioFinal(p), availability: stockTotal(p) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
  });
}

function syncQvWsp() {
  const p = getProducto(QV.id);
  const a = QV.cont?.querySelector('[data-qv-wsp]');
  if (!p || !a) return;
  const t = QV.cont.querySelector('input[name="qv-talle"]:checked')?.value;
  a.href = wspLink(`Hola Jireh! Quiero consultar por: ${p.nombre}${t ? `, talle ${t}` : ''}.`);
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
  syncQvWsp();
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
  QV.el.addEventListener('change', e => {
    if (e.target.name !== 'qv-talle') return;
    const n = QV.cont.querySelector('.stepper__n');
    const p = getProducto(QV.id);
    if (n && p) n.textContent = Math.min(parseInt(n.textContent, 10) || 1, stockTalle(p, e.target.value) || 1);
    syncQvWsp();
  });
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-comprar]') && QV.cont.querySelector('input[name="qv-talle"]:checked')) setTimeout(() => cerrarQV(false), 10);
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
  const grupos = ['cat', 'talle', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), talle: TODOS_LOS_TALLES, precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], talle: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + u.search; });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador && document.activeElement !== buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const talle = estado.talle.length === 1 ? estado.talle[0] : '';
    if (titulo) titulo.textContent = cat ? `${cat.nombre}${talle ? ` · talle ${talle}` : ''}` : talle ? `Talle ${talle}` : 'Toda la tienda';
    if (miga) { miga.textContent = cat ? cat.nombre : ''; miga.hidden = !cat; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) filtrosBtn.querySelector('[data-activos]').textContent = activos ? `(${activos})` : '';
    raiz.querySelectorAll('[data-desp-n]').forEach(el => { const n = estado[el.dataset.despN].length; el.textContent = n ? `(${n})` : ''; });
    raiz.querySelectorAll('[data-cuenta]').forEach(el => {
      const [g, v] = el.dataset.cuenta.split(':');
      const f = filtros();
      f[g] = [v];
      const n = Tienda.contar(f);
      el.textContent = n;
      el.closest('label')?.classList.toggle('chk--cero', n === 0 && !estado[g].includes(v));
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p)).join(''));
    if (estado.talle.length) {
      r.items.forEach(p => {
        const t = estado.talle.find(x => stockTalle(p, x) > 0);
        const sel = grid.querySelector(`select[data-talle-de="${window.CSS.escape(p.id)}"]`);
        if (t && sel) sel.value = t;
      });
    }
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
  const barra = hero.querySelector('.perchero__barra');
  const perchas = hero.querySelectorAll('[data-percha]');
  if (barra) tl.from(barra, { scaleX: 0, duration: 1.3, ease: 'power3.inOut' }, 0);
  if (perchas.length) {
    tl.from(perchas, { yPercent: -6, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power2.out' }, 0.25)
      .from(perchas[0], { rotate: -7, duration: 2.2, ease: 'elastic.out(1, 0.32)' }, 0.3);
    if (perchas[1]) tl.from(perchas[1], { rotate: 6, duration: 2.2, ease: 'elastic.out(1, 0.32)' }, 0.42);
  }
  tl.from(hero.querySelectorAll('.hero__logo'), { y: 18, opacity: 0, duration: 1 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, duration: 1.2 }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.52);
  const buscador = hero.querySelector('.buscatalle');
  if (buscador) {
    tl.from(buscador, { y: 28, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.62)
      .from(buscador.querySelectorAll('.buscatalle__panel:not([hidden]) .cinta__talles li'), { y: 12, opacity: 0, duration: 0.6, stagger: 0.05, clearProps: 'transform,opacity' }, 0.8);
  }
  const sello = hero.querySelector('.sello');
  if (sello) tl.from(sello, { rotate: -50, scale: 0.92, opacity: 0, duration: 1.2, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, 0.75);
}

function initMicro() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const perchas = document.querySelectorAll('[data-percha]');
  perchas.forEach((el, i) => {
    const img = el.querySelector('img');
    if (img) gsap.fromTo(img, { rotate: 0 }, { rotate: i % 2 ? -1.8 : 1.8, transformOrigin: '50% 6%', ease: 'none', scrollTrigger: { trigger: el.closest('.hero'), start: 'top top', end: 'bottom top', scrub: 0.6 } });
  });
  document.querySelectorAll('.sello svg text').forEach(s => {
    gsap.to(s, { rotation: 90, svgOrigin: '100 100', ease: 'none', scrollTrigger: { trigger: s.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initRail();
  initGrilla();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initTabs();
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
