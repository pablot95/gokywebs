const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const POR_PAGINA = 16;
const TOPE_LINEA = 6;
const MODELO = document.body.dataset.modelo === '2' ? '2' : '1';
const PAGINA = document.body.dataset.pagina || 'home';
const CATALOGO_URL = MODELO === '2' ? 'catalogo-2.html' : 'catalogo.html';
const HOME_URL = MODELO === '2' ? 'modelo-2.html' : './';
document.documentElement.classList.add('js');

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

const WSP = '5493548406661';
const MARCA = 'Lakali';
const TALLES = ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];
const GUIA = [
  { t: '35', cm: 22.5, us: '4' }, { t: '36', cm: 23.2, us: '4.5' }, { t: '37', cm: 23.9, us: '5' }, { t: '38', cm: 24.6, us: '6' },
  { t: '39', cm: 25.3, us: '6.5' }, { t: '40', cm: 26, us: '7.5' }, { t: '41', cm: 26.7, us: '8' }, { t: '42', cm: 27.4, us: '9' },
  { t: '43', cm: 28.1, us: '9.5' }, { t: '44', cm: 28.8, us: '10.5' }, { t: '45', cm: 29.5, us: '11' },
];
const CATEGORIAS = [
  { id: 'urbano', nombre: 'Urbano', titulo: 'Zapatillas urbanas', img: 'images/per-urbano.webp' },
  { id: 'deportivo', nombre: 'Deportivo', titulo: 'Zapatillas deportivas', img: 'images/per-deportivo.webp' },
  { id: 'botines', nombre: 'Botines', titulo: 'Botines de fútbol', img: 'images/per-botines.webp' },
  { id: 'ojotas', nombre: 'Ojotas y sandalias', titulo: 'Ojotas y sandalias', img: 'images/per-ojotas.webp' },
  { id: 'plantillas', nombre: 'Plantillas de gel', titulo: 'Plantillas de gel', img: 'images/per-plantillas.webp' },
];
const MARCAS = [
  { id: 'vans', nombre: 'Vans' },
  { id: 'nike', nombre: 'Nike' },
  { id: 'jordan', nombre: 'Air Jordan' },
  { id: 'adidas', nombre: 'Adidas' },
];
const PRECIOS = [
  { id: 'hasta-50', nombre: 'Hasta $50.000', min: 0, max: 50000 },
  { id: '50-150', nombre: '$50.000 a $150.000', min: 50000, max: 150000 },
  { id: 'mas-150', nombre: 'Más de $150.000', min: 150000, max: Infinity },
];
const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const S = (desde, hasta, faltan = [], pocos = []) => {
  const o = {};
  TALLES.forEach(t => {
    const n = Number(t);
    if (n < desde || n > hasta) return;
    o[t] = faltan.includes(n) ? 0 : pocos.includes(n) ? 1 : 2 + ((n * 7) % 4);
  });
  return o;
};

const PRODUCTOS = [
  { id: 'jordan-1-low-charol', num: 1, nombre: 'Air Jordan 1 Low charol rojo y negro', marca: 'jordan', cat: 'urbano', precio: 219900, nuevo: true,
    img: 'images/p-jordan-low-charol.webp', fotos: ['images/p-jordan-low-charol.webp', 'images/g-jordan-low-charol-llavero.webp', 'images/g-jordan-low-charol-interior.webp'],
    alt: 'Air Jordan 1 Low de charol rojo y negro sostenida con la mano', claves: ['charol', 'rojo', 'negro', 'bred', 'baja'],
    desc: 'Caña baja de charol rojo y negro, suela blanca y su llavero de Jordan. Foto real.', talles: S(36, 44, [37], [43]) },
  { id: 'nike-af1-blanca', num: 2, nombre: 'Nike Air Force 1 blanca', marca: 'nike', cat: 'urbano', precio: 189900,
    img: 'images/p-nike-af1-blanca.webp', fotos: ['images/p-nike-af1-blanca.webp', 'images/p-nike-af1-par.webp'],
    alt: 'Nike Air Force 1 toda blanca sostenida con la mano, con la caja atrás', claves: ['af1', 'air', 'force', 'blanco', 'blanca'],
    desc: 'La Air Force 1 toda blanca, la que va con todo. Foto real.', talles: S(35, 45, [], [35, 45]) },
  { id: 'vans-old-skool-negra', num: 3, nombre: 'Vans Old Skool negra', marca: 'vans', cat: 'urbano', precio: 119900,
    img: 'images/p-vans-oldskool-negra.webp', alt: 'Vans Old Skool negra con franja blanca sostenida con la mano', claves: ['old', 'skool', 'negro', 'clasica'],
    desc: 'La clásica de lona y gamuza negra con la franja lateral blanca. Foto real.', talles: S(35, 44, [], [44]) },
  { id: 'adidas-adizero-lila', num: 4, nombre: 'Adidas Adizero blanca y lila', marca: 'adidas', cat: 'deportivo', precio: 169900, nuevo: true,
    img: 'images/p-adidas-adizero-lila.webp', alt: 'Adidas Adizero blanca con tiras lila sobre las piernas, con la caja de Adidas atrás', claves: ['running', 'correr', 'blanco', 'lila', 'violeta'],
    desc: 'Blanca con las tres tiras lila y suela crema. Liviana, para correr o entrenar. Foto real.', talles: S(35, 41, [], [41]) },
  { id: 'jordan-1-low-azul', num: 5, nombre: 'Air Jordan 1 Low azul y blanca', marca: 'jordan', cat: 'urbano', precio: 209900,
    img: 'images/p-jordan-low-azul.webp', fotos: ['images/p-jordan-low-azul.webp', 'images/g-jordan-low-azul-talon.webp', 'images/g-jordan-low-azul-suela.webp'],
    alt: 'Air Jordan 1 Low azul, blanca y negra sostenida con la mano', claves: ['azul', 'blanco', 'negro', 'baja'],
    desc: 'Azul, blanca y negra, con cordones de repuesto en la caja. Foto real.', talles: S(38, 45, [39], [45]) },
  { id: 'nike-blazer-blanca', num: 6, nombre: 'Nike Blazer Mid blanca', marca: 'nike', cat: 'urbano', precio: 159900,
    img: 'images/p-nike-blazer-blanca.webp', fotos: ['images/p-nike-blazer-blanca.webp', 'images/g-nike-blazer-frente.webp'],
    alt: 'Nike Blazer Mid blanca con pipa negra sostenida con la mano', claves: ['blazer', 'blanco', 'blanca', 'media', 'bota'],
    desc: 'Caña media blanca, pipa negra y suela con aire vintage. Foto real.', talles: S(36, 43, [], [36]) },
  { id: 'botin-adidas-copa', num: 7, nombre: 'Botín Adidas Copa rojo y negro', marca: 'adidas', cat: 'botines', precio: 149900,
    img: 'images/p-botin-adidas-copa.webp', alt: 'Botines Adidas Copa rojos y negros en el césped', claves: ['futbol', 'cancha', 'rojo', 'negro', 'tapones'],
    desc: 'Rojo y negro con las tres tiras blancas, para jugar en césped.', talles: S(38, 45, [], [38]) },
  { id: 'ojota-vans-negra', num: 8, nombre: 'Ojota Vans negra', marca: 'vans', cat: 'ojotas', precio: 39900,
    img: 'images/p-ojota-vans-negra.webp', fotos: ['images/p-ojota-vans-negra.webp', 'images/g-ojota-vans-roca.webp'],
    alt: 'Ojotas Vans negras con el logo blanco sobre una piedra', claves: ['ojota', 'chancla', 'negro', 'pileta', 'verano'],
    desc: 'Pala ancha con el logo Vans en blanco. Para la pileta, el río o andar por casa. Foto real.', talles: S(35, 45) },
  { id: 'vans-old-skool-caramelo', num: 9, nombre: 'Vans Old Skool suela caramelo', marca: 'vans', cat: 'urbano', precio: 124900,
    img: 'images/p-vans-oldskool-caramelo.webp', alt: 'Par de Vans Old Skool negras con suela color caramelo', claves: ['old', 'skool', 'negro', 'caramelo', 'marron'],
    desc: 'La Old Skool negra con suela color caramelo, para combinar con jean o jogger.', talles: S(36, 44, [41]) },
  { id: 'vans-taco-negra', num: 10, nombre: 'Vans negra con suela de taco', marca: 'vans', cat: 'urbano', precio: 139900,
    img: 'images/p-vans-taco-negra.webp', alt: 'Zapatilla Vans toda negra con detalles grises y suela de taco, sostenida con la mano', claves: ['negro', 'taco', 'trekking'],
    desc: 'Toda negra con detalles grises y una suela de taco alta. Foto real.', talles: S(38, 45, [], [38, 45]) },
  { id: 'adidas-adios-pro-negra', num: 11, nombre: 'Adidas Adizero Adios Pro 4 negra', marca: 'adidas', cat: 'deportivo', precio: 249900,
    img: 'images/p-adidas-adios-negra.webp', fotos: ['images/p-adidas-adios-negra.webp', 'images/g-adidas-adios-talon.webp'],
    alt: 'Adidas Adizero Adios Pro 4 negra con tiras blancas sostenida con la mano', claves: ['running', 'correr', 'negro', 'adizero', 'maraton'],
    desc: 'Negra con tiras blancas y suela alta, pensada para correr. Foto real.', talles: S(38, 44, [42], [44]) },
  { id: 'nike-blanca-naranja', num: 12, nombre: 'Nike blanca con detalles naranja', marca: 'nike', cat: 'deportivo', precio: 149900, descuento: 10,
    img: 'images/p-nike-blanca-naranja.webp', alt: 'Par de zapatillas Nike blancas con pipa negra y detalles naranja', claves: ['blanco', 'blanca', 'naranja', 'air', 'camara'],
    desc: 'Blanca con pipa negra, detalles naranja y cámara de aire en el talón.', talles: S(37, 44) },
  { id: 'adidas-running-rosa', num: 13, nombre: 'Adidas running blanca y rosa', marca: 'adidas', cat: 'deportivo', precio: 129900,
    img: 'images/p-adidas-running-rosa.webp', alt: 'Par de zapatillas Adidas de running blancas con tiras rosas', claves: ['running', 'correr', 'blanco', 'rosa', 'malla'],
    desc: 'Capellada de malla, tres tiras rosas y suela blanca.', talles: S(35, 40, [], [40]) },
  { id: 'adidas-running-negra', num: 14, nombre: 'Adidas running negra', marca: 'adidas', cat: 'deportivo', precio: 124900,
    img: 'images/p-adidas-running-negra.webp', alt: 'Par de zapatillas Adidas de running negras con tiras blancas', claves: ['running', 'correr', 'negro', 'malla', 'gimnasio'],
    desc: 'Malla negra, tres tiras blancas y suela liviana. Para correr o ir al gimnasio.', talles: S(38, 45) },
  { id: 'jordan-1-mid-azul', num: 15, nombre: 'Air Jordan 1 Mid azul', marca: 'jordan', cat: 'urbano', precio: 199900,
    img: 'images/p-jordan-mid-azul.webp', alt: 'Par de Air Jordan 1 Mid azules, blancas y negras', claves: ['azul', 'media', 'mid'],
    desc: 'Caña media en azul, blanco y negro.', talles: S(39, 44, [], [39]) },
  { id: 'jordan-1-high-charol', num: 16, nombre: 'Air Jordan 1 High charol rojo y negro', marca: 'jordan', cat: 'urbano', precio: 239900,
    img: 'images/p-jordan-high-charol.webp', alt: 'Par de Air Jordan 1 High de charol rojo y negro', claves: ['charol', 'rojo', 'negro', 'alta', 'bota'],
    desc: 'La versión de caña alta del charol rojo y negro. Entra pronto: dejá tu talle por WhatsApp.', talles: S(38, 44, [38, 39, 40, 41, 42, 43, 44]) },
  { id: 'botin-nike-amarillo', num: 17, nombre: 'Botín Nike blanco y amarillo', marca: 'nike', cat: 'botines', precio: 139900,
    img: 'images/p-botin-nike-amarillo.webp', alt: 'Botines Nike blancos y amarillos apoyados en el césped', claves: ['futbol', 'cancha', 'amarillo', 'blanco', 'tapones'],
    desc: 'Blanco y amarillo, con tapones para cancha de césped.', talles: S(37, 44, [], [37]) },
  { id: 'botin-nike-negro', num: 18, nombre: 'Botín Nike negro', marca: 'nike', cat: 'botines', precio: 129900,
    img: 'images/p-botin-nike-negro.webp', alt: 'Botín Nike negro con pipa blanca puesto, sobre césped sintético', claves: ['futbol', 'cancha', 'negro', 'sintetico', 'f5'],
    desc: 'Negro con pipa blanca, para cancha de sintético.', talles: S(38, 45) },
  { id: 'ojota-adidas-blanca', num: 19, nombre: 'Ojota Adidas blanca', marca: 'adidas', cat: 'ojotas', precio: 36900,
    img: 'images/p-ojota-adidas-blanca.webp', alt: 'Ojotas Adidas blancas con tiras negras sobre una piedra junto al río', claves: ['ojota', 'chancla', 'blanco', 'pileta', 'verano'],
    desc: 'Blanca con las tres tiras negras. Foto real a la orilla del río.', talles: S(35, 45, [], [45]) },
  { id: 'ojota-adidas-negra', num: 20, nombre: 'Ojota Adidas negra', marca: 'adidas', cat: 'ojotas', precio: 36900,
    img: 'images/p-ojota-adidas-negra.webp', alt: 'Ojotas Adidas negras con tiras blancas sobre una piedra', claves: ['ojota', 'chancla', 'negro', 'pileta', 'verano'],
    desc: 'Negra con las tres tiras blancas. Foto real a la orilla del río.', talles: S(35, 45) },
  { id: 'sandalia-crema', num: 21, nombre: 'Sandalia crema y suela', marca: '', cat: 'ojotas', precio: 44900, descuento: 15,
    img: 'images/p-sandalia-crema.webp', alt: 'Par de sandalias con tiras crema y marrón sobre base marrón', claves: ['sandalia', 'crema', 'marron', 'verano'],
    desc: 'Dos tiras cruzadas en crema y marrón sobre una base marrón.', talles: S(35, 41) },
  { id: 'plantillas-gel', num: 22, nombre: 'Plantillas de gel', marca: '', cat: 'plantillas', precio: 14900,
    img: 'images/p-plantillas-gel.webp', alt: 'Par de plantillas de gel transparente', claves: ['plantilla', 'gel', 'amortiguacion', 'comodidad'],
    desc: 'Plantillas de gel transparente para sumar amortiguación adentro de tus zapatillas.', talles: { '35-38': 6, '39-42': 8, '43-46': 4 } },
  { id: 'plantilla-gel-talon', num: 23, nombre: 'Plantilla con gel en el talón', marca: '', cat: 'plantillas', precio: 12900,
    img: 'images/p-plantilla-gel-talon.webp', alt: 'Plantilla blanca con almohadilla de gel transparente en el talón, en la mano', claves: ['plantilla', 'gel', 'talon', 'amortiguacion'],
    desc: 'Plantilla blanca con almohadilla de gel transparente en el talón. Foto real.', talles: { '35-38': 3, '39-42': 5, '43-46': 2 } },
];
const DESTACADOS = ['jordan-1-low-charol', 'nike-af1-blanca', 'vans-old-skool-negra', 'adidas-adizero-lila', 'jordan-1-low-azul', 'nike-blazer-blanca', 'botin-adidas-copa', 'ojota-vans-negra'];

