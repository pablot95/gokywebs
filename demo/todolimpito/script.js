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

const WSP = '5493454066904';
const WSP_TEXTO = 'Hola TODO LIMPITO! Vi la web y quiero hacer un pedido.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'ropa', nombre: 'Ropa', img: 'g-suavizante' },
  { id: 'cocina', nombre: 'Cocina', img: 'p-full-max' },
  { id: 'bano-pisos', nombre: 'Baño y pisos', img: 'g-lavandina' },
];

const TAMANOS = [
  { id: '5', nombre: 'Bidón 5 L', litros: 5 },
  { id: '1', nombre: 'Botella 1 L', litros: 1 },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'litro-asc', nombre: 'Menor precio por litro' },
];

const PRODUCTOS = [
  {
    id: 'power-matic-violeta', num: 1, nombre: 'Power Matic Violeta', tipo: 'Jabón líquido para la ropa', cat: 'ropa', litros: 5,
    precio: 7800, descuento: 0, stock: 99, tapa: 'violeta', img: 'p-power-matic', galeria: ['p-power-matic'],
    desc: 'Jabón líquido violeta para lavar la ropa, a mano o en el lavarropas. Viene en bidón de 5 litros para tener por un buen tiempo.',
    usos: ['Ropa de todos los días', 'Para lavar a mano o en el lavarropas', 'Después, el suavizante en el último enjuague'],
    claves: ['jabon', 'liquido', 'lavarropas', 'ropa', 'lavado', 'violeta'],
  },
  {
    id: 'suavizante', num: 2, nombre: 'Suavizante con microcápsulas', tipo: 'Suavizante para la ropa', cat: 'ropa', litros: 5,
    precio: 8200, descuento: 0, stock: 99, tapa: 'celeste', img: 'p-suavizante', galeria: ['p-suavizante', 'g-suavizante'],
    desc: 'Suavizante con microcápsulas de perfume para el último enjuague. Deja la ropa suave y con olor a limpio.',
    usos: ['En el último enjuague, a mano o en el lavarropas', 'Toallas, sábanas y ropa de todos los días', 'Combina con el jabón Power Matic'],
    claves: ['suavizante', 'microcapsulas', 'perfume', 'enjuague', 'ropa', 'toallas'],
  },
  {
    id: 'full-max', num: 3, nombre: 'Full Max', tipo: 'Detergente', cat: 'cocina', litros: 1,
    precio: 2700, descuento: 0, stock: 99, tapa: 'azul', img: 'p-full-max', galeria: ['p-full-max'],
    desc: 'Detergente para lavar los platos, los vasos y las ollas. Botella de 1 litro para tener al lado de la pileta.',
    usos: ['Platos, vasos, cubiertos y ollas', 'Una cantidad chica en la esponja húmeda alcanza', 'Para la pileta de la cocina'],
    claves: ['detergente', 'platos', 'vajilla', 'ollas', 'cocina', 'pileta'],
  },
  {
    id: 'desengrasante', num: 4, nombre: 'Desengrasante', tipo: 'Desengrasante', cat: 'cocina', litros: 1,
    precio: 3200, descuento: 0, stock: 99, tapa: 'rojo', img: 'p-desengrasante', galeria: ['p-desengrasante'],
    desc: 'Para sacar la grasa de la cocina: hornallas, campana, azulejos y mesadas. Botella de 1 litro.',
    usos: ['Hornallas, campana y azulejos', 'Mesadas y superficies con grasa', 'Aplicá, dejá actuar un momento y pasá un paño'],
    aviso: 'Usalo con la cocina ventilada y guardalo lejos del alcance de los chicos.',
    claves: ['desengrasante', 'grasa', 'hornallas', 'horno', 'campana', 'azulejos', 'cocina', 'mesada'],
  },
  {
    id: 'lavandina', num: 5, nombre: 'Lavandina', tipo: 'Lavandina', cat: 'bano-pisos', litros: 5,
    precio: 4000, descuento: 0, stock: 99, tapa: 'amarillo', img: 'p-lavandina', galeria: ['p-lavandina', 'g-lavandina'],
    desc: 'Lavandina en bidón de 5 litros para desinfectar el baño, los pisos y la ropa blanca.',
    usos: ['Baño, inodoro y bacha', 'Pisos y patios, diluida en el balde', 'Ropa blanca, en el remojo'],
    aviso: 'Se usa sola y diluida en agua: nunca la mezcles con otros productos de limpieza.',
    claves: ['lavandina', 'cloro', 'desinfectar', 'bano', 'pisos', 'patio', 'inodoro', 'blanca'],
  },
];

