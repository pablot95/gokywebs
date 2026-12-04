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

const WSP = '5493874026723';
const WSP_TEXTO = 'Hola Regalos Juli! Vi la web y quiero hacer un pedido.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'ramos', nombre: 'Ramos', bajada: 'Rosas de tela, girasoles y temáticos' },
  { id: 'peluches', nombre: 'Peluches y arreglos', bajada: 'Ositos, bombones y rosas' },
  { id: 'cajas', nombre: 'Cajas de regalo', bajada: 'Con luces, fotos y bombones' },
  { id: 'carteras', nombre: 'Carteras', bajada: 'Para regalar o regalarte' },
];

const OCASIONES = [
  { id: 'amor', nombre: 'Amor y aniversarios', corto: 'Amor' },
  { id: 'cumple', nombre: 'Cumpleaños', corto: 'Cumpleaños' },
  { id: 'mama', nombre: 'Para mamá', corto: 'Para mamá' },
  { id: 'logros', nombre: 'Logros y egresos', corto: 'Logros' },
];

const PRECIOS = [
  { id: 'hasta-30', nombre: 'Hasta $30.000', min: 0, max: 30000 },
  { id: '30-60', nombre: '$30.000 a $60.000', min: 30000, max: 60000 },
  { id: 'mas-60', nombre: 'Más de $60.000', min: 60000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const CINTAS = [
  { id: 'rosa', nombre: 'Rosa' },
  { id: 'negra', nombre: 'Negra, letras doradas' },
  { id: 'blanca', nombre: 'Blanca, letras doradas' },
];

const FRASES = ['Feliz cumple', 'Te amo', 'Lo lograste', 'Gracias por todo', 'Queres ser mi novia?'];
const FRASE_MAX = 40;

const PRODUCTOS = [
  {
    id: 'ramo-rosa', num: 1, nombre: 'Ramo de rosas de tela rosas', cat: 'ramos', ocasion: ['mama', 'cumple', 'amor', 'logros'],
    img: 'p-ramo-rosa', alt: 'Ramo de rosas de tela rosas envuelto en papel blanco y rosa, con moño de cinta rosa',
    destacado: true, cinta: true,
    desc: 'Rosas de tela en rosa suave, con papel blanco y rosa y un moño de cinta de raso. No se marchitan: el ramo queda como el primer día.',
    vars: [{ id: '6', nombre: '6 rosas', precio: 18000, stock: 10 }, { id: '12', nombre: '12 rosas', precio: 32000, stock: 8 }, { id: '24', nombre: '24 rosas', precio: 58000, stock: 4 }],
    claves: ['rosa', 'rosas', 'tela', 'eternas', 'mama', 'pastel'],
  },
  {
    id: 'ramo-peluche', num: 2, nombre: 'Ramo con osito, rosas y bombones', cat: 'peluches', ocasion: ['cumple', 'amor', 'mama'],
    img: 'p-ramo-peluche', alt: 'Ramo rosa con un osito de peluche lila en el centro, rosas de tela y bombones dorados',
    destacado: true, cinta: true,
    desc: 'Un osito de peluche lila entre rosas de tela, bombones y flores blancas, envuelto en papel rosa con moño de raso.',
    vars: [{ id: 'u', nombre: 'Como en la foto', precio: 46000, stock: 5 }],
    claves: ['peluche', 'oso', 'osito', 'chocolates', 'bombones', 'arreglo'],
  },
  {
    id: 'caja-luces', num: 3, nombre: 'Caja de regalo con luces, fotos y bombones', cat: 'cajas', ocasion: ['amor', 'mama', 'cumple', 'logros'],
    img: 'p-caja-luces', alt: 'Caja de regalo blanca abierta con luces cálidas, bombones surtidos y fotos, con moño celeste',
    destacado: true, cinta: true, fotos: true,
    desc: 'Caja con luces cálidas, bombones surtidos y tus fotos impresas. Las fotos nos las mandás por WhatsApp cuando hacés el pedido.',
    vars: [{ id: '9', nombre: '9 bombones', precio: 38000, stock: 6 }, { id: '16', nombre: '16 bombones', precio: 52000, stock: 3 }],
    claves: ['caja', 'luces', 'led', 'fotos', 'chocolates', 'bombones', 'sorpresa'],
  },
  {
    id: 'rosas-rojas', num: 4, nombre: 'Ramo de rosas rojas en papel negro', cat: 'ramos', ocasion: ['amor'],
    img: 'p-rosas-rojas', alt: 'Ramo de rosas rojas envuelto en papel negro con moño negro',
    destacado: true, cinta: true,
    desc: 'Rosas de tela rojas en papel negro, con moño de raso negro. El clásico para una declaración o un aniversario.',
    vars: [{ id: '12', nombre: '12 rosas', precio: 34000, stock: 8 }, { id: '24', nombre: '24 rosas', precio: 62000, stock: 5 }, { id: '50', nombre: '50 rosas', precio: 118000, stock: 2 }],
    claves: ['rojas', 'rosas', 'amor', 'aniversario', 'novia', 'novio', 'san valentin'],
  },
  {
    id: 'girasoles', num: 5, nombre: 'Ramo de girasoles con mariposas doradas', cat: 'ramos', ocasion: ['logros', 'cumple'],
    img: 'p-girasoles', alt: 'Ramo de girasoles con eucalipto y mariposas doradas, en papel blanco con moño dorado',
    destacado: true, cinta: true,
    desc: 'Girasoles de tela con eucalipto y mariposas doradas, en papel blanco nacarado y moño de raso dorado.',
    vars: [{ id: '7', nombre: '7 girasoles', precio: 26000, stock: 9 }, { id: '12', nombre: '12 girasoles', precio: 41000, stock: 6 }, { id: '20', nombre: '20 girasoles', precio: 64000, stock: 3 }],
    claves: ['girasol', 'girasoles', 'amarillo', 'mariposas', 'egreso', 'recibida'],
  },
  {
    id: 'autitos', num: 6, nombre: 'Ramo temático con autitos', cat: 'ramos', ocasion: ['cumple', 'logros'],
    img: 'p-autitos', alt: 'Ramo azul y amarillo con autitos de juguete entre flores blancas, con moño azul',
    destacado: true, cinta: true, badge: 'Para él',
    desc: 'Ramo en papel azul y amarillo con autitos de juguete entre flores blancas. Los colores y los autitos se eligen con vos por WhatsApp.',
    vars: [{ id: '4', nombre: '4 autitos', precio: 32000, stock: 6 }, { id: '6', nombre: '6 autitos', precio: 44000, stock: 4 }],
    claves: ['autos', 'autitos', 'auto', 'tematico', 'hombre', 'el', 'chico', 'nene', 'varon'],
  },
  {
    id: 'osito', num: 7, nombre: 'Osito de peluche lila', cat: 'peluches', ocasion: ['cumple', 'amor'],
    img: 'p-osito', alt: 'Osito de peluche lila sentado, de pelo suave',
    destacado: true,
    desc: 'Osito de peluche lila, suave y de pelo largo. Solo o para sumarlo a un ramo.',
    vars: [{ id: '30', nombre: '30 cm', precio: 16000, stock: 12 }, { id: '50', nombre: '50 cm', precio: 29000, stock: 4 }],
    claves: ['peluche', 'oso', 'osito', 'lila', 'bebe', 'nena'],
  },
  {
    id: 'cartera', num: 8, nombre: 'Cartera matelassé con herrajes dorados', cat: 'carteras', ocasion: ['mama', 'cumple'],
    img: 'p-cartera', alt: 'Cartera de mano matelassé color beige con herrajes dorados',
    destacado: true,
    desc: 'Cartera de mano matelassé en beige, con asas, cierre y herrajes dorados.',
    vars: [{ id: 'beige', nombre: 'Beige', precio: 39000, stock: 3 }],
    claves: ['cartera', 'bolso', 'matelasse', 'beige', 'mujer', 'accesorio'],
  },
  {
    id: 'lo-lograste', num: 9, nombre: 'Ramo «Lo lograste» de rosas rosas y fucsias', cat: 'ramos', ocasion: ['mama', 'logros'],
    img: 'p-ramo-lo-lograste', alt: 'Ramo de rosas de tela rosas y fucsias con una cinta rosa que dice Lo lograste, mamá te ama',
    taller: true, cinta: true, frase: 'Lo lograste, mamá te ama',
    desc: 'Rosas de tela en rosa y fucsia con papel blanco y la cinta rosa con la frase que elijas. En la foto, «Lo lograste, mamá te ama».',
    vars: [{ id: '7', nombre: '7 rosas', precio: 27000, stock: 6 }],
    claves: ['rosas', 'fucsia', 'egreso', 'recibida', 'mama', 'logro'],
  },
  {
    id: 'novia', num: 10, nombre: 'Ramo redondo de rosas rojas con mariposas', cat: 'ramos', ocasion: ['amor'],
    img: 'p-ramo-novia', alt: 'Ramo redondo de rosas de tela rojas en papel negro, con mariposas doradas y una cinta negra que dice Queres ser mi novia',
    taller: true, cinta: true, frase: 'Queres ser mi novia?',
    desc: 'Ramo redondo de rosas de tela rojas en papel negro, con mariposas doradas y cinta negra con letras doradas. En la foto, «Queres ser mi novia?».',
    vars: [{ id: '30', nombre: '30 rosas', precio: 72000, stock: 3 }, { id: '50', nombre: '50 rosas', precio: 108000, stock: 2 }],
    claves: ['rojas', 'rosas', 'novia', 'declaracion', 'amor', 'mariposas', 'redondo'],
  },
  {
    id: 'girasoles-xl', num: 11, nombre: 'Ramo XL de girasoles con corona', cat: 'ramos', ocasion: ['logros', 'cumple'],
    img: 'p-girasoles-xl', alt: 'Ramo grande de girasoles de tela con mariposas doradas y una corona dorada, en papel blanco',
    taller: true, cinta: true,
    desc: 'Un ramo grande de girasoles de tela con perlas, mariposas y corona dorada, en doble papel blanco con borde dorado.',
    vars: [{ id: '25', nombre: '25 girasoles', precio: 82000, stock: 2 }],
    claves: ['girasol', 'girasoles', 'grande', 'corona', 'egreso', 'recibida', 'xl'],
  },
];

const RAIL = ['ramo-rosa', 'ramo-peluche', 'caja-luces', 'rosas-rojas', 'girasoles', 'autitos', 'osito', 'cartera'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const ocaDe = id => OCASIONES.find(o => o.id === id) || null;
const cintaDe = id => CINTAS.find(c => c.id === id) || CINTAS[0];
const varDe = (p, id) => p?.vars?.find(x => x.id === id) || null;
const varInicial = p => p?.vars?.find(x => x.stock > 0) || p?.vars?.[0] || null;
const precioDesde = p => Math.min(...(p?.vars || []).map(x => x.precio));
const limpiarFrase = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, FRASE_MAX);
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  return !!r && p.vars.some(x => x.precio >= r.min && x.precio < r.max);
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, ...(p.ocasion || []).map(o => ocaDe(o)?.nombre || o),
    ...(p.vars || []).map(v => v.nombre), ...(p.claves || []), p.desc,
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), ocasion = lista(f.ocasion), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (ocasion.length && !ocasion.some(o => (p.ocasion || []).includes(o))) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.destacado && !p.destacado) return false;
    if (f.taller && !p.taller) return false;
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

