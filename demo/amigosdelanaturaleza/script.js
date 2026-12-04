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

const WSP = '5492302216467';
const WSP_TEXTO = 'Hola Amigos de la naturaleza! Vi la web del vivero y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'flores', nombre: 'Flores y rosales', bajada: 'Rosales, verbenas y flores de estación' },
  { id: 'arbustos', nombre: 'Arbustos y cercos', bajada: 'Para cercos vivos y canteros' },
  { id: 'pastos', nombre: 'Pastos y follajes', bajada: 'Festuca, stipa, formio y más' },
  { id: 'pinos', nombre: 'Pinos y coníferas', bajada: 'Pino limón y cupressus' },
  { id: 'interior', nombre: 'Plantas de interior', bajada: 'Para adentro de la casa' },
];

const LUGARES = [
  { id: 'sol', nombre: 'Sol pleno', corto: 'Al sol', ayuda: 'Seis horas o más de sol directo: patio, cantero o vereda.', consejo: 'Al sol la tierra se seca rápido: regá profundo y dejá que se oree entre riego y riego.' },
  { id: 'media', nombre: 'Media sombra', corto: 'Media sombra', ayuda: 'Sol de la mañana o luz filtrada por árboles o una galería.', consejo: 'En media sombra la tierra tarda más en secarse: tocala antes de regar.' },
  { id: 'interior', nombre: 'Interior luminoso', corto: 'Adentro', ayuda: 'Dentro de la casa, cerca de una ventana con buena luz.', consejo: 'Adentro, lo más importante es la luz: cerca de una ventana y lejos de la estufa.' },
];

