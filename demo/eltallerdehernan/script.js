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

const WSP = '5491140412639';
const WSP_TEXTO = 'Hola Hernán! Vi la web de El Taller de Hernán y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'pizzas', nombre: 'Pizzas listas', corto: 'Pizzas listas', bajada: 'Para terminar en tu horno', img: 'p-pizza-napolitana' },
  { id: 'mate', nombre: 'Para el mate', corto: 'Para el mate', bajada: 'Tortas, trenzas y galletitas', img: 'mate' },
  { id: 'panaderia', nombre: 'Panadería', corto: 'Panadería', bajada: 'Figacitas, panes y pebetes', img: 'p-figacitas' },
  { id: 'fiestas', nombre: 'Para las fiestas', corto: 'Fiestas', bajada: 'Pan dulce y budines', img: 'p-pan-dulce' },
  { id: 'guias', nombre: 'Guías en PDF', corto: 'Guías PDF', bajada: 'Recetas paso a paso', img: 'p-guia-pizzas' },
];

const COMO = [
  { id: 'hornear', nombre: 'Para terminar en tu horno', corto: 'Para hornear' },
  { id: 'listo', nombre: 'Listo para comer', corto: 'Listo' },
  { id: 'digital', nombre: 'Guía digital en PDF', corto: 'PDF' },
];

