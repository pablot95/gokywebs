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

const MARCA = 'VISTIMA';
const WSP = '5491156161932';
const WSP_TEXTO = 'Hola! Vi la web de VISTIMA y quiero hacer una consulta por mayor.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const TALLES = ['S', 'M', 'L', '36', '38', '40', '42', '44'];

const CATEGORIAS = [
  { id: 'pantalones', nombre: 'Pantalones', corto: 'Pantalón', bajada: 'Oxford, rectos y wide leg' },
  { id: 'shorts', nombre: 'Shorts', corto: 'Short', bajada: 'Sastreros con cinto y de ecocuero' },
  { id: 'polleras', nombre: 'Polleras', corto: 'Pollera', bajada: 'Pollera short de ecocuero' },
];

const COLORES = [
  { id: 'negro', nombre: 'Negro', hex: '#1C1D21' },
  { id: 'rojo', nombre: 'Rojo', hex: '#B8372F' },
  { id: 'blanco', nombre: 'Blanco', hex: '#F3F1EC' },
  { id: 'oliva', nombre: 'Verde oliva', hex: '#69704F' },
  { id: 'jean', nombre: 'Azul jean', hex: '#2F4A73' },
];

const PRECIOS = [
  { id: 'hasta15', nombre: 'Hasta $15.000', min: 0, max: 15000 },
  { id: '15a18', nombre: '$15.000 a $18.000', min: 15000, max: 18000 },
  { id: 'mas18', nombre: 'Más de $18.000', min: 18000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const PRODUCTOS = [
  { id: 'oxford-rojo', num: 1, art: '214', nombre: 'Pantalón oxford', cat: 'pantalones', color: 'rojo', precio: 16900, talles: { 36: 10, 38: 16, 40: 14, 42: 8, 44: 4 }, claves: ['oxford', 'tiro alto', 'botamanga'], desc: 'Pantalón oxford de tiro alto, al cuerpo hasta la rodilla y con la botamanga amplia.', alt: 'Pantalón oxford rojo de tiro alto, visto de espalda, con zapatillas blancas' },
  { id: 'wide-leg-jean', num: 2, art: '218', nombre: 'Wide leg de jean con cinto', cat: 'pantalones', color: 'jean', precio: 21900, talles: { 36: 6, 38: 12, 40: 12, 42: 6, 44: 0 }, claves: ['wide leg', 'jean', 'denim', 'cinto', 'hebilla', 'tiro alto'], desc: 'Pantalón de jean de tiro alto, pierna recta y amplia, con cinto de la misma tela y hebilla cuadrada.', alt: 'Pantalón wide leg de jean azul con cinto de hebilla cuadrada y remera blanca' },
  { id: 'short-ojales', num: 3, art: '307', nombre: 'Short de ecocuero con ojales', cat: 'shorts', color: 'negro', precio: 16400, talles: { S: 12, M: 18, L: 9 }, claves: ['ecocuero', 'ojales', 'tajos'], desc: 'Short de ecocuero con ojales metálicos alrededor de los bolsillos y en los tajos de las piernas.', alt: 'Short negro de ecocuero con ojales metálicos en los bolsillos y en los tajos' },
  { id: 'short-sastrero-rojo', num: 4, art: '312', nombre: 'Short sastrero con cinto', cat: 'shorts', color: 'rojo', modelo: 'sastrero', precio: 14900, talles: { 36: 8, 38: 12, 40: 10, 42: 5, 44: 3 }, claves: ['sastrero', 'pinzas', 'cinto', 'tiro alto'], desc: 'Short sastrero de tiro alto con pinzas al frente y cinto marrón con hebilla.', alt: 'Short sastrero rojo de tiro alto con cinto marrón y musculosa blanca' },
  { id: 'oxford-ojales', num: 5, art: '211', nombre: 'Oxford de morley con ojales', cat: 'pantalones', color: 'oliva', precio: 15900, talles: { S: 14, M: 20, L: 11 }, claves: ['oxford', 'morley', 'ojales', 'acanalado'], desc: 'Oxford de morley acanalado con dos hileras de ojales metálicos a lo largo de cada pierna.', alt: 'Pantalón oxford de morley verde oliva con hileras de ojales metálicos, colgado frente a un estante con ropa doblada' },
  { id: 'recto-hebilla', num: 6, art: '216', nombre: 'Pantalón recto con cinto hebilla', cat: 'pantalones', color: 'negro', precio: 19900, talles: { 36: 9, 38: 15, 40: 15, 42: 10, 44: 6 }, claves: ['recto', 'cinto', 'hebilla', 'tiro alto', 'bolsillos'], desc: 'Pantalón de tiro alto y pierna recta, apenas abierta abajo, con bolsillos al frente y cinto de hebilla cuadrada.', alt: 'Pantalón negro de pierna recta con cinto de hebilla cuadrada dorada y botas negras' },
  { id: 'pollera-hebillas', num: 7, art: '405', nombre: 'Pollera short de ecocuero con hebillas', cat: 'polleras', color: 'negro', precio: 17400, talles: { S: 7, M: 10, L: 3 }, claves: ['ecocuero', 'hebillas', 'short', 'mini'], desc: 'Pollera short de ecocuero con tiras y hebillas metálicas en los costados y bolsillo con cierre.', alt: 'Pollera short negra de ecocuero con hileras de hebillas metálicas a los costados' },
  { id: 'short-sastrero-blanco', num: 8, art: '312', nombre: 'Short sastrero con cinto', cat: 'shorts', color: 'blanco', modelo: 'sastrero', precio: 14900, talles: { 36: 6, 38: 10, 40: 0, 42: 4, 44: 2 }, claves: ['sastrero', 'pinzas', 'cinto', 'tiro alto'], desc: 'Short sastrero de tiro alto con pinzas al frente y cinto marrón con hebilla.', alt: 'Short sastrero blanco de tiro alto con cinto marrón y remera rosa' },
];

const DESTACADOS = PRODUCTOS.map(p => p.id);

PRODUCTOS.forEach(p => {
  p.img = `p-${p.id}`;
  p.tt = TALLES.filter(t => t in p.talles);
  p.disp = p.tt.filter(t => p.talles[t] > 0);
  p.agotados = p.tt.filter(t => !(p.talles[t] > 0));
  p.stock = p.disp.reduce((s, t) => s + p.talles[t], 0);
});

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const colorDe = id => COLORES.find(c => c.id === id) || COLORES[0];
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lista = v => (Array.isArray(v) ? v : v != null && v !== '' ? [v] : []);
const nombreCompleto = p => `${p.nombre}, ${colorDe(p.color).nombre.toLowerCase()}`;
const rangoTalles = p => (p.tt.length > 1 ? `${p.tt[0]} a ${p.tt[p.tt.length - 1]}` : p.tt[0] || '');

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, catDe(p.cat).corto, p.cat, colorDe(p.color).nombre, 'art', p.art,
    ...(p.claves || []), ...(p.disp || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), talle = lista(f.talle).map(String), color = lista(f.color), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (color.length && !color.includes(p.color)) return false;
    if (talle.length && !talle.some(t => (p.talles?.[t] || 0) > 0)) return false;
    if (precio.length && !precio.some(id => { const r = PRECIOS.find(x => x.id === id); return r && precioFinal(p) >= r.min && precioFinal(p) < r.max; })) return false;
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
const stockTalle = (p, t) => (p?.talles?.[t] || 0);

const Cart = {
  KEY: 'vistima_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(i => i && getProducto(i.id) && i.qty > 0 && stockTalle(getProducto(i.id), String(i.t)) > 0)
        .map(i => { const p = getProducto(i.id); const t = String(i.t); return { id: i.id, t, qty: Math.min(Math.floor(i.qty), stockTalle(p, t)) }; })
        .filter(i => i.qty > 0);
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  qty(id, t) { return this.get().find(i => i.id === id && i.t === String(t))?.qty || 0; },
  set(id, t, qty) {
    const p = getProducto(id);
    if (!p) return 0;
    const talle = String(t);
    const n = Math.max(0, Math.min(Math.floor(Number(qty)) || 0, stockTalle(p, talle)));
    const items = this.get().filter(i => !(i.id === id && i.t === talle));
    if (n > 0) {
      const k = this.get().findIndex(i => i.id === id && i.t === talle);
      const linea = { id, t: talle, qty: n };
      if (k >= 0) items.splice(k, 0, linea); else items.push(linea);
    }
    this.save(items);
    return n;
  },
  add(id, t, qty = 1) {
    const antes = this.qty(id, t);
    return this.set(id, t, antes + qty) - antes;
  },
  curva(id) {
    const p = getProducto(id);
    if (!p) return 0;
    const items = this.get();
    let sumadas = 0;
    p.disp.forEach(t => {
      const it = items.find(i => i.id === id && i.t === t);
      const max = stockTalle(p, t);
      if (it) { if (it.qty < max) { it.qty++; sumadas++; } }
      else { items.push({ id, t, qty: 1 }); sumadas++; }
    });
    if (sumadas) this.save(items);
    return sumadas;
  },
  quitar(id) { this.save(this.get().filter(i => i.id !== id)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  unidades(id) { return this.get().reduce((s, i) => s + (i.id === id ? i.qty : 0), 0); },
  importe(id) { const p = getProducto(id); return p ? precioFinal(p) * this.unidades(id) : 0; },
  articulos() {
    const orden = [];
    this.get().forEach(i => { if (!orden.includes(i.id)) orden.push(i.id); });
    return orden;
  },
  porTalle() {
    const m = new Map();
    this.get().forEach(i => m.set(i.t, (m.get(i.t) || 0) + i.qty));
    return TALLES.filter(t => m.has(t)).map(t => [t, m.get(t)]);
  },
};

const ICO = {
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function swatchHTML(p) {
  const c = colorDe(p.color);
  return `<span class="sw sw--${esc(c.id)}" style="--sw:${c.hex}" aria-hidden="true"></span>`;
}

function grillaHTML(p, { ctx = 'fila' } = {}) {
  const enPedido = new Map(Cart.get().filter(i => i.id === p.id).map(i => [i.t, i.qty]));
  const celdas = p.tt.map(t => {
    const s = stockTalle(p, t);
    if (!(s > 0)) {
      return `<span class="celda celda--sin"><span class="celda__t">${esc(t)}</span><span class="celda__n" aria-hidden="true">—</span><span class="celda__s">Sin stock</span><span class="sr-only">Talle ${esc(t)} sin stock</span></span>`;
    }
    const q = enPedido.get(t) || 0;
    const pocas = s <= 4;
    return `<label class="celda${q ? ' celda--on' : ''}"><span class="celda__t">${esc(t)}</span><input class="celda__n" type="number" inputmode="numeric" min="0" max="${s}" step="1" placeholder="0" value="${q || ''}" data-celda data-id="${esc(p.id)}" data-t="${esc(t)}" aria-label="${esc(nombreCompleto(p))}, talle ${esc(t)}: cantidad (quedan ${s})"><span class="celda__s${pocas ? ' celda__s--pocas' : ''}">${pocas ? `Quedan ${s}` : `Hay ${s}`}</span></label>`;
  }).join('');
  return `<div class="grilla grilla--${ctx}" role="group" aria-label="Cantidades por talle de ${esc(nombreCompleto(p))}" style="--n:${p.tt.length}">${celdas}</div>`;
}

function subTexto(id) {
  const u = Cart.unidades(id);
  return u ? `${plural(u, 'prenda', 'prendas')} · ${formatearPrecio(Cart.importe(id))}` : '';
}

function tallesMini(p) {
  return `<p class="mini-talles"><span class="mini-talles__lbl">Talles</span>${p.tt.map(t => `<span class="mt${stockTalle(p, t) > 0 ? '' : ' mt--sin'}">${esc(t)}</span>`).join('')}<span class="sr-only">${p.agotados.length ? `Sin stock en ${p.agotados.join(', ')}` : 'Todos con stock'}</span></p>`;
}

const ESTADOS = { subir: 'opacity:0;transform:translateY(32px)', der: 'opacity:0;transform:translateX(40px)', fila: 'opacity:0;transform:translateY(28px)' };

function filaHTML(p, { revelar = true } = {}) {
  const a = revelar ? ` data-animate="subir" style="${ESTADOS.fila}"` : '';
  const sub = subTexto(p.id);
  return `<li class="fila"${a}>
  <article class="art" data-card="${esc(p.id)}">
    <button type="button" class="art__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(nombreCompleto(p))}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="800" height="1000">
    </button>
    <div class="art__info">
      <p class="art__cod">Art. ${esc(p.art)} · ${esc(catDe(p.cat).nombre)}</p>
      <h3 class="art__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="art__color">${swatchHTML(p)}${esc(colorDe(p.color).nombre)}</p>
      <p class="art__precio">${formatearPrecio(precioFinal(p))}<small>c/u</small></p>
    </div>
    <div class="art__carga">
      ${grillaHTML(p)}
    </div>
    <div class="art__fin">
      <button type="button" class="btn btn--curva" data-curva="${esc(p.id)}" aria-label="Sumar una curva de ${esc(nombreCompleto(p))}: una prenda de cada talle con stock">${ICO.mas}<span>Curva</span></button>
      <p class="art__sub${sub ? ' art__sub--on' : ''}" data-sub="${esc(p.id)}" aria-live="polite">${sub || 'Sin cargar'}</p>
    </div>
  </article>
</li>`;
}

function fichaHTML(p, { revelar = true, anim = 'subir' } = {}) {
  const a = revelar ? ` data-animate="${anim}" style="${ESTADOS[anim] || ESTADOS.subir}"` : '';
  const sub = subTexto(p.id);
  const poco = p.disp.length && p.disp.length < p.tt.length;
  return `<li class="card"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(nombreCompleto(p))}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="800" height="1000">
      <span class="ficha__art">Art. ${esc(p.art)}</span>
      ${poco ? `<span class="ficha__badge">Sin ${esc(p.agotados.join(', '))}</span>` : ''}
    </button>
    <div class="ficha__info">
      <p class="ficha__linea">${esc(catDe(p.cat).corto)} · ${swatchHTML(p)}${esc(colorDe(p.color).nombre)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${tallesMini(p)}
      <p class="ficha__precio">${formatearPrecio(precioFinal(p))}<small>c/u</small></p>
      <p class="ficha__en${sub ? ' ficha__en--on' : ''}" data-sub="${esc(p.id)}" aria-live="polite">${sub ? `En tu pedido: ${sub}` : ''}</p>
      <div class="prod-actions">
        <button type="button" class="btn btn--cta prod-add" data-curva="${esc(p.id)}" aria-label="Sumar una curva de ${esc(nombreCompleto(p))}">${ICO.mas}<span>Curva</span></button>
        <button type="button" class="btn btn--linea prod-talle" data-qv="${esc(p.id)}" aria-label="Cargar ${esc(nombreCompleto(p))} talle por talle">Talles</button>
      </div>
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

function initCuentas() {
  document.querySelectorAll('[data-cuenta-cat]').forEach(el => {
    const v = el.dataset.cuentaCat;
    const n = v === 'todo' ? Tienda.contar({}) : Tienda.contar({ cat: [v] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'artículo', 'artículos');
  });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initPrevias() {
  const planilla = document.querySelector('[data-planilla]');
  if (planilla) planilla.insertAdjacentHTML('afterbegin', porIds(DESTACADOS).map(p => filaHTML(p)).join(''));
  const mosaico = document.querySelector('[data-mosaico]');
  if (mosaico) mosaico.insertAdjacentHTML('afterbegin', porIds(DESTACADOS).map(p => fichaHTML(p)).join(''));
}

function atraparFoco(e, cont) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const primero = f[0], ultimo = f[f.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

function pedidoTexto() {
  const ids = Cart.articulos();
  const items = Cart.get();
  const lineas = ids.map(id => {
    const p = getProducto(id);
    const talles = items.filter(i => i.id === id).sort((a, b) => TALLES.indexOf(a.t) - TALLES.indexOf(b.t)).map(i => `${i.t} x${i.qty}`).join(', ');
    return `- ${nombreCompleto(p)} (Art. ${p.art}): ${talles} = ${plural(Cart.unidades(id), 'prenda', 'prendas')}, ${formatearPrecio(Cart.importe(id))}`;
  });
  return `Hola! Quiero hacer este pedido por mayor en VISTIMA:\n${lineas.join('\n')}\nTotal: ${plural(Cart.count(), 'prenda', 'prendas')}, ${formatearPrecio(Cart.total())}`;
}

function pintarResumen() {
  const n = Cart.count();
  const vacio = n === 0;
  document.querySelectorAll('[data-carrito-total]').forEach(el => { el.textContent = formatearPrecio(Cart.total()); });
  document.querySelectorAll('[data-pedido-u]').forEach(el => { el.textContent = plural(n, 'prenda', 'prendas'); });
  document.querySelectorAll('[data-carrito-wsp]').forEach(a => { a.href = vacio ? wspLink() : wspLink(pedidoTexto()); });
  document.querySelectorAll('[data-pedido-talles]').forEach(el => {
    el.innerHTML = Cart.porTalle().map(([t, q]) => `<li><span>${esc(t)}</span><strong>${q}</strong></li>`).join('');
    el.hidden = vacio;
  });
  document.querySelectorAll('[data-finalizar], [data-vaciar]').forEach(b => { b.disabled = vacio; });
}

function initPedidoPanel() {
  const panel = document.querySelector('[data-pedido]');
  if (!panel) return;
  const lst = panel.querySelector('[data-pedido-lineas]');
  const vacio = panel.querySelector('[data-pedido-vacio]');
  const pintar = () => {
    const ids = Cart.articulos();
    if (vacio) vacio.hidden = ids.length > 0;
    if (lst) {
      lst.innerHTML = ids.map(id => {
        const p = getProducto(id);
        return `<li><button type="button" class="pl" data-qv="${esc(id)}"><img src="images/${esc(p.img)}.webp" alt="" width="800" height="1000"><span class="pl__n">${esc(p.nombre)}<small>${esc(colorDe(p.color).nombre)} · ${plural(Cart.unidades(id), 'prenda', 'prendas')}</small></span><span class="pl__i">${formatearPrecio(Cart.importe(id))}</span></button></li>`;
      }).join('');
    }
    panel.classList.toggle('pedido--lleno', ids.length > 0);
  };
  document.addEventListener('cart:updated', pintar);
  pintar();
}

const Drawer = { el: null, panel: null, foco: null };
function abrirCarrito(origen) {
  if (!Drawer.el) return;
  Drawer.foco = origen || document.activeElement;
  renderCarrito(true);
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
function renderCarrito(forzar = false) {
  const lst = document.querySelector('[data-carrito-lista]');
  if (!lst) return;
  const ids = Cart.articulos();
  const vacio = document.querySelector('[data-carrito-vacio]');
  const pie = document.querySelector('[data-carrito-pie]');
  if (vacio) vacio.hidden = ids.length > 0;
  if (pie) pie.hidden = !ids.length;
  const activo = document.activeElement;
  const enCelda = activo && lst.contains(activo) && activo.matches('[data-celda]');
  if (!forzar && enCelda && [...lst.querySelectorAll('.linea')].map(l => l.dataset.id).join() === ids.join()) return;
  const volver = enCelda ? [activo.dataset.id, activo.dataset.t] : null;
  lst.innerHTML = ids.map((id, k) => {
    const p = getProducto(id);
    return `<li class="linea" data-id="${esc(p.id)}" style="--k:${k}">
      <div class="linea__cab">
        <img src="images/${esc(p.img)}.webp" alt="" width="800" height="1000">
        <div class="linea__info">
          <p class="linea__nombre">${esc(p.nombre)}</p>
          <p class="linea__var">${swatchHTML(p)}${esc(colorDe(p.color).nombre)} · Art. ${esc(p.art)} · ${formatearPrecio(precioFinal(p))} c/u</p>
        </div>
        <button type="button" class="linea__quitar" data-quitar="${esc(p.id)}" aria-label="Quitar ${esc(nombreCompleto(p))} del pedido">${ICO.tacho}</button>
      </div>
      ${grillaHTML(p, { ctx: 'drawer' })}
      <p class="linea__total" data-sub="${esc(p.id)}">${subTexto(p.id)}</p>
    </li>`;
  }).join('');
  if (volver) lst.querySelector(`[data-celda][data-id="${volver[0]}"][data-t="${volver[1]}"]`)?.focus();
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
  document.addEventListener('click', e => {
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
    if (e.target.closest('[data-vaciar]')) { Cart.clear(); showToast('Vaciaste el pedido.'); }
  });
  if (Drawer.el) {
    Drawer.el.addEventListener('click', e => {
      if (e.target.closest('[data-cerrar-carrito]') || e.target === Drawer.el.querySelector('.drawer__fondo')) { cerrarCarrito(); return; }
      const quitar = e.target.closest('[data-quitar]');
      if (quitar) {
        const p = getProducto(quitar.dataset.quitar);
        Cart.quitar(quitar.dataset.quitar);
        if (p) showToast(`Sacaste ${nombreCompleto(p)} del pedido.`);
        Drawer.panel?.querySelector('[data-cerrar-carrito]')?.focus();
      }
    });
    Drawer.el.addEventListener('keydown', e => {
      if (e.key === 'Escape') cerrarCarrito(); else if (Drawer.panel) atraparFoco(e, Drawer.panel);
    });
  }
  document.querySelectorAll('[data-volver-catalogo]').forEach(a => { a.href = catalogoUrl(); });
  document.addEventListener('cart:updated', () => { if (Drawer.el && !Drawer.el.hidden) renderCarrito(); updateCartBadge(); pintarResumen(); });
  renderCarrito();
  updateCartBadge();
  pintarResumen();
  document.querySelectorAll('[data-cart-count]').forEach(b => b.classList.remove('bump'));
}

function sincronizarGrillas() {
  const items = Cart.get();
  document.querySelectorAll('[data-celda]').forEach(inp => {
    const q = items.find(i => i.id === inp.dataset.id && i.t === inp.dataset.t)?.qty || 0;
    inp.closest('.celda')?.classList.toggle('celda--on', q > 0);
    if (document.activeElement !== inp) inp.value = q || '';
  });
  document.querySelectorAll('[data-sub]').forEach(el => {
    const t = subTexto(el.dataset.sub);
    const enFicha = el.classList.contains('ficha__en') || el.classList.contains('qv__en');
    el.textContent = t ? (enFicha ? `En tu pedido: ${t}` : t) : (el.classList.contains('art__sub') ? 'Sin cargar' : '');
    el.classList.toggle('art__sub--on', !!t && el.classList.contains('art__sub'));
    el.classList.toggle('ficha__en--on', !!t && el.classList.contains('ficha__en'));
  });
}

function sumarCurva(id, origen) {
  const p = getProducto(id);
  if (!p) return 0;
  if (!p.disp.length) { showToast('Este artículo no tiene stock por ahora. Consultanos por WhatsApp.'); return 0; }
  const n = Cart.curva(id);
  if (!n) showToast(`Ya cargaste todo el stock de ${nombreCompleto(p)}.`);
  else showToast(`Sumaste una curva de ${nombreCompleto(p)}: ${plural(n, 'prenda', 'prendas')} (${p.disp.filter(t => Cart.qty(id, t) > 0).join(', ')}).`);
  origen?.closest('.art, .ficha')?.classList.add('pulso');
  setTimeout(() => origen?.closest('.art, .ficha')?.classList.remove('pulso'), 700);
  return n;
}

function initGrillas() {
  let t = 0;
  const aplicar = inp => {
    const max = Number(inp.max) || 0;
    let v = parseInt(inp.value, 10);
    if (!Number.isFinite(v) || v < 0) v = 0;
    if (v > max) { v = max; inp.value = max; showToast(`Del talle ${inp.dataset.t} quedan ${max}.`); }
    if (v !== Cart.qty(inp.dataset.id, inp.dataset.t)) Cart.set(inp.dataset.id, inp.dataset.t, v);
  };
  document.addEventListener('input', e => {
    const inp = e.target?.closest?.('[data-celda]');
    if (!inp) return;
    clearTimeout(t);
    t = setTimeout(() => aplicar(inp), 160);
  });
  document.addEventListener('change', e => {
    const inp = e.target?.closest?.('[data-celda]');
    if (!inp) return;
    clearTimeout(t);
    aplicar(inp);
    const q = Cart.qty(inp.dataset.id, inp.dataset.t);
    inp.value = q || '';
  });
  document.addEventListener('focusin', e => {
    const inp = e.target?.closest?.('[data-celda]');
    if (inp) requestAnimationFrame(() => { if (document.activeElement === inp) { try { inp.select(); } catch (err) { void err; } } });
  });
  document.addEventListener('keydown', e => {
    const inp = e.target?.closest?.('[data-celda]');
    if (inp && e.key === 'Enter') { e.preventDefault(); inp.blur(); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-curva]');
    if (b) sumarCurva(b.dataset.curva, b);
  });
  document.addEventListener('cart:updated', sincronizarGrillas);
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const hermanos = p.modelo ? PRODUCTOS.filter(x => x.modelo === p.modelo) : [];
  const sub = subTexto(p.id);
  const datos = [
    ['Artículo', `Art. ${p.art}`],
    ['Línea', catDe(p.cat).nombre],
    ['Color', colorDe(p.color).nombre],
    ['Talles', `${p.tt.join(', ')}${p.agotados.length ? ` (sin stock: ${p.agotados.join(', ')})` : ''}`],
  ];
  const colores = hermanos.length > 1 ? `<div class="qv__colores"><p>Color</p><ul>${hermanos.map(h => `<li><button type="button" class="qv__color${h.id === p.id ? ' qv__color--on' : ''}" ${h.id === p.id ? 'aria-current="true"' : `data-qv="${esc(h.id)}"`} aria-label="${esc(colorDe(h.color).nombre)}">${swatchHTML(h)}<span>${esc(colorDe(h.color).nombre)}</span></button></li>`).join('')}</ul></div>` : `<p class="qv__color-uno">${swatchHTML(p)}${esc(colorDe(p.color).nombre)}</p>`;
  return `<div class="qv__media"><img src="images/${esc(p.img)}-ficha.webp" alt="${esc(p.alt)}" width="1000" height="1250"><p class="qv__nota">Foto de VISTIMA</p></div>
  <div class="qv__info">
    <p class="qv__cat">Art. ${esc(p.art)} · ${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    ${colores}
    <p class="qv__precio">${formatearPrecio(precioFinal(p))}<small>c/u, precio por mayor</small></p>
    <div class="qv__carga">
      <p class="qv__carga-t">Cargá cuántas querés de cada talle</p>
      ${grillaHTML(p, { ctx: 'qv' })}
      <p class="qv__en" data-sub="${esc(p.id)}" aria-live="polite">${sub ? `En tu pedido: ${sub}` : ''}</p>
    </div>
    <div class="qv__acciones">
      <button type="button" class="btn btn--linea" data-curva="${esc(p.id)}">${ICO.mas}<span>Sumar curva</span></button>
      <button type="button" class="btn btn--cta" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola! Quiero consultar por ${nombreCompleto(p)} (Art. ${p.art}) de VISTIMA.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar este artículo por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También en ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="800" height="1000"><span>${esc(r.nombre)}</span><small>${esc(colorDe(r.color).nombre)} · ${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function abrirQV(id, origen, { url = true } = {}) {
  const p = getProducto(id);
  if (!p || !QV.el) return;
  if (QV.el.hidden) QV.foco = origen || document.activeElement;
  QV.id = id;
  QV.cont.innerHTML = qvHTML(p);
  QV.panel?.setAttribute('aria-label', `Ficha: ${nombreCompleto(p)}`);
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
    if (b && !b.closest('.dragging')) {
      e.preventDefault();
      if (b.closest('.drawer')) cerrarCarrito();
      abrirQV(b.dataset.qv, b);
    }
  });
  if (!QV.el) return;
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-qv]') || e.target === QV.el.querySelector('.qv__fondo')) { cerrarQV(); return; }
    if (e.target.closest('[data-qv-comprar]')) {
      const id = QV.id;
      const activo = document.activeElement;
      if (activo?.matches?.('[data-celda]')) activo.blur();
      if (!Cart.unidades(id)) {
        showToast('Cargá al menos un talle o sumá una curva.');
        QV.cont.querySelector('[data-celda]')?.focus();
        return;
      }
      const foco = QV.foco;
      cerrarQV(false);
      abrirCarrito(foco);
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

function initBuscadores() {
  document.querySelectorAll('[data-buscar-ir]').forEach(form => {
    form.addEventListener('submit', e => {
      const inp = form.querySelector('input[type="search"]');
      const q = (inp?.value || '').trim().slice(0, 60);
      e.preventDefault();
      location.href = `${catalogoUrl()}${q ? `?q=${encodeURIComponent(q)}` : ''}#buscar`;
    });
  });
}

function initCatalogo() {
  const raiz = document.querySelector('[data-catalogo]');
  if (!raiz) return;
  const grid = raiz.querySelector('[data-grid]');
  const vista = grid?.dataset.vista === 'fichas' ? 'fichas' : 'filas';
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
  const grupos = ['cat', 'talle', 'color', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), talle: TALLES, color: COLORES.map(c => c.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], talle: [], color: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
  const tituloTexto = () => {
    const soloUno = g => estado[g].length === 1 && grupos.filter(x => x !== g).every(x => !estado[x].length);
    if (soloUno('cat')) return catDe(estado.cat[0]).nombre;
    if (soloUno('talle')) return `Con stock en talle ${estado.talle[0]}`;
    if (soloUno('color')) return `En ${colorDe(estado.color[0]).nombre.toLowerCase()}`;
    if (estado.q.trim() && grupos.every(g => !estado[g].length)) return `Resultados para «${estado.q.trim()}»`;
    return grupos.some(g => estado[g].length) ? 'Tu selección' : 'Todos los artículos';
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador && document.activeElement !== buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    if (titulo) titulo.textContent = tituloTexto();
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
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
      const solo = v === 'todo'
        ? grupos.every(g => !estado[g].length) && !estado.q.trim()
        : estado.cat.length === 1 && estado.cat[0] === v && grupos.filter(x => x !== 'cat').every(x => !estado[x].length);
      if (solo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => (vista === 'fichas' ? fichaHTML(p) : filaHTML(p))).join(''));
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = plural(total, 'artículo', 'artículos');
    if (vacio) vacio.hidden = total > 0;
    grid.hidden = total === 0;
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
  const paneles = hero.querySelectorAll('[data-hero-panel]');
  if (paneles.length) tl.from(paneles, { clipPath: 'inset(100% 0 0 0)', duration: 1.3, stagger: 0.09, ease: 'power4.out', clearProps: 'clipPath' }, 0);
  hero.querySelectorAll('[data-hero-img]').forEach((img, i) => tl.from(img, { scale: 1.1, duration: 1.8, clearProps: 'transform' }, 0.06 * i));
  tl.from(hero.querySelectorAll('[data-hero-marca]'), { clipPath: 'inset(0 100% 0 0)', duration: 1.2, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.05)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.25)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.32)
    .from(hero.querySelectorAll('.hero-lead'), { y: 20, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.48)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 18, opacity: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('[data-hero-pop]'), { y: 18, opacity: 0, duration: 0.8, stagger: 0.07, clearProps: 'transform,opacity' }, 0.7);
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
  initPrevias();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initPedidoPanel();
  initGrillas();
  initQuickView();
  initFloats();
  initBuscadores();
  initHeroMotion();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, COLORES, TALLES, PRECIOS, ORDENES, DESTACADOS, Cart, precioFinal, getProducto, Tienda, stockTalle, MARCA };
}
