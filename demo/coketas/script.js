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

const WSP = '5493575415700';
const WSP_TEXTO = 'Hola Reino Natural! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'frutos-secos', nombre: 'Frutos secos', corto: 'Frutos secos', bajada: 'Almendras, nueces y mixes', img: 'p-mix-frutos-secos' },
  { id: 'frutas-desecadas', nombre: 'Frutas desecadas', corto: 'Frutas desecadas', bajada: 'Damascos, higos y bayas', img: 'p-damascos' },
  { id: 'semillas-cereales', nombre: 'Semillas y cereales', corto: 'Semillas y cereales', bajada: 'Chía, quinoa, avena y más', img: 'p-chia' },
  { id: 'granolas-galletas', nombre: 'Granolas y galletas', corto: 'Granolas y galletas', bajada: 'Para el desayuno y la merienda', img: 'p-granola-frutos-secos' },
  { id: 'miel-untables', nombre: 'Miel y untables', corto: 'Miel y untables', bajada: 'Miel, panal y pastas', img: 'p-miel-pura' },
  { id: 'cacao-infusiones', nombre: 'Cacao e infusiones', corto: 'Cacao e infusiones', bajada: 'Cacao, hierbas y manzanilla', img: 'p-hierbas-infusion' },
  { id: 'suplementos', nombre: 'Suplementos', corto: 'Suplementos', bajada: 'Cápsulas y complementos', img: 'p-omega-3-vegetal' },
];

const DIETAS = [
  { id: 'celiaco', nombre: 'Aptos celíacos', corto: 'Apto celíacos' },
  { id: 'sinazucar', nombre: 'Sin azúcar agregada', corto: 'Sin azúcar agregada' },
  { id: 'vegano', nombre: 'Veganos', corto: 'Vegano' },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const QTY_MAX = 20;
const PESOS = [100, 250, 500, 1000];
const etiquetaPeso = g => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);
const redondear = n => Math.round(n / 50) * 50;

const granel = (id, num, nombre, cat, kg, dietas, desc, alt, extra = {}) => {
  const pesos = extra.pesos || PESOS;
  return {
    id, num, nombre, cat, dietas, varTipo: 'Cantidad', porPeso: true, kg, def: extra.def ?? 1,
    vars: pesos.map(g => [etiquetaPeso(g), redondear(kg * g / 1000)]), desc, alt, nuevo: !!extra.nuevo,
  };
};
const envasado = (id, num, nombre, cat, vars, dietas, desc, alt, extra = {}) => ({
  id, num, nombre, cat, dietas, varTipo: 'Presentación', porPeso: false, def: 0, vars, desc, alt, nuevo: !!extra.nuevo,
});

