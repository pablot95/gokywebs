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

const WSP = '5491133014153';
const WSP_TEXTO = 'Hola! Vi la web de Luz de luna y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'velas', nombre: 'Velas', corto: 'Velas', bajada: 'En frasco, en vaso y con forma de flor.', fase: 0.25 },
  { id: 'jabones', nombre: 'Jabones', corto: 'Jabones', bajada: 'Con forma de rosa y de corazón, con aroma suave.', fase: 0.45 },
  { id: 'souvenirs', nombre: 'Souvenirs', corto: 'Souvenirs', bajada: 'Con tarjeta, nombre y fecha de tu evento.', fase: 0.65 },
  { id: 'textiles', nombre: 'Perfumes textiles', corto: 'Textiles', bajada: 'Para sábanas, cortinas, almohadones y ropa.', fase: 0.82 },
  { id: 'difusores', nombre: 'Difusores', corto: 'Difusores', bajada: 'De varillas, en 120 y 250 ml.', fase: 1 },
];

const AROMAS = [
  { id: 'vainilla', nombre: 'Vainilla' },
  { id: 'flores', nombre: 'Flores blancas' },
  { id: 'coco', nombre: 'Coco' },
  { id: 'lavanda', nombre: 'Lavanda' },
  { id: 'rosas', nombre: 'Rosas' },
  { id: 'algodon', nombre: 'Algodón' },
  { id: 'bebe', nombre: 'Bebé' },
  { id: 'bambu', nombre: 'Bambú' },
];