const PRECIOS = [
  { id: 'hasta5', nombre: 'Hasta $5.000', min: 0, max: 5000 },
  { id: '5a10', nombre: '$5.000 a $10.000', min: 5000, max: 10000 },
  { id: 'mas10', nombre: 'Más de $10.000', min: 10000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const ZONAS = [
  { id: 'retiro', nombre: 'Retiro en el taller', costo: 0, nota: 'Sin costo: coordinamos el horario por WhatsApp.' },
  { id: 'z1', nombre: 'Hasta 3 km', costo: 1500, nota: '' },
  { id: 'z2', nombre: 'De 3 a 6 km', costo: 2500, nota: '' },
  { id: 'z3', nombre: 'De 6 a 10 km', costo: 3800, nota: '' },
  { id: 'lejos', nombre: 'Más de 10 km', costo: null, nota: 'Lo coordinamos por WhatsApp según la zona.' },
];

const TALLERES = [
  { id: 'pizzas', nombre: 'Pizzas' },
  { id: 'pasteleria', nombre: 'Pastelería' },
  { id: 'tartas', nombre: 'Tartas dulces' },
  { id: 'budines', nombre: 'Budines' },
  { id: 'pan-dulce', nombre: 'Pan dulce' },
  { id: 'panes', nombre: 'Panes' },
  { id: 'grasa', nombre: 'Productos de grasa' },
  { id: 'galletitas', nombre: 'Galletitas para el té' },
];
const TALLER_HORA = 15000;
const TALLER_HORAS_MAX = 4;

const QTY_MAX = 20;

const PRODUCTOS = [
  { id: 'pizza-muzzarella', num: 1, nombre: 'Pizza de muzzarella', cat: 'pizzas', como: 'hornear', real: true, varTipo: 'Presentación', vars: [['Pizza entera', 9500]], desc: 'Prepizza amasada a mano, con salsa, muzzarella en cubos y aceitunas. Unos minutitos de horno y lista, o directo al freezer.', alt: 'Pizzas listas de muzzarella con aceitunas sobre la mesada del taller' },
  { id: 'pan-dulce', num: 2, nombre: 'Pan dulce artesanal de 3/4 kg', cat: 'fiestas', como: 'listo', real: true, varTipo: 'Relleno', vars: [['Todas las frutas', 9000], ['Solo chips', 11000], ['Solo frutas secas', 12000]], desc: 'Pan dulce casero de 3/4 kg, decorado con chocolate, glasé y cascaritas de naranja caseras.', alt: 'Panes dulces caseros decorados con glasé, chocolate y cascaritas de naranja' },
  { id: 'pizza-jamon-morrones', num: 3, nombre: 'Pizza con jamón y morrones', cat: 'pizzas', como: 'hornear', varTipo: 'Presentación', vars: [['Pizza entera', 13000]], desc: 'Muzzarella, jamón cocido y tiras de morrón sobre masa casera. La más completa de la carta.', alt: 'Pizza con morrones y queso gratinado' },
  { id: 'torta-matera', num: 4, nombre: 'Torta matera con pastelera', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Presentación', vars: [['Torta entera', 8500]], desc: 'Bizcochuelo casero con crema pastelera, para cortar en cuadrados y acompañar el mate.', alt: 'Cuadrado de torta junto a un mate de madera' },
  { id: 'pizza-fugazza', num: 5, nombre: 'Fugazza con queso', cat: 'pizzas', como: 'hornear', varTipo: 'Presentación', vars: [['Pizza entera', 11000]], desc: 'Masa casera con muzzarella y cebolla, lista para dorar en tu horno.', alt: 'Pizza de cebolla y queso sobre una tabla de madera' },
  { id: 'budin-chico', num: 6, nombre: 'Budín chico', cat: 'fiestas', como: 'listo', varTipo: 'Gusto', vars: [['Abrillantada y chips', 4500], ['Solo chips', 5500], ['Solo frutas secas', 6500]], desc: 'Budín casero de tamaño chico, para regalar o tener a mano en las fiestas.', alt: 'Budín de frutas sobre un plato blanco' },
  { id: 'figacitas', num: 7, nombre: 'Figacitas de manteca', cat: 'panaderia', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['Media docena', 3000], ['Docena', 5500]], desc: 'Pancitos de manteca tiernos, para el desayuno o para armar sándwiches.', alt: 'Pancitos dorados en una fuente enlozada' },
  { id: 'guia-pizzas', num: 8, nombre: 'Guía PDF: Pizzas caseras y pizzas listas', cat: 'guias', como: 'digital', real: true, varTipo: 'Formato', vars: [['PDF', 15000]], desc: 'Guía práctica de pizzería artesanal: masas, salsas, variedades clásicas y pizzas listas para vender. Recetas fáciles para disfrutar, emprender y cocinar desde casa.', alt: 'Portada de la guía Pizzas caseras y pizzas listas' },
  { id: 'pizza-napolitana', num: 9, nombre: 'Pizza napolitana', cat: 'pizzas', como: 'hornear', varTipo: 'Presentación', vars: [['Pizza entera', 11500]], desc: 'Muzzarella con rodajas de tomate sobre masa casera. La terminás en tu horno en unos minutos.', alt: 'Pizza con rodajas de tomate sobre una mesa de madera' },
  { id: 'pizza-con-huevo', num: 10, nombre: 'Pizza de muzza con huevo', cat: 'pizzas', como: 'hornear', varTipo: 'Presentación', vars: [['Pizza entera', 11000]], desc: 'Muzzarella con huevo duro en rodajas. Para hornear en casa o guardar en el freezer.', alt: 'Pizza con huevo duro, tomate y cebolla vista desde arriba' },
  { id: 'pizza-jamon', num: 11, nombre: 'Pizza con jamón', cat: 'pizzas', como: 'hornear', varTipo: 'Presentación', vars: [['Pizza entera', 11500]], desc: 'Muzzarella y jamón cocido sobre masa casera, lista para el horno.', alt: 'Pizza de jamón y queso sobre una tabla' },
  { id: 'trenza-pastelera', num: 12, nombre: 'Trenza de pastelera', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Presentación', vars: [['Unidad', 7500]], desc: 'Masa dulce trenzada, rellena de crema pastelera y con azúcar por encima.', alt: 'Trenza dulce con azúcar sobre una tabla' },
  { id: 'budin-grande', num: 13, nombre: 'Budín grande', cat: 'fiestas', como: 'listo', varTipo: 'Gusto', vars: [['Abrillantada y chips', 8000], ['Solo chips', 9000], ['Solo frutas secas', 11000]], desc: 'Budín casero grande, para la mesa de Navidad o para regalar.', alt: 'Budín glaseado cortado' },
  { id: 'guia-pan-dulce', num: 14, nombre: 'Guía PDF: Cómo fabricar pan dulce en casa', cat: 'guias', como: 'digital', real: true, varTipo: 'Formato', vars: [['PDF', 15000]], desc: 'Recetas, técnicas y secretos de elaboración artesanal del pan dulce, escritos por Hernán Javier Forciniti.', alt: 'Portada de la guía Cómo fabricar pan dulce en casa' },
  { id: 'bizcochitos-trenzados', num: 15, nombre: 'Bizcochitos trenzados', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['1/2 kg', 4800], ['1 kg', 9200]], desc: 'Bizcochitos hojaldrados y trenzados, para el mate de la tarde.', alt: 'Bizcochitos trenzados dorados en un plato' },
  { id: 'pan-relleno', num: 16, nombre: 'Pan relleno salado', cat: 'panaderia', como: 'listo', muestra: true, varTipo: 'Presentación', vars: [['Unidad', 8000]], desc: 'Pan casero relleno, para cortar en rodajas y llevar a la mesa.', alt: 'Pan relleno cortado en porciones sobre una bandeja' },
  { id: 'pan-dulce-salado', num: 17, nombre: 'Pan dulce salado', cat: 'fiestas', como: 'listo', encargue: true, varTipo: 'Peso', vars: [['100 g', 1500], ['1/2 kg', 7500], ['1 kg', 14000]], desc: 'Por encargue: pan dulce salado para la picada de las fiestas. Pedilo con anticipación.', alt: 'Pan casero de corteza dorada cortado en rodajas' },
  { id: 'cuernitos', num: 18, nombre: 'Bizcochos y cuernitos', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['1/2 kg', 5000], ['1 kg', 9600]], desc: 'Cuernitos y bizcochos hojaldrados, recién horneados para el mate.', alt: 'Cuernitos dorados en una bandeja de metal' },
  { id: 'pan-molde-blanco', num: 19, nombre: 'Pan de molde blanco', cat: 'panaderia', como: 'listo', muestra: true, varTipo: 'Presentación', vars: [['Unidad', 4200]], desc: 'Pan de molde casero, de miga suave, ideal para tostadas.', alt: 'Rodajas de pan de molde sobre una tabla' },
  { id: 'pepas', num: 20, nombre: 'Pepas de pasta frola', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['1/2 kg', 4500]], desc: 'Masa de pasta frola con dulce en el centro. Clásicas para el té y el mate.', alt: 'Pepas con dulce en un bowl de madera' },
  { id: 'pan-molde-integral', num: 21, nombre: 'Pan de molde integral con semillas', cat: 'panaderia', como: 'listo', muestra: true, varTipo: 'Presentación', vars: [['Unidad', 5200]], desc: 'Pan integral con semillas, de corte parejo para sándwiches y tostadas.', alt: 'Rodajas de pan integral con semillas' },
  { id: 'pebetes', num: 22, nombre: 'Pebetes y chips', cat: 'panaderia', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['Media docena', 3600], ['Docena', 6800]], desc: 'Pancitos de leche suaves, para sándwiches y cumpleaños.', alt: 'Pancitos redondos dorados sobre una tabla' },
  { id: 'galletitas', num: 23, nombre: 'Galletitas para el té', cat: 'mate', como: 'listo', muestra: true, varTipo: 'Cantidad', vars: [['1/2 kg', 4500]], desc: 'Galletitas caseras de manteca, algunas rellenas con dulce.', alt: 'Galletitas con forma de corazón rellenas de dulce' },
];

