const POR_PAGINA = 16;
const TOPE_LINEA = 5000;
const MODELO = document.body.dataset.modelo === '2' ? '2' : '1';
const PAGINA = document.body.dataset.pagina || 'home';
const CATALOGO_URL = MODELO === '2' ? 'catalogo-2.html' : 'catalogo.html';
const HOME_URL = MODELO === '2' ? 'modelo-2.html' : './';
document.documentElement.classList.add('js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

const WSP = '5493534012105';
const MARCA = 'Sublimaciones D.F';

const CATEGORIAS = [
  { id: 'friselina', nombre: 'Bolsas de friselina', img: 'images/bolsa-friselina-rosa.webp' },
  { id: 'tela', nombre: 'Bolsas de tela', img: 'images/bolsa-tela-arcoiris.webp' },
  { id: 'arpillera', nombre: 'Arpillera', img: 'images/bolso-arpillera-fucsia.webp' },
  { id: 'abanicos', nombre: 'Abanicos', img: 'images/abanico-que-calor.webp' },
  { id: 'navidad', nombre: 'Navidad', img: 'images/bolsas-navidad-tela.webp' },
  { id: 'promocionales', nombre: 'Promocionales', img: 'images/promocionales-con-logo.webp' },
];
const PRECIOS = [
  { id: 'hasta-1000', nombre: 'Hasta $1.000', min: 0, max: 1000 },
  { id: '1000-5000', nombre: 'De $1.000 a $5.000', min: 1000, max: 5000 },
  { id: '5000-10000', nombre: 'De $5.000 a $10.000', min: 5000, max: 10000 },
  { id: 'mas-10000', nombre: 'Más de $10.000', min: 10000, max: Infinity },
];
const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];
const MEDIDAS_FRISELINA = [
  { id: 'mini-square', nombre: 'Mini Square', det: '20 × 20 cm', precio: 650 },
  { id: 'mini-pop', nombre: 'Mini Pop', det: '20 × 25 cm', precio: 720 },
  { id: 'urban', nombre: 'Urban', det: '30 × 35 cm', precio: 890 },
  { id: 'wide', nombre: 'Wide', det: '35 × 30 cm', precio: 890 },
  { id: 'plus', nombre: 'Plus', det: '35 × 40 cm', precio: 990 },
  { id: 'maxi', nombre: 'Maxi', det: '40 × 40 cm', precio: 1090 },
  { id: 'xl', nombre: 'XL', det: '40 × 45 cm', precio: 1190 },
];