const PRODUCTOS = [
  granel('mix-frutos-secos', 1, 'Mix de frutos secos', 'frutos-secos', 21000, ['celiaco', 'sinazucar', 'vegano'], 'Almendras, nueces, castañas y pasas para picar o sumar al desayuno. Se pesa en el momento.', 'Bowl blanco con un mix de frutos secos sobre una mesa clara'),
  granel('almendras', 2, 'Almendras peladas', 'frutos-secos', 28500, ['celiaco', 'sinazucar', 'vegano'], 'Almendras enteras, crudas. Sirven para la leche vegetal, la granola o para comer solas.', 'Almendras cayendo de un vaso de vidrio'),
  granel('nueces-pecan', 3, 'Nueces pecán y castañas', 'frutos-secos', 36000, ['celiaco', 'sinazucar', 'vegano'], 'Pecanes y castañas de cajú, para ensaladas, tortas o un snack.', 'Nueces pecán y castañas sobre mármol blanco', { nuevo: true }),
  granel('mix-con-semillas', 4, 'Mix de frutos secos y semillas', 'frutos-secos', 17500, ['celiaco', 'sinazucar', 'vegano'], 'Almendras, avellanas, semillas de zapallo y girasol. Una mezcla para llevar en la cartera.', 'Primer plano de un mix de almendras, avellanas y semillas'),
  granel('damascos', 5, 'Damascos desecados', 'frutas-desecadas', 15200, ['celiaco', 'sinazucar', 'vegano'], 'Damascos secos, tiernos y sin carozo. Van bien con el yogur y en las tortas.', 'Damascos desecados en una fuente'),
  granel('higos-secos', 6, 'Higos secos', 'frutas-desecadas', 13800, ['celiaco', 'sinazucar', 'vegano'], 'Higos secos enteros, dulces y blandos.', 'Higos secos en un bowl blanco sobre una tabla de madera'),
  granel('mix-frutas-secas', 7, 'Mix de frutas desecadas', 'frutas-desecadas', 16900, ['celiaco', 'vegano'], 'Dátiles, damascos y pasas en una sola bolsa.', 'Puesto con frutas desecadas, dátiles y pasas'),
  granel('papaya-abrillantada', 8, 'Papaya y jengibre abrillantados', 'frutas-desecadas', 17800, ['celiaco', 'vegano'], 'Frutas abrillantadas con azúcar, para panificados y budines.', 'Papaya y jengibre abrillantados sobre arpillera'),
  granel('goji-arandanos', 9, 'Bayas de goji y arándanos', 'frutas-desecadas', 31000, ['celiaco', 'vegano'], 'Bayas de goji y arándanos secos, para la granola o el yogur.', 'Bayas de goji, arándanos y frutas desecadas en bowls'),
  granel('chia', 10, 'Semillas de chía', 'semillas-cereales', 7400, ['celiaco', 'sinazucar', 'vegano'], 'Chía entera. Se hidrata en agua o leche para el desayuno o los budines.', 'Semillas de chía en una fuente blanca sobre una mesa de madera clara'),
  granel('sesamo', 11, 'Sésamo blanco y negro', 'semillas-cereales', 8600, ['celiaco', 'sinazucar', 'vegano'], 'Sésamo integral en mezcla, para panes, ensaladas y salteados.', 'Sésamo blanco y negro en un bowl oscuro'),
  granel('girasol', 12, 'Semillas de girasol', 'semillas-cereales', 6900, ['celiaco', 'sinazucar', 'vegano'], 'Semillas de girasol peladas, crudas.', 'Semillas de girasol peladas en un platito de corcho'),
  granel('quinoa', 13, 'Quinoa', 'semillas-cereales', 9800, ['celiaco', 'sinazucar', 'vegano'], 'Quinoa lavada, lista para hervir. Va muy bien en ensaladas.', 'Granos de quinoa sobre papel madera'),
  granel('avena-arrollada', 14, 'Avena arrollada', 'semillas-cereales', 3600, ['sinazucar', 'vegano'], 'Copos de avena para porridge, galletas y panificados.', 'Avena arrollada en una olla negra con espigas de trigo'),
  granel('granola-frutos-secos', 15, 'Granola con frutos secos', 'granolas-galletas', 12800, ['vegano'], 'Granola crocante de avena con frutos secos, para el yogur o la leche.', 'Granola dorada derramada sobre una tabla celeste'),
  granel('granola-crocante', 16, 'Granola crocante con frutas', 'granolas-galletas', 11400, ['vegano'], 'Granola con avena y frutas secas, lista para servir.', 'Mano sosteniendo un bowl con granola'),
  envasado('galletas-de-avena', 17, 'Galletas de avena', 'granolas-galletas', [['Paquete de 250 g', 3800], ['Paquete de 500 g', 6900]], [], 'Galletas de avena horneadas, para la merienda.', 'Frasco de vidrio con galletas de avena'),
  envasado('cookies-de-avena', 18, 'Cookies de avena y pasas', 'granolas-galletas', [['6 unidades', 4200], ['12 unidades', 7800]], [], 'Cookies blandas de avena y pasas, hechas en tandas chicas.', 'Pila de cookies de avena sobre un fondo cálido', { nuevo: true }),
  envasado('miel-pura', 19, 'Miel pura', 'miel-untables', [['Frasco de 500 g', 6900], ['Frasco de 1 kg', 12400]], ['celiaco'], 'Miel líquida, para endulzar infusiones, yogur o tostadas.', 'Frasco de miel con una cuchara de madera'),
  envasado('miel-en-panal', 20, 'Miel en panal', 'miel-untables', [['Frasco de 250 g', 8900]], ['celiaco'], 'Panal de abejas en frasco, para comer con queso o tostadas.', 'Panal de miel dentro de un frasco visto desde arriba'),
  envasado('pasta-de-almendras', 21, 'Pasta de almendras', 'miel-untables', [['Frasco de 250 g', 11900], ['Frasco de 500 g', 21500]], ['celiaco', 'sinazucar', 'vegano'], 'Pasta cremosa de almendras, sin azúcar agregada.', 'Frascos de pastas de frutos secos en un estante'),
  granel('cacao-amargo', 22, 'Cacao amargo en polvo', 'cacao-infusiones', 19800, ['celiaco', 'sinazucar', 'vegano'], 'Cacao amargo para repostería, licuados y chocolate caliente.', 'Cacao amargo en polvo con textura de dunas', { pesos: [100, 250, 500] , def: 0 }),
  granel('hierbas-infusion', 23, 'Hierbas para infusión', 'cacao-infusiones', 22000, ['celiaco', 'sinazucar', 'vegano'], 'Mezcla de hierbas secas para tomar en infusión.', 'Cucharas de madera con hierbas secas para infusión', { pesos: [50, 100, 250], def: 1 }),
  granel('manzanilla', 24, 'Manzanilla', 'cacao-infusiones', 18000, ['celiaco', 'sinazucar', 'vegano'], 'Flores de manzanilla secas, para infusiones.', 'Flores de manzanilla secas en bolsas de papel', { pesos: [50, 100, 250], def: 1 }),
  envasado('omega-3-vegetal', 25, 'Omega 3 de origen vegetal', 'suplementos', [['60 cápsulas', 14900], ['120 cápsulas', 24900]], ['vegano'], 'Cápsulas blandas de omega 3 de origen vegetal. Consultá con tu profesional antes de tomarlas.', 'Frasco de vidrio con cápsulas blandas color ámbar'),
  envasado('magnesio', 26, 'Magnesio en cápsulas', 'suplementos', [['60 cápsulas', 9800], ['120 cápsulas', 16900]], ['vegano'], 'Cápsulas de magnesio para el día a día. Consultá con tu profesional antes de tomarlas.', 'Cápsulas blancas y blandas sobre una mesada de mármol'),
];