const DESTACADOS = ['pizza-muzzarella', 'pan-dulce', 'pizza-jamon-morrones', 'torta-matera', 'pizza-fugazza', 'budin-chico', 'figacitas', 'guia-pizzas'];

PRODUCTOS.forEach(p => { p.img = `p-${p.id}`; });

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const comoDe = id => COMO.find(c => c.id === id) || COMO[0];
const zonaDe = id => ZONAS.find(z => z.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const varValida = (p, v) => { const n = Math.round(Number(v)); return Number.isInteger(n) && n >= 0 && n < p.vars.length ? n : 0; };
const precioDe = (p, v = 0) => p.vars[varValida(p, v)][1];
const precioBase = p => Math.min(...p.vars.map(x => x[1]));

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, p.desc, p.varTipo, comoDe(p.como).nombre,
    ...p.vars.map(v => v[0]),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), como = lista(f.como), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (como.length && !como.includes(p.como)) return false;
    if (precio.length && !precio.some(id => { const r = PRECIOS.find(x => x.id === id); return r && precioBase(p) >= r.min && precioBase(p) < r.max; })) return false;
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
      case 'precio-asc': return (a, b) => precioBase(a) - precioBase(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioBase(b) - precioBase(a) || desempate(a, b);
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
  KEY: 'eltallerdehernan_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      const vistas = new Map();
      v.filter(i => i && getProducto(i.id) && i.qty > 0).forEach(i => {
        const p = getProducto(i.id);
        const it = { id: i.id, v: varValida(p, i.v), qty: Math.min(Math.floor(i.qty), QTY_MAX) };
        if (it.qty < 1) return;
        const k = claveLinea(it);
        if (vistas.has(k)) vistas.get(k).qty = Math.min(QTY_MAX, vistas.get(k).qty + it.qty);
        else vistas.set(k, it);
      });
      return [...vistas.values()];
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  add(producto, qty = 1, v = 0) {
    if (!producto) return 0;
    const items = this.get();
    const linea = { id: producto.id, v: varValida(producto, v) };
    const k = claveLinea(linea);
    const existing = items.find(i => claveLinea(i) === k);
    const antes = existing ? existing.qty : 0;
    const despues = Math.min(antes + Math.max(1, Math.floor(qty) || 1), QTY_MAX);
    if (despues <= antes) return 0;
    if (existing) existing.qty = despues;
    else items.push({ ...linea, qty: despues });
    this.save(items);
    return despues - antes;
  },
  setQty(k, qty) {
    const items = this.get();
    const it = items.find(i => claveLinea(i) === k);
    if (!it) return;
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, QTY_MAX));
    this.save(items);
  },
  remove(k) { this.save(this.get().filter(i => claveLinea(i) !== k)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioDe(p, i.v) * i.qty : s; }, 0); },
};