const PRODUCTOS = [
  { id: 'bolsa-friselina-manijas', num: 1, nombre: 'Bolsa de friselina con manijas', cats: ['friselina'], precio: 650, stock: 5000, logo: true,
    img: 'images/guia-tamanos-friselina.webp', ancho: 1079, alto: 1340, alt: 'Guía de tamaños de bolsas de friselina: Mini Square, Mini Pop, Urban, Wide, Plus, Maxi, XL y riñón',
    desc: 'La bolsa para entregar con cada compra. Siete medidas, de la Mini Square de 20 × 20 cm a la XL de 40 × 45 cm, para estampar con el logo de tu comercio.',
    claves: ['friselina', 'bolsa', 'manija', 'comercio', 'logo', 'urban', 'maxi', 'xl', 'mini', 'plus', 'wide'],
    opciones: { titulo: 'Medida', items: MEDIDAS_FRISELINA } },
  { id: 'abanico-que-calor', num: 2, nombre: 'Abanico de tela «¡Qué calor!»', cats: ['abanicos'], precio: 3200, stock: 120, nuevo: true,
    img: 'images/abanico-que-calor.webp', ancho: 736, alto: 920, alt: 'Mano sosteniendo un abanico fucsia con varillas de madera y la frase ¡Qué calor!',
    desc: 'Abanico de tela fucsia con varillas de madera y la frase en letras claras. Para souvenirs, eventos y los días de calor.',
    claves: ['abanico', 'calor', 'souvenir', 'evento', 'fucsia', 'verano'] },
  { id: 'bolsa-arpillera-muneco', num: 3, nombre: 'Bolsa de arpillera «Muñeco de nieve»', cats: ['navidad', 'arpillera'], precio: 5800, descuento: 10, stock: 60,
    img: 'images/bolsa-arpillera-muneco.webp', ancho: 1024, alto: 1024, alt: 'Bolsa de arpillera con manijas claras y un muñeco de nieve con bufanda roja estampado',
    desc: 'Bolsa de arpillera con manijas de tela y un muñeco de nieve estampado. Para regalar en Navidad o entregar con las compras de diciembre.',
    claves: ['navidad', 'navideña', 'arpillera', 'muñeco', 'nieve', 'regalo'] },
  { id: 'bolsa-brilla-colores', num: 4, nombre: 'Bolsa de tela «Brilla con todos tus colores»', cats: ['tela'], precio: 9800, stock: 8, nuevo: true,
    img: 'images/bolsa-brilla-colores.webp', ancho: 736, alto: 920, alt: 'Bolsa de tela clara pintada a mano con arcoíris, corazones y la frase Brilla con todos tus colores',
    desc: 'Bolsa ecológica de tela clara con arcoíris, corazones y la frase pintados a mano. Cada una sale única.',
    claves: ['tela', 'ecologica', 'arcoiris', 'brilla', 'colores', 'pintada', 'mano', 'corazones'] },
  { id: 'cartera-arpillera-fucsia', num: 5, nombre: 'Cartera de arpillera y tela fucsia «Todo lo puedo en Cristo»', cats: ['arpillera'], precio: 12500, stock: 14,
    img: 'images/cartera-arpillera-fucsia.webp', ancho: 738, alto: 922, alt: 'Cartera de arpillera con frente de tela fucsia, botón de madera y la frase Todo lo puedo en Cristo que me fortalece',
    desc: 'Cartera de arpillera con frente de tela fucsia, botón de madera y manijas de cordón. Frase de Filipenses 4:13 estampada en blanco.',
    claves: ['cartera', 'bolso', 'arpillera', 'fucsia', 'cristo', 'filipenses', 'frase'] },
  { id: 'bolsitas-navidad-arpillera', num: 6, nombre: 'Bolsitas navideñas de arpillera con manijas a rayas', cats: ['navidad', 'arpillera'], precio: 3900, stock: 80,
    img: 'images/bolsitas-navidad-arpillera.webp', ancho: 738, alto: 730, alt: 'Dos bolsitas de arpillera navideñas, una con muñeco de nieve y otra con Papá Noel, con manijas a rayas',
    desc: 'Bolsitas de arpillera con aplique navideño y manijas a rayas verdes o rojas. Para golosinas, souvenirs o regalos chicos.',
    claves: ['navidad', 'navideña', 'arpillera', 'bolsita', 'papa', 'noel', 'muñeco', 'nieve', 'regalo'],
    opciones: { titulo: 'Diseño', items: [{ id: 'muneco', nombre: 'Muñeco de nieve', det: 'Manijas verdes' }, { id: 'papa-noel', nombre: 'Papá Noel', det: 'Manijas rojas' }] } },
  { id: 'bolsa-friselina-rinon', num: 7, nombre: 'Bolsa riñón de friselina 20 × 30 cm', cats: ['friselina'], precio: 520, stock: 5000, logo: true,
    img: 'images/bolsa-friselina-rosa.webp', ancho: 1024, alto: 1024, alt: 'Bolsa de friselina rosa con manija troquelada',
    desc: 'Bolsa de friselina con manija troquelada, de 20 × 30 cm. Liviana y práctica para regalos chicos, bijou o cosmética.',
    claves: ['friselina', 'riñon', 'rinon', 'troquelada', 'bolsa', 'logo', 'rosa'] },
  { id: 'botella-azul', num: 8, nombre: 'Botella de metal con tu logo', cats: ['promocionales'], precio: 14500, stock: 40, logo: true,
    img: 'images/botella-azul.webp', ancho: 1024, alto: 1024, alt: 'Botella de metal azul con tapa a rosca sobre una mesa de mármol',
    desc: 'Botella de metal azul con tapa a rosca. Para regalos empresariales o kits de bienvenida, con tu logo estampado.',
    claves: ['botella', 'promocional', 'empresa', 'regalo', 'logo', 'azul', 'termo'] },
  { id: 'bolsas-navidad-tela', num: 9, nombre: 'Bolsas navideñas de tela, varios diseños', cats: ['navidad', 'tela'], precio: 4200, stock: 150,
    img: 'images/bolsas-navidad-tela.webp', ancho: 736, alto: 920, alt: 'Bolsas de tela con diseños navideños rojos, verdes y crudos',
    desc: 'Bolsas ecológicas de tela con diseños navideños. Elegí el diseño o combiná varios en tu pedido.',
    claves: ['navidad', 'navideña', 'tela', 'bolsa', 'regalo', 'jengibre', 'lunares', 'copos', 'rayas'],
    opciones: { titulo: 'Diseño', items: [
      { id: 'rayas', nombre: 'Rayas rojas', det: 'Fondo crudo' }, { id: 'copos', nombre: 'Copos', det: 'Fondo verde' },
      { id: 'lunares', nombre: 'Lunares dorados', det: 'Fondo rojo' }, { id: 'jengibre', nombre: 'Galletita de jengibre', det: 'Fondo crudo' }] } },
  { id: 'bolsa-navidad-acebo', num: 10, nombre: 'Bolsa de tela navideña con moño y acebo', cats: ['navidad', 'tela'], precio: 5200, descuento: 10, stock: 70,
    img: 'images/bolsa-navidad-acebo.webp', ancho: 720, alto: 900, alt: 'Bolsa de tela cruda con un moño rojo y hojas de acebo estampados',
    desc: 'Bolsa de tela cruda con moño rojo y hojas de acebo estampados. Va sola como regalo o con algo adentro.',
    claves: ['navidad', 'navideña', 'tela', 'moño', 'acebo', 'regalo'] },
  { id: 'bolsa-tela-arcoiris', num: 11, nombre: 'Bolsa de tela con arcoíris', cats: ['tela'], precio: 5600, stock: 45,
    img: 'images/bolsa-tela-arcoiris.webp', ancho: 1024, alto: 1024, alt: 'Bolsa de tela cruda con un arcoíris y corazones estampados',
    desc: 'Bolsa ecológica de tela cruda con arcoíris y corazones estampados en colores suaves.',
    claves: ['tela', 'ecologica', 'arcoiris', 'corazones', 'bolsa'] },
  { id: 'bolsa-arpillera-papa-noel', num: 12, nombre: 'Bolsa de arpillera con cordón «Papá Noel»', cats: ['navidad', 'arpillera'], precio: 3600, stock: 90,
    img: 'images/bolsa-arpillera-papa-noel.webp', ancho: 1024, alto: 1024, alt: 'Bolsa de arpillera con cordón y Papá Noel con farol estampado',
    desc: 'Bolsa de arpillera con cierre de cordón y Papá Noel estampado. Para envolver regalos sin papel.',
    claves: ['navidad', 'navideña', 'arpillera', 'papa', 'noel', 'cordon', 'regalo'] },
  { id: 'bolsa-arpillera-lisa', num: 13, nombre: 'Bolsa de arpillera con manijas de tela', cats: ['arpillera'], precio: 4500, stock: 200, logo: true,
    img: 'images/bolsa-arpillera-lisa.webp', ancho: 1024, alto: 1024, alt: 'Bolsa de arpillera natural lisa con manijas de tela clara',
    desc: 'Bolsa de arpillera natural con manijas de tela clara, lista para estampar con tu logo o un diseño propio.',
    claves: ['arpillera', 'lisa', 'natural', 'bolsa', 'logo', 'yute'] },
  { id: 'bolsa-arpillera-cordon', num: 14, nombre: 'Bolsa de arpillera con manijas de cordón', cats: ['arpillera'], precio: 4900, stock: 150, logo: true,
    img: 'images/bolsa-arpillera-cordon.webp', ancho: 960, alto: 1200, alt: 'Bolsa de arpillera natural con manijas de cordón',
    desc: 'Bolsa de arpillera natural con manijas de cordón, lista para estampar con tu logo.',
    claves: ['arpillera', 'lisa', 'natural', 'cordon', 'bolsa', 'logo', 'yute'] },
  { id: 'bolso-arpillera-fucsia', num: 15, nombre: 'Bolso de arpillera con laterales fucsia', cats: ['arpillera'], precio: 9900, stock: 35, logo: true,
    img: 'images/bolso-arpillera-fucsia.webp', ancho: 1024, alto: 1024, alt: 'Bolso de arpillera con laterales y manijas fucsia',
    desc: 'Bolso de arpillera con laterales y manijas fucsia. Amplio, con espacio al frente para estampar un logo o una frase.',
    claves: ['bolso', 'arpillera', 'fucsia', 'logo', 'cartera'] },
  { id: 'abanico-rosa', num: 16, nombre: 'Abanico de tela rosa para personalizar', cats: ['abanicos'], precio: 2600, stock: 300, logo: true,
    img: 'images/abanico-rosa.webp', ancho: 900, alto: 1125, alt: 'Abanico de tela rosa claro con varillas de bambú sobre fondo rosa',
    desc: 'Abanico de tela rosa claro con varillas de bambú, para personalizar con un nombre, una fecha o tu logo.',
    claves: ['abanico', 'rosa', 'souvenir', 'evento', 'casamiento', 'cumpleaños', 'personalizado', 'logo'] },
  { id: 'promocionales-con-logo', num: 17, nombre: 'Artículos promocionales con tu logo', cats: ['promocionales'], precio: null, stock: 1, logo: true,
    img: 'images/promocionales-con-logo.webp', ancho: 736, alto: 736, alt: 'Remeras, gorras, botellas, cuadernos, mochilas y bolsas azules con un logo estampado',
    desc: 'Remeras, gorras, botellas, cuadernos, mochilas, bolsas y más, con el logo de tu empresa. Contanos qué necesitás y te pasamos el presupuesto.',
    claves: ['promocional', 'merchandising', 'empresa', 'remera', 'gorra', 'cuaderno', 'mochila', 'logo', 'regalo'] },
];
const DESTACADOS = ['bolsa-friselina-manijas', 'abanico-que-calor', 'bolsa-arpillera-muneco', 'bolsa-brilla-colores', 'cartera-arpillera-fucsia', 'bolsitas-navidad-arpillera', 'bolsa-friselina-rinon', 'botella-azul'];

const GUIA_MODELOS = [
  { id: 'mini-square', nombre: 'Mini Square', w: 20, h: 20, prod: 'bolsa-friselina-manijas', op: 'mini-square' },
  { id: 'mini-pop', nombre: 'Mini Pop', w: 20, h: 25, prod: 'bolsa-friselina-manijas', op: 'mini-pop' },
  { id: 'urban', nombre: 'Urban', w: 30, h: 35, prod: 'bolsa-friselina-manijas', op: 'urban' },
  { id: 'wide', nombre: 'Wide', w: 35, h: 30, prod: 'bolsa-friselina-manijas', op: 'wide' },
  { id: 'plus', nombre: 'Plus', w: 35, h: 40, prod: 'bolsa-friselina-manijas', op: 'plus' },
  { id: 'maxi', nombre: 'Maxi', w: 40, h: 40, prod: 'bolsa-friselina-manijas', op: 'maxi' },
  { id: 'xl', nombre: 'XL', w: 40, h: 45, prod: 'bolsa-friselina-manijas', op: 'xl' },
  { id: 'rinon', nombre: 'Riñón', w: 20, h: 30, prod: 'bolsa-friselina-rinon', op: '', rinon: true },
];
const GUIA_COLORES = { crudo: { nombre: 'Crudo', c: '#EFE4CC', m: '#D9C9A6' }, blanco: { nombre: 'Blanco', c: '#FBFAF7', m: '#DEDAD0' }, rosa: { nombre: 'Rosa', c: '#F1B7CB', m: '#DD94B0' } };
const GUIA_TAMS = { chico: 0.36, mediano: 0.52, grande: 0.7 };