const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const nombreDe = (arr, id) => arr.find(x => x.id === id)?.nombre || '';
const marcaDe = p => nombreDe(MARCAS, p?.marca) || '';
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const tallesDe = p => Object.keys(p?.talles || {});
const stockDe = (p, t) => Math.max(0, parseInt(p?.talles?.[t], 10) || 0);
const stockTotal = p => tallesDe(p).reduce((n, t) => n + stockDe(p, t), 0);
const enRangoTalle = (clave, t) => {
  const m = String(clave).match(/^(\d+)-(\d+)$/);
  return m ? Number(t) >= Number(m[1]) && Number(t) <= Number(m[2]) : clave === t;
};
const talleQueCalza = (p, t) => tallesDe(p).find(k => enRangoTalle(k, String(t)) && stockDe(p, k) > 0) || '';
const tieneTalle = (p, t) => !!talleQueCalza(p, t);
const rangoTalles = p => {
  const ks = tallesDe(p).filter(t => stockDe(p, t) > 0);
  if (!ks.length) return 'Sin stock por ahora';
  if (ks.some(k => k.includes('-'))) return `Talles ${ks.join(' · ')}`;
  const nums = ks.map(Number).sort((a, b) => a - b);
  return nums.length === 1 ? `Talle ${nums[0]}` : `Talles ${nums[0]} al ${nums[nums.length - 1]}`;
};
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return false;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};
const talleDeCm = cm => {
  const n = Number(cm);
  if (!Number.isFinite(n) || n < 21 || n > 31.5) return '';
  let mejor = GUIA[0];
  GUIA.forEach(g => { if (Math.abs(g.cm - n) < Math.abs(mejor.cm - n)) mejor = g; });
  return mejor.t;
};

const Tienda = crearTienda(PRODUCTOS, { tope: 100 });

function crearTienda(coleccion, { tope = 100 } = {}) {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const visibles = coleccion.filter(p => p.visible !== false);
  const indice = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.desc, nombreDe(MARCAS, p.marca), catDe(p.cat).nombre, catDe(p.cat).titulo, ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const ordenes = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), marca = lista(f.marca), talle = lista(f.talle), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (marca.length && !marca.includes(p.marca)) return false;
    if (talle.length && !talle.some(t => tieneTalle(p, t))) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.stock && stockTotal(p) <= 0) return false;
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
    if (!q) {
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
        if (coincideTexto(p, q)) { items.push(p); if (items.length === lim) break; }
      }
    }
    const lleno = items.length === lim && i < base.length;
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

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const cacheProductos = new Map();
const getProducto = id => {
  if (!cacheProductos.has(id)) cacheProductos.set(id, Tienda.obtener(id));
  return cacheProductos.get(id);
};
const wspHref = msg => `https://wa.me/${WSP}?text=${encodeURIComponent(msg)}`;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const claveLinea = (id, talle) => `${id}|${talle}`;
const normTxt = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const Cart = {
  KEY: 'lakali_cart',
  get() { try { const v = JSON.parse(localStorage.getItem(this.KEY)); return Array.isArray(v) ? v : []; } catch { return []; } },
  save(items) { try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (err) { void err; } document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, talle, qty = 1) {
    if (!producto || !tallesDe(producto).includes(talle)) return 0;
    const tope = Math.min(TOPE_LINEA, stockDe(producto, talle));
    if (tope <= 0) return 0;
    const items = this.get();
    const n = Math.max(1, Math.min(parseInt(qty, 10) || 1, tope));
    const existing = items.find(i => i.id === producto.id && i.talle === talle);
    const antes = existing ? existing.qty : 0;
    if (existing) existing.qty = Math.min(existing.qty + n, tope);
    else items.push({ id: producto.id, talle, qty: n });
    this.save(items);
    return (existing ? existing.qty : n) - antes;
  },
  topeDe(i) { const p = getProducto(i.id); return p ? Math.min(TOPE_LINEA, stockDe(p, i.talle)) : 0; },
  setQty(k, qty) {
    const items = this.get();
    const it = items.find(i => claveLinea(i.id, i.talle) === k);
    if (!it) return;
    it.qty = Math.max(1, Math.min(parseInt(qty, 10) || 1, this.topeDe(it)));
    this.save(items);
  },
  remove(k) { this.save(this.get().filter(i => claveLinea(i.id, i.talle) !== k)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  sync() {
    const crudo = this.get();
    const limpias = [];
    let changed = false;
    crudo.slice(0, 40).forEach(i => {
      const p = i && getProducto(i.id);
      if (!p || !tallesDe(p).includes(i.talle)) { changed = true; return; }
      const tope = Math.min(TOPE_LINEA, stockDe(p, i.talle));
      if (tope <= 0) { changed = true; return; }
      const qty = Math.max(1, Math.min(parseInt(i.qty, 10) || 1, tope));
      const previa = limpias.find(x => x.id === p.id && x.talle === i.talle);
      if (previa) { previa.qty = Math.min(previa.qty + qty, tope); changed = true; return; }
      if (qty !== i.qty || Object.keys(i).length !== 3) changed = true;
      limpias.push({ id: p.id, talle: i.talle, qty });
    });
    if (crudo.length > 40) changed = true;
    if (changed) this.save(limpias);
  },
};

function textoPedido(items = Cart.get()) {
  let total = 0;
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    const sub = precioFinal(p) * i.qty;
    total += sub;
    return `• ${i.qty} × ${p.nombre} (talle ${i.talle}) — ${formatearPrecio(sub)}`;
  }).filter(Boolean);
  return `¡Hola Lakali! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(total)}\n¿Cómo seguimos?`;
}

const ZONAS = [
  { id: 'amba', nombre: 'Ciudad de Buenos Aires y GBA', domicilio: 7900, sucursal: 5900 },
  { id: 'centro', nombre: 'Región centro', domicilio: 8900, sucursal: 6400 },
  { id: 'norte', nombre: 'Región norte', domicilio: 10400, sucursal: 7900 },
  { id: 'cuyo', nombre: 'Cuyo', domicilio: 9900, sucursal: 7400 },
  { id: 'sur', nombre: 'Patagonia', domicilio: 12900, sucursal: 9400 },
];
const LETRAS_CP = { C: 'amba', B: 'amba', X: 'centro', S: 'centro', E: 'centro', L: 'centro', H: 'norte', N: 'norte', P: 'norte', W: 'norte', T: 'norte', A: 'norte', G: 'norte', Y: 'norte', K: 'norte', F: 'cuyo', M: 'cuyo', J: 'cuyo', D: 'cuyo', Q: 'sur', R: 'sur', U: 'sur', Z: 'sur', V: 'sur' };
function leerCP(txt) {
  const s = String(txt || '').toUpperCase().replace(/\s+/g, '');
  let m = s.match(/^([A-HJ-NP-Z])(\d{4})([A-Z]{3})?$/);
  if (m) return { cp: m[2], letra: m[1] };
  m = s.match(/^(\d{4})$/);
  if (m && Number(m[1]) >= 1000) return { cp: m[1], letra: '' };
  return null;
}
function zonaDeCP(txt) {
  const c = leerCP(txt);
  if (!c) return null;
  if (c.letra && LETRAS_CP[c.letra]) return ZONAS.find(z => z.id === LETRAS_CP[c.letra]);
  const n = Number(c.cp);
  if (n < 2000) return ZONAS[0];
  if (n < 3000) return ZONAS[1];
  if (n < 5000) return ZONAS[2];
  if (n < 5400) return ZONAS[1];
  if (n < 5800) return ZONAS[3];
  if (n < 8000) return ZONAS[1];
  return ZONAS[4];
}
function cotizarEnvio(txt, pares = 1) {
  const z = zonaDeCP(txt);
  if (!z) return null;
  const extra = Math.max(0, Math.min(pares, 12) - 1) * 1500;
  return {
    cp: leerCP(txt).cp, zona: z,
    opciones: [
      { id: 'domicilio', nombre: 'Envío a domicilio', precio: z.domicilio + extra },
      { id: 'sucursal', nombre: 'Retiro en sucursal del correo', precio: z.sucursal + extra },
    ],
  };
}
function nuevoCodigo(azar = Math.random) { return `LK-${String(10000 + Math.floor(azar() * 90000))}`; }

