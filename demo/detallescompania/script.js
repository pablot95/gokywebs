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

const WSP = '5491156336653';
const WSP_TEXTO = 'Hola Detalles & Compañía! Vi la web y quiero consultar por un regalo personalizado.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'papeleria', nombre: 'Cuadernos y agendas', bajada: 'Con su nombre en la tapa' },
  { id: 'tazas', nombre: 'Tazas y botellas', bajada: 'Para el café, el mate o la mochila' },
  { id: 'madera', nombre: 'Madera grabada', bajada: 'Llaveros, cajas, placas y marcos' },
  { id: 'textil', nombre: 'Bolsos y neceseres', bajada: 'Tela estampada con flores' },
];

const OCASIONES = [
  { id: 'cumple', nombre: 'Cumpleaños', titulo: 'Regalos de cumpleaños' },
  { id: 'mama', nombre: 'Para mamá y la abuela', titulo: 'Para mamá y la abuela' },
  { id: 'nacimientos', nombre: 'Nacimientos', titulo: 'Regalos de nacimiento' },
  { id: 'docentes', nombre: 'Docentes y egresos', titulo: 'Para docentes y egresos' },
  { id: 'amigas', nombre: 'Amigas', titulo: 'Regalos para amigas' },
  { id: 'souvenirs', nombre: 'Souvenirs y eventos', titulo: 'Souvenirs y eventos' },
];

