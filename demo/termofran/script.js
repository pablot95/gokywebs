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

const WSP = '5491155867310';
const WSP_TEXTO = 'Hola TermoFran! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;
const consultaTexto = p => `Hola TermoFran! Quiero consultar por: ${p.nombre}.`;

const CATEGORIAS = [
  { id: 'licuadoras', nombre: 'Licuadoras', bajada: 'De vaso de vidrio, de acero y personales' },
  { id: 'procesadoras', nombre: 'Procesadoras', bajada: 'Procesadoras y picadoras' },
  { id: 'batidoras', nombre: 'Batidoras', bajada: 'Planetarias y de mano' },
];

const COLORES = [
  { id: 'negro', nombre: 'Negro', hex: '#1F1D1B' },
  { id: 'blanco', nombre: 'Blanco', hex: '#F7F4EE' },
  { id: 'acero', nombre: 'Acero', hex: '#A7A9A8' },
  { id: 'gris', nombre: 'Gris', hex: '#6B6D6F' },
  { id: 'rojo', nombre: 'Rojo', hex: '#9E3430' },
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
  { id: 'mayor-asc', nombre: 'Menor precio por mayor' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const PRODUCTOS = [
  {
    id: 'batidora-roja', num: 1, nombre: 'Batidora planetaria de 5 L con bol de acero', cat: 'batidoras', color: 'rojo',
    precio: 289900, mayor: 249900, minMayor: 3, stock: 12, destacado: true,
    img: 'p-batidora-roja', corto: '1200 W · bol de acero de 5 L',
    desc: 'Cabezal que se levanta para cambiar los accesorios, bol de acero inoxidable de 5 litros con manija y batidor de alambre. Perilla de velocidades con pulso para masas, cremas y merengues.',
    specs: [['Potencia', '1200 W'], ['Bol', 'Acero inoxidable, 5 L'], ['Accesorio', 'Batidor de alambre'], ['Velocidades', '6 + pulso'], ['Color', 'Rojo']],
    claves: ['planetaria', 'amasadora', 'bol', 'merengue', 'crema', 'torta', 'reposteria', 'cocina', 'roja'],
  },
  {
    id: 'licuadora-vidrio', num: 2, nombre: 'Licuadora con vaso de vidrio de 1,5 L', cat: 'licuadoras', color: 'negro',
    precio: 89900, mayor: 76400, minMayor: 6, stock: 36, destacado: true,
    img: 'p-licuadora-vidrio', corto: '600 W · vaso de vidrio de 1,5 L',
    desc: 'Vaso de vidrio grueso con tapa y medidor, cuchilla de cuatro hojas en acero inoxidable y base negra con perilla de dos velocidades y pulso.',
    specs: [['Potencia', '600 W'], ['Vaso', 'Vidrio, 1,5 L'], ['Cuchilla', 'Cuatro hojas de acero inoxidable'], ['Velocidades', '2 + pulso'], ['Color', 'Negro']],
    claves: ['licuado', 'jugo', 'smoothie', 'batido', 'vaso', 'vidrio', 'negra'],
  },
  {
    id: 'procesadora-gris', num: 3, nombre: 'Procesadora multifunción de 2 L', cat: 'procesadoras', color: 'gris',
    precio: 164900, mayor: 139900, minMayor: 4, stock: 14, destacado: true,
    img: 'p-procesadora-gris', corto: '800 W · bol de 2 L',
    desc: 'Bol transparente de 2 litros con manija, tubo de carga con empujador y cuchilla de acero. Base gris y acero con perilla de velocidades para picar, rallar y mezclar.',
    specs: [['Potencia', '800 W'], ['Bol', 'Transparente, 2 L'], ['Incluye', 'Cuchilla de acero y empujador'], ['Velocidades', '2 + pulso'], ['Color', 'Gris']],
    claves: ['procesador', 'picar', 'rallar', 'verduras', 'masa', 'multiprocesadora', 'cocina'],
  },
  {
    id: 'licuadora-personal', num: 4, nombre: 'Licuadora personal con vaso para llevar', cat: 'licuadoras', color: 'blanco',
    precio: 54900, mayor: 46500, minMayor: 6, stock: 48,
    img: 'p-licuadora-personal', corto: '300 W · vaso de 600 ml',
    desc: 'Se licúa en el mismo vaso y se lleva con la tapa de pico: ideal para licuados y batidos de una porción. Base blanca compacta con botón de un toque.',
    specs: [['Potencia', '300 W'], ['Vaso', 'Plástico libre de BPA, 600 ml'], ['Tapa', 'Con pico para llevar'], ['Uso', 'Un toque'], ['Color', 'Blanco']],
    claves: ['personal', 'portatil', 'smoothie', 'batido', 'proteina', 'gimnasio', 'llevar', 'blanca'],
  },
  {
    id: 'batidora-negra', num: 5, nombre: 'Batidora planetaria de 5,5 L con gancho amasador', cat: 'batidoras', color: 'negro',
    precio: 299900, mayor: 259900, minMayor: 3, stock: 9,
    img: 'p-batidora-negra', corto: '1300 W · bol de acero de 5,5 L',
    desc: 'Cuerpo negro brillante con cabezal rebatible, bol de acero de 5,5 litros y gancho amasador para pan y pizza. Perilla de velocidades con pulso.',
    specs: [['Potencia', '1300 W'], ['Bol', 'Acero inoxidable, 5,5 L'], ['Accesorio', 'Gancho amasador'], ['Velocidades', '6 + pulso'], ['Color', 'Negro']],
    claves: ['planetaria', 'amasadora', 'pan', 'pizza', 'masa', 'gancho', 'bol', 'negra'],
  },
  {
    id: 'picadora', num: 6, nombre: 'Picadora eléctrica con vaso de vidrio de 1 L', cat: 'procesadoras', color: 'negro',
    precio: 46900, mayor: 39900, minMayor: 6, stock: 40,
    img: 'p-picadora', corto: '400 W · vaso de vidrio de 1 L',
    desc: 'Vaso de vidrio de 1 litro con cuchilla doble de acero y motor arriba que se acciona con la mano. Para picar cebolla, ajo, carne y frutos secos en segundos.',
    specs: [['Potencia', '400 W'], ['Vaso', 'Vidrio, 1 L'], ['Cuchilla', 'Doble, de acero inoxidable'], ['Uso', 'Presionando el motor'], ['Color', 'Negro']],
    claves: ['picadora', 'chopper', 'picar', 'cebolla', 'ajo', 'carne', 'nueces', 'procesadora'],
  },
  {
    id: 'licuadora-acero', num: 7, nombre: 'Licuadora de acero con vaso de vidrio de 1,75 L', cat: 'licuadoras', color: 'acero',
    precio: 129900, mayor: 109900, minMayor: 6, stock: 24,
    img: 'p-licuadora-acero', corto: '1000 W · vaso de vidrio de 1,75 L',
    desc: 'Base de acero cepillado con perilla metálica, vaso de vidrio de 1,75 litros con tapa medidora y cuchilla de seis hojas para hielo y licuados espesos.',
    specs: [['Potencia', '1000 W'], ['Vaso', 'Vidrio, 1,75 L'], ['Cuchilla', 'Seis hojas, pica hielo'], ['Velocidades', '3 + pulso'], ['Color', 'Acero']],
    claves: ['licuado', 'hielo', 'jugo', 'vaso', 'vidrio', 'acero', 'inoxidable', 'potente'],
  },
  {
    id: 'procesadora-blanca', num: 8, nombre: 'Procesadora compacta de 1,2 L', cat: 'procesadoras', color: 'blanco',
    precio: 99900, mayor: 84900, minMayor: 4, stock: 20,
    img: 'p-procesadora-blanca', corto: '500 W · bol de 1,2 L',
    desc: 'Procesadora chica para la cocina de todos los días: bol transparente de 1,2 litros con manija, tubo de carga y cuchilla de acero. Base blanca con perilla.',
    specs: [['Potencia', '500 W'], ['Bol', 'Transparente, 1,2 L'], ['Incluye', 'Cuchilla de acero y empujador'], ['Velocidades', '2 + pulso'], ['Color', 'Blanco']],
    claves: ['procesador', 'compacta', 'picar', 'rallar', 'verduras', 'cocina', 'blanca'],
  },
  {
    id: 'batidora-mano', num: 9, nombre: 'Batidora de mano de 5 velocidades', cat: 'batidoras', color: 'blanco',
    precio: 39900, mayor: 33900, minMayor: 6, stock: 60,
    img: 'p-batidora-mano', corto: '300 W · dos batidores de acero',
    desc: 'Liviana y fácil de guardar: cinco velocidades con turbo y dos batidores de acero que se sacan con un botón. Para cremas, claras y masas livianas.',
    specs: [['Potencia', '300 W'], ['Velocidades', '5 + turbo'], ['Accesorios', 'Dos batidores de acero'], ['Expulsión', 'Con un botón'], ['Color', 'Blanco']],
    claves: ['batidora', 'mano', 'manual', 'claras', 'crema', 'torta', 'reposteria', 'blanca'],
  },
];

const RAIL = ['batidora-roja', 'licuadora-vidrio', 'procesadora-gris', 'licuadora-personal', 'batidora-negra', 'picadora', 'licuadora-acero', 'procesadora-blanca'];
const MOSTRADOR = {
  licuadoras: ['licuadora-personal', 'licuadora-vidrio', 'licuadora-acero'],
  procesadoras: ['picadora', 'procesadora-gris', 'procesadora-blanca'],
  batidoras: ['batidora-mano', 'batidora-roja', 'batidora-negra'],
};

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioUnit = (p, qty = 1) => (p.mayor && qty >= p.minMayor ? p.mayor : p.precio);
const ahorroPct = p => Math.round((1 - p.mayor / p.precio) * 100);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const colorDe = id => COLORES.find(c => c.id === id) || null;
const unidades = n => `${n} ${n === 1 ? 'unidad' : 'unidades'}`;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  return p.precio >= r.min && p.precio < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.corto, p.desc, colorDe(p.color)?.nombre, ...(p.specs || []).map(s => s[1]), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), color = lista(f.color), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (color.length && !color.includes(p.color)) return false;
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
      case 'precio-asc': return (a, b) => a.precio - b.precio || desempate(a, b);
      case 'precio-desc': return (a, b) => b.precio - a.precio || desempate(a, b);
      case 'mayor-asc': return (a, b) => (a.mayor || a.precio) - (b.mayor || b.precio) || desempate(a, b);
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
  KEY: 'termofran_cart',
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
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioUnit(p, i.qty) * i.qty : s; }, 0); },
  totalMenor() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + p.precio * i.qty : s; }, 0); },
  ahorro() { return this.totalMenor() - this.total(); },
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