const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  mas: SVG('<path d="M12 5l0 14"/><path d="M5 12l14 0"/>'),
  menos: SVG('<path d="M5 12l14 0"/>'),
  x: SVG('<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>'),
  check: SVG('<path d="M5 12l5 5l10 -10"/>'),
  carrito: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  flecha: SVG('<path d="M5 12l14 0"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/>'),
  wsp: '<svg class="ico-wsp" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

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

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function atraparFoco(cont, e) {
  if (e.key !== 'Tab') return;
  const els = [...cont.querySelectorAll(ENFOCABLES)].filter(el => el.offsetParent !== null || el === document.activeElement);
  if (!els.length) return;
  const primero = els[0], ultimo = els[els.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}
const capas = [];
function abrirCapa(el, { alCerrar, previo = document.activeElement } = {}) {
  el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  const onKey = e => {
    if (capas[capas.length - 1]?.el !== el) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarCapa(el); }
    else atraparFoco(el, e);
  };
  document.addEventListener('keydown', onKey);
  capas.push({ el, previo, onKey, alCerrar });
}
function cerrarCapa(el, { devolverFoco = true } = {}) {
  const i = capas.findIndex(c => c.el === el);
  if (i < 0) return null;
  const [capa] = capas.splice(i, 1);
  document.removeEventListener('keydown', capa.onKey);
  el.classList.remove('open');
  setTimeout(() => { if (!el.classList.contains('open')) el.hidden = true; }, reduceMotion ? 0 : 400);
  if (!capas.length && !document.getElementById('mainNav')?.classList.contains('open') && !document.getElementById('filtros')?.classList.contains('open')) document.body.classList.remove('no-scroll');
  capa.alCerrar?.();
  if (devolverFoco && capa.previo && document.contains(capa.previo)) capa.previo.focus({ preventScroll: true });
  return capa;
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; (document.querySelector('.site-header') || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 1025px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false');
    if (!capas.length) document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, button:not(.nav-close)')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.addEventListener('click', e => { if (e.target.closest('a, [data-abrir-login]')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } else if (nav.classList.contains('open')) atraparFoco(nav, e); });
  const syncInert = () => {
    if (desktopMq.matches) { nav.removeAttribute('inert'); if (nav.classList.contains('open')) close(); }
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initMenuCategorias() {
  const params = new URLSearchParams(location.search);
  const cat = params.get('cat') || '';
  const otros = ['marca', 'talle', 'precio', 'q'].some(k => params.get(k));
  document.querySelectorAll('[data-cats-menu]').forEach(ul => {
    ul.innerHTML = CATEGORIAS.map((c, k) => {
      const cur = PAGINA === 'catalogo' && cat === c.id && !otros;
      const marcas = MARCAS.filter(m => Tienda.contar({ cat: c.id, marca: m.id }) > 0).map(m => `<li><a href="${CATALOGO_URL}?cat=${c.id}&amp;marca=${m.id}">${esc(m.nombre)} <small>${Tienda.contar({ cat: c.id, marca: m.id })}</small></a></li>`).join('');
      return `<li class="cats-menu__grupo"><a class="cats-menu__cat" href="${CATALOGO_URL}?cat=${c.id}"${cur ? ' aria-current="page"' : ''}><span class="cats-menu__foto"><img src="${esc(c.img)}" alt="" width="900" height="1600"></span><span><b><em>${String(k + 1).padStart(2, '0')}</em> ${esc(c.nombre)}</b><small>${plural(Tienda.contar({ cat: c.id }), 'modelo', 'modelos')}</small></span></a>${marcas ? `<ul class="cats-menu__subs">${marcas}</ul>` : ''}</li>`;
    }).join('');
  });
  const desktop = window.matchMedia('(min-width: 1025px)');
  const hover = window.matchMedia('(hover: hover) and (min-width: 1025px)');
  document.querySelectorAll('.nav-cats').forEach(box => {
    const btn = box.querySelector('.nav-cats__btn');
    let t = 0, porHover = false;
    const abrir = () => { clearTimeout(t); box.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
    const cerrar = () => { clearTimeout(t); porHover = false; box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => {
      if (!box.classList.contains('is-open')) { abrir(); porHover = false; }
      else if (porHover) porHover = false;
      else cerrar();
    });
    box.addEventListener('mouseenter', () => { if (hover.matches && !box.classList.contains('is-open')) { abrir(); porHover = true; } else clearTimeout(t); });
    box.addEventListener('mouseleave', () => { if (hover.matches) t = setTimeout(cerrar, 120); });
    box.addEventListener('focusout', e => { if (desktop.matches && !box.contains(e.relatedTarget)) cerrar(); });
    document.addEventListener('click', e => { if (!box.contains(e.target) && desktop.matches) cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('is-open')) { cerrar(); btn.focus(); } });
  });
}

function setParam(k, v) {
  try {
    const u = new URL(location.href);
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) u.searchParams.delete(k);
    else u.searchParams.set(k, Array.isArray(v) ? v.join(',') : v);
    window.history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? `?${u.searchParams.toString().replace(/%2C/g, ',')}` : '') + u.hash);
  } catch (err) { void err; }
}

const stepperHTML = (n = 1, cls = '', max = TOPE_LINEA) => `<div class="stepper${cls}" data-stepper data-max="${max}"><button type="button" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button><output data-qty>${n}</output><button type="button" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
const precioHTML = p => {
  const fin = precioFinal(p);
  if (p.descuento > 0) return `<p class="precio precio--oferta"><span class="precio__v">${formatearPrecio(fin)}</span><s>${formatearPrecio(p.precio)}</s><span class="precio__etq">-${p.descuento}%</span></p>`;
  return `<p class="precio"><span class="precio__v">${formatearPrecio(fin)}</span></p>`;
};
function badgeHTML(p) {
  const tot = stockTotal(p);
  if (tot <= 0) return '<span class="badge badge--agotado">Sin stock</span>';
  if (tot <= 6) return '<span class="badge badge--ultimas">Últimos pares</span>';
  if (p.nuevo) return '<span class="badge badge--nuevo">Recién llegada</span>';
  return '';
}
const textoStock = n => (n <= 0 ? 'Sin stock en ese talle' : n === 1 ? 'Queda 1 par' : `Quedan ${n} pares`);
function stockTxt(p, talle) {
  if (!talle) return rangoTalles(p);
  return `${textoStock(stockDe(p, talle))} en ${talle}`;
}
function selTalleHTML(p, sel) {
  return `<select class="prod__sel" data-talle-sel aria-label="Talle de ${esc(p.nombre)}"><option value="">Elegí tu talle</option>${tallesDe(p).map(t => {
    const n = stockDe(p, t);
    return `<option value="${esc(t)}"${n ? '' : ' disabled'}${sel === t ? ' selected' : ''}>${esc(t)}${n ? '' : ' · sin stock'}</option>`;
  }).join('')}</select>`;
}

const ANIMS = {
  subir: ' data-animate="subir" style="opacity:0;transform:translateY(32px)"',
  der: ' data-animate="der" style="opacity:0;transform:translateX(48px)"',
  no: '',
};
const MSG_AVISO = p => `¡Hola Lakali! Quiero que me avisen cuando entre «${p.nombre}». Mi talle es: `;
function cardHTML(p, { anim = 'subir', talle = '' } = {}) {
  const a = ANIMS[anim] ?? ANIMS.subir;
  const hay = stockTotal(p) > 0;
  const pre = talle ? talleQueCalza(p, talle) : '';
  const id = esc(p.id);
  const max = pre ? Math.min(TOPE_LINEA, stockDe(p, pre)) : TOPE_LINEA;
  const cuerpo = hay ? `<div class="prod__compra">
      ${selTalleHTML(p, pre)}
      <div class="prod-actions">${stepperHTML(1, ' stepper--card', max)}<button type="button" class="btn btn--cta btn--sm prod-add" data-agregar aria-label="Agregar ${esc(p.nombre)} al carrito">${ICO.carrito}<span>Agregar</span></button></div>
      <button type="button" class="prod__comprar" data-comprar>Comprar ahora ${ICO.flecha}</button>
    </div>
    <button type="button" class="btn btn--tinta btn--sm prod__elegir" data-qv="${id}">Elegir talle</button>`
    : `<a class="btn btn--ghost btn--sm prod__aviso" href="${esc(wspHref(MSG_AVISO(p)))}" target="_blank" rel="noopener">${ICO.wsp}<span>Avisame cuando entre</span></a>`;
  return `<article class="prod${hay ? '' : ' is-agotado'}" data-id="${id}"${a}>
  <div class="prod__media"><button type="button" class="prod__ver" data-qv="${id}" aria-label="Ver el detalle de ${esc(p.nombre)}"><img class="prod__img" src="${esc(p.img)}" alt="${esc(p.alt)}" width="800" height="1000" decoding="async"><span class="prod__mirar" aria-hidden="true">Ver ficha</span></button>${badgeHTML(p)}</div>
  <div class="prod__info" data-ficha data-id="${id}" data-talle="${esc(pre)}">
    <p class="prod__marca">${esc(marcaDe(p) || catDe(p.cat).nombre)}</p>
    <h3 class="prod__nombre"><button type="button" data-qv="${id}">${esc(p.nombre)}</button></h3>
    ${precioHTML(p)}
    <p class="prod__stock" data-stock-txt aria-live="polite">${esc(stockTxt(p, pre))}</p>
    ${cuerpo}
  </div>
</article>`;
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
  document.querySelectorAll('[data-abrir-carrito][aria-label]').forEach(el => { el.setAttribute('aria-label', n ? `Abrir el carrito, ${plural(n, 'par', 'pares')}, ${formatearPrecio(Cart.total())}` : 'Abrir el carrito'); });
}
document.addEventListener('cart:updated', updateCartBadge);

function lineaHTML(i, k) {
  const p = getProducto(i.id);
  if (!p) return '';
  const key = esc(claveLinea(i.id, i.talle));
  const tope = Cart.topeDe(i);
  return `<li class="linea" style="transition-delay:${Math.min(k * 0.05, 0.3)}s">
  <span class="linea__foto"><img src="${esc(p.img)}" alt="" width="800" height="1000"></span>
  <div class="linea__info">
    <p class="linea__nombre">${esc(p.nombre)}</p>
    <p class="linea__var">${esc(marcaDe(p) || catDe(p.cat).nombre)} · Talle ${esc(i.talle)}</p>
    <div class="linea__fila">
      <div class="stepper"><button type="button" data-linea-paso="-1" data-k="${key}" aria-label="Restar uno de ${esc(p.nombre)}"${i.qty <= 1 ? ' disabled' : ''}>${ICO.menos}</button><output>${i.qty}</output><button type="button" data-linea-paso="1" data-k="${key}" aria-label="Sumar uno de ${esc(p.nombre)}"${i.qty >= tope ? ' disabled' : ''}>${ICO.mas}</button></div>
      <p class="linea__precio">${formatearPrecio(precioFinal(p) * i.qty)}</p>
    </div>
    ${i.qty >= tope ? `<p class="linea__tope">${tope === 1 ? 'Es el último par de ese talle' : `Hay ${tope} pares en ese talle`}</p>` : ''}
  </div>
  <button type="button" class="linea__quitar" data-quitar="${key}" aria-label="Quitar ${esc(p.nombre)}, talle ${esc(i.talle)}">${ICO.x}</button>