const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const catNombre = p => catDe(p?.cats?.[0]).nombre;
const conDescuento = (v, p) => (p?.descuento > 0 ? Math.round(v * (1 - p.descuento / 100)) : v);
const opcionDe = (p, op) => p?.opciones?.items.find(x => x.id === op) || null;
const tieneOps = p => !!p?.opciones?.items?.length;
const cotiza = p => p?.precio == null;
const precioLista = (p, op = '') => {
  if (cotiza(p)) return null;
  const o = opcionDe(p, op);
  return o && o.precio != null ? o.precio : p.precio;
};
const precioFinal = (p, op = '') => {
  const v = precioLista(p, op);
  return v == null ? null : conDescuento(v, p);
};
const precioBase = p => {
  if (cotiza(p)) return null;
  const vs = tieneOps(p) ? p.opciones.items.map(o => (o.precio != null ? o.precio : p.precio)) : [p.precio];
  return conDescuento(Math.min(...vs), p);
};
const variaPrecio = p => tieneOps(p) && new Set(p.opciones.items.map(o => o.precio ?? p.precio)).size > 1;
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  const v = precioBase(p);
  return !!r && v != null && v >= r.min && v < r.max;
};

const Tienda = crearTienda(PRODUCTOS, { tope: 100 });

function crearTienda(coleccion, { tope = 100 } = {}) {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const visibles = coleccion.filter(p => p.visible !== false);
  const indice = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.desc, ...(p.cats || []).map(c => catDe(c).nombre), ...(p.claves || []), ...(p.opciones?.items || []).map(o => `${o.nombre} ${o.det || ''}`),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const ordenes = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.some(c => (p.cats || []).includes(c))) return false;
    if (precio.length && !precio.some(id => enRango(p, id))) return false;
    if (f.logo && !p.logo) return false;
    if (f.stock && !(p.stock > 0)) return false;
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
    const sinPrecio = p => (precioBase(p) == null ? 1 : 0);
    switch (orden) {
      case 'precio-asc': return (a, b) => sinPrecio(a) - sinPrecio(b) || precioBase(a) - precioBase(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => sinPrecio(a) - sinPrecio(b) || precioBase(b) - precioBase(a) || desempate(a, b);
      case 'nombre': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
      default: return (a, b) => (a.num || 999) - (b.num || 999) || desempate(a, b);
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
const plural = (n, uno, varios) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : varios}`;
const claveLinea = i => `${i.id}|${i.op || ''}|${i.nota || ''}`;
const topeDe = p => Math.max(0, Math.min(TOPE_LINEA, parseInt(p?.stock, 10) || 0));
const varTexto = (p, op, nota) => [opcionDe(p, op) ? `${opcionDe(p, op).nombre}${opcionDe(p, op).det && p.opciones.titulo === 'Medida' ? ` ${opcionDe(p, op).det}` : ''}` : '', nota || ''].filter(Boolean).join(' · ');

const Cart = {
  KEY: 'sublimacionesdf_cart',
  get() { try { const v = JSON.parse(localStorage.getItem(this.KEY)); return Array.isArray(v) ? v : []; } catch { return []; } },
  save(items) { try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (err) { void err; } document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, op = '', qty = 1, nota = '') {
    if (!producto || cotiza(producto)) return 0;
    if (tieneOps(producto) && !opcionDe(producto, op)) return 0;
    if (!tieneOps(producto)) op = '';
    const tope = topeDe(producto);
    if (tope <= 0) return 0;
    const items = this.get();
    const n = Math.max(1, Math.min(parseInt(qty, 10) || 1, tope));
    const k = claveLinea({ id: producto.id, op, nota });
    const existing = items.find(i => claveLinea(i) === k);
    const antes = existing ? existing.qty : 0;
    if (existing) existing.qty = Math.min(existing.qty + n, tope);
    else items.push({ id: producto.id, op, nota, qty: n });
    this.save(items);
    return (existing ? existing.qty : n) - antes;
  },
  setQty(k, qty) {
    const items = this.get();
    const it = items.find(i => claveLinea(i) === k);
    if (!it) return;
    it.qty = Math.max(1, Math.min(parseInt(qty, 10) || 1, topeDe(getProducto(it.id))));
    this.save(items);
  },
  remove(k) { this.save(this.get().filter(i => claveLinea(i) !== k)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  lineas() { return this.get().length; },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); const v = p ? precioFinal(p, i.op) : null; return v != null ? s + v * i.qty : s; }, 0); },
  sync() {
    const crudo = this.get();
    const limpias = [];
    let changed = false;
    crudo.slice(0, 60).forEach(i => {
      const p = i && getProducto(i.id);
      if (!p || cotiza(p) || (tieneOps(p) && !opcionDe(p, i.op))) { changed = true; return; }
      const tope = topeDe(p);
      if (tope <= 0) { changed = true; return; }
      const linea = { id: p.id, op: tieneOps(p) ? i.op : '', nota: String(i.nota || '').slice(0, 80), qty: Math.max(1, Math.min(parseInt(i.qty, 10) || 1, tope)) };
      const previa = limpias.find(x => claveLinea(x) === claveLinea(linea));
      if (previa) { previa.qty = Math.min(previa.qty + linea.qty, tope); changed = true; return; }
      if (linea.qty !== i.qty || linea.op !== i.op || linea.nota !== i.nota) changed = true;
      limpias.push(linea);
    });
    if (crudo.length > 60) changed = true;
    if (changed) this.save(limpias);
  },
};

function textoPedido(items = Cart.get()) {
  let total = 0;
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    const v = p ? precioFinal(p, i.op) : null;
    if (v == null) return '';
    const sub = v * i.qty;
    total += sub;
    const vt = varTexto(p, i.op, i.nota);
    return `• ${i.qty.toLocaleString('es-AR')} × ${p.nombre}${vt ? ` (${vt})` : ''} — ${formatearPrecio(sub)}`;
  }).filter(Boolean);
  return `¡Hola ${MARCA}! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(total)}\nSi lleva mi logo, se los mando por acá.`;
}

const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  mas: SVG('<path d="M12 5l0 14"/><path d="M5 12l14 0"/>'),
  menos: SVG('<path d="M5 12l14 0"/>'),
  x: SVG('<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>'),
  flecha: SVG('<path d="M5 12l14 0"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/>'),
  chispa: SVG('<path d="M12 3l1.8 5.2l5.2 1.8l-5.2 1.8l-1.8 5.2l-1.8 -5.2l-5.2 -1.8l5.2 -1.8z"/>'),
  carrito: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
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
  nav.addEventListener('click', e => { if (e.target.closest('a')) close(); });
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
  const otros = ['precio', 'logo', 'q'].some(k => params.get(k));
  document.querySelectorAll('[data-cats-menu]').forEach(ul => {
    ul.innerHTML = CATEGORIAS.map(c => {
      const cur = PAGINA === 'catalogo' && cat === c.id && !otros;
      return `<li><a href="${CATALOGO_URL}?cat=${c.id}"${cur ? ' aria-current="page"' : ''}><span class="cats-menu__foto"><img src="${esc(c.img)}" alt="" width="736" height="920"></span><span><b>${esc(c.nombre)}</b><small>${plural(Tienda.contar({ cat: c.id }), 'producto', 'productos')}</small></span></a></li>`;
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
  document.querySelectorAll('[data-cat-cuenta]').forEach(el => { el.textContent = plural(Tienda.contar({ cat: el.dataset.catCuenta }), 'producto', 'productos'); });
  document.querySelectorAll('[data-total-prods]').forEach(el => { el.textContent = Tienda.contar({}); });
}

function setParam(k, v) {
  try {
    const u = new URL(location.href);
    if (v == null || v === '' || v === false || (Array.isArray(v) && !v.length)) u.searchParams.delete(k);
    else u.searchParams.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : v);
    window.history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? `?${u.searchParams.toString().replace(/%2C/g, ',')}` : '') + u.hash);
  } catch (err) { void err; }
}

const stepperHTML = (n = 1, max = TOPE_LINEA, nombre = '') => `<div class="stepper" data-stepper data-max="${max}"><button type="button" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button><input type="number" data-qty value="${n}" min="1" max="${max}" inputmode="numeric" aria-label="Cantidad${nombre ? ` de ${esc(nombre)}` : ''}"><button type="button" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
function precioHTML(p, op = '') {
  if (cotiza(p)) return '<p class="precio" data-precio><span class="precio__cotizar">Precio a cotizar</span></p>';
  const o = opcionDe(p, op);
  const fin = o ? precioFinal(p, op) : precioBase(p);
  const lista = o ? precioLista(p, op) : (p.descuento > 0 ? Math.round(fin / (1 - p.descuento / 100)) : fin);
  const desde = !o && variaPrecio(p) ? '<span class="precio__desde">desde</span>' : '';
  if (p.descuento > 0) return `<p class="precio precio--oferta" data-precio>${desde}<span class="precio__v">${formatearPrecio(fin)}</span><s>${formatearPrecio(lista)}</s></p>`;
  return `<p class="precio" data-precio>${desde}<span class="precio__v">${formatearPrecio(fin)}</span></p>`;
}
function etiquetasHTML(p) {
  const out = [];
  if (p.descuento > 0) out.push(`<span class="etq etq--oferta">-${p.descuento}%</span>`);
  else if (p.logo) out.push(`<span class="etq etq--logo">${ICO.chispa}Con tu logo</span>`);
  else if (p.nuevo) out.push('<span class="etq etq--nuevo">Nuevo</span>');
  if (p.stock > 0 && p.stock <= 10 && !cotiza(p)) out.push('<span class="etq etq--nuevo">Últimas unidades</span>');
  return out.join('');
}
const selHTML = (p, sel, cls) => `<select class="${cls}" data-op-sel aria-label="${esc(p.opciones.titulo)} de ${esc(p.nombre)}"><option value="">Elegí ${esc(p.opciones.titulo.toLowerCase())}</option>${p.opciones.items.map(o => `<option value="${esc(o.id)}"${sel === o.id ? ' selected' : ''}>${esc(o.nombre)}${o.det ? ` · ${esc(o.det)}` : ''}</option>`).join('')}</select>`;
const msgCotizar = p => `¡Hola ${MARCA}! Quiero cotizar: ${p.nombre}. Cantidad: … Les mando mi logo por acá.`;

