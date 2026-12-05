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

const WSP = '5493413543575';
const WSP_TEXTO = 'Hola! Vi la web de Love the baby y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const TALLES = ['1', '2', '3', '4', '5', '6'];

const CATEGORIAS = [
  { id: 'conjuntos', nombre: 'Conjuntos de Navidad', corto: 'Conjunto', bajada: 'Body con short o pantalón, algunos con gorro. Talles 1 al 6.' },
  { id: 'remeras', nombre: 'Remeras navideñas', corto: 'Remera', bajada: 'Con personajes, del talle 2 al 6.' },
];

const PERSONAJES = [
  { id: 'mickey', nombre: 'Mickey' },
  { id: 'minnie', nombre: 'Minnie' },
  { id: 'pooh', nombre: 'Winnie Pooh' },
  { id: 'grinch', nombre: 'Grinch' },
  { id: 'bluey', nombre: 'Bluey' },
  { id: 'marvel', nombre: 'Marvel' },
  { id: 'papanoel', nombre: 'Papá Noel' },
];

const PRECIOS = [
  { id: 'hasta15', nombre: 'Hasta $15.000', min: 0, max: 15000 },
  { id: '15a23', nombre: '$15.000 a $23.000', min: 15000, max: 23000 },
  { id: 'mas23', nombre: 'Más de $23.000', min: 23000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const PRODUCTOS = [
  { id: 'grinch-team', num: 1, nombre: 'Conjunto Grinch «Soy Grinch Team»', cat: 'conjuntos', personaje: 'grinch', precio: 24900, gorro: true, talles: { 1: 0, 2: 0, 3: 2 }, piezas: 'Body, pantalón y gorro', desc: 'Body blanco con ribete verde y la frase «En esta Navidad soy Grinch Team», pantalón verde con el Grinch y «Ho ho ho» en la pierna, y gorro verde con pompón.', alt: 'Conjunto de bebé: body blanco con el Grinch, pantalón verde y gorro verde sobre una alfombra blanca' },
  { id: 'remera-bluey', num: 2, nombre: 'Remera Bluey navideña', cat: 'remeras', personaje: 'bluey', precio: 13900, gorro: false, talles: { 2: 3, 3: 4, 4: 2, 5: 3, 6: 2 }, piezas: 'Remera', desc: 'Remera roja de manga corta con Bluey y su familia en cuadritos con gorros de Papá Noel.', alt: 'Remera roja con Bluey y su familia en cuadritos navideños, colgada de una percha de madera' },
  { id: 'mickey-feliz-navidad', num: 3, nombre: 'Conjunto Mickey «Feliz Navidad»', cat: 'conjuntos', personaje: 'mickey', precio: 24900, gorro: true, talles: { 1: 2, 2: 0, 3: 3 }, piezas: 'Body, pantalón y gorro', desc: 'Body blanco con ribete rojo y Mickey, Minnie, Pluto y Donald en un cuadro de «Feliz Navidad», pantalón rojo con Mickey de Papá Noel y gorro rojo.', alt: 'Conjunto de bebé: body blanco con Mickey y sus amigos, pantalón rojo y gorro de Papá Noel' },
  { id: 'remera-marvel', num: 4, nombre: 'Remera Marvel Christmas', cat: 'remeras', personaje: 'marvel', precio: 13900, gorro: false, talles: { 2: 4, 3: 3, 4: 3, 5: 2, 6: 2 }, piezas: 'Remera', desc: 'Remera roja de manga corta con los superhéroes de Marvel alrededor del arbolito y la leyenda «Marvel Christmas».', alt: 'Remera roja con los superhéroes de Marvel junto a un arbolito de Navidad, colgada de una percha' },
  { id: 'mi-primera-navidad', num: 5, nombre: 'Conjunto «Mi 1er Navidad»', cat: 'conjuntos', personaje: 'papanoel', precio: 24900, gorro: true, talles: { 1: 0, 2: 0, 3: 2 }, piezas: 'Body, pantalón y gorro', desc: 'Body rojo con la frase «Mi 1er Navidad», pantalón blanco con caritas de Papá Noel y gorro rojo con pompón. Para la primera Navidad del bebé.', alt: 'Conjunto de bebé: body rojo «Mi 1er Navidad», pantalón blanco con caritas de Papá Noel y gorro rojo' },
  { id: 'minnie-navidad', num: 6, nombre: 'Conjunto Minnie navideño', cat: 'conjuntos', personaje: 'minnie', precio: 21500, gorro: false, talles: { 4: 3, 5: 3, 6: 2 }, piezas: 'Body y short', desc: 'Body crema con Minnie de gorro y bufanda junto al arbolito, y short rojo estampado con Minnie.', alt: 'Body crema con Minnie navideña y short rojo con Minnie, colgados de perchas de madera' },
  { id: 'pooh-navidad', num: 7, nombre: 'Conjunto Winnie Pooh navideño', cat: 'conjuntos', personaje: 'pooh', precio: 21500, gorro: false, talles: { 1: 3, 2: 2, 3: 0, 4: 0, 5: 3, 6: 1 }, piezas: 'Body y short', desc: 'Body blanco con Winnie Pooh de gorro de Papá Noel y short rojo estampado con caritas de Pooh.', alt: 'Body blanco con Winnie Pooh navideño y short rojo con Pooh, colgados de perchas de madera' },
  { id: 'mickey-papa-noel', num: 8, nombre: 'Conjunto Mickey Papá Noel', cat: 'conjuntos', personaje: 'mickey', precio: 21500, gorro: false, talles: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 2, 6: 0 }, piezas: 'Body y short', desc: 'Body rojo de Papá Noel, con barba y cinturón estampados y Mickey y Pluto con gorro, y short blanco con Mickey y sus amigos entre luces de Navidad.', alt: 'Body rojo de Papá Noel con Mickey y Pluto y short blanco estampado, colgados de perchas de madera' },
];

const DESTACADOS = PRODUCTOS.map(p => p.id);
const CF_INICIO = 'mickey-feliz-navidad';

PRODUCTOS.forEach(p => {
  p.img = `p-${p.id}`;
  p.disp = TALLES.filter(t => (p.talles[t] || 0) > 0);
  p.agotados = TALLES.filter(t => t in p.talles && !(p.talles[t] > 0));
  p.stock = p.disp.reduce((s, t) => s + p.talles[t], 0);
});

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const pjDe = id => PERSONAJES.find(x => x.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lista = v => (Array.isArray(v) ? v : v != null && v !== '' ? [v] : []);
const enumerar = arr => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} y ${arr[arr.length - 1]}`);

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, pjDe(p.personaje)?.nombre, p.personaje, p.piezas,
    'talle', ...(p.disp || []), p.gorro ? 'gorro' : '', ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), pj = lista(f.pj), talle = lista(f.talle).map(String), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (pj.length && !pj.includes(p.personaje)) return false;
    if (talle.length && !talle.some(t => (p.talles?.[t] || 0) > 0)) return false;
    if (lista(f.gorro).includes('si') && !p.gorro) return false;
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
      case 'nombre': return (a, b) => a.nombre.replace(/[«»"]/g, '').localeCompare(b.nombre.replace(/[«»"]/g, ''), 'es') || desempate(a, b);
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
  KEY: 'lovethebaby_cart',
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
  add(producto, qty = 1, t) {
    if (!producto) return 0;
    const talle = String(t);
    const max = stockTalle(producto, talle);
    if (max <= 0) return 0;
    const items = this.get();
    const existing = items.find(i => i.id === producto.id && i.t === talle);
    const antes = existing ? existing.qty : 0;
    const despues = Math.min(antes + Math.max(1, Math.floor(qty) || 1), max);
    if (despues <= antes) return 0;
    if (existing) existing.qty = despues;
    else items.push({ id: producto.id, t: talle, qty: despues });
    this.save(items);
    return despues - antes;
  },
  setQty(id, t, qty) {
    const items = this.get(); const it = items.find(i => i.id === id && i.t === t); if (!it) return;
    it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, stockTalle(getProducto(id), t)));
    this.save(items);
  },
  remove(id, t) { this.save(this.get().filter(i => !(i.id === id && i.t === t))); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
};

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  x: '<svg class="tn__x" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4 16 16M16 4 4 16"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function tallesTexto(p) {
  const partes = [`Disponibles: ${p.disp.length ? enumerar(p.disp) : 'ninguno'}`];
  if (p.agotados.length) partes.push(`${p.agotados.length === 1 ? 'agotado' : 'agotados'}: ${enumerar(p.agotados)}`);
  return `Talles. ${partes.join('; ')}.`;
}

function pastillaHTML(p, { resaltar = [], clase = '' } = {}) {
  const nums = TALLES.filter(t => t in p.talles).map(t => {
    const agot = !(p.talles[t] > 0);
    const on = !agot && resaltar.includes(t);
    return `<span class="tn${agot ? ' tn--agotado' : ''}${on ? ' tn--on' : ''}">${t}${agot ? ICO.x : ''}</span>`;
  }).join('');
  return `<p class="talles ${clase}"><span class="talles__label" aria-hidden="true">Talles</span><span class="talles__nums" aria-hidden="true">${nums}</span><span class="sr-only">${esc(tallesTexto(p))}</span></p>`;
}

function badgeHTML(p) {
  if (p.disp.length === 1) return `<span class="ficha__badge ficha__badge--ultimo">Queda el talle ${p.disp[0]}</span>`;
  if (p.stock <= 3) return '<span class="ficha__badge ficha__badge--ultimo">Últimas unidades</span>';
  return '';
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', resaltar = [] } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(36px)', der: 'opacity:0;transform:translateX(44px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  return `<${tag} class="card"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="760" height="950">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(catDe(p.cat).corto)} · ${esc(pjDe(p.personaje)?.nombre || '')}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${pastillaHTML(p, { resaltar })}
      <div class="ficha__compra">
        <p class="ficha__precio">${formatearPrecio(precioFinal(p))}</p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${Math.max(...p.disp.map(t => p.talles[t]), 1)}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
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
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'prenda', 'prendas');
  });
  document.querySelectorAll('[data-cuenta-talle]').forEach(el => {
    const n = Tienda.contar({ talle: [el.dataset.cuentaTalle] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'prenda', 'prendas');
  });
  document.querySelectorAll('[data-cuenta-pj]').forEach(el => {
    el.textContent = String(Tienda.contar({ pj: [el.dataset.cuentaPj] }));
  });
}