const Zona = {
  KEY: 'eltallerdehernan_zona',
  get() {
    try { const z = localStorage.getItem(this.KEY); return zonaDe(z) ? z : 'retiro'; } catch { return 'retiro'; }
  },
  set(id) {
    const z = zonaDe(id) ? id : 'retiro';
    try { localStorage.setItem(this.KEY, z); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('zona:cambio'));
  },
};

function calcularEnvio(items, zonaId) {
  const fisicos = items.filter(i => getProducto(i.id)?.como !== 'digital');
  const subtotal = items.reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioDe(p, i.v) * i.qty : s; }, 0);
  const zona = zonaDe(zonaId) || ZONAS[0];
  if (!fisicos.length) return { subtotal, aplica: false, zona, costo: 0, total: subtotal, aCoordinar: false };
  if (zona.costo == null) return { subtotal, aplica: true, zona, costo: 0, total: subtotal, aCoordinar: true };
  return { subtotal, aplica: true, zona, costo: zona.costo, total: subtotal + zona.costo, aCoordinar: false };
}

function cotizarTaller(temaId, horas) {
  const tema = TALLERES.find(t => t.id === temaId) || TALLERES[0];
  const h = Math.min(TALLER_HORAS_MAX, Math.max(1, Math.round(Number(horas)) || 1));
  return { tema, horas: h, total: h * TALLER_HORA };
}

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgeHTML(p) {
  if (p.como === 'digital') return '<span class="ficha__sello ficha__sello--pdf">PDF</span>';
  if (p.encargue) return '<span class="ficha__sello">Por encargue</span>';
  if (p.como === 'hornear') return '<span class="ficha__sello ficha__sello--horno">Para hornear</span>';
  return '';
}

const fotoClase = p => (p.como === 'digital' ? ' es-libro' : '');

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', clase = '' } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(30px)', der: 'opacity:0;transform:translateX(40px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  const varios = p.vars.length > 1;
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto${fotoClase(p)}" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(catDe(p.cat).corto)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="ficha__var">${esc(p.vars[0][0])}${varios ? ` <button type="button" class="ficha__cambiar" data-qv="${esc(p.id)}">Cambiar</button>` : ''}</p>
      <div class="ficha__compra">
        <p class="ficha__precio">${varios ? '<span>desde</span> ' : ''}<strong>${formatearPrecio(precioDe(p, 0))}</strong></p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
    </div>
  </article>