const TAPAS = { violeta: 'var(--t-violeta)', celeste: 'var(--t-celeste)', azul: 'var(--t-azul)', rojo: 'var(--t-rojo)', amarillo: 'var(--t-amarillo)' };

const ENVIO = { cpLocal: ['3200'], costoLocal: 1500 };

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const precioLitro = p => Math.round(precioFinal(p) / (p.litros || 1));
const catDe = id => CATEGORIAS.find(c => c.id === id) || null;
const medida = p => `${p.litros} L`;

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([p.nombre, p.tipo, catDe(p.cat)?.nombre, medida(p), ...(p.claves || [])].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), tam = lista(f.tam).map(String), ids = lista(f.ids), excluir = lista(f.excluir);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (tam.length && !tam.includes(String(p.litros))) return false;
    if (ids.length && !ids.includes(p.id)) return false;
    if (excluir.includes(p.id)) return false;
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
      case 'litro-asc': return (a, b) => precioLitro(a) - precioLitro(b) || desempate(a, b);
      default: return (a, b) => agotado(a) - agotado(b) || (a.num || 999) - (b.num || 999) || desempate(a, b);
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
  KEY: 'todolimpito_cart',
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
};

function resumenPedido(items) {
  return items.reduce((r, i) => {
    const p = getProducto(i.id);
    if (!p) return r;
    r.unidades += i.qty;
    r.litros += p.litros * i.qty;
    r.subtotal += precioFinal(p) * i.qty;
    return r;
  }, { unidades: 0, litros: 0, subtotal: 0 });
}

function calcularEnvio(texto) {
  const limpio = String(texto ?? '').replace(/\s+/g, '').toUpperCase();
  const m = limpio.match(/^[A-Z]?(\d{4})[A-Z]{0,3}$/);
  if (!m) return { estado: 'invalido', cp: limpio, costo: null };
  const cp = m[1];
  if (ENVIO.cpLocal.includes(cp)) return { estado: 'local', cp, costo: ENVIO.costoLocal };
  return { estado: 'consultar', cp, costo: null };
}

function textoPedido(items, envio) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return p ? `- ${i.qty} x ${p.nombre} ${medida(p)} (${formatearPrecio(precioFinal(p) * i.qty)})` : null;
  }).filter(Boolean);
  const r = resumenPedido(items);
  const partes = ['Hola TODO LIMPITO! Quiero hacer este pedido:', ...lineas, `Subtotal: ${formatearPrecio(r.subtotal)}`];
  if (envio?.estado === 'local') partes.push(`Envío (CP ${envio.cp}): ${formatearPrecio(envio.costo)}`, `Total: ${formatearPrecio(r.subtotal + envio.costo)}`);
  else if (envio?.estado === 'consultar') partes.push(`Envío al CP ${envio.cp}: me pasan el costo?`);
  return partes.join('\n');
}

if (typeof globalThis !== 'undefined' && !ES_NAV) {
  globalThis.TodoLimpito = { PRODUCTOS, CATEGORIAS, TAMANOS, ORDENES, ENVIO, crearTienda, Tienda, Cart, getProducto, precioFinal, precioLitro, resumenPedido, calcularEnvio, textoPedido, formatearPrecio, norm };
}

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
  menos: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};

let revealsListos = false;