</li>`;
}

function pintarEnvio(box, res, elegido) {
  const out = box.querySelector('[data-envio-res]');
  if (!out) return;
  if (!res) { out.hidden = true; out.innerHTML = ''; return; }
  out.innerHTML = `<p class="envio__zona">${ICO.check}<span>CP ${esc(res.cp)} · ${esc(res.zona.nombre)}</span></p>
    <div class="envio__ops" role="radiogroup" aria-label="Forma de envío">${res.opciones.map(o => `<label class="envio__op"><input type="radio" name="${esc(box.dataset.envioNombre || 'envio')}" value="${o.id}"${o.id === elegido ? ' checked' : ''}><span class="envio__op-n">${esc(o.nombre)}</span><b>${formatearPrecio(o.precio)}</b></label>`).join('')}</div>
    <p class="envio__nota">Valores de ejemplo: en la web real salen de la tarifa del correo que elija Lakali.</p>`;
  out.hidden = false;
}
function initEnvioBox(box, { pares = () => 1, alCambiar } = {}) {
  if (!box) return null;
  const form = box.querySelector('[data-envio-form]');
  const input = form?.querySelector('input');
  const err = box.querySelector('[data-envio-error]');
  const estado = { res: null, opcion: 'domicilio' };
  const calcular = (foco = false) => {
    const res = cotizarEnvio(input.value, pares());
    if (!res) {
      err.hidden = false; input.setAttribute('aria-invalid', 'true');
      estado.res = null; pintarEnvio(box, null);
      if (foco) input.focus();
      alCambiar?.(estado);
      return;
    }
    err.hidden = true; input.removeAttribute('aria-invalid');
    estado.res = res;
    try { window.sessionStorage.setItem('lakali_cp', input.value.trim()); } catch (e) { void e; }
    pintarEnvio(box, res, estado.opcion);
    alCambiar?.(estado);
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  };
  form?.addEventListener('submit', e => { e.preventDefault(); calcular(true); });
  box.addEventListener('change', e => {
    const r = e.target.closest('input[type="radio"]');
    if (!r) return;
    estado.opcion = r.value;
    alCambiar?.(estado);
  });
  try { const cp = window.sessionStorage.getItem('lakali_cp'); if (cp && input && !input.value) input.value = cp; } catch (e) { void e; }
  return { estado, calcular, input };
}

const Empaque = {
  timers: new WeakMap(),
  play(root, prod, { codigo = nuevoCodigo(), alTerminar } = {}) {
    if (!root) return;
    (this.timers.get(root) || []).forEach(clearTimeout);
    const img = root.querySelector('[data-empaque-img]');
    if (img && prod) { img.src = prod.img; img.alt = prod.alt; }
    const nombre = root.querySelector('[data-empaque-nombre]');
    if (nombre && prod) nombre.textContent = prod.nombre;
    root.querySelectorAll('[data-empaque-codigo]').forEach(el => { el.textContent = codigo; });
    const pasos = [...root.querySelectorAll('[data-empaque-paso]')];
    const poner = n => {
      root.dataset.paso = String(n);
      pasos.forEach((li, k) => {
        li.classList.toggle('is-hecho', k < n);
        li.classList.toggle('is-actual', k === n - 1);
        if (k === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    };
    root.classList.add('is-jugando');
    if (reduceMotion) { poner(4); root.classList.remove('is-jugando'); alTerminar?.(); return; }
    poner(0);
    const ts = [];
    [1, 2, 3, 4].forEach((n, k) => ts.push(setTimeout(() => poner(n), 220 + k * 950)));
    ts.push(setTimeout(() => { root.classList.remove('is-jugando'); alTerminar?.(); }, 220 + 4 * 950));
    this.timers.set(root, ts);
  },
  reset(root) {
    if (!root) return;
    (this.timers.get(root) || []).forEach(clearTimeout);
    root.dataset.paso = '0';
    root.classList.remove('is-jugando');
    root.querySelectorAll('[data-empaque-paso]').forEach(li => { li.classList.remove('is-hecho', 'is-actual'); li.removeAttribute('aria-current'); });
  },
};

function initDrawer() {
  const drawer = document.getElementById('cartDrawer');
  if (!drawer) return;
  const lista = drawer.querySelector('[data-drawer-lista]');
  const vacio = drawer.querySelector('[data-drawer-vacio]');
  const foot = drawer.querySelector('[data-drawer-foot]');
  const total = drawer.querySelector('[data-drawer-total]');
  const cuenta = drawer.querySelector('[data-drawer-cuenta]');
  const wsp = drawer.querySelector('[data-drawer-wsp]');
  const pasos = [...drawer.querySelectorAll('[data-drawer-paso]')];
  const inds = [...drawer.querySelectorAll('[data-paso-ind]')];
  const resumen = drawer.querySelector('[data-caja-resumen]');
  const finalizar = drawer.querySelector('[data-finalizar]');
  const pagoSel = drawer.querySelector('[data-pago]');
  const pagoErr = drawer.querySelector('[data-pago-error]');
  const envioErr = drawer.querySelector('[data-envio-falta]');
  const empaque = drawer.querySelector('[data-empaque]');
  let paso = 1;
  const envio = initEnvioBox(drawer.querySelector('[data-envio]'), { pares: () => Cart.count(), alCambiar: () => pintarResumen() });
  function pintarResumen() {
    if (!resumen) return;
    const sub = Cart.total();
    const op = envio?.estado.res?.opciones.find(o => o.id === envio.estado.opcion);
    resumen.innerHTML = `<div><dt>Productos</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Envío</dt><dd>${op ? formatearPrecio(op.precio) : 'Calculalo arriba'}</dd></div><div class="caja-resumen__total"><dt>Total</dt><dd>${formatearPrecio(sub + (op ? op.precio : 0))}</dd></div>`;
    if (op && envioErr) envioErr.hidden = true;
  }
  const irA = n => {
    paso = n;
    pasos.forEach(el => { el.hidden = Number(el.dataset.drawerPaso) !== n; });
    inds.forEach(li => {
      const k = Number(li.dataset.pasoInd);
      li.classList.toggle('is-hecho', k < n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    drawer.dataset.paso = String(n);
    if (n === 2) pintarResumen();
    drawer.querySelector('.drawer__scroll')?.scrollTo(0, 0);
  };
  const pintar = () => {
    const items = Cart.get();
    const n = Cart.count();
    cuenta.textContent = n ? plural(n, 'par', 'pares') : '';
    vacio.hidden = items.length > 0;
    foot.hidden = items.length === 0;
    lista.hidden = items.length === 0;
    lista.innerHTML = items.map((i, k) => lineaHTML(i, k)).join('');
    total.textContent = formatearPrecio(Cart.total());
    if (wsp) wsp.href = wspHref(textoPedido());
    if (!items.length && paso !== 1) irA(1);
    if (paso === 2) { if (envio?.estado.res) envio.calcular(); pintarResumen(); }
  };
  lista.addEventListener('click', e => {
    const p1 = e.target.closest('[data-linea-paso]');
    if (p1) {
      const k = p1.dataset.k;
      const it = Cart.get().find(x => claveLinea(x.id, x.talle) === k);
      if (it) Cart.setQty(k, it.qty + Number(p1.dataset.lineaPaso));
      [...lista.querySelectorAll(`[data-linea-paso="${p1.dataset.lineaPaso}"]`)].find(b => b.dataset.k === k && !b.disabled)?.focus();
      return;
    }
    const q = e.target.closest('[data-quitar]');
    if (!q) return;
    const p = getProducto(q.dataset.quitar.split('|')[0]);
    Cart.remove(q.dataset.quitar);
    if (p) showToast(`Sacaste «${p.nombre}» del carrito`);
    drawer.querySelector('.drawer__head button')?.focus();
  });
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-drawer-cerrar]')) { cerrarCapa(drawer, { devolverFoco: !e.target.closest('a') }); return; }
    if (e.target.closest('[data-ir-caja]')) { irA(2); setTimeout(() => envio?.input?.focus(), 60); return; }
    if (e.target.closest('[data-volver-carrito]')) { irA(1); return; }
    if (e.target.closest('[data-seguir]')) { irA(1); cerrarCapa(drawer); return; }
    if (e.target.closest('[data-finalizar]')) {
      const op = envio?.estado.res?.opciones.find(o => o.id === envio.estado.opcion);
      let falta = false;
      if (!op) { envioErr.hidden = false; envio?.input?.focus(); falta = true; }
      if (!pagoSel.value) { pagoErr.hidden = false; pagoSel.setAttribute('aria-invalid', 'true'); if (!falta) pagoSel.focus(); falta = true; }
      if (falta) return;
      finalizar.disabled = true;
      finalizar.textContent = 'Procesando…';
      setTimeout(() => {
        finalizar.disabled = false;
        finalizar.textContent = 'Finalizar compra';
        showToast('¡Genial! El pago online se activa al pasar la web a producción.');
        irA(3);
        const primero = Cart.get()[0];
        Empaque.play(empaque, primero ? getProducto(primero.id) : null);
        drawer.querySelector('[data-seguir]')?.focus({ preventScroll: true });
      }, 800);
    }
  });
  pagoSel?.addEventListener('change', () => { pagoErr.hidden = true; pagoSel.removeAttribute('aria-invalid'); });
  document.addEventListener('cart:updated', pintar);
  window.abrirCarrito = previo => { if (paso === 3) irA(1); pintar(); abrirCapa(drawer, previo ? { previo } : {}); setTimeout(() => drawer.querySelector('.drawer__head button')?.focus(), 60); };
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', () => window.abrirCarrito(b)));
  irA(1);
  pintar();
}

function avisoSumado(p, n, talle) {
  if (n) showToast(`Sumaste ${n > 1 ? `${n} pares de ` : ''}«${p.nombre}» talle ${talle}`);
  else showToast(`Ya tenés en el carrito todos los pares de talle ${talle}`);
}
function bump(el) {
  if (!el || reduceMotion) return;
  el.classList.remove('sumado'); void el.offsetWidth; el.classList.add('sumado');
}
const cantDe = cont => {
  const st = cont?.querySelector('[data-stepper]');
  const out = st?.querySelector('[data-qty]');
  const max = Math.max(1, parseInt(st?.dataset.max, 10) || TOPE_LINEA);
  const n = Math.max(1, Math.min(parseInt(out?.textContent, 10) || 1, max));
  if (out) out.textContent = '1';
  return n;
};
const pasoStepper = paso => {
  const st = paso.closest('[data-stepper]');
  const out = st.querySelector('[data-qty]');
  const max = Math.max(1, parseInt(st.dataset.max, 10) || TOPE_LINEA);
  const n = (parseInt(out.textContent, 10) || 1) + Number(paso.dataset.paso);
  out.textContent = Math.max(1, Math.min(n, max));
  if (n > max) showToast(max === 1 ? 'Queda un solo par en ese talle' : `Hay ${max} pares en ese talle`);
};
function elegirTalle(ficha, talle) {
  const p = getProducto(ficha.dataset.id);
  if (!p) return;
  ficha.dataset.talle = talle;
  ficha.classList.remove('is-falta');
  const txt = ficha.querySelector('[data-stock-txt]');
  if (txt) txt.textContent = stockTxt(p, talle);
  const st = ficha.querySelector('[data-stepper]');
  if (st) {
    const max = Math.max(1, Math.min(TOPE_LINEA, stockDe(p, talle) || TOPE_LINEA));
    st.dataset.max = max;
    const out = st.querySelector('[data-qty]');
    if ((parseInt(out.textContent, 10) || 1) > max) out.textContent = max;
  }
}
function faltaTalle(ficha) {
  ficha.classList.remove('is-falta'); void ficha.offsetWidth; ficha.classList.add('is-falta');
  const txt = ficha.querySelector('[data-stock-txt]');
  if (txt) txt.textContent = 'Primero elegí tu talle';
  ficha.querySelector('[data-talle-sel]')?.focus();
}

let ultimoElegido = null;
function initCompras() {
  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-ficha] [data-talle-sel]');
    if (sel) elegirTalle(sel.closest('[data-ficha]'), sel.value);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('#quickView')) return;
    const paso = e.target.closest('[data-ficha] [data-paso]');
    if (paso) { pasoStepper(paso); return; }
    const ag = e.target.closest('[data-agregar]');
    const cm = e.target.closest('[data-comprar]');
    if (ag || cm) {
      const ficha = (ag || cm).closest('[data-ficha]');
      const p = ficha && getProducto(ficha.dataset.id);
      if (!p) return;
      const talle = ficha.dataset.talle;
      if (!talle) { faltaTalle(ficha); return; }
      const n = Cart.add(p, talle, cantDe(ficha));
      ultimoElegido = p.id;
      if (cm) window.abrirCarrito?.(cm);
      else { avisoSumado(p, n, talle); bump(ag); }
      return;
    }
    const qv = e.target.closest('[data-qv]');
    if (qv) {
      e.preventDefault();
      const ficha = qv.closest('[data-ficha]') || qv.closest('.prod')?.querySelector('[data-ficha]');
      abrirVistaRapida(qv.dataset.qv, { previo: qv, talle: ficha?.dataset.talle || qv.dataset.qvTalle || '' });
    }
  });
}

let qvEstado = null;
function relacionados(p) {
  let rel = Tienda.consultar({ filtros: { cat: p.cat, marca: p.marca || [], excluir: [p.id], stock: true }, limite: 3 }).items;
  if (rel.length < 3) rel = rel.concat(Tienda.consultar({ filtros: { cat: p.cat, stock: true, excluir: [p.id, ...rel.map(r => r.id)] }, limite: 3 - rel.length }).items);
  return rel;
}
function qvTallesHTML(p, sel) {
  return tallesDe(p).map(t => {
    const n = stockDe(p, t);
    return `<button type="button" class="qv-talle${n ? '' : ' is-sin'}" data-qv-talle="${esc(t)}" aria-pressed="${sel === t}"${n ? '' : ' disabled'} aria-label="Talle ${esc(t)}: ${n ? textoStock(n).toLowerCase() : 'sin stock'}"><b>${esc(t)}</b><small>${n ? (n === 1 ? 'Último' : `${n} pares`) : 'Sin stock'}</small></button>`;
  }).join('');
}
const guiaHTML = () => `<details class="guia"><summary>¿Cuál es mi talle? Ver la guía</summary><table class="guia__tabla"><caption>Medidas orientativas: cada marca calza distinto.</caption><thead><tr><th scope="col">Talle AR</th><th scope="col">Largo del pie</th><th scope="col">US hombre</th></tr></thead><tbody>${GUIA.map(g => `<tr><th scope="row">${g.t}</th><td>${g.cm.toLocaleString('es-AR')} cm</td><td>${g.us}</td></tr>`).join('')}</tbody></table></details>`;
function qvHTML(p, talle) {
  const rel = relacionados(p);
  const fotos = p.fotos || [p.img];
  const hay = stockTotal(p) > 0;
  const numerico = !tallesDe(p).some(k => k.includes('-'));
  const max = talle ? Math.max(1, Math.min(TOPE_LINEA, stockDe(p, talle))) : TOPE_LINEA;
  return `<div class="qv__grid" data-id="${esc(p.id)}">
  <div class="qv__media">
    <figure class="qv__foto"><img data-qv-img src="${esc(fotos[0])}" alt="${esc(p.alt)}" width="800" height="1000"></figure>
    ${fotos.length > 1 ? `<div class="qv__thumbs">${fotos.map((f, k) => `<button type="button" class="qv__thumb" data-qv-foto="${esc(f)}" aria-pressed="${k === 0}" aria-label="Ver la foto ${k + 1} de ${fotos.length}"><img src="${esc(f)}" alt="" width="800" height="1000"></button>`).join('')}</div>` : ''}
    <p class="qv__nota-foto">Precio y stock de ejemplo: en la web real van los tuyos.</p>
  </div>
  <div class="qv__info">
    <p class="qv__cat">${esc(marcaDe(p) || 'Lakali')} · ${esc(catDe(p.cat).nombre)}</p>
    <h2>${esc(p.nombre)}</h2>
    ${precioHTML(p)}
    <div class="qv__grupo"><p class="qv__t">${numerico ? 'Talle (numeración argentina)' : 'Talle'}</p><div class="qv-talles${numerico ? '' : ' qv-talles--rango'}" role="group" aria-label="Talle" data-qv-talles>${qvTallesHTML(p, talle)}</div>${numerico ? guiaHTML() : ''}</div>
    ${hay ? `<p class="qv__stock" data-qv-stock aria-live="polite">${esc(talle ? stockTxt(p, talle) : 'Elegí tu talle')}</p>
    <div class="qv__acciones">${stepperHTML(1, '', max)}<button type="button" class="btn btn--cta prod-add" data-qv-agregar>${ICO.carrito}<span>Agregar al carrito</span></button></div>
    <button type="button" class="btn btn--ghost btn--block" data-qv-comprar>Comprar ahora ${ICO.flecha}</button>` : `<a class="btn btn--cta btn--block" href="${esc(wspHref(MSG_AVISO(p)))}" target="_blank" rel="noopener">${ICO.wsp}<span>Avisame cuando entre</span></a>`}
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__ficha"><div><dt>Marca</dt><dd>${esc(marcaDe(p) || 'Sin marca')}</dd></div><div><dt>Perchero</dt><dd>${esc(catDe(p.cat).nombre)}</dd></div><div><dt>Talles</dt><dd>${esc(rangoTalles(p).replace(/^Talles? /, ''))}</dd></div></dl>
    <a class="qv__wsp" href="${esc(wspHref(`¡Hola Lakali! Quería consultar por: ${p.nombre}.`))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
  </div>
