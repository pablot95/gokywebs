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

const WSP = '5493541576581';
const WSP_TEXTO = 'Hola Roller Aura! Vi la web y quiero pedir un presupuesto de cortinas roller.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'traslucidas', nombre: 'Traslúcidas', corto: 'Traslúcidas', bajada: 'Dejan pasar la luz y dan privacidad de día', img: 'luz-traslucida' },
  { id: 'sunscreen', nombre: 'Sunscreen', corto: 'Sunscreen', bajada: 'Filtran el sol y dejan ver hacia afuera', img: 'luz-sunscreen' },
  { id: 'duo', nombre: 'Duo noche y día', corto: 'Duo', bajada: 'Bandas que regulan la luz sin subir la cortina', img: 'luz-duo' },
  { id: 'blackout', nombre: 'Blackout', corto: 'Blackout', bajada: 'Oscurecen el ambiente', img: 'luz-blackout' },
  { id: 'dobles', nombre: 'Roller dobles', corto: 'Dobles', bajada: 'Blackout y sunscreen en un mismo soporte', img: 'p-doble-blackout-sunscreen' },
];

const AMBIENTES = [
  { id: 'living', nombre: 'Living y comedor', img: 'amb-living', texto: 'Sunscreen para bajar el sol sin perder la vista.' },
  { id: 'dormitorio', nombre: 'Dormitorio', img: 'amb-dormitorio', texto: 'Blackout o duo para dormir a oscuras cuando quieras.' },
  { id: 'cocina', nombre: 'Cocina y baño', img: 'amb-cocina', texto: 'Traslúcidas que dejan pasar la luz del día.' },
  { id: 'oficina', nombre: 'Oficina y estudio', img: 'amb-oficina', texto: 'Screen para trabajar sin reflejos en la pantalla.' },
];