const DESTACADOS = ['mix-frutos-secos', 'almendras', 'miel-pura', 'granola-frutos-secos', 'chia', 'damascos', 'cacao-amargo', 'quinoa'];
const PREVIA = ['nueces-pecan', 'higos-secos', 'avena-arrollada', 'galletas-de-avena', 'goji-arandanos', 'pasta-de-almendras', 'hierbas-infusion', 'cookies-de-avena'];

PRODUCTOS.forEach(p => { p.img = `p-${p.id}`; });

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const dietaDe = id => DIETAS.find(d => d.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const varValida = (p, v) => { const n = Math.round(Number(v)); return Number.isInteger(n) && n >= 0 && n < p.vars.length ? n : 0; };
const precioDe = (p, v = 0) => p.vars[varValida(p, v)][1];
const precioBase = p => precioDe(p, p.def);
const dietasTxt = p => p.dietas.map(d => dietaDe(d)?.corto).filter(Boolean).join(' · ');

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, p.desc, p.varTipo,
    ...(p.dietas || []).map(d => dietaDe(d)?.nombre || d),
    ...p.vars.map(v => v[0]),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), dieta = lista(f.dieta), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (dieta.length && !dieta.every(d => p.dietas.includes(d))) return false;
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
  KEY: 'reinonatural_cart',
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

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  hoja: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-5 6-8 10-10"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

let uidSel = 0;
function selectorHTML(p, clase = '') {
  if (p.vars.length < 2) return `<p class="ficha__unica">${esc(p.vars[0][0])}</p>`;
  const id = `sel-${p.id}-${++uidSel}`;
  const ops = p.vars.map(([n, precio], i) => `<option value="${i}"${i === p.def ? ' selected' : ''}>${esc(n)} · ${formatearPrecio(precio)}</option>`).join('');
  return `<div class="selector${clase ? ` ${clase}` : ''}"><label class="sr-only" for="${id}">${esc(p.varTipo)} de ${esc(p.nombre)}</label><select id="${id}" data-var>${ops}</select>${ICO.chev}</div>`;
}