</${tag}>`;
}

function platoHTML(p) {
  const varios = p.vars.length > 1;
  const accion = varios
    ? `<button type="button" class="btn btn--linea plato__elegir" data-qv="${esc(p.id)}" aria-label="Elegir ${esc(p.varTipo.toLowerCase())} de ${esc(p.nombre)}">Elegir ${esc(p.varTipo.toLowerCase())}</button>`
    : `<div class="stepper stepper--chico" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta plato__sumar" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar</button>`;
  return `<li class="plato" data-animate="subir" style="opacity:0;transform:translateY(30px)">
  <article class="plato__in" data-card="${esc(p.id)}">
    <button type="button" class="plato__foto${fotoClase(p)}" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"></button>
    <div class="plato__txt">
      <p class="plato__linea"><button type="button" class="plato__nombre" data-qv="${esc(p.id)}">${esc(p.nombre)}</button><span class="plato__puntos" aria-hidden="true"></span><span class="plato__precio">${varios ? '<small>desde</small> ' : ''}${formatearPrecio(precioDe(p, 0))}</span></p>
      <p class="plato__desc">${esc(p.desc)}</p>
      <div class="plato__acc">${accion}</div>
    </div>
  </article>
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

function atraparFoco(e, cont) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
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
  nav.addEventListener('keydown', e => { if (nav.classList.contains('open')) atraparFoco(e, nav); });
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

function initCuentas() {
  document.querySelectorAll('[data-cuenta-cat]').forEach(el => {
    const n = Tienda.contar({ cat: [el.dataset.cuentaCat] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'producto', 'productos');
  });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initDestacados() {
  document.querySelectorAll('[data-rail-productos]').forEach(track => {
    track.innerHTML = porIds(DESTACADOS).map(p => cardHTML(p, { anim: 'der' })).join('');
  });
}

function initCarta() {
  const raiz = document.querySelector('[data-carta]');
  if (!raiz) return;
  const lista = raiz.querySelector('[data-carta-lista]');
  const ver = raiz.querySelector('[data-carta-ver]');
  const tabs = [...raiz.querySelectorAll('[data-carta-tab]')];
  const pintar = (cat, foco = false) => {
    const c = catDe(cat);
    tabs.forEach(t => {
      const activa = t.dataset.cartaTab === c.id;
      t.setAttribute('aria-selected', String(activa));
      t.tabIndex = activa ? 0 : -1;
      if (activa && foco) t.focus();
    });
    lista.setAttribute('aria-labelledby', `tab-${c.id}`);
    lista.innerHTML = Tienda.consultar({ filtros: { cat: c.id }, limite: 8 }).items.map(platoHTML).join('');
    if (ver) { ver.href = `${catalogoUrl()}?cat=${c.id}`; ver.querySelector('span').textContent = `Ver ${c.nombre.toLowerCase()} en el catálogo`; }
    revelarNuevos(lista);
    refrescarST();
  };
  raiz.addEventListener('click', e => {
    const t = e.target.closest('[data-carta-tab]');
    if (t) pintar(t.dataset.cartaTab);
  });
  raiz.querySelector('[role="tablist"]')?.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    let j = i;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = tabs.length - 1;
    e.preventDefault();
    pintar(tabs[j].dataset.cartaTab, true);
  });
  pintar(tabs[0]?.dataset.cartaTab || 'pizzas');
}

function initFiestas() {
  const raiz = document.querySelector('[data-fiestas]');
  if (!raiz) return;
  const p = getProducto('pan-dulce');
  if (!p) return;
  const precio = raiz.querySelector('[data-fiestas-precio]');
  const cant = raiz.querySelector('[data-cant]');
  const v = () => varValida(p, raiz.querySelector('[name="fiestas-var"]:checked')?.value);
  const sync = () => { if (precio) precio.textContent = formatearPrecio(precioDe(p, v())); };
  raiz.addEventListener('change', e => { if (e.target.name === 'fiestas-var') sync(); });
  raiz.querySelector('[data-fiestas-add]')?.addEventListener('click', ev => {
    agregar(p.id, Number(cant?.value) || 1, { v: v(), origen: ev.currentTarget });
    if (cant) cant.value = 1;
  });
  sync();
}

function initTaller() {
  const raiz = document.querySelector('[data-taller]');
  if (!raiz) return;
  const out = {
    horas: raiz.querySelector('[data-taller-horas]'),
    total: raiz.querySelector('[data-taller-total]'),
    detalle: raiz.querySelector('[data-taller-detalle]'),
    wsp: raiz.querySelector('[data-taller-wsp]'),
    menos: raiz.querySelector('[data-taller-paso="-1"]'),
    mas: raiz.querySelector('[data-taller-paso="1"]'),
  };
  const estado = { tema: 'pizzas', horas: 2 };
  const pintar = () => {
    const r = cotizarTaller(estado.tema, estado.horas);
    estado.horas = r.horas;
    if (out.horas) out.horas.textContent = plural(r.horas, 'hora', 'horas');
    if (out.total) out.total.textContent = formatearPrecio(r.total);
    if (out.detalle) out.detalle.textContent = `${plural(r.horas, 'hora', 'horas')} × ${formatearPrecio(TALLER_HORA)} + viáticos`;
    if (out.menos) out.menos.disabled = r.horas <= 1;
    if (out.mas) out.mas.disabled = r.horas >= TALLER_HORAS_MAX;
    if (out.wsp) out.wsp.href = wspLink(`Hola Hernán! Quiero reservar un taller de ${r.tema.nombre.toLowerCase()} a domicilio, de ${plural(r.horas, 'hora', 'horas')}. Qué días tenés disponibles?`);
    if (!reduceMotion && out.total) { out.total.classList.remove('late'); void out.total.offsetWidth; out.total.classList.add('late'); }
  };
  raiz.addEventListener('change', e => { if (e.target.name === 'taller-tema') { estado.tema = e.target.value; pintar(); } });
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-taller-paso]');
    if (!b) return;
    estado.horas += Number(b.dataset.tallerPaso);
    pintar();
  });
  pintar();
}

function pintarEnvio() {
  const items = Cart.get();
  const r = calcularEnvio(items, Zona.get());
  document.querySelectorAll('[data-zona]').forEach(i => { i.checked = i.value === r.zona.id; });
  document.querySelectorAll('[data-zona-select]').forEach(s => { s.value = r.zona.id; });
  const zonaTxt = z => (z.costo == null ? 'A coordinar' : z.costo === 0 ? 'Sin costo' : formatearPrecio(z.costo));
  const costoTxt = !items.length ? zonaTxt(r.zona) : !r.aplica ? 'No aplica' : zonaTxt(r.zona);
  document.querySelectorAll('[data-envio-costo]').forEach(el => { el.textContent = costoTxt; });
  document.querySelectorAll('[data-envio-subtotal]').forEach(el => { el.textContent = formatearPrecio(r.subtotal); });
  document.querySelectorAll('[data-envio-total]').forEach(el => { el.textContent = formatearPrecio(r.total) + (r.aCoordinar ? ' + envío' : ''); });
  const nota = !items.length ? 'Sumá productos al carrito y acá ves el total con el envío.'
    : !r.aplica ? 'Tu pedido es solo de guías en PDF: te llegan por WhatsApp o mail, sin envío.'
      : r.zona.nota || 'Costo de envío por zona, de ejemplo: lo ajustás desde tu panel.';
  document.querySelectorAll('[data-envio-nota]').forEach(el => { el.textContent = nota; });
  document.querySelectorAll('[data-envio-cuenta]').forEach(el => { el.textContent = items.length ? plural(Cart.count(), 'producto', 'productos') : 'Carrito vacío'; });
}

function initEnvio() {
  document.addEventListener('change', e => {
    if (e.target.matches('[data-zona]') && e.target.checked) Zona.set(e.target.value);
    if (e.target.matches('[data-zona-select]')) Zona.set(e.target.value);
  });
  document.addEventListener('zona:cambio', () => { pintarEnvio(); renderCarrito(); });
  document.addEventListener('cart:updated', pintarEnvio);
  pintarEnvio();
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
const detalleLinea = (p, i) => (p.vars.length > 1 ? `${p.varTipo}: ${p.vars[varValida(p, i.v)][0]}` : p.vars[0][0]);
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${i.qty} x ${p.nombre} (${detalleLinea(p, i)}): ${formatearPrecio(precioDe(p, i.v) * i.qty)}`;
  });
  const r = calcularEnvio(items, Zona.get());
  const envio = !r.aplica ? 'Envío: no aplica (guías en PDF)' : r.aCoordinar ? `Entrega: ${r.zona.nombre} (envío a coordinar)` : `Entrega: ${r.zona.nombre} (${r.costo ? formatearPrecio(r.costo) : 'sin costo'})`;
  return `Hola Hernán! Quiero hacer este pedido:\n${lineas.join('\n')}\n${envio}\nTotal: ${formatearPrecio(r.total)}${r.aCoordinar ? ' + envío' : ''}`;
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
    const clave = esc(claveLinea(i));
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="900" height="900"${p.como === 'digital' ? ' class="es-libro"' : ''}>
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${esc(detalleLinea(p, i))}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="-1" aria-label="Restar uno de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="1" aria-label="Sumar uno de ${esc(p.nombre)}"${i.qty >= QTY_MAX ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioDe(p, i.v) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${clave}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
      </div>
    </li>`;
  }).join('');
  pintarEnvio();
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
      const k = paso.dataset.linea;
      const it = Cart.get().find(x => claveLinea(x) === k);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(k); else Cart.setQty(k, n);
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

function agregar(id, qty, { v = 0, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const vi = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), vi);
  if (!n) showToast(`Ya tenés ${QTY_MAX} iguales en el carrito. Para más, escribinos por WhatsApp.`);
  else if (!comprar) showToast(`${p.nombre}${p.vars.length > 1 ? ` (${p.vars[vi][0]})` : ''} ya está en tu pedido.`);
  if (comprar && n) abrirCarrito(origen);
}

function initAcciones() {
  document.addEventListener('click', e => {
    const paso = e.target.closest('[data-stepper] [data-paso]');
    if (paso) {
      const input = paso.closest('[data-stepper]').querySelector('[data-cant]');
      if (!input) return;
      const max = Number(input.max) || QTY_MAX;
      input.value = Math.min(max, Math.max(1, (Number(input.value) || 1) + Number(paso.dataset.paso)));
      return;
    }
    const btn = e.target.closest('[data-add], [data-comprar]');
    if (btn && !btn.closest('.qv')) {
      const card = btn.closest('[data-card]');
      const id = btn.dataset.add || btn.dataset.comprar;
      const cant = card?.querySelector('[data-cant]');
      agregar(id, Number(cant?.value) || 1, { v: Number(btn.dataset.v) || 0, comprar: btn.hasAttribute('data-comprar'), origen: btn });
      if (cant) cant.value = 1;
    }
  });
  document.addEventListener('input', e => {
    const input = e.target.closest('[data-cant]');
    if (!input) return;
    const max = Number(input.max) || QTY_MAX;
    if (Number(input.value) > max) input.value = max;
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvNota(p) {
  if (p.como === 'digital') return 'Te llega por WhatsApp o mail cuando se confirma el pago.';
  if (p.como === 'hornear') return 'Llega lista para hornear: unos minutitos en tu horno, o al freezer hasta que la quieras.';
  if (p.encargue) return 'Por encargue: hacé el pedido con anticipación.';
  return 'Hecho a mano en el taller. Hacé tu pedido con anticipación.';
}
function qvHTML(p) {
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const datos = [
    ['Categoría', catDe(p.cat).nombre],
    ['Cómo llega', comoDe(p.como).nombre],
  ];
  const chips = p.vars.length > 1 ? `<form class="conf" data-qv-form novalidate><fieldset class="conf__grupo"><legend>${esc(p.varTipo)}</legend><div class="conf__chips">${p.vars.map(([n, precio], i) => `<label class="var-chip"><input type="radio" name="qv-var" value="${i}"${i === 0 ? ' checked' : ''}><span>${esc(n)}<small>${formatearPrecio(precio)}</small></span></label>`).join('')}</div></fieldset></form>` : `<p class="qv__unico">${esc(p.vars[0][0])}</p>`;
  const nota = p.real ? (p.como === 'digital' ? 'Portada real' : 'Foto real del taller') : 'Foto ilustrativa';
  return `<div class="qv__media${fotoClase(p)}"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"><p class="qv__nota">${nota}</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio"><strong data-qv-precio>${formatearPrecio(precioDe(p, 0))}</strong>${p.muestra ? ' <small>precio de muestra</small>' : ''}</p>
    ${chips}
    <p class="qv__aviso">${esc(qvNota(p))}</p>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Hernán! Te quiero consultar por ${p.nombre} (${p.vars[0][0]}).`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">Para sumar al pedido</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"${r.como === 'digital' ? ' class="es-libro"' : ''}><span>${esc(r.nombre)}</span><small>${r.vars.length > 1 ? 'desde ' : ''}${formatearPrecio(precioDe(r, 0))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function syncQV() {
  const p = getProducto(QV.id);
  if (!p) return 0;
  const v = varValida(p, QV.cont.querySelector('[name="qv-var"]:checked')?.value);
  const precio = QV.cont.querySelector('[data-qv-precio]');
  if (precio) precio.textContent = formatearPrecio(precioDe(p, v));
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Hernán! Te quiero consultar por ${p.nombre} (${p.vars[v][0]}).`);
  return v;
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
  QV.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('abierto')));
  if (url) { const u = new URL(location.href); u.searchParams.set('producto', id); window.history.replaceState(null, '', u); }
  setTimeout(() => QV.panel?.querySelector('[data-cerrar-qv]')?.focus(), 60);
}
function cerrarQV(devolver = true) {
  if (!QV.el || QV.el.hidden) return;
  QV.el.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { QV.el.hidden = true; }, reduceMotion ? 0 : 320);
  const u = new URL(location.href); u.searchParams.delete('producto'); window.history.replaceState(null, '', u);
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
  QV.el.addEventListener('change', e => { if (e.target.closest('[data-qv-form]')) syncQV(); });
  QV.el.addEventListener('submit', e => e.preventDefault());
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-qv]') || e.target === QV.el.querySelector('.qv__fondo')) { cerrarQV(); return; }
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const v = syncQV();
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, Number(cant?.value) || 1, { v, comprar, origen: QV.foco });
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

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (e.target.closest('input, select')) return;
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
}

