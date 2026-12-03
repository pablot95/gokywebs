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

const WSP = '5491154611713';
const WSP_TEXTO = 'Hola SanDar! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;
const avisarTexto = p => `Hola SanDar! Avisame cuando llegue: ${p.nombre}.`;
const consultaTexto = p => `Hola SanDar! Quiero consultar por ${p.nombre}.`;

const CATEGORIAS = [
  { id: 'relojes', nombre: 'Relojes', donde: 'En la muñeca' },
  { id: 'celulares', nombre: 'Celulares', donde: 'En el bolsillo' },
  { id: 'auriculares', nombre: 'Auriculares', donde: 'En los oídos' },
];

const COLORES = [
  { id: 'plateado', nombre: 'Plateado' },
  { id: 'bicolor', nombre: 'Bicolor' },
  { id: 'oro-rosa', nombre: 'Oro rosa' },
  { id: 'negro', nombre: 'Negro' },
  { id: 'azul', nombre: 'Azul' },
  { id: 'blanco', nombre: 'Blanco' },
  { id: 'naranja', nombre: 'Naranja' },
];

const PRECIOS = [
  { id: 'hasta-40', nombre: 'Hasta $40.000', min: 0, max: 40000 },
  { id: '40-100', nombre: '$40.000 a $100.000', min: 40000, max: 100000 },
  { id: 'mas-100', nombre: 'Más de $100.000', min: 100000, max: Infinity },
];