const ANIMS = {
  subir: ' data-animate="subir" style="opacity:0;transform:translateY(40px)"',
  no: '',
};
function cardHTML(p, { anim = 'subir' } = {}) {
  const a = ANIMS[anim] ?? ANIMS.subir;
  const id = esc(p.id);
  const ops = tieneOps(p);
  let cuerpo;
  if (cotiza(p)) {
    cuerpo = `<a class="btn btn--ghost btn--sm prod__cotizar" href="${esc(wspHref(msgCotizar(p)))}" target="_blank" rel="noopener">${ICO.wsp}<span>Pedir cotización</span></a>`;
  } else {
    cuerpo = `<div class="prod__compra${ops ? ' prod__compra--ops' : ''}">
      ${ops ? selHTML(p, '', 'prod__sel') : ''}
      <div class="prod-actions">${stepperHTML(1, topeDe(p), p.nombre)}<button type="button" class="btn btn--cta btn--sm prod-add" data-agregar aria-label="Agregar ${esc(p.nombre)} al carrito">${ICO.carrito}<span>Agregar</span></button></div>
      <button type="button" class="prod__comprar" data-comprar>Comprar ahora ${ICO.flecha}</button>
    </div>${ops ? `<button type="button" class="btn btn--tinta btn--sm prod__elegir" data-qv="${id}">Elegir ${esc(p.opciones.titulo.toLowerCase())}</button>` : ''}`;
  }
  return `<article class="prod" data-id="${id}"${a}>
  <div class="prod__media"><button type="button" class="prod__ver" data-qv="${id}" aria-label="Ver el detalle de ${esc(p.nombre)}"><img class="prod__img" src="${esc(p.img)}" alt="${esc(p.alt)}" width="${p.ancho}" height="${p.alto}" decoding="async"><span class="prod__mirar" aria-hidden="true">Ver detalle</span></button>${etiquetasHTML(p)}</div>
  <div class="prod__info" data-ficha data-id="${id}" data-op="">
    <p class="prod__cat">${esc(catNombre(p))}</p>
    <h3 class="prod__nombre"><button type="button" data-qv="${id}">${esc(p.nombre)}</button></h3>
    ${precioHTML(p)}
    ${cuerpo}
  </div>
</article>`;
}
function filaHTML(p, { anim = 'subir' } = {}) {
  const a = ANIMS[anim] ?? ANIMS.subir;
  const id = esc(p.id);
  const ops = tieneOps(p);
  const acc = cotiza(p)
    ? `<a class="btn btn--ghost btn--sm fila__add" href="${esc(wspHref(msgCotizar(p)))}" target="_blank" rel="noopener">${ICO.wsp}<span>Cotizar</span></a>`
    : `${stepperHTML(1, topeDe(p), p.nombre)}<button type="button" class="btn btn--cta btn--sm fila__add" data-agregar aria-label="Agregar ${esc(p.nombre)} al pedido">${ICO.carrito}<span>Agregar</span></button>`;
  return `<article class="fila" data-ficha data-id="${id}" data-op=""${a}>
  <button type="button" class="fila__foto" data-qv="${id}" aria-label="Ver el detalle de ${esc(p.nombre)}"><img src="${esc(p.img)}" alt="${esc(p.alt)}" width="${p.ancho}" height="${p.alto}" decoding="async"></button>
  <div class="fila__info">
    <h3 class="fila__nombre"><button type="button" data-qv="${id}">${esc(p.nombre)}</button></h3>
    <p class="fila__meta"><span>${esc(catNombre(p))}</span>${etiquetasHTML(p)}</p>
    ${ops ? selHTML(p, '', 'fila__sel') : ''}
  </div>
  <div class="fila__precio">${precioHTML(p)}${cotiza(p) ? '' : '<small>por unidad</small>'}</div>
  <div class="fila__acc">${acc}</div>
</article>`;
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n > 999 ? '999+' : n;
    b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
  document.querySelectorAll('[data-abrir-carrito][aria-label]').forEach(el => { el.setAttribute('aria-label', n ? `Abrir el carrito, ${plural(n, 'unidad', 'unidades')}, ${formatearPrecio(Cart.total())}` : 'Abrir el carrito'); });
}
document.addEventListener('cart:updated', updateCartBadge);

function lineaHTML(i, k) {
  const p = getProducto(i.id);
  const v = p ? precioFinal(p, i.op) : null;
  if (v == null) return '';
  const key = esc(claveLinea(i));
  const tope = topeDe(p);
  const vt = varTexto(p, i.op, i.nota);
  return `<li class="linea" style="transition-delay:${Math.min(k * 0.05, 0.3)}s">
  <span class="linea__foto"><img src="${esc(p.img)}" alt="" width="${p.ancho}" height="${p.alto}"></span>
  <div class="linea__info">
    <p class="linea__nombre">${esc(p.nombre)}</p>
    <p class="linea__var">${esc(vt || catNombre(p))} · ${formatearPrecio(v)} c/u</p>
    <div class="linea__fila">
      <div class="stepper"><button type="button" data-linea-paso="-1" data-k="${key}" aria-label="Restar uno de ${esc(p.nombre)}"${i.qty <= 1 ? ' disabled' : ''}>${ICO.menos}</button><input type="number" data-linea-qty data-k="${key}" value="${i.qty}" min="1" max="${tope}" inputmode="numeric" aria-label="Cantidad de ${esc(p.nombre)}"><button type="button" data-linea-paso="1" data-k="${key}" aria-label="Sumar uno de ${esc(p.nombre)}"${i.qty >= tope ? ' disabled' : ''}>${ICO.mas}</button></div>
      <p class="linea__precio">${formatearPrecio(v * i.qty)}</p>
    </div>
  </div>
  <button type="button" class="linea__quitar" data-quitar="${key}" aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button>
</li>`;
}

function finalizarCompra(btn) {
  if (!Cart.count() || btn.disabled) return;
  const txt = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Procesando…';
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = txt;
    showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  }, 800);
}

