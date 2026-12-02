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

const WSP = '5493513056516';
const WSP_TEXTO = 'Hola KariiSpa! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;
const turnoTexto = servicio => `Hola KariiSpa! Quiero pedir un turno para ${servicio}. Qué días tienen libres?`;

const CATEGORIAS = [
  { id: 'rostro', nombre: 'Rostro', bajada: 'Hidratación, nutrición y firmeza' },
  { id: 'cuerpo', nombre: 'Cuerpo', bajada: 'Masajes, reducción y después de depilarte' },
  { id: 'manos-pies', nombre: 'Manos y pies', bajada: 'Para usar todos los días' },
];

const NECESIDADES = [
  { id: 'hidratar', nombre: 'Hidratar' },
  { id: 'nutrir', nombre: 'Nutrir' },
  { id: 'reafirmar', nombre: 'Reafirmar' },
  { id: 'reducir', nombre: 'Reducir' },
  { id: 'relajar', nombre: 'Relajar' },
  { id: 'calmar', nombre: 'Calmar' },
];

const PRECIOS = [
  { id: 'hasta-20', nombre: 'Hasta $20.000', min: 0, max: 20000 },
  { id: '20-30', nombre: '$20.000 a $30.000', min: 20000, max: 30000 },
  { id: 'mas-30', nombre: 'Más de $30.000', min: 30000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacadas' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const GRUPOS = [
  {
    id: 'rostro', nombre: 'Rostro', foto: 's-rostro', alt: 'Clienta con mascarilla blanca y toalla en el pelo, de perfil',
    servicios: [
      { id: 'limpieza-facial', nombre: 'Limpieza facial', texto: 'Higiene profunda, extracción y mascarilla según tu tipo de piel.' },
      { id: 'tratamientos-faciales', nombre: 'Masajes y tratamientos faciales', texto: 'Masaje de rostro, cuello y escote con productos elegidos para tu piel.' },
      { id: 'mascarillas', nombre: 'Mascarillas', texto: 'Hidratantes, nutritivas o calmantes, solas o al final de otro tratamiento.' },
      { id: 'pestanas', nombre: 'Lifting y permanente de pestañas', texto: 'Curva y tinte para que tus pestañas se vean más largas, sin extensiones.' },
      { id: 'cejas', nombre: 'Laminado de cejas', texto: 'Peina, ordena y fija la forma natural de tus cejas.' },
    ],
  },
  {
    id: 'cuerpo', nombre: 'Cuerpo', foto: 's-cuerpo', alt: 'Masaje de espalda en camilla, con luz cálida',
    servicios: [
      { id: 'masajes-relax', nombre: 'Masajes relax', texto: 'Presión suave y aceites para bajar el ritmo de la semana.' },
      { id: 'descontracturantes', nombre: 'Masajes descontracturantes', texto: 'Espalda, cuello y hombros, donde se acumula la tensión.' },
      { id: 'corporales', nombre: 'Tratamientos corporales', texto: 'Exfoliación, hidratación y cuidado de la piel del cuerpo.' },
      { id: 'reduccion', nombre: 'Reducción, flacidez y celulitis', texto: 'Sesiones para abdomen, piernas y glúteos, con crema para seguir en casa.' },
      { id: 'depilacion', nombre: 'Depilación definitiva', texto: 'Por zonas. Te contamos cuántas sesiones vas a necesitar.' },
    ],
  },
  {
    id: 'pies', nombre: 'Pies y Día Spa', foto: 's-pies', alt: 'Masaje de pies a la luz de una vela',
    servicios: [
      { id: 'pedicura', nombre: 'Pedicura', texto: 'Limado, cutículas y crema para que tus pies queden suaves.' },
      { id: 'dia-spa', nombre: 'Día Spa', texto: 'Una mañana o una tarde para vos: combiná masajes, rostro y pies.' },
    ],
  },
];
const SERVICIOS = GRUPOS.flatMap(g => g.servicios.map(s => ({ ...s, grupo: g.id })));
const servicioDe = id => SERVICIOS.find(s => s.id === id) || null;

const PRODUCTOS = [
  {
    id: 'manteca-corporal', num: 1, nombre: 'Manteca corporal nutritiva', cat: 'cuerpo', para: ['nutrir'], tam: '200 g',
    precio: 29900, descuento: 0, stock: 10, img: 'p-manteca-corporal', destacado: true, va: 'corporales',
    desc: 'Para codos, rodillas y piernas resecas. Se funde con el calor de las manos y deja la piel suave sin sensación pesada.',
    uso: 'Después de la ducha, sobre la piel apenas húmeda, con masajes circulares.',
    claves: ['manteca', 'karite', 'piel seca', 'corporal'],
  },
  {
    id: 'gel-post-depilacion', num: 2, nombre: 'Gel calmante post depilación', cat: 'cuerpo', para: ['calmar'], tam: '150 ml',
    precio: 18500, descuento: 0, stock: 15, img: 'p-gel-post-depilacion', destacado: true, va: 'depilacion',
    desc: 'Fresco y sin grasa: calma la piel después de depilarte y después del sol. Se absorbe enseguida.',
    uso: 'Sobre la zona depilada, en capa fina, las veces que lo necesites.',
    claves: ['aloe', 'depilacion', 'sol', 'gel'],
  },
  {
    id: 'crema-pies', num: 3, nombre: 'Crema para pies con urea', cat: 'manos-pies', para: ['hidratar'], tam: '100 g',
    precio: 16900, descuento: 0, stock: 11, img: 'p-crema-pies', destacado: true, va: 'pedicura',
    desc: 'Para talones y plantas ásperas. Ayuda a mantener los pies suaves entre una pedicura y la siguiente.',
    uso: 'A la noche, con los pies limpios y secos. Si podés, dormí con medias de algodón.',
    claves: ['urea', 'talones', 'pies', 'pedicura'],
  },
  {
    id: 'crema-hidratante-dia', num: 4, nombre: 'Crema hidratante de día', cat: 'rostro', para: ['hidratar'], tam: '50 g',
    precio: 24900, descuento: 0, stock: 14, img: 'p-hidratante-dia', destacado: true, va: 'limpieza-facial',
    desc: 'Textura liviana que se absorbe rápido y deja la piel lista para maquillarte o salir. Para pieles normales a mixtas.',
    uso: 'Por la mañana, sobre la piel limpia, con movimientos hacia arriba.',
    claves: ['dia', 'liviana', 'piel mixta', 'facial'],
  },
  {
    id: 'crema-nutritiva-noche', num: 5, nombre: 'Crema nutritiva de noche', cat: 'rostro', para: ['nutrir'], tam: '50 g',
    precio: 27500, descuento: 0, stock: 9, img: 'p-nutritiva-noche', nuevo: true, destacado: true, va: 'mascarillas',
    desc: 'Más densa que la de día: nutre mientras dormís y amanecés con la piel menos tirante. Ideal para pieles secas.',
    uso: 'A la noche, después de limpiar el rostro. Una cantidad del tamaño de una arveja alcanza.',
    claves: ['noche', 'piel seca', 'facial', 'nutritiva'],
  },
  {
    id: 'serum-reafirmante', num: 6, nombre: 'Sérum reafirmante', cat: 'rostro', para: ['reafirmar'], tam: '30 ml',
    precio: 31900, descuento: 10, stock: 6, img: 'p-serum-reafirmante', destacado: true, va: 'tratamientos-faciales',
    desc: 'Unas gotas antes de la crema para acompañar la firmeza de rostro, cuello y escote.',
    uso: 'Mañana y noche, dos o tres gotas antes de tu crema, de abajo hacia arriba.',
    claves: ['serum', 'firmeza', 'cuello', 'antiage'],
  },
  {
    id: 'crema-reductora', num: 7, nombre: 'Crema reductora y reafirmante', cat: 'cuerpo', para: ['reducir', 'reafirmar'], tam: '250 g',
    precio: 33500, descuento: 0, stock: 8, img: 'p-crema-reductora', destacado: true, va: 'reduccion',
    desc: 'Para masajear abdomen, cola y piernas todos los días y acompañar los tratamientos de reducción, flacidez y celulitis.',
    uso: 'Una o dos veces por día, con masajes firmes de abajo hacia arriba hasta que se absorba.',
    claves: ['celulitis', 'flacidez', 'reductora', 'abdomen'],
  },
  {
    id: 'aceite-masajes', num: 8, nombre: 'Aceite de masajes relax', cat: 'cuerpo', para: ['relajar'], tam: '120 ml',
    precio: 21900, descuento: 0, stock: 12, img: 'p-aceite-masajes', destacado: true, va: 'masajes-relax',
    desc: 'Deslizante y con aroma suave, para un masaje en casa después de un día largo.',
    uso: 'Entibialo entre las manos y aplicalo sobre la piel seca. Para cuerpo, no para rostro.',
    claves: ['aceite', 'masaje', 'relax', 'contracturas'],
  },
  {
    id: 'emulsion-manos', num: 9, nombre: 'Emulsión de manos', cat: 'manos-pies', para: ['hidratar', 'calmar'], tam: '120 ml',
    precio: 15900, descuento: 0, stock: 13, img: 'p-emulsion-manos', destacado: false, va: 'dia-spa',
    desc: 'Se absorbe enseguida y no deja las manos pegajosas. Para tener a mano en el baño o en el escritorio.',
    uso: 'Las veces que quieras, sobre todo después de lavarte las manos.',
    claves: ['manos', 'liviana', 'diaria'],
  },
];

const GUIA = [
  { id: 'hidratar', titulo: 'Hidratar todos los días', texto: 'Piel normal a mixta que se reseca con el frío o el aire acondicionado.', productos: ['crema-hidratante-dia', 'emulsion-manos'], servicio: 'limpieza-facial', para: 'hidratar' },
  { id: 'seca', titulo: 'Piel seca o tirante', texto: 'Se siente áspera al tacto o tira después de lavarte la cara.', productos: ['crema-nutritiva-noche', 'manteca-corporal'], servicio: 'mascarillas', para: 'nutrir' },
  { id: 'firmeza', titulo: 'Firmeza en rostro y cuello', texto: 'Querés acompañar la firmeza del óvalo, el cuello y el escote.', productos: ['serum-reafirmante', 'crema-nutritiva-noche'], servicio: 'tratamientos-faciales', para: 'reafirmar' },
  { id: 'celulitis', titulo: 'Celulitis y flacidez', texto: 'Abdomen, cola o piernas que querés trabajar entre sesión y sesión.', productos: ['crema-reductora'], servicio: 'reduccion', para: 'reducir' },
  { id: 'tension', titulo: 'Contracturas y estrés', texto: 'Cuello y espalda cargados, o ganas de un masaje en casa.', productos: ['aceite-masajes', 'manteca-corporal'], servicio: 'descontracturantes', para: 'relajar' },
  { id: 'depilacion', titulo: 'Después de depilarte', texto: 'Piel sensible, con ardor o enrojecida después de la depilación.', productos: ['gel-post-depilacion'], servicio: 'depilacion', para: 'calmar' },
  { id: 'pies', titulo: 'Pies ásperos', texto: 'Talones secos o plantas duras entre una pedicura y la otra.', productos: ['crema-pies'], servicio: 'pedicura', para: 'hidratar' },
];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const necesidadDe = id => NECESIDADES.find(n => n.id === id) || null;
const paraTexto = p => 'Para ' + (p.para || []).map(id => necesidadDe(id)?.nombre.toLowerCase()).filter(Boolean).join(' y ');
const enRango = (p, id) => {
  const r = PRECIOS.find(x => x.id === id);
  if (!r) return true;
  const v = precioFinal(p);
  return v >= r.min && v < r.max;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, ...(p.para || []).map(id => necesidadDe(id)?.nombre), servicioDe(p.va)?.nombre, ...(p.claves || []),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), para = lista(f.para), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (para.length && !para.some(n => (p.para || []).includes(n))) return false;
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
    const agotado = p => (p.stock > 0 ? 0 : 1);
    switch (orden) {
      case 'precio-asc': return (a, b) => precioFinal(a) - precioFinal(b) || desempate(a, b);
      case 'precio-desc': return (a, b) => precioFinal(b) - precioFinal(a) || desempate(a, b);
      case 'nombre': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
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
  KEY: 'kariispa_cart',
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
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const p = getProducto(i.id);
      if (!p || p.stock <= 0) { changed = true; return false; }
      if (i.qty > p.stock) { i.qty = p.stock; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  bolsa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const paginaCatalogo = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgesHTML(p) {
  const b = [];
  if (p.descuento > 0) b.push(`<span class="badge badge--oferta">-${p.descuento}%</span>`);
  if (p.nuevo) b.push('<span class="badge">Nuevo</span>');
  if (p.stock > 0 && p.stock <= 6) b.push('<span class="badge badge--pocas">Últimas unidades</span>');
  return b.length ? `<div class="card__badges">${b.join('')}</div>` : '';
}

function precioHTML(p, cls = 'card__precio') {
  const f = precioFinal(p);
  return `<p class="${cls}"><span>${formatearPrecio(f)}</span>${p.descuento > 0 ? ` <s>${formatearPrecio(p.precio)}</s>` : ''}</p>`;
}

function stepperHTML(p, cls = 'stepper') {
  return `<div class="${cls}" data-stepper="${esc(p.id)}"><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar uno">${ICO.mas}</button></div>`;
}

function cardHTML(p, { anim = 'subir', tag = 'li', revelar = true, acciones = 'simple' } = {}) {
  const estilo = modelo() === '2' ? 'etiqueta' : 'foto';
  const reveal = !revelar ? '' : anim === 'der'
    ? ' data-animate="der" style="opacity:0;transform:translateX(40px)"'
    : ' data-animate="subir" style="opacity:0;transform:translateY(32px)"';
  const agotado = p.stock <= 0;
  const add = `<button type="button" class="prod-add" data-add="${esc(p.id)}"${agotado ? ' disabled' : ''} aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.bolsa}</span><span class="prod-add__txt">${agotado ? 'Sin stock' : 'Agregar al carrito'}</span></button>`;
  const completas = acciones === 'completas' && estilo === 'etiqueta'
    ? `<div class="prod-actions">${stepperHTML(p)}${add}</div><button type="button" class="prod-comprar" data-comprar="${esc(p.id)}"${agotado ? ' disabled' : ''}>Comprar ahora</button>`
    : `<div class="prod-actions">${add}</div>`;
  const foto = `<button type="button" class="card__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}, ${esc(p.tam)}" width="560" height="560" decoding="async"></button>`;
  if (estilo === 'etiqueta') {
    return `<${tag} class="card card--etiqueta"${reveal}>${foto}${badgesHTML(p)}<div class="card__info"><p class="card__para">${esc(paraTexto(p))}</p><h3 class="card__nombre"><button type="button" data-quick="${esc(p.id)}">${esc(p.nombre)}</button></h3><div class="card__linea"><span class="card__tam">${esc(p.tam)}</span>${precioHTML(p)}</div>${completas}</div></${tag}>`;
  }
  return `<${tag} class="card card--foto"${reveal}>${foto}${badgesHTML(p)}<div class="card__info"><p class="card__meta">${esc(catDe(p.cat).nombre)} · ${esc(p.tam)}</p><h3 class="card__nombre">${esc(p.nombre)}</h3>${precioHTML(p)}${completas}</div></${tag}>`;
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
  const desktopMq = window.matchMedia('(min-width: 1001px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a')?.focus();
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 1001px)');
    let t = 0;
    const abrir = () => { clearTimeout(t); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
    const cerrar = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
    wrap.addEventListener('mouseenter', () => { if (hover.matches) abrir(); });
    wrap.addEventListener('mouseleave', () => { if (hover.matches) { clearTimeout(t); t = setTimeout(cerrar, 140); } });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) cerrar(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { cerrar(); btn.focus(); } });
    const cat = new URLSearchParams(location.search).get('cat');
    if (document.body.dataset.pagina === 'catalogo' && cat) panel.querySelector(`a[data-cat="${window.CSS.escape(cat)}"]`)?.setAttribute('aria-current', 'page');
  });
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
  const prev = rail.querySelector('[data-rail-prev]');
  const next = rail.querySelector('[data-rail-next]');
  const { items } = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  track.innerHTML = items.map(p => `<li class="rail__item" data-animate="der" style="opacity:0;transform:translateX(40px)">${cardHTML(p, { tag: 'article', revelar: false })}</li>`).join('');
  initRailDrag(vp);
  const paso = () => (track.querySelector('.rail__item')?.getBoundingClientRect().width || 300) + 18;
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

