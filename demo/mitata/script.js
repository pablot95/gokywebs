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

const WSP = '5491158628530';
const WSP_TEXTO = 'Hola Mi Tata! Vi la web y quiero hacer un pedido de café.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'origen', nombre: 'Cafés de origen', corto: 'De origen' },
  { id: 'packs', nombre: 'Packs para probar', corto: 'Packs' },
];

const TOSTIONES = [
  { id: 'clara', nombre: 'Clara', nivel: 2 },
  { id: 'media', nombre: 'Media', nivel: 3 },
  { id: 'oscura', nombre: 'Oscura', nivel: 4 },
];

const PRESENTACIONES = [
  { id: '250', nombre: '250 g' },
  { id: '500', nombre: '500 g' },
  { id: '1000', nombre: '1 kg' },
  { id: 'pack', nombre: 'Pack' },
];

const PRECIOS = [
  { id: 'hasta-25', nombre: 'Hasta $25.000', min: 0, max: 25000 },
  { id: '25-50', nombre: '$25.000 a $50.000', min: 25000, max: 50000 },
  { id: 'mas-50', nombre: 'Más de $50.000', min: 50000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const METODOS = [
  {
    id: 'espresso', nombre: 'Espresso', detalle: 'Máquina de espresso',
    recomienda: 'montana', tambien: 'clasico', molienda: 1, moliendaTxt: 'Fina, casi como harina',
    porque: 'Tostión oscura y mucho cuerpo: aguanta bien la leche y deja una crema espesa.',
    receta: [['Dosis', '18 g de café'], ['En la taza', '36 g de bebida'], ['Tiempo', '25 a 30 segundos']],
  },
  {
    id: 'moka', nombre: 'Moka', detalle: 'Cafetera italiana',
    recomienda: 'clasico', tambien: 'montana', molienda: 2, moliendaTxt: 'Fina, como sal fina',
    porque: 'Equilibrado, con chocolate y nuez: en la moka sale redondo y sin amargor de más.',
    receta: [['Dosis', 'El filtro lleno, sin apretar'], ['Agua', 'Hasta la válvula, ya caliente'], ['Fuego', 'Bajo; retirala apenas empieza a salir']],
  },
  {
    id: 'filtro', nombre: 'Filtro', detalle: 'V60, Chemex o Kalita',
    recomienda: 'amanecer', tambien: 'microlote', molienda: 3, moliendaTxt: 'Media, como arena',
    porque: 'Tostión clara: el filtro deja pasar la acidez brillante y las notas frutales.',
    receta: [['Dosis', '15 g de café'], ['Agua', '250 ml a 92-94 °C'], ['Tiempo', '2:30 a 3 minutos']],
  },
  {
    id: 'goteo', nombre: 'Goteo', detalle: 'Cafetera eléctrica',
    recomienda: 'clasico', tambien: 'descafeinado', molienda: 3, moliendaTxt: 'Media, como arena',
    porque: 'El de la etiqueta: taza pareja para preparar varias juntas y tomar a lo largo del día.',
    receta: [['Dosis', '2 cucharadas por taza'], ['Agua', '150 ml por taza'], ['Tip', 'Mejor con agua filtrada']],
  },
  {
    id: 'prensa', nombre: 'Prensa francesa', detalle: 'Émbolo',
    recomienda: 'honey', tambien: 'clasico', molienda: 5, moliendaTxt: 'Gruesa, como sal parrillera',
    porque: 'Proceso honey: dulzor de miel y durazno que la prensa realza con más cuerpo.',
    receta: [['Dosis', '30 g de café'], ['Agua', '500 ml a 94 °C'], ['Tiempo', '4 minutos y bajás el émbolo']],
  },
];

const PRODUCTOS = [
  {
    id: 'clasico', num: 1, nombre: 'Mi Tata Clásico', cat: 'origen', tostion: ['media'], nivel: 3,
    origen: 'Eje Cafetero, Quindío (Colombia)', variedad: 'Arábica (Castillo - Caturra)', proceso: 'Lavado',
    notas: ['chocolate', 'nuez', 'cítricos'], metodos: ['moka', 'goteo', 'prensa', 'filtro'],
    img: 'p-clasico', alt: 'Bolsa kraft de Mi Tata Clásico con su etiqueta, sobre granos de café tostado',
    badge: 'El de la etiqueta', destacado: true,
    desc: 'Café 100 % arábica, variedad Caturra, de proceso lavado y tostión media. Una taza equilibrada con notas de chocolate, nuez y cítricos, pensada para quienes disfrutan la calidad en cada sorbo.',
    pres: [{ id: '250', precio: 21000, stock: 24 }, { id: '500', precio: 39500, stock: 12 }, { id: '1000', precio: 74000, stock: 6 }],
    claves: ['clasico', 'equilibrado', 'caturra', 'castillo'],
  },
  {
    id: 'amanecer', num: 2, nombre: 'Amanecer', cat: 'origen', tostion: ['clara'], nivel: 2,
    origen: 'Quindío (Colombia)', variedad: 'Caturra', proceso: 'Lavado',
    notas: ['frutos rojos', 'panela', 'mandarina'], metodos: ['filtro', 'goteo', 'prensa'],
    img: 'p-amanecer', alt: 'Bolsa kraft abierta llena de granos de café de tostión clara',
    destacado: true,
    desc: 'Tostión clara para dejar ver la acidez brillante y el dulzor del grano. Pensado para métodos de filtro, con notas de frutos rojos, panela y mandarina.',
    pres: [{ id: '250', precio: 22500, stock: 18 }, { id: '500', precio: 42000, stock: 8 }, { id: '1000', precio: 79000, stock: 3 }],
    claves: ['claro', 'frutal', 'acidez', 'v60', 'chemex'],
  },
  {
    id: 'montana', num: 3, nombre: 'Montaña', cat: 'origen', tostion: ['oscura'], nivel: 4,
    origen: 'Eje Cafetero (Colombia)', variedad: 'Castillo', proceso: 'Lavado',
    notas: ['cacao amargo', 'caramelo', 'especias'], metodos: ['espresso', 'moka'],
    img: 'p-montana', alt: 'Montoncito de granos de café de tostión oscura sobre una mesa clara',
    destacado: true,
    desc: 'Más cuerpo y menos acidez: un café pensado para espresso, moka y café con leche, con cacao amargo, caramelo y un final especiado.',
    pres: [{ id: '250', precio: 21000, stock: 20 }, { id: '500', precio: 39500, stock: 10 }, { id: '1000', precio: 74000, stock: 5 }],
    claves: ['oscuro', 'intenso', 'cuerpo', 'leche', 'cortado'],
  },
  {
    id: 'honey', num: 4, nombre: 'Honey', cat: 'origen', tostion: ['media'], nivel: 3,
    origen: 'Quindío (Colombia)', variedad: 'Castillo', proceso: 'Honey',
    notas: ['miel', 'durazno', 'panela'], metodos: ['prensa', 'goteo', 'moka'],
    img: 'p-honey', alt: 'Bowl de cerámica lleno de granos de café, visto desde arriba',
    destacado: true,
    desc: 'El grano se seca con parte de su pulpa y gana un dulzor que recuerda a la miel. Tostión media, con durazno y panela.',
    pres: [{ id: '250', precio: 23500, stock: 14 }, { id: '500', precio: 44000, stock: 7 }, { id: '1000', precio: 82000, stock: 4 }],
    claves: ['dulce', 'miel'],
  },
  {
    id: 'microlote', num: 5, nombre: 'Microlote Caturra', cat: 'origen', tostion: ['media'], nivel: 3,
    origen: 'Quindío (Colombia)', variedad: 'Caturra', proceso: 'Natural',
    notas: ['frutilla', 'cacao', 'vino tinto'], metodos: ['filtro', 'prensa'],
    img: 'p-microlote', alt: 'Cuchara de madera cargada de granos de café',
    badge: 'Microlote', destacado: true,
    desc: 'Un lote chico de Caturra de proceso natural: el grano seca dentro del fruto y la taza sale frutal, con frutilla, cacao y un final que recuerda al vino tinto.',
    pres: [{ id: '250', precio: 26500, stock: 4 }, { id: '500', precio: 50000, stock: 2 }],
    claves: ['natural', 'frutal', 'especial', 'lote'],
  },
  {
    id: 'descafeinado', num: 6, nombre: 'Descafeinado de caña', cat: 'origen', tostion: ['media'], nivel: 3,
    origen: 'Eje Cafetero (Colombia)', variedad: 'Caturra', proceso: 'Descafeinado con caña de azúcar',
    notas: ['chocolate con leche', 'caramelo'], metodos: ['goteo', 'prensa', 'moka', 'espresso'],
    img: 'p-descafeinado', alt: 'Primer plano de granos de café tostado',
    desc: 'Todo el sabor y casi nada de cafeína: el grano se descafeína con un proceso natural a base de caña de azúcar. Ideal para la taza de la noche.',
    pres: [{ id: '250', precio: 23000, stock: 10 }, { id: '500', precio: 43000, stock: 5 }],
    claves: ['descafeinado', 'decaf', 'noche', 'sin cafeina'],
  },
  {
    id: 'degustacion', num: 7, nombre: 'Pack degustación', cat: 'packs', tostion: ['clara', 'media', 'oscura'], nivel: 0,
    origen: 'Quindío y Eje Cafetero (Colombia)', variedad: 'Caturra y Castillo', proceso: 'Lavado',
    notas: ['tres tostiones para comparar'], metodos: ['espresso', 'moka', 'filtro', 'goteo', 'prensa'],
    img: 'p-degustacion', alt: 'Bandeja de cartón kraft llena de granos de café',
    badge: '3 tostiones', incluye: ['Amanecer 250 g', 'Mi Tata Clásico 250 g', 'Montaña 250 g'],
    desc: 'Tres bolsas de 250 g para probar las tres tostiones lado a lado: Amanecer (clara), Mi Tata Clásico (media) y Montaña (oscura).',
    pres: [{ id: 'pack', nombre: '3 × 250 g', precio: 61500, stock: 10 }],
    claves: ['regalo', 'probar', 'combo', 'degustacion'],
  },
  {
    id: 'duo', num: 8, nombre: 'Dúo Clásico', cat: 'packs', tostion: ['media'], nivel: 3,
    origen: 'Eje Cafetero, Quindío (Colombia)', variedad: 'Arábica (Castillo - Caturra)', proceso: 'Lavado',
    notas: ['chocolate', 'nuez', 'cítricos'], metodos: ['moka', 'goteo', 'prensa', 'filtro'],
    img: 'p-duo', alt: 'Bolsa kraft de café de pie, con válvula y cierre',
    incluye: ['Mi Tata Clásico 500 g', 'Mi Tata Clásico 500 g'],
    desc: 'Dos bolsas de 500 g de Mi Tata Clásico: una para abrir ya y otra para cuando se termine, o para regalar.',
    pres: [{ id: 'pack', nombre: '2 × 500 g', precio: 76000, stock: 8 }],
    claves: ['regalo', 'oficina', 'combo', 'kilo'],
  },
];

const HOME = ['clasico', 'amanecer', 'montana', 'honey', 'microlote', 'degustacion'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const tostDe = id => TOSTIONES.find(t => t.id === id) || TOSTIONES[1];
const metDe = id => METODOS.find(m => m.id === id) || null;
const presNombre = (p, pr) => pr?.nombre || PRESENTACIONES.find(x => x.id === pr?.id)?.nombre || '';
const presDe = (p, id) => p?.pres?.find(x => x.id === id) || null;
const presInicial = p => p?.pres?.find(x => x.stock > 0) || p?.pres?.[0] || null;
const precioDesde = p => Math.min(...(p?.pres || []).map(x => x.precio));
const stockTotal = p => (p?.pres || []).reduce((s, x) => s + (Number(x.stock) || 0), 0);
const tostionTxt = p => p.tostion.length > 1 ? 'Tres tostiones' : `Tostión ${tostDe(p.tostion[0]).nombre.toLowerCase()}`;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  return !!r && p.pres.some(x => x.precio >= r.min && x.precio < r.max);
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, ...p.tostion.map(t => tostDe(t).nombre), p.origen, p.variedad, p.proceso,
    ...(p.notas || []), ...(p.metodos || []).map(m => metDe(m)?.nombre || m), ...(p.claves || []), ...(p.incluye || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), tostion = lista(f.tostion), metodo = lista(f.metodo), pres = lista(f.pres), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (tostion.length && !tostion.some(t => p.tostion.includes(t))) return false;
    if (metodo.length && !metodo.some(m => (p.metodos || []).includes(m))) return false;
    if (pres.length && !pres.some(id => p.pres.some(x => x.id === id))) return false;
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

const Cart = {
  KEY: 'mitata_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(v) ? v.filter(i => i && getProducto(i.id) && presDe(getProducto(i.id), i.pres)) : [];
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  tope(id, pres) { return Math.max(0, Number(presDe(getProducto(id), pres)?.stock) || 0); },
  add(producto, pres, qty = 1) {
    const max = this.tope(producto.id, pres);
    if (!max) return false;
    const items = this.get();
    const existing = items.find(i => i.id === producto.id && i.pres === pres);
    if (existing) existing.qty = Math.min(existing.qty + qty, max);
    else items.push({ id: producto.id, pres, qty: Math.min(qty, max) });
    this.save(items);
    return true;
  },
  setQty(id, pres, qty) {
    const items = this.get();
    const it = items.find(i => i.id === id && i.pres === pres);
    if (!it) return;
    it.qty = Math.max(1, Math.min(qty, this.tope(id, pres) || 1));
    this.save(items);
  },
  remove(id, pres) { this.save(this.get().filter(i => !(i.id === id && i.pres === pres))); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() {
    return this.get().reduce((s, i) => {
      const pr = presDe(getProducto(i.id), i.pres);
      return pr ? s + pr.precio * i.qty : s;
    }, 0);
  },
};

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function granosHTML(nivel, cls = 'granos') {
  if (!nivel) return `<span class="${cls}" role="img" aria-label="Tres niveles de tueste"><i class="lleno"></i><i class="lleno"></i><i class="lleno"></i><i class="lleno"></i><i></i></span>`;
  return `<span class="${cls}" role="img" aria-label="Nivel de tueste ${nivel} de 5">${[1, 2, 3, 4, 5].map(n => `<i${n <= nivel ? ' class="lleno"' : ''}></i>`).join('')}</span>`;
}

function presSelectHTML(p, sel, uid) {
  if (p.pres.length < 2) return `<span class="cafe__pres-fija">${esc(presNombre(p, p.pres[0]))}</span>`;
  return `<label class="sr-only" for="pres-${uid}">Presentación de ${esc(p.nombre)}</label><select class="cafe__pres" id="pres-${uid}" data-pres-de="${esc(p.id)}">${p.pres.map(x => `<option value="${x.id}"${x.id === sel.id ? ' selected' : ''}${x.stock > 0 ? '' : ' disabled'}>${esc(presNombre(p, x))}${x.stock > 0 ? '' : ' (sin stock)'}</option>`).join('')}</select>`;
}

let uidCard = 0;
function cardHTML(p, { tag = 'li', revelar = true, grande = false } = {}) {
  const sel = presInicial(p);
  const uid = `${p.id}-${++uidCard}`;
  const pocas = sel && sel.stock > 0 && sel.stock <= 4;
  const anim = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(40px)"' : '';
  return `<${tag} class="card${grande ? ' card--grande' : ''}"${anim}>
  <article class="cafe" data-card="${esc(p.id)}">
    <button type="button" class="cafe__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      ${p.badge ? `<span class="cafe__badge">${esc(p.badge)}</span>` : ''}
      <span class="cafe__pocas" data-pocas${pocas ? '' : ' hidden'}>Quedan pocas</span>
    </button>
    <div class="cafe__etiqueta">
      <p class="cafe__tueste">${granosHTML(p.nivel)}<span>${esc(tostionTxt(p))}</span></p>
      <h3 class="cafe__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="cafe__notas">${esc(p.notas.join(' · '))}</p>
      <div class="cafe__compra">
        ${presSelectHTML(p, sel, uid)}
        ${p.pres.length > 1 ? `<span class="cafe__pres-txt" data-pres-txt>${esc(presNombre(p, sel))}</span>` : ''}
        <p class="cafe__precio" data-precio-de="${esc(p.id)}">${formatearPrecio(sel.precio)}</p>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una unidad">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${sel.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una unidad">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
      </div>
      <button type="button" class="cafe__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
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
  const desktopMq = window.matchMedia('(min-width: 961px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, summary')?.focus();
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 961px)');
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
    el.textContent = n;
  });
}

function pintarLista(cont, ids, opciones = {}) {
  if (!cont) return;
  const r = Tienda.consultar({ filtros: { ids }, limite: Math.min(ids.length, 6) });
  const orden = new Map(ids.map((id, i) => [id, i]));
  r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
  cont.innerHTML = r.items.map((p, i) => cardHTML(p, { grande: !!opciones.grande && i === 0 })).join('');
}

function initHome() {
  document.querySelectorAll('[data-home-grid]').forEach(cont => {
    const ids = cont.dataset.homeGrid === 'mosaico' ? HOME.slice(0, 5) : HOME;
    pintarLista(cont, ids, { grande: cont.dataset.homeGrid === 'mosaico' });
  });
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
function pedidoWsp() {
  const items = Cart.get();
  if (!items.length) return wspLink();
  const lineas = items.map(i => { const p = getProducto(i.id); const pr = presDe(p, i.pres); return `- ${i.qty} × ${p.nombre} (${presNombre(p, pr)}): ${formatearPrecio(pr.precio * i.qty)}`; });
  return wspLink(`Hola Mi Tata! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`);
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
    const pr = presDe(p, i.pres);
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="900" height="900">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__pres">${esc(presNombre(p, pr))} · ${formatearPrecio(pr.precio)}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(i.id)}|${esc(i.pres)}" data-paso="-1" aria-label="Restar una unidad de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(i.id)}|${esc(i.pres)}" data-paso="1" aria-label="Sumar una unidad de ${esc(p.nombre)}"${i.qty >= pr.stock ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(pr.precio * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(i.id)}|${esc(i.pres)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
      </div>
    </li>`;
  }).join('');
  document.querySelectorAll('[data-carrito-total]').forEach(el => { el.textContent = formatearPrecio(Cart.total()); });
  document.querySelectorAll('[data-carrito-wsp]').forEach(a => { a.href = pedidoWsp(); });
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
      const [id, pres] = paso.dataset.linea.split('|');
      const it = Cart.get().find(x => x.id === id && x.pres === pres);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(id, pres); else Cart.setQty(id, pres, n);
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { const [id, pres] = quitar.dataset.quitar.split('|'); Cart.remove(id, pres); return; }
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  Drawer.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarCarrito(); else if (Drawer.panel) atraparFoco(e, Drawer.panel); });
  document.querySelectorAll('[data-volver-catalogo]').forEach(a => { a.href = catalogoUrl(); });
  document.addEventListener('cart:updated', () => { renderCarrito(); updateCartBadge(); });
  renderCarrito();
  updateCartBadge();
  document.querySelectorAll('[data-cart-count]').forEach(b => b.classList.remove('bump'));
}