const PRECIOS = [
  { id: 'hasta-10', nombre: 'Hasta $10.000', min: 0, max: 10000 },
  { id: '10-15', nombre: '$10.000 a $15.000', min: 10000, max: 15000 },
  { id: 'mas-15', nombre: 'Más de $15.000', min: 15000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const LETRAS = [
  { id: 'cursiva', nombre: 'Cursiva', k: 1 },
  { id: 'imprenta', nombre: 'Imprenta', k: 0.7 },
  { id: 'redonda', nombre: 'Redonda', k: 0.5 },
];

const LIENZOS = {
  placa: { x: 0.635, y: 0.43, w: 0.33, rot: 0, color: '#6A3D26', fs: 0.1 },
  cuaderno: { x: 0.548, y: 0.64, w: 0.3, rot: -14, color: '#6B3727', fs: 0.085 },
  caja: { x: 0.487, y: 0.772, w: 0.13, rot: -9, color: '#5E3A22', fs: 0.07 },
  botella: { x: 0.505, y: 0.815, w: 0.15, rot: 0, color: '#A9566A', fs: 0.05 },
};

const MAX_TEXTO = 24;

const PRODUCTOS = [
  {
    id: 'cuaderno', num: 1, nombre: 'Cuaderno A5 con su nombre', cat: 'papeleria', ocasiones: ['docentes', 'mama', 'amigas', 'cumple'],
    precio: 13500, descuento: 0, stock: 18, img: 'p-cuaderno', destacado: true, lienzo: 'cuaderno', ejemplo: 'Sofía',
    medida: 'A5 (15 × 21 cm), 80 hojas', material: 'Tapa dura forrada en tela',
    desc: 'Cuaderno de tapa dura forrada en tela rosa, con una flor en marrón y el nombre debajo. Para la facu, las recetas o las notas de la seño.',
    claves: ['cuaderno', 'agenda', 'libreta', 'anotador', 'tapa', 'rosa', 'papeleria', 'seño', 'maestra'],
  },
  {
    id: 'caja', num: 2, nombre: 'Caja de madera con moño', cat: 'madera', ocasiones: ['cumple', 'nacimientos', 'mama', 'souvenirs'],
    precio: 19900, descuento: 0, stock: 12, img: 'p-caja', destacado: true, lienzo: 'caja', ejemplo: 'Abu Marta',
    medida: '15 × 15 × 12 cm', material: 'Madera maciza con tapa',
    desc: 'Caja de madera clara con tapa y uniones encastradas. El nombre va grabado en el frente y se entrega con un moño de raso rosa.',
    claves: ['caja', 'cofre', 'madera', 'grabada', 'moño', 'recuerdos', 'souvenir'],
  },
  {
    id: 'taza', num: 3, nombre: 'Taza de cerámica floral', cat: 'tazas', ocasiones: ['cumple', 'mama', 'amigas', 'docentes', 'souvenirs'],
    precio: 9800, descuento: 0, stock: 30, img: 'p-taza', destacado: true, lienzo: null, ejemplo: 'Caro',
    medida: '350 ml', material: 'Cerámica blanca',
    desc: 'Taza blanca de 350 ml con hojas y flores rosas alrededor. Lleva el nombre o una frase corta del lado del asa.',
    claves: ['taza', 'tazon', 'mug', 'cafe', 'te', 'ceramica', 'flores', 'souvenir'],
  },
  {
    id: 'botella', num: 4, nombre: 'Botella de acero 500 ml', cat: 'tazas', ocasiones: ['docentes', 'amigas', 'cumple'],
    precio: 22800, descuento: 0, stock: 10, img: 'p-botella', destacado: true, lienzo: 'botella', ejemplo: 'Bauti',
    medida: '500 ml', material: 'Acero con tapa a rosca',
    desc: 'Botella de acero blanca con tapa a rosca y una rama con flores. El nombre va debajo del dibujo, para que no se pierda en la mochila.',
    claves: ['botella', 'termo', 'acero', 'agua', 'mochila', 'gym', 'escuela'],
  },
  {
    id: 'bolso', num: 5, nombre: 'Bolso de tela floral', cat: 'textil', ocasiones: ['amigas', 'docentes', 'mama'],
    precio: 12900, descuento: 0, stock: 14, img: 'p-bolso', destacado: true, lienzo: null, ejemplo: 'Lu',
    medida: '38 × 40 cm', material: 'Lienzo de algodón crudo',
    desc: 'Tote bag de lienzo crudo con flores estampadas y manijas largas. El nombre o una frase corta va en el frente.',
    claves: ['bolso', 'tote', 'bag', 'cartera', 'tela', 'lienzo', 'flores'],
  },
  {
    id: 'portarretrato', num: 6, nombre: 'Portarretrato de madera grabado', cat: 'madera', ocasiones: ['mama', 'nacimientos', 'cumple'],
    precio: 15900, descuento: 0, stock: 9, img: 'p-portarretrato', destacado: true, lienzo: null, ejemplo: 'Mamá',
    medida: 'Para foto de 10 × 15 cm', material: 'Madera clara con pie',
    desc: 'Marco de madera clara con pie de apoyo, para una foto de 10 × 15. Grabamos un nombre, una fecha o una frase en el borde.',
    claves: ['portarretrato', 'portarretratos', 'marco', 'cuadro', 'foto', 'madera', 'grabado'],
  },
  {
    id: 'neceser', num: 7, nombre: 'Neceser de tela estampado', cat: 'textil', ocasiones: ['amigas', 'cumple', 'mama'],
    precio: 10900, descuento: 0, stock: 4, img: 'p-neceser', destacado: true, lienzo: null, ejemplo: 'Vicky',
    medida: '22 × 15 cm', material: 'Tela con cierre y tirador',
    desc: 'Neceser de tela con cierre y tirador marrón, estampado con flores grandes en rosa. El nombre va en una esquina.',
    claves: ['neceser', 'cartuchera', 'portacosmeticos', 'estuche', 'tela', 'flores', 'maquillaje'],
  },
  {
    id: 'llavero', num: 8, nombre: 'Llavero redondo de madera', cat: 'madera', ocasiones: ['souvenirs', 'amigas', 'nacimientos'],
    precio: 4500, descuento: 0, stock: 60, img: 'p-llavero', destacado: true, lienzo: null, ejemplo: 'M',
    medida: '6 cm de diámetro', material: 'Madera con argolla de metal',
    desc: 'Llavero de madera de 6 cm con una flor grabada y pintada. Del otro lado, una inicial o un nombre corto. Para regalar varios iguales, escribinos.',
    claves: ['llavero', 'llaveros', 'madera', 'souvenir', 'souvenirs', 'inicial', 'flor'],
  },
  {
    id: 'placa', num: 9, nombre: 'Placa redonda de madera grabada', cat: 'madera', ocasiones: ['nacimientos', 'mama', 'docentes'],
    precio: 14500, descuento: 0, stock: 8, img: 'p-placa', destacado: false, lienzo: 'placa', ejemplo: 'Emma',
    medida: '25 cm de diámetro', material: 'Madera con flores pintadas',
    desc: 'Placa de madera de 25 cm con una rama de flores grabada y pintada. Lleva el nombre y, si querés, una fecha: para colgar en el cuarto o apoyar en un estante.',
    claves: ['placa', 'cuadro', 'madera', 'grabada', 'bebe', 'nacimiento', 'cuarto', 'deco'],
  },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const ocasionDe = id => OCASIONES.find(o => o.id === id) || null;
const letraDe = id => LETRAS.find(l => l.id === id) || LETRAS[0];
const limpiarTexto = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO);
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.desc, p.material, ...(p.ocasiones || []).map(o => ocasionDe(o)?.nombre), ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), ocasion = lista(f.ocasion), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (ocasion.length && !ocasion.some(o => (p.ocasiones || []).includes(o))) return false;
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

const claveLinea = (id, texto, letra) => `${id}|${limpiarTexto(texto)}|${letraDe(letra).id}`;
const Cart = {
  KEY: 'detallescompania_cart',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, qty = 1, texto = '', letra = 'cursiva') {
    if (!producto || producto.stock <= 0) return false;
    const t = limpiarTexto(texto);
    const l = letraDe(letra).id;
    const items = this.get();
    const existing = items.find(i => claveLinea(i.id, i.texto, i.letra) === claveLinea(producto.id, t, l));
    if (existing) existing.qty = Math.min(existing.qty + qty, producto.stock ?? 99);
    else items.push({ id: producto.id, qty: Math.min(qty, producto.stock ?? 99), texto: t, letra: l });
    this.save(items);
    return true;
  },
  setQty(clave, qty) {
    const items = this.get(); const it = items.find(i => claveLinea(i.id, i.texto, i.letra) === clave); if (!it) return;
    const p = getProducto(it.id); it.qty = Math.max(1, Math.min(qty, p?.stock ?? 99)); this.save(items);
  },
  setCampo(clave, campo, valor) {
    const items = this.get();
    const it = items.find(i => claveLinea(i.id, i.texto, i.letra) === clave);
    if (!it) return;
    const nuevo = { ...it, [campo]: campo === 'texto' ? limpiarTexto(valor) : letraDe(valor).id };
    const k = claveLinea(nuevo.id, nuevo.texto, nuevo.letra);
    const otra = items.find(i => i !== it && claveLinea(i.id, i.texto, i.letra) === k);
    if (otra) {
      const p = getProducto(it.id);
      otra.qty = Math.min(otra.qty + it.qty, p?.stock ?? 99);
      items.splice(items.indexOf(it), 1);
    } else {
      it.texto = nuevo.texto;
      it.letra = nuevo.letra;
    }
    this.save(items);
  },
  remove(clave) { this.save(this.get().filter(i => claveLinea(i.id, i.texto, i.letra) !== clave)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioFinal(p) * i.qty : s; }, 0); },
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const p = getProducto(i.id);
      if (!p || p.stock <= 0) { changed = true; return false; }
      if (i.qty > p.stock) { i.qty = p.stock; changed = true; }
      if (typeof i.texto !== 'string') { i.texto = ''; changed = true; }
      if (!LETRAS.some(l => l.id === i.letra)) { i.letra = 'cursiva'; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  lapiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/><path d="M13.5 6.5l4 4"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');

function badgesHTML(p) {
  if (p.stock > 0 && p.stock <= 4) return `<span class="badge">Quedan ${p.stock}</span>`;
  return '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function cardHTML(p, { estilo = modelo() === '2' ? 'm2' : 'm1', tag = 'li', revelar = true, acciones = 'simple' } = {}) {
  const reveal = revelar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas">&nbsp;al carrito</span></span></button>`;
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button>`;
  const nombre = `<h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick="${esc(p.id)}">${esc(p.nombre)}</a></h3>`;
  const ejemplo = `<p class="card__ej"><span class="sr">Ejemplo de personalización: </span><span aria-hidden="true">${esc(p.ejemplo)}</span></p>`;
  if (estilo === 'm2') {
    return `<${tag} class="card card--m2"${reveal}>${foto}<span class="card__chip">${esc(catDe(p.cat).nombre)}</span><div class="card__info">${ejemplo}${nombre}<div class="card__fila">${precioHTML(p)}${badgesHTML(p)}</div><div class="prod-actions">${add}</div></div></${tag}>`;
  }
  const completas = acciones === 'completas';
  const botones = completas
    ? `<div class="prod-actions">${stepperHTML(p)}${add}</div><button type="button" class="prod-comprar" data-comprar="${esc(p.id)}">Comprar ahora</button>`
    : `<div class="prod-actions">${add}</div>`;
  return `<${tag} class="card card--m1"${reveal}><div class="card__marco">${foto}<span class="card__chip">${ICO.lapiz}Personalizable</span></div><div class="card__info"><p class="card__meta">${esc(catDe(p.cat).nombre)}</p>${nombre}${ejemplo}<div class="card__fila">${precioHTML(p)}${badgesHTML(p)}</div>${botones}</div></${tag}>`;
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
  const desktopMq = window.matchMedia('(min-width: 1101px)');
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 1101px)');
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

const regalosTxt = n => `${n} ${n === 1 ? 'regalo' : 'regalos'}`;

function initCuentas() {
  document.querySelectorAll('[data-n-cat]').forEach(el => {
    const n = Tienda.contar({ cat: [el.dataset.nCat] });
    el.textContent = el.dataset.conTexto !== undefined ? regalosTxt(n) : n;
  });
  document.querySelectorAll('[data-n-oc]').forEach(el => { el.textContent = regalosTxt(Tienda.contar({ ocasion: [el.dataset.nOc] })); });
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
  track.innerHTML = items.map(p => `<li class="rail__item" data-animate="der" style="opacity:0;transform:translateX(40px)">${cardHTML(p, { tag: 'article', revelar: false, estilo: 'm1' })}</li>`).join('');
  initRailDrag(vp);
  const paso = () => (track.querySelector('.rail__item')?.getBoundingClientRect().width || 280) + 20;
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

function initGrilla() {
  const ul = document.querySelector('[data-grilla]');
  if (!ul) return;
  const { items } = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  ul.innerHTML = items.map(p => cardHTML(p, { estilo: 'm2' })).join('');
}

function initNombres() {
  document.querySelectorAll('[data-nombres]').forEach((el, idx) => {
    let lista = [];
    try { lista = JSON.parse(el.dataset.nombres); } catch { lista = []; }
    const t = el.querySelector('.nombre__t');
    if (!t || lista.length < 2 || reduceMotion) return;
    let i = 0;
    const ciclo = () => {
      t.classList.add('nombre__t--sale');
      setTimeout(() => {
        i = (i + 1) % lista.length;
        t.classList.add('nombre__t--quieto');
        t.classList.remove('nombre__t--sale');
        t.classList.add('nombre__t--antes');
        t.textContent = lista[i];
        void t.offsetWidth;
        t.classList.remove('nombre__t--quieto');
        t.classList.remove('nombre__t--antes');
      }, 520);
    };
    setTimeout(() => setInterval(ciclo, 3400), 1600 + idx * 300);
  });
}

function pintarLienzo(cont, pid, texto, letra) {
  if (!cont) return;
  const L = LIENZOS[pid];
  const span = cont.querySelector('[data-lienzo-texto]');
  if (!span) return;
  const t = limpiarTexto(texto);
  if (!L || !t) { span.hidden = true; return; }
  const le = letraDe(letra);
  span.hidden = false;
  span.textContent = t;
  span.className = `lienzo__texto letra--${le.id}`;
  cont.style.setProperty('--lx', `${(L.x * 100).toFixed(2)}%`);
  cont.style.setProperty('--ly', `${(L.y * 100).toFixed(2)}%`);
  cont.style.setProperty('--lr', `${L.rot}deg`);
  cont.style.setProperty('--lc', L.color);
  cont.style.setProperty('--lf', String(L.fs * le.k));
  cont.style.setProperty('--lk', '1');
  const ajustar = () => {
    const ancho = cont.clientWidth;
    if (!ancho) return;
    cont.style.setProperty('--lk', '1');
    const natural = span.scrollWidth;
    const max = L.w * ancho;
    cont.style.setProperty('--lk', natural > max ? (max / natural).toFixed(3) : '1');
  };
  ajustar();
  if (document.fonts?.ready) document.fonts.ready.then(ajustar);
}

function initProbador() {
  document.querySelectorAll('.probador').forEach(sec => {
    const lienzo = sec.querySelector('[data-lienzo]');
    const img = sec.querySelector('[data-lienzo-img]');
    const input = sec.querySelector('[data-pr-texto]');
    const cuenta = sec.querySelector('[data-pr-cuenta]');
    const nombre = sec.querySelector('[data-pr-nombre]');
    const precio = sec.querySelector('[data-pr-precio]');
    const sumar = sec.querySelector('[data-pr-sumar]');
    const wsp = sec.querySelector('[data-pr-wsp]');
    if (!lienzo || !img || !input) return;
    const leer = () => ({
      pid: sec.querySelector('input[name="pr-prod"]:checked')?.value || 'placa',
      letra: sec.querySelector('input[name="pr-letra"]:checked')?.value || 'cursiva',
      texto: input.value,
    });
    let actual = 'placa';
    const pintar = () => {
      const { pid, letra, texto } = leer();
      const p = getProducto(pid);
      if (!p) return;
      if (pid !== actual) {
        actual = pid;
        img.src = imgGrande(p);
        img.alt = p.nombre;
        lienzo.dataset.producto = pid;
      }
      pintarLienzo(lienzo, pid, texto, letra);
      if (cuenta) cuenta.textContent = `${input.value.length}/${input.maxLength}`;
      if (nombre) nombre.textContent = p.nombre;
      if (precio) precio.textContent = formatearPrecio(precioFinal(p));
      const t = limpiarTexto(texto);
      if (wsp) wsp.href = wspLink(`Hola Detalles & Compañía! Quiero consultar por: ${p.nombre}, que diga "${t || '...'}" en letra ${letraDe(letra).nombre.toLowerCase()}. Me pasás cómo quedaría?`);
    };
    sec.addEventListener('change', e => { if (e.target.matches('input[type="radio"]')) pintar(); });
    input.addEventListener('input', pintar);
    sumar?.addEventListener('click', () => {
      const { pid, letra, texto } = leer();
      const p = getProducto(pid);
      const t = limpiarTexto(texto);
      if (!t) { showToast('Escribí primero qué tiene que decir.'); input.focus(); return; }
      if (Cart.add(p, 1, t, letra)) showToast(`Sumaste ${p.nombre} con «${t}».`);
    });
    pintar();
  });
}

function initIndice() {
  const flota = document.querySelector('[data-ind-flota]');
  const lista = document.querySelector('.indice__lista');
  if (!flota || !lista) return;
  const fino = window.matchMedia('(hover: hover) and (pointer: fine)');
  const sec = lista.closest('section');
  lista.querySelectorAll('a[data-ind-img]').forEach(a => {
    a.addEventListener('mouseenter', () => {
      if (!fino.matches) return;
      flota.src = a.dataset.indImg;
      flota.classList.add('visible');
    });
    a.addEventListener('mouseleave', () => flota.classList.remove('visible'));
  });
  sec.addEventListener('mousemove', e => {
    if (!fino.matches) return;
    const r = sec.getBoundingClientRect();
    flota.style.setProperty('--fx', `${e.clientX - r.left}px`);
    flota.style.setProperty('--fy', `${e.clientY - r.top}px`);
  });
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
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    const dice = i.texto ? `que diga "${i.texto}" en letra ${letraDe(i.letra).nombre.toLowerCase()}` : 'texto a definir';
    return `- ${i.qty} x ${p.nombre} (${dice}): ${formatearPrecio(precioFinal(p) * i.qty)}`;
  }).filter(Boolean);
  return wspLink(`Hola Detalles & Compañía! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}\nMe mandás el diseño antes de hacerlo?`);
}

function renderCarrito() {
  if (!Drawer.panel) return;
  const items = Cart.get();
  const lista = Drawer.panel.querySelector('.drawer__lista');
  const pie = Drawer.panel.querySelector('.drawer__pie');
  const vacio = Drawer.panel.querySelector('.drawer__vacio');
  if (!items.length) {
    lista.innerHTML = '';
    pie.hidden = true;
    vacio.hidden = false;
    return;
  }
  vacio.hidden = true;
  pie.hidden = false;
  lista.innerHTML = items.map((i, n) => {
    const p = getProducto(i.id);
    if (!p) return '';
    const clave = claveLinea(i.id, i.texto, i.letra);
    const opciones = LETRAS.map(l => `<option value="${l.id}"${l.id === i.letra ? ' selected' : ''}>${l.nombre}</option>`).join('');
    return `<li class="linea" data-linea="${esc(clave)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p>
        <div class="linea__pers"><label class="sr" for="lt-${n}">Qué dice</label><input type="text" id="lt-${n}" value="${esc(i.texto)}" maxlength="${MAX_TEXTO}" placeholder="Qué tiene que decir" data-linea-texto><label class="sr" for="ll-${n}">Letra</label><select id="ll-${n}" data-linea-letra>${opciones}</select></div>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  const sub = Cart.total();
  const faltan = items.filter(i => !i.texto).length;
  Drawer.panel.querySelector('[data-resumen]').innerHTML = `<div><dt>Regalos</dt><dd>${formatearPrecio(sub)}</dd></div><div><dt>Entrega</dt><dd>La coordinamos por WhatsApp</dd></div><div class="drawer__total"><dt>Total</dt><dd>${formatearPrecio(sub)}</dd></div>${faltan ? `<p class="drawer__aviso">${faltan === 1 ? 'A un regalo' : `A ${faltan} regalos`} le falta el texto: escribilo arriba o lo vemos por WhatsApp.</p>` : ''}`;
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
      const it = Cart.get().find(i => claveLinea(i.id, i.texto, i.letra) === li.dataset.linea);
      if (it) Cart.setQty(li.dataset.linea, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  Drawer.panel.addEventListener('change', e => {
    const li = e.target.closest('[data-linea]');
    if (!li) return;
    if (e.target.matches('[data-linea-texto]')) Cart.setCampo(li.dataset.linea, 'texto', e.target.value);
    if (e.target.matches('[data-linea-letra]')) Cart.setCampo(li.dataset.linea, 'letra', e.target.value);
  });
  Drawer.panel.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-linea-texto]')) e.target.blur(); });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty = 1, { comprar = false, texto = '', letra = 'cursiva' } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty, texto, letra)) { showToast('Este regalo está sin stock por ahora. Escribinos y te avisamos.'); return; }
  const t = limpiarTexto(texto);
  if (comprar) abrirCarrito(QV.el && !QV.el.hidden ? QV.foco : document.activeElement);
  else showToast(t ? `Sumaste ${qty > 1 ? qty + ' x ' : ''}${p.nombre} con «${t}».` : `Sumaste ${p.nombre}. Qué tiene que decir lo escribís en el carrito.`);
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
    const cont = b.closest('.card, .qv__datos') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    const texto = cont.querySelector('[data-qv-texto]')?.value || '';
    const letra = cont.querySelector('input[name="qv-letra"]:checked')?.value || 'cursiva';
    agregar(id, n, { comprar: !!comprar, texto, letra });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const parecidos = Tienda.consultar({ filtros: { ocasion: p.ocasiones?.[0], excluir: p.id }, limite: 3 }).items;
  const foto = p.lienzo
    ? `<div class="lienzo" data-lienzo data-producto="${esc(p.id)}"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000"><span class="lienzo__texto letra--cursiva" data-lienzo-texto>${esc(p.ejemplo)}</span></div>`
    : `<img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000">`;
  const letras = LETRAS.map((l, i) => `<label class="pill pill--letra pill--chica"><input type="radio" name="qv-letra" value="${l.id}"${i === 0 ? ' checked' : ''}><span class="letra--${l.id}">Aa</span><small>${l.nombre}</small></label>`).join('');
  const ocs = (p.ocasiones || []).map(o => ocasionDe(o)?.nombre).filter(Boolean).join(', ');
  return `<div class="qv__grid">
    <div class="qv__foto">${foto}${p.lienzo ? '<p class="qv__foto-nota">Así se vería con tu texto</p>' : ''}</div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)}</p>
      <h2 class="qv__titulo">${esc(p.nombre)}</h2>
      <p class="qv__precio"><span>${formatearPrecio(precioFinal(p))}</span>${badgesHTML(p)}</p>
      <p class="qv__desc">${esc(p.desc)}</p>
      <div class="qv__pers">
        <label class="qv__label" for="qv-texto-${esc(p.id)}">Qué querés que diga</label>
        <div class="campo"><input type="text" id="qv-texto-${esc(p.id)}" data-qv-texto maxlength="${MAX_TEXTO}" placeholder="Por ejemplo: ${esc(p.ejemplo)}" autocomplete="off"><small data-qv-cuenta>0/${MAX_TEXTO}</small></div>
        <div class="pills pills--letras" role="radiogroup" aria-label="Letra">${letras}</div>
      </div>
      <div class="qv__compra">${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button></div>
      <dl class="qv__specs"><div><dt>Medida</dt><dd>${esc(p.medida)}</dd></div><div><dt>Material</dt><dd>${esc(p.material)}</dd></div><div><dt>Se personaliza con</dt><dd>Nombre, fecha o frase corta</dd></div><div><dt>Ideal para</dt><dd>${esc(ocs)}</dd></div></dl>
      <a class="qv__wsp" href="${wspLink(`Hola Detalles & Compañía! Quiero consultar por: ${p.nombre}.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
    </div>
  </div>
  ${parecidos.length ? `<div class="qv__mas"><p class="qv__mas-t">También para regalar</p><ul>${parecidos.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(precioFinal(o))}</span></button></li>`).join('')}</ul></div>` : ''}`;
}

