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

const WSP = '5493434157559';
const WSP_TEXTO = 'Hola Silvina! Vi la web de Bellas y Radiantes y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'piel', nombre: 'Cuidado de la piel', corto: 'Piel', bajada: 'Limpieza, tratamiento e hidratación' },
  { id: 'maquillaje', nombre: 'Maquillaje', corto: 'Maquillaje', bajada: 'Rostro, ojos y labios' },
  { id: 'cuerpo', nombre: 'Manos, labios y cuerpo', corto: 'Manos y labios', bajada: 'Sets para mimarte o regalar' },
  { id: 'fragancias', nombre: 'Fragancias', corto: 'Fragancias', bajada: 'Eau de parfum para ella' },
];

const NECESIDADES = [
  { id: 'seca', nombre: 'Piel normal a seca' },
  { id: 'grasa', nombre: 'Piel mixta a grasa' },
  { id: 'firmeza', nombre: 'Líneas y firmeza' },
  { id: 'imperfecciones', nombre: 'Imperfecciones' },
  { id: 'ojos', nombre: 'Ojos' },
  { id: 'labios', nombre: 'Labios' },
  { id: 'diario', nombre: 'Maquillaje de todos los días' },
  { id: 'regalo', nombre: 'Para regalar' },
];

const PRECIOS = [
  { id: 'hasta20', nombre: 'Hasta $20.000', min: 0, max: 20000 },
  { id: '20a40', nombre: '$20.000 a $40.000', min: 20000, max: 40000 },
  { id: 'mas40', nombre: 'Más de $40.000', min: 40000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const TONOS = {
  'Muy claro': '#EBCDB9', 'Claro a medio': '#D9AE91', 'Medio a oscuro': '#A97A5C',
  'Marfil': '#EED8C4', 'Beige': '#DDB896', 'Canela': '#B98A66',
  'Rosa suave': '#E3A7AE', 'Durazno': '#E2A182', 'Malva': '#B88594',
  'Champán': '#E6CFB2', 'Bronce': '#B4825A', 'Ciruela': '#7E4B5E',
  'Nude rosado': '#C99088', 'Rosa viejo': '#B46C7A', 'Frambuesa': '#8C3552',
  'Negro': '#2B1C24',
};

const PRODUCTOS = [
  { id: 'set-milagroso', num: 1, nombre: 'Set Milagroso TimeWise 3D', linea: 'TimeWise', cat: 'piel', nec: ['seca', 'grasa', 'firmeza'], precio: 98500, stock: 4, varTipo: 'Tipo de piel', variantes: ['Normal a seca', 'Mixta a grasa'], formato: 'Set de rutina facial', desc: 'Rutina de cuidado facial en pasos: limpieza, crema de día con protección solar y crema de noche. Se elige según tu tipo de piel, y Silvina te ayuda a decidir cuál va con vos.', alt: 'Frasco dosificador blanco y pote de crema sobre un pedestal, contra un fondo rosa con una planta' },
  { id: 'serum-volu-firm', num: 2, nombre: 'Sérum TimeWise Repair Volu-Firm', linea: 'TimeWise Repair', cat: 'piel', nec: ['firmeza'], precio: 64900, stock: 3, varTipo: 'Presentación', variantes: ['Frasco con gotero'], formato: 'Sérum facial', desc: 'Sérum de la línea TimeWise Repair, pensado para pieles maduras que buscan más firmeza. Se aplica antes de la crema, a la mañana y a la noche.', alt: 'Frasco gotero de vidrio ámbar apoyado en la palma de una mano, sobre fondo rosa' },
  { id: 'clear-proof', num: 3, nombre: 'Gel limpiador Clear Proof', linea: 'Clear Proof', cat: 'piel', nec: ['imperfecciones', 'grasa'], precio: 27500, stock: 7, varTipo: 'Presentación', variantes: ['Pomo'], formato: 'Gel de limpieza', desc: 'Gel de limpieza de la línea Clear Proof, para pieles con tendencia a imperfecciones. Se usa a la mañana y a la noche, con agua tibia.', alt: 'Pomo blanco de gel limpiador parado sobre fondo rosa' },
  { id: 'gel-botanical', num: 4, nombre: 'Gel de limpieza Botanical Effects', linea: 'Botanical Effects', cat: 'piel', nec: ['grasa', 'seca', 'imperfecciones'], precio: 21900, stock: 9, varTipo: 'Presentación', variantes: ['Pomo'], formato: 'Gel de limpieza', desc: 'Limpiador suave de la línea Botanical Effects, para empezar una rutina simple de todos los días.', alt: 'Mano sosteniendo un pomo blanco de gel limpiador contra un fondo rosa' },
  { id: 'agua-micelar', num: 5, nombre: 'Agua micelar', linea: 'Mary Kay', cat: 'piel', nec: ['seca', 'grasa', 'imperfecciones', 'ojos'], precio: 23500, stock: 8, nuevo: true, varTipo: 'Presentación', variantes: ['Frasco'], formato: 'Limpieza sin enjuague', desc: 'Limpia y desmaquilla en un solo paso, sin enjuague. Se aplica con un algodón sobre el rostro y los ojos.', alt: 'Mujer de pelo rizado sosteniendo un frasco de agua micelar, sobre fondo rosa' },
  { id: 'parches-ojos', num: 6, nombre: 'Parches de hidrogel para ojos', linea: 'Mary Kay', cat: 'piel', nec: ['ojos', 'firmeza', 'seca'], precio: 26500, stock: 6, varTipo: 'Presentación', variantes: ['Caja'], formato: 'Parches para el contorno de ojos', desc: 'Parches de hidrogel para el contorno de ojos. Se dejan unos minutos sobre la piel limpia, ideales antes de maquillarte.', alt: 'Dos parches blancos para ojos y una rama de flores pequeñas sobre fondo rosa' },
  { id: 'desmaquillante-ojos', num: 7, nombre: 'Desmaquillante de ojos Oil-Free', linea: 'Mary Kay', cat: 'piel', nec: ['ojos'], precio: 18900, stock: 10, varTipo: 'Presentación', variantes: ['Frasco'], formato: 'Desmaquillante bifásico', desc: 'Saca el maquillaje de ojos, incluso la máscara, sin dejar sensación grasosa. Se agita antes de usar y se aplica con un algodón.', alt: 'Manos volcando desmaquillante sobre un disco de algodón, con fondo blanco y rosa' },
  { id: 'cc-cream', num: 8, nombre: 'CC Cream con protección solar', linea: 'Mary Kay', cat: 'maquillaje', nec: ['diario'], precio: 31500, stock: 6, varTipo: 'Tono', variantes: ['Muy claro', 'Claro a medio', 'Medio a oscuro'], formato: 'Crema con color', desc: 'Cubre, unifica el tono e hidrata en un solo paso, con protección solar. Para un maquillaje liviano de todos los días.', alt: 'Frasco de base, corrector y polvo compacto ordenados sobre fondo durazno' },
  { id: 'polvo-compacto', num: 9, nombre: 'Polvo compacto mineral', linea: 'Mary Kay', cat: 'maquillaje', nec: ['diario', 'grasa'], precio: 24900, stock: 5, varTipo: 'Tono', variantes: ['Marfil', 'Beige', 'Canela'], formato: 'Polvo compacto con espejo', desc: 'Sella el maquillaje y saca el brillo de la zona T. Se lleva en la cartera para retocar durante el día.', alt: 'Polvo compacto abierto con su espejo, sobre fondo rosa' },
  { id: 'rubor', num: 10, nombre: 'Rubor Chromafusion', linea: 'Chromafusion', cat: 'maquillaje', nec: ['diario'], precio: 19900, stock: 8, varTipo: 'Tono', variantes: ['Rosa suave', 'Durazno', 'Malva'], formato: 'Rubor en polvo', desc: 'Rubor en polvo para darle color a las mejillas. Se aplica con pincel, de a poco, hasta lograr el tono que buscás.', alt: 'Perlas de polvo iluminador y un pincel de maquillaje sobre fondo lila' },
  { id: 'sombras', num: 11, nombre: 'Sombras Chromafusion', linea: 'Chromafusion', cat: 'maquillaje', nec: ['ojos', 'diario'], precio: 14900, stock: 12, varTipo: 'Tono', variantes: ['Champán', 'Bronce', 'Ciruela'], formato: 'Sombra individual', desc: 'Sombras individuales para armar tu propia paleta. Se combinan entre sí, del tono más claro al más profundo.', alt: 'Nueve sombras de ojos en tonos champán, rosa y bronce sobre fondo lila' },
  { id: 'labial-gel', num: 12, nombre: 'Labial Gel Semi-Mate', linea: 'Mary Kay', cat: 'maquillaje', nec: ['labios', 'diario'], precio: 21500, stock: 9, varTipo: 'Tono', variantes: ['Nude rosado', 'Rosa viejo', 'Frambuesa'], formato: 'Labial en barra', desc: 'Labial de acabado semi-mate y color parejo. Va bien solo o con el set Satin Lips antes, para labios suaves.', alt: 'Delineador de labios y dos labiales en tonos rosa sobre fondo rosa' },
  { id: 'mascara-lash', num: 13, nombre: 'Máscara de pestañas Lash Love', linea: 'Lash Love', cat: 'maquillaje', nec: ['ojos', 'diario'], precio: 22900, stock: 2, varTipo: 'Tono', variantes: ['Negro'], formato: 'Máscara de pestañas', desc: 'Máscara para pestañas con más volumen y definición. Se aplica desde la raíz hacia las puntas, en una o dos capas.', alt: 'Cepillo de máscara de pestañas apoyado sobre fondo rosa' },
  { id: 'pinceles', num: 14, nombre: 'Set de pinceles esenciales', linea: 'Mary Kay', cat: 'maquillaje', nec: ['diario', 'regalo'], precio: 41500, stock: 4, varTipo: 'Presentación', variantes: ['Set'], formato: 'Set de pinceles', desc: 'Los pinceles básicos para polvo, rubor y sombras. Con un buen pincel el maquillaje rinde más y queda más parejo.', alt: 'Mano sosteniendo tres pinceles de maquillaje rosa y dorado sobre fondo rosa' },
  { id: 'satin-hands', num: 15, nombre: 'Set Satin Hands', linea: 'Satin Hands', cat: 'cuerpo', nec: ['regalo'], precio: 45900, stock: 5, varTipo: 'Fragancia', variantes: ['Sin fragancia', 'Con fragancia'], formato: 'Set para manos', desc: 'Set de cuidado para manos: exfoliante, suavizante y crema. Manos suaves en un par de minutos, y un regalo que siempre queda bien.', alt: 'Manos sacando crema de un pomo blanco, sobre fondo rosa' },
  { id: 'satin-lips', num: 16, nombre: 'Set Satin Lips', linea: 'Satin Lips', cat: 'cuerpo', nec: ['labios', 'regalo'], precio: 29900, stock: 3, nuevo: true, varTipo: 'Presentación', variantes: ['Set'], formato: 'Exfoliante y bálsamo', desc: 'Exfoliante y bálsamo para labios: primero exfoliás con suavidad y después hidratás. Ideal antes del labial.', alt: 'Mujer mostrando un pote pequeño de bálsamo rosa para labios' },
  { id: 'fragancia-floral', num: 17, nombre: 'Fragancia floral para ella', linea: 'Mary Kay', cat: 'fragancias', nec: ['regalo'], precio: 58900, stock: 3, varTipo: 'Presentación', variantes: ['Eau de parfum'], formato: 'Eau de parfum', desc: 'Fragancia femenina de salida floral y fresca. Escribile a Silvina para conocer las fragancias del catálogo del mes.', alt: 'Dos frascos de perfume rosa con atomizador, sobre fondo blanco' },
  { id: 'fragancia-ambar', num: 18, nombre: 'Fragancia ambarada para ella', linea: 'Mary Kay', cat: 'fragancias', nec: ['regalo'], precio: 62500, stock: 2, varTipo: 'Presentación', variantes: ['Eau de parfum'], formato: 'Eau de parfum', desc: 'Fragancia femenina cálida, con fondo ambarado. Para la noche o para regalar. Pedile a Silvina las opciones disponibles.', alt: 'Frasco de perfume ámbar con tapa metálica apoyado sobre fondo rosa' },
];

const GUIA = [
  { id: 'seca', nombre: 'Piel normal a seca', titulo: 'Para piel normal a seca', tip: 'Limpieza suave, crema de día con protección y crema de noche. La versión del set para piel normal a seca es la que más se ajusta.', ids: ['set-milagroso', 'agua-micelar', 'parches-ojos'], tono: '#D8A693' },
  { id: 'grasa', nombre: 'Piel mixta a grasa', titulo: 'Para piel mixta a grasa', tip: 'Un limpiador en gel a la mañana y a la noche, y la versión del set para piel mixta a grasa, que se siente más liviana.', ids: ['set-milagroso', 'gel-botanical', 'polvo-compacto'], tono: '#C98192' },
  { id: 'firmeza', nombre: 'Líneas y firmeza', titulo: 'Para líneas y firmeza', tip: 'Sumá un sérum antes de la crema y cuidá el contorno de ojos. La constancia hace más que cualquier producto suelto.', ids: ['serum-volu-firm', 'set-milagroso', 'parches-ojos'], tono: '#A7839A' },
  { id: 'imperfecciones', nombre: 'Imperfecciones', titulo: 'Para piel con imperfecciones', tip: 'Limpieza constante, sin frotar, y desmaquillarse siempre antes de dormir. Silvina te dice cómo seguir según tu piel.', ids: ['clear-proof', 'agua-micelar', 'gel-botanical'], tono: '#B98A6E' },
  { id: 'diario', nombre: 'Maquillaje de todos los días', titulo: 'Para el maquillaje de todos los días', tip: 'Una crema con color, máscara y un labial que te guste: en cinco minutos estás lista para salir.', ids: ['cc-cream', 'mascara-lash', 'labial-gel'], tono: '#8C3552' },
  { id: 'regalo', nombre: 'Un regalo', titulo: 'Para regalar', tip: 'Los sets de manos y labios y las fragancias son una apuesta segura. Avisale a Silvina que es para regalo cuando mandes el pedido.', ids: ['satin-hands', 'satin-lips', 'fragancia-floral'], tono: '#C9A27E' },
];

const RAIL = ['set-milagroso', 'cc-cream', 'labial-gel', 'satin-hands', 'parches-ojos', 'rubor', 'agua-micelar', 'fragancia-ambar'];
const PREVIA = ['set-milagroso', 'labial-gel', 'cc-cream', 'parches-ojos', 'satin-hands', 'sombras', 'agua-micelar', 'fragancia-floral'];

PRODUCTOS.forEach(p => { p.img = `p-${p.id}`; });

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const necDe = id => NECESIDADES.find(n => n.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const tieneTonos = p => p.varTipo === 'Tono' && p.variantes.every(v => TONOS[v]);
const varTexto = p => {
  if (p.variantes.length < 2) return p.formato;
  return `${p.variantes.length} ${p.varTipo === 'Tono' ? 'tonos' : p.varTipo === 'Tipo de piel' ? 'tipos de piel' : 'opciones'}`;
};

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.linea, catDe(p.cat).nombre, p.cat, p.formato, p.desc, p.varTipo, ...(p.variantes || []),
    ...(p.nec || []).map(a => necDe(a)?.nombre || a),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), nec = lista(f.nec), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (nec.length && !nec.some(a => (p.nec || []).includes(a))) return false;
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
  KEY: 'bellasyradiantes_cart',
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
  if (p.stock <= 3) return '<span class="ficha__etiqueta ficha__etiqueta--pocas">Quedan pocos</span>';
  if (p.nuevo) return '<span class="ficha__etiqueta">Nuevo</span>';
  return '';
}

function puntosHTML(p) {
  if (!tieneTonos(p)) return '';
  return `<span class="puntos" aria-hidden="true">${p.variantes.map(v => `<i style="--t:${TONOS[v]}"></i>`).join('')}</span>`;
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', clase = '' } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(32px)', der: 'opacity:0;transform:translateX(44px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(p.linea)}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="ficha__var">${puntosHTML(p)}<span>${esc(varTexto(p))}</span></p>
      <div class="ficha__compra">
        <p class="ficha__precio">${formatearPrecio(precioFinal(p))}</p>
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
  document.querySelectorAll('[data-cuenta-nec]').forEach(el => {
    const n = Tienda.contar({ nec: [el.dataset.cuentaNec] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'producto', 'productos');
  });
  document.querySelectorAll('[data-cuenta-total]').forEach(el => { el.textContent = String(Tienda.contar({})); });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initRailProductos() {
  document.querySelectorAll('[data-rail-productos]').forEach(track => {
    track.innerHTML = porIds(RAIL).map(p => cardHTML(p, { anim: 'der' })).join('');
  });
}

function initPrevia() {
  const cont = document.querySelector('[data-previa]');
  if (!cont) return;
  cont.insertAdjacentHTML('afterbegin', porIds(PREVIA).map(p => cardHTML(p)).join(''));
}

function guiaHTML(g) {
  const prods = porIds(g.ids);
  const filas = prods.map(p => `<li><button type="button" class="mini" data-qv="${esc(p.id)}"><span class="mini__foto"><img src="images/${esc(p.img)}.webp" alt="" width="960" height="1200"></span><span class="mini__txt"><span class="mini__nombre">${esc(p.nombre)}</span><span class="mini__linea">${esc(p.formato)}</span></span><span class="mini__precio">${formatearPrecio(precioFinal(p))}</span>${ICO.flecha}</button></li>`).join('');
  return `<p class="guia__eyebrow">Sugerencia de Silvina</p>
    <p class="guia__titulo">${esc(g.titulo)}</p>
    <p class="guia__tip">${esc(g.tip)}</p>
    <ul class="guia__lista">${filas}</ul>
    <div class="guia__acc">
      <a class="btn btn--cta" href="${catalogoUrl()}?nec=${esc(g.id === 'regalo' ? 'regalo' : g.id)}">Ver productos para ${esc(g.nombre.toLowerCase())}</a>
      <a class="btn btn--linea" href="${wspLink(`Hola Silvina! Busco productos para ${g.nombre.toLowerCase()}. Me ayudás a elegir?`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar a Silvina</span></a>
    </div>`;
}

function initGuia() {
  const raiz = document.querySelector('[data-guia]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[data-guia-tab]')];
  const panel = raiz.querySelector('[data-guia-panel]');
  if (!tabs.length || !panel) return;
  const elegir = (id, foco = false) => {
    const g = GUIA.find(x => x.id === id) || GUIA[0];
    tabs.forEach(t => {
      const activo = t.dataset.guiaTab === g.id;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
      if (activo) { panel.setAttribute('aria-labelledby', t.id); if (foco) t.focus(); }
    });
    raiz.style.setProperty('--guia-tono', g.tono);
    panel.classList.remove('cambio');
    panel.innerHTML = guiaHTML(g);
    if (!reduceMotion) { void panel.offsetWidth; panel.classList.add('cambio'); }
    refrescarST();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => elegir(t.dataset.guiaTab));
    t.addEventListener('keydown', e => {
      const hor = raiz.dataset.guia === 'h';
      const sig = hor ? ['ArrowRight'] : ['ArrowDown', 'ArrowRight'];
      const ant = hor ? ['ArrowLeft'] : ['ArrowUp', 'ArrowLeft'];
      let k = null;
      if (sig.includes(e.key)) k = (i + 1) % tabs.length;
      else if (ant.includes(e.key)) k = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') k = 0;
      else if (e.key === 'End') k = tabs.length - 1;
      if (k === null) return;
      e.preventDefault();
      elegir(tabs[k].dataset.guiaTab, true);
    });
  });
  elegir(tabs[0].dataset.guiaTab);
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
    const v = p.variantes.length > 1 ? ` (${p.varTipo.toLowerCase()}: ${i.v})` : '';
    return `- ${i.qty} x ${p.nombre}${v}: ${formatearPrecio(precioFinal(p) * i.qty)}`;
  });
  return `Hola Silvina! Quiero hacer este pedido en Bellas y Radiantes:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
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
    const v = p.variantes.length > 1 ? `${esc(p.varTipo)}: ${esc(i.v)} · ` : '';
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="960" height="1200">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${v}${formatearPrecio(precioFinal(p))}</p>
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
  if (p.stock <= 0) { showToast('Ese producto no está disponible por ahora. Preguntale a Silvina por WhatsApp.'); return; }
  const variante = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), variante);
  const det = p.variantes.length > 1 ? ` (${variante})` : '';
  if (!n) showToast(`Ya tenés las ${p.stock} unidades disponibles en el carrito.`);
  else if (!comprar) showToast(`${p.nombre}${det} quedó en tu carrito.`);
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
  const necs = (p.nec || []).map(a => necDe(a)?.nombre).filter(Boolean);
  const datos = [
    ['Línea', p.linea],
    ['Formato', p.formato],
    ['Ideal para', necs.join(' · ') || 'Todo tipo de piel'],
    ['Disponibilidad', p.stock <= 3 ? `Quedan ${p.stock}` : `${p.stock} unidades`],
  ];
  const conTono = tieneTonos(p);
  const chips = p.variantes.map((v, i) => `<label class="var-chip${conTono ? ' var-chip--tono' : ''}"><input type="radio" name="qv-var" value="${esc(v)}"${i === 0 ? ' checked' : ''}><span>${conTono ? `<i style="--t:${TONOS[v]}"></i>` : ''}${esc(v)}</span></label>`).join('');
  const vars = p.variantes.length > 1 ? `<fieldset class="qv__vars"><legend>Elegí ${esc(p.varTipo.toLowerCase())}</legend><div class="qv__chips">${chips}</div></fieldset>` : '';
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200"><p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)} · ${esc(p.linea)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio">${formatearPrecio(precioFinal(p))}</p>
    ${vars}
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola Silvina! Quiero consultar por «${p.nombre}».`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar a Silvina por este producto</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También en ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="960" height="1200"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}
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
  const grupos = ['cat', 'nec', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), nec: NECESIDADES.map(a => a.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], nec: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const nec = !cat && estado.nec.length === 1 ? necDe(estado.nec[0]) : null;
    if (titulo) titulo.textContent = cat ? cat.nombre : nec ? nec.nombre : estado.q.trim() ? `Resultados para «${estado.q.trim()}»` : 'Todos los productos';
    if (miga) { miga.textContent = cat ? cat.nombre : nec ? nec.nombre : ''; miga.hidden = !(cat || nec); }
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
      if (estado.cat.length === 1 && estado.cat[0] === v && !estado.nec.length && !estado.precio.length) a.setAttribute('aria-current', 'page');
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

function initSwatches() {
  const marcar = () => document.querySelectorAll('[data-swatches]').forEach(el => el.classList.add('pintado'));
  if (reduceMotion) { marcar(); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(marcar, 520)));
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.09, duration: 1.8, clearProps: 'transform' }, 0);
  const marco = hero.querySelector('[data-hero-marco]');
  if (marco) tl.from(marco, { y: 34, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.05);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 22, opacity: 0, duration: 1 }, 0.42)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.56)
    .from(hero.querySelectorAll('[data-hero-chip]'), { y: 16, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .from(hero.querySelectorAll('[data-destello]'), { scale: 0.6, rotation: -45, opacity: 0, duration: 1.1, stagger: 0.12, clearProps: 'transform,opacity' }, 0.8);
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
  initGuia();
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
  initSwatches();
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, NECESIDADES, PRECIOS, ORDENES, GUIA, RAIL, PREVIA, TONOS, Cart, precioFinal, getProducto, Tienda, varValida };
}