function precioHTML(p, v = p.def) {
  const nota = p.porPeso ? `por ${esc(p.vars[v][0])}` : esc(p.vars[v][0]);
  return `<strong data-precio>${formatearPrecio(precioDe(p, v))}</strong><small data-precio-nota>${nota}</small>`;
}

function badgeHTML(p) {
  return p.nuevo ? '<span class="ficha__etiqueta">Nuevo</span>' : '';
}

function accionesHTML(p) {
  return `<div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al pedido">Agregar<span class="add-largo"> al pedido</span></button>
      </div>`;
}

const ESTADOS = { subir: 'opacity:0;transform:translateY(28px)', der: 'opacity:0;transform:translateX(36px)', suave: 'opacity:0;transform:translateY(16px)' };
const animAttr = (revelar, anim) => (revelar ? ` data-animate="${anim}" style="${ESTADOS[anim] || ESTADOS.subir}"` : '');

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', clase = '' } = {}) {
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${animAttr(revelar, anim)}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(catDe(p.cat).corto)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${selectorHTML(p)}
      <p class="ficha__precio">${precioHTML(p)}</p>
      ${accionesHTML(p)}
    </div>
  </article>
</${tag}>`;
}

function filaHTML(p, { tag = 'li', revelar = true, anim = 'suave', clase = '' } = {}) {
  const tags = p.dietas.map(d => `<li>${esc(dietaDe(d).corto)}</li>`).join('');
  return `<${tag} class="fila${clase ? ` ${clase}` : ''}"${animAttr(revelar, anim)}>
  <article class="fila__in" data-card="${esc(p.id)}">
    <button type="button" class="fila__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200" loading="lazy"></button>
    <div class="fila__nombre">
      <h3><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button>${p.nuevo ? ' <span class="ficha__etiqueta ficha__etiqueta--fila">Nuevo</span>' : ''}</h3>
      <p class="fila__cat">${esc(catDe(p.cat).corto)}</p>
      ${tags ? `<ul class="fila__tags">${tags}</ul>` : ''}
    </div>
    <div class="fila__sel">${selectorHTML(p)}</div>
    <p class="ficha__precio fila__precio">${precioHTML(p)}</p>
    <div class="fila__acc">${accionesHTML(p)}</div>
  </article>