function estadoMayor(p, qty) {
  if (qty >= p.minMayor) return { aplicado: true, faltan: 0, texto: `Precio por mayor aplicado: ${formatearPrecio(p.mayor)} c/u` };
  const faltan = p.minMayor - qty;
  return { aplicado: false, faltan, texto: `Sumá ${unidades(faltan)} más y pagás ${formatearPrecio(p.mayor)} c/u` };
}

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  caja: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5"/><path d="M12 12v9"/><path d="M12 12L4 7.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5l10 -10"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');

function etiquetaHTML(p, cls = '') {
  return `<p class="etq${cls ? ' ' + cls : ''}"><span class="etq__menor"><small><span class="etq__por">Por </span>menor</small><b>${formatearPrecio(p.precio)}</b><em>desde 1 u.</em></span><span class="etq__mayor"><small><span class="etq__por">Por </span>mayor</small><b>${formatearPrecio(p.mayor)}</b><em>desde ${p.minMayor} u.</em></span></p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function cardHTML(p, { tag = 'li', revelar = true, acciones = 'simple' } = {}) {
  const reveal = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(40px)"' : '';
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas"> al carrito</span></span></button>`;
  const botones = acciones === 'completas'
    ? `<div class="prod-actions">${stepperHTML(p)}${add}</div>`
    : `<div class="prod-actions">${add}</div>`;
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button>`;
  const chip = `<span class="card__chip">-${ahorroPct(p)}% por mayor</span>`;
  const pocas = p.stock > 0 && p.stock <= 10 ? '<span class="card__chip card__chip--stock">Últimas unidades</span>' : '';
  return `<${tag} class="card"${reveal}><div class="card__marco">${foto}<div class="card__chips">${chip}${pocas}</div></div><div class="card__info"><p class="card__meta">${esc(p.corto)}</p><h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>${etiquetaHTML(p)}${botones}</div></${tag}>`;
}

function filaHTML(p, { revelar = true } = {}) {
  const reveal = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  const col = colorDe(p.color);
  return `<li class="fila"${reveal}>
    <button type="button" class="fila__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button>
    <div class="fila__info"><p class="fila__meta">${esc(catDe(p.cat).nombre)}${col ? ` · <i style="--c:${col.hex}"></i>${esc(col.nombre)}` : ''}</p><h3 class="fila__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3><p class="fila__corto">${esc(p.corto)}</p></div>
    ${etiquetaHTML(p, 'etq--fila')}
    <div class="fila__acciones">${stepperHTML(p)}<button type="button" class="fila__add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al pedido">${ICO.carro}<span>Agregar</span></button></div>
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
    const n = el.dataset.nCat ? Tienda.contar({ cat: [el.dataset.nCat] }) : Tienda.contar({});
    el.textContent = el.dataset.conTexto !== undefined ? `${n} ${n === 1 ? 'producto' : 'productos'}` : n;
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
  const { items } = Tienda.consultar({ filtros: { ids: RAIL }, limite: RAIL.length });
  const orden = RAIL.map(id => items.find(p => p.id === id)).filter(Boolean);
  track.innerHTML = orden.map(p => `<li class="rail__item" data-animate="der" style="opacity:0;transform:translateX(40px)">${cardHTML(p, { tag: 'article', revelar: false })}</li>`).join('');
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

function initMostrador() {
  const m = document.querySelector('[data-mostrador]');
  if (!m) return;
  const tabs = [...m.querySelectorAll('[data-fam-tab]')];
  const slides = [...m.querySelectorAll('[data-fam]')];
  const ver = m.querySelector('[data-fam-ver]');
  if (!tabs.length || slides.length !== Object.keys(MOSTRADOR).length) return;
  const DUR = 5600;
  let actual = 0;
  let timer = 0;
  let pausado = false;
  let manual = false;
  const mostrar = (i, foco = false) => {
    actual = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => {
      const on = k === actual;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.remove('corre');
    });
    slides.forEach((s, k) => {
      const on = k === actual;
      s.classList.toggle('activa', on);
      s.inert = !on;
    });
    const fam = slides[actual].dataset.fam;
    if (ver) { ver.href = `catalogo${modelo() === '2' ? '-2' : ''}.html?cat=${fam}`; ver.querySelector('span').textContent = `Ver ${catDe(fam).nombre.toLowerCase()}`; }
    if (foco) tabs[actual].focus();
    programar();
  };
  const programar = () => {
    clearTimeout(timer);
    if (reduceMotion || pausado || manual) return;
    const t = tabs[actual];
    void t.offsetWidth;
    t.classList.add('corre');
    timer = setTimeout(() => mostrar(actual + 1), DUR);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { manual = true; mostrar(i); });
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); manual = true; mostrar(actual + d, true); }
    });
  });
  const pausar = v => { pausado = v; if (v) { clearTimeout(timer); tabs[actual].classList.remove('corre'); } else programar(); };
  m.addEventListener('mouseenter', () => pausar(true));
  m.addEventListener('mouseleave', () => pausar(false));
  m.addEventListener('focusin', () => pausar(true));
  m.addEventListener('focusout', e => { if (!m.contains(e.relatedTarget)) pausar(false); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { if (!en.isIntersecting) pausar(true); else if (!m.matches(':hover') && !m.contains(document.activeElement)) pausar(false); }).observe(m);
  }
  mostrar(0);
}