const PRECIOS = [
  { id: 'hasta-8000', nombre: 'Hasta $8.000', min: 0, max: 8000 },
  { id: '8000-14000', nombre: '$8.000 a $14.000', min: 8000, max: 14000 },
  { id: 'mas-14000', nombre: 'Más de $14.000', min: 14000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacadas' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const maceta = (precio, stock) => [{ id: 'u', nombre: 'Maceta de cultivo', precio, stock }];

const PRODUCTOS = [
  {
    id: 'pino-limon', num: 1, nombre: 'Pino limón', latin: "Cupressus macrocarpa 'Goldcrest'", cat: 'pinos', luz: ['sol'],
    img: 'p-pino-limon', alt: 'Pinos limón en macetas del vivero, con el cartel de precio escrito a mano',
    destacado: true, cartel: true, real: true,
    desc: 'Conífera de follaje verde limón y forma de cono. Al rozarla deja un perfume cítrico. Va al sol, en una maceta grande o directo en tierra.',
    vars: maceta(8500, 14), claves: ['pino', 'conifera', 'limon', 'dorado', 'cerco', 'cupressus', 'goldcrest'],
  },
  {
    id: 'rosal-blanco', num: 2, nombre: 'Rosal de flor blanca', latin: 'Rosa', cat: 'flores', luz: ['sol'],
    img: 'p-rosal-blanco', alt: 'Rosal con flores blancas y pimpollos en maceta negra de cultivo',
    destacado: true,
    desc: 'Rosal en maceta con pimpollos y flores blancas. Pide sol directo y un riego profundo cuando la tierra está seca.',
    vars: maceta(12800, 6), claves: ['rosa', 'rosas', 'rosal', 'blanca', 'blanco', 'flor'],
  },
  {
    id: 'verbena', num: 3, nombre: 'Verbena rastrera', latin: 'Verbena', cat: 'flores', luz: ['sol'],
    img: 'p-verbena', alt: 'Verbena rastrera con racimos de flores violetas en maceta negra de cultivo',
    destacado: true, cartel: true,
    desc: 'Cubresuelos que se extiende y florece en racimos. Queda muy bien en bordes, canteros y macetas colgantes al sol.',
    vars: maceta(7300, 20), claves: ['verbena', 'rastrera', 'cubresuelo', 'violeta', 'flores', 'colgante'],
  },
  {
    id: 'festuca', num: 4, nombre: 'Festuca azul', latin: 'Festuca glauca', cat: 'pastos', luz: ['sol'],
    img: 'p-festuca', alt: 'Festuca azul, pasto ornamental de hojas finas gris azuladas, en maceta negra',
    destacado: true,
    desc: 'Pasto ornamental en mata, de hojas finas gris azuladas. Queda prolijo en bordes y en canteros con piedra.',
    vars: maceta(6900, 18), claves: ['festuca', 'pasto', 'pastos', 'ornamental', 'azul', 'gris', 'borde'],
  },
  {
    id: 'oreja-conejo', num: 5, nombre: 'Oreja de conejo', latin: 'Stachys byzantina', cat: 'pastos', luz: ['sol'],
    img: 'p-oreja-conejo', alt: 'Oreja de conejo de hojas plateadas y aterciopeladas en maceta negra de cultivo',
    desc: 'Hojas plateadas y suaves como terciopelo. Cubre el suelo en canteros al sol y combina con pastos y flores violetas.',
    vars: maceta(5800, 3), claves: ['oreja', 'conejo', 'stachys', 'plateada', 'cubresuelo', 'gris'],
  },
  {
    id: 'formio', num: 6, nombre: 'Formio bronce', latin: "Phormium tenax 'Bronze'", cat: 'pastos', luz: ['sol', 'media'],
    img: 'p-formio', alt: 'Formio de hojas largas y erguidas color bronce en maceta negra',
    destacado: true,
    desc: 'Hojas largas y erguidas color bronce. Le da altura y estructura a un cantero, al sol o a media sombra.',
    vars: maceta(14500, 7), claves: ['formio', 'phormium', 'bronce', 'follaje', 'hojas', 'cantero'],
  },
  {
    id: 'ave-paraiso', num: 7, nombre: 'Ave del paraíso', latin: 'Strelitzia reginae', cat: 'interior', luz: ['interior', 'sol'],
    img: 'p-ave-paraiso', alt: 'Ave del paraíso joven de hojas grandes y firmes en maceta negra de cultivo',
    desc: 'Hojas grandes y firmes que nacen desde la base. Adentro necesita mucha luz y en verano disfruta del sol afuera.',
    vars: maceta(16900, 5), claves: ['ave', 'paraiso', 'strelitzia', 'hojas', 'grande', 'interior'],
  },
  {
    id: 'loropetalum', num: 8, nombre: 'Loropetalum bordó', latin: 'Loropetalum chinense', cat: 'arbustos', luz: ['sol', 'media'],
    img: 'p-loropetalum', alt: 'Arbusto de hojas bordó en maceta negra de cultivo',
    destacado: true,
    desc: 'Arbusto compacto de hoja bordó. Sirve suelto, en grupo o como cerco bajo, al sol o a media sombra.',
    vars: maceta(13200, 9), claves: ['loropetalum', 'arbusto', 'bordo', 'rojo', 'cerco', 'bajo'],
  },
  {
    id: 'espatifilo', num: 9, nombre: 'Espatifilo', latin: 'Spathiphyllum', cat: 'interior', luz: ['interior', 'media'],
    img: 'p-espatifilo', alt: 'Espatifilo de hojas verde oscuro con flores blancas en maceta negra',
    destacado: true,
    desc: 'Hojas verde oscuro brillantes y flores blancas. Se adapta a interiores con luz indirecta y a galerías con sombra.',
    vars: maceta(9800, 12), claves: ['espatifilo', 'spathiphyllum', 'cala', 'interior', 'flor', 'blanca'],
  },
  {
    id: 'rosal-rojo', num: 10, nombre: 'Rosal de flor roja', latin: 'Rosa', cat: 'flores', luz: ['sol'],
    img: 'p-rosal-rojo', alt: 'Rosa roja de pétalos llenos en un rosal del vivero',
    real: true,
    desc: 'Rosal de flores rojas de pétalos llenos. La foto es de un rosal del vivero.',
    vars: maceta(12800, 8), claves: ['rosa', 'rosas', 'rosal', 'roja', 'rojo', 'flor'],
  },
  {
    id: 'ligustrina', num: 11, nombre: 'Ligustrina dorada', latin: "Ligustrum ovalifolium 'Aureum'", cat: 'arbustos', luz: ['sol', 'media'],
    img: 'p-ligustrina', alt: 'Ligustrina de hojas verdes con borde amarillo en el vivero',
    real: true,
    desc: 'Arbusto de hoja verde con borde amarillo, muy usado para cercos vivos. Se poda con facilidad.',
    vars: maceta(6500, 40), claves: ['ligustrina', 'ligustro', 'cerco', 'dorada', 'amarilla', 'arbusto'],
  },
  {
    id: 'cupressus', num: 12, nombre: 'Cupressus para cerco', latin: 'Cupressus', cat: 'pinos', luz: ['sol'],
    img: 'p-cupressus', alt: 'Hilera de cupressus verdes en el vivero, listos para armar un cerco',
    real: true,
    desc: 'Coníferas de crecimiento vertical para armar cercos y cortinas verdes al sol.',
    vars: maceta(11500, 25), claves: ['cupressus', 'cipres', 'pino', 'conifera', 'cerco', 'cortina'],
  },
  {
    id: 'stipa', num: 13, nombre: 'Stipa', latin: 'Nassella tenuissima', cat: 'pastos', luz: ['sol'],
    img: 'p-stipa', alt: 'Fila de stipas, pastos finos y verdes, en macetas negras del vivero',
    real: true,
    desc: 'Pasto fino que se mueve con el viento. Queda muy lindo en grupos, entre piedras o en bordes.',
    vars: maceta(5900, 30), claves: ['stipa', 'pasto', 'pastos', 'cabello', 'angel', 'ornamental'],
  },
  {
    id: 'gomero', num: 14, nombre: 'Gomero variegado', latin: 'Ficus elastica', cat: 'interior', luz: ['interior'],
    img: 'p-gomero', alt: 'Gomero de hojas grandes con manchas rosadas y crema en el invernadero del vivero',
    destacado: true, real: true,
    desc: 'Hojas grandes y brillantes con manchas rosadas y crema. Para un rincón luminoso de la casa.',
    vars: maceta(15800, 4), claves: ['gomero', 'ficus', 'variegado', 'rosado', 'interior', 'hojas'],
  },
  {
    id: 'helecho', num: 15, nombre: 'Helecho', latin: 'Nephrolepis exaltata', cat: 'interior', luz: ['interior', 'media'],
    img: 'p-helecho', alt: 'Helecho de frondas verde claro en el invernadero del vivero',
    real: true,
    desc: 'Frondas verde claro para galerías, baños con luz o interiores frescos. Le gusta la humedad.',
    vars: maceta(8900, 10), claves: ['helecho', 'nephrolepis', 'frondas', 'interior', 'galeria', 'humedad'],
  },
  {
    id: 'dieffenbachia', num: 16, nombre: 'Dieffenbachia', latin: 'Dieffenbachia', cat: 'interior', luz: ['interior'],
    img: 'p-dieffenbachia', alt: 'Dieffenbachia de hojas anchas verdes con el centro crema',
    real: true,
    desc: 'Hojas anchas verdes con el centro crema. Pide luz sin sol directo. Conviene ubicarla fuera del alcance de chicos y mascotas.',
    vars: maceta(10500, 6), claves: ['dieffenbachia', 'interior', 'hojas', 'crema', 'verde'],
  },
  {
    id: 'palo-agua', num: 17, nombre: 'Palo de agua', latin: 'Dracaena fragrans', cat: 'interior', luz: ['interior'],
    img: 'p-palo-agua', alt: 'Palo de agua con penachos de hojas rayadas verde y amarillo en macetas del vivero',
    real: true,
    desc: 'Tronco con penachos de hojas rayadas en verde y amarillo. Una planta alta y fácil para interiores luminosos.',
    vars: maceta(18900, 2), claves: ['palo', 'agua', 'dracaena', 'tronco', 'interior', 'alta'],
  },
];

const MOSAICO = ['pino-limon', 'verbena', 'rosal-blanco', 'festuca', 'formio', 'loropetalum', 'espatifilo', 'gomero'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const lugarDe = id => LUGARES.find(l => l.id === id) || null;
const varDe = (p, id) => p?.vars?.find(x => x.id === id) || null;
const varInicial = p => p?.vars?.find(x => x.stock > 0) || p?.vars?.[0] || null;
const precioDesde = p => Math.min(...(p?.vars || []).map(x => x.precio));
const numero = p => `Nº ${String(p.num).padStart(2, '0')}`;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  return !!r && p.vars.some(x => x.precio >= r.min && x.precio < r.max);
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.latin, p.cat, ...(p.luz || []).map(l => lugarDe(l)?.nombre || l),
    ...(p.claves || []), p.desc,
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), luz = lista(f.luz), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (luz.length && !luz.some(l => (p.luz || []).includes(l))) return false;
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
  KEY: 'amigosdelanaturaleza_cart',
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
  libre(id, v, items, salvo = null) {
    const usado = items.filter(i => i.id === id && i.v === v && claveLinea(i) !== salvo).reduce((s, i) => s + i.qty, 0);
    return Math.max(0, this.stock(id, v) - usado);
  },
  add(producto, v, qty = 1) {
    if (!producto || !varDe(producto, v)) return 0;
    const items = this.get();
    const libre = this.libre(producto.id, v, items);
    const n = Math.min(Math.max(1, Math.floor(qty) || 1), libre);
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
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, it.qty + this.libre(it.id, it.v, items)));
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
  sol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  media: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 12.65a4 4 0 0 0-5.93-4.13"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/></svg>',
  interior: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

let uidCard = 0;
function cardHTML(p, { tag = 'li', revelar = true, clase = '' } = {}) {
  const sel = varInicial(p);
  const uid = `${p.id}-${++uidCard}`;
  const pocas = sel && sel.stock > 0 && sel.stock <= 3;
  const a = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(36px)"' : '';
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${a}>
  <article class="planta" data-card="${esc(p.id)}">
    <button type="button" class="planta__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      <span class="planta__n">${numero(p)}</span>
      <span class="planta__luz" title="${esc((p.luz || []).map(l => lugarDe(l)?.nombre).join(' · '))}" aria-hidden="true">${(p.luz || []).map(l => ICO[l] || '').join('')}</span>
      ${p.real ? '<span class="planta__real">Foto del vivero</span>' : ''}
      <span class="planta__pocas" data-pocas${pocas ? '' : ' hidden'}>Quedan pocas</span>
    </button>
    <div class="planta__info">
      <p class="planta__latin">${esc(p.latin)}</p>
      <h3 class="planta__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <div class="planta__fila"><span class="planta__precio">${formatearPrecio(sel.precio)}</span><button type="button" class="planta__ya" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant id="cant-${esc(uid)}">
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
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
  const desktopMq = window.matchMedia('(min-width: 1081px)');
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 1081px)');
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

function pintarIds(cont, ids, opciones = {}) {
  if (!cont) return;
  const r = Tienda.consultar({ filtros: { ids }, limite: Math.min(ids.length, 8) });
  const orden = new Map(ids.map((id, i) => [id, i]));
  r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
  cont.innerHTML = r.items.map(p => cardHTML(p, opciones)).join('');
}

function initHome() {
  const mosaico = document.querySelector('[data-mosaico]');
  if (mosaico) pintarIds(mosaico, MOSAICO);
}

function initLugar() {
  document.querySelectorAll('[data-lugar]').forEach(raiz => {
    const tabs = [...raiz.querySelectorAll('[data-lugar-tab]')];
    const grid = raiz.querySelector('[data-lugar-grid]');
    const ver = raiz.querySelector('[data-lugar-ver]');
    const consejo = raiz.querySelector('[data-lugar-consejo]');
    const limite = Math.min(Number(raiz.dataset.limite) || 4, 8);
    const excluir = (raiz.dataset.excluir || '').split(',').filter(Boolean);
    if (!tabs.length || !grid) return;
    const pintar = (id, foco = false) => {
      const l = lugarDe(id) || LUGARES[0];
      tabs.forEach(t => {
        const on = t.dataset.lugarTab === l.id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && foco) t.focus();
      });
      grid.setAttribute('aria-labelledby', `lugar-tab-${l.id}`);
      let items = Tienda.consultar({ filtros: { luz: [l.id], excluir }, limite }).items;
      if (items.length < limite) {
        items = items.concat(Tienda.consultar({ filtros: { luz: [l.id], excluir: items.map(p => p.id), ids: excluir }, limite: limite - items.length }).items);
      }
      grid.innerHTML = items.map(p => cardHTML(p)).join('');
      if (consejo) consejo.textContent = l.consejo;
      if (ver) {
        ver.href = `${catalogoUrl()}?luz=${l.id}`;
        const n = Tienda.contar({ luz: [l.id] });
        const t = ver.querySelector('[data-lugar-ver-txt]');
        if (t) t.textContent = `Ver las ${n} plantas para ${l.nombre.toLowerCase()}`;
      }
      revelarNuevos(grid);
      refrescarST();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pintar(t.dataset.lugarTab));
      t.addEventListener('keydown', e => {
        const d = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
        if (d) { e.preventDefault(); pintar(tabs[(i + d + tabs.length) % tabs.length].dataset.lugarTab, true); }
        if (e.key === 'Home') { e.preventDefault(); pintar(tabs[0].dataset.lugarTab, true); }
        if (e.key === 'End') { e.preventDefault(); pintar(tabs[tabs.length - 1].dataset.lugarTab, true); }
      });
    });
    pintar(tabs.find(t => t.getAttribute('aria-selected') === 'true')?.dataset.lugarTab || 'sol');
  });
}