function ldProducto(p) {
  let s = document.getElementById('ld-producto');
  if (!p) { s?.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-producto'; document.head.appendChild(s); }
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.desc, category: catDe(p.cat).nombre,
    image: `https://gokywebs.com/demo/detallescompania/images/${p.img}.webp`, brand: { '@type': 'Brand', name: 'Detalles & Compañía' }, material: p.material,
    offers: { '@type': 'Offer', priceCurrency: 'ARS', price: precioFinal(p), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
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
  const lienzo = QV.cont.querySelector('[data-lienzo]');
  const input = QV.cont.querySelector('[data-qv-texto]');
  const cuenta = QV.cont.querySelector('[data-qv-cuenta]');
  const pintar = () => {
    const letra = QV.cont.querySelector('input[name="qv-letra"]:checked')?.value || 'cursiva';
    if (cuenta && input) cuenta.textContent = `${input.value.length}/${input.maxLength}`;
    if (lienzo) pintarLienzo(lienzo, p.id, input?.value.trim() ? input.value : p.ejemplo, letra);
  };
  input?.addEventListener('input', pintar);
  QV.cont.querySelectorAll('input[name="qv-letra"]').forEach(r => r.addEventListener('change', pintar));
  requestAnimationFrame(() => requestAnimationFrame(() => { QV.el.classList.add('open'); pintar(); }));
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

function initFaq() {
  document.querySelectorAll('.faq details').forEach(d => d.addEventListener('toggle', refrescarST));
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
  const grupos = ['cat', 'ocasion', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), ocasion: OCASIONES.map(o => o.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], ocasion: [], precio: [], q: '', orden: 'destacados', cursor: null };
  const estiloCard = modelo() === '2' ? 'm2' : 'm1';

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
    if (estado.q.trim()) u.searchParams.set('q', estado.q.trim()); else u.searchParams.delete('q');
    if (estado.orden !== 'destacados') u.searchParams.set('orden', estado.orden); else u.searchParams.delete('orden');
    window.history.replaceState(null, '', u);
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + u.search; });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador && document.activeElement !== buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    const oc = !cat && estado.ocasion.length === 1 ? ocasionDe(estado.ocasion[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : oc ? oc.titulo : 'Todos los regalos';
    if (miga) { miga.textContent = cat ? cat.nombre : oc ? oc.nombre : ''; miga.hidden = !cat && !oc; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { if (!b.closest('[data-vacio]')) b.hidden = !activos; });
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
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p, { estilo: estiloCard, acciones: 'completas' })).join(''));
    estado.cursor = r.cursor;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = regalosTxt(total);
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
  const logo = hero.querySelector('.hn__logo, .hb__logo');
  if (logo) tl.from(logo, { scale: 0.9, rotate: -10, opacity: 0, duration: 1.6, clearProps: 'transform,opacity' }, 0);
  const amp = hero.querySelector('.hb__amp');
  if (amp) tl.from(amp, { scale: 1.08, opacity: 0, duration: 1.8, clearProps: 'transform,opacity' }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 34, opacity: 0, duration: 1.2, clearProps: 'transform,opacity' }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.38)
    .from(hero.querySelectorAll('.hb__buscar'), { y: 20, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.46)
    .from(hero.querySelectorAll('.hb__chips li'), { y: 12, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: 'transform,opacity' }, 0.54)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.56);
  const para = hero.querySelectorAll('.hn__para, .hb__para');
  if (para.length) tl.from(para, { opacity: 0, y: 14, duration: 1, clearProps: 'transform,opacity' }, 0.7);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('.marca__amp, .hb__amp').forEach(el => {
    gsap.to(el, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initCuentas();
  initRail();
  initGrilla();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initFaq();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initProbador();
  initIndice();
  initNombres();
  initHeroMotion();
  initParallax();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