const claveLinea = i => `${i.id}|${i.v}|${i.cinta || ''}|${i.frase || ''}`;

const Cart = {
  KEY: 'regalosjuli_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(i => i && getProducto(i.id) && varDe(getProducto(i.id), i.v) && i.qty > 0).map(i => {
        const p = getProducto(i.id);
        const frase = p.cinta ? limpiarFrase(i.frase) : '';
        return { id: i.id, v: i.v, qty: Math.floor(i.qty), frase, cinta: p.cinta ? cintaDe(i.cinta).id : '' };
      });
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  stock(id, v) { return Math.max(0, Number(varDe(getProducto(id), v)?.stock) || 0); },
  libre(id, v, items, salvo = null) {
    const usado = items.filter(i => i.id === id && i.v === v && claveLinea(i) !== salvo).reduce((s, i) => s + i.qty, 0);
    return Math.max(0, this.stock(id, v) - usado);
  },
  add(producto, v, qty = 1, { frase = '', cinta = 'rosa' } = {}) {
    if (!producto || !varDe(producto, v)) return 0;
    const items = this.get();
    const linea = { id: producto.id, v, qty: 0, frase: producto.cinta ? limpiarFrase(frase) : '', cinta: producto.cinta ? cintaDe(cinta).id : '' };
    const libre = this.libre(producto.id, v, items);
    const n = Math.min(Math.max(1, Math.floor(qty) || 1), libre);
    if (!n) return 0;
    const existente = items.find(i => claveLinea(i) === claveLinea(linea));
    if (existente) existente.qty += n;
    else items.push({ ...linea, qty: n });
    this.save(items);
    return n;
  },
  setQty(clave, qty) {
    const items = this.get();
    const it = items.find(i => claveLinea(i) === clave);
    if (!it) return;
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, it.qty + this.libre(it.id, it.v, items)));
    this.save(items);
  },
  setFrase(clave, frase) {
    const items = this.get();
    const it = items.find(i => claveLinea(i) === clave);
    if (!it || !getProducto(it.id)?.cinta) return;
    it.frase = limpiarFrase(frase);
    const nueva = claveLinea(it);
    const otra = items.find(i => i !== it && claveLinea(i) === nueva);
    if (otra) { otra.qty += it.qty; items.splice(items.indexOf(it), 1); }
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
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function varSelectHTML(p, sel, uid) {
  if (p.vars.length < 2) return `<span class="regalo__var-fija">${esc(p.vars[0].nombre)}</span>`;
  return `<label class="sr-only" for="var-${uid}">Tamaño de ${esc(p.nombre)}</label><select class="regalo__var" id="var-${uid}" data-var-de="${esc(p.id)}">${p.vars.map(x => `<option value="${esc(x.id)}"${x.id === sel.id ? ' selected' : ''}${x.stock > 0 ? '' : ' disabled'}>${esc(x.nombre)}${x.stock > 0 ? '' : ' (sin stock)'}</option>`).join('')}</select>`;
}

let uidCard = 0;
function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir' } = {}) {
  const sel = varInicial(p);
  const uid = `${p.id}-${++uidCard}`;
  const pocas = sel && sel.stock > 0 && sel.stock <= 3;
  const estilos = { subir: 'opacity:0;transform:translateY(40px)', der: 'opacity:0;transform:translateX(56px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estilos[anim]}"` : '';
  return `<${tag} class="card"${a}>
  <article class="regalo" data-card="${esc(p.id)}">
    <button type="button" class="regalo__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      ${p.cinta ? '<span class="regalo__cinta">Con tu frase</span>' : ''}
      ${p.badge ? `<span class="regalo__badge">${esc(p.badge)}</span>` : ''}
      <span class="regalo__pocas" data-pocas${pocas ? '' : ' hidden'}>Quedan pocas</span>
    </button>
    <div class="regalo__info">
      <p class="regalo__cat">${esc(catDe(p.cat).nombre)}</p>
      <h3 class="regalo__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <div class="regalo__compra">
        ${varSelectHTML(p, sel, uid)}
        ${p.vars.length > 1 ? `<span class="regalo__var-txt" data-var-txt>${esc(sel.nombre)}</span>` : ''}
        <p class="regalo__precio" data-precio-de="${esc(p.id)}">${formatearPrecio(sel.precio)}</p>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
      <button type="button" class="regalo__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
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

function pintarIds(cont, ids, opciones = {}) {
  if (!cont) return;
  const r = Tienda.consultar({ filtros: { ids }, limite: Math.min(ids.length, 8) });
  const orden = new Map(ids.map((id, i) => [id, i]));
  r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
  cont.innerHTML = r.items.map(p => cardHTML(p, opciones)).join('');
}

function initHome() {
  const rail = document.querySelector('[data-rail-track]');
  if (rail) pintarIds(rail, RAIL, { anim: 'der' });
  document.querySelectorAll('[data-taller-grid]').forEach(cont => {
    const r = Tienda.consultar({ filtros: { taller: true }, limite: 3 });
    cont.innerHTML = r.items.map(p => cardHTML(p)).join('');
  });
}

function initRail() {
  document.querySelectorAll('[data-rail]').forEach(raiz => {
    const vp = raiz.querySelector('[data-rail-vp]');
    const track = raiz.querySelector('[data-rail-track]');
    const prev = raiz.querySelector('[data-rail-prev]');
    const next = raiz.querySelector('[data-rail-next]');
    if (!vp || !track) return;
    let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
    vp.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      dragging = true; moved = false; pointerId = e.pointerId;
      startX = e.clientX; startScroll = vp.scrollLeft;
    });
    vp.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) {
        moved = true;
        vp.classList.add('dragging');
        try { vp.setPointerCapture?.(pointerId); } catch (err) { void err; }
      }
      e.preventDefault();
      vp.scrollLeft = startScroll - dx;
    });
    const end = e => {
      if (!dragging || (e && pointerId !== null && e.pointerId !== pointerId)) return;
      dragging = false;
      if (moved) {
        try { vp.releasePointerCapture?.(pointerId); } catch (err) { void err; }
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
    const paso = () => (track.querySelector('.card')?.getBoundingClientRect().width || 300) + 20;
    const sync = () => {
      const inicio = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
      if (prev) prev.disabled = vp.scrollLeft <= inicio + 2;
      if (next) next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
    };
    prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    vp.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  });
}

function initOcasiones() {
  const raiz = document.querySelector('[data-ocasiones]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[data-oca]')];
  const grid = raiz.querySelector('[data-oca-grid]');
  const ver = raiz.querySelector('[data-oca-ver]');
  if (!tabs.length || !grid) return;
  const pintar = (id, foco = false) => {
    const o = ocaDe(id) || OCASIONES[0];
    tabs.forEach(t => {
      const on = t.dataset.oca === o.id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && foco) t.focus();
    });
    grid.setAttribute('aria-labelledby', `oca-tab-${o.id}`);
    const r = Tienda.consultar({ filtros: { ocasion: [o.id], destacado: true }, limite: 4 });
    grid.innerHTML = r.items.map(p => cardHTML(p)).join('');
    if (ver) {
      ver.href = `catalogo-2.html?ocasion=${o.id}`;
      const n = Tienda.contar({ ocasion: [o.id] });
      const t = ver.querySelector('[data-oca-ver-txt]');
      if (t) t.textContent = `Ver los ${n} regalos de ${o.corto === 'Para mamá' ? 'mamá' : o.corto.toLowerCase()}`;
    }
    revelarNuevos(grid);
    refrescarST();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pintar(t.dataset.oca));
    t.addEventListener('keydown', e => {
      const d = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
      if (d) { e.preventDefault(); pintar(tabs[(i + d + tabs.length) % tabs.length].dataset.oca, true); }
      if (e.key === 'Home') { e.preventDefault(); pintar(tabs[0].dataset.oca, true); }
      if (e.key === 'End') { e.preventDefault(); pintar(tabs[tabs.length - 1].dataset.oca, true); }
    });
  });
  pintar(tabs.find(t => t.getAttribute('aria-selected') === 'true')?.dataset.oca || 'amor');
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
    const tam = p.vars.length > 1 ? ` (${x.nombre})` : '';
    const cinta = p.cinta ? (i.frase ? `\n   Cinta ${cintaDe(i.cinta).nombre.toLowerCase()}: "${i.frase}"` : '\n   Sin frase en la cinta') : '';
    return `- ${i.qty} x ${p.nombre}${tam}: ${formatearPrecio(x.precio * i.qty)}${cinta}`;
  });
  return `Hola Regalos Juli! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
}
function renderCarrito() {
  const lista = document.querySelector('[data-carrito-lista]');
  if (!lista) return;
  const items = Cart.get();
  const vacio = document.querySelector('[data-carrito-vacio]');
  const pie = document.querySelector('[data-carrito-pie]');
  if (vacio) vacio.hidden = items.length > 0;
  if (pie) pie.hidden = !items.length;
  const enfocado = document.activeElement?.dataset?.fraseLinea;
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
        ${p.cinta ? `<label class="linea__frase"><span class="linea__frase-t"><i class="punto punto--${esc(i.cinta)}" aria-hidden="true"></i>Cinta ${esc(cintaDe(i.cinta).nombre.toLowerCase())}</span><input type="text" maxlength="${FRASE_MAX}" value="${esc(i.frase)}" placeholder="Frase para la cinta (opcional)" data-frase-linea="${esc(clave)}" aria-label="Frase para la cinta de ${esc(p.nombre)}"></label>` : ''}
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(clave)}" data-paso="-1" aria-label="Restar una unidad de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(clave)}" data-paso="1" aria-label="Sumar una unidad de ${esc(p.nombre)}"${libre <= 0 ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(x.precio * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(clave)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
      </div>
    </li>`;
  }).join('');
  if (enfocado) lista.querySelector(`[data-frase-linea="${window.CSS?.escape ? CSS.escape(enfocado) : enfocado}"]`)?.focus();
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
  Drawer.el.addEventListener('change', e => {
    const f = e.target.closest('[data-frase-linea]');
    if (f) Cart.setFrase(f.dataset.fraseLinea, f.value);
  });
  Drawer.el.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.closest('[data-frase-linea]')) { e.preventDefault(); e.target.blur(); return; }
    if (e.key === 'Escape') cerrarCarrito(); else if (Drawer.panel) atraparFoco(e, Drawer.panel);
  });
  document.querySelectorAll('[data-volver-catalogo]').forEach(a => { a.href = catalogoUrl(); });
  document.addEventListener('cart:updated', () => { renderCarrito(); updateCartBadge(); });
  renderCarrito();
  updateCartBadge();
  document.querySelectorAll('[data-cart-count]').forEach(b => b.classList.remove('bump'));
}

function agregar(id, vId, qty, { comprar = false, origen = null, frase = '', cinta = 'rosa' } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const x = varDe(p, vId) || varInicial(p);
  if (!x || x.stock <= 0) { showToast('Ese tamaño no tiene stock por ahora.'); return; }
  const n = Cart.add(p, x.id, Math.max(1, qty || 1), { frase, cinta });
  const tam = p.vars.length > 1 ? ` (${x.nombre})` : '';
  if (!n) showToast(`Ya tenés todo el stock de ${p.nombre}${tam} en el carrito.`);
  else if (!comprar) showToast(`${p.nombre}${tam} quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
}