function initRails() {
  document.querySelectorAll('[data-rail-vp]').forEach(vp => {
    initRailDrag(vp);
    const sec = vp.closest('section');
    const prev = sec?.querySelector('[data-rail-prev]');
    const next = sec?.querySelector('[data-rail-next]');
    const track = vp.querySelector('.rail-track');
    if (!prev || !next || !track) return;
    const paso = () => {
      const card = track.firstElementChild;
      const gap = parseFloat(window.getComputedStyle(track).columnGap) || 20;
      const w = card ? card.getBoundingClientRect().width + gap : vp.clientWidth * 0.8;
      return w * Math.max(1, Math.floor(vp.clientWidth / w) - 1);
    };
    const sync = () => {
      const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
      prev.disabled = vp.scrollLeft <= inicio + 2;
      next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
    };
    prev.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    vp.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  });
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
  const limpiar = document.querySelectorAll('[data-limpiar]');
  const titulo = document.querySelector('[data-cat-titulo]');
  const miga = document.querySelector('[data-miga-cat]');
  const filtrosBtn = raiz.querySelector('[data-filtros-btn]');
  const filtrosPanel = raiz.querySelector('[data-filtros]');
  const POR_PAGINA = 16;
  const grupos = ['cat', 'como', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), como: COMO.map(c => c.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], como: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const como = estado.como.length === 1 ? comoDe(estado.como[0]) : null;
    let t = 'Todo lo que sale del taller';
    if (cat) t = cat.nombre;
    else if (como) t = como.nombre;
    else if (estado.q.trim()) t = `Resultados para «${estado.q.trim()}»`;
    if (titulo) titulo.textContent = t;
    if (miga) { miga.textContent = cat?.nombre || ''; miga.hidden = !cat; }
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
      const v = a.dataset.catLink;
      if (v === '' ? (!estado.cat.length && !estado.como.length) : (estado.cat.length === 1 && estado.cat[0] === v)) a.setAttribute('aria-current', 'page');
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
    if (contador) contador.textContent = plural(total, 'producto', 'productos');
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
  document.querySelectorAll('[data-cat-chip]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const v = b.dataset.catChip;
    estado.cat = v && !(estado.cat.length === 1 && estado.cat[0] === v) ? [v] : [];
    if (!v) estado.como = [];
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
  const imgs = hero.querySelectorAll('[data-hero-img]');
  if (imgs.length) tl.from(imgs, { scale: 1.09, duration: 1.8, stagger: 0.12, clearProps: 'transform' }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.15)
    .from(hero.querySelectorAll('h1'), { y: 30, opacity: 0, duration: 1.15 }, 0.25)
    .from(hero.querySelectorAll('.hero-lead'), { y: 18, opacity: 0, duration: 1 }, 0.42)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 16, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.54)
    .from(hero.querySelectorAll('[data-hero-chip]'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.68)
    .from(hero.querySelectorAll('[data-hero-comanda]'), { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power3.out', clearProps: 'clipPath' }, 0.6)
    .from(hero.querySelectorAll('[data-hero-sello]'), { opacity: 0, scale: 0.82, rotate: -14, duration: 1.1, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.8);
}

function initMicro() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initDestacados();
  initCarta();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initEnvio();
  initAcciones();
  initQuickView();
  initFiestas();
  initTaller();
  initFloats();
  initRails();
  initHeroMotion();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

const modulo = typeof globalThis === 'object' ? globalThis.module : undefined;
if (modulo && modulo.exports) {
  modulo.exports = { crearTienda, PRODUCTOS, CATEGORIAS, COMO, PRECIOS, ORDENES, ZONAS, TALLERES, TALLER_HORA, DESTACADOS, Cart, Zona, precioDe, precioBase, varValida, getProducto, Tienda, claveLinea, calcularEnvio, cotizarTaller, pedidoTexto, QTY_MAX };
}