const ESTADOS = [
  { id: 'stock', nombre: 'En stock' },
  { id: 'pronto', nombre: 'Muy pronto' },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'descuento', nombre: 'Mayor descuento' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const PRODUCTOS = [
  {
    id: 'reloj-bicolor', num: 1, nombre: 'Reloj bicolor oro rosa y plateado', cat: 'relojes', color: 'bicolor',
    precio: 54900, descuento: 0, stock: 7, destacado: true, nuevo: true, img: 'p-reloj-bicolor',
    corto: 'Acero inoxidable · IPX7',
    desc: 'Malla de eslabones en oro rosa y plateado, caja de 2,8 cm y esfera rosa. Resistente al agua para usarlo todos los días.',
    specs: [['Caja', '2,8 cm'], ['Correa', '21,5 cm'], ['Ancho', '1,6 cm'], ['Material', 'Acero inoxidable'], ['Agua', 'Resistente IPX7'], ['Esfera', 'Números romanos y fechador']],
    claves: ['mujer', 'dama', 'acero', 'rosa', 'regalo', 'malla'],
  },
  {
    id: 'reloj-esfera-rosa', num: 2, nombre: 'Reloj de acero esfera rosa', cat: 'relojes', color: 'plateado',
    precio: 49900, descuento: 0, stock: 0, pronto: true, destacado: true, nuevo: true, img: 'p-reloj-esfera-rosa', imgAlta: 'p-reloj-esfera-rosa-alta',
    corto: 'Números romanos · IPX7',
    desc: 'Caja y malla de acero inoxidable, esfera rosa con números romanos. Llega muy pronto: escribinos y te avisamos apenas esté.',
    specs: [['Material', 'Acero inoxidable'], ['Esfera', 'Rosa con números romanos'], ['Agua', 'Resistente IPX7']],
    claves: ['mujer', 'dama', 'acero', 'romanos', 'regalo'],
  },
  {
    id: 'celular-plateado', num: 3, nombre: 'Celular plateado triple cámara', cat: 'celulares', color: 'plateado',
    precio: 389900, descuento: 0, stock: 5, destacado: true, nuevo: true, img: 'p-celular-plateado',
    corto: '128 GB · triple cámara',
    desc: 'Terminación plateada con borde dorado y triple cámara trasera. Pantalla grande para fotos, videos y redes.',
    specs: [['Memoria', '128 GB'], ['Cámara', 'Triple trasera'], ['Pantalla', '6,6 pulgadas'], ['SIM', 'Dual SIM']],
    claves: ['telefono', 'smartphone', 'camara', 'gris'],
  },
  {
    id: 'auriculares-acer', num: 4, nombre: 'Auriculares Acer naranja', cat: 'auriculares', color: 'naranja',
    precio: 32900, descuento: 0, stock: 0, pronto: true, destacado: true, nuevo: true, img: 'p-auriculares-acer', imgAncha: 'p-auriculares-acer-ancha',
    corto: 'Bluetooth 6.0 · sonido HiFi',
    desc: 'Sonido HiFi, Bluetooth 6.0 y estuche con pantalla digital que muestra la batería. Calce cómodo para entrenar o para todos los días.',
    specs: [['Sonido', 'HiFi envolvente'], ['Conexión', 'Bluetooth 6.0'], ['Batería', 'Larga duración, con pantalla digital'], ['Llamadas', 'Claras'], ['Calce', 'Cómodo y seguro'], ['Uso', 'Deporte y uso diario']],
    claves: ['inalambricos', 'bluetooth', 'deporte', 'acer', 'ultra', 'audifonos'],
  },
  {
    id: 'reloj-oro-rosa', num: 5, nombre: 'Reloj oro rosa esfera rosa', cat: 'relojes', color: 'oro-rosa',
    precio: 46900, descuento: 10, stock: 4, destacado: true, img: 'p-reloj-oro-rosa',
    corto: 'Malla de eslabones',
    desc: 'Todo en oro rosa, con índices finos sobre la esfera rosa. Un reloj para regalar o para darte el gusto.',
    specs: [['Malla', 'Eslabones oro rosa'], ['Esfera', 'Rosa con índices'], ['Cierre', 'Desplegable']],
    claves: ['mujer', 'dama', 'dorado', 'regalo'],
  },
  {
    id: 'celular-azul', num: 6, nombre: 'Celular azul doble cámara', cat: 'celulares', color: 'azul',
    precio: 329900, descuento: 0, stock: 6, destacado: true, img: 'p-celular-azul',
    corto: '128 GB · doble cámara',
    desc: 'Azul noche, liviano y con doble cámara trasera. Para el día a día, las fotos y las redes.',
    specs: [['Memoria', '128 GB'], ['Cámara', 'Doble trasera'], ['Pantalla', '6,1 pulgadas'], ['SIM', 'Dual SIM']],
    claves: ['telefono', 'smartphone', 'camara'],
  },
  {
    id: 'auriculares-blancos', num: 7, nombre: 'Auriculares inalámbricos blancos', cat: 'auriculares', color: 'blanco',
    precio: 28900, descuento: 0, stock: 9, destacado: true, img: 'p-auriculares-blancos',
    corto: 'Estuche de carga · táctiles',
    desc: 'Blancos, con almohadillas de silicona y estuche de carga. Control táctil para pausar la música y atender llamadas.',
    specs: [['Conexión', 'Bluetooth'], ['Control', 'Táctil'], ['Almohadillas', 'De silicona'], ['Estuche', 'De carga']],
    claves: ['inalambricos', 'bluetooth', 'audifonos'],
  },
  {
    id: 'celular-negro', num: 8, nombre: 'Celular negro 256 GB', cat: 'celulares', color: 'negro',
    precio: 459900, descuento: 5, stock: 3, img: 'p-celular-negro',
    corto: '256 GB · pantalla 6,7″',
    desc: 'Negro mate, pantalla de 6,7 pulgadas y el doble de memoria para guardar fotos, videos y apps.',
    specs: [['Memoria', '256 GB'], ['Pantalla', '6,7 pulgadas'], ['Batería', '5000 mAh'], ['SIM', 'Dual SIM']],
    claves: ['telefono', 'smartphone'],
  },
  {
    id: 'auriculares-negros', num: 9, nombre: 'Auriculares inalámbricos negros', cat: 'auriculares', color: 'negro',
    precio: 26900, descuento: 15, stock: 8, destacado: true, img: 'p-auriculares-negros',
    corto: 'Estuche con luz de carga',
    desc: 'Negros y compactos, con estuche que avisa con una luz cuando se están cargando.',
    specs: [['Conexión', 'Bluetooth'], ['Estuche', 'Con luz indicadora'], ['Calce', 'In-ear']],
    claves: ['inalambricos', 'bluetooth', 'audifonos'],
  },
];

const FICHA = [
  { id: 'reloj-bicolor', tab: 'Reloj bicolor' },
  { id: 'reloj-esfera-rosa', tab: 'Reloj esfera rosa' },
  { id: 'auriculares-acer', tab: 'Auriculares Acer' },
];

const MOSAICO = ['reloj-esfera-rosa', 'celular-plateado', 'auriculares-blancos', 'reloj-oro-rosa', 'celular-azul', 'auriculares-acer', 'reloj-bicolor', 'auriculares-negros'];

const ZONAS = [
  { id: 'amba', nombre: 'CABA y Gran Buenos Aires', desde: 1000, hasta: 1999, domicilio: 5900, sucursal: 4300 },
  { id: 'litoral', nombre: 'Santa Fe, Entre Ríos y Litoral', desde: 2000, hasta: 3999, domicilio: 8400, sucursal: 6100 },
  { id: 'norte', nombre: 'Norte argentino', desde: 4000, hasta: 4999, domicilio: 9800, sucursal: 7200 },
  { id: 'centro', nombre: 'Córdoba y Cuyo', desde: 5000, hasta: 5999, domicilio: 8900, sucursal: 6500 },
  { id: 'bsas', nombre: 'Interior de Buenos Aires y La Pampa', desde: 6000, hasta: 8199, domicilio: 7600, sucursal: 5600 },
  { id: 'sur', nombre: 'Patagonia', desde: 8200, hasta: 9499, domicilio: 11200, sucursal: 8400 },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const colorDe = id => COLORES.find(c => c.id === id) || null;
const estadoDe = p => (p.stock > 0 ? 'stock' : 'pronto');
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, colorDe(p.color)?.nombre, p.corto, ...(p.specs || []).map(s => s[1]), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), color = lista(f.color), precio = lista(f.precio), estado = lista(f.estado), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (color.length && !color.includes(p.color)) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (estado.length && !estado.includes(estadoDe(p))) return false;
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
    const agotado = p => (p.stock > 0 ? 0 : 1);
    switch (orden) {
      case 'precio-asc': return (a, b) => precioFinal(a) - precioFinal(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioFinal(b) - precioFinal(a) || desempate(a, b);
      case 'descuento': return (a, b) => (b.descuento || 0) - (a.descuento || 0) || agotado(a) - agotado(b) || (a.num || 999) - (b.num || 999) || desempate(a, b);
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
  KEY: 'sandar_cart',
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

function leerCP(txt) {
  const t = String(txt ?? '').toUpperCase().replace(/[\s.-]+/g, '');
  const m = t.match(/^([A-Z])?(\d{4})([A-Z]{3})?$/);
  if (!m) return null;
  const n = Number(m[2]);
  if (n < 1000 || n > 9499) return null;
  return { cp: m[2], texto: t };
}
function zonaDeCP(txt) {
  const c = leerCP(txt);
  if (!c) return null;
  const n = Number(c.cp);
  return ZONAS.find(z => n >= z.desde && n <= z.hasta) || null;
}
function cotizarEnvio(txt) {
  const c = leerCP(txt);
  const zona = zonaDeCP(txt);
  if (!c || !zona) return null;
  return {
    cp: c.texto, zona,
    opciones: [
      { id: 'domicilio', nombre: 'Envío a domicilio', precio: zona.domicilio },
      { id: 'sucursal', nombre: 'Retiro en sucursal del correo', precio: zona.sucursal },
    ],
  };
}

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/></svg>',
  campana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/></svg>',
  camion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M5 17h-2v-11a1 1 0 0 1 1 -1h9v12m-4 0h6m4 0h2v-6h-8m0 -5h5l3 5"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const paginaCatalogo = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgesHTML(p) {
  const b = [];
  if (p.stock <= 0) b.push('<span class="badge badge--pronto">Muy pronto</span>');
  else {
    if (p.descuento > 0) b.push(`<span class="badge badge--oferta">-${p.descuento}%</span>`);
    if (p.nuevo) b.push('<span class="badge">Nuevo</span>');
    if (p.stock <= 4) b.push('<span class="badge badge--pocas">Últimas unidades</span>');
  }
  return b.length ? `<div class="card__badges">${b.join('')}</div>` : '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function avisarHTML(p, cls = 'prod-avisar') {
  return `<a class="${cls}" href="${wspLink(avisarTexto(p))}" target="_blank" rel="noopener">${ICO.campana}<span>Avisame cuando llegue</span></a>`;
}

function cardHTML(p, { estilo = modelo() === '2' ? 'sobre' : 'vitrina', tag = 'li', revelar = true, acciones = 'simple', variante = '' } = {}) {
  const reveal = !revelar ? '' : ' data-animate="subir" style="opacity:0;transform:translateY(32px)"';
  const pronto = p.stock <= 0;
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas"> al carrito</span></span></button>`;
  const completas = pronto
    ? avisarHTML(p)
    : acciones === 'completas'
      ? `<div class="prod-actions">${stepperHTML(p)}${add}</div><button type="button" class="prod-comprar" data-comprar="${esc(p.id)}">Comprar ahora</button>`
      : `<div class="prod-actions">${add}</div>`;
  const src = variante === 'ancha' && p.imgAncha ? `images/${p.imgAncha}-chica.webp` : variante === 'grande' ? imgGrande(p) : imgChica(p);
  const [w, h] = variante === 'ancha' && p.imgAncha ? [800, 450] : variante === 'grande' ? [1000, 1000] : [560, 560];
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${src}" alt="${esc(p.nombre)}" width="${w}" height="${h}" decoding="async"></button>`;
  const meta = `${esc(catDe(p.cat).nombre)} · ${esc(colorDe(p.color)?.nombre || '')}`;
  if (estilo === 'sobre') {
    const boton = acciones === 'completas'
      ? `<div class="card__bajo">${completas}</div>`
      : pronto
        ? `<a class="card__mas card__mas--avisar" href="${wspLink(avisarTexto(p))}" target="_blank" rel="noopener" aria-label="Avisame cuando llegue ${esc(p.nombre)}">${ICO.campana}</a>`
        : `<button type="button" class="card__mas" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">${ICO.mas}</button>`;
    return `<${tag} class="card card--sobre${variante ? ' card--' + variante : ''}${acciones === 'completas' ? ' card--con-acciones' : ''}"${reveal}><div class="card__marco">${foto}${badgesHTML(p)}<div class="card__sobre"><p class="card__meta">${meta}</p><h3 class="card__nombre">${esc(p.nombre)}</h3>${precioHTML(p)}</div>${acciones === 'completas' ? '' : boton}</div>${acciones === 'completas' ? boton : ''}</${tag}>`;
  }
  return `<${tag} class="card card--vitrina"${reveal}><div class="card__marco">${foto}${badgesHTML(p)}</div><div class="card__info"><p class="card__meta">${meta}</p><h3 class="card__nombre"><button type="button" data-quick="${esc(p.id)}">${esc(p.nombre)}</button></h3><p class="card__corto">${esc(p.corto)}</p>${precioHTML(p)}${completas}</div></${tag}>`;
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
  document.querySelectorAll('[data-n-cat]').forEach(el => { el.textContent = Tienda.contar({ cat: [el.dataset.nCat] }); });
}

function initCinta() {
  const cinta = document.querySelector('[data-cinta]');
  if (!cinta) return;
  const msjs = [...cinta.querySelectorAll('.aviso__msj')];
  let i = 0;
  let pausa = false;
  const mostrar = k => {
    i = (k + msjs.length) % msjs.length;
    msjs.forEach((m, j) => { m.classList.toggle('is-on', j === i); m.toggleAttribute('inert', j !== i); });
  };
  cinta.addEventListener('mouseenter', () => { pausa = true; });
  cinta.addEventListener('mouseleave', () => { pausa = false; });
  cinta.addEventListener('focusin', () => { pausa = true; });
  cinta.addEventListener('focusout', () => { pausa = false; });
  mostrar(0);
  if (reduceMotion) return;
  window.setInterval(() => { if (!pausa && !document.hidden) mostrar(i + 1); }, 5200);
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
  track.innerHTML = items.map(p => `<li class="rail__item" data-animate="der" style="opacity:0;transform:translateX(40px)">${cardHTML(p, { tag: 'article', revelar: false, estilo: 'vitrina' })}</li>`).join('');
  initRailDrag(vp);
  const paso = () => (track.querySelector('.rail__item')?.getBoundingClientRect().width || 300) + 20;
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

function initMosaico() {
  const ul = document.querySelector('[data-mosaico]');
  if (!ul) return;
  const { items } = Tienda.consultar({ filtros: { ids: MOSAICO }, limite: MOSAICO.length });
  const orden = MOSAICO.map(id => items.find(p => p.id === id)).filter(Boolean);
  ul.innerHTML = orden.map((p, i) => cardHTML(p, { estilo: 'sobre', variante: i === 0 ? 'grande' : p.imgAncha ? 'ancha' : '' })).join('');
}

function fichaFoto(p) {
  if (p.imgAlta) return { src: `images/${p.imgAlta}.webp`, w: 900, h: 1600, forma: 'alta' };
  if (p.imgAncha) return { src: `images/${p.imgAncha}.webp`, w: 1600, h: 900, forma: 'ancha' };
  return { src: imgGrande(p), w: 1000, h: 1000, forma: 'cuadrada' };
}

function initFicha() {
  const cont = document.querySelector('[data-ficha]');
  if (!cont) return;
  const prods = FICHA.map(f => ({ ...f, p: getProducto(f.id) })).filter(f => f.p);
  const tabs = prods.map((f, i) => `<button type="button" role="tab" class="ficha__tab" id="ft-${i}" aria-controls="fp-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="ficha__tab-estado ficha__tab-estado--${estadoDe(f.p)}">${f.p.stock > 0 ? 'En stock' : 'Muy pronto'}</span>${esc(f.tab)}</button>`).join('');
  const paneles = prods.map((f, i) => {
    const p = f.p;
    const ft = fichaFoto(p);
    const acciones = p.stock > 0
      ? `${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button>`
      : avisarHTML(p, 'btn btn--cta');
    return `<div class="ficha__panel" role="tabpanel" id="fp-${i}" aria-labelledby="ft-${i}" tabindex="0"${i === 0 ? '' : ' hidden'}>
      <figure class="ficha__foto ficha__foto--${ft.forma}" data-animate="mascara" style="clip-path:inset(100% 0 0 0)"><img src="${ft.src}" alt="${esc(p.nombre)}" width="${ft.w}" height="${ft.h}"></figure>
      <div class="ficha__datos ficha__compra" data-animate="der" style="opacity:0;transform:translateX(40px)">
        <p class="ficha__estado ficha__estado--${estadoDe(p)}">${p.stock > 0 ? 'Ya disponible · en stock' : 'Muy pronto · nuevo ingreso'}</p>
        <h3 class="ficha__nombre">${esc(p.nombre)}</h3>
        ${precioHTML(p, 'ficha__precio')}
        <p class="ficha__desc">${esc(p.desc)}</p>
        <dl class="ficha__specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="ficha__acciones">${acciones}<button type="button" class="ficha__ver" data-quick="${esc(p.id)}">Ver detalle</button></div>
      </div>
    </div>`;
  }).join('');
  cont.innerHTML = `<div class="ficha__tabs" role="tablist" aria-label="Productos con ficha completa" data-animate="subir" style="opacity:0;transform:translateY(20px)">${tabs}</div>${paneles}`;
  const botones = [...cont.querySelectorAll('[role="tab"]')];
  const activar = (tab, foco = false) => {
    botones.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (foco) tab.focus();
    revelarNuevos(cont);
    refrescarST();
  };
  botones.forEach((t, i) => {
    t.addEventListener('click', () => activar(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); activar(botones[(i + d + botones.length) % botones.length], true); }
    });
  });
}

const Envio = {
  cp: '',
  opcion: 'domicilio',
  cargar() {
    try {
      this.cp = window.sessionStorage.getItem('sandar_cp') || '';
      this.opcion = window.sessionStorage.getItem('sandar_envio') || 'domicilio';
    } catch { /* sin sessionStorage */ }
  },
  guardar() {
    try {
      window.sessionStorage.setItem('sandar_cp', this.cp);
      window.sessionStorage.setItem('sandar_envio', this.opcion);
    } catch { /* sin sessionStorage */ }
    document.dispatchEvent(new CustomEvent('envio:updated'));
  },
  res() { return this.cp ? cotizarEnvio(this.cp) : null; },
  elegida() { const r = this.res(); return r ? r.opciones.find(o => o.id === this.opcion) || r.opciones[0] : null; },
};

function envioHTML(modo) {
  const r = Envio.res();
  const nombre = `envio-${modo}`;
  if (!r) {
    if (modo !== 'ticket') return '';
    return `<p class="ticket__t">${ICO.camion}Tu envío</p>
      <p class="ticket__p">Escribí tu código postal para ver las opciones. Estos son los valores de ejemplo por zona:</p>
      <ul class="ticket__zonas">${ZONAS.map(z => `<li><span>${esc(z.nombre)}</span><b>desde ${formatearPrecio(z.sucursal)}</b></li>`).join('')}</ul>`;
  }
  const ops = r.opciones.map(o => `<label class="envio-op"><input type="radio" name="${nombre}" value="${o.id}" data-envio-op${o.id === Envio.elegida().id ? ' checked' : ''}><span class="envio-op__n">${esc(o.nombre)}</span><b>${formatearPrecio(o.precio)}</b></label>`).join('');
  if (modo === 'ticket') {
    return `<p class="ticket__t">${ICO.camion}Tu envío</p>
      <p class="ticket__zona"><span>CP ${esc(r.cp)}</span>${esc(r.zona.nombre)}</p>
      <div class="ticket__ops" role="radiogroup" aria-label="Forma de envío">${ops}</div>
      <p class="ticket__p">La opción que elijas queda guardada en el carrito.</p>
      <a class="btn btn--linea btn--chico" href="${paginaCatalogo()}">Elegir productos ${ICO.flecha}</a>`;
  }
  return `<p class="envio-mini__zona">CP ${esc(r.cp)} · ${esc(r.zona.nombre)}</p><div class="envio-mini__ops" role="radiogroup" aria-label="Forma de envío">${ops}</div>`;
}

function pintarEnvios() {
  document.querySelectorAll('[data-envio-res]').forEach(el => { el.innerHTML = envioHTML(el.dataset.envioModo || 'ticket'); });
  document.querySelectorAll('[data-envio-form] input[name="cp"]').forEach(i => { if (document.activeElement !== i) i.value = Envio.cp; });
}

function initEnvio() {
  Envio.cargar();
  document.addEventListener('submit', e => {
    const form = e.target.closest?.('[data-envio-form]');
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector('input[name="cp"]');
    const err = form.querySelector('[data-envio-error]');
    const r = cotizarEnvio(input.value);
    if (!r) {
      input.setAttribute('aria-invalid', 'true');
      if (err) err.textContent = 'Escribí los 4 números de tu código postal, por ejemplo 1406.';
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    if (err) err.textContent = '';
    Envio.cp = r.cp;
    Envio.guardar();
    const res = form.closest('.envio, .drawer__envio, .qv__envio')?.querySelector('[data-envio-res]');
    if (res && !reduceMotion) { res.classList.remove('envio-entra'); void res.offsetWidth; res.classList.add('envio-entra'); }
  });
  document.addEventListener('change', e => {
    const op = e.target.closest?.('[data-envio-op]');
    if (!op) return;
    Envio.opcion = op.value;
    Envio.guardar();
  });
  document.addEventListener('envio:updated', pintarEnvios);
  pintarEnvios();
}

function initSugerir() {
  const form = document.querySelector('[data-sugerir]');
  if (!form) return;
  const input = form.querySelector('input[type="search"]');
  const lista = form.querySelector('[data-sug]');
  const estado = form.querySelector('[data-sug-estado]');
  let t = 0;
  const cerrar = () => { lista.hidden = true; };
  const pintar = () => {
    const q = input.value.trim().slice(0, 60);
    if (!q) { cerrar(); if (estado) estado.textContent = ''; return; }
    const r = Tienda.consultar({ filtros: { q }, limite: 5 });
    const total = Tienda.contar({ q });
    if (estado) estado.textContent = total === 1 ? '1 producto encontrado' : `${total} productos encontrados`;
    lista.innerHTML = r.items.length
      ? r.items.map(p => `<li><button type="button" class="sug" data-quick="${esc(p.id)}"><img src="${imgChica(p)}" alt="" width="560" height="560"><span class="sug__n">${esc(p.nombre)}<small>${p.stock > 0 ? formatearPrecio(precioFinal(p)) : 'Muy pronto'}</small></span></button></li>`).join('') + `<li><a class="sug__todos" href="catalogo-2.html?q=${encodeURIComponent(q)}">Ver ${total === 1 ? 'el resultado' : `los ${total} resultados`} en la tienda ${ICO.flecha}</a></li>`
      : `<li class="sug__vacio">No encontramos «${esc(q)}». Probá con reloj, celular o auriculares.</li>`;
    lista.hidden = false;
  };
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintar, 120); });
  input.addEventListener('focus', () => { if (input.value.trim()) pintar(); });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
  document.addEventListener('click', e => { if (!form.contains(e.target)) cerrar(); });
  lista.addEventListener('click', e => { if (e.target.closest('[data-quick]')) cerrar(); });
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
  const op = Envio.elegida();
  const r = Envio.res();
  const envioTxt = op && r ? `\nEnvío (${op.nombre.toLowerCase()}, CP ${r.cp}): ${formatearPrecio(op.precio)}` : '';
  return wspLink(`Hola SanDar! Quiero hacer este pedido:\n${lineas.join('\n')}${envioTxt}\nTotal: ${formatearPrecio(Cart.total() + (op ? op.precio : 0))}`);
}