function agregar(id, presId, qty, { comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const pr = presDe(p, presId) || presInicial(p);
  const antes = Cart.get().find(i => i.id === id && i.pres === pr.id)?.qty || 0;
  const ok = Cart.add(p, pr.id, Math.max(1, qty || 1));
  const despues = Cart.get().find(i => i.id === id && i.pres === pr.id)?.qty || 0;
  if (!ok) { showToast('Esa presentación no tiene stock por ahora.'); return; }
  if (despues === antes) { showToast(`Ya tenés todo el stock de ${p.nombre} ${presNombre(p, pr)} en el carrito.`); }
  else if (!comprar) showToast(`${p.nombre} (${presNombre(p, pr)}) quedó en el carrito.`);
  if (comprar) abrirCarrito(origen);
}

function syncCard(card) {
  const p = getProducto(card.dataset.card);
  if (!p) return;
  const sel = card.querySelector('[data-pres-de]');
  const pr = sel ? presDe(p, sel.value) : presInicial(p);
  const precio = card.querySelector('[data-precio-de]');
  if (precio && pr) precio.textContent = formatearPrecio(pr.precio);
  const txt = card.querySelector('[data-pres-txt]');
  if (txt && pr) txt.textContent = presNombre(p, pr);
  const pocas = card.querySelector('[data-pocas]');
  if (pocas) pocas.hidden = !(pr && pr.stock > 0 && pr.stock <= 4);
  const cant = card.querySelector('[data-cant]');
  if (cant && pr) { cant.max = Math.max(1, pr.stock); if (+cant.value > pr.stock) cant.value = Math.max(1, pr.stock); }
}

function initAcciones() {
  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-pres-de]');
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
    const add = e.target.closest('[data-add]');
    const ya = e.target.closest('[data-comprar]');
    const btn = add || ya;
    if (btn) {
      const card = btn.closest('[data-card]');
      const id = btn.dataset.add || btn.dataset.comprar;
      const sel = card?.querySelector('[data-pres-de]');
      const cant = card?.querySelector('[data-cant]');
      const p = getProducto(id);
      agregar(id, sel ? sel.value : presInicial(p)?.id, Number(cant?.value) || 1, { comprar: !!ya, origen: btn });
      if (cant) cant.value = 1;
      return;
    }
    const guia = e.target.closest('[data-guia-add]');
    if (guia) { agregar(guia.dataset.guiaAdd, guia.dataset.pres, 1, { origen: guia }); }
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
  const sel = presInicial(p);
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const extra = relacionados.length < 3 ? Tienda.consultar({ filtros: { excluir: [p.id, ...relacionados.map(r => r.id)] }, limite: 3 - relacionados.length }).items : [];
  const rel = [...relacionados, ...extra];
  const datos = [
    ['Origen', p.origen], ['Variedad', p.variedad], ['Proceso', p.proceso], ['Tostión', p.tostion.map(t => tostDe(t).nombre).join(', ')],
  ];
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre" id="qv-titulo">${esc(p.nombre)}</h2>
    <p class="qv__notas">${esc(p.notas.join(' · '))}</p>
    <fieldset class="qv__pres">
      <legend>Presentación</legend>
      ${p.pres.map(x => `<label class="pres-op${x.stock > 0 ? '' : ' pres-op--sin'}"><input type="radio" name="qv-pres" value="${x.id}"${x.id === sel.id ? ' checked' : ''}${x.stock > 0 ? '' : ' disabled'}><span>${esc(presNombre(p, x))}</span><strong>${formatearPrecio(x.precio)}</strong></label>`).join('')}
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
    <a class="qv__wsp" data-qv-wsp href="${wspLink()}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="ficha ficha--qv">
      ${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
      <div><dt>Nivel de tueste</dt><dd>${granosHTML(p.nivel)}</dd></div>
      ${p.incluye ? `<div><dt>Incluye</dt><dd>${esc(p.incluye.join(' + '))}</dd></div>` : ''}
    </dl>
    ${rel.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede interesar</p><ul>${rel.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>desde ${formatearPrecio(precioDesde(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function qvPres() {
  const p = getProducto(QV.id);
  const v = QV.cont?.querySelector('input[name="qv-pres"]:checked')?.value;
  return presDe(p, v) || presInicial(p);
}
function syncQv() {
  const p = getProducto(QV.id);
  if (!p || !QV.cont) return;
  const pr = qvPres();
  const stock = QV.cont.querySelector('[data-qv-stock]');
  if (stock) stock.textContent = pr.stock <= 0 ? 'Sin stock por ahora' : pr.stock <= 4 ? `Quedan ${pr.stock} de ${presNombre(p, pr)}` : `${presNombre(p, pr)} disponible`;
  const cant = QV.cont.querySelector('[data-cant]');
  if (cant) { cant.max = Math.max(1, pr.stock); if (+cant.value > pr.stock) cant.value = Math.max(1, pr.stock); }
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Mi Tata! Quiero consultar por ${p.nombre} (${presNombre(p, pr)}).`);
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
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
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, qvPres().id, Number(cant?.value) || 1, { comprar, origen: QV.foco });
      if (cant) cant.value = 1;
    }
  });
  QV.el.addEventListener('change', e => { if (e.target.name === 'qv-pres') syncQv(); });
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

function initGuia() {
  const raiz = document.querySelector('[data-guia]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[data-metodo]')];
  const res = raiz.querySelector('[data-guia-res]');
  if (!tabs.length || !res) return;
  const pintar = (id, foco = false) => {
    const m = metDe(id) || METODOS[0];
    const p = getProducto(m.recomienda);
    const alt = getProducto(m.tambien);
    const pr = presInicial(p);
    tabs.forEach(t => {
      const on = t.dataset.metodo === m.id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && foco) t.focus();
    });
    res.setAttribute('aria-labelledby', `guia-tab-${m.id}`);
    res.innerHTML = `<div class="guia__cafe">
        <button type="button" class="guia__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"></button>
        <div class="guia__cafe-info">
          <p class="guia__kicker">Para ${esc(m.nombre.toLowerCase())}, llevá</p>
          <p class="guia__nombre">${esc(p.nombre)}</p>
          <p class="cafe__tueste">${granosHTML(p.nivel)}<span>${esc(tostionTxt(p))}</span></p>
          <p class="guia__porque">${esc(m.porque)}</p>
          <div class="guia__acciones">
            <button type="button" class="btn btn--cta" data-guia-add="${esc(p.id)}" data-pres="${esc(pr.id)}">Agregar ${esc(presNombre(p, pr))} · ${formatearPrecio(pr.precio)}</button>
            <button type="button" class="btn btn--texto" data-qv="${esc(alt.id)}">También va bien: ${esc(alt.nombre)}</button>
          </div>
        </div>
      </div>
      <div class="guia__receta">
        <p class="guia__sub">Molienda</p>
        <div class="molienda" role="img" aria-label="Molienda ${esc(m.moliendaTxt.toLowerCase())}">
          <div class="molienda__barra"><span class="molienda__marca" style="--pos:${(m.molienda - 1) / 4}"></span></div>
          <div class="molienda__ext"><span>Fina</span><span>Gruesa</span></div>
        </div>
        <p class="guia__molienda">${esc(m.moliendaTxt)}. Molelo justo antes de prepararlo.</p>
        <p class="guia__sub">Receta base</p>
        <dl class="guia__pasos">${m.receta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>`;
    res.classList.remove('guia__res--entra');
    void res.offsetWidth;
    if (!reduceMotion) res.classList.add('guia__res--entra');
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pintar(t.dataset.metodo));
    t.addEventListener('keydown', e => {
      const horiz = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
      if (horiz) { e.preventDefault(); pintar(tabs[(i + horiz + tabs.length) % tabs.length].dataset.metodo, true); }
      if (e.key === 'Home') { e.preventDefault(); pintar(tabs[0].dataset.metodo, true); }
      if (e.key === 'End') { e.preventDefault(); pintar(tabs[tabs.length - 1].dataset.metodo, true); }
    });
  });
  pintar(tabs.find(t => t.getAttribute('aria-selected') === 'true')?.dataset.metodo || 'moka');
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
  const grupos = ['cat', 'tostion', 'metodo', 'pres', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), tostion: TOSTIONES.map(t => t.id), metodo: METODOS.map(m => m.id), pres: PRESENTACIONES.map(p => p.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], tostion: [], metodo: [], pres: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const tost = !cat && estado.tostion.length === 1 ? tostDe(estado.tostion[0]) : null;
    const met = !cat && !tost && estado.metodo.length === 1 ? metDe(estado.metodo[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : tost ? `Tostión ${tost.nombre.toLowerCase()}` : met ? `Para ${met.nombre.toLowerCase()}` : 'Toda la tienda';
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
      if (estado.cat.length === 1 && a.dataset.catLink === estado.cat[0]) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p)).join(''));
    if (estado.pres.length) {
      r.items.forEach(p => {
        const sel = grid.querySelector(`select[data-pres-de="${window.CSS.escape(p.id)}"]`);
        const v = estado.pres.find(x => p.pres.some(y => y.id === x && y.stock > 0));
        if (sel && v) { sel.value = v; syncCard(sel.closest('[data-card]')); }
      });
    }
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = total === 1 ? '1 café' : `${total} cafés`;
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
  const arcos = hero.querySelectorAll('.arco__traza');
  const pilares = hero.querySelectorAll('.arco__pilar');
  const orillas = hero.querySelectorAll('[data-orilla]');
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8 }, 0);
  if (orillas.length) tl.from(orillas, { scale: 0.9, y: 18, duration: 1.4, stagger: 0.14, clearProps: 'transform' }, 0);
  arcos.forEach(a => {
    const largo = a.getTotalLength ? a.getTotalLength() : 1200;
    gsap.set(a, { strokeDasharray: largo, strokeDashoffset: largo });
    tl.to(a, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 0.2);
  });
  if (pilares.length) tl.from(pilares, { opacity: 0, duration: 0.5, stagger: 0.02 }, 0.75);
  tl.from(hero.querySelectorAll('.hero__logo'), { y: 16, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.1)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.18)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, duration: 1.2 }, 0.26)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.44)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.56)
    .from(hero.querySelectorAll('.arco__km, .etiqueta__datos > div'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: 'transform,opacity' }, 0.7);
}

function initMicro() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  document.querySelectorAll('[data-arco-scroll]').forEach(path => {
    const largo = path.getTotalLength ? path.getTotalLength() : 1000;
    gsap.fromTo(path, { strokeDasharray: largo, strokeDashoffset: largo }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: path.closest('section'), start: 'top 85%', end: 'top 30%', scrub: 0.6 } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initHome();
  initCatalogo();
  initGuia();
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
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, METODOS, TOSTIONES, PRESENTACIONES, PRECIOS, ORDENES, HOME, Cart, presDe, precioDesde, getProducto, Tienda };
}