const PRECIOS = [
  { id: 'hasta5', nombre: 'Hasta $5.000', min: 0, max: 5000 },
  { id: '5a12', nombre: '$5.000 a $12.000', min: 5000, max: 12000 },
  { id: 'mas12', nombre: 'Más de $12.000', min: 12000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const OCASIONES_SOUVENIR = ['Comunión', 'Bautismo', 'Baby shower', 'Cumpleaños', 'Casamiento'];

const PRODUCTOS = [
  { id: 'vela-frasco', num: 1, nombre: 'Vela en frasco de vidrio con tapa', cat: 'velas', precio: 15900, stock: 12, aromas: ['vainilla', 'flores', 'coco', 'lavanda'], formato: 'Frasco de vidrio con tapa', desc: 'Vela aromática en frasco de vidrio transparente con tapa de vidrio. Cuando se termina, el frasco queda para guardar algodones, hebillas o lo que quieras.', alt: 'Vela blanca en frasco de vidrio con la tapa al costado, sobre una mesada gris con una toalla azul' },
  { id: 'souvenir-cajita', num: 2, nombre: 'Souvenir: jabón en cajita con cinta', cat: 'souvenirs', precio: 3200, stock: 120, unidad: true, aromas: ['algodon'], ocasiones: OCASIONES_SOUVENIR, formato: 'Cajita de acetato con cinta celeste', desc: 'Jabón artesanal marmolado con flores secas, en cajita transparente con moño. Lleva una tarjeta con el nombre y la fecha de tu evento.', alt: 'Jabón marmolado con flores secas dentro de una cajita transparente atada con cinta celeste' },
  { id: 'jabon-rosa', num: 3, nombre: 'Jabón con forma de rosa', cat: 'jabones', precio: 4500, stock: 18, aromas: ['rosas'], formato: 'Pieza de jabón', desc: 'Jabón artesanal con forma de rosa, en rosa empolvado y con aroma a rosas. Queda lindo en el baño y también para regalar.', alt: 'Jabón rosa con forma de rosa sobre un platito de cerámica verde agua' },
  { id: 'difusor-120', num: 4, nombre: 'Difusor de varillas 120 ml', cat: 'difusores', precio: 13900, stock: 10, aromas: ['bambu', 'vainilla', 'flores', 'lavanda'], formato: 'Frasco esmerilado · 120 ml', desc: 'Difusor de varillas en frasco esmerilado celeste. Perfuma el ambiente sin llama: das vuelta las varillas cada tanto para que el aroma se renueve.', alt: 'Difusor de varillas en frasco esmerilado celeste junto a una ventana, con una vela y un jabón' },
  { id: 'perfume-textil', num: 5, nombre: 'Perfume textil 250 ml', cat: 'textiles', precio: 9500, stock: 14, aromas: ['algodon', 'bebe', 'lavanda', 'flores'], formato: 'Frasco ámbar con atomizador · 250 ml', desc: 'Perfume para sábanas, cortinas, almohadones y ropa. Se rocía a unos 30 cm y se deja secar.', alt: 'Frasco ámbar con atomizador negro sobre una mesada, con toallas dobladas y una vela encendida' },
  { id: 'vela-loto', num: 6, nombre: 'Vela flor de loto', cat: 'velas', precio: 8900, stock: 9, aromas: ['vainilla', 'flores'], formato: 'Vela decorativa', desc: 'Vela decorativa con forma de flor de loto, en color marfil. Para centro de mesa, mesa de luz o como regalo.', alt: 'Vela marfil con forma de flor de loto sobre un plato blanco' },
  { id: 'vela-peonia', num: 7, nombre: 'Vela peonía en vaso', cat: 'velas', precio: 13500, stock: 8, aromas: ['flores', 'rosas', 'vainilla'], formato: 'Vaso de vidrio', desc: 'Vela aromática en vaso de vidrio con una peonía de cera arriba. Cuando la encendés, la flor se va derritiendo con el resto de la vela.', alt: 'Vela blanca en vaso de vidrio con una flor de cera arriba, sobre un mantel celeste' },
  { id: 'jabon-lavanda', num: 8, nombre: 'Jabón rosa de lavanda', cat: 'jabones', precio: 4500, stock: 15, nuevo: true, aromas: ['lavanda'], formato: 'Pieza de jabón', desc: 'El mismo jabón con forma de rosa, en lila y con aroma a lavanda.', alt: 'Jabón lila con forma de rosa sobre un platito de cerámica verde agua' },
  { id: 'souvenir-rosa', num: 9, nombre: 'Souvenir: jabón en cajita con cinta rosa', cat: 'souvenirs', precio: 3200, stock: 120, unidad: true, aromas: ['rosas'], ocasiones: ['Comunión', 'Baby shower', 'Cumpleaños', 'Casamiento'], formato: 'Cajita de acetato con cinta rosa', desc: 'Jabón marmolado en rosa con flores secas, en cajita transparente con moño rosa viejo y tarjeta con el nombre y la fecha.', alt: 'Jabón marmolado rosa dentro de una cajita transparente atada con cinta rosa viejo' },
  { id: 'difusor-250', num: 10, nombre: 'Difusor de varillas 250 ml', cat: 'difusores', precio: 19900, stock: 6, aromas: ['bambu', 'algodon', 'vainilla'], formato: 'Frasco de vidrio · 250 ml', desc: 'Difusor grande para living o espacios amplios, en frasco de vidrio transparente con varillas naturales.', alt: 'Difusor de varillas en frasco de vidrio transparente sobre una mesada clara, con luz de ventana' },
  { id: 'perfume-azul', num: 11, nombre: 'Perfume textil en frasco azul 250 ml', cat: 'textiles', precio: 10500, stock: 3, aromas: ['lavanda', 'bambu'], formato: 'Frasco azul con atomizador · 250 ml', desc: 'Perfume textil en frasco de vidrio azul, para tener a mano en el dormitorio o el placard.', alt: 'Frasco de vidrio azul con atomizador negro sobre una mesada, con toallas y una vela' },
  { id: 'jabon-corazon', num: 12, nombre: 'Jabón corazón con flores', cat: 'jabones', precio: 3900, stock: 20, aromas: ['coco', 'algodon'], formato: 'Pieza de jabón', desc: 'Jabón artesanal con forma de corazón y flores en relieve, en color crema.', alt: 'Jabón crema con forma de corazón y flores en relieve sobre una mesada gris' },
  { id: 'vela-loto-rosa', num: 13, nombre: 'Vela flor de loto rosa', cat: 'velas', precio: 8900, stock: 7, nuevo: true, aromas: ['rosas', 'vainilla'], formato: 'Vela decorativa', desc: 'La vela flor de loto en rosa, con el centro claro. Queda muy linda en mesas dulces y baby showers.', alt: 'Vela rosa con forma de flor de loto sobre un plato blanco' },
  { id: 'difusor-rose', num: 14, nombre: 'Difusor de varillas rosé 120 ml', cat: 'difusores', precio: 13900, stock: 8, aromas: ['rosas', 'flores'], formato: 'Frasco esmerilado rosé · 120 ml', desc: 'El difusor de 120 ml en frasco esmerilado rosé, con aromas florales.', alt: 'Difusor de varillas en frasco esmerilado rosa junto a una ventana' },
  { id: 'souvenir-corazon', num: 15, nombre: 'Souvenir: corazón de jabón celeste', cat: 'souvenirs', precio: 2600, stock: 120, unidad: true, aromas: ['bebe'], ocasiones: ['Bautismo', 'Baby shower', 'Comunión'], formato: 'Pieza de jabón con tarjeta', desc: 'Corazón de jabón celeste con flores en relieve y aroma a bebé, con tarjeta personalizada.', alt: 'Jabón celeste con forma de corazón y flores en relieve sobre una mesada gris' },
];

const RAIL = ['vela-frasco', 'souvenir-cajita', 'jabon-rosa', 'difusor-120', 'perfume-textil', 'vela-loto'];
const PREVIA = ['vela-peonia', 'jabon-lavanda', 'souvenir-rosa', 'difusor-250', 'perfume-azul', 'jabon-corazon', 'vela-loto-rosa', 'difusor-rose'];

const OCASIONES = [
  { id: 'comunion', nombre: 'Comunión', tarjeta: ['Recuerdo de mi', 'Primera Comunión'], ejemplo: 'Sofía', cinta: 'Celeste, blanca o rosa', sugeridos: ['souvenir-cajita', 'souvenir-rosa', 'vela-loto'], texto: 'una comunión' },
  { id: 'bautismo', nombre: 'Bautismo', tarjeta: ['Gracias por acompañarme', 'en mi bautismo'], ejemplo: 'Benjamín', cinta: 'Celeste o blanca', sugeridos: ['souvenir-corazon', 'souvenir-cajita', 'jabon-corazon'], texto: 'un bautismo' },
  { id: 'babyshower', nombre: 'Baby shower', tarjeta: ['Te esperamos con', 'mucho amor'], ejemplo: 'Emma', cinta: 'Rosa o celeste', sugeridos: ['souvenir-corazon', 'souvenir-rosa', 'vela-loto-rosa'], texto: 'un baby shower' },
  { id: 'cumple', nombre: 'Cumpleaños', tarjeta: ['Gracias por venir', 'a mi cumple'], ejemplo: 'Martina · 15', cinta: 'Del color de la fiesta', sugeridos: ['souvenir-rosa', 'jabon-rosa', 'vela-frasco'], texto: 'un cumpleaños' },
  { id: 'casamiento', nombre: 'Casamiento', tarjeta: ['Gracias por ser parte', 'de nuestro día'], ejemplo: 'Lucía y Tomás', cinta: 'Blanca, celeste o rosa viejo', sugeridos: ['souvenir-cajita', 'vela-peonia', 'difusor-120'], texto: 'un casamiento' },
];

PRODUCTOS.forEach(p => {
  p.img = `p-${p.id}`;
  p.variantes = p.ocasiones ? [...p.ocasiones] : p.aromas.map(a => AROMAS.find(x => x.id === a)?.nombre || a);
  p.varTipo = p.ocasiones ? 'Ocasión' : 'Aroma';
});

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const aromaDe = id => AROMAS.find(a => a.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const varTexto = p => (p.ocasiones ? `Para ${p.ocasiones.length} ocasiones` : p.variantes.length > 1 ? `${p.variantes.length} aromas: ${p.variantes.slice(0, 2).join(', ')}${p.variantes.length > 2 ? '…' : ''}` : `Aroma: ${p.variantes[0]}`);

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, p.formato, p.desc,
    ...(p.aromas || []).map(a => aromaDe(a)?.nombre || a), ...(p.ocasiones || []), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), aroma = lista(f.aroma), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (aroma.length && !aroma.some(a => (p.aromas || []).includes(a))) return false;
    if (precio.length && !precio.some(id => { const r = PRECIOS.find(x => x.id === id); return r && precioFinal(p) >= r.min && precioFinal(p) < r.max; })) return false;
    if (f.nuevo && !p.nuevo) return false;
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
const varValida = (p, v) => (p.variantes.includes(v) ? v : p.variantes[0]);

const Cart = {
  KEY: 'luzdeluna_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(i => i && getProducto(i.id) && i.qty > 0)
        .map(i => { const p = getProducto(i.id); return { id: i.id, v: varValida(p, i.v), qty: Math.min(Math.floor(i.qty), p.stock) }; })
        .filter(i => i.qty > 0);
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  add(producto, qty = 1, v) {
    if (!producto) return 0;
    const items = this.get();
    const variante = varValida(producto, v);
    const existing = items.find(i => i.id === producto.id && i.v === variante);
    const enOtras = items.filter(i => i.id === producto.id && i !== existing).reduce((s, i) => s + i.qty, 0);
    const antes = existing ? existing.qty : 0;
    const max = Math.max(0, (producto.stock ?? 99) - enOtras);
    const despues = Math.min(antes + Math.max(1, Math.floor(qty) || 1), max);
    if (despues <= antes) return 0;
    if (existing) existing.qty = despues;
    else items.push({ id: producto.id, v: variante, qty: despues });
    this.save(items);
    return despues - antes;
  },
  setQty(id, v, qty) {
    const items = this.get(); const it = items.find(i => i.id === id && i.v === v); if (!it) return;
    const p = getProducto(id);
    const enOtras = items.filter(i => i.id === id && i !== it).reduce((s, i) => s + i.qty, 0);
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, (p?.stock ?? 99) - enOtras));
    this.save(items);
  },
  remove(id, v) { this.save(this.get().filter(i => !(i.id === id && i.v === v))); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
};

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgeHTML(p) {
  if (p.stock <= 3) return '<span class="ficha__badge ficha__badge--pocas">Quedan pocas</span>';
  if (p.nuevo) return '<span class="ficha__badge">Nuevo</span>';
  return '';
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', grande = false } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(36px)', der: 'opacity:0;transform:translateX(44px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  return `<${tag} class="card${grande ? ' card--grande' : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(catDe(p.cat).corto)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="ficha__var">${esc(varTexto(p))}</p>
      <div class="ficha__compra">
        <p class="ficha__precio">${formatearPrecio(precioFinal(p))}${p.unidad ? '<small> c/u</small>' : ''}</p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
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
    const n = Tienda.contar({ cat: [el.dataset.cuentaCat] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'producto', 'productos');
  });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initRailProductos() {
  const track = document.querySelector('[data-rail-productos]');
  if (!track) return;
  track.innerHTML = porIds(RAIL).map(p => cardHTML(p, { anim: 'der' })).join('');
}

function initPrevia() {
  const cont = document.querySelector('[data-previa]');
  if (!cont) return;
  const grande = cont.hasAttribute('data-previa-grande');
  cont.insertAdjacentHTML('afterbegin', porIds(PREVIA).map((p, i) => cardHTML(p, { grande: grande && i === 0 })).join(''));
}

function initMensajes() {
  const raiz = document.querySelector('[data-mensajes]');
  if (!raiz) return;
  const items = [...raiz.querySelectorAll('[data-mensaje]')];
  const botones = [...raiz.querySelectorAll('[data-ir-mensaje]')];
  if (items.length < 2) return;
  let i = 0;
  let timer = 0;
  let pausado = false;
  const mostrar = k => {
    i = (k + items.length) % items.length;
    items.forEach((el, n) => { el.classList.toggle('activo', n === i); el.setAttribute('aria-hidden', String(n !== i)); });
    botones.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  };
  const programar = () => {
    clearTimeout(timer);
    if (reduceMotion || pausado) return;
    timer = setTimeout(() => { if (!document.hidden) mostrar(i + 1); programar(); }, 5200);
  };
  botones.forEach((b, n) => b.addEventListener('click', () => { mostrar(n); programar(); }));
  raiz.addEventListener('mouseenter', () => { pausado = true; clearTimeout(timer); });
  raiz.addEventListener('mouseleave', () => { pausado = false; programar(); });
  raiz.addEventListener('focusin', () => { pausado = true; clearTimeout(timer); });
  raiz.addEventListener('focusout', e => { if (!raiz.contains(e.relatedTarget)) { pausado = false; programar(); } });
  mostrar(0);
  programar();
}

function initOcasion() {
  document.querySelectorAll('[data-ocasion]').forEach(raiz => {
    const botones = [...raiz.querySelectorAll('[data-oc]')];
    const t1 = raiz.querySelector('[data-oc-t1]');
    const t2 = raiz.querySelector('[data-oc-t2]');
    const nombre = raiz.querySelector('[data-oc-nombre]');
    const cinta = raiz.querySelector('[data-oc-cinta]');
    const lista = raiz.querySelector('[data-oc-lista]');
    const cant = raiz.querySelector('[data-oc-cant]');
    const fecha = raiz.querySelector('[data-oc-fecha]');
    const ref = raiz.querySelector('[data-oc-ref]');
    const cta = raiz.querySelector('[data-oc-cta]');
    const ctaTxt = raiz.querySelector('[data-oc-cta-txt]');
    const tarjeta = raiz.querySelector('[data-oc-tarjeta]');
    let actual = OCASIONES[0];
    const fechaTexto = () => {
      const v = fecha?.value;
      if (!v) return '';
      const [y, m, d] = v.split('-').map(Number);
      if (!y || !m || !d) return '';
      return new Date(y, m - 1, d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    };
    const actualizarCta = () => {
      const n = Math.max(0, Math.min(999, parseInt(cant?.value, 10) || 0));
      const base = getProducto(actual.sugeridos.find(id => getProducto(id)?.unidad) || actual.sugeridos[0]);
      if (ref) {
        ref.textContent = n && base
          ? `Referencia con «${base.nombre.replace('Souvenir: ', '')}»: ${n} × ${formatearPrecio(precioFinal(base))} = ${formatearPrecio(precioFinal(base) * n)}`
          : `Referencia: ${base ? `${formatearPrecio(precioFinal(base))} c/u` : ''}`;
      }
      const f = fechaTexto();
      const partes = [`Hola! Quiero souvenirs de Luz de luna para ${actual.texto}.`];
      if (n) partes.push(`Serían unos ${n}.`);
      if (f) partes.push(`La fecha es el ${f}.`);
      partes.push('Me pasás opciones y precios?');
      if (cta) cta.href = wspLink(partes.join(' '));
    };
    const pintar = (oc, foco = false) => {
      actual = oc;
      botones.forEach(b => {
        const on = b.dataset.oc === oc.id;
        b.setAttribute('aria-pressed', String(on));
        if (on && foco) b.focus();
      });
      if (t1) t1.textContent = oc.tarjeta[0];
      if (t2) t2.textContent = oc.tarjeta[1];
      if (nombre) nombre.textContent = oc.ejemplo;
      if (cinta) cinta.textContent = oc.cinta;
      if (ctaTxt) ctaTxt.textContent = `Consultar souvenirs para ${oc.nombre.toLowerCase()}`;
      if (lista) {
        lista.innerHTML = oc.sugeridos.map(id => getProducto(id)).filter(Boolean).map(p => `<li><button type="button" class="sug" data-qv="${esc(p.id)}"><span class="sug__nombre">${esc(p.nombre)}</span><span class="sug__precio">${formatearPrecio(precioFinal(p))}${p.unidad ? ' c/u' : ''}</span>${ICO.flecha}</button></li>`).join('');
      }
      if (tarjeta && !reduceMotion) { tarjeta.classList.remove('cambia'); void tarjeta.offsetWidth; tarjeta.classList.add('cambia'); }
      actualizarCta();
    };
    botones.forEach((b, i) => {
      b.addEventListener('click', () => pintar(OCASIONES.find(o => o.id === b.dataset.oc) || OCASIONES[0]));
      b.addEventListener('keydown', e => {
        const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!paso) return;
        e.preventDefault();
        const sig = botones[(i + paso + botones.length) % botones.length];
        pintar(OCASIONES.find(o => o.id === sig.dataset.oc), true);
      });
    });
    cant?.addEventListener('input', actualizarCta);
    fecha?.addEventListener('input', actualizarCta);
    fecha?.addEventListener('change', actualizarCta);
    cta?.addEventListener('click', () => showToast('Te abrimos WhatsApp con la consulta armada.'));
    pintar(OCASIONES[0]);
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
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${i.qty} x ${p.nombre} (${p.varTipo.toLowerCase()}: ${i.v}): ${formatearPrecio(precioFinal(p) * i.qty)}`;
  });
  return `Hola! Quiero hacer este pedido en Luz de luna:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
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
    const total = items.filter(x => x.id === i.id).reduce((s, x) => s + x.qty, 0);
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="900" height="900">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${esc(p.varTipo)}: ${esc(i.v)} · ${formatearPrecio(precioFinal(p))}${p.unidad ? ' c/u' : ''}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-v="${esc(i.v)}" data-paso="-1" aria-label="Restar uno de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-v="${esc(i.v)}" data-paso="1" aria-label="Sumar uno de ${esc(p.nombre)}"${total >= p.stock ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(p.id)}" data-v="${esc(i.v)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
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
      const id = paso.dataset.linea;
      const v = paso.dataset.v;
      const it = Cart.get().find(x => x.id === id && x.v === v);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(id, v); else Cart.setQty(id, v, n);
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { Cart.remove(quitar.dataset.quitar, quitar.dataset.v); return; }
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

function agregar(id, qty, { v, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (p.stock <= 0) { showToast('Ese producto no tiene stock por ahora. Consultanos por WhatsApp.'); return; }
  const variante = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), variante);
  if (!n) showToast(`Ya tenés las ${p.stock} unidades disponibles en el carrito.`);
  else if (!comprar) showToast(`${p.nombre} (${variante}) quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
}

function initAcciones() {
  document.addEventListener('click', e => {
    const paso = e.target.closest('[data-stepper] [data-paso]');
    if (paso) {
      const input = paso.closest('[data-stepper]').querySelector('[data-cant]');
      if (!input) return;
      const max = Number(input.max) || 99;
      input.value = Math.min(max, Math.max(1, (Number(input.value) || 1) + Number(paso.dataset.paso)));
      return;
    }
    const btn = e.target.closest('[data-add], [data-comprar]');
    if (btn && !btn.closest('.qv')) {
      const card = btn.closest('[data-card]');
      const id = btn.dataset.add || btn.dataset.comprar;
      const cant = card?.querySelector('[data-cant]');
      agregar(id, Number(cant?.value) || 1, { comprar: btn.hasAttribute('data-comprar'), origen: btn });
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
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const datos = [
    ['Formato', p.formato],
    [p.ocasiones ? 'Ocasiones' : 'Aromas', p.variantes.join(', ')],
    ['Disponibilidad', p.stock <= 3 ? `Quedan ${p.stock}` : p.unidad ? 'Por unidad, a pedido' : `${p.stock} unidades`],
  ];
  const chips = p.variantes.map((v, i) => `<label class="var-chip"><input type="radio" name="qv-var" value="${esc(v)}"${i === 0 ? ' checked' : ''}><span>${esc(v)}</span></label>`).join('');
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"><p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)} · ${esc(p.formato)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio">${formatearPrecio(precioFinal(p))}${p.unidad ? '<small> por unidad</small>' : ''}</p>
    <fieldset class="qv__vars"><legend>${p.ocasiones ? 'Elegí la ocasión' : 'Elegí el aroma'}</legend><div class="qv__chips">${chips}</div></fieldset>
    ${p.unidad ? '<p class="qv__perso">La tarjeta lleva el nombre y la fecha de tu evento: los coordinamos por WhatsApp al confirmar el pedido.</p>' : ''}
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola! Quiero consultar por «${p.nombre}» de Luz de luna.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por este producto</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También en ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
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
      const v = QV.cont.querySelector('input[name="qv-var"]:checked')?.value;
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
  const grupos = ['cat', 'aroma', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), aroma: AROMAS.map(a => a.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], aroma: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    if (titulo) titulo.textContent = cat ? cat.nombre : estado.q.trim() ? `Resultados para «${estado.q.trim()}»` : 'Todos los productos';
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
      const v = a.dataset.catLink;
      if (estado.cat.length === 1 && estado.cat[0] === v && !estado.aroma.length && !estado.precio.length) a.setAttribute('aria-current', 'page');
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
  if (img) tl.from(img, { scale: 1.08, duration: 1.8, clearProps: 'transform' }, 0);
  const sombra = hero.querySelector('[data-luna-sombra]');
  if (sombra) tl.fromTo(sombra, { xPercent: 18 }, { xPercent: 112, duration: 2.1, ease: 'power2.inOut', clearProps: 'transform' }, 0.15);
  tl.from(hero.querySelectorAll('.hero__marca'), { y: 14, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.42)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.56)
    .from(hero.querySelectorAll('.mensajes, .hero__luna'), { scale: 0.94, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.62);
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
  initRailProductos();
  initPrevia();
  initCatalogo();
  initOcasion();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initMensajes();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initRails();
  initHeroMotion();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, AROMAS, PRECIOS, ORDENES, OCASIONES, RAIL, PREVIA, Cart, precioFinal, getProducto, Tienda, varValida };
}