</div>
${rel.length ? `<div class="qv__rel"><h3>En el mismo perchero</h3><ul>${rel.map(r => `<li><button type="button" data-qv-rel="${esc(r.id)}"><span class="qv__rel-foto"><img src="${esc(r.img)}" alt="" width="800" height="1000"></span><span class="qv__rel-n">${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}`;
}
function pintarQvTalle(modal, p) {
  modal.querySelectorAll('[data-qv-talle]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.qvTalle === qvEstado.talle)));
  const txt = modal.querySelector('[data-qv-stock]');
  if (txt) txt.textContent = qvEstado.talle ? stockTxt(p, qvEstado.talle) : 'Elegí tu talle';
  const st = modal.querySelector('[data-stepper]');
  if (st) {
    const max = qvEstado.talle ? Math.max(1, Math.min(TOPE_LINEA, stockDe(p, qvEstado.talle))) : TOPE_LINEA;
    st.dataset.max = max;
    const out = st.querySelector('[data-qty]');
    if ((parseInt(out.textContent, 10) || 1) > max) out.textContent = max;
  }
}
function abrirVistaRapida(id, { reemplazar = false, previo = document.activeElement, talle = '' } = {}) {
  const modal = document.getElementById('quickView');
  const p = getProducto(id);
  if (!modal || !p) return;
  const t = talle && stockDe(p, talle) > 0 ? talle : (talle ? talleQueCalza(p, talle) : '');
  qvEstado = { id: p.id, talle: t };
  ultimoElegido = p.id;
  modal.querySelector('[data-qv-body]').innerHTML = qvHTML(p, t);
  modal.querySelector('.qv__panel').scrollTop = 0;
  modal.setAttribute('aria-label', `Detalle: ${p.nombre}`);
  ponerJsonLdProducto(p);
  if (!reemplazar && !capas.some(c => c.el === modal)) {
    abrirCapa(modal, { previo, alCerrar: () => setParam('producto', null) });
    setTimeout(() => modal.querySelector('.qv__close')?.focus(), 60);
  }
  setParam('producto', p.id);
}
function initVistaRapida() {
  const modal = document.getElementById('quickView');
  if (!modal) return;
  modal.addEventListener('click', e => {
    if (e.target.closest('[data-qv-cerrar]')) { cerrarCapa(modal); return; }
    const p = qvEstado && getProducto(qvEstado.id);
    if (!p) return;
    const paso = e.target.closest('[data-paso]');
    if (paso) { pasoStepper(paso); return; }
    const rel = e.target.closest('[data-qv-rel]');
    if (rel) { abrirVistaRapida(rel.dataset.qvRel, { reemplazar: true }); modal.querySelector('.qv__close')?.focus(); return; }
    const foto = e.target.closest('[data-qv-foto]');
    if (foto) {
      modal.querySelector('[data-qv-img]').src = foto.dataset.qvFoto;
      modal.querySelectorAll('[data-qv-foto]').forEach(b => b.setAttribute('aria-pressed', String(b === foto)));
      return;
    }
    const tal = e.target.closest('[data-qv-talle]');
    if (tal) { qvEstado.talle = tal.dataset.qvTalle; pintarQvTalle(modal, p); return; }
    const agregar = e.target.closest('[data-qv-agregar]');
    const comprar = e.target.closest('[data-qv-comprar]');
    if (agregar || comprar) {
      if (!qvEstado.talle) {
        const txt = modal.querySelector('[data-qv-stock]');
        if (txt) txt.textContent = 'Primero elegí tu talle';
        const box = modal.querySelector('[data-qv-talles]');
        box.classList.remove('is-falta'); void box.offsetWidth; box.classList.add('is-falta');
        box.querySelector('[data-qv-talle]:not([disabled])')?.focus();
        return;
      }
      const n = Cart.add(p, qvEstado.talle, cantDe(modal.querySelector('.qv__info')));
      if (comprar) { const capa = cerrarCapa(modal, { devolverFoco: false }); window.abrirCarrito?.(capa?.previo); }
      else { avisoSumado(p, n, qvEstado.talle); bump(agregar); }
    }
  });
}

function ponerJsonLdProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc,
    image: new URL(p.img, location.href).href, category: catDe(p.cat).titulo, ...(marcaDe(p) ? { brand: { '@type': 'Brand', name: marcaDe(p) } } : {}),
    size: tallesDe(p).join(', '),
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: precioFinal(p), itemCondition: 'https://schema.org/NewCondition', availability: stockTotal(p) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: MARCA } },
  });
}

function initProductoUrl() {
  const id = new URLSearchParams(location.search).get('producto');
  if (id && getProducto(id)) setTimeout(() => abrirVistaRapida(id), 80);
  else if (id) setParam('producto', null);
}

function initCuentas() {
  document.querySelectorAll('[data-n-cat]').forEach(el => { el.textContent = plural(Tienda.contar({ cat: el.dataset.nCat }), 'modelo', 'modelos'); });
  document.querySelectorAll('[data-n-total]').forEach(el => { el.textContent = String(Tienda.contar({})); });
  document.querySelectorAll('[data-marcas-cat]').forEach(ul => {
    const c = ul.dataset.marcasCat;
    const ms = MARCAS.filter(m => Tienda.contar({ cat: c, marca: m.id }) > 0);
    ul.innerHTML = ms.map(m => `<li><a href="${CATALOGO_URL}?cat=${c}&amp;marca=${m.id}">${esc(m.nombre)}<small>${Tienda.contar({ cat: c, marca: m.id })}</small></a></li>`).join('');
    ul.hidden = !ms.length;
  });
}

function initPercheros() {
  const box = document.querySelector('[data-percheros]');
  if (!box) return;
  const items = [...box.querySelectorAll('[data-perchero]')];
  const hover = window.matchMedia('(hover: hover) and (min-width: 1025px)');
  const abrir = li => {
    items.forEach(x => {
      const on = x === li;
      x.classList.toggle('is-abierto', on);
      x.querySelector('.perchero__btn')?.setAttribute('aria-expanded', String(on));
      const d = x.querySelector('.perchero__despliegue');
      if (d) d.inert = !on;
    });
    if (typeof ScrollTrigger !== 'undefined') setTimeout(() => ScrollTrigger.refresh(), 650);
  };
  items.forEach(li => {
    li.querySelector('.perchero__btn')?.addEventListener('click', () => abrir(li));
    li.addEventListener('mouseenter', () => { if (hover.matches && !li.classList.contains('is-abierto')) abrir(li); });
    li.addEventListener('focusin', e => { if (!e.target.closest('.perchero__btn') && !li.classList.contains('is-abierto')) abrir(li); });
  });
  abrir(items.find(x => x.classList.contains('is-abierto')) || items[0]);
}

function initRail() {
  document.querySelectorAll('[data-rail]').forEach(box => {
    const track = box.querySelector('[data-rail-track]');
    const vp = box.querySelector('[data-rail-vp]');
    if (!track || !vp) return;
    const items = Tienda.consultar({ filtros: { ids: DESTACADOS }, limite: 8 }).items;
    items.sort((a, b) => DESTACADOS.indexOf(a.id) - DESTACADOS.indexOf(b.id));
    track.innerHTML = items.map(p => `<li class="rail__item">${cardHTML(p, { anim: 'der' })}</li>`).join('');
    const prev = box.querySelector('[data-rail-prev]');
    const next = box.querySelector('[data-rail-next]');
    const sync = () => {
      const inicio = parseFloat(window.getComputedStyle(track).paddingInlineStart) || 0;
      if (prev) prev.disabled = vp.scrollLeft <= inicio + 2;
      if (next) next.disabled = vp.scrollLeft >= (vp.scrollWidth - vp.clientWidth) - 2;
    };
    const paso = () => (track.querySelector('.rail__item')?.getBoundingClientRect().width || 300) + 16;
    prev?.addEventListener('click', () => vp.scrollBy({ left: -paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    next?.addEventListener('click', () => vp.scrollBy({ left: paso(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    vp.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
    initRailDrag(vp);
  });
}

function initPorTalle() {
  const box = document.querySelector('[data-portalle]');
  if (!box) return;
  const chips = document.querySelector('[data-portalle-chips]');
  const grid = box.querySelector('[data-portalle-grid]');
  const mas = box.querySelector('[data-portalle-mas]');
  const estado = box.querySelector('[data-portalle-estado]');
  if (!chips || !grid) return;
  const OPS = [{ id: '', nombre: 'Todos' }, ...TALLES.map(t => ({ id: t, nombre: t }))];
  let actual = '';
  chips.innerHTML = OPS.map(o => {
    const n = Tienda.contar(o.id ? { talle: o.id } : { stock: true });
    return `<button type="button" class="tchip${o.id ? '' : ' tchip--todos'}" data-tchip="${o.id}" aria-pressed="${o.id === actual}" aria-label="${o.id ? `Talle ${o.id}: ${plural(n, 'modelo', 'modelos')} con stock` : `Todos los talles: ${plural(n, 'modelo', 'modelos')} con stock`}"><b>${esc(o.nombre)}</b><small aria-hidden="true">${n}</small></button>`;
  }).join('');
  const pintar = () => {
    const f = actual ? { talle: actual } : { stock: true };
    const total = Tienda.contar(f);
    chips.querySelectorAll('[data-tchip]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tchip === actual)));
    grid.innerHTML = Tienda.consultar({ filtros: f, limite: 8 }).items.map(p => cardHTML(p, { anim: 'subir', talle: actual })).join('');
    estado.textContent = actual ? `En talle ${actual} hay ${plural(total, 'modelo', 'modelos')} con stock` : `${plural(total, 'modelo', 'modelos')} con stock, en todos los talles`;
    mas.href = `${CATALOGO_URL}${actual ? `?talle=${actual}` : ''}`;
    mas.querySelector('span').textContent = actual ? `Ver los ${total} modelos en talle ${actual}` : `Ver los ${Tienda.contar({})} modelos`;
    revelarNuevos(grid);
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  };
  chips.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tchip]');
    if (!b || !OPS.some(o => o.id === b.dataset.tchip) || b.dataset.tchip === actual) return;
    actual = b.dataset.tchip;
    pintar();
  });
  pintar();
}

const INTENCIONES = [
  { id: 'urbano', re: /\b(urban\w*|calle|diari\w*|casual|salir|facultad|colegio|old ?skool|force|af1|blazer)\b/ },
  { id: 'deportivo', re: /\b(corr\w*|running|runner|entren\w*|gym|gimnasio|deport\w*|caminar|trot\w*|maraton)\b/ },
  { id: 'botines', re: /\b(botin\w*|futbol|cancha|tapon\w*|f5|f7|sintetico|cesped|pelota)\b/ },
  { id: 'ojotas', re: /\b(ojota\w*|sandalia\w*|chancla\w*|pileta|playa|verano|rio)\b/ },
  { id: 'plantillas', re: /\b(plantilla\w*|gel|amortigu\w*|dolor\w*|talon|pie plano)\b/ },
];
const MARCAS_RE = [{ id: 'vans', re: /\bvans?\b/ }, { id: 'jordan', re: /\bjordan\w*\b/ }, { id: 'nike', re: /\bnike\b/ }, { id: 'adidas', re: /\badidas\b/ }];
const RELLENO = new Set('hola buenas buen dia tardes noches quiero queria busco buscando necesito tenes tienen tendras hay algo alguna alguno unas unos una un de del la el los las para por con en mi me que y o a al talle numero calzo zapatilla zapatillas modelo modelos par pares gracias porfa favor sea tipo como cual ver mostrame mostra'.split(' '));
function responder(texto) {
  const t = normTxt(texto).replace(/[¿?¡!.,;:]/g, ' ');
  const nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).map(n => parseFloat(n.replace(',', '.')));
  const wsp = { label: 'Hablar con una persona', href: wspHref(`¡Hola Lakali! Vengo del mostrador de la web. ${texto}`) };
  if (!t.trim()) return { texto: 'Contame qué buscás: un perchero, una marca o tu talle.' };
  if (/\b(gracias|genial|buenisimo|perfecto|joya)\b/.test(t) && t.split(/\s+/).filter(Boolean).length <= 3) return { texto: '¡De nada! Si querés seguir mirando, los percheros están arriba.' };
  if (/\b(envio\w*|envian|mandan|correo|llega\w*|codigo postal|cp)\b/.test(t)) return { texto: 'El envío lo calculás en la caja con tu código postal: te muestra el costo a domicilio y a sucursal del correo antes de pagar.', acciones: [{ label: 'Ir a la caja', href: `${HOME_URL}#caja` }] };
  if (/\b(pag\w*|tarjeta\w*|cuota\w*|transferencia|mercado ?pago|efectivo|debito|credito)\b/.test(t)) return { texto: 'Pagás online al finalizar la compra. En la caja ves los medios de pago antes de confirmar; si preferís coordinar otra forma, escribinos.', acciones: [{ label: 'Ver la caja', href: `${HOME_URL}#caja` }, wsp] };
  if (/\b(cambio\w*|devol\w*|no me (queda|va)|me queda (chica|grande))\b/.test(t)) return { texto: 'Si el talle no te queda, escribinos por WhatsApp con tu número de pedido y lo vemos juntos.', acciones: [wsp] };
  const cm = nums.find(n => n >= 21 && n <= 31.5);
  if (cm && (/\b(cm|centimetro\w*|mide|mido|largo)\b/.test(t) || !nums.some(n => n >= 34 && n <= 46))) {
    const talle = talleDeCm(cm);
    const prods = Tienda.consultar({ filtros: { talle, stock: true }, limite: 3 }).items;
    return { texto: `Con un pie de ${cm.toLocaleString('es-AR')} cm buscá el talle ${talle}. Es una medida orientativa: cada marca calza distinto. Hay ${plural(Tienda.contar({ talle }), 'modelo', 'modelos')} con stock en ${talle}.`, productos: prods, acciones: [{ label: `Ver todo en talle ${talle}`, href: `${CATALOGO_URL}?talle=${talle}` }] };
  }
  const talle = nums.find(n => n >= 34 && n <= 46 && Number.isInteger(n));
  const quiereTalle = /\b(talle|numero|calzo|medida)\b/.test(t);
  const cat = INTENCIONES.find(i => i.re.test(t))?.id || '';
  const marca = MARCAS_RE.find(m => m.re.test(t))?.id || '';
  if (quiereTalle && !talle && !cat && !marca) return { texto: 'Decime cuánto mide tu pie en centímetros, del talón a la punta del dedo más largo, y te digo qué talle buscar. Por ejemplo: «mi pie mide 26 cm».' };
  if (/^\s*(hola|buenas|buen dia|buenas tardes|buenas noches)\s*$/.test(t)) return { texto: '¡Hola! ¿Buscás algo urbano, para correr o para la cancha? También te ayudo con el talle.' };
  const filtros = { stock: true };
  if (cat) filtros.cat = cat;
  if (marca) filtros.marca = marca;
  if (talle) filtros.talle = String(talle);
  const resto = t.split(/\s+/).filter(w => w && !RELLENO.has(w) && !/^\d/.test(w) && !MARCAS_RE.some(m => m.re.test(w)) && !INTENCIONES.some(i => i.re.test(w)) && !['cm', 'air'].includes(w)).join(' ');
  const hayFiltro = !!(filtros.cat || filtros.marca || filtros.talle);
  let prods = [];
  let total = 0;
  let usoQ = false;
  if (resto) {
    total = Tienda.contar({ ...filtros, q: resto });
    if (total) { prods = Tienda.consultar({ filtros: { ...filtros, q: resto }, limite: 3 }).items; usoQ = true; }
  }
  if (!usoQ) {
    if (!hayFiltro) return { texto: 'No te entendí del todo. Probá con un perchero (urbano, deportivo, botines, ojotas o plantillas), una marca o tu talle.', acciones: [wsp] };
    total = Tienda.contar(filtros);
    prods = Tienda.consultar({ filtros, limite: 3 }).items;
  }
  if (!prods.length) return { texto: 'En los percheros de la demo no tengo eso con stock. ¿Querés que te pase con una persona para ver si entra?', acciones: [wsp] };
  const partes = [];
  if (filtros.cat) partes.push(`en el perchero ${catDe(filtros.cat).nombre}`);
  if (filtros.marca) partes.push(`de ${nombreDe(MARCAS, filtros.marca)}`);
  if (filtros.talle) partes.push(`en talle ${filtros.talle}`);
  const url = new URLSearchParams();
  if (filtros.cat) url.set('cat', filtros.cat);
  if (filtros.marca) url.set('marca', filtros.marca);
  if (filtros.talle) url.set('talle', filtros.talle);
  if (usoQ) url.set('q', resto);
  return {
    texto: `Encontré ${plural(total, 'modelo', 'modelos')}${partes.length ? ` ${partes.join(' ')}` : ''}. Te muestro ${prods.length === 1 ? 'el que hay' : `${Math.min(prods.length, 3)}`}:`,
    productos: prods,
    acciones: [{ label: total > prods.length ? `Ver los ${total}` : 'Verlos en el catálogo', href: `${CATALOGO_URL}${url.toString() ? `?${url.toString()}` : ''}` }],
  };
}
function initAsistente() {
  const box = document.querySelector('[data-chat]');
  if (!box) return;
  const msgs = box.querySelector('[data-chat-msgs]');
  const form = box.querySelector('[data-chat-form]');
  const input = form.querySelector('input');
  const chips = box.querySelector('[data-chat-chips]');
  const SUGERIDAS = ['¿Qué talle soy?', 'Jordan en talle 42', 'Zapatillas para correr', '¿Cuánto sale el envío?'];
  chips.innerHTML = SUGERIDAS.map(s => `<button type="button" class="chat__chip" data-chat-sug="${esc(s)}">${esc(s)}</button>`).join('');
  const bajar = () => { msgs.scrollTop = msgs.scrollHeight; };
  const agregar = (html, quien) => {
    const li = document.createElement('li');
    li.className = `chat__msg chat__msg--${quien}`;
    li.innerHTML = html;
    msgs.appendChild(li);
    bajar();
    return li;
  };
  const prodsHTML = ps => (ps?.length ? `<ul class="chat__prods">${ps.map(p => `<li><button type="button" class="chat__prod" data-qv="${esc(p.id)}"><span class="chat__prod-foto"><img src="${esc(p.img)}" alt="" width="800" height="1000"></span><span class="chat__prod-n">${esc(p.nombre)}</span><small>${formatearPrecio(precioFinal(p))}</small></button></li>`).join('')}</ul>` : '');
  const accHTML = as => (as?.length ? `<p class="chat__acc">${as.map(a => `<a href="${esc(a.href)}"${a.href.startsWith('https://wa.me') ? ' target="_blank" rel="noopener"' : ''}>${a.href.startsWith('https://wa.me') ? ICO.wsp : ''}<span>${esc(a.label)}</span></a>`).join('')}</p>` : '');
  const contestar = txt => {
    agregar(`<p>${esc(txt)}</p>`, 'yo');
    const r = responder(txt);
    const escribiendo = agregar('<span class="chat__puntos" aria-label="Escribiendo"><i></i><i></i><i></i></span>', 'bot');
    setTimeout(() => {
      escribiendo.innerHTML = `<p>${esc(r.texto)}</p>${prodsHTML(r.productos)}${accHTML(r.acciones)}`;
      bajar();
    }, reduceMotion ? 0 : 520);
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim().slice(0, 140);
    if (!v) { input.focus(); return; }
    input.value = '';
    contestar(v);
  });
  chips.addEventListener('click', e => {
    const b = e.target.closest('[data-chat-sug]');
    if (b) contestar(b.dataset.chatSug);
  });
  agregar('<p>¡Hola! Soy el asistente del mostrador. ¿Buscás algo urbano, para correr o para la cancha? Si no sabés tu talle, decime cuánto mide tu pie.</p>', 'bot');
}