function initDrawer() {
  const drawer = document.getElementById('cartDrawer');
  if (!drawer) return;
  const lista = drawer.querySelector('[data-drawer-lista]');
  const vacio = drawer.querySelector('[data-drawer-vacio]');
  const foot = drawer.querySelector('[data-drawer-foot]');
  const total = drawer.querySelector('[data-drawer-total]');
  const cuenta = drawer.querySelector('[data-drawer-cuenta]');
  const wsp = drawer.querySelector('[data-drawer-wsp]');
  drawer.querySelector('[data-ir-tienda]')?.setAttribute('href', CATALOGO_URL);
  const pintar = () => {
    const items = Cart.get();
    const n = Cart.count();
    cuenta.textContent = n ? `· ${plural(n, 'unidad', 'unidades')}` : '';
    vacio.hidden = items.length > 0;
    foot.hidden = items.length === 0;
    lista.hidden = items.length === 0;
    lista.innerHTML = items.map((i, k) => lineaHTML(i, k)).join('');
    total.textContent = formatearPrecio(Cart.total());
    if (wsp) wsp.href = wspHref(textoPedido());
  };
  lista.addEventListener('click', e => {
    const p1 = e.target.closest('[data-linea-paso]');
    if (p1) {
      const k = p1.dataset.k;
      const it = Cart.get().find(x => claveLinea(x) === k);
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
  lista.addEventListener('change', e => {
    const inp = e.target.closest('[data-linea-qty]');
    if (inp) Cart.setQty(inp.dataset.k, inp.value);
  });
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-drawer-cerrar]')) { cerrarCapa(drawer, { devolverFoco: !e.target.closest('a') }); return; }
    const fin = e.target.closest('[data-finalizar]');
    if (fin) finalizarCompra(fin);
  });
  document.addEventListener('cart:updated', pintar);
  window.abrirCarrito = previo => { pintar(); abrirCapa(drawer, previo ? { previo } : {}); setTimeout(() => drawer.querySelector('.drawer__head button')?.focus(), 60); };
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', () => window.abrirCarrito(b)));
  pintar();
}

function initPanelPedido() {
  const paneles = [...document.querySelectorAll('[data-panel-pedido]')];
  if (!paneles.length) return;
  const pintar = () => {
    const items = Cart.get();
    const n = Cart.count();
    paneles.forEach(pp => {
      pp.querySelector('[data-panel-cuenta]').textContent = n ? plural(n, 'unidad', 'unidades') : '';
      pp.querySelector('[data-panel-vacio]').hidden = items.length > 0;
      pp.querySelector('[data-panel-pie]').hidden = items.length === 0;
      const ul = pp.querySelector('[data-panel-lista]');
      ul.hidden = items.length === 0;
      ul.innerHTML = items.map(i => {
        const p = getProducto(i.id);
        const v = p ? precioFinal(p, i.op) : null;
        if (v == null) return '';
        const vt = varTexto(p, i.op, i.nota);
        return `<li class="pp-linea"><span class="pp-linea__n">${i.qty.toLocaleString('es-AR')} × ${esc(p.nombre)}${vt ? `<small>${esc(vt)}</small>` : ''}</span><b>${formatearPrecio(v * i.qty)}</b><button type="button" data-pp-quitar="${esc(claveLinea(i))}" aria-label="Quitar ${esc(p.nombre)} del pedido">${ICO.x}</button></li>`;
      }).join('');
      pp.querySelector('[data-panel-total]').textContent = formatearPrecio(Cart.total());
      pp.querySelector('[data-panel-wsp]').href = wspHref(textoPedido());
    });
  };
  paneles.forEach(pp => pp.addEventListener('click', e => {
    const q = e.target.closest('[data-pp-quitar]');
    if (q) {
      const p = getProducto(q.dataset.ppQuitar.split('|')[0]);
      Cart.remove(q.dataset.ppQuitar);
      if (p) showToast(`Sacaste «${p.nombre}» del pedido`);
      return;
    }
    const fin = e.target.closest('[data-finalizar-panel]');
    if (fin) finalizarCompra(fin);
  }));
  document.addEventListener('cart:updated', pintar);
  pintar();
}

function bump(el) {
  if (!el || reduceMotion) return;
  el.classList.remove('sumado'); void el.offsetWidth; el.classList.add('sumado');
}
const cantDe = cont => {
  const st = cont?.querySelector('[data-stepper]');
  const inp = st?.querySelector('[data-qty]');
  const max = Math.max(1, parseInt(st?.dataset.max, 10) || TOPE_LINEA);
  const n = Math.max(1, Math.min(parseInt(inp?.value, 10) || 1, max));
  return n;
};
const pasoStepper = paso => {
  const st = paso.closest('[data-stepper]');
  const inp = st.querySelector('[data-qty]');
  const max = Math.max(1, parseInt(st.dataset.max, 10) || TOPE_LINEA);
  const n = (parseInt(inp.value, 10) || 1) + Number(paso.dataset.paso);
  inp.value = Math.max(1, Math.min(n, max));
  inp.dispatchEvent(new window.Event('input', { bubbles: true }));
};
function avisoSumado(p, n, op, nota) {
  const vt = varTexto(p, op, nota);
  if (n) showToast(`Sumaste ${n > 1 ? `${n.toLocaleString('es-AR')} × ` : ''}«${p.nombre}»${vt ? ` (${vt})` : ''}`);
  else showToast('Ya tenés en el carrito todo el stock de ese producto');
}
function faltaOpcion(ficha, p) {
  const sel = ficha.querySelector('[data-op-sel]');
  if (!sel) return;
  sel.classList.remove('is-falta'); void sel.offsetWidth; sel.classList.add('is-falta');
  sel.focus();
  showToast(`Primero elegí ${p.opciones.titulo.toLowerCase()}`);
}

function initCompras() {
  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-ficha] [data-op-sel]');
    if (sel) {
      const ficha = sel.closest('[data-ficha]');
      const p = getProducto(ficha.dataset.id);
      ficha.dataset.op = sel.value;
      const pr = ficha.querySelector('[data-precio]');
      if (p && pr) pr.outerHTML = precioHTML(p, sel.value);
      return;
    }
    const inp = e.target.closest('[data-ficha] [data-qty]');
    if (inp) {
      const max = parseInt(inp.max, 10) || TOPE_LINEA;
      inp.value = Math.max(1, Math.min(parseInt(inp.value, 10) || 1, max));
    }
  });
  document.addEventListener('click', e => {
    if (e.target.closest('#quickView') || e.target.closest('[data-guia]')) return;
    const paso = e.target.closest('[data-ficha] [data-paso]');
    if (paso) { pasoStepper(paso); return; }
    const ag = e.target.closest('[data-agregar]');
    const cm = e.target.closest('[data-comprar]');
    if (ag || cm) {
      const ficha = (ag || cm).closest('[data-ficha]');
      const p = ficha && getProducto(ficha.dataset.id);
      if (!p) return;
      const op = ficha.dataset.op || '';
      if (tieneOps(p) && !op) { faltaOpcion(ficha, p); return; }
      const n = Cart.add(p, op, cantDe(ficha));
      const inp = ficha.querySelector('[data-qty]');
      if (inp) inp.value = '1';
      if (cm) window.abrirCarrito?.(cm);
      else { avisoSumado(p, n, op); bump(ag); }
      return;
    }
    const qv = e.target.closest('[data-qv]');
    if (qv) {
      e.preventDefault();
      const ficha = qv.closest('[data-ficha]') || qv.closest('.prod')?.querySelector('[data-ficha]');
      abrirVistaRapida(qv.dataset.qv, { previo: qv, op: ficha?.dataset.op || '' });
    }
  });
}