function textoFaltan(hoy = new Date()) {
  const y = hoy.getFullYear();
  const inicio = new Date(y, hoy.getMonth(), hoy.getDate());
  const noche = new Date(y, 11, 24);
  const dias = Math.round((noche - inicio) / 86400000);
  if (hoy.getMonth() === 11 && dias === 0) return { n: 0, corto: 'Hoy', largo: 'Hoy es Nochebuena' };
  if (hoy.getMonth() === 11 && dias > 0) return { n: dias, corto: dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`, largo: dias === 1 ? 'Falta 1 día para Nochebuena' : `Faltan ${dias} días para Nochebuena` };
  return { n: null, corto: 'Navidad', largo: 'Colección de Navidad' };
}

function initFaltan() {
  const f = textoFaltan();
  document.querySelectorAll('[data-faltan]').forEach(el => { el.textContent = el.dataset.faltan === 'corto' ? f.corto : f.largo; });
  document.querySelectorAll('[data-faltan-n]').forEach(el => {
    el.textContent = f.n == null ? '24' : String(f.n);
    const sig = el.parentElement?.querySelector('[data-faltan-sub]');
    if (sig) sig.textContent = f.n == null ? 'de diciembre' : f.n === 0 ? 'es Nochebuena' : f.n === 1 ? 'día para Nochebuena' : 'días para Nochebuena';
    const pre = el.parentElement?.querySelector('[data-faltan-pre]');
    if (pre) pre.textContent = f.n == null ? 'Nochebuena' : f.n === 0 ? 'Hoy' : f.n === 1 ? 'Falta' : 'Faltan';
  });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initPrevia() {
  const cont = document.querySelector('[data-previa]');
  if (!cont) return;
  cont.insertAdjacentHTML('afterbegin', porIds(DESTACADOS).map(p => cardHTML(p)).join(''));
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
    return `- ${i.qty} x ${p.nombre} (talle ${i.t}): ${formatearPrecio(precioFinal(p) * i.qty)}`;
  });
  return `Hola! Quiero hacer este pedido en Love the baby:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
}
function renderCarrito() {
  const lst = document.querySelector('[data-carrito-lista]');
  if (!lst) return;
  const items = Cart.get();
  const vacio = document.querySelector('[data-carrito-vacio]');
  const pie = document.querySelector('[data-carrito-pie]');
  if (vacio) vacio.hidden = items.length > 0;
  if (pie) pie.hidden = !items.length;
  lst.innerHTML = items.map((i, k) => {
    const p = getProducto(i.id);
    const max = stockTalle(p, i.t);
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="760" height="950">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">Talle ${esc(i.t)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-t="${esc(i.t)}" data-paso="-1" aria-label="Restar uno de ${esc(p.nombre)}, talle ${esc(i.t)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-t="${esc(i.t)}" data-paso="1" aria-label="Sumar uno de ${esc(p.nombre)}, talle ${esc(i.t)}"${i.qty >= max ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(p.id)}" data-t="${esc(i.t)}" aria-label="Quitar ${esc(p.nombre)}, talle ${esc(i.t)}, del carrito">${ICO.tacho}</button>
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
      const t = paso.dataset.t;
      const it = Cart.get().find(x => x.id === id && x.t === t);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(id, t); else Cart.setQty(id, t, n);
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { Cart.remove(quitar.dataset.quitar, quitar.dataset.t); return; }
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

function agregar(id, qty, { t, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return 0;
  const talle = String(t);
  if (!(stockTalle(p, talle) > 0)) { showToast(`El talle ${talle} se agotó. Consultanos por WhatsApp si vuelve.`); return 0; }
  const n = Cart.add(p, Math.max(1, qty || 1), talle);
  if (!n) showToast(`Ya tenés en el carrito todo lo que queda del talle ${talle}.`);
  else if (!comprar) showToast(`${p.nombre}, talle ${talle}, quedó en el carrito.`);
  if (comprar && n) abrirCarrito(origen);
  return n;
}

const Hoja = { el: null, panel: null, foco: null, id: null, qty: 1, comprar: false };
function abrirHoja(p, qty, comprar, origen) {
  if (!Hoja.el) return;
  Hoja.foco = origen || document.activeElement;
  Hoja.id = p.id; Hoja.qty = qty; Hoja.comprar = comprar;
  const cont = Hoja.el.querySelector('[data-hoja-cont]');
  const botones = TALLES.filter(t => t in p.talles).map(t => {
    const s = stockTalle(p, t);
    return s > 0
      ? `<button type="button" class="talle-btn" data-hoja-talle="${t}"><span class="talle-btn__n">${t}</span><small>${s === 1 ? 'Queda 1' : 'Disponible'}</small></button>`
      : `<button type="button" class="talle-btn talle-btn--agotado" disabled aria-label="Talle ${t}, agotado"><span class="talle-btn__n">${t}${ICO.x}</span><small>Agotado</small></button>`;
  }).join('');
  cont.innerHTML = `<div class="hoja__prod"><img src="images/${esc(p.img)}.webp" alt="" width="760" height="950"><div><p class="hoja__nombre">${esc(p.nombre)}</p><p class="hoja__precio">${formatearPrecio(precioFinal(p))}${qty > 1 ? ` <small>× ${qty}</small>` : ''}</p></div></div>
    <p class="hoja__t" id="hoja-titulo">Elegí el talle</p>
    <div class="hoja__talles" role="group" aria-labelledby="hoja-titulo">${botones}</div>
    <p class="hoja__nota">Los talles tachados se agotaron. Dudas con el talle? <a href="${wspLink(`Hola! Tengo una duda con el talle de «${p.nombre}» de Love the baby.`)}" target="_blank" rel="noopener">Preguntanos por WhatsApp</a>.</p>`;
  Hoja.el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => Hoja.el.classList.add('abierto')));
  setTimeout(() => cont.querySelector('[data-hoja-talle]')?.focus(), 80);
}
function cerrarHoja(devolver = true) {
  if (!Hoja.el || Hoja.el.hidden) return;
  Hoja.el.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { Hoja.el.hidden = true; }, reduceMotion ? 0 : 320);
  if (devolver) Hoja.foco?.focus?.();
}
function initHoja() {
  Hoja.el = document.querySelector('[data-hoja]');
  Hoja.panel = Hoja.el?.querySelector('.hoja__panel');
  if (!Hoja.el) return;
  Hoja.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-hoja]') || e.target === Hoja.el.querySelector('.hoja__fondo')) { cerrarHoja(); return; }
    const b = e.target.closest('[data-hoja-talle]');
    if (!b) return;
    const { id, qty, comprar, foco } = Hoja;
    cerrarHoja(!comprar);
    agregar(id, qty, { t: b.dataset.hojaTalle, comprar, origen: foco });
  });
  Hoja.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarHoja(); else if (Hoja.panel) atraparFoco(e, Hoja.panel); });
}