</${tag}>`;
}

const itemHTML = (p, opts) => (modelo() === '2' ? filaHTML(p, opts) : cardHTML(p, opts));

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
  document.querySelectorAll('[data-cuenta-dieta]').forEach(el => {
    const n = Tienda.contar({ dieta: [el.dataset.cuentaDieta] });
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
  const grid = document.querySelector('[data-previa]');
  if (grid) grid.innerHTML = porIds(PREVIA).map(p => cardHTML(p)).join('');
  const lista = document.querySelector('[data-previa-filas]');
  if (lista) lista.innerHTML = porIds(DESTACADOS).map(p => filaHTML(p)).join('');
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
const detalleLinea = (p, i) => p.vars[varValida(p, i.v)][0];
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${i.qty} x ${p.nombre} (${detalleLinea(p, i)}): ${formatearPrecio(precioDe(p, i.v) * i.qty)}`;
  });
  return `Hola Reino Natural! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
}
function lineasHTML(items) {
  return items.map((i, k) => {
    const p = getProducto(i.id);
    const clave = esc(claveLinea(i));
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="960" height="1200">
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
        <button type="button" class="linea__quitar" data-quitar="${clave}" aria-label="Quitar ${esc(p.nombre)} del pedido">${ICO.tacho}</button>
      </div>
    </li>`;
  }).join('');
}
function renderCarrito() {
  const items = Cart.get();
  document.querySelectorAll('[data-carrito-lista], [data-pedido-lista]').forEach(lista => { lista.innerHTML = lineasHTML(items); });
  document.querySelectorAll('[data-carrito-vacio], [data-pedido-vacio]').forEach(v => { v.hidden = items.length > 0; });
  document.querySelectorAll('[data-carrito-pie], [data-pedido-pie]').forEach(p => { p.hidden = !items.length; });
  document.querySelectorAll('[data-carrito-total], [data-pedido-total]').forEach(el => { el.textContent = formatearPrecio(Cart.total()); });
  document.querySelectorAll('[data-carrito-wsp], [data-pedido-wsp]').forEach(a => { a.href = items.length ? wspLink(pedidoTexto(items)) : wspLink(); });
}
function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}
function manejarLineas(e) {
  const paso = e.target.closest('[data-linea]');
  if (paso) {
    const k = paso.dataset.linea;
    const it = Cart.get().find(x => claveLinea(x) === k);
    if (it) {
      const n = it.qty + Number(paso.dataset.paso);
      if (n < 1) Cart.remove(k); else Cart.setQty(k, n);
    }
    return true;
  }
  const quitar = e.target.closest('[data-quitar]');
  if (quitar) { Cart.remove(quitar.dataset.quitar); return true; }
  return false;
}
function initCarrito() {
  Drawer.el = document.querySelector('[data-carrito]');
  Drawer.panel = Drawer.el?.querySelector('.drawer__panel');
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', () => abrirCarrito(b)));
  document.querySelectorAll('[data-pedido]').forEach(p => p.addEventListener('click', e => {
    if (manejarLineas(e)) return;
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El envío del pedido se activa al pasar la web a producción.');
  }));
  document.querySelectorAll('[data-volver-catalogo]').forEach(a => { a.href = catalogoUrl(); });
  document.addEventListener('cart:updated', () => { renderCarrito(); updateCartBadge(); });
  renderCarrito();
  updateCartBadge();
  document.querySelectorAll('[data-cart-count]').forEach(b => b.classList.remove('bump'));
  if (!Drawer.el) return;
  Drawer.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-carrito]') || e.target === Drawer.el.querySelector('.drawer__fondo')) { cerrarCarrito(); return; }
    if (manejarLineas(e)) return;
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El envío del pedido se activa al pasar la web a producción.');
  });
  Drawer.el.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrarCarrito(); else if (Drawer.panel) atraparFoco(e, Drawer.panel);
  });
}