function initListaHome() {
  const ul = document.querySelector('[data-lista]');
  if (!ul) return;
  const tabs = [...document.querySelectorAll('[data-lista-tab]')];
  const ver = document.querySelector('[data-lista-ver]');
  const pintar = cat => {
    const f = cat ? { cat: [cat] } : {};
    const { items } = Tienda.consultar({ filtros: f, limite: 8 });
    ul.innerHTML = items.map(p => filaHTML(p)).join('');
    const total = Tienda.contar(f);
    if (ver) {
      ver.href = `catalogo-2.html${cat ? `?cat=${cat}` : ''}`;
      ver.querySelector('span').textContent = cat ? `Ver ${catDe(cat).nombre.toLowerCase()} en el catálogo` : `Ver los ${total} productos en el catálogo`;
    }
    revelarNuevos(ul);
    refrescarST();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      tabs.forEach(o => { o.setAttribute('aria-selected', String(o === t)); o.tabIndex = o === t ? 0 : -1; });
      pintar(t.dataset.listaTab);
    });
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); const o = tabs[(i + d + tabs.length) % tabs.length]; o.click(); o.focus(); }
    });
  });
  const { items } = Tienda.consultar({ limite: 8 });
  ul.innerHTML = items.map(p => filaHTML(p)).join('');
}