function initCajaHome() {
  const box = document.querySelector('[data-caja-home]');
  if (box) initEnvioBox(box.querySelector('[data-envio]'), { pares: () => Math.max(1, Cart.count()) });
  const emp = document.querySelector('[data-empaque-home]');
  if (!emp) return;
  const btn = emp.querySelector('[data-empaquetar]');
  const prodElegido = () => {
    const id = ultimoElegido || Cart.get()[0]?.id || 'jordan-1-low-charol';
    return getProducto(id) || getProducto('jordan-1-low-charol');
  };
  btn?.addEventListener('click', () => {
    btn.disabled = true;
    Empaque.play(emp, prodElegido(), { alTerminar: () => { btn.disabled = false; btn.querySelector('span').textContent = 'Empaquetar de nuevo'; } });
  });
  const p = prodElegido();
  const img = emp.querySelector('[data-empaque-img]');
  if (img && p) { img.src = p.img; img.alt = p.alt; }
  const n = emp.querySelector('[data-empaque-nombre]');
  if (n && p) n.textContent = p.nombre;
}

function initLogin() {
  const modal = document.getElementById('loginModal');
  if (!modal) return;
  const form = modal.querySelector('form');
  const usuario = form.querySelector('[name="usuario"]');
  const clave = form.querySelector('[name="clave"]');
  const clave2 = form.querySelector('[name="clave2"]');
  const submit = form.querySelector('[type="submit"]');
  const titulo = modal.querySelector('[data-login-titulo]');
  const sesion = modal.querySelector('[data-login-sesion]');
  const KEY = 'lakali_usuario';
  let modo = 'ingresar';
  const leer = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
  const pintarHeader = () => {
    const u = leer();
    document.querySelectorAll('[data-abrir-login]').forEach(b => {
      const t = b.querySelector('[data-login-txt]');
      if (t) t.textContent = u ? `Hola, ${u}` : (b.dataset.txtBase || 'Ingresar');
      if (b.classList.contains('login-btn')) b.setAttribute('aria-label', u ? `Tu cuenta: ${u}` : 'Ingresar a tu cuenta');
    });
  };
  const err = (input, msg) => {
    const p = form.querySelector(`[data-err="${input.name}"]`);
    if (msg) { p.textContent = msg; p.hidden = false; input.setAttribute('aria-invalid', 'true'); }
    else { p.hidden = true; input.removeAttribute('aria-invalid'); }
    return !msg;
  };
  const ponerModo = m => {
    modo = m;
    modal.querySelectorAll('[data-login-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.loginModo === m)));
    form.querySelectorAll('[data-solo-crear]').forEach(el => { el.hidden = m !== 'crear'; });
    clave.setAttribute('autocomplete', m === 'crear' ? 'new-password' : 'current-password');
    submit.textContent = m === 'crear' ? 'Crear mi cuenta' : 'Entrar al local';
    titulo.textContent = m === 'crear' ? 'Creá tu cuenta' : 'Ingresá a tu cuenta';
    [usuario, clave, clave2].forEach(i => i && err(i, ''));
  };
  const abrir = previo => {
    const u = leer();
    form.hidden = !!u;
    modal.querySelector('.login__tabs').hidden = !!u;
    sesion.hidden = !u;
    if (u) { titulo.textContent = `Hola, ${u}`; sesion.querySelector('b').textContent = u; }
    else ponerModo(modo);
    abrirCapa(modal, { previo });
    setTimeout(() => (u ? sesion.querySelector('button') : usuario).focus(), 60);
  };
  document.querySelectorAll('[data-abrir-login]').forEach(b => {
    const t = b.querySelector('[data-login-txt]');
    if (t) b.dataset.txtBase = t.textContent;
    b.addEventListener('click', () => abrir(b));
  });
  modal.addEventListener('click', e => {
    if (e.target.closest('[data-login-cerrar]')) { cerrarCapa(modal); return; }
    const m = e.target.closest('[data-login-modo]');
    if (m) { ponerModo(m.dataset.loginModo); usuario.focus(); return; }
    if (e.target.closest('[data-login-salir]')) {
      try { localStorage.removeItem(KEY); } catch (er) { void er; }
      pintarHeader();
      cerrarCapa(modal);
      showToast('Cerraste la sesión de prueba');
    }
  });
  form.addEventListener('input', e => { if (e.target.matches('input[aria-invalid]')) err(e.target, ''); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const u = usuario.value.trim();
    let ok = err(usuario, u.length < 3 ? 'Escribí tu usuario o tu email (3 letras como mínimo).' : '');
    ok = err(clave, clave.value.length < 6 ? 'La contraseña tiene que tener 6 caracteres o más.' : '') && ok;
    if (modo === 'crear') ok = err(clave2, clave2.value !== clave.value ? 'Las dos contraseñas no coinciden.' : '') && ok;
    if (!ok) { form.querySelector('[aria-invalid="true"]')?.focus(); return; }
    submit.disabled = true;
    const txt = submit.textContent;
    submit.textContent = 'Entrando…';
    setTimeout(() => {
      const nombre = u.split('@')[0].slice(0, 18);
      try { localStorage.setItem(KEY, nombre); } catch (er) { void er; }
      form.reset();
      submit.disabled = false;
      submit.textContent = txt;
      pintarHeader();
      cerrarCapa(modal);
      showToast(`¡Bienvenido, ${nombre}! Es una cuenta de prueba: en la web real guarda tus pedidos y direcciones.`);
    }, 800);
  });
  pintarHeader();
}

function initRecorrido() {
  const bar = document.querySelector('[data-recorrido]');
  if (!bar) return;
  const links = [...bar.querySelectorAll('[data-parada]')];
  const vos = bar.querySelector('[data-recorrido-vos]');
  const prog = bar.querySelector('[data-recorrido-prog]');
  const lista = bar.querySelector('.recorrido__lista');
  const centro = a => { const r = a.getBoundingClientRect(); const l = lista.getBoundingClientRect(); return r.left - l.left + r.width / 2; };
  const marcar = (k, x) => {
    links.forEach((a, i) => { a.classList.toggle('is-pasada', i < k); if (i === k) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    if (vos) vos.style.transform = `translateX(${x.toFixed(1)}px)`;
    if (prog) prog.style.transform = `scaleX(${Math.max(0, Math.min(1, x / Math.max(1, lista.clientWidth))).toFixed(4)})`;
  };
  if (PAGINA !== 'home') {
    const k = links.findIndex(a => a.dataset.parada === 'percheros');
    const fijar = () => marcar(k, centro(links[k]));
    fijar();
    window.addEventListener('resize', fijar, { passive: true });
    return;
  }
  const secs = links.map(a => document.getElementById(a.dataset.parada));
  let frame = 0;
  const update = () => {
    frame = 0;
    const linea = window.innerHeight * 0.42;
    const tops = secs.map(s => (s ? s.getBoundingClientRect().top : Infinity));
    let k = 0;
    tops.forEach((t, i) => { if (t <= linea) k = i; });
    let x = centro(links[k]);
    if (k < links.length - 1 && Number.isFinite(tops[k + 1]) && Number.isFinite(tops[k])) {
      const f = Math.max(0, Math.min(1, (linea - tops[k]) / Math.max(1, tops[k + 1] - tops[k])));
      x += (centro(links[k + 1]) - x) * f;
    }
    if (window.scrollY < 24) { k = 0; x = centro(links[0]); }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) { k = links.length - 1; x = centro(links[k]); }
    marcar(k, x);
  };
  const pedir = () => { if (!frame) frame = requestAnimationFrame(update); };
  let tAndar = 0;
  window.addEventListener('scroll', () => {
    pedir();
    if (reduceMotion) return;
    bar.classList.add('is-andando');
    clearTimeout(tAndar);
    tAndar = setTimeout(() => bar.classList.remove('is-andando'), 220);
  }, { passive: true });
  window.addEventListener('resize', pedir, { passive: true });
  window.addEventListener('load', pedir);
  update();
}

function initCatalogo() {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  const verMas = document.getElementById('verMas');
  const contador = document.getElementById('contador');
  const mostrando = document.getElementById('mostrando');
  const vacio = document.getElementById('vacio');
  const activos = document.getElementById('filtrosActivos');
  const panel = document.getElementById('filtros');
  const inputQ = document.getElementById('q');
  const selOrden = document.getElementById('orden');
  const titulo = document.getElementById('catTitulo');
  const miga = document.getElementById('migaCat');
  const migaSep = document.querySelector('[data-miga-sep]');
  const tallebar = document.querySelector('[data-tallebar]');
  const params = new URLSearchParams(location.search);
  const TALLE_OPS = TALLES.map(t => ({ id: t, nombre: `Talle ${t}` }));
  const GRUPOS = { cat: CATEGORIAS, marca: MARCAS, talle: TALLE_OPS, precio: PRECIOS };
  const valida = (txt, lista) => [...new Set((txt || '').split(',').map(s => s.trim()).filter(id => lista.some(x => x.id === id)))];
  const e = {
    cat: valida((params.get('cat') || '').toLowerCase(), CATEGORIAS),
    marca: valida((params.get('marca') || '').toLowerCase(), MARCAS),
    talle: valida(params.get('talle') || '', TALLE_OPS),
    precio: valida((params.get('precio') || '').toLowerCase(), PRECIOS),
    q: (params.get('q') || '').trim().slice(0, 60),
    orden: ORDENES.some(x => x.id === params.get('orden')) ? params.get('orden') : 'destacados',
  };
  let cursor = null, mostrados = 0;
  const filtros = (sin = '') => {
    const f = {};
    Object.keys(GRUPOS).forEach(k => { if (sin !== k && e[k].length) f[k] = e[k]; });
    if (e.q) f.q = e.q;
    return f;
  };
  const opcion = (grupo, item, marcado, n) => {
    const cls = grupo === 'talle' ? 'opcion opcion--talle' : 'opcion';
    const txt = grupo === 'talle' ? item.id : item.nombre;
    const lbl = grupo === 'talle' ? ` aria-label="Talle ${esc(item.id)}"` : '';
    return `<label class="${cls}${n ? '' : ' is-cero'}"><input type="checkbox" data-f="${grupo}" value="${esc(item.id)}"${marcado ? ' checked' : ''}${lbl}><span>${esc(txt)}</span><small>${n}</small></label>`;
  };
  function pintarFiltros() {
    Object.keys(GRUPOS).forEach(k => {
      document.querySelectorAll(`[data-f-${k}]`).forEach(box => {
        box.innerHTML = GRUPOS[k].map(it => opcion(k, it, e[k].includes(it.id), Tienda.contar({ ...filtros(k), [k]: it.id }))).join('');
      });
    });
    if (tallebar) {
      tallebar.innerHTML = TALLES.map(t => {
        const n = Tienda.contar({ ...filtros('talle'), talle: t });
        return `<button type="button" class="tchip tchip--sm${n ? '' : ' is-cero'}" data-talle-bar="${t}" aria-pressed="${e.talle.includes(t)}" aria-label="Talle ${t}: ${plural(n, 'modelo', 'modelos')}"><b>${t}</b><small aria-hidden="true">${n}</small></button>`;
      }).join('');
    }
  }
  function tituloActual() {
    const solo = (...ks) => Object.keys(GRUPOS).every(g => ks.includes(g) || !e[g].length);
    if (e.cat.length === 1 && e.marca.length === 1 && solo('cat', 'marca')) return `${catDe(e.cat[0]).nombre}: ${nombreDe(MARCAS, e.marca[0])}`;
    if (e.cat.length === 1 && solo('cat')) return catDe(e.cat[0]).titulo;
    if (e.marca.length === 1 && solo('marca')) return nombreDe(MARCAS, e.marca[0]);
    if (e.talle.length === 1 && solo('talle')) return `Todo en talle ${e.talle[0]}`;
    return '';
  }
  function pintarActivos() {
    const chips = [
      ...Object.keys(GRUPOS).flatMap(k => e[k].map(id => ({ k, id, t: k === 'talle' ? `Talle ${id}` : nombreDe(GRUPOS[k], id) }))),
      ...(e.q ? [{ k: 'q', id: e.q, t: `«${e.q}»` }] : []),
    ];
    activos.hidden = !chips.length;
    activos.innerHTML = (chips.length ? '<span class="f-activos__t">Estás viendo:</span>' : '') + chips.map(c => `<button type="button" class="chip" data-quitar-f="${c.k}" data-v="${esc(c.id)}" aria-label="Quitar filtro ${esc(c.t)}">${esc(c.t)} ${ICO.x}</button>`).join('') + (chips.length > 1 ? '<button type="button" class="limpiar" data-limpiar>Limpiar todo</button>' : '');
    const n = Object.keys(GRUPOS).reduce((s, k) => s + (tallebar && k === 'talle' ? 0 : e[k].length), 0);
    document.querySelectorAll('[data-n-filtros]').forEach(el => { el.textContent = n ? `(${n})` : ''; });
    const t = tituloActual();
    if (titulo) titulo.textContent = t || 'Todos los percheros';
    if (miga) { miga.hidden = !t; miga.textContent = t; }
    if (migaSep) migaSep.hidden = !t;
    document.title = `${t || 'Catálogo'} — ${MARCA}, zapatillas urbanas y deportivas`;
    document.querySelectorAll('[data-cats-menu] a').forEach(a => {
      const u = new URL(a.href, location.href).searchParams;
      const esCat = u.get('cat') && !u.get('marca') && e.cat.length === 1 && e.cat[0] === u.get('cat') && !e.marca.length && !e.talle.length && !e.precio.length && !e.q;
      if (esCat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function sincronizarUrl() {
    Object.keys(GRUPOS).forEach(k => setParam(k, e[k]));
    setParam('q', e.q);
    setParam('orden', e.orden === 'destacados' ? '' : e.orden);
  }
  function render(reiniciar = true) {
    const f = filtros();
    if (reiniciar) { cursor = null; mostrados = 0; grid.innerHTML = ''; }
    const res = Tienda.consultar({ filtros: f, orden: e.orden, cursor, limite: POR_PAGINA });
    const talle = e.talle.length === 1 ? e.talle[0] : '';
    grid.insertAdjacentHTML('beforeend', res.items.map(p => cardHTML(p, { anim: 'subir', talle })).join(''));
    mostrados += res.items.length;
    cursor = res.cursor;
    while (grid.children.length > 96) grid.firstElementChild.remove();
    const total = Tienda.contar(f);
    contador.innerHTML = `${total} <small>${total === 1 ? 'modelo' : 'modelos'}${e.q ? ` para «${esc(e.q)}»` : ''}</small>`;
    vacio.hidden = mostrados > 0;
    grid.hidden = mostrados === 0;
    verMas.hidden = !cursor;
    mostrando.hidden = mostrados === 0;
    mostrando.textContent = `Mostrando ${mostrados} de ${total}`;
    document.querySelectorAll('[data-ver-n]').forEach(el => { el.textContent = `${total}`; });
    revelarNuevos(grid);
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }
  function aplicar() { pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true); }
  document.addEventListener('change', ev => {
    const inp = ev.target.closest('[data-f]');
    if (!inp) return;
    const g = inp.dataset.f;
    e[g] = [...new Set([...document.querySelectorAll(`input[data-f="${g}"]:checked`)].map(x => x.value))];
    aplicar();
  });
  tallebar?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-talle-bar]');
    if (!b) return;
    const t = b.dataset.talleBar;
    e.talle = e.talle.includes(t) ? e.talle.filter(x => x !== t) : [t];
    aplicar();
  });
  let tq = 0;
  inputQ.value = e.q;
  const buscar = () => { e.q = inputQ.value.trim().slice(0, 60); pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true); };
  inputQ.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(buscar, 220); });
  inputQ.closest('form')?.addEventListener('submit', ev => { ev.preventDefault(); clearTimeout(tq); buscar(); inputQ.blur(); });
  selOrden.innerHTML = ORDENES.map(o => `<option value="${o.id}"${o.id === e.orden ? ' selected' : ''}>${esc(o.nombre)}</option>`).join('');
  selOrden.addEventListener('change', () => { e.orden = selOrden.value; sincronizarUrl(); render(true); });
  const limpiar = () => { Object.keys(GRUPOS).forEach(k => { e[k] = []; }); e.q = ''; inputQ.value = ''; aplicar(); };
  document.addEventListener('click', ev => {
    if (ev.target.closest('[data-limpiar]')) { limpiar(); return; }
    const qf = ev.target.closest('[data-quitar-f]');
    if (qf) {
      const k = qf.dataset.quitarF, v = qf.dataset.v;
      if (GRUPOS[k]) e[k] = e[k].filter(x => x !== v);
      else { e.q = ''; inputQ.value = ''; }
      aplicar();
    }
  });
  verMas.addEventListener('click', () => render(false));
  const bd = document.querySelector('.filtros-backdrop');
  const mq = window.matchMedia('(max-width: 1024px)');
  const syncPanel = () => { if (mq.matches && !panel.classList.contains('open')) panel.setAttribute('inert', ''); else panel.removeAttribute('inert'); if (!mq.matches) { panel.classList.remove('open'); bd?.classList.remove('open'); } };
  const abrirPanel = () => { panel.classList.add('open'); bd?.classList.add('open'); document.body.classList.add('no-scroll'); panel.removeAttribute('inert'); panel.querySelector('button, input')?.focus(); };
  const cerrarPanel = () => { panel.classList.remove('open'); bd?.classList.remove('open'); if (!capas.length) document.body.classList.remove('no-scroll'); syncPanel(); };
  mq.addEventListener('change', syncPanel);
  syncPanel();
  if (mq.matches) panel.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  document.querySelectorAll('[data-abrir-filtros]').forEach(b => b.addEventListener('click', abrirPanel));
  document.querySelectorAll('[data-cerrar-filtros]').forEach(b => b.addEventListener('click', () => { cerrarPanel(); document.querySelector('[data-abrir-filtros]')?.focus(); }));
  bd?.addEventListener('click', cerrarPanel);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && panel.classList.contains('open')) cerrarPanel(); else if (panel.classList.contains('open')) atraparFoco(panel, ev); });
  pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true);
  if (params.get('buscar') === '1') { setParam('buscar', null); setTimeout(() => inputQ.focus(), 120); }
}