function agregar(id, qty, { v = 0, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const vi = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), vi);
  if (!n) showToast(`Ya tenés ${QTY_MAX} iguales en el pedido. Para más, escribinos por WhatsApp.`);
  else if (!comprar) showToast(`${p.nombre} (${p.vars[vi][0]}) quedó en tu pedido.`);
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
    const btn = e.target.closest('[data-add]');
    if (btn && !btn.closest('.qv')) {
      const card = btn.closest('[data-card]');
      const cant = card?.querySelector('[data-cant]');
      const sel = card?.querySelector('[data-var]');
      agregar(btn.dataset.add, Number(cant?.value) || 1, { v: sel ? Number(sel.value) : getProducto(btn.dataset.add)?.def || 0, origen: btn });
      if (cant) cant.value = 1;
    }
  });
  document.addEventListener('change', e => {
    const sel = e.target.closest('select[data-var]');
    if (!sel) return;
    const card = sel.closest('[data-card]');
    const p = getProducto(card?.dataset.card);
    if (!p) return;
    const v = varValida(p, sel.value);
    const precio = card.querySelector('[data-precio]');
    const nota = card.querySelector('[data-precio-nota]');
    if (precio) precio.textContent = formatearPrecio(precioDe(p, v));
    if (nota) nota.textContent = p.porPeso ? `por ${p.vars[v][0]}` : p.vars[v][0];
  });
  document.addEventListener('input', e => {
    const input = e.target.closest('[data-cant]');
    if (!input) return;
    const max = Number(input.max) || QTY_MAX;
    if (Number(input.value) > max) input.value = max;
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const datos = [
    ['Categoría', catDe(p.cat).nombre],
    ...(p.dietas.length ? [['Etiquetas', dietasTxt(p)]] : []),
    ['Se vende', p.porPeso ? 'Por peso, fraccionado en el momento' : 'Por presentación'],
  ];
  const chips = p.vars.map(([n, precio], i) => `<label class="var-chip"><input type="radio" name="qv-var" value="${i}"${i === p.def ? ' checked' : ''}><span>${esc(n)}<small>${formatearPrecio(precio)}</small></span></label>`).join('');
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200"><p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio"><strong data-qv-precio>${formatearPrecio(precioDe(p, p.def))}</strong></p>
    <form class="conf" data-qv-form novalidate>
      <fieldset class="conf__grupo"><legend>${esc(p.varTipo)}</legend><div class="conf__chips">${chips}</div></fieldset>
    </form>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al pedido</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Reino Natural! Tengo una consulta sobre ${p.nombre} (${p.vars[p.def][0]}).`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede gustar</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="960" height="1200"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioDe(r, r.def))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function syncQV() {
  const p = getProducto(QV.id);
  if (!p) return 0;
  const v = varValida(p, QV.cont.querySelector('[name="qv-var"]:checked')?.value);
  const precio = QV.cont.querySelector('[data-qv-precio]');
  if (precio) precio.textContent = formatearPrecio(precioDe(p, v));
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Reino Natural! Tengo una consulta sobre ${p.nombre} (${p.vars[v][0]}).`);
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
  const grupos = ['cat', 'dieta'];
  const validos = { cat: CATEGORIAS.map(c => c.id), dieta: DIETAS.map(d => d.id) };
  const estado = { cat: [], dieta: [], q: '', orden: 'destacados', cursor: null };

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
    const dieta = estado.dieta.length === 1 ? dietaDe(estado.dieta[0]) : null;
    let t = 'Todo el catálogo';
    if (cat && dieta) t = `${cat.nombre}: ${dieta.nombre.toLowerCase()}`;
    else if (cat) t = cat.nombre;
    else if (dieta) t = dieta.nombre;
    else if (estado.q.trim()) t = `Resultados para «${estado.q.trim()}»`;
    if (titulo) titulo.textContent = t;
    if (miga) { const m = [dieta?.nombre, cat?.nombre].filter(Boolean).join(' · '); miga.textContent = m; miga.hidden = !m; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) { const a = filtrosBtn.querySelector('[data-activos]'); if (a) a.textContent = activos ? `(${activos})` : ''; }
    raiz.querySelectorAll('[data-cuenta]').forEach(el => {
      const [g, v] = el.dataset.cuenta.split(':');
      const f = filtros();
      f[g] = [v];
      const n = Tienda.contar(f);
      el.textContent = n;
      el.closest('label')?.classList.toggle('chk--cero', n === 0 && !estado[g].includes(v));
    });
    document.querySelectorAll('[data-tab-cat]').forEach(b => {
      const v = b.dataset.tabCat;
      const act = v === '' ? !estado.cat.length : estado.cat.length === 1 && estado.cat[0] === v;
      b.setAttribute('aria-pressed', String(act));
    });
    document.querySelectorAll('[data-cat-link]').forEach(a => {
      const v = a.dataset.catLink;
      if (estado.cat.length === 1 && estado.cat[0] === v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => itemHTML(p)).join(''));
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
  document.querySelectorAll('[data-tab-cat]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.tabCat;
    estado.cat = v ? [v] : [];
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

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const imgs = hero.querySelectorAll('[data-hero-img]');
  if (imgs.length) tl.from(imgs, { scale: 1.09, duration: 1.8, stagger: 0.12, clearProps: 'transform' }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.18)
    .from(hero.querySelectorAll('h1'), { y: 28, opacity: 0, filter: 'blur(6px)', duration: 1.15, clearProps: 'filter' }, 0.28)
    .from(hero.querySelectorAll('.hero-lead'), { y: 18, opacity: 0, duration: 1 }, 0.44)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 16, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.56)
    .from(hero.querySelectorAll('[data-hero-chip]'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .from(hero.querySelectorAll('[data-hero-marca]'), { y: 22, opacity: 0, scale: 0.94, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.78);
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
  initDestacados();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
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

const modulo = typeof globalThis === 'object' ? globalThis.module : undefined;
if (modulo && modulo.exports) {
  modulo.exports = { crearTienda, PRODUCTOS, CATEGORIAS, DIETAS, ORDENES, DESTACADOS, PREVIA, Cart, precioDe, precioBase, varValida, getProducto, Tienda, claveLinea, QTY_MAX };
}