function initObra() {
  const sec = document.querySelector('[data-obra]');
  if (!sec) return;
  const pista = sec.querySelector('[data-obra-pista]') || sec;
  const caps = [...sec.querySelectorAll('[data-cap]')];
  const fotos = [...sec.querySelectorAll('[data-cap-foto]')];
  const marcas = [...sec.querySelectorAll('[data-cap-ir]')];
  const cuenta = sec.querySelector('[data-cap-cuenta]');
  const N = Math.min(caps.length, 4);
  if (!N) return;
  let actual = -1;
  const clamp = v => Math.max(0, Math.min(1, v));
  const activar = i => {
    if (i === actual) return;
    actual = i;
    caps.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.setAttribute('aria-hidden', String(k !== i)); });
    fotos.forEach((f, k) => f.classList.toggle('is-on', k === i));
    marcas.forEach((m, k) => {
      m.classList.toggle('is-on', k === i);
      m.classList.toggle('is-done', k < i);
      if (k === i) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current');
    });
    if (cuenta) cuenta.textContent = String(i + 1).padStart(2, '0');
  };
  let frame = 0;
  const update = () => {
    frame = 0;
    const total = pista.offsetHeight - window.innerHeight;
    const p = total > 0 ? clamp(-pista.getBoundingClientRect().top / total) : 0;
    const i = Math.min(N - 1, Math.floor(p * N * 0.9999));
    activar(i);
    const local = clamp(p * N - i);
    marcas.forEach((m, k) => m.style.setProperty('--lleno', k < i ? 1 : k === i ? local.toFixed(3) : 0));
    if (!reduceMotion) {
      const img = fotos[i]?.querySelector('img');
      if (img) img.style.transform = `scale(${(1.06 - local * 0.06).toFixed(4)})`;
    }
  };
  const pedir = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir, { passive: true });
  marcas.forEach((m, k) => m.addEventListener('click', () => {
    const total = pista.offsetHeight - window.innerHeight;
    const y = pista.getBoundingClientRect().top + window.scrollY + total * ((k + 0.5) / N);
    window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  update();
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
    return `- ${i.qty} x ${p.nombre}: ${formatearPrecio(x.precio * i.qty)}`;
  });
  return `Hola Amigos de la naturaleza! Quiero hacer este pedido al vivero:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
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
        <button type="button" class="linea__quitar" data-quitar="${esc(clave)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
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
  if (!x || x.stock <= 0) { showToast('Esa planta no tiene stock por ahora.'); return; }
  const n = Cart.add(p, x.id, Math.max(1, qty || 1));
  if (!n) showToast(`Ya tenés en el carrito todo el stock de ${p.nombre}.`);
  else if (!comprar) showToast(`${p.nombre} quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
}