function initRailDrag(vp) {
  if (!vp) return;
  let dragging = false, moved = false, startX = 0, startScroll = 0, pointerId = null;
  const THRESHOLD = 6;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (e.target.closest('select, input')) return;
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

function initHeroMotion() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  if (reduceMotion || typeof gsap === 'undefined') { hero.classList.add('is-listo'); return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => hero.classList.add('is-listo') });
  const desdeA = (sel, vars, pos) => { const els = hero.querySelectorAll(sel); if (els.length) tl.from(els, vars, pos); };
  desdeA('[data-hero-img]', { scale: 1.08, duration: 1.8 }, 0);
  desdeA('.hero-eyebrow', { y: 16, opacity: 0, duration: 0.9 }, 0.1);
  desdeA('h1', { y: 36, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.18);
  desdeA('.hero-lead', { y: 20, opacity: 0, duration: 1 }, 0.42);
  desdeA('.hero-buscar', { y: 18, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.5);
  desdeA('.hero-ctas .btn', { y: 16, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55);
  desdeA('.hero__cartel', { y: -26, rotation: -4, opacity: 0, duration: 1.2, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.45);
  desdeA('.percheros__barral', { scaleX: 0, transformOrigin: '50% 50%', duration: 1, ease: 'power3.out', clearProps: 'transform' }, 0.3);
  desdeA('.perchero', { yPercent: 14, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'power4.out', clearProps: 'transform,opacity' }, 0.5);
  desdeA('.hero__sello', { scale: 0.9, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.6);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

[initCuentas, initPercheros, initRail, initPorTalle, initMenuCategorias, initCatalogo, initAsistente, initReveals, initHeroMotion, initParallax,
  initNav, initDrawer, initVistaRapida, initCompras, initCajaHome, initLogin, initRecorrido, initFloats, initModelBarScroll, initProductoUrl].forEach(fn => {
  try { fn(); } catch (err) { console.error(err); }
});
Cart.sync();
updateCartBadge();