function talleActivo() {
  const g = document.querySelector('[data-grid][data-talle-activo]');
  return g ? g.dataset.talleActivo : '';
}

function pedirTalle(id, qty, { comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!p.disp.length) { showToast('Esta prenda se agotó. Consultanos por WhatsApp.'); return; }
  const activo = talleActivo();
  if (p.disp.length === 1) { agregar(id, qty, { t: p.disp[0], comprar, origen }); return; }
  if (activo && stockTalle(p, activo) > 0) { agregar(id, qty, { t: activo, comprar, origen }); return; }
  abrirHoja(p, qty, comprar, origen);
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
      pedirTalle(id, Number(cant?.value) || 1, { comprar: btn.hasAttribute('data-comprar'), origen: btn });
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
  const unico = p.disp.length === 1;
  const datos = [
    ['Incluye', p.piezas],
    ['Personaje', pjDe(p.personaje)?.nombre || ''],
    ['Talles', `${TALLES.filter(t => t in p.talles).join(', ')}${p.agotados.length ? ` (${p.agotados.length === 1 ? 'agotado' : 'agotados'}: ${p.agotados.join(', ')})` : ''}`],
  ];
  const chips = TALLES.filter(t => t in p.talles).map(t => {
    const s = stockTalle(p, t);
    return s > 0
      ? `<label class="var-chip"><input type="radio" name="qv-talle" value="${t}"${unico ? ' checked' : ''}><span>${t}</span></label>`
      : `<label class="var-chip var-chip--agotado"><input type="radio" name="qv-talle" value="${t}" disabled><span>${t}${ICO.x}<em class="sr-only">, agotado</em></span></label>`;
  }).join('');
  return `<div class="qv__media"><img src="images/${esc(p.img)}-ficha.webp" alt="${esc(p.alt)}" width="1000" height="1200"><p class="qv__nota">Foto de Love the baby</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)} · ${esc(pjDe(p.personaje)?.nombre || '')}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio">${formatearPrecio(precioFinal(p))}</p>
    <fieldset class="qv__vars" data-qv-talles><legend>Elegí el talle <span>Los tachados se agotaron</span></legend><div class="qv__chips">${chips}</div></fieldset>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${Math.max(...p.disp.map(t => p.talles[t]), 1)}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola! Quiero consultar por «${p.nombre}» de Love the baby.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por otro talle</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También en ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="760" height="950"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}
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
      const t = QV.cont.querySelector('input[name="qv-talle"]:checked')?.value;
      if (!t) {
        const fs = QV.cont.querySelector('[data-qv-talles]');
        fs?.classList.remove('falta'); void fs?.offsetWidth; fs?.classList.add('falta');
        QV.cont.querySelector('input[name="qv-talle"]:not([disabled])')?.focus();
        showToast('Elegí el talle primero.');
        return;
      }
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, Number(cant?.value) || 1, { t, comprar, origen: QV.foco });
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
      vp.dispatchEvent(new CustomEvent('rail:soltado'));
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

function cfInfoHTML(p) {
  return `<p class="cf__cat">${esc(catDe(p.cat).corto)} · ${esc(pjDe(p.personaje)?.nombre || '')}</p>
      <p class="cf__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></p>
      <div class="cf__fila">
        <p class="cf__precio">${formatearPrecio(precioFinal(p))}</p>
        ${pastillaHTML(p)}
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${Math.max(...p.disp.map(t => p.talles[t]), 1)}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
        </div>
        <button type="button" class="btn btn--cta prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar<span class="add-largo"> al carrito</span></button>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>`;
}