function showToast(msg) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `${ICON.check}<span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => { toast.classList.add('hiding'); setTimeout(() => toast.remove(), 220); }, 3200);
}

function imgSrc(nombre, chica) {
  return chica ? `images/${nombre}-560.webp` : `images/${nombre}.webp`;
}

function stepperHTML(id, valor = 1, contexto = 'card') {
  return `<div class="stepper" data-stepper="${contexto}">
    <button type="button" data-paso="-1" aria-label="Restar uno">${ICON.menos}</button>
    <output aria-live="polite" data-cant>${valor}</output>
    <button type="button" data-paso="1" aria-label="Sumar uno">${ICON.mas}</button>
  </div>`;
}

function cardHTML(p, conEntrada = true) {
  const tapa = TAPAS[p.tapa] || 'var(--color-primary)';
  return `<article class="card" data-id="${esc(p.id)}" style="--tapa:${tapa}${conEntrada ? ';opacity:0;transform:translateY(40px)' : ''}"${conEntrada ? ' data-animate="subir"' : ''}>
    <button type="button" class="card-foto" data-abrir="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)} ${medida(p)}">
      <img src="${imgSrc(p.img, true)}" srcset="${imgSrc(p.img, true)} 560w, ${imgSrc(p.img)} 1024w" sizes="(max-width: 760px) 46vw, (max-width: 1180px) 30vw, 260px" width="560" height="560" alt="${esc(p.tipo)} ${esc(p.nombre)} de ${medida(p)}">
    </button>
    <span class="precio-burbuja" style="--tapa:${tapa}" aria-hidden="true"><b>${formatearPrecio(precioFinal(p))}</b><small>${medida(p)}</small></span>
    <div class="card-info">
      <p class="card-tipo"><span class="tapa-dot" aria-hidden="true"></span>${esc(p.tipo)}</p>
      <h3 class="card-nombre"><button type="button" data-abrir="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="card-precio"><b>${formatearPrecio(precioFinal(p))}</b><span class="card-medida">${p.litros === 5 ? 'Bidón de 5 L' : 'Botella de 1 L'}</span></p>
      <p class="card-litro"><span class="sr-only">${formatearPrecio(precioFinal(p))} por ${p.litros === 5 ? 'bidón de 5 litros' : 'botella de 1 litro'}. </span>${formatearPrecio(precioLitro(p))} por litro</p>
      <div class="prod-actions">
        ${stepperHTML(p.id)}
        <button type="button" class="prod-add" data-agregar="${esc(p.id)}">Agregar</button>
      </div>
      <button type="button" class="card-comprar" data-comprar="${esc(p.id)}">Comprar ahora</button>
    </div>
  </article>`;
}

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

function refrescarScroll() {
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
}

const estado = { cat: '', tam: '', q: '', orden: 'destacados', cursor: null };

function leerURL() {
  const u = new URLSearchParams(location.search);
  const cat = u.get('cat') || '';
  const tam = u.get('tam') || '';
  const orden = u.get('orden') || '';
  estado.cat = CATEGORIAS.some(c => c.id === cat) ? cat : '';
  estado.tam = TAMANOS.some(t => t.id === tam) ? tam : '';
  estado.orden = ORDENES.some(o => o.id === orden) ? orden : 'destacados';
  estado.q = (u.get('q') || '').slice(0, 60);
}

function escribirURL(extra = {}) {
  const u = new URLSearchParams(location.search);
  const set = (k, v) => { if (v) u.set(k, v); else u.delete(k); };
  set('cat', estado.cat);
  set('tam', estado.tam);
  set('q', estado.q.trim());
  set('orden', estado.orden === 'destacados' ? '' : estado.orden);
  Object.entries(extra).forEach(([k, v]) => set(k, v));
  const qs = u.toString();
  try { window.history.replaceState(null, '', `${location.pathname}${qs ? '?' + qs : ''}${location.hash}`); } catch { /* sin history */ }
  sincronizarBarraModelos();
}

function sincronizarBarraModelos() {
  const qs = location.search;
  document.querySelectorAll('.gw-modelos__btn').forEach(a => {
    const base = a.dataset.modelo === '1' ? './' : 'modelo-2.html';
    a.setAttribute('href', base + qs);
  });
}

function filtrosActuales() {
  return { cat: estado.cat, tam: estado.tam, q: estado.q };
}

function pintarControles() {
  document.querySelectorAll('[data-filtro-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtroCat === estado.cat)));
  document.querySelectorAll('[data-filtro-tam]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtroTam === estado.tam)));
  document.querySelectorAll('[data-orden]').forEach(s => { s.value = estado.orden; });
  document.querySelectorAll('[data-buscar]').forEach(i => { if (document.activeElement !== i) i.value = estado.q; });
  document.querySelectorAll('[data-cat-link]').forEach(a => {
    if (a.dataset.catLink && a.dataset.catLink === estado.cat) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  const hayFiltros = !!(estado.cat || estado.tam || estado.q.trim() || estado.orden !== 'destacados');
  document.querySelectorAll('[data-limpiar]').forEach(b => { b.hidden = !hayFiltros; });
}

function renderGrilla({ agregar = false } = {}) {
  const grilla = document.getElementById('grilla');
  if (!grilla) return;
  const res = Tienda.consultar({ filtros: filtrosActuales(), orden: estado.orden, cursor: agregar ? estado.cursor : null, limite: 16 });
  estado.cursor = res.cursor;
  const html = res.items.map(p => cardHTML(p)).join('');
  if (agregar) grilla.insertAdjacentHTML('beforeend', html);
  else grilla.innerHTML = html;
  const total = Tienda.contar(filtrosActuales());
  document.querySelectorAll('[data-contador]').forEach(c => { c.textContent = total === 1 ? '1 producto' : `${total} productos`; });
  const vacio = document.getElementById('sinResultados');
  if (vacio) vacio.hidden = total > 0;
  const verMas = document.getElementById('verMas');
  if (verMas) verMas.hidden = !estado.cursor;
  pintarControles();
  revelarNuevos(grilla);
  refrescarScroll();
}

function aplicarFiltros(cambios, { scroll = false } = {}) {
  Object.assign(estado, cambios);
  estado.cursor = null;
  escribirURL();
  renderGrilla();
  if (scroll) document.getElementById('productos')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

function initCatalogo() {
  const grilla = document.getElementById('grilla');
  if (!grilla) return;
  leerURL();
  renderGrilla();
  document.querySelectorAll('[data-filtro-cat]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.filtroCat;
    aplicarFiltros({ cat: estado.cat === v && b.classList.contains('cat-tile') ? '' : v });
  }));
  document.querySelectorAll('[data-filtro-tam]').forEach(b => b.addEventListener('click', () => aplicarFiltros({ tam: b.dataset.filtroTam })));
  document.querySelectorAll('[data-orden]').forEach(s => s.addEventListener('change', () => aplicarFiltros({ orden: s.value })));
  let t = 0;
  document.querySelectorAll('[data-buscar]').forEach(i => i.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => aplicarFiltros({ q: i.value }), 180);
  }));
  document.querySelectorAll('[data-form-buscar]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const i = f.querySelector('[data-buscar]');
    clearTimeout(t);
    aplicarFiltros({ q: i ? i.value : '' }, { scroll: true });
  }));
  document.querySelectorAll('[data-limpiar]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-buscar]').forEach(i => { i.value = ''; });
    aplicarFiltros({ cat: '', tam: '', q: '', orden: 'destacados' });
  }));
  document.getElementById('verMas')?.addEventListener('click', () => renderGrilla({ agregar: true }));
  document.querySelectorAll('[data-cat-link]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('[data-buscar]').forEach(i => { i.value = ''; });
    aplicarFiltros({ cat: a.dataset.catLink, q: '' }, { scroll: true });
  }));
  document.querySelectorAll('[data-ir-buscar]').forEach(a => a.addEventListener('click', e => {
    const input = document.querySelector('#productos [data-buscar], [data-buscar]');
    if (!input) return;
    e.preventDefault();
    document.getElementById('productos')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => input.focus({ preventScroll: true }), reduceMotion ? 0 : 450);
  }));
  document.querySelectorAll('[data-cat-cant]').forEach(el => {
    const n = Tienda.contar({ cat: el.dataset.catCant });
    el.textContent = el.dataset.formato === 'corto' ? String(n) : (n === 1 ? '1 producto' : `${n} productos`);
  });
  document.querySelectorAll('[data-tam-cant]').forEach(el => { el.textContent = String(Tienda.contar({ tam: el.dataset.tamCant })); });
}

function cantidadDe(btn) {
  const out = btn.closest('.card, .modal-compra')?.querySelector('[data-cant]');
  return Math.max(1, parseInt(out?.textContent, 10) || 1);
}

function agregarAlCarrito(id, qty, { abrir = false } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty)) return;
  if (abrir) abrirCarrito();
  else showToast(`Sumaste ${qty} ${qty === 1 ? 'unidad' : 'unidades'} de ${p.nombre} a tu pedido`);
}

function initAcciones() {
  document.addEventListener('click', e => {
    const paso = e.target.closest('[data-paso]');
    if (paso && paso.closest('[data-stepper="card"], [data-stepper="modal"]')) {
      const out = paso.closest('.stepper').querySelector('[data-cant]');
      const v = Math.max(1, Math.min(99, (parseInt(out.textContent, 10) || 1) + Number(paso.dataset.paso)));
      out.textContent = String(v);
      return;
    }
    const add = e.target.closest('[data-agregar]');
    if (add) {
      agregarAlCarrito(add.dataset.agregar, cantidadDe(add));
      const out = add.closest('.card')?.querySelector('[data-cant]');
      if (out) out.textContent = '1';
      return;
    }
    const comprar = e.target.closest('[data-comprar]');
    if (comprar) {
      cerrarModal(false);
      agregarAlCarrito(comprar.dataset.comprar, cantidadDe(comprar), { abrir: true });
      return;
    }
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) abrirModal(abrir.dataset.abrir, abrir);
  });
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}

const FOCUSABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
function atraparFoco(cont, e) {
  if (e.key !== 'Tab') return;
  const els = [...cont.querySelectorAll(FOCUSABLES)].filter(el => el.offsetParent !== null);
  if (!els.length) return;
  const primero = els[0];
  const ultimo = els[els.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

let focoCarrito = null;
let envioActual = null;

function leerCP() { try { return localStorage.getItem('todolimpito_cp') || ''; } catch { return ''; } }
function guardarCP(cp) { try { localStorage.setItem('todolimpito_cp', cp); } catch { /* sin storage */ } }

function abrirCarrito() {
  const wrap = document.getElementById('carrito');
  if (!wrap) return;
  if (!wrap.hidden) return;
  focoCarrito = document.activeElement;
  renderCarrito();
  wrap.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('abierto')));
  setTimeout(() => wrap.querySelector('.btn-cerrar')?.focus(), 60);
}

function cerrarCarrito() {
  const wrap = document.getElementById('carrito');
  if (!wrap || wrap.hidden) return;
  wrap.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { wrap.hidden = true; }, reduceMotion ? 0 : 340);
  focoCarrito?.focus?.();
}

function renderCarrito() {
  const body = document.getElementById('carritoBody');
  const foot = document.getElementById('carritoFoot');
  if (!body || !foot) return;
  const items = Cart.get().filter(i => getProducto(i.id));
  if (!items.length) {
    body.innerHTML = `<div class="drawer-vacio">
      <div class="vacio-burbujas" aria-hidden="true"><span class="burbuja"></span><span class="burbuja"></span><span class="burbuja"></span></div>
      <p><strong>Tu pedido está vacío.</strong><br>Sumá lo que te falta para limpiar la casa.</p>
      <a class="btn btn-cta" href="#productos" data-cerrar-carrito>Ver productos y precios</a>
    </div>`;
    foot.hidden = true;
    return;
  }
  foot.hidden = false;
  body.innerHTML = items.map(i => {
    const p = getProducto(i.id);
    return `<div class="linea" data-linea="${esc(p.id)}">
      <img src="${imgSrc(p.img, true)}" width="70" height="70" alt="">
      <div><p class="linea-nombre">${esc(p.nombre)}</p><p class="linea-sub">${esc(p.tipo)} · ${medida(p)} · ${formatearPrecio(precioFinal(p))} c/u</p>
        <button type="button" class="linea-quitar" data-quitar="${esc(p.id)}">Quitar</button></div>
      <div class="linea-der"><span class="linea-precio">${formatearPrecio(precioFinal(p) * i.qty)}</span>${stepperHTML(p.id, i.qty, 'linea')}</div>
    </div>`;
  }).join('');
  pintarTotales();
}

function pintarTotales() {
  const items = Cart.get();
  const r = resumenPedido(items);
  const cpInput = document.getElementById('cpCarrito');
  const res = document.getElementById('envioCarritoRes');
  const tot = document.getElementById('carritoTotales');
  if (!tot) return;
  const cp = leerCP();
  envioActual = cp ? calcularEnvio(cp) : null;
  if (cpInput && document.activeElement !== cpInput) cpInput.value = cp;
  let envioTxt = 'Poné tu código postal';
  if (envioActual?.estado === 'local') envioTxt = formatearPrecio(envioActual.costo);
  else if (envioActual?.estado === 'consultar') envioTxt = 'Te lo pasamos por WhatsApp';
  if (res) {
    if (envioActual?.estado === 'local') res.innerHTML = `Envío a domicilio al CP ${esc(envioActual.cp)}: <strong>${formatearPrecio(envioActual.costo)}</strong>`;
    else if (envioActual?.estado === 'consultar') res.innerHTML = `Al CP ${esc(envioActual.cp)} te pasamos el costo por WhatsApp al confirmar el pedido.`;
    else res.textContent = 'Tarifa de muestra para esta demo.';
  }
  const total = r.subtotal + (envioActual?.estado === 'local' ? envioActual.costo : 0);
  tot.innerHTML = `<div><span>Subtotal (${r.unidades} ${r.unidades === 1 ? 'unidad' : 'unidades'} · ${r.litros} L)</span><span>${formatearPrecio(r.subtotal)}</span></div>
    <div><span>Envío</span><span>${esc(envioTxt)}</span></div>
    <div class="tot"><span>Total</span><span>${formatearPrecio(total)}</span></div>`;
  const wsp = document.getElementById('carritoWsp');
  if (wsp) wsp.setAttribute('href', wspLink(textoPedido(items, envioActual)));
}

function initCarrito() {
  const wrap = document.getElementById('carrito');
  if (!wrap) return;
  document.querySelectorAll('[data-open-cart]').forEach(b => b.addEventListener('click', abrirCarrito));
  wrap.querySelector('.drawer-bd')?.addEventListener('click', cerrarCarrito);
  wrap.querySelector('.btn-cerrar')?.addEventListener('click', cerrarCarrito);
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrarCarrito(); return; }
    atraparFoco(wrap.querySelector('.drawer'), e);
  });
  wrap.addEventListener('click', e => {
    const q = e.target.closest('[data-quitar]');
    if (q) { Cart.remove(q.dataset.quitar); return; }
    const paso = e.target.closest('[data-stepper="linea"] [data-paso]');
    if (paso) {
      const id = paso.closest('[data-linea]').dataset.linea;
      const it = Cart.get().find(i => i.id === id);
      if (!it) return;
      const nuevo = it.qty + Number(paso.dataset.paso);
      if (nuevo < 1) Cart.remove(id); else Cart.setQty(id, nuevo);
      return;
    }
    if (e.target.closest('[data-cerrar-carrito]')) cerrarCarrito();
  });
  document.getElementById('formEnvioCarrito')?.addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('cpCarrito');
    const r = calcularEnvio(input.value);
    if (r.estado === 'invalido') {
      input.setAttribute('aria-invalid', 'true');
      document.getElementById('envioCarritoRes').textContent = 'Escribí los 4 números de tu código postal.';
      return;
    }
    input.removeAttribute('aria-invalid');
    guardarCP(r.cp);
    pintarTotales();
    document.dispatchEvent(new CustomEvent('envio:cambio'));
  });
  document.getElementById('finalizarCompra')?.addEventListener('click', () => {
    showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { if (!wrap.hidden) { const foco = document.activeElement?.closest?.('[data-linea]')?.dataset.linea; renderCarrito(); if (foco) wrap.querySelector(`[data-linea="${foco}"] [data-paso="1"]`)?.focus(); } });
}

function initEnvio() {
  const form = document.getElementById('formEnvio');
  if (!form) return;
  const input = document.getElementById('cpEnvio');
  const error = document.getElementById('cpError');
  const res = document.getElementById('envioRes');
  const pedido = document.getElementById('envioPedido');
  const pintarPedido = () => {
    const items = Cart.get();
    const r = resumenPedido(items);
    if (!pedido) return;
    pedido.innerHTML = r.unidades
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg><span>Tu pedido: <strong>${r.unidades} ${r.unidades === 1 ? 'unidad' : 'unidades'} · ${r.litros} litros · ${formatearPrecio(r.subtotal)}</strong></span>`
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01" stroke-linecap="round"/></svg><span>Todavía no sumaste productos. Igual podés calcular el envío.</span>';
  };
  const pintarResultado = r => {
    if (!res) return;
    const items = Cart.get();
    const sub = resumenPedido(items).subtotal;
    if (!r) { res.hidden = true; return; }
    res.hidden = false;
    res.classList.toggle('es-consulta', r.estado === 'consultar');
    if (r.estado === 'local') {
      res.innerHTML = `<div class="calc-lineas">
          <div><span>Envío a domicilio · CP ${esc(r.cp)}</span><strong>${formatearPrecio(r.costo)}</strong></div>
          ${sub ? `<div><span>Tu pedido</span><span>${formatearPrecio(sub)}</span></div><div class="calc-total"><span>Total con envío</span><span>${formatearPrecio(sub + r.costo)}</span></div>` : ''}
        </div>
        <div class="calc-acciones">${sub ? '<button type="button" class="btn btn-cta" data-open-cart-calc>Ver mi pedido</button>' : '<a class="btn btn-cta" href="#productos">Elegir productos</a>'}
          <a class="btn btn-sec btn-wsp" href="${esc(wspLink(sub ? textoPedido(items, r) : `Hola TODO LIMPITO! Quiero hacer un pedido con envío al CP ${r.cp}.`))}" target="_blank" rel="noopener">Pedir por WhatsApp</a></div>`;
    } else {
      res.innerHTML = `<p>Al CP <strong>${esc(r.cp)}</strong> todavía no tenemos una tarifa fija. Escribinos y te pasamos el costo del envío.</p>
        <div class="calc-acciones"><a class="btn btn-cta" href="${esc(wspLink(`Hola TODO LIMPITO! Cuánto sale el envío al código postal ${r.cp}?`))}" target="_blank" rel="noopener">Consultar el envío</a></div>`;
    }
  };
  const actual = () => { const cp = leerCP(); return cp ? calcularEnvio(cp) : null; };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const r = calcularEnvio(input.value);
    if (r.estado === 'invalido') {
      input.setAttribute('aria-invalid', 'true');
      if (error) error.hidden = false;
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    if (error) error.hidden = true;
    guardarCP(r.cp);
    pintarResultado(r);
    pintarTotales();
    refrescarScroll();
  });
  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 8).toUpperCase();
    if (input.getAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); if (error) error.hidden = true; }
  });
  res?.addEventListener('click', e => { if (e.target.closest('[data-open-cart-calc]')) abrirCarrito(); });
  const sync = () => { pintarPedido(); const r = actual(); if (r && r.estado !== 'invalido') { if (document.activeElement !== input) input.value = r.cp; pintarResultado(r); } };
  document.addEventListener('cart:updated', sync);
  document.addEventListener('envio:cambio', sync);
  sync();
}