function renderCarrito() {
  if (!Drawer.panel) return;
  const items = Cart.get();
  const lista = Drawer.panel.querySelector('.drawer__lista');
  const pie = Drawer.panel.querySelector('.drawer__pie');
  const vacio = Drawer.panel.querySelector('.drawer__vacio');
  const envio = Drawer.panel.querySelector('[data-drawer-envio]');
  if (!items.length) {
    lista.innerHTML = '';
    pie.hidden = true;
    if (envio) envio.hidden = true;
    vacio.hidden = false;
    return;
  }
  vacio.hidden = true;
  pie.hidden = false;
  if (envio) envio.hidden = false;
  lista.innerHTML = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    return `<li class="linea" data-linea="${esc(p.id)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">${esc(colorDe(p.color)?.nombre || '')} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  const op = Envio.elegida();
  const sub = Cart.total();
  Drawer.panel.querySelector('[data-resumen]').innerHTML = `<div><dt>Productos</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Envío</dt><dd>${op ? formatearPrecio(op.precio) : 'Calculalo arriba'}</dd></div><div class="drawer__total"><dt>Total</dt><dd>${formatearPrecio(sub + (op ? op.precio : 0))}</dd></div>`;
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
    if (e.target.closest('[data-finalizar]')) {
      if (!Envio.res()) {
        const input = Drawer.panel.querySelector('#cp-carrito');
        const err = Drawer.panel.querySelector('#cp-carrito-error');
        if (err) err.textContent = 'Calculá el envío con tu código postal para ver el total.';
        input?.focus();
        return;
      }
      showToast('¡Genial! El pago online se activa al pasar la web a producción.');
    }
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  document.addEventListener('envio:updated', () => { if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty = 1, { comprar = false } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty)) { showToast('Este producto llega muy pronto. Te avisamos por WhatsApp.'); return; }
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
    const cont = b.closest('.card, .qv__compra, .ficha__compra') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    agregar(id, n, { comprar: !!comprar });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const compra = p.stock > 0
    ? `${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button>`
    : `<p class="qv__pronto">Llega muy pronto. Escribinos y te avisamos apenas esté.</p>${avisarHTML(p, 'btn btn--cta')}`;
  return `<div class="qv__grid">
    <div class="qv__foto"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000">${badgesHTML(p)}</div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)} · ${esc(colorDe(p.color)?.nombre || '')} · ${p.stock > 0 ? 'En stock' : 'Muy pronto'}</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      ${precioHTML(p, 'qv__precio')}
      <p class="qv__desc">${esc(p.desc)}</p>
      <dl class="qv__specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="qv__compra">${compra}</div>
      <div class="qv__envio">
        <form class="envio__form envio__form--chico" data-envio-form novalidate>
          <label for="cp-qv">Calculá el envío</label>
          <div class="envio__campo"><input type="text" id="cp-qv" name="cp" autocomplete="postal-code" maxlength="8" placeholder="Tu código postal" aria-describedby="cp-qv-error" value="${esc(Envio.cp)}"><button type="submit" class="btn btn--linea btn--chico">Calcular</button></div>
          <p class="envio__error" id="cp-qv-error" data-envio-error aria-live="polite"></p>
        </form>
        <div class="envio-mini" data-envio-res data-envio-modo="qv">${envioHTML('qv')}</div>
      </div>
      <a class="qv__wsp" href="${wspLink(consultaTexto(p))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
      ${p.stock > 0 ? `<p class="qv__stock">${p.stock} ${p.stock === 1 ? 'unidad disponible' : 'unidades disponibles'}</p>` : ''}
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">También te puede interesar</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${o.stock > 0 ? formatearPrecio(precioFinal(o)) : 'Muy pronto'}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre,
    image: `https://gokywebs.com/demo/sandar/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'SanDar' },
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: precioFinal(p), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder' },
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
  const grupos = ['cat', 'color', 'precio', 'estado'];
  const validos = { cat: CATEGORIAS.map(c => c.id), color: COLORES.map(c => c.id), precio: PRECIOS.map(x => x.id), estado: ESTADOS.map(x => x.id) };
  const estado = { cat: [], color: [], precio: [], estado: [], q: '', orden: 'destacados', cursor: null };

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
    estado.q.trim() ? u.searchParams.set('q', estado.q.trim()) : u.searchParams.delete('q');
    estado.orden !== 'destacados' ? u.searchParams.set('orden', estado.orden) : u.searchParams.delete('orden');
    window.history.replaceState(null, '', u);
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + u.search; });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const soloPronto = estado.estado.length === 1 && estado.estado[0] === 'pronto';
    if (titulo) titulo.textContent = cat ? cat.nombre : soloPronto ? 'Muy pronto' : 'Toda la tienda';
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
  limpiar.forEach(b => b.addEventListener('click', () => { grupos.forEach(g => { estado[g] = []; }); estado.q = ''; cambiar(); buscador?.focus(); }));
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
  const luz = hero.querySelector('.hv__luz');
  if (luz) tl.fromTo(luz, { xPercent: -100, opacity: 0 }, { xPercent: 100, opacity: 1, duration: 1.6, ease: 'power2.inOut', clearProps: 'opacity' }, 0.15).set(luz, { opacity: 0 });
  const estuche = hero.querySelector('.hb__estuche');
  if (estuche) tl.from(estuche, { y: 40, opacity: 0, duration: 1.2, clearProps: 'transform,opacity' }, 0.1);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 32, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hv__tag, .hb__chips .chip'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.07, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.sello'), { scale: 0.92, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.65);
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
  initEnvio();
  initCuentas();
  initRail();
  initMosaico();
  initFicha();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCinta();
  initSugerir();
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