let qvEstado = null;
function relacionados(p) {
  let rel = Tienda.consultar({ filtros: { cat: p.cats[0], excluir: [p.id] }, limite: 3 }).items;
  if (rel.length < 3) rel = rel.concat(Tienda.consultar({ filtros: { cat: p.cats, excluir: [p.id, ...rel.map(r => r.id)] }, limite: 3 - rel.length }).items);
  if (rel.length < 3) rel = rel.concat(Tienda.consultar({ filtros: { logo: true, excluir: [p.id, ...rel.map(r => r.id)] }, limite: 3 - rel.length }).items);
  return rel;
}
function qvHTML(p, op) {
  const rel = relacionados(p);
  const ops = tieneOps(p);
  const guia = p.cats.includes('friselina');
  const acciones = cotiza(p)
    ? `<a class="btn btn--cta btn--block" href="${esc(wspHref(msgCotizar(p)))}" target="_blank" rel="noopener">${ICO.wsp}<span>Pedir cotización por WhatsApp</span></a>`
    : `<div class="qv__acciones">${stepperHTML(1, topeDe(p), p.nombre)}<button type="button" class="btn btn--cta prod-add" data-qv-agregar>${ICO.carrito}<span>Agregar al carrito</span></button></div>
    <button type="button" class="btn btn--ghost btn--block" data-qv-comprar>Comprar ahora ${ICO.flecha}</button>`;
  const opsHTML = ops ? `<div class="qv__grupo"><p class="qv__t">${esc(p.opciones.titulo)}</p><div class="qv-ops" role="group" aria-label="${esc(p.opciones.titulo)}" data-qv-ops>${p.opciones.items.map(o => `<button type="button" class="qv-op" data-qv-op="${esc(o.id)}" aria-pressed="${op === o.id}"><b>${esc(o.nombre)}</b><small>${esc([o.det, o.precio != null ? formatearPrecio(conDescuento(o.precio, p)) : ''].filter(Boolean).join(' · '))}</small></button>`).join('')}</div><p class="qv__aviso" data-qv-aviso hidden>Elegí ${esc(p.opciones.titulo.toLowerCase())} para sumarlo</p></div>` : '';
  const ficha = [['Categoría', p.cats.map(c => catDe(c).nombre).join(' · ')]];
  if (ops) ficha.push([p.opciones.titulo === 'Medida' ? 'Medidas' : 'Diseños', `${p.opciones.items.length} opciones`]);
  ficha.push(['Con tu logo', p.logo ? 'Sí, se personaliza' : 'Diseño como en la foto']);
  return `<div class="qv__grid" data-id="${esc(p.id)}">
  <div class="qv__media">
    <figure class="qv__foto"><img src="${esc(p.img)}" alt="${esc(p.alt)}" width="${p.ancho}" height="${p.alto}"></figure>
    <p class="qv__nota-foto">Precio y stock de ejemplo: en la web real van los tuyos.</p>
  </div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catNombre(p))}</p>
    <h2>${esc(p.nombre)}</h2>
    <div data-qv-precio>${precioHTML(p, op)}${cotiza(p) ? '' : '<p class="qv__desc">Precio por unidad.</p>'}</div>
    ${opsHTML}
    ${acciones}
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__ficha">${ficha.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <div class="qv__links">
      ${guia ? `<a class="qv__link" href="${HOME_URL}#guia" data-qv-guia>${ICO.chispa}<span>Probala con tu logo</span></a>` : ''}
      <a class="qv__link" href="${esc(wspHref(`¡Hola ${MARCA}! Quería consultar por: ${p.nombre}.`))}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
</div>
${rel.length ? `<div class="qv__rel"><h3>También te puede interesar</h3><ul>${rel.map(r => `<li><button type="button" data-qv-rel="${esc(r.id)}"><span class="qv__rel-foto"><img src="${esc(r.img)}" alt="" width="${r.ancho}" height="${r.alto}"></span><span class="qv__rel-n">${esc(r.nombre)}</span><small>${cotiza(r) ? 'A cotizar' : `${variaPrecio(r) ? 'desde ' : ''}${formatearPrecio(precioBase(r))}`}</small></button></li>`).join('')}</ul></div>` : ''}`;
}
function abrirVistaRapida(id, { reemplazar = false, previo = document.activeElement, op = '' } = {}) {
  const modal = document.getElementById('quickView');
  const p = getProducto(id);
  if (!modal || !p) return;
  qvEstado = { id: p.id, op: opcionDe(p, op) ? op : '' };
  modal.querySelector('[data-qv-body]').innerHTML = qvHTML(p, qvEstado.op);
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
  modal.addEventListener('change', e => {
    const inp = e.target.closest('[data-qty]');
    if (inp) inp.value = Math.max(1, Math.min(parseInt(inp.value, 10) || 1, parseInt(inp.max, 10) || TOPE_LINEA));
  });
  modal.addEventListener('click', e => {
    if (e.target.closest('[data-qv-cerrar]')) { cerrarCapa(modal); return; }
    if (e.target.closest('[data-qv-guia]')) {
      const capa = cerrarCapa(modal, { devolverFoco: false });
      void capa;
      if (PAGINA === 'home') { e.preventDefault(); document.getElementById('guia')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      return;
    }
    const p = qvEstado && getProducto(qvEstado.id);
    if (!p) return;
    const paso = e.target.closest('[data-paso]');
    if (paso) { pasoStepper(paso); return; }
    const rel = e.target.closest('[data-qv-rel]');
    if (rel) { abrirVistaRapida(rel.dataset.qvRel, { reemplazar: true }); modal.querySelector('.qv__close')?.focus(); return; }
    const opb = e.target.closest('[data-qv-op]');
    if (opb) {
      qvEstado.op = opb.dataset.qvOp;
      modal.querySelectorAll('[data-qv-op]').forEach(b => b.setAttribute('aria-pressed', String(b === opb)));
      modal.querySelector('[data-qv-precio] [data-precio]').outerHTML = precioHTML(p, qvEstado.op);
      modal.querySelector('[data-qv-aviso]').hidden = true;
      return;
    }
    const agregar = e.target.closest('[data-qv-agregar]');
    const comprar = e.target.closest('[data-qv-comprar]');
    if (agregar || comprar) {
      if (tieneOps(p) && !qvEstado.op) {
        const box = modal.querySelector('[data-qv-ops]');
        modal.querySelector('[data-qv-aviso]').hidden = false;
        box.classList.remove('is-falta'); void box.offsetWidth; box.classList.add('is-falta');
        box.querySelector('[data-qv-op]')?.focus();
        return;
      }
      const n = Cart.add(p, qvEstado.op, cantDe(modal.querySelector('.qv__info')));
      if (comprar) { const capa = cerrarCapa(modal, { devolverFoco: false }); window.abrirCarrito?.(capa?.previo); }
      else { avisoSumado(p, n, qvEstado.op); bump(agregar); }
    }
  });
}

function ponerJsonLdProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  const base = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc,
    image: new URL(p.img, location.href).href, category: catNombre(p), brand: { '@type': 'Brand', name: MARCA },
  };
  if (!cotiza(p)) {
    base.offers = { '@type': 'Offer', priceCurrency: 'ARS', price: precioBase(p), itemCondition: 'https://schema.org/NewCondition', availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: MARCA } };
  }
  s.textContent = JSON.stringify(base);
}

function initProductoUrl() {
  const id = new URLSearchParams(location.search).get('producto');
  if (id && getProducto(id)) setTimeout(() => abrirVistaRapida(id), 80);
  else if (id) setParam('producto', null);
}

function initDestacados() {
  const res = Tienda.consultar({ filtros: { ids: DESTACADOS }, limite: 8 });
  const grid = document.getElementById('destGrid');
  if (grid) grid.innerHTML = res.items.map(p => cardHTML(p)).join('');
  const lista = document.getElementById('destLista');
  if (lista) lista.innerHTML = res.items.map(p => filaHTML(p)).join('');
}