function syncCard(card) {
  const p = getProducto(card.dataset.card);
  if (!p) return;
  const sel = card.querySelector('[data-var-de]');
  const x = sel ? varDe(p, sel.value) : varInicial(p);
  const precio = card.querySelector('[data-precio-de]');
  if (precio && x) precio.textContent = formatearPrecio(x.precio);
  const txt = card.querySelector('[data-var-txt]');
  if (txt && x) txt.textContent = x.nombre;
  const pocas = card.querySelector('[data-pocas]');
  if (pocas) pocas.hidden = !(x && x.stock > 0 && x.stock <= 3);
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
function cintaMuestraHTML(frase, cinta) {
  return `<span class="cinta cinta--${esc(cinta)} cinta--muestra"><span class="cinta__txt" data-qv-muestra-txt>${esc(frase || 'Tu frase va acá')}</span></span>`;
}
function qvHTML(p) {
  const sel = varInicial(p);
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const extra = relacionados.length < 3 ? Tienda.consultar({ filtros: { excluir: [p.id, ...relacionados.map(r => r.id)] }, limite: 3 - relacionados.length }).items : [];
  const rel = [...relacionados, ...extra];
  const ocas = (p.ocasion || []).map(o => ocaDe(o)?.nombre).filter(Boolean);
  const cintaInicial = p.id === 'novia' ? 'negra' : 'rosa';
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    ${p.vars.length > 1 ? `<fieldset class="qv__vars">
      <legend>Tamaño</legend>
      ${p.vars.map(x => `<label class="var-op${x.stock > 0 ? '' : ' var-op--sin'}"><input type="radio" name="qv-var" value="${esc(x.id)}"${x.id === sel.id ? ' checked' : ''}${x.stock > 0 ? '' : ' disabled'}><span>${esc(x.nombre)}</span><strong>${formatearPrecio(x.precio)}</strong></label>`).join('')}
    </fieldset>` : `<p class="qv__precio">${formatearPrecio(sel.precio)} <small>${esc(sel.nombre)}</small></p>`}
    <p class="qv__stock" data-qv-stock></p>
    ${p.cinta ? `<fieldset class="qv__cinta">
      <legend>Tu frase en la cinta <small>opcional</small></legend>
      <label class="sr-only" for="qv-frase">Frase para la cinta</label>
      <input id="qv-frase" type="text" maxlength="${FRASE_MAX}" autocomplete="off" placeholder="Ej.: Feliz cumple, Meli" data-qv-frase>
      <p class="qv__sugerencias">${FRASES.map(f => `<button type="button" class="sugerencia" data-sugerencia="${esc(f)}">${esc(f)}</button>`).join('')}</p>
      <div class="qv__colores" role="radiogroup" aria-label="Color de la cinta">
        ${CINTAS.map(c => `<label class="color-op"><input type="radio" name="qv-cinta" value="${c.id}"${c.id === cintaInicial ? ' checked' : ''}><i class="punto punto--${c.id}" aria-hidden="true"></i><span>${esc(c.nombre)}</span></label>`).join('')}
      </div>
      <div class="qv__muestra" data-qv-muestra aria-hidden="true">${cintaMuestraHTML('', cintaInicial)}</div>
      <p class="qv__nota"><span data-qv-cuenta>0</span>/${FRASE_MAX} letras. La escribimos tal cual la dejás acá.</p>
    </fieldset>` : ''}
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink()}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    ${ocas.length ? `<p class="qv__ocas"><span>Para</span> ${ocas.map(o => `<em>${esc(o)}</em>`).join('')}</p>` : ''}
    ${rel.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede gustar</p><ul>${rel.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>desde ${formatearPrecio(precioDesde(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function qvVar() {
  const p = getProducto(QV.id);
  const v = QV.cont?.querySelector('input[name="qv-var"]:checked')?.value;
  return varDe(p, v) || varInicial(p);
}
function qvCinta() {
  return {
    frase: limpiarFrase(QV.cont?.querySelector('[data-qv-frase]')?.value),
    cinta: QV.cont?.querySelector('input[name="qv-cinta"]:checked')?.value || 'rosa',
  };
}
function syncQv() {
  const p = getProducto(QV.id);
  if (!p || !QV.cont) return;
  const x = qvVar();
  const stock = QV.cont.querySelector('[data-qv-stock]');
  if (stock) stock.textContent = x.stock <= 0 ? 'Sin stock por ahora' : x.stock <= 3 ? `Quedan ${x.stock} de ${x.nombre.toLowerCase()}` : 'Disponible para pedir';
  const cant = QV.cont.querySelector('[data-cant]');
  if (cant) { cant.max = Math.max(1, x.stock); if (+cant.value > x.stock) cant.value = Math.max(1, x.stock); }
  const c = qvCinta();
  const muestra = QV.cont.querySelector('[data-qv-muestra]');
  if (muestra) muestra.innerHTML = cintaMuestraHTML(c.frase, c.cinta);
  const cuenta = QV.cont.querySelector('[data-qv-cuenta]');
  if (cuenta) cuenta.textContent = String((QV.cont.querySelector('[data-qv-frase]')?.value || '').length);
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  const tam = p.vars.length > 1 ? ` (${x.nombre})` : '';
  const frase = p.cinta && c.frase ? ` con la frase "${c.frase}" en la cinta ${cintaDe(c.cinta).nombre.toLowerCase()}` : '';
  if (wsp) wsp.href = wspLink(`Hola Regalos Juli! Quiero consultar por ${p.nombre}${tam}${frase}.`);
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
  QV.panel?.setAttribute('aria-label', `Ficha: ${p.nombre}`);
  QV.cont.scrollTop = 0;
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
    const sug = e.target.closest('[data-sugerencia]');
    if (sug) {
      const input = QV.cont.querySelector('[data-qv-frase]');
      if (input) { input.value = sug.dataset.sugerencia; syncQv(); input.focus(); }
      return;
    }
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const id = QV.id;
      const c = qvCinta();
      if (comprar) cerrarQV(false);
      agregar(id, qvVar().id, Number(cant?.value) || 1, { comprar, origen: QV.foco, frase: c.frase, cinta: c.cinta });
      if (cant) cant.value = 1;
    }
  });
  QV.el.addEventListener('change', e => { if (['qv-var', 'qv-cinta'].includes(e.target.name)) syncQv(); });
  QV.el.addEventListener('input', e => { if (e.target.matches('[data-qv-frase]')) syncQv(); });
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
  const grupos = ['cat', 'ocasion', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), ocasion: OCASIONES.map(o => o.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], ocasion: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const oca = !cat && estado.ocasion.length === 1 ? ocaDe(estado.ocasion[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : oca ? (oca.id === 'mama' ? 'Regalos para mamá' : `Regalos: ${oca.nombre.toLowerCase()}`) : 'Todos los regalos';
    if (miga) { miga.textContent = cat ? cat.nombre : oca ? oca.nombre : ''; miga.hidden = !(cat || oca); }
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
    if (contador) contador.textContent = total === 1 ? '1 regalo' : `${total} regalos`;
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
  const vidrios = hero.querySelectorAll('[data-vidrio]');
  if (vidrios.length) {
    tl.from(vidrios, { clipPath: 'inset(100% 0% 0% 0% round 22px)', duration: 1.3, stagger: 0.09, clearProps: 'clipPath' }, 0);
    tl.from(hero.querySelectorAll('[data-vidrio] img'), { scale: 1.14, duration: 1.8, stagger: 0.09, clearProps: 'scale' }, 0);
  }
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.09, duration: 1.8 }, 0);
  const cinta = hero.querySelector('[data-hero-cinta]');
  if (cinta) tl.from(cinta, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.15);
  tl.from(hero.querySelectorAll('.hero__logo'), { scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.2)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.25)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, duration: 1.2 }, 0.32)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.5)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.vidrio__rotulo, .hero-nota'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: 'transform,opacity' }, 0.75);
}

function initMicro() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initHome();
  initOcasiones();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initRail();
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
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, OCASIONES, PRECIOS, ORDENES, CINTAS, RAIL, Cart, varDe, precioDesde, getProducto, Tienda, claveLinea, limpiarFrase, FRASE_MAX };
}
