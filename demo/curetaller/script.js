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

const WSP = '5493534263241';
const WSP_TEXTO = 'Hola Curè Taller! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;
const consultaTexto = p => `Hola Curè Taller! Quiero consultar por: ${p.nombre}.`;

const CATEGORIAS = [
  { id: 'completos', nombre: 'Juegos completos', bajada: 'Todo el set en su caja' },
  { id: 'sets', nombre: 'Sets por herramienta', bajada: 'Llaves, tubos, pinzas y destornilladores' },
  { id: 'cajas', nombre: 'Cajas sin herramientas', bajada: 'Para ordenar las tuyas' },
];

const USOS = [
  { id: 'automotor', nombre: 'Automotor' },
  { id: 'motos', nombre: 'Motos' },
  { id: 'electrodomesticos', nombre: 'Electrodomésticos' },
  { id: 'electricidad', nombre: 'Electricidad' },
];

const PRECIOS = [
  { id: 'hasta-60', nombre: 'Hasta $60.000', min: 0, max: 60000 },
  { id: '60-150', nombre: '$60.000 a $150.000', min: 60000, max: 150000 },
  { id: 'mas-150', nombre: 'Más de $150.000', min: 150000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'piezas', nombre: 'Más piezas' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const TODOS_LOS_USOS = USOS.map(u => u.id);

const PRODUCTOS = [
  {
    id: 'juego-72', num: 1, nombre: 'Caja metálica con juego completo de 72 herramientas', cat: 'completos', usos: TODOS_LOS_USOS,
    precio: 306239, descuento: 22.74, stock: 10, piezas: 72, destacado: true, lanzamiento: true,
    img: 'p-caja-72', imgAlta: 'p-caja-72-alta',
    galeria: [
      { src: 'banco-taller', w: 1000, h: 1250, alt: 'El juego de 72 herramientas desplegado sobre un banco de trabajo', real: true },
      { src: 'real-deposito', w: 1000, h: 1167, alt: 'La caja metálica con sus bandejas abiertas, en el depósito', real: true },
    ],
    corto: 'Cromo vanadio · caja plegable con cinco divisiones',
    desc: 'Todo el juego en acero cromo vanadio, ordenado en una caja metálica plegable con cinco divisiones: tubos de 1/2" y 1/4" con sus criques, llaves fijas y estriadas, llaves Allen, pinzas, destornilladores, ruleta y cúter.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '72 herramientas y la caja'], ['Caja', 'Metálica plegable, cinco divisiones'], ['Detalles', 'Bisagras reforzadas, doble manija plegable, lugar para candado'], ['Ideal para', 'Automotor, motos, electrodomésticos y electricidad'], ['Envío', 'Gratis a todo el país por Correo Argentino']],
    contenido: ['17 tubos hexagonales de 1/2" (10 a 32 mm)', 'Crique, prolongador, mango de fuerza y cruceta de 1/2"', '10 tubos hexagonales de 1/4" (4 a 13 mm)', 'Crique, mango tipo destornillador y prolongador de 1/4"', '6 puntas con encastre de 1/4"', '12 llaves fijas y estriadas (8 a 19 mm)', '9 llaves Allen (1,5 a 10 mm)', 'Pinzas pico de loro, de apriete, de punta y de electricista', '5 destornilladores: 2 Phillips y 3 planos', 'Ruleta de 5 m y cúter de aluminio'],
    claves: ['set', 'kit', 'juego', 'caja', 'tubos', 'crique', 'llaves', 'allen', 'pinzas', 'destornilladores', 'ruleta', 'cuter', 'cromo', 'vanadio', 'completo', 'herramientas', 'plegable', 'lanzamiento'],
  },
  {
    id: 'maletin-completo', num: 2, nombre: 'Maletín con juego completo de herramientas', cat: 'completos', usos: ['automotor', 'motos', 'electrodomesticos'],
    precio: 259900, descuento: 0, stock: 6, piezas: 64,
    img: 'p-maletin-completo', imgAncha: 'hero-taller',
    corto: 'Llaves, tubos, pinzas, martillo y puntas',
    desc: 'Maletín rígido con cierres metálicos y todo el juego a la vista: llaves combinadas, pinzas, llave ajustable, destornilladores, tubos con crique, martillo, ruleta, llaves Allen y puntas.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '64'], ['Estuche', 'Maletín rígido con cierres metálicos'], ['Ideal para', 'Automotor, motos y electrodomésticos']],
    contenido: ['Llaves combinadas y llave ajustable', 'Pinzas y destornilladores', 'Tubos con crique y prolongador', 'Martillo, ruleta y cúter', 'Llaves Allen y puntas'],
    claves: ['maletin', 'valija', 'kit', 'juego', 'llaves', 'tubos', 'crique', 'pinzas', 'martillo', 'ruleta', 'allen', 'puntas', 'completo', 'herramientas'],
  },
  {
    id: 'valija-mecanico', num: 3, nombre: 'Valija de mecánico con llaves, tubos y pinzas', cat: 'completos', usos: ['automotor', 'motos'],
    precio: 189900, descuento: 0, stock: 8, piezas: 46, destacado: true,
    img: 'p-valija-mecanico',
    corto: 'Para el taller mecánico y la moto',
    desc: 'Valija negra con llaves combinadas, destornilladores, tubos con crique, pinzas, pinza pico de loro, martillo y cúter, cada pieza en su lugar.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '46'], ['Estuche', 'Valija rígida con cierres'], ['Ideal para', 'Automotor y motos']],
    contenido: ['Llaves combinadas', 'Destornilladores', 'Tubos con crique', 'Pinzas y pinza pico de loro', 'Martillo y cúter'],
    claves: ['valija', 'mecanico', 'mecanica', 'kit', 'juego', 'llaves', 'tubos', 'crique', 'pinzas', 'martillo', 'completo', 'herramientas', 'auto'],
  },
  {
    id: 'llaves-combinadas', num: 4, nombre: 'Juego de llaves combinadas en valija', cat: 'sets', usos: ['automotor', 'motos'],
    precio: 98700, descuento: 0, stock: 12, piezas: 18,
    img: 'p-llaves-combinadas',
    corto: 'Fijas de un lado, estriadas del otro',
    desc: 'Diez llaves combinadas en la tapa y ocho más grandes abajo, fijas de un lado y estriadas del otro, en una valija con cierres.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '18 llaves'], ['Estuche', 'Valija con cierres'], ['Ideal para', 'Automotor y motos']],
    contenido: ['10 llaves combinadas chicas', '8 llaves combinadas grandes'],
    claves: ['llaves', 'combinadas', 'fijas', 'estriadas', 'valija', 'juego', 'set'],
  },
  {
    id: 'juego-tubos', num: 5, nombre: 'Juego de tubos con crique en estuche metálico', cat: 'sets', usos: ['automotor', 'motos'],
    precio: 64900, descuento: 0, stock: 15, piezas: 22,
    img: 'p-juego-tubos',
    corto: 'Tubos de dos medidas, crique y prolongadores',
    desc: 'Estuche metálico con tubos hexagonales de dos medidas, crique con mango de goma, prolongadores y cardán.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '22'], ['Estuche', 'Metálico con cierres'], ['Ideal para', 'Automotor y motos']],
    contenido: ['Tubos hexagonales grandes y chicos', 'Crique con mango de goma', 'Prolongadores y cardán'],
    claves: ['tubos', 'crique', 'criquet', 'bocallaves', 'prolongador', 'cardan', 'estuche', 'juego', 'set'],
  },
  {
    id: 'valija-aluminio', num: 6, nombre: 'Valija de aluminio con pinzas y destornilladores', cat: 'sets', usos: ['electricidad', 'electrodomesticos'],
    precio: 118400, descuento: 0, stock: 5, piezas: 13,
    img: 'p-valija-aluminio',
    corto: 'Cinco pinzas y ocho destornilladores',
    desc: 'Valija de aluminio con cinco pinzas en la tapa y ocho destornilladores abajo, sujetos con elástico para que no se muevan.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '13'], ['Estuche', 'Valija de aluminio'], ['Ideal para', 'Electricidad y electrodomésticos']],
    contenido: ['5 pinzas', '8 destornilladores'],
    claves: ['valija', 'aluminio', 'pinzas', 'destornilladores', 'electricista', 'set', 'juego'],
  },
  {
    id: 'destornilladores-pinzas', num: 7, nombre: 'Set de destornilladores y pinzas en caja naranja', cat: 'sets', usos: ['electricidad', 'electrodomesticos'],
    precio: 72500, descuento: 0, stock: 9, piezas: 8,
    img: 'p-destornilladores-pinzas',
    corto: 'Mango bimaterial y caja con cierres',
    desc: 'Cinco destornilladores con mango bimaterial en la tapa y tres pinzas abajo, en una caja metálica naranja con cierres.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '8'], ['Caja', 'Metálica con cierres'], ['Ideal para', 'Electricidad y electrodomésticos']],
    contenido: ['5 destornilladores', '3 pinzas'],
    claves: ['destornilladores', 'pinzas', 'caja', 'naranja', 'set', 'juego', 'electricista'],
  },
  {
    id: 'allen-puntas', num: 8, nombre: 'Set de llaves Allen y puntas con mango', cat: 'sets', usos: ['motos', 'electrodomesticos'],
    precio: 39900, descuento: 0, stock: 20, piezas: 26,
    img: 'p-allen-puntas',
    corto: 'Allen, puntas intercambiables y mango',
    desc: 'Caja metálica naranja con llaves Allen, puntas intercambiables y un mango con encastre para usarlas.',
    specs: [['Material', 'Acero cromo vanadio'], ['Piezas', '26'], ['Caja', 'Metálica con cierre'], ['Ideal para', 'Motos y electrodomésticos']],
    contenido: ['Llaves Allen', 'Puntas intercambiables', 'Mango con encastre'],
    claves: ['allen', 'hexagonales', 'puntas', 'mango', 'caja', 'set', 'juego'],
  },
  {
    id: 'caja-metalica', num: 9, nombre: 'Caja metálica de un cuerpo, sin herramientas', cat: 'cajas', usos: TODOS_LOS_USOS,
    precio: 34900, descuento: 0, stock: 14, piezas: 0,
    img: 'p-caja-metalica',
    corto: 'Para ordenar las herramientas que ya tenés',
    desc: 'Caja de chapa naranja con manija de goma y dos cierres metálicos, para ordenar las herramientas que ya tenés.',
    specs: [['Material', 'Chapa pintada'], ['Cierres', 'Dos, metálicos'], ['Manija', 'Con goma'], ['Contenido', 'Vacía']],
    contenido: [],
    claves: ['caja', 'vacia', 'metalica', 'chapa', 'organizador', 'naranja'],
  },
];

const MOSAICO = ['valija-mecanico', 'maletin-completo', 'llaves-combinadas', 'juego-tubos', 'valija-aluminio', 'destornilladores-pinzas', 'allen-puntas', 'caja-metalica'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const usoDe = id => USOS.find(u => u.id === id) || null;
const piezasTxt = p => (p.piezas > 0 ? `${p.piezas} ${p.piezas === 1 ? 'pieza' : 'piezas'}` : 'Caja vacía');
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.corto, p.desc, ...(p.usos || []).map(u => usoDe(u)?.nombre), ...(p.specs || []).map(s => s[1]), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), uso = lista(f.uso), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (uso.length && !uso.some(u => (p.usos || []).includes(u))) return false;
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
      case 'piezas': return (a, b) => (b.piezas || 0) - (a.piezas || 0) || desempate(a, b);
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
  KEY: 'curetaller_cart',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, qty = 1) {
    if (!producto || producto.stock <= 0) return false;
    const items = this.get();
    const existing = items.find(i => i.id === producto.id);
    if (existing) existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else items.push({ id: producto.id, qty: Math.min(qty, producto.stock ?? 99) });
    this.save(items);
    return true;
  },
  setQty(id, qty) {
    const items = this.get(); const it = items.find(i => i.id === id); if (!it) return;
    const p = getProducto(id); it.qty = Math.max(1, Math.min(qty, p?.stock ?? 99)); this.save(items);
  },
  remove(id) { this.save(this.get().filter(i => i.id !== id)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const p = getProducto(i.id);
      if (!p || p.stock <= 0) { changed = true; return false; }
      if (i.qty > p.stock) { i.qty = p.stock; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/></svg>',
  tuerca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.6l8.2 4.7v9.4L12 21.4l-8.2-4.7V7.3z"/><circle cx="12" cy="12" r="3.2"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');

function badgesHTML(p) {
  const b = [];
  if (p.lanzamiento) b.push('<span class="badge badge--lanz">Lanzamiento</span>');
  if (p.descuento > 0) b.push(`<span class="badge badge--oferta">-${Math.round(p.descuento)}%</span>`);
  if (p.stock > 0 && p.stock <= 4) b.push('<span class="badge">Últimas unidades</span>');
  return b.length ? `<div class="card__badges">${b.join('')}</div>` : '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function cardHTML(p, { estilo = modelo() === '2' ? 'bandeja' : 'vitrina', tag = 'li', revelar = true, acciones = 'simple', variante = '' } = {}) {
  const reveal = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(40px)"' : '';
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas"> al carrito</span></span></button>`;
  const botones = acciones === 'completas'
    ? `<div class="prod-actions">${stepperHTML(p)}${add}</div><button type="button" class="prod-comprar" data-comprar="${esc(p.id)}">Comprar ahora</button>`
    : `<div class="prod-actions">${add}</div>`;
  const ancha = variante === 'ancha' && p.imgAncha;
  const src = ancha ? `images/${p.imgAncha}-chica.webp` : variante === 'grande' ? imgGrande(p) : imgChica(p);
  const [w, h] = ancha ? [960, 540] : variante === 'grande' ? [1000, 1000] : [560, 560];
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${src}" alt="${esc(p.nombre)}" width="${w}" height="${h}" decoding="async"></button>`;
  const clase = `card card--${estilo}${variante ? ' card--' + variante : ''}`;
  if (estilo === 'bandeja') {
    const hex = p.piezas > 0 ? `<span class="card__hex" aria-hidden="true"><b>${p.piezas}</b>piezas</span>` : '';
    return `<${tag} class="${clase}"${reveal}><div class="card__marco">${foto}${badgesHTML(p)}${hex}</div><div class="card__info"><p class="card__meta">${esc(catDe(p.cat).nombre)}</p><h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>${precioHTML(p)}${botones}</div></${tag}>`;
  }
  return `<${tag} class="${clase}"${reveal}><div class="card__marco">${foto}${badgesHTML(p)}</div><div class="card__info"><p class="card__meta">${piezasTxt(p)}</p><h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>${precioHTML(p)}${botones}</div></${tag}>`;
}

function filaHTML(p) {
  const usos = (p.usos || []).map(u => usoDe(u)?.nombre).filter(Boolean).join(' · ');
  return `<li class="fila" data-animate="subir" style="opacity:0;transform:translateY(32px)">
    <button type="button" class="fila__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button>
    <div class="fila__info"><p class="fila__meta">${esc(catDe(p.cat).nombre)}</p><h3 class="fila__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3><p class="fila__usos">${esc(usos)}</p></div>
    <p class="fila__piezas"><b>${p.piezas > 0 ? p.piezas : '—'}</b><span>${p.piezas > 0 ? 'piezas' : 'vacía'}</span></p>
    ${precioHTML(p, 'fila__precio')}
    <button type="button" class="fila__add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">${ICO.carro}<span>Agregar</span></button>
  </li>`;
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
    el.textContent = el.dataset.conTexto !== undefined ? `${n} ${n === 1 ? 'producto' : 'productos'}` : n;
  });
}

function initMosaico() {
  const ul = document.querySelector('[data-mosaico]');
  if (!ul) return;
  const { items } = Tienda.consultar({ filtros: { ids: MOSAICO }, limite: MOSAICO.length });
  const orden = MOSAICO.map(id => items.find(p => p.id === id)).filter(Boolean);
  ul.innerHTML = orden.map((p, i) => cardHTML(p, { estilo: 'vitrina', variante: i === 0 ? 'grande' : i === 1 && p.imgAncha ? 'ancha' : '' })).join('');
}

function initLista() {
  const ul = document.querySelector('[data-lista]');
  if (!ul) return;
  const { items } = Tienda.consultar({ filtros: { excluir: ['juego-72'] }, limite: 8 });
  ul.innerHTML = items.map(filaHTML).join('');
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
  const lineas = items.map(i => { const p = getProducto(i.id); return p ? `- ${i.qty} x ${p.nombre}: ${formatearPrecio(precioFinal(p) * i.qty)}` : ''; }).filter(Boolean);
  return wspLink(`Hola Curè Taller! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())} (envío gratis por Correo Argentino)`);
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
    return `<li class="linea" data-linea="${esc(p.id)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">${piezasTxt(p)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  const sub = Cart.total();
  Drawer.panel.querySelector('[data-resumen]').innerHTML = `<div><dt>Productos</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Envío por Correo Argentino</dt><dd class="drawer__gratis">Gratis</dd></div><div class="drawer__total"><dt>Total</dt><dd>${formatearPrecio(sub)}</dd></div>`;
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
      const it = Cart.get().find(i => i.id === li.dataset.linea);
      if (it) Cart.setQty(it.id, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty = 1, { comprar = false } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty)) { showToast('Este producto está sin stock por ahora. Escribinos y te avisamos.'); return; }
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
    const cont = b.closest('.card, .fila, .qv__compra, .juego__compra') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    agregar(id, n, { comprar: !!comprar });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const fotos = [{ src: p.img, w: 1000, h: 1000, alt: p.nombre, real: false }, ...(p.galeria || [])];
  const miniaturas = fotos.length > 1
    ? `<div class="qv__minis" role="group" aria-label="Fotos del producto">${fotos.map((f, i) => `<button type="button" class="qv__mini" data-qv-foto="${i}" aria-pressed="${i === 0}" aria-label="Ver foto ${i + 1}${f.real ? ', foto real' : ''}"><img src="images/${f.src}-chica.webp" alt="" width="96" height="96"></button>`).join('')}</div>`
    : '';
  const usos = (p.usos || []).map(u => `<li>${esc(usoDe(u)?.nombre)}</li>`).join('');
  const contenido = (p.contenido || []).length ? `<div class="qv__contenido"><p class="qv__sub">Qué trae</p><ul>${p.contenido.map(c => `<li>${ICO.tuerca}<span>${esc(c)}</span></li>`).join('')}</ul></div>` : '';
  return `<div class="qv__grid">
    <div class="qv__galeria" data-qv-fotos='${esc(JSON.stringify(fotos.map(f => ({ src: f.src, w: f.w, h: f.h, alt: f.alt, real: !!f.real }))))}'>
      <div class="qv__foto"><img src="images/${fotos[0].src}.webp" alt="${esc(fotos[0].alt)}" width="${fotos[0].w}" height="${fotos[0].h}" data-qv-img><span class="qv__real" data-qv-real hidden>Foto real</span>${badgesHTML(p)}</div>
      ${miniaturas}
    </div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)} · ${piezasTxt(p)}</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      ${precioHTML(p, 'qv__precio')}
      ${p.lanzamiento ? '<p class="qv__nota">Precio de lanzamiento</p>' : ''}
      <p class="qv__desc">${esc(p.desc)}</p>
      ${usos ? `<ul class="qv__usos" aria-label="Ideal para">${usos}</ul>` : ''}
      <div class="qv__compra">${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <p class="qv__envio">Envío gratis a todo el país por Correo Argentino</p>
      ${contenido}
      <dl class="qv__specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <a class="qv__wsp" href="${wspLink(consultaTexto(p))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">También te puede servir</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(precioFinal(o))}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre,
    image: `https://gokywebs.com/demo/curetaller/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'Curè Taller' }, material: 'Acero cromo vanadio',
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
    const mini = e.target.closest('[data-qv-foto]');
    if (mini) {
      const gal = mini.closest('[data-qv-fotos]');
      let fotos = [];
      try { fotos = JSON.parse(gal.dataset.qvFotos); } catch { fotos = []; }
      const f = fotos[Number(mini.dataset.qvFoto)];
      const img = gal.querySelector('[data-qv-img]');
      if (!f || !img) return;
      img.src = `images/${f.src}.webp`; img.alt = f.alt; img.width = f.w; img.height = f.h;
      gal.querySelector('[data-qv-real]').hidden = !f.real;
      gal.querySelectorAll('[data-qv-foto]').forEach(b => b.setAttribute('aria-pressed', String(b === mini)));
    }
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
  const grupos = ['cat', 'uso', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), uso: USOS.map(u => u.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], uso: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const uso = !cat && estado.uso.length === 1 ? usoDe(estado.uso[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : uso ? `Para ${uso.nombre.toLowerCase()}` : 'Toda la tienda';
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
    if (contador) contador.textContent = total === 1 ? '1 producto' : `${total} productos`;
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
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, skewX: -6, duration: 1.2, clearProps: 'transform' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hero-dato'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.65);
  const sello = hero.querySelector('.sello');
  if (sello) tl.from(sello, { rotate: -60, scale: 0.92, opacity: 0, duration: 1.3, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.7);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initMosaico();
  initLista();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initTabs();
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