function initCatalogo() {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  const enLista = grid.classList.contains('lista');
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
  const tabs = document.querySelector('[data-cat-tabs]');
  const selPrecio = document.querySelector('[data-f-select="precio"]');
  const chkLogo = document.querySelector('[data-f-bool="logo"]');
  const params = new URLSearchParams(location.search);
  const GRUPOS = { cat: CATEGORIAS, precio: PRECIOS };
  const valida = (txt, lista) => [...new Set((txt || '').split(',').map(s => s.trim()).filter(id => lista.some(x => x.id === id)))];
  const e = {
    cat: valida((params.get('cat') || '').toLowerCase(), CATEGORIAS),
    precio: valida((params.get('precio') || '').toLowerCase(), PRECIOS),
    logo: params.get('logo') === '1',
    q: (params.get('q') || '').trim().slice(0, 60),
    orden: ORDENES.some(x => x.id === params.get('orden')) ? params.get('orden') : 'destacados',
  };
  if (tabs) e.cat = e.cat.slice(0, 1);
  if (selPrecio) e.precio = e.precio.slice(0, 1);
  let cursor = null, mostrados = 0;
  const filtros = (sin = '') => {
    const f = {};
    Object.keys(GRUPOS).forEach(k => { if (sin !== k && e[k].length) f[k] = e[k]; });
    if (sin !== 'logo' && e.logo) f.logo = true;
    if (e.q) f.q = e.q;
    return f;
  };
  const opcion = (grupo, item, marcado, n) => `<label class="opcion${n ? '' : ' is-cero'}"><input type="checkbox" data-f="${grupo}" value="${esc(item.id)}"${marcado ? ' checked' : ''}><span>${esc(item.nombre)}</span><small>${n}</small></label>`;
  function pintarFiltros() {
    Object.keys(GRUPOS).forEach(k => {
      document.querySelectorAll(`[data-f-${k}]`).forEach(box => {
        box.innerHTML = GRUPOS[k].map(it => opcion(k, it, e[k].includes(it.id), Tienda.contar({ ...filtros(k), [k]: it.id }))).join('');
      });
    });
    document.querySelectorAll('[data-f-logo]').forEach(box => {
      box.innerHTML = opcion('logo', { id: '1', nombre: 'Para personalizar con tu logo' }, e.logo, Tienda.contar({ ...filtros('logo'), logo: true }));
    });
    if (tabs) {
      const todos = Tienda.contar(filtros('cat'));
      tabs.innerHTML = `<button type="button" class="cat-tab" data-cat-tab="" aria-pressed="${!e.cat.length}">Todo <small>${todos}</small></button>` + CATEGORIAS.map(c => `<button type="button" class="cat-tab" data-cat-tab="${c.id}" aria-pressed="${e.cat.includes(c.id)}">${esc(c.nombre)} <small>${Tienda.contar({ ...filtros('cat'), cat: c.id })}</small></button>`).join('');
    }
    if (selPrecio) selPrecio.innerHTML = `<option value="">Todos los precios</option>${PRECIOS.map(r => `<option value="${r.id}"${e.precio.includes(r.id) ? ' selected' : ''}>${esc(r.nombre)} (${Tienda.contar({ ...filtros('precio'), precio: r.id })})</option>`).join('')}`;
    if (chkLogo) chkLogo.checked = e.logo;
  }
  function tituloActual() {
    const solo = (...ks) => ['cat', 'precio'].every(g => ks.includes(g) || !e[g].length) && (ks.includes('logo') || !e.logo);
    if (e.cat.length === 1 && solo('cat')) return catDe(e.cat[0]).nombre;
    if (e.logo && solo('logo')) return 'Para personalizar con tu logo';
    return '';
  }
  function pintarActivos() {
    const chips = [
      ...Object.keys(GRUPOS).flatMap(k => e[k].map(id => ({ k, id, t: GRUPOS[k].find(x => x.id === id)?.nombre || id }))),
      ...(e.logo ? [{ k: 'logo', id: '1', t: 'Con tu logo' }] : []),
      ...(e.q ? [{ k: 'q', id: e.q, t: `«${e.q}»` }] : []),
    ];
    activos.hidden = !chips.length;
    activos.innerHTML = (chips.length ? '<span class="f-activos__t">Estás viendo:</span>' : '') + chips.map(c => `<button type="button" class="chip" data-quitar-f="${c.k}" data-v="${esc(c.id)}" aria-label="Quitar filtro ${esc(c.t)}">${esc(c.t)} ${ICO.x}</button>`).join('') + (chips.length > 1 ? '<button type="button" class="limpiar" data-limpiar>Limpiar todo</button>' : '');
    const n = e.cat.length + e.precio.length + (e.logo ? 1 : 0);
    document.querySelectorAll('[data-n-filtros]').forEach(el => { el.textContent = n ? `(${n})` : ''; });
    const t = tituloActual();
    if (titulo) titulo.textContent = t || 'Todo el catálogo';
    if (miga) miga.textContent = t;
    if (migaSep) migaSep.hidden = !t;
    document.title = `${t || 'Catálogo'} — ${MARCA}, estampados con tu logo`;
    document.querySelectorAll('[data-cats-menu] a').forEach(a => {
      const u = new URL(a.href, location.href).searchParams;
      const esCat = e.cat.length === 1 && e.cat[0] === u.get('cat') && !e.precio.length && !e.logo && !e.q;
      if (esCat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function sincronizarUrl() {
    Object.keys(GRUPOS).forEach(k => setParam(k, e[k]));
    setParam('logo', e.logo);
    setParam('q', e.q);
    setParam('orden', e.orden === 'destacados' ? '' : e.orden);
  }
  function render(reiniciar = true) {
    const f = filtros();
    if (reiniciar) { cursor = null; mostrados = 0; grid.innerHTML = ''; }
    const res = Tienda.consultar({ filtros: f, orden: e.orden, cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', res.items.map(p => (enLista ? filaHTML(p) : cardHTML(p))).join(''));
    mostrados += res.items.length;
    cursor = res.cursor;
    while (grid.children.length > 100) grid.firstElementChild.remove();
    const total = Tienda.contar(f);
    contador.innerHTML = `<b>${total}</b> ${total === 1 ? 'producto' : 'productos'}${e.q ? ` para «${esc(e.q)}»` : ''}`;
    vacio.hidden = mostrados > 0;
    grid.hidden = mostrados === 0;
    verMas.hidden = !cursor;
    mostrando.hidden = mostrados === 0;
    mostrando.textContent = `Mostrando ${mostrados} de ${total}`;
    revelarNuevos(grid);
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }
  function aplicar() { pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true); }
  document.addEventListener('change', ev => {
    const inp = ev.target.closest('[data-f]');
    if (inp) {
      const g = inp.dataset.f;
      if (g === 'logo') e.logo = inp.checked;
      else e[g] = [...new Set([...document.querySelectorAll(`input[data-f="${g}"]:checked`)].map(x => x.value))];
      aplicar();
      return;
    }
    if (ev.target === selPrecio) { e.precio = selPrecio.value ? [selPrecio.value] : []; aplicar(); return; }
    if (ev.target === chkLogo) { e.logo = chkLogo.checked; aplicar(); }
  });
  tabs?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cat-tab]');
    if (!b) return;
    e.cat = b.dataset.catTab ? [b.dataset.catTab] : [];
    aplicar();
    tabs.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  });
  let tq = 0;
  inputQ.value = e.q;
  const buscar = () => { e.q = inputQ.value.trim().slice(0, 60); pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true); };
  inputQ.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(buscar, 220); });
  inputQ.closest('form')?.addEventListener('submit', ev => { ev.preventDefault(); clearTimeout(tq); buscar(); inputQ.blur(); });
  selOrden.innerHTML = ORDENES.map(o => `<option value="${o.id}"${o.id === e.orden ? ' selected' : ''}>${esc(o.nombre)}</option>`).join('');
  selOrden.addEventListener('change', () => { e.orden = selOrden.value; sincronizarUrl(); render(true); });
  const limpiar = () => { e.cat = []; e.precio = []; e.logo = false; e.q = ''; inputQ.value = ''; aplicar(); };
  document.addEventListener('click', ev => {
    if (ev.target.closest('[data-limpiar]')) { limpiar(); return; }
    const qf = ev.target.closest('[data-quitar-f]');
    if (qf) {
      const k = qf.dataset.quitarF, v = qf.dataset.v;
      if (GRUPOS[k]) e[k] = e[k].filter(x => x !== v);
      else if (k === 'logo') e.logo = false;
      else { e.q = ''; inputQ.value = ''; }
      aplicar();
    }
  });
  verMas.addEventListener('click', () => render(false));
  if (panel) {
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
  }
  pintarFiltros(); pintarActivos(); sincronizarUrl(); render(true);
  if (params.get('buscar') === '1') { setParam('buscar', null); setTimeout(() => inputQ.focus(), 120); }
}