function initAcciones() {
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
      const cant = card?.querySelector('[data-cant]');
      agregar(id, varInicial(getProducto(id))?.id, Number(cant?.value) || 1, { comprar: btn.hasAttribute('data-comprar'), origen: btn });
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
  const extra = relacionados.length < 3 ? Tienda.consultar({ filtros: { luz: p.luz, excluir: [p.id, ...relacionados.map(r => r.id)] }, limite: 3 - relacionados.length }).items : [];
  const rel = [...relacionados, ...extra];
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"><span class="qv__n">${numero(p)}</span>${p.real ? '<span class="planta__real">Foto del vivero</span>' : ''}</div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__latin">${esc(p.latin)}</p>
    <p class="qv__precio">${formatearPrecio(sel.precio)} <small>${esc(sel.nombre)}</small></p>
    <ul class="qv__luz">${(p.luz || []).map(l => { const x = lugarDe(l); return `<li>${ICO[l]}<span><strong>${esc(x.nombre)}</strong>${esc(x.ayuda)}</span></li>`; }).join('')}</ul>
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
    <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Amigos de la naturaleza! Quiero consultar por ${p.nombre}.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    ${rel.length ? `<div class="qv__rel"><p class="qv__rel-titulo">Combina con</p><ul>${rel.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioDesde(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function syncQv() {
  const p = getProducto(QV.id);
  if (!p || !QV.cont) return;
  const x = varInicial(p);
  const stock = QV.cont.querySelector('[data-qv-stock]');
  if (stock) stock.textContent = x.stock <= 0 ? 'Sin stock por ahora' : x.stock <= 3 ? `Quedan ${x.stock} en el vivero` : 'Disponible en el vivero';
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
    if (b && QV.el) { e.preventDefault(); abrirQV(b.dataset.qv, b); }
  });
  if (!QV.el) return;
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-qv]') || e.target === QV.el.querySelector('.qv__fondo')) { cerrarQV(); return; }
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, varInicial(getProducto(id))?.id, Number(cant?.value) || 1, { comprar, origen: QV.foco });
      if (cant) cant.value = 1;
    }
  });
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
  const grupos = ['cat', 'luz', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), luz: LUGARES.map(l => l.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], luz: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const lug = !cat && estado.luz.length === 1 ? lugarDe(estado.luz[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : lug ? `Plantas para ${lug.nombre.toLowerCase()}` : 'Plantas del vivero';
    if (miga) { miga.textContent = cat ? cat.nombre : lug ? lug.nombre : ''; miga.hidden = !(cat || lug); }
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
    if (contador) contador.textContent = total === 1 ? '1 planta' : `${total} plantas`;
    if (vacio) vacio.hidden = total > 0;
    if (mas) mas.hidden = !estado.cursor;
    revelarNuevos(grid);
    refrescarST();
  };
  const cambiar = () => { syncUrl(); syncControles(); pintar(true); };

  raiz.querySelectorAll('input[data-f]').forEach(i => i.addEventListener('change', () => {
    const g = i.dataset.f;
    if (i.type === 'radio') estado[g] = i.value ? [i.value] : [];
    else estado[g] = i.checked ? [...new Set([...estado[g], i.value])] : estado[g].filter(v => v !== i.value);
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
  const laminas = hero.querySelectorAll('[data-lamina]');
  if (laminas.length) {
    tl.from(laminas, { y: 70, opacity: 0, duration: 1.4, stagger: 0.12, clearProps: 'transform,opacity' }, 0);
    tl.from(hero.querySelectorAll('[data-lamina] img'), { scale: 1.12, duration: 1.8, stagger: 0.12, clearProps: 'scale' }, 0);
  }
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.09, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero__sello'), { scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.25)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.2)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.3)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.48)
    .from(hero.querySelectorAll('.hero-ctas .btn, .hero-chips a'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.hero-dato'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.75);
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
  initHome();
  initLugar();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initObra();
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
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, LUGARES, PRECIOS, ORDENES, MOSAICO, Cart, varDe, precioDesde, getProducto, Tienda, claveLinea };
}