function lineasPedidoHTML(items, { chico = false } = {}) {
  return items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    const st = estadoMayor(p, i.qty);
    const u = precioUnit(p, i.qty);
    return `<li class="linea${chico ? ' linea--chica' : ''}" data-linea="${esc(p.id)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">${i.qty} × ${formatearPrecio(u)}</p>
        <p class="linea__mayor${st.aplicado ? ' es-mayor' : ''}">${st.aplicado ? ICO.check : ICO.caja}<span>${esc(st.texto)}</span></p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(u * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
}

function resumenHTML() {
  const ahorro = Cart.ahorro();
  return `<div><dt>Por menor</dt><dd>${formatearPrecio(Cart.totalMenor())}</dd></div>${ahorro > 0 ? `<div class="resumen__ahorro"><dt>Ahorro por mayor</dt><dd>-${formatearPrecio(ahorro)}</dd></div>` : ''}<div><dt>Entrega</dt><dd>A coordinar</dd></div><div class="resumen__total"><dt>Total</dt><dd>${formatearPrecio(Cart.total())}</dd></div>`;
}

function pedidoWsp() {
  const items = Cart.get();
  if (!items.length) return wspLink();
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    const st = estadoMayor(p, i.qty);
    return `- ${i.qty} x ${p.nombre}: ${formatearPrecio(precioUnit(p, i.qty) * i.qty)}${st.aplicado ? ' (precio por mayor)' : ''}`;
  }).filter(Boolean);
  const ahorro = Cart.ahorro();
  return wspLink(`Hola TermoFran! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}${ahorro > 0 ? ` (ahorro por mayor: ${formatearPrecio(ahorro)})` : ''}\nCómo coordinamos la entrega?`);
}

function initPedido() {
  const panel = document.querySelector('[data-pedido]');
  if (!panel) return;
  const lista = panel.querySelector('[data-pedido-lista]');
  const vacio = panel.querySelector('[data-pedido-vacio]');
  const pie = panel.querySelector('[data-pedido-pie]');
  const cuenta = panel.querySelector('[data-pedido-n]');
  const pintar = () => {
    const items = Cart.get();
    const n = Cart.count();
    if (cuenta) cuenta.textContent = n ? unidades(n) : 'vacío';
    vacio.hidden = items.length > 0;
    pie.hidden = !items.length;
    lista.innerHTML = lineasPedidoHTML(items, { chico: true });
    pie.querySelector('[data-resumen]').innerHTML = resumenHTML();
    const w = pie.querySelector('[data-pedido-wsp]');
    if (w) w.href = pedidoWsp();
  };
  panel.addEventListener('click', e => {
    const li = e.target.closest('[data-linea]');
    const step = e.target.closest('[data-linea-step]');
    if (li && step) {
      const it = Cart.get().find(i => i.id === li.dataset.linea);
      if (it) Cart.setQty(it.id, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { pintar(); refrescarST(); });
  pintar();
}

function initCalculadora() {
  const c = document.querySelector('[data-calc]');
  if (!c) return;
  const sel = c.querySelector('[data-calc-prod]');
  const input = c.querySelector('[data-calc-n]');
  const foto = c.querySelector('[data-calc-foto]');
  const celdas = c.querySelector('[data-calc-caja]');
  const aviso = c.querySelector('[data-calc-aviso]');
  const res = c.querySelector('[data-calc-res]');
  const add = c.querySelector('[data-calc-add]');
  const wsp = c.querySelector('[data-calc-wsp]');
  const leer = () => Math.max(1, Math.min(parseInt(input.value, 10) || 1, getProducto(sel.value)?.stock || 1));
  const pintar = () => {
    const p = getProducto(sel.value);
    if (!p) return;
    const n = leer();
    input.max = String(p.stock);
    if (String(n) !== input.value && document.activeElement !== input) input.value = String(n);
    foto.src = imgChica(p);
    foto.alt = p.nombre;
    const llenas = Math.min(n, p.minMayor);
    celdas.innerHTML = Array.from({ length: p.minMayor }, (_, i) => `<i class="${i < llenas ? 'llena' : ''}"></i>`).join('');
    celdas.setAttribute('aria-label', `${Math.min(n, p.minMayor)} de ${p.minMayor} unidades para el precio por mayor`);
    const st = estadoMayor(p, n);
    const u = precioUnit(p, n);
    aviso.classList.toggle('es-mayor', st.aplicado);
    aviso.innerHTML = `${st.aplicado ? ICO.check : ICO.caja}<span>${esc(st.aplicado ? `Llegaste al mínimo: pagás ${formatearPrecio(p.mayor)} cada una` : st.texto)}</span>`;
    const ahorro = (p.precio - u) * n;
    res.innerHTML = `<div><dt>Por menor</dt><dd>${formatearPrecio(p.precio)} c/u</dd></div><div><dt>Por mayor (desde ${p.minMayor})</dt><dd>${formatearPrecio(p.mayor)} c/u</dd></div><div class="calc__total"><dt>Pagás por ${unidades(n)}</dt><dd>${formatearPrecio(u * n)}</dd></div><div class="calc__ahorro${ahorro > 0 ? '' : ' es-cero'}"><dt>Ahorrás</dt><dd>${ahorro > 0 ? formatearPrecio(ahorro) : '$0'}</dd></div>`;
    add.textContent = `Sumar ${unidades(n)} al carrito`;
    wsp.href = wspLink(`Hola TermoFran! Quiero ${unidades(n)} de ${p.nombre}${st.aplicado ? ` al precio por mayor (${formatearPrecio(p.mayor)} c/u)` : ''}. Me confirman stock y entrega?`);
  };
  c.querySelectorAll('[data-calc-step]').forEach(b => b.addEventListener('click', () => {
    input.value = String(Math.max(1, Math.min(leer() + Number(b.dataset.calcStep), getProducto(sel.value)?.stock || 1)));
    pintar();
  }));
  sel.addEventListener('change', pintar);
  input.addEventListener('input', pintar);
  input.addEventListener('change', () => { input.value = String(leer()); pintar(); });
  add.addEventListener('click', () => agregar(sel.value, leer()));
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
  lista.innerHTML = lineasPedidoHTML(items);
  Drawer.panel.querySelector('[data-resumen]').innerHTML = resumenHTML();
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
  const antes = Cart.get().find(i => i.id === id)?.qty || 0;
  if (!Cart.add(p, qty)) { showToast('Este producto está sin stock por ahora. Escribinos y te avisamos.'); return; }
  const ahora = Cart.get().find(i => i.id === id)?.qty || 0;
  if (comprar) { abrirCarrito(QV.el && !QV.el.hidden ? QV.foco : document.activeElement); return; }
  if (antes < p.minMayor && ahora >= p.minMayor) showToast(`Llegaste a ${unidades(p.minMayor)}: ${p.nombre} ya va a ${formatearPrecio(p.mayor)} c/u.`);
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
    const cont = b.closest('.card, .fila, .qv__compra') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    agregar(id, n, { comprar: !!comprar });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const col = colorDe(p.color);
  return `<div class="qv__grid">
    <div class="qv__galeria"><div class="qv__foto"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000"><span class="card__chip">-${ahorroPct(p)}% por mayor</span></div></div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)}${col ? ` · ${esc(col.nombre)}` : ''} · Importado</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      ${etiquetaHTML(p, 'etq--grande')}
      <p class="qv__desc">${esc(p.desc)}</p>
      <div class="qv__compra">${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <p class="qv__nota">${ICO.caja}<span>Llevando ${p.minMayor} o más de este producto, el carrito aplica el precio por mayor en todas las unidades.</span></p>
      <dl class="qv__specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <a class="qv__wsp" href="${wspLink(consultaTexto(p))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">De la misma familia</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(o.precio)}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre,
    image: `https://gokywebs.com/demo/termofran/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'TermoFran' },
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: p.precio, availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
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
  const validos = { cat: CATEGORIAS.map(c => c.id), color: COLORES.map(u => u.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], color: [], precio: [], q: '', orden: 'destacados', cursor: null };
  const comoFila = modelo() === '2';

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
    if (titulo) titulo.textContent = cat ? cat.nombre : 'Todo el catálogo';
    if (miga) { miga.textContent = cat ? cat.nombre : ''; miga.hidden = !cat; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) filtrosBtn.querySelector('[data-activos]').textContent = activos ? `(${activos})` : '';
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
    grid.insertAdjacentHTML('beforeend', r.items.map(p => (comoFila ? filaHTML(p) : cardHTML(p, { acciones: 'completas' }))).join(''));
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
  syncUrl();
  syncControles();
  pintar(true);
  if (location.hash === '#buscar' && buscador) setTimeout(() => buscador.focus(), 120);
}

function initBuscadorHeader() {
  document.querySelectorAll('[data-buscar-header]').forEach(form => {
    form.addEventListener('submit', e => {
      if (document.body.dataset.pagina !== 'catalogo') return;
      const cat = document.querySelector('[data-buscar]');
      if (!cat) return;
      e.preventDefault();
      cat.value = form.querySelector('input').value;
      cat.dispatchEvent(new window.Event('input'));
      cat.focus();
    });
  });
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const escena = hero.querySelector('.mostrador__escena');
  if (escena) tl.from(escena, { scale: 1.06, opacity: 0, duration: 1.6, clearProps: 'transform,opacity' }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, duration: 1.2, clearProps: 'transform' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hero-tab, .pestana'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7);
  const fila = hero.querySelector('.hero2__fila');
  if (fila) tl.from(fila, { y: 18, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.6);
  const sello = hero.querySelector('.hero__sello, .hero2__sello');
  if (sello) tl.from(sello, { rotate: -14, scale: 0.92, opacity: 0, duration: 1.2, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, 0.6);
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
  initRail();
  initListaHome();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initMostrador();
  initFaq();
  initCarrito();
  initPedido();
  initCalculadora();
  initAcciones();
  initQuickView();
  initFloats();
  initBuscadorHeader();
  initHeroMotion();
  initParallax();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}