function initGuia() {
  const form = document.querySelector('[data-guia]');
  if (!form) return;
  const sec = form.closest('.guia');
  const svg = sec.querySelector('[data-guia-svg]');
  const cuerpo = svg.querySelector('[data-g-cuerpo]');
  const tex = svg.querySelector('[data-g-tex]');
  const manija = svg.querySelector('[data-g-manija]');
  const agujero = svg.querySelector('[data-g-agujero]');
  const logo = svg.querySelector('[data-g-logo]');
  const sombra = svg.querySelector('[data-g-sombra]');
  const leyenda = sec.querySelector('[data-guia-leyenda]');
  const precio = form.querySelector('[data-guia-precio]');
  const wsp = form.querySelector('[data-guia-wsp]');
  const archivo = form.querySelector('[data-guia-archivo]');
  const quitar = form.querySelector('[data-guia-quitar]');
  const nota = form.querySelector('[data-guia-nota]');
  const subirTxt = form.querySelector('[data-g-subir-txt]');
  const cant = form.querySelector('[data-qty]');
  const LOGO_EJEMPLO = logo.getAttribute('href');
  const NOTA_EJEMPLO = nota.textContent;
  const CX = 49, PISO = 57;
  let propio = '';
  const leer = () => {
    const v = n => form.querySelector(`input[name^="${n}"]:checked`)?.value;
    const m = GUIA_MODELOS.find(x => x.id === v('g-medida')) || GUIA_MODELOS[2];
    const color = GUIA_COLORES[v('g-color')] ? v('g-color') : 'crudo';
    const tam = GUIA_TAMS[v('g-tam')] ? v('g-tam') : 'mediano';
    const qty = Math.max(1, Math.min(parseInt(cant.value, 10) || 1, TOPE_LINEA));
    return { m, color, tam, qty };
  };
  let actual = null;
  function dibujar(w, h, pct, rinon) {
    const x = CX - w / 2, y = PISO - h;
    [cuerpo, tex].forEach(r => { r.setAttribute('x', x.toFixed(2)); r.setAttribute('y', y.toFixed(2)); r.setAttribute('width', w.toFixed(2)); r.setAttribute('height', h.toFixed(2)); });
    sombra.setAttribute('rx', (w * 0.56).toFixed(2));
    if (rinon) {
      manija.setAttribute('d', '');
      agujero.setAttribute('x', (CX - 4).toFixed(2)); agujero.setAttribute('y', (y + 2.4).toFixed(2));
      agujero.setAttribute('width', '8'); agujero.setAttribute('height', '2.6');
    } else {
      const s = Math.max(3.6, w * 0.2), hh = Math.min(11.5, h * 0.42);
      manija.setAttribute('d', `M${(CX - s).toFixed(2)} ${(y + 0.5).toFixed(2)}C${(CX - s).toFixed(2)} ${(y - hh * 1.3).toFixed(2)} ${(CX + s).toFixed(2)} ${(y - hh * 1.3).toFixed(2)} ${(CX + s).toFixed(2)} ${(y + 0.5).toFixed(2)}`);
      agujero.setAttribute('width', '0'); agujero.setAttribute('height', '0');
    }
    const lw = w * pct, lh = Math.min(h * 0.62, lw);
    const cy = y + h * (rinon ? 0.58 : 0.52);
    logo.setAttribute('x', (CX - lw / 2).toFixed(2)); logo.setAttribute('y', (cy - lh / 2).toFixed(2));
    logo.setAttribute('width', lw.toFixed(2)); logo.setAttribute('height', lh.toFixed(2));
  }
  let anim = 0;
  function animar(desde, hasta) {
    window.cancelAnimationFrame(anim);
    if (reduceMotion || !desde) { dibujar(hasta.w, hasta.h, hasta.pct, hasta.rinon); return; }
    const t0 = window.performance.now(), dur = 480;
    const paso = t => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const l = (a, b) => a + (b - a) * e;
      dibujar(l(desde.w, hasta.w), l(desde.h, hasta.h), l(desde.pct, hasta.pct), hasta.rinon);
      if (k < 1) anim = requestAnimationFrame(paso);
    };
    anim = requestAnimationFrame(paso);
  }
  function pintar() {
    const { m, color, tam, qty } = leer();
    const c = GUIA_COLORES[color];
    svg.style.setProperty('--g-color', c.c);
    svg.style.setProperty('--g-manija', c.m);
    const destino = { w: m.w, h: m.h, pct: GUIA_TAMS[tam], rinon: !!m.rinon };
    animar(actual, destino);
    actual = destino;
    const lw = Math.round(m.w * GUIA_TAMS[tam]);
    leyenda.textContent = `${m.nombre} · ${m.w} × ${m.h} cm (ancho × largo) · logo de unos ${lw} cm de ancho`;
    const p = getProducto(m.prod);
    const unidad = p ? precioFinal(p, m.op) : null;
    if (unidad != null) precio.innerHTML = `<small>${formatearPrecio(unidad)} por unidad</small><b>${qty.toLocaleString('es-AR')} u.: ${formatearPrecio(unidad * qty)}</b>`;
    const msg = `¡Hola ${MARCA}! Quiero un presupuesto de bolsas de friselina con mi logo:\n• Modelo: ${m.nombre} (${m.w} × ${m.h} cm)\n• Color: ${c.nombre}\n• Cantidad: ${qty.toLocaleString('es-AR')}\n• Logo: ${tam}\nLes mando el logo por acá.`;
    wsp.href = wspHref(msg);
    svg.setAttribute('aria-label', `Bolsa de friselina ${m.nombre} de ${m.w} por ${m.h} centímetros, color ${c.nombre.toLowerCase()}, ${propio ? 'con tu logo' : 'con el logo de ejemplo'}, al lado de una hoja A4`);
  }
  form.addEventListener('change', ev => {
    if (ev.target === archivo) return;
    if (ev.target === cant) cant.value = Math.max(1, Math.min(parseInt(cant.value, 10) || 1, TOPE_LINEA));
    pintar();
  });
  cant.addEventListener('input', () => { if (cant.value) pintar(); });
  form.addEventListener('click', ev => {
    const paso = ev.target.closest('[data-paso]');
    if (paso) { pasoStepper(paso); pintar(); }
  });
  form.addEventListener('submit', ev => ev.preventDefault());
  archivo.addEventListener('change', () => {
    const f = archivo.files?.[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { showToast('Subí una imagen: PNG, JPG, WEBP o SVG'); archivo.value = ''; return; }
    if (f.size > 8 * 1024 * 1024) { showToast('La imagen pesa más de 8 MB: probá con una más liviana'); archivo.value = ''; return; }
    const r = new window.FileReader();
    r.onload = () => {
      propio = String(r.result);
      logo.setAttribute('href', propio);
      quitar.hidden = false;
      subirTxt.textContent = 'Cambiar el logo';
      nota.textContent = `Estás viendo tu logo (${f.name.slice(0, 40)}). El archivo no sale de tu compu: es solo para ver cómo queda.`;
      pintar();
      showToast('¡Listo! Mirá cómo queda tu logo en la bolsa');
    };
    r.onerror = () => showToast('No pudimos leer la imagen: probá con otra');
    r.readAsDataURL(f);
  });
  quitar.addEventListener('click', () => {
    propio = '';
    archivo.value = '';
    logo.setAttribute('href', LOGO_EJEMPLO);
    quitar.hidden = true;
    subirTxt.textContent = 'Subir mi logo';
    nota.textContent = NOTA_EJEMPLO;
    pintar();
    archivo.focus();
  });
  form.querySelector('[data-guia-agregar]').addEventListener('click', ev => {
    const { m, color, qty } = leer();
    const p = getProducto(m.prod);
    if (!p) return;
    const notaLinea = `${GUIA_COLORES[color].nombre}${propio ? ' · con tu logo' : ''}`;
    const n = Cart.add(p, m.op, qty, notaLinea);
    avisoSumado(p, n, m.op, notaLinea);
    bump(ev.currentTarget);
  });
  pintar();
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
  if (reduceMotion || typeof gsap === 'undefined') return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const desdeA = (sel, vars, pos) => { const els = hero.querySelectorAll(sel); if (els.length) tl.from(els, vars, pos); };
  const gotas = hero.querySelectorAll('.gota');
  if (gotas.length) tl.fromTo(gotas, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, stagger: 0.14, ease: 'power3.out', clearProps: 'clipPath' }, 0.1);
  desdeA('[data-hero-img]', { scale: 1.1, duration: 1.8 }, 0);
  desdeA('.hero__logo', { scale: 0.9, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.05);
  desdeA('.hero2__card', { y: 36, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.1);
  desdeA('.hero-eyebrow', { y: 16, opacity: 0, duration: 0.9 }, 0.15);
  desdeA('h1', { y: 34, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.22);
  desdeA('.hero-lead', { y: 20, opacity: 0, duration: 1 }, 0.42);
  desdeA('.hero-buscar', { y: 18, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.5);
  desdeA('.hero-ctas .btn', { y: 16, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55);
  desdeA('.hero2__chips li', { y: 12, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: 'transform,opacity' }, 0.62);
  desdeA('.gota-oro', { y: -46, opacity: 0, duration: 1.1, stagger: 0.18, ease: 'bounce.out', clearProps: 'transform,opacity' }, 1.05);
}

[initMenuCategorias, initDestacados, initCatalogo, initReveals, initHeroMotion, initNav, initDrawer, initPanelPedido, initVistaRapida, initCompras, initGuia, initFloats, initModelBarScroll, initProductoUrl].forEach(fn => {
  try { fn(); } catch (err) { console.error(err); }
});
Cart.sync();
updateCartBadge();