function initCoverflow() {
  const raiz = document.querySelector('[data-cf]');
  if (!raiz) return;
  const vp = raiz.querySelector('[data-cf-vp]');
  const track = raiz.querySelector('[data-cf-track]');
  const info = raiz.querySelector('[data-cf-info]');
  const tabs = [...raiz.querySelectorAll('[data-cf-pj]')];
  const prev = raiz.querySelector('[data-cf-prev]');
  const next = raiz.querySelector('[data-cf-next]');
  if (!vp || !track || !info) return;
  const items = porIds(DESTACADOS);
  if (!track.children.length) track.innerHTML = items.map((p, i) => `<li class="cf__item" data-animate="der" style="opacity:0;transform:translateX(44px)"><button type="button" class="cf__card" data-cf-id="${esc(p.id)}" data-cf-i="${i}" aria-label="${esc(p.nombre)}"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="760" height="950"></button></li>`).join('');
  const cards = [...track.querySelectorAll('.cf__card')];
  let actual = -1;
  let frame = 0;
  const centro = () => vp.scrollLeft + vp.clientWidth / 2;
  const posDe = i => { const li = cards[i].parentElement; return li.offsetLeft + li.offsetWidth / 2; };
  const pintarInfo = i => {
    if (i === actual) return;
    actual = i;
    const p = items[i];
    info.dataset.card = p.id;
    info.innerHTML = cfInfoHTML(p);
    cards.forEach((c, k) => { c.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.cfPj === p.personaje)));
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === items.length - 1;
  };
  const medir = () => {
    frame = 0;
    const c = centro();
    let mejor = 0, dist = Infinity;
    cards.forEach((card, i) => {
      const d = posDe(i) - c;
      const w = card.parentElement.offsetWidth || 1;
      const r = Math.min(Math.abs(d) / (w * 1.4), 1);
      if (!reduceMotion) {
        card.style.transform = `scale(${(1 - r * 0.16).toFixed(3)})`;
        card.style.opacity = (1 - r * 0.38).toFixed(3);
      }
      if (Math.abs(d) < dist) { dist = Math.abs(d); mejor = i; }
    });
    pintarInfo(mejor);
  };
  const pedir = () => { if (!frame) frame = requestAnimationFrame(medir); };
  const irA = i => {
    const k = Math.max(0, Math.min(items.length - 1, i));
    vp.scrollTo({ left: posDe(k) - vp.clientWidth / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  vp.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir, { passive: true });
  initRailDrag(vp);
  track.addEventListener('click', e => {
    const c = e.target.closest('[data-cf-id]');
    if (!c) return;
    const i = Number(c.dataset.cfI);
    if (i === actual) abrirQV(c.dataset.cfId, c);
    else irA(i);
  });
  tabs.forEach(t => t.addEventListener('click', () => {
    const i = items.findIndex(p => p.personaje === t.dataset.cfPj);
    if (i >= 0) irA(i);
  }));
  prev?.addEventListener('click', () => irA(actual - 1));
  next?.addEventListener('click', () => irA(actual + 1));
  vp.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); irA(actual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); irA(actual - 1); }
  });
  const inicio = Math.max(0, items.findIndex(p => p.id === CF_INICIO));
  const arrancar = () => { vp.scrollLeft = posDe(inicio) - vp.clientWidth / 2; medir(); };
  arrancar();
  window.addEventListener('load', () => { if (vp.scrollLeft < 4) arrancar(); else pedir(); });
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
  const grupos = ['cat', 'talle', 'pj', 'gorro', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), talle: TALLES, pj: PERSONAJES.map(x => x.id), gorro: ['si'], precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], talle: [], pj: [], gorro: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    if (soloUno('talle')) return `Talle ${estado.talle[0]}`;
    if (soloUno('pj')) return `Con ${pjDe(estado.pj[0])?.nombre}`;
    if (estado.q.trim() && grupos.every(g => !estado[g].length)) return `Resultados para «${estado.q.trim()}»`;
    return grupos.some(g => estado[g].length) ? 'Tu selección' : 'Colección de Navidad';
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
      const [g, val] = v.includes(':') ? v.split(':') : ['cat', v];
      const solo = estado[g]?.length === 1 && estado[g][0] === val && grupos.filter(x => x !== g).every(x => !estado[x].length);
      if (solo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (estado.talle.length === 1) grid.dataset.talleActivo = estado.talle[0]; else delete grid.dataset.talleActivo;
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p, { resaltar: estado.talle })).join(''));
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = plural(total, 'prenda', 'prendas');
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
  hero.querySelectorAll('[data-hero-img]').forEach((img, i) => tl.from(img, { scale: 1.09, duration: 1.8, clearProps: 'transform' }, 0.05 * i));
  tl.from(hero.querySelectorAll('[data-hero-celda]'), { y: 26, opacity: 0, duration: 1, stagger: 0.08, clearProps: 'transform,opacity' }, 0)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 34, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'transform,opacity,filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 20, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.38)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 18, opacity: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.5)
    .from(hero.querySelectorAll('[data-hero-pop]'), { scale: 0.92, y: 10, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('[data-hero-sello]'), { scale: 0.92, rotate: -14, opacity: 0, duration: 1, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.7);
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
  initFaltan();
  initCuentas();
  initPrevia();
  initCoverflow();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initHoja();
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
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, PERSONAJES, TALLES, PRECIOS, ORDENES, DESTACADOS, CF_INICIO, Cart, precioFinal, getProducto, Tienda, textoFaltan, stockTalle };
}