let focoModal = null;

function abrirModal(id, origen) {
  const wrap = document.getElementById('vistaRapida');
  const p = getProducto(id);
  if (!wrap || !p) return;
  if (wrap.hidden) focoModal = origen || document.activeElement;
  const tapa = TAPAS[p.tapa] || 'var(--color-primary)';
  const rel = PRODUCTOS.filter(x => x.id !== id).sort((a, b) => (a.cat === p.cat ? 0 : 1) - (b.cat === p.cat ? 0 : 1) || a.num - b.num).slice(0, 2);
  const gal = (p.galeria || [p.img]);
  wrap.querySelector('.modal').style.setProperty('--tapa', tapa);
  wrap.querySelector('.modal').setAttribute('aria-label', `${p.nombre} ${medida(p)}`);
  document.getElementById('vistaContenido').innerHTML = `<div class="modal-grid">
    <div class="modal-galeria">
      <div class="modal-foto"><img id="vistaFoto" src="${imgSrc(gal[0])}" width="1024" height="1024" alt="${esc(p.tipo)} ${esc(p.nombre)} de ${medida(p)}">
        <span class="precio-burbuja" style="--tapa:${tapa}" aria-hidden="true"><b>${formatearPrecio(precioFinal(p))}</b><small>${medida(p)}</small></span></div>
      ${gal.length > 1 ? `<div class="modal-thumbs" role="group" aria-label="Fotos">${gal.map((g, k) => `<button type="button" data-foto="${esc(g)}" aria-pressed="${k === 0}" aria-label="Foto ${k + 1}"><img src="${imgSrc(g, true)}" width="64" height="64" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="modal-info">
      <p class="card-tipo"><span class="tapa-dot" aria-hidden="true"></span>${esc(p.tipo)} · ${catDe(p.cat)?.nombre || ''}</p>
      <h2>${esc(p.nombre)}</h2>
      <p class="modal-precio"><b>${formatearPrecio(precioFinal(p))}</b><span class="card-medida">${p.litros === 5 ? 'Bidón de 5 L' : 'Botella de 1 L'}</span><span class="card-litro">${formatearPrecio(precioLitro(p))} por litro</span></p>
      <p class="modal-desc">${esc(p.desc)}</p>
      <ul class="modal-usos">${p.usos.map(u => `<li>${esc(u)}</li>`).join('')}</ul>
      ${p.aviso ? `<p class="modal-aviso">${esc(p.aviso)}</p>` : ''}
      <div class="modal-compra">${stepperHTML(p.id, 1, 'modal')}
        <button type="button" class="btn btn-cta" data-agregar-modal="${esc(p.id)}">Agregar al pedido</button>
        <button type="button" class="btn btn-sec" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <a class="modal-wsp" href="${esc(wspLink(`Hola TODO LIMPITO! Quiero consultar por ${p.nombre} ${medida(p)}.`))}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
      <div class="modal-rel"><p>También te puede servir</p><ul>${rel.map(r => `<li><button type="button" data-abrir="${esc(r.id)}"><img src="${imgSrc(r.img, true)}" width="46" height="46" alt="">${esc(r.nombre)} ${medida(r)}<span>${formatearPrecio(precioFinal(r))}</span></button></li>`).join('')}</ul></div>
    </div>
  </div>`;
  const yaAbierto = !wrap.hidden;
  wrap.hidden = false;
  document.body.classList.add('no-scroll');
  if (!yaAbierto) requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('abierto')));
  wrap.querySelector('.modal').scrollTop = 0;
  escribirURL({ producto: id });
  setTimeout(() => wrap.querySelector('.modal > .btn-cerrar')?.focus(), 60);
}