const PRECIOS = [
  { id: 'hasta35', nombre: 'Hasta $35.000 el m²', min: 0, max: 35000 },
  { id: '35a50', nombre: '$35.000 a $50.000 el m²', min: 35000, max: 50000 },
  { id: 'mas50', nombre: 'Más de $50.000 el m²', min: 50000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const MEDIDA = { anchoMin: 30, anchoMax: 300, altoMin: 30, altoMax: 320, ancho: 120, alto: 160 };
const MOTOR = 149000;
const LADOS = ['izquierda', 'derecha'];
const QTY_MAX = 20;

const PRODUCTOS = [
  { id: 'sunscreen-5-perla', num: 1, nombre: 'Sunscreen 5 % Blanco perla', cat: 'sunscreen', amb: ['living', 'oficina', 'cocina'], apertura: '5 % de apertura', luz: [3, 3], luzTxt: 'Filtra y deja ver', precio: 39900, colores: [['Blanco perla', '#F1EFEA'], ['Gris perla', '#C9C6C2'], ['Lino', '#CDBFA8']], desc: 'Malla screen con 5 % de apertura: filtra el sol y deja ver hacia afuera. Va bien en livings y oficinas con mucha luz.', alt: 'Ventanales con cortinas roller screen blancas bajas en un ambiente luminoso' },
  { id: 'blackout-carbon', num: 2, nombre: 'Blackout Liso Carbón', cat: 'blackout', amb: ['dormitorio', 'living'], apertura: 'Opaco', luz: [0, 0], luzTxt: 'Oscurece', precio: 34900, colores: [['Carbón', '#3A3633'], ['Gris', '#8A8784'], ['Blanco', '#F2F1EE']], desc: 'Tela blackout que no deja pasar la luz. Para dormir a oscuras o ver una película de día.', alt: 'Cortinas roller blackout oscuras frente a un ventanal en un ambiente moderno' },
  { id: 'duo-blanco', num: 3, nombre: 'Duo Noche y día Blanco', cat: 'duo', amb: ['cocina', 'dormitorio', 'living'], apertura: 'Bandas de tela y malla', luz: [1, 4], luzTxt: 'Regulable', precio: 58900, colores: [['Blanco', '#F4F4F1'], ['Perla', '#E2DFD9'], ['Gris', '#9C9893']], desc: 'Bandas de tela y de malla que se superponen: regulás la luz sin subir la cortina.', alt: 'Cortinas duo blancas en la ventana de una cocina con mesada de madera' },
  { id: 'traslucida-lino', num: 4, nombre: 'Traslúcida Lino natural', cat: 'traslucidas', amb: ['living', 'cocina'], apertura: 'Tela traslúcida', luz: [4, 4], luzTxt: 'Luz suave', precio: 29900, colores: [['Natural', '#E4D3A8'], ['Crudo', '#EDE4D3'], ['Blanco', '#F6F4F0']], desc: 'Tela traslúcida con trama de lino: deja pasar una luz cálida y pareja y da privacidad de día.', alt: 'Cortina roller traslúcida color natural a contraluz frente a una puerta balcón' },
  { id: 'doble-blackout-sunscreen', num: 5, nombre: 'Roller doble Blackout + Sunscreen', cat: 'dobles', amb: ['dormitorio', 'living'], apertura: 'Dos telas en un soporte', luz: [0, 3], luzTxt: 'Regulable', precio: 79900, colores: [['Grafito y gris', '#55524F'], ['Blanco y perla', '#EEEDEA'], ['Arena y lino', '#CDBFA8']], desc: 'Dos cortinas en un mismo soporte: de día bajás el sunscreen y ves hacia afuera; de noche, el blackout oscurece el ambiente.', alt: 'Dormitorio moderno con cortinas roller oscuras frente a un ventanal' },
  { id: 'sunscreen-5-arena', num: 6, nombre: 'Sunscreen 5 % Lino arena', cat: 'sunscreen', amb: ['living', 'oficina'], apertura: '5 % de apertura', luz: [3, 3], luzTxt: 'Filtra y deja ver', precio: 41900, colores: [['Arena', '#CDBFA8'], ['Lino', '#D9CFBF'], ['Gris topo', '#8D8479']], desc: 'Screen con textura de lino y 5 % de apertura. Suaviza la luz y le da calidez al ambiente sin tapar la vista.', alt: 'Ventanal alto con cortinas roller screen color arena y vista a la ciudad' },
  { id: 'duo-lino', num: 7, nombre: 'Duo Lino arena', cat: 'duo', amb: ['oficina', 'living'], apertura: 'Bandas de tela y malla', luz: [1, 4], luzTxt: 'Regulable', precio: 64900, colores: [['Arena', '#C9A97E'], ['Lino', '#D7C7AE'], ['Tostado', '#9C7650']], desc: 'Duo con textura de lino en tono arena. Con las bandas alineadas entra el sol de la mañana; cruzadas, el ambiente queda en penumbra.', alt: 'Rincón de escritorio con cortina duo color arena y árboles detrás de la ventana' },
  { id: 'blackout-lino', num: 8, nombre: 'Blackout Lino Grafito', cat: 'blackout', amb: ['dormitorio'], apertura: 'Opaco', luz: [0, 0], luzTxt: 'Oscurece', precio: 41500, colores: [['Grafito', '#4A4743'], ['Arena', '#BCAE98'], ['Perla', '#E3E0DA']], desc: 'Blackout con textura de lino, más cálido a la vista. Oscurece el ambiente sin que la tela se vea plástica.', alt: 'Ventana grande con una cortina roller blackout a media altura y árboles detrás' },
  { id: 'sunscreen-3-grafito', num: 9, nombre: 'Sunscreen 3 % Gris grafito', cat: 'sunscreen', amb: ['living', 'oficina', 'dormitorio'], apertura: '3 % de apertura', luz: [2, 2], luzTxt: 'Filtra más', precio: 44900, colores: [['Grafito', '#55524F'], ['Gris', '#8E8A86'], ['Negro', '#2C2B2A']], desc: 'Malla más cerrada, de 3 % de apertura: baja más el sol y el reflejo, y de día da más privacidad.', alt: 'Cortina roller screen gris a media altura con ramas de un árbol detrás del vidrio' },
  { id: 'traslucida-shantung', num: 10, nombre: 'Traslúcida Shantung blanca', cat: 'traslucidas', amb: ['cocina', 'living'], apertura: 'Tela traslúcida', luz: [4, 4], luzTxt: 'Luz suave', precio: 31900, colores: [['Blanco', '#F4F3EF'], ['Marfil', '#EEE8DA']], desc: 'Textura shantung, liviana y luminosa. Para cocinas y lavaderos donde se quiere luz todo el día.', alt: 'Ventanas de cocina con cortinas roller blancas traslúcidas' },
  { id: 'blackout-termico', num: 11, nombre: 'Blackout Térmico Gris perla', cat: 'blackout', amb: ['dormitorio', 'living'], apertura: 'Opaco con revés térmico', luz: [0, 0], luzTxt: 'Oscurece', precio: 45900, nuevo: true, colores: [['Gris perla', '#C7C9C6'], ['Blanco', '#F2F1EE']], desc: 'Blackout con revés térmico: además de oscurecer, ayuda a frenar el calor del sol en verano.', alt: 'Cortina roller gris clara bajando sobre una ventana de marco negro' },
  { id: 'duo-tostado', num: 12, nombre: 'Duo Madera tostado', cat: 'duo', amb: ['dormitorio', 'living'], apertura: 'Bandas de tela y malla', luz: [1, 4], luzTxt: 'Regulable', precio: 66900, colores: [['Tostado', '#A27A45'], ['Nogal', '#6E5136'], ['Arena', '#C9A97E']], desc: 'Bandas en tono madera que suman calidez. Van bien con muebles de madera y paredes cálidas.', alt: 'Dormitorio con una cortina duo en tono madera junto a la cama' },
  { id: 'sunscreen-1-privacidad', num: 13, nombre: 'Sunscreen 1 % Privacidad', cat: 'sunscreen', amb: ['oficina', 'living'], apertura: '1 % de apertura', luz: [1, 1], luzTxt: 'Privacidad', precio: 48900, colores: [['Bronce', '#6E6253'], ['Grafito', '#4F4C49'], ['Negro', '#2C2B2A']], desc: 'La apertura más cerrada de la línea screen: casi no deja ver hacia adentro y corta el sol fuerte de la tarde.', alt: 'Fila de cortinas roller screen oscuras cubriendo un ventanal' },
  { id: 'blackout-arena', num: 14, nombre: 'Blackout Soft Arena', cat: 'blackout', amb: ['living', 'dormitorio'], apertura: 'Opaco', luz: [0, 0], luzTxt: 'Oscurece', precio: 36900, colores: [['Arena', '#D8C6B0'], ['Blanco', '#F2F1EE'], ['Gris', '#8A8784']], desc: 'Blackout de terminación suave, en tonos cálidos que combinan con paredes claras.', alt: 'Ventanas de un living con cortinas roller color arena levantadas' },
  { id: 'duo-texturada', num: 15, nombre: 'Duo Texturada natural', cat: 'duo', amb: ['living', 'dormitorio'], apertura: 'Bandas de tela y malla', luz: [1, 4], luzTxt: 'Regulable', precio: 62900, colores: [['Natural', '#D8C3A0'], ['Crudo', '#EAE0CE']], desc: 'Duo de trama gruesa, con bandas que se ven como tela tejida. Filtra la luz de forma pareja.', alt: 'Detalle de una cortina duo color natural con el sol atravesando las bandas' },
  { id: 'traslucida-lisa', num: 16, nombre: 'Traslúcida Lisa blanca', cat: 'traslucidas', amb: ['cocina'], apertura: 'Tela traslúcida', luz: [4, 4], luzTxt: 'Luz suave', precio: 27900, colores: [['Blanco', '#F6F6F3'], ['Gris claro', '#D9D8D4']], desc: 'Lisa y simple, deja pasar la luz del día. Para ventanas de cocina, baño o lavadero.', alt: 'Plantas en el alféizar frente a una cortina roller traslúcida blanca' },
  { id: 'duo-humo', num: 17, nombre: 'Duo Gris humo', cat: 'duo', amb: ['dormitorio', 'living'], apertura: 'Bandas de tela y malla', luz: [1, 4], luzTxt: 'Regulable', precio: 59900, colores: [['Gris humo', '#9EA3A8'], ['Blanco', '#F4F4F1'], ['Grafito', '#55524F']], desc: 'Gris frío que acompaña ambientes modernos. Con las bandas cruzadas da privacidad sin oscurecer del todo.', alt: 'Cortinas duo grises a contraluz con macetas en el alféizar' },
];

const RAIL = ['sunscreen-5-perla', 'blackout-carbon', 'duo-blanco', 'traslucida-lino', 'doble-blackout-sunscreen', 'sunscreen-5-arena', 'duo-lino', 'blackout-lino'];
const PREVIA = ['sunscreen-5-perla', 'blackout-carbon', 'duo-blanco', 'traslucida-lino', 'doble-blackout-sunscreen', 'duo-lino'];

PRODUCTOS.forEach(p => { p.img = `p-${p.id}`; });

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const ambDe = id => AMBIENTES.find(a => a.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const entero = (v, min, max, def) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
};
const metros = (ancho, alto) => (ancho * alto) / 10000;
const formatearM2 = x => `${x.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`;
const medidaTxt = (a, h) => `${a} × ${h} cm`;
const colorValido = (p, c) => (p.colores.some(x => x[0] === c) ? c : p.colores[0][0]);

function normConf(p, conf = {}) {
  return {
    a: entero(conf.a, MEDIDA.anchoMin, MEDIDA.anchoMax, MEDIDA.ancho),
    h: entero(conf.h, MEDIDA.altoMin, MEDIDA.altoMax, MEDIDA.alto),
    c: colorValido(p, conf.c),
    m: !!conf.m,
    l: LADOS.includes(conf.l) ? conf.l : 'derecha',
  };
}

function precioCortina(p, conf) {
  const c = normConf(p, conf);
  return Math.round(precioFinal(p) * metros(c.a, c.h)) + (c.m ? MOTOR : 0);
}

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, p.apertura, p.luzTxt, p.desc,
    ...(p.colores || []).map(c => c[0]),
    ...(p.amb || []).map(a => ambDe(a)?.nombre || a),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), amb = lista(f.amb), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (amb.length && !amb.some(a => (p.amb || []).includes(a))) return false;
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

const claveLinea = i => [i.id, i.a, i.h, i.c, i.m ? 1 : 0, i.l].join('|');

const Cart = {
  KEY: 'rolleraura_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      const vistas = new Map();
      v.filter(i => i && getProducto(i.id) && i.qty > 0).forEach(i => {
        const p = getProducto(i.id);
        const it = { id: i.id, ...normConf(p, i), qty: Math.min(Math.floor(i.qty), QTY_MAX) };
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
  add(producto, qty = 1, conf = {}) {
    if (!producto) return 0;
    const items = this.get();
    const linea = { id: producto.id, ...normConf(producto, conf) };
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
  total() { return this.get().reduce((s, i) => { const p = getProducto(i.id); return p ? s + precioCortina(p, i) * i.qty : s; }, 0); },
};

const ICO = {
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  regla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v3"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function luzHTML(p, { texto = true } = {}) {
  const [min, max] = p.luz;
  const barras = [0, 1, 2, 3, 4].map(i => `<i class="${i < min ? 'on' : i < max ? 'reg' : ''}"></i>`).join('');
  return `<span class="luz" role="img" aria-label="Luz que entra: ${esc(p.luzTxt.toLowerCase())}"><span class="luz__barras">${barras}</span>${texto ? `<span class="luz__txt">${esc(p.luzTxt)}</span>` : ''}</span>`;
}

function badgeHTML(p) {
  if (p.nuevo) return '<span class="ficha__etiqueta">Nuevo</span>';
  return '';
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', clase = '' } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(32px)', der: 'opacity:0;transform:translateX(40px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  const conf = normConf(p, {});
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat"><span>${esc(catDe(p.cat).corto)}</span>${luzHTML(p, { texto: false })}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <div class="ficha__compra">
        <p class="ficha__precio"><strong>${formatearPrecio(precioFinal(p))}</strong> <span>el m²</span></p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <p class="ficha__medida">${medidaTxt(conf.a, conf.h)}: <b>${formatearPrecio(precioCortina(p, conf))}</b> <button type="button" class="ficha__cambiar" data-qv="${esc(p.id)}">Cambiar medida</button></p>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una">${ICO.mas}</button>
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
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'tela', 'telas');
  });
  document.querySelectorAll('[data-cuenta-amb]').forEach(el => {
    const n = Tienda.contar({ amb: [el.dataset.cuentaAmb] });
    el.textContent = el.dataset.sufijo === 'no' ? String(n) : plural(n, 'tela', 'telas');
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
  cont.innerHTML = porIds(PREVIA).map(p => cardHTML(p)).join('');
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
const detalleLinea = (p, i) => `${medidaTxt(i.a, i.h)} · ${i.c} · ${i.m ? 'motor' : `cadena a la ${i.l}`}`;
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${i.qty} x ${p.nombre} (${detalleLinea(p, i)}): ${formatearPrecio(precioCortina(p, i) * i.qty)}`;
  });
  return `Hola Roller Aura! Quiero pedir estas cortinas:\n${lineas.join('\n')}\nTotal estimado: ${formatearPrecio(Cart.total())}`;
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
    const clave = esc(claveLinea(i));
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="960" height="1200">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${esc(detalleLinea(p, i))}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="-1" aria-label="Restar una de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="1" aria-label="Sumar una de ${esc(p.nombre)}"${i.qty >= QTY_MAX ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioCortina(p, i) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${clave}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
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
      const k = paso.dataset.linea;
      const it = Cart.get().find(x => claveLinea(x) === k);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(k); else Cart.setQty(k, n);
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { Cart.remove(quitar.dataset.quitar); return; }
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

function agregar(id, qty, { conf = {}, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const c = normConf(p, conf);
  const n = Cart.add(p, Math.max(1, qty || 1), c);
  if (!n) showToast(`Ya tenés ${QTY_MAX} cortinas iguales en el carrito. Para más, escribinos por WhatsApp.`);
  else if (!comprar) showToast(`${p.nombre} (${medidaTxt(c.a, c.h)}) quedó en tu carrito.`);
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
    const max = Number(input.max) || QTY_MAX;
    if (Number(input.value) > max) input.value = max;
  });
}

function configHTML(p, conf, pre) {
  const c = normConf(p, conf);
  const chips = p.colores.map(([n, hex]) => `<label class="color-chip"><input type="radio" name="${pre}-color" value="${esc(n)}"${n === c.c ? ' checked' : ''}><span><i style="--t:${hex}"></i>${esc(n)}</span></label>`).join('');
  return `<fieldset class="conf__grupo"><legend>Color</legend><div class="conf__chips">${chips}</div></fieldset>
    <div class="conf__medidas">
      <label class="campo"><span>Ancho (cm)</span><input type="number" inputmode="numeric" name="${pre}-ancho" min="${MEDIDA.anchoMin}" max="${MEDIDA.anchoMax}" value="${c.a}" data-conf="a"></label>
      <span class="conf__por" aria-hidden="true">×</span>
      <label class="campo"><span>Alto (cm)</span><input type="number" inputmode="numeric" name="${pre}-alto" min="${MEDIDA.altoMin}" max="${MEDIDA.altoMax}" value="${c.h}" data-conf="h"></label>
    </div>
    <div class="conf__fila"><fieldset class="conf__grupo"><legend>Accionamiento</legend><div class="conf__seg">
      <label><input type="radio" name="${pre}-motor" value="0"${c.m ? '' : ' checked'}><span>Cadena</span></label>
      <label><input type="radio" name="${pre}-motor" value="1"${c.m ? ' checked' : ''}><span>Motor a batería</span></label>
    </div></fieldset>
    <fieldset class="conf__grupo" data-conf-lado${c.m ? ' hidden' : ''}><legend>Lado de la cadena</legend><div class="conf__seg">
      <label><input type="radio" name="${pre}-lado" value="izquierda"${c.l === 'izquierda' ? ' checked' : ''}><span>Izquierda</span></label>
      <label><input type="radio" name="${pre}-lado" value="derecha"${c.l === 'derecha' ? ' checked' : ''}><span>Derecha</span></label>
    </div></fieldset></div>`;
}

function leerConf(raiz, pre) {
  const val = sel => raiz.querySelector(sel);
  return {
    a: val(`[name="${pre}-ancho"]`)?.value,
    h: val(`[name="${pre}-alto"]`)?.value,
    c: val(`[name="${pre}-color"]:checked`)?.value,
    m: val(`[name="${pre}-motor"]:checked`)?.value === '1',
    l: val(`[name="${pre}-lado"]:checked`)?.value,
  };
}

function aviso(input, min, max) {
  const n = Number(input.value);
  const fuera = input.value !== '' && (!Number.isFinite(n) || n < min || n > max);
  input.setAttribute('aria-invalid', String(fuera));
  return fuera;
}

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, excluir: p.id }, limite: 3 }).items;
  const ambs = (p.amb || []).map(a => ambDe(a)?.nombre).filter(Boolean);
  const datos = [
    ['Tipo de tela', catDe(p.cat).nombre],
    ['Tela', p.apertura],
    ['Luz', p.luzTxt],
    ['Ambientes', ambs.join(' · ')],
  ];
  const conf = normConf(p, {});
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200"><p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio"><strong>${formatearPrecio(precioFinal(p))}</strong> el m² ${luzHTML(p)}</p>
    <form class="conf" data-qv-form novalidate>
      ${configHTML(p, conf, 'qv')}
      <p class="conf__total"><span data-qv-sup>${formatearM2(metros(conf.a, conf.h))}</span><strong data-qv-total>${formatearPrecio(precioCortina(p, conf))}</strong></p>
      <p class="conf__error" data-qv-error hidden>Ancho entre ${MEDIDA.anchoMin} y ${MEDIDA.anchoMax} cm y alto entre ${MEDIDA.altoMin} y ${MEDIDA.altoMax} cm. Para medidas más grandes, escribinos.</p>
    </form>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar una">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar una">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Roller Aura! Quiero un presupuesto de ${p.nombre}.`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Pedir presupuesto de esta tela</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">Otras telas ${esc(catDe(p.cat).corto.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="960" height="1200"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))} el m²</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function syncQV() {
  const p = getProducto(QV.id);
  if (!p) return;
  const form = QV.cont.querySelector('[data-qv-form]');
  const crudo = leerConf(form, 'qv');
  const ancho = form.querySelector('[name="qv-ancho"]');
  const alto = form.querySelector('[name="qv-alto"]');
  const malo = aviso(ancho, MEDIDA.anchoMin, MEDIDA.anchoMax) | aviso(alto, MEDIDA.altoMin, MEDIDA.altoMax);
  const conf = normConf(p, crudo);
  form.querySelector('[data-qv-error]').hidden = !malo;
  form.querySelector('[data-conf-lado]').hidden = conf.m;
  form.querySelector('[data-qv-sup]').textContent = formatearM2(metros(conf.a, conf.h));
  form.querySelector('[data-qv-total]').textContent = formatearPrecio(precioCortina(p, conf));
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Roller Aura! Quiero un presupuesto de ${p.nombre}: ${medidaTxt(conf.a, conf.h)}, color ${conf.c}, ${conf.m ? 'con motor' : `cadena a la ${conf.l}`}.`);
  return conf;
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
  QV.el.addEventListener('input', e => { if (e.target.closest('[data-qv-form]')) syncQV(); });
  QV.el.addEventListener('change', e => { if (e.target.closest('[data-qv-form]')) syncQV(); });
  QV.el.addEventListener('submit', e => e.preventDefault());
  QV.el.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar-qv]') || e.target === QV.el.querySelector('.qv__fondo')) { cerrarQV(); return; }
    if (e.target.closest('[data-qv-add]') || e.target.closest('[data-qv-comprar]')) {
      const comprar = !!e.target.closest('[data-qv-comprar]');
      const cant = QV.cont.querySelector('[data-cant]');
      const conf = syncQV();
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, Number(cant?.value) || 1, { conf, comprar, origen: QV.foco });
      if (cant) cant.value = 1;
    }
  });
  QV.el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarQV(); else if (QV.panel) atraparFoco(e, QV.panel); });
  const pid = new URLSearchParams(location.search).get('producto');
  if (pid && getProducto(pid)) abrirQV(pid, null, { url: false });
}

function initCalculadora() {
  const raiz = document.querySelector('[data-calc]');
  if (!raiz) return;
  const sel = raiz.querySelector('[data-calc-tela]');
  const conf = raiz.querySelector('[data-calc-conf]');
  const out = {
    sup: raiz.querySelector('[data-calc-sup]'),
    m2: raiz.querySelector('[data-calc-m2]'),
    motor: raiz.querySelector('[data-calc-motor]'),
    total: raiz.querySelector('[data-calc-total]'),
    error: raiz.querySelector('[data-calc-error]'),
    wsp: raiz.querySelector('[data-calc-wsp]'),
    ficha: raiz.querySelector('[data-calc-ficha]'),
    luz: raiz.querySelector('[data-calc-luz]'),
  };
  if (!sel || !conf) return;
  sel.innerHTML = CATEGORIAS.map(c => {
    const prods = Tienda.consultar({ filtros: { cat: c.id }, limite: 100 }).items;
    return prods.length ? `<optgroup label="${esc(c.nombre)}">${prods.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} · ${formatearPrecio(precioFinal(p))} el m²</option>`).join('')}</optgroup>` : '';
  }).join('');
  let actual = normConf(getProducto(sel.value), {});
  const pintarConf = () => {
    const p = getProducto(sel.value);
    actual = normConf(p, actual);
    conf.innerHTML = configHTML(p, actual, 'calc');
    if (out.luz) out.luz.innerHTML = luzHTML(p);
    calcular();
  };
  const calcular = () => {
    const p = getProducto(sel.value);
    if (!p) return actual;
    const crudo = leerConf(conf, 'calc');
    const ancho = conf.querySelector('[name="calc-ancho"]');
    const alto = conf.querySelector('[name="calc-alto"]');
    const malo = aviso(ancho, MEDIDA.anchoMin, MEDIDA.anchoMax) | aviso(alto, MEDIDA.altoMin, MEDIDA.altoMax);
    actual = normConf(p, crudo);
    if (out.error) out.error.hidden = !malo;
    conf.querySelector('[data-conf-lado]').hidden = actual.m;
    if (out.sup) out.sup.textContent = `${medidaTxt(actual.a, actual.h)} · ${formatearM2(metros(actual.a, actual.h))}`;
    if (out.m2) out.m2.textContent = `${formatearPrecio(precioFinal(p))} el m²`;
    if (out.motor) out.motor.textContent = actual.m ? `+ ${formatearPrecio(MOTOR)} motor` : 'Cadena incluida';
    if (out.total) out.total.textContent = formatearPrecio(precioCortina(p, actual));
    if (out.wsp) out.wsp.href = wspLink(`Hola Roller Aura! Quiero un presupuesto: ${p.nombre}, ${medidaTxt(actual.a, actual.h)}, color ${actual.c}, ${actual.m ? 'con motor' : `cadena a la ${actual.l}`}. En la web me dio ${formatearPrecio(precioCortina(p, actual))}.`);
    if (out.ficha) out.ficha.dataset.qv = p.id;
    return actual;
  };
  sel.addEventListener('change', pintarConf);
  conf.addEventListener('input', calcular);
  conf.addEventListener('change', calcular);
  raiz.addEventListener('submit', e => {
    e.preventDefault();
    const c = calcular();
    agregar(sel.value, 1, { conf: c, origen: e.submitter || raiz.querySelector('[data-calc-add]') });
  });
  pintarConf();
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
  const grupos = ['cat', 'amb', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), amb: AMBIENTES.map(a => a.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], amb: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const amb = !cat && estado.amb.length === 1 ? ambDe(estado.amb[0]) : null;
    if (titulo) titulo.textContent = cat ? `Cortinas ${cat.nombre.toLowerCase()}` : amb ? `Cortinas para ${amb.nombre.toLowerCase()}` : estado.q.trim() ? `Resultados para «${estado.q.trim()}»` : 'Todas las cortinas roller';
    if (miga) { miga.textContent = cat ? cat.nombre : amb ? amb.nombre : ''; miga.hidden = !(cat || amb); }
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
      if (estado.cat.length === 1 && estado.cat[0] === v && !estado.amb.length && !estado.precio.length) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-amb-link]').forEach(a => {
      const v = a.dataset.ambLink;
      if (estado.amb.length === 1 && estado.amb[0] === v && !estado.cat.length && !estado.precio.length) a.setAttribute('aria-current', 'page');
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
    if (contador) contador.textContent = plural(total, 'cortina', 'cortinas');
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
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.12)
    .from(hero.querySelectorAll('h1'), { y: 30, opacity: 0, duration: 1.15 }, 0.22)
    .from(hero.querySelectorAll('.hero-lead'), { y: 20, opacity: 0, duration: 1 }, 0.4)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 18, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.54)
    .from(hero.querySelectorAll('[data-hero-chip]'), { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .from(hero.querySelectorAll('[data-hero-marca]'), { y: 26, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.85);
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
  initCalculadora();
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
  modulo.exports = { crearTienda, PRODUCTOS, CATEGORIAS, AMBIENTES, PRECIOS, ORDENES, MEDIDA, MOTOR, RAIL, PREVIA, Cart, precioFinal, precioCortina, normConf, metros, getProducto, Tienda, claveLinea, QTY_MAX };
}