function initHomeGrid() {
  const grid = document.querySelector('[data-home-grid]');
  if (!grid) return;
  const { items } = Tienda.consultar({ filtros: { destacado: true }, limite: 8 });
  grid.innerHTML = items.map(p => cardHTML(p)).join('');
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
  const lineas = items.map(i => { const p = getProducto(i.id); return p ? `- ${i.qty} x ${p.nombre} (${p.tam}): ${formatearPrecio(precioFinal(p) * i.qty)}` : ''; }).filter(Boolean);
  return wspLink(`Hola KariiSpa! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`);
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
  lista.innerHTML = items.map(i => {
    const p = getProducto(i.id);
    if (!p) return '';
    return `<li class="linea" data-linea="${esc(p.id)}">
      <img src="${imgChica(p)}" alt="" width="72" height="72">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p><p class="linea__meta">${esc(p.tam)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar uno">${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar uno"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
  Drawer.panel.querySelector('[data-total]').textContent = formatearPrecio(Cart.total());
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
      const it = Cart.get().find(i => i.id === li.dataset.linea);
      if (it) Cart.setQty(it.id, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); if (!Drawer.el.hidden) renderCarrito(); });
  updateCartBadge();
}

function agregar(id, qty = 1, { comprar = false } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (!Cart.add(p, qty)) { showToast('Esta crema no tiene stock por ahora. Consultanos por WhatsApp.'); return; }
  if (comprar) abrirCarrito(QV.el && !QV.el.hidden ? QV.foco : document.activeElement);
  else showToast(`Sumaste ${qty > 1 ? qty + ' x ' : ''}${p.nombre} al carrito.`);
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
    const cont = b.closest('.card, .qv__compra, .guia__prod') || document;
    const n = parseInt(cont.querySelector(`[data-stepper="${window.CSS.escape(id)}"] .stepper__n`)?.textContent, 10) || 1;
    agregar(id, n, { comprar: !!comprar });
    cont.querySelectorAll('.stepper__n').forEach(x => { x.textContent = '1'; });
  });
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const s = servicioDe(p.va);
  const parecidos = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const relleno = parecidos.length < 3 ? Tienda.consultar({ filtros: { para: p.para, excluir: [p.id, ...parecidos.map(x => x.id)] }, limite: 3 - parecidos.length }).items : [];
  const otros = [...parecidos, ...relleno];
  return `<div class="qv__grid">
    <div class="qv__foto"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}, ${esc(p.tam)}" width="1000" height="1000">${badgesHTML(p)}</div>
    <div class="qv__datos">
      <p class="qv__meta">${esc(catDe(p.cat).nombre)} · ${esc(p.tam)} · ${esc(paraTexto(p))}</p>
      <h2 class="qv__titulo" id="qv-titulo">${esc(p.nombre)}</h2>
      ${precioHTML(p, 'qv__precio')}
      <p class="qv__desc">${esc(p.desc)}</p>
      <p class="qv__uso"><strong>Cómo se usa.</strong> ${esc(p.uso)}</p>
      ${s ? `<p class="qv__cabina">Va con el tratamiento de <strong>${esc(s.nombre.toLowerCase())}</strong>. <a href="${wspLink(turnoTexto(s.nombre.toLowerCase()))}" target="_blank" rel="noopener">Pedir turno</a></p>` : ''}
      <div class="qv__compra">
        ${p.stock > 0 ? `${stepperHTML(p)}<button type="button" class="btn btn--cta" data-add="${esc(p.id)}">Agregar al carrito</button><button type="button" class="btn btn--linea" data-comprar="${esc(p.id)}">Comprar ahora</button>` : '<p class="qv__sin">Sin stock por ahora.</p>'}
      </div>
      <a class="qv__wsp" href="${wspLink(`Hola KariiSpa! Quiero consultar por ${p.nombre} (${p.tam}).`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por WhatsApp</span></a>
      <p class="qv__stock">${p.stock > 0 ? `${p.stock} unidades disponibles` : ''}</p>
    </div>
  </div>
  ${otros.length ? `<div class="qv__mas"><p class="qv__mas-t">También te puede interesar</p><ul>${otros.map(o => `<li><button type="button" data-quick="${esc(o.id)}"><img src="${imgChica(o)}" alt="" width="96" height="96"><span>${esc(o.nombre)}</span><span class="qv__mas-p">${formatearPrecio(precioFinal(o))}</span></button></li>`).join('')}</ul></div>` : ''}`;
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
  requestAnimationFrame(() => requestAnimationFrame(() => QV.el.classList.add('open')));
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
  const grupos = ['cat', 'para', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), para: NECESIDADES.map(n => n.id), precio: PRECIOS.map(x => x.id) };
  const estado = { cat: [], para: [], precio: [], q: '', orden: 'destacados', cursor: null, mostrados: 0 };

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
    estado.q.trim() ? u.searchParams.set('q', estado.q.trim()) : u.searchParams.delete('q');
    estado.orden !== 'destacados' ? u.searchParams.set('orden', estado.orden) : u.searchParams.delete('orden');
    window.history.replaceState(null, '', u);
    document.querySelectorAll('.gw-modelos__btn:not([aria-current])').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + u.search; });
  };
  const syncControles = () => {
    raiz.querySelectorAll('input[data-f]').forEach(i => { i.checked = estado[i.dataset.f].includes(i.value); });
    if (buscador) buscador.value = estado.q;
    if (orden) orden.value = estado.orden;
    const cat = estado.cat.length === 1 ? catDe(estado.cat[0]) : null;
    if (titulo) titulo.textContent = cat ? `Cremas para ${cat.nombre.toLowerCase()}` : 'Todas las cremas';
    if (miga) { miga.textContent = cat ? cat.nombre : ''; miga.hidden = !cat; }
    const activos = grupos.reduce((n, g) => n + estado[g].length, 0) + (estado.q.trim() ? 1 : 0);
    limpiar.forEach(b => { b.hidden = !activos; });
    if (filtrosBtn) filtrosBtn.querySelector('[data-activos]').textContent = activos ? `(${activos})` : '';
    raiz.querySelectorAll('[data-cuenta]').forEach(el => {
      const [g, v] = el.dataset.cuenta.split(':');
      const f = filtros();
      f[g] = [v];
      el.textContent = Tienda.contar(f);
    });
  };
  const pintar = (reiniciar = true) => {
    const f = filtros();
    if (reiniciar) { estado.cursor = null; estado.mostrados = 0; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: f, orden: estado.orden, cursor: estado.cursor, limite: POR_PAGINA });
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p, { acciones: 'completas' })).join(''));
    estado.cursor = r.cursor;
    estado.mostrados += r.items.length;
    const total = Tienda.contar(f);
    if (contador) contador.textContent = total === 1 ? '1 crema' : `${total} cremas`;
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
  limpiar.forEach(b => b.addEventListener('click', () => { grupos.forEach(g => { estado[g] = []; }); estado.q = ''; cambiar(); buscador?.focus(); }));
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

function initGuia() {
  const raiz = document.querySelector('[data-guia]');
  if (!raiz) return;
  const opciones = raiz.querySelectorAll('[data-guia-op]');
  const res = raiz.querySelector('[data-guia-res]');
  const pintar = (id, revelar) => {
    const g = GUIA.find(x => x.id === id) || GUIA[0];
    const s = servicioDe(g.servicio);
    const prods = g.productos.map(getProducto).filter(Boolean);
    opciones.forEach(o => o.setAttribute('aria-pressed', String(o.dataset.guiaOp === g.id)));
    res.innerHTML = `<p class="guia__para">Para ${esc(g.titulo.toLowerCase())}</p>
      <p class="guia__texto">${esc(g.texto)}</p>
      <ul class="guia__prods">${prods.map(p => `<li class="guia__prod">
        <button type="button" class="guia__foto" data-quick="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="" width="560" height="560"></button>
        <div><p class="guia__nombre">${esc(p.nombre)}</p><p class="guia__det">${esc(p.tam)} · ${formatearPrecio(precioFinal(p))}</p>
        <button type="button" class="btn btn--cta btn--chico" data-add="${esc(p.id)}">Agregar al carrito</button></div></li>`).join('')}</ul>
      ${s ? `<div class="guia__cabina"><p><span>En la cabina</span>${esc(s.nombre)}</p><a class="btn btn--linea btn--chico" href="${wspLink(turnoTexto(s.nombre.toLowerCase()))}" target="_blank" rel="noopener">Pedir turno</a></div>` : ''}
      <a class="guia__todas" href="${paginaCatalogo()}?para=${esc(g.para)}">Ver todas las cremas para ${esc(necesidadDe(g.para)?.nombre.toLowerCase())} ${ICO.flecha}</a>`;
    if (revelar && !reduceMotion) {
      res.classList.remove('guia__res--entra');
      void res.offsetWidth;
      res.classList.add('guia__res--entra');
    }
    refrescarST();
  };
  opciones.forEach(o => o.addEventListener('click', () => pintar(o.dataset.guiaOp, true)));
  pintar(GUIA[0].id, false);
}

function initTabs() {
  document.querySelectorAll('[data-tabs]').forEach(cont => {
    const tabs = [...cont.querySelectorAll('[role="tab"]')];
    const activar = (tab, foco = false) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      cont.querySelectorAll('[data-tab-foto]').forEach(f => { f.hidden = f.dataset.tabFoto !== tab.dataset.tab; });
      if (foco) tab.focus();
      revelarNuevos(cont);
      refrescarST();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activar(t));
      t.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); activar(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });
}

function initMapa() {
  const el = document.getElementById('mapa');
  if (!el || typeof L === 'undefined') return;
  const pos = [-31.4081587, -64.1654729];
  const mapa = L.map(el, { scrollWheelZoom: false, zoomControl: false, attributionControl: true }).setView(pos, 16);
  mapa.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(mapa);
  const icono = L.divIcon({ className: 'mapa-pin', html: '<span></span>', iconSize: [34, 34], iconAnchor: [17, 17] });
  L.marker(pos, { icon: icono, title: 'KariiSpa, Roma 671 PB A' }).addTo(mapa);
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 16, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { y: 32, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.2)
    .from(hero.querySelectorAll('.hero-kicker, .hero-lead'), { y: 22, opacity: 0, duration: 1, stagger: 0.1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55);
  const piezas = hero.querySelectorAll('.pieza');
  if (piezas.length) {
    tl.from(hero.querySelector('.mostrador__estante'), { scaleX: 0, duration: 1.2, transformOrigin: '50% 50%', clearProps: 'transform' }, 0.25)
      .from(piezas, { y: 46, opacity: 0, duration: 1.1, stagger: { each: 0.09, from: 'center' }, clearProps: 'transform,opacity' }, 0.35);
  }
  tl.from(hero.querySelectorAll('.sello, .hero-ficha'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.65);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function iniciar() {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
  initHomeGrid();
  initRail();
  initCatalogo();
  initGuia();
  initReveals();
  initTabs();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initCarrito();
  initAcciones();
  initQuickView();
  initFloats();
  initMapa();
  initHeroMotion();
  initParallax();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}