function cerrarModal(devolverFoco = true) {
  const wrap = document.getElementById('vistaRapida');
  if (!wrap || wrap.hidden) return;
  wrap.classList.remove('abierto');
  document.body.classList.remove('no-scroll');
  escribirURL({ producto: '' });
  setTimeout(() => { if (!wrap.classList.contains('abierto')) wrap.hidden = true; }, reduceMotion ? 0 : 320);
  if (devolverFoco) focoModal?.focus?.();
}

function initQuickView() {
  const wrap = document.getElementById('vistaRapida');
  if (!wrap) return;
  wrap.querySelector('.modal-bd')?.addEventListener('click', () => cerrarModal());
  wrap.querySelector('.modal > .btn-cerrar')?.addEventListener('click', () => cerrarModal());
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrarModal(); return; }
    atraparFoco(wrap.querySelector('.modal'), e);
  });
  wrap.addEventListener('click', e => {
    const f = e.target.closest('[data-foto]');
    if (f) {
      document.getElementById('vistaFoto').src = imgSrc(f.dataset.foto);
      wrap.querySelectorAll('[data-foto]').forEach(b => b.setAttribute('aria-pressed', String(b === f)));
      return;
    }
    const add = e.target.closest('[data-agregar-modal]');
    if (add) {
      const qty = cantidadDe(add);
      agregarAlCarrito(add.dataset.agregarModal, qty);
      cerrarModal();
    }
  });
  const id = new URLSearchParams(location.search).get('producto');
  if (id && getProducto(id)) abrirModal(id, null);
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

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; const header = document.querySelector('.site-header'); (header || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 861px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a, button:not(.nav-close)')?.focus();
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
  const btn = document.querySelector('.nav-cats-btn');
  const menu = document.getElementById('catsMenu');
  if (!btn || !menu) return;
  const cont = btn.closest('.nav-cats');
  const hoverMq = window.matchMedia('(hover: hover) and (min-width: 861px)');
  let t = 0;
  const abrir = () => { clearTimeout(t); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const cerrar = () => { clearTimeout(t); menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (menu.hidden ? abrir() : cerrar()));
  cont.addEventListener('mouseenter', () => { if (hoverMq.matches) abrir(); });
  cont.addEventListener('mouseleave', () => { if (hoverMq.matches) { clearTimeout(t); t = setTimeout(cerrar, 140); } });
  document.addEventListener('click', e => { if (!cont.contains(e.target) && !menu.hidden && window.matchMedia('(min-width: 861px)').matches) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { cerrar(); btn.focus(); } });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { if (window.matchMedia('(min-width: 861px)').matches) cerrar(); }));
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
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.1, duration: 1.8, clearProps: 'transform' }, 0);
  tl.from(hero.querySelectorAll('h1'), { y: 40, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter,transform,opacity' }, 0.1)
    .from(hero.querySelectorAll('.hero-kicker'), { y: 18, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.3)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.esc'), { y: 46, opacity: 0, scale: 0.94, duration: 1.2, stagger: 0.12, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.35)
    .from(hero.querySelectorAll('.hero-badge, .ficha'), { scale: 0.92, opacity: 0, duration: 1, stagger: 0.1, ease: 'back.out(2)', clearProps: 'transform,opacity' }, 0.75);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax] img').forEach(img => {
    gsap.fromTo(img, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: img.closest('[data-parallax]'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function init() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  document.addEventListener('cart:updated', updateCartBadge);
  initCatalogo();
  initReveals();
  initNav();
  initCatsMenu();
  initAcciones();
  initCarrito();
  initEnvio();
  initQuickView();
  initFloats();
  initModelBarScroll();
  initHeroMotion();
  initParallax();
  updateCartBadge();
  sincronizarBarraModelos();
  window.addEventListener('storage', e => { if (e.key === Cart.KEY) document.dispatchEvent(new CustomEvent('cart:updated')); });
}

if (ES_NAV) init();
