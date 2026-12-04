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

const WSP = '5493472531831';
const WSP_TEXTO = 'Hola Borda Neumáticos! Vi la web y quiero consultar por unas cubiertas.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'autos', nombre: 'Autos', singular: 'auto', titulo: 'Neumáticos para autos', bajada: 'De ciudad, touring y deportivos' },
  { id: 'camionetas', nombre: 'Camionetas', singular: 'camioneta', titulo: 'Neumáticos para camionetas', bajada: 'Mixtos A/T, todo clima y utilitarios' },
  { id: 'camiones', nombre: 'Camiones', singular: 'camión', titulo: 'Neumáticos para camiones', bajada: 'Tracción, dirección y acoplado' },
];

const USOS = [
  { id: 'ciudad', nombre: 'Ciudad' },
  { id: 'ruta', nombre: 'Ciudad y ruta' },
  { id: 'deportivo', nombre: 'Deportivo' },
  { id: 'mixto', nombre: 'Mixto A/T' },
  { id: 'todo-clima', nombre: 'Todo clima' },
  { id: 'carga', nombre: 'Carga liviana' },
  { id: 'traccion', nombre: 'Eje de tracción' },
  { id: 'direccion', nombre: 'Eje direccional' },
  { id: 'libre', nombre: 'Acoplado y eje libre' },
];

const PRECIOS = [
  { id: 'hasta-150', nombre: 'Hasta $150.000', min: 0, max: 150000 },
  { id: '150-400', nombre: '$150.000 a $400.000', min: 150000, max: 400000 },
  { id: 'mas-400', nombre: 'Más de $400.000', min: 400000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre A-Z' },
];

const md = (m, ic, precio, stock) => ({ m, ic, precio, stock });

const PRODUCTOS = [
  {
    id: 'touring', num: 1, nombre: 'Neumático touring para auto', cat: 'autos', uso: 'ruta', img: 'p-touring', destacado: true,
    corto: 'Silencioso y parejo en ciudad y ruta',
    desc: 'Cuatro canales longitudinales que sacan el agua de abajo de la cubierta y laminillas finas en los hombros para andar sin ruido. Para autos medianos que hacen ciudad en la semana y ruta el fin de semana.',
    specs: [['Uso', 'Ciudad y ruta'], ['Dibujo', 'Cuatro canales longitudinales'], ['Construcción', 'Radial'], ['Rodados', '15 y 16']],
    medidas: [md('185/65 R15', '88H', 142900, 14), md('195/55 R16', '87V', 166900, 9), md('205/55 R16', '91V', 179900, 18), md('205/60 R16', '92H', 184900, 4)],
    claves: ['touring', 'sedan', 'mediano', 'ruta', 'lluvia', 'silencioso', 'auto'],
  },
  {
    id: 'ciudad', num: 2, nombre: 'Neumático de ciudad para auto chico', cat: 'autos', uso: 'ciudad', img: 'p-ciudad', destacado: true,
    corto: 'Para el uso de todos los días',
    desc: 'Compuesto pensado para durar y un dibujo simétrico que se puede rotar entre las cuatro ruedas. Para autos chicos y medianos que andan sobre todo en la ciudad.',
    specs: [['Uso', 'Ciudad'], ['Dibujo', 'Simétrico, se rota en las cuatro ruedas'], ['Construcción', 'Radial'], ['Rodados', '13, 14 y 15']],
    medidas: [md('165/70 R13', '79T', 96900, 20), md('175/65 R14', '82T', 109900, 24), md('175/70 R14', '84T', 114900, 12), md('185/60 R15', '84H', 129900, 3)],
    claves: ['ciudad', 'economico', 'chico', 'urbano', 'diario', 'auto'],
  },
  {
    id: 'deportivo', num: 3, nombre: 'Neumático deportivo de perfil bajo', cat: 'autos', uso: 'deportivo', img: 'p-deportivo', destacado: true,
    corto: 'Agarre firme en curvas y frenadas',
    desc: 'Hombros macizos y bloques grandes del lado de afuera para que la cubierta no se deforme en las curvas, con ranuras anchas al centro para la lluvia. Para autos con llantas de 17 y 18 pulgadas.',
    specs: [['Uso', 'Deportivo, alto desempeño'], ['Dibujo', 'Asimétrico, hombro exterior macizo'], ['Perfil', 'Bajo, de 40 a 50'], ['Rodados', '17 y 18']],
    medidas: [md('205/50 R17', '93W', 219900, 6), md('215/45 R17', '91W', 229900, 6), md('225/45 R17', '94W', 239900, 10), md('225/40 R18', '92Y', 279900, 3)],
    claves: ['deportivo', 'perfil bajo', 'alto desempeno', 'uhp', 'curvas', 'llanta', 'auto'],
  },
  {
    id: 'mixto-at', num: 4, nombre: 'Neumático mixto A/T para camioneta', cat: 'camionetas', uso: 'mixto', img: 'p-mixto-at', destacado: true,
    corto: 'Asfalto en la semana, tierra y ripio el finde',
    desc: 'Bloques grandes y separados que muerden en tierra, ripio y barro liviano, con laminillas que mantienen el agarre en el asfalto. Flanco reforzado para caminos rurales. Para pickups y SUV.',
    specs: [['Uso', 'Mixto: asfalto, tierra y ripio'], ['Dibujo', 'A/T de bloques separados'], ['Flanco', 'Reforzado'], ['Rodados', '16, 17 y 18']],
    medidas: [md('245/70 R16', '111T', 309900, 8), md('265/70 R16', '112T', 349900, 12), md('265/65 R17', '112T', 369900, 6), md('265/60 R18', '110T', 412900, 4)],
    claves: ['at', 'a/t', 'todo terreno', '4x4', 'pickup', 'ripio', 'tierra', 'campo', 'barro', 'camioneta'],
  },
  {
    id: 'todo-clima', num: 5, nombre: 'Neumático todo clima para SUV', cat: 'camionetas', uso: 'todo-clima', img: 'p-todo-clima', destacado: true,
    corto: 'Lluvia, frío y ruta con el mismo juego',
    desc: 'Dibujo direccional en V con muchas laminillas que despeja el agua y mantiene el agarre con temperaturas bajas. Para SUV y camionetas que viajan en cualquier época del año.',
    specs: [['Uso', 'Todo clima, ruta'], ['Dibujo', 'Direccional en V'], ['Montaje', 'Respetando el sentido de giro'], ['Rodados', '16, 17 y 18']],
    medidas: [md('215/65 R16', '102H', 239900, 10), md('225/65 R17', '106H', 269900, 8), md('235/60 R18', '107H', 309900, 4)],
    claves: ['todo clima', '4 estaciones', 'lluvia', 'frio', 'invierno', 'suv', 'direccional', 'camioneta'],
  },
  {
    id: 'utilitario', num: 6, nombre: 'Neumático de carga para utilitario', cat: 'camionetas', uso: 'carga', img: 'p-utilitario', destacado: true,
    corto: 'Carcasa reforzada para andar cargado',
    desc: 'Construcción de carga (C), con más capas en la carcasa para aguantar el peso de un furgón o una camioneta de reparto, y un dibujo de nervios que rinde muchos kilómetros.',
    specs: [['Uso', 'Carga liviana y reparto'], ['Construcción', 'Carga (C), carcasa reforzada'], ['Dibujo', 'Nervios longitudinales'], ['Rodados', '15 y 16']],
    medidas: [md('225/70 R15C', '112R', 249900, 8), md('195/75 R16C', '107R', 229900, 12), md('205/65 R16C', '107T', 239900, 6)],
    claves: ['utilitario', 'furgon', 'van', 'reparto', 'carga', 'comercial', 'camioneta'],
  },
  {
    id: 'traccion', num: 7, nombre: 'Neumático de tracción para camión', cat: 'camiones', uso: 'traccion', img: 'p-traccion', destacado: true,
    corto: 'Bloques profundos para el eje que empuja',
    desc: 'Bloques profundos y anchos que traccionan con el camión cargado y en caminos de tierra, con una banda gruesa que rinde en el eje motriz.',
    specs: [['Eje', 'Tracción (motriz)'], ['Dibujo', 'Bloques profundos'], ['Uso', 'Larga distancia y regional'], ['Rodados', '17,5 y 22,5']],
    medidas: [md('215/75 R17.5', '135/133J', 419900, 8), md('275/80 R22.5', '149/146L', 849900, 10), md('295/80 R22.5', '152/148L', 929900, 12)],
    claves: ['traccion', 'motriz', 'camion', 'transporte', 'flota', 'eje', 'tractor'],
  },
  {
    id: 'direccional', num: 8, nombre: 'Neumático direccional para camión', cat: 'camiones', uso: 'direccion', img: 'p-direccional', destacado: true,
    corto: 'Nervios rectos para el eje que dobla',
    desc: 'Cinco nervios longitudinales que mantienen la dirección firme y un desgaste parejo en la ruta. Para el eje delantero de camiones y colectivos.',
    specs: [['Eje', 'Dirección (delantero)'], ['Dibujo', 'Cinco nervios longitudinales'], ['Uso', 'Ruta y larga distancia'], ['Rodados', '22,5']],
    medidas: [md('275/80 R22.5', '149/146M', 799900, 10), md('295/80 R22.5', '152/148M', 879900, 14), md('315/80 R22.5', '156/150L', 969900, 4)],
    claves: ['direccional', 'direccion', 'delantero', 'camion', 'colectivo', 'ruta', 'flota'],
  },
  {
    id: 'acoplado', num: 9, nombre: 'Neumático para acoplado y eje libre', cat: 'camiones', uso: 'libre', img: 'p-acoplado', destacado: false,
    corto: 'Desgaste parejo en acoplados y semis',
    desc: 'Nervios con hombros redondeados que aguantan el arrastre lateral en las curvas. Para los ejes libres de acoplados y semirremolques.',
    specs: [['Eje', 'Libre, acoplado'], ['Dibujo', 'Nervios con hombro redondeado'], ['Uso', 'Ruta y regional'], ['Rodados', '17,5 y 22,5']],
    medidas: [md('215/75 R17.5', '135/133J', 389900, 6), md('275/80 R22.5', '149/146M', 769900, 8), md('295/80 R22.5', '152/148M', 839900, 10)],
    claves: ['acoplado', 'semirremolque', 'semi', 'libre', 'trailer', 'camion', 'flota'],
  },
];

const RAIL = ['touring', 'mixto-at', 'traccion', 'ciudad', 'todo-clima', 'direccional', 'deportivo', 'utilitario'];
const COMPARAR_DEFAULT = { actual: '205/55 R16', nueva: '225/45 R17' };

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const usoDe = id => USOS.find(u => u.id === id) || { id, nombre: id };
const slugMedida = m => String(m).toLowerCase().replace('/', '-').replace(/\s+/g, '-');

function parseMedida(m) {
  const r = /^(\d{3})\/(\d{2})\s*R(\d{2}(?:\.5)?)(C?)$/i.exec(String(m).trim());
  if (!r) return null;
  return { ancho: r[1], perfil: r[2], rodado: r[3], sufijo: r[4].toUpperCase(), rodadoTxt: `R${r[3]}${r[4].toUpperCase()}` };
}
const diametro = ({ ancho, perfil, rodado }) => Number(rodado) * 25.4 + 2 * Number(ancho) * Number(perfil) / 100;
const rodadoTexto = r => String(r).replace('.', ',');
const enRango = (precio, id) => {
  const r = PRECIOS.find(x => x.id === id);
  return !r || (precio >= r.min && precio < r.max);
};
const juegoDe = p => (p.cat === 'camiones' ? { n: 2, txt: 'El par' } : { n: 4, txt: 'Las 4' });
const unidades = n => `${n} ${n === 1 ? 'cubierta' : 'cubiertas'}`;

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const tokensMedida = m => {
    const x = parseMedida(m.m);
    return x ? [x.ancho, x.perfil, `r${x.rodado}`, x.rodado, `r${x.rodado}${x.sufijo.toLowerCase()}`, m.ic.toLowerCase()] : [];
  };
  const voces = new Map(visibles.map(p => [p.id, [...new Set([
    ...norm([p.nombre, catDe(p.cat).nombre, catDe(p.cat).singular, usoDe(p.uso).nombre, p.corto, p.desc, ...(p.specs || []).map(s => s[1]), ...(p.claves || [])].join(' ')).split(/[^a-z0-9.]+/),
    ...p.medidas.flatMap(tokensMedida),
  ].filter(Boolean))]]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []).map(String);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);

  function medidasQue(p, f) {
    const medida = f.medida ? String(f.medida) : '';
    const rodado = lista(f.rodado);
    const ancho = lista(f.ancho);
    return p.medidas.filter(m => {
      const x = parseMedida(m.m);
      if (!x) return false;
      if (medida && slugMedida(m.m) !== medida) return false;
      if (rodado.length && !rodado.includes(x.rodado)) return false;
      if (ancho.length && !ancho.includes(x.ancho)) return false;
      return true;
    });
  }
  function coincide(p, f) {
    const cat = lista(f.cat), uso = lista(f.uso), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (uso.length && !uso.includes(p.uso)) return false;
    if (f.destacado && !p.destacado) return false;
    if (excluir.includes(p.id)) return false;
    if (ids.length && !ids.includes(p.id)) return false;
    const meds = medidasQue(p, f);
    if (!meds.length) return false;
    if (precio.length && !meds.some(m => precio.some(id => enRango(m.precio, id)))) return false;
    return true;
  }
  const desdeCon = (p, f) => Math.min(...medidasQue(p, f).map(m => m.precio));
  function coincideTexto(p, q) {
    const limpio = norm(q).replace(/(\d)\s*\/\s*(\d)/g, '$1 $2').replace(/(\d)\s*r\s*(\d)/g, '$1 r$2');
    const palabras = limpio.split(/[^a-z0-9.]+/).filter(Boolean);
    const v = voces.get(p.id) || [];
    const empieza = w => v.some(x => x.startsWith(w));
    return palabras.every(w => empieza(w) || (w.length > 3 && w.endsWith('s') && empieza(w.slice(0, -1))) || (w.length > 4 && w.endsWith('es') && empieza(w.slice(0, -2))));
  }
  function ordenar(base, orden, f) {
    const desempate = (a, b) => a.id.localeCompare(b.id);
    const o = ORDENES.some(x => x.id === orden) ? orden : 'destacados';
    const cmp = {
      'precio-asc': (a, b) => desdeCon(a, f) - desdeCon(b, f) || desempate(a, b),
      'precio-desc': (a, b) => desdeCon(b, f) - desdeCon(a, f) || desempate(a, b),
      nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b),
      destacados: (a, b) => (a.num || 999) - (b.num || 999) || desempate(a, b),
    }[o];
    return [...base].sort(cmp);
  }
  function consultar({ filtros = {}, orden = 'destacados', cursor = null, limite = 16 } = {}) {
    const lim = limitar(limite);
    const { q, ...resto } = filtros;
    const base = ordenar(visibles.filter(p => coincide(p, resto)), orden, resto);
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
  function indiceMedidas(filtros = {}) {
    const mapa = new Map();
    visibles.filter(p => coincide(p, { cat: filtros.cat })).forEach(p => p.medidas.forEach(m => {
      const x = parseMedida(m.m);
      if (!x) return;
      const k = slugMedida(m.m);
      const e = mapa.get(k) || { slug: k, m: m.m, ...x, modelos: 0, desde: Infinity, cats: [] };
      e.modelos++;
      e.desde = Math.min(e.desde, m.precio);
      if (!e.cats.includes(p.cat)) e.cats.push(p.cat);
      mapa.set(k, e);
    }));
    return [...mapa.values()].slice(0, tope * 4).sort((a, b) => Number(a.rodado) - Number(b.rodado) || Number(a.ancho) - Number(b.ancho) || Number(a.perfil) - Number(b.perfil) || a.sufijo.localeCompare(b.sufijo));
  }
  return { TOPE: tope, consultar, contar, obtener, indiceMedidas, medidasQue: (p, f) => medidasQue(p, f).map(m => ({ ...m })) };
}

const Tienda = crearTienda(PRODUCTOS, { tope: 100 });
const cacheProductos = new Map();
const getProducto = id => {
  if (!cacheProductos.has(id)) cacheProductos.set(id, Tienda.obtener(id));
  return cacheProductos.get(id);
};
const getMedida = (p, slug) => p?.medidas.find(m => slugMedida(m.m) === slug) || null;
const desde = p => Math.min(...p.medidas.map(m => m.precio));

const Cart = {
  KEY: 'bordaneumaticos_cart',
  get() { try { return (JSON.parse(localStorage.getItem(this.KEY)) || []).filter(i => i && i.id && i.m); } catch { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('cart:updated')); },
  add(producto, slug, qty = 1) {
    const med = getMedida(producto, slug);
    if (!med || med.stock <= 0) return false;
    const items = this.get();
    const existing = items.find(i => i.id === producto.id && i.m === slug);
    if (existing) existing.qty = Math.min(existing.qty + qty, med.stock ?? 99);
    else items.push({ id: producto.id, m: slug, qty: Math.min(qty, med.stock ?? 99) });
    this.save(items);
    return true;
  },
  setQty(id, slug, qty) {
    const items = this.get(); const it = items.find(i => i.id === id && i.m === slug); if (!it) return;
    const med = getMedida(getProducto(id), slug); it.qty = Math.max(1, Math.min(qty, med?.stock ?? 99)); this.save(items);
  },
  remove(id, slug) { this.save(this.get().filter(i => !(i.id === id && i.m === slug))); },
  clear() { this.save([]); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => { const m = getMedida(getProducto(i.id), i.m); return m ? s + m.precio * i.qty : s; }, 0); },
  syncStock() {
    const items = this.get(); let changed = false;
    const filtered = items.filter(i => {
      const m = getMedida(getProducto(i.id), i.m);
      if (!m || m.stock <= 0) { changed = true; return false; }
      if (i.qty > m.stock) { i.qty = m.stock; changed = true; }
      return true;
    });
    if (changed) this.save(filtered);
  },
};

const ICO = {
  carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.2l1.9 10.6a2 2 0 0 0 2 1.65h8.4a2 2 0 0 0 1.96-1.6L21 8H6.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 18l6 -6"/><path d="M13 6l6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5l10 -10"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 16v.01"/><path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const imgChica = p => `images/${p.img}-chica.webp`;
const imgGrande = p => `images/${p.img}.webp`;
const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = (params = '') => `catalogo${modelo() === '2' ? '-2' : ''}.html${params ? `?${params}` : ''}`;

function rotuloHTML(m, cls = '') {
  const x = typeof m === 'string' ? null : m;
  const texto = x ? x.m : m;
  return `<span class="rotulo${cls ? ' ' + cls : ''}"><b>${esc(texto)}</b>${x?.ic ? `<small>${esc(x.ic)}</small>` : ''}</span>`;
}

function opcionesMedidas(p, sel) {
  return p.medidas.map(m => `<option value="${esc(slugMedida(m.m))}"${slugMedida(m.m) === sel ? ' selected' : ''}>${esc(m.m)}</option>`).join('');
}

function stepperHTML(cls = 'stepper') {
  return `<div class="${cls}" data-stepper><button type="button" class="stepper__btn" data-step="-1" aria-label="Restar una">${ICO.menos}</button><span class="stepper__n" aria-live="polite">1</span><button type="button" class="stepper__btn" data-step="1" aria-label="Sumar una">${ICO.mas}</button></div>`;
}

function medidaInicial(p, preferida) {
  if (preferida && getMedida(p, preferida)) return preferida;
  const conStock = p.medidas.find(m => m.stock > 0) || p.medidas[0];
  return slugMedida(conStock.m);
}

function cardHTML(p, { tag = 'li', revelar = true, acciones = 'simple', medida = '', reveal = 'subir' } = {}) {
  const sel = medidaInicial(p, medida);
  const m = getMedida(p, sel);
  const j = juegoDe(p);
  const anim = revelar ? (reveal === 'der' ? ' data-animate="der" style="opacity:0;transform:translateX(56px)"' : ' data-animate="subir" style="opacity:0;transform:translateY(40px)"') : '';
  const uid = `${p.id}-${Math.random().toString(36).slice(2, 7)}`;
  const add = `<button type="button" class="prod-add" data-add aria-label="Agregar ${esc(p.nombre)} al carrito"><span class="prod-add__ico">${ICO.carro}</span><span class="prod-add__txt">Agregar<span class="prod-add__mas"> al carrito</span></span></button>`;
  const botones = acciones === 'completas' ? `<div class="prod-actions">${stepperHTML()}${add}</div>` : `<div class="prod-actions">${add}</div>`;
  return `<${tag} class="card" data-card="${esc(p.id)}"${anim}>
    <div class="card__marco"><button type="button" class="card__foto" data-quick aria-label="Ver ${esc(p.nombre)}"><img src="${imgChica(p)}" alt="${esc(p.nombre)}" width="560" height="560" decoding="async"></button><span data-rotulo>${rotuloHTML(m)}</span><span class="card__pocas" data-pocas${m.stock > 0 && m.stock <= 4 ? '' : ' hidden'}>Quedan pocas</span></div>
    <div class="card__info">
      <p class="card__meta">${esc(catDe(p.cat).nombre)} · ${esc(usoDe(p.uso).nombre)}</p>
      <h3 class="card__nombre"><a href="?producto=${esc(p.id)}" data-quick>${esc(p.nombre)}</a></h3>
      <div class="card__medida"><label for="m-${uid}">Medida</label><select id="m-${uid}" data-medida-sel>${opcionesMedidas(p, sel)}</select></div>
      <p class="card__precio"><b data-precio>${formatearPrecio(m.precio)}</b><span class="card__cu">c/u</span><span class="card__juego" data-juego>${j.txt}: ${formatearPrecio(m.precio * j.n)}</span></p>
      ${botones}
    </div>
  </${tag}>`;
}

function actualizarCard(card) {
  const p = getProducto(card?.dataset.card);
  const sel = card?.querySelector('[data-medida-sel]');
  if (!p || !sel) return;
  const m = getMedida(p, sel.value);
  if (!m) return;
  const j = juegoDe(p);
  const r = card.querySelector('[data-rotulo]');
  if (r) r.innerHTML = rotuloHTML(m);
  const pr = card.querySelector('[data-precio]');
  if (pr) pr.textContent = formatearPrecio(m.precio);
  const ju = card.querySelector('[data-juego]');
  if (ju) ju.textContent = `${j.txt}: ${formatearPrecio(m.precio * j.n)}`;
  const po = card.querySelector('[data-pocas]');
  if (po) po.hidden = !(m.stock > 0 && m.stock <= 4);
  const n = card.querySelector('.stepper__n');
  if (n && Number(n.textContent) > m.stock) n.textContent = String(m.stock);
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
  const desktopMq = window.matchMedia('(min-width: 1081px)');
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
    const hover = window.matchMedia('(hover: hover) and (min-width: 1081px)');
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

function initCuentas() {
  document.querySelectorAll('[data-n-cat]').forEach(el => {
    const f = el.dataset.nCat ? { cat: [el.dataset.nCat] } : {};
    const n = Tienda.contar(f);
    el.textContent = el.dataset.conTexto !== undefined ? `${n} ${n === 1 ? 'modelo' : 'modelos'}` : String(n);
  });
  document.querySelectorAll('[data-n-medidas]').forEach(el => {
    const n = Tienda.indiceMedidas({ cat: el.dataset.nMedidas || undefined }).length;
    el.textContent = `${n} medidas`;
  });
}

function initRailDrag(vp) {
  let x0 = 0, s0 = 0, pointerId = null, moved = false, down = false;
  vp.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('select, .stepper, .prod-add')) return;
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
  const { items } = Tienda.consultar({ filtros: { ids: RAIL }, limite: RAIL.length });
  const orden = RAIL.map(id => items.find(p => p.id === id)).filter(Boolean);
  track.innerHTML = orden.map(p => cardHTML(p, { reveal: 'der' })).join('');
  orden.forEach(p => cacheProductos.set(p.id, cacheProductos.get(p.id) || p));
  initRailDrag(vp);
  const paso = () => (track.querySelector('.card')?.getBoundingClientRect().width || 280) + 18;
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

function initVehiculos() {
  const fila = document.querySelector('[data-vehiculos]');
  if (!fila) return;
  const panes = [...fila.querySelectorAll('.veh')];
  if (!panes.length) return;
  const hover = window.matchMedia('(hover: hover) and (min-width: 900px)');
  let t = 0;
  const activar = (pane, foco = false) => {
    panes.forEach(p => {
      const on = p === pane;
      p.classList.toggle('activa', on);
      const b = p.querySelector('.veh__btn');
      if (b) { b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? -1 : 0; }
      p.querySelector('.veh__info')?.toggleAttribute('inert', !on);
    });
    if (foco) pane.querySelector('.veh__cta')?.focus();
  };
  panes.forEach(pane => {
    pane.querySelector('.veh__btn')?.addEventListener('click', () => activar(pane, true));
    pane.addEventListener('mouseenter', () => {
      if (!hover.matches) return;
      clearTimeout(t);
      t = setTimeout(() => activar(pane), 90);
    });
  });
  fila.addEventListener('mouseleave', () => clearTimeout(t));
  panes.forEach(pane => {
    const cat = pane.dataset.veh;
    const n = Tienda.contar({ cat: [cat] });
    const meds = Tienda.indiceMedidas({ cat: [cat] });
    const rods = [...new Set(meds.map(m => m.rodado))].sort((a, b) => Number(a) - Number(b));
    const dato = pane.querySelector('[data-veh-dato]');
    if (dato) dato.textContent = `${n} modelos · ${meds.length} medidas · rodado ${rodadoTexto(rods[0])} a ${rodadoTexto(rods[rods.length - 1])}`;
  });
  activar(panes.find(p => p.classList.contains('activa')) || panes[0]);
}

function initFinder() {
  document.querySelectorAll('[data-finder]').forEach(form => {
    const enCatalogo = form.hasAttribute('data-finder-catalogo');
    const sAncho = form.querySelector('[data-f-ancho]');
    const sPerfil = form.querySelector('[data-f-perfil]');
    const sRodado = form.querySelector('[data-f-rodado]');
    const res = form.querySelector('[data-f-res]');
    const ir = form.querySelector('[data-f-ir]');
    if (!sAncho || !sPerfil || !sRodado) return;
    const vehiculo = () => form.querySelector('input[name="veh"]:checked')?.value || '';
    const llenar = (sel, valores, etiqueta, fmt = v => v) => {
      const actual = sel.value;
      sel.innerHTML = `<option value="">${etiqueta}</option>` + valores.map(v => `<option value="${esc(v)}">${esc(fmt(v))}</option>`).join('');
      sel.value = valores.includes(actual) ? actual : '';
    };
    const pintar = () => {
      const v = vehiculo();
      const todas = Tienda.indiceMedidas(v ? { cat: [v] } : {});
      const uniq = arr => [...new Set(arr)];
      llenar(sAncho, uniq(todas.map(m => m.ancho)).sort((a, b) => a - b), 'Ancho');
      const conAncho = todas.filter(m => !sAncho.value || m.ancho === sAncho.value);
      llenar(sPerfil, uniq(conAncho.map(m => m.perfil)).sort((a, b) => a - b), 'Perfil');
      const conPerfil = conAncho.filter(m => !sPerfil.value || m.perfil === sPerfil.value);
      llenar(sRodado, uniq(conPerfil.map(m => m.rodado + m.sufijo)).sort((a, b) => parseFloat(a) - parseFloat(b)), 'Rodado', r => `R${r}`);
      const exacta = sAncho.value && sPerfil.value && sRodado.value ? todas.find(m => m.ancho === sAncho.value && m.perfil === sPerfil.value && m.rodado + m.sufijo === sRodado.value) : null;
      const parcial = conPerfil.filter(m => !sRodado.value || m.rodado + m.sufijo === sRodado.value);
      let destino = catalogoUrl(v ? `cat=${v}` : '');
      let texto;
      let wsp = '';
      if (exacta) {
        const n = Tienda.contar({ medida: exacta.slug, ...(v ? { cat: [v] } : {}) });
        texto = `<b>${n} ${n === 1 ? 'modelo' : 'modelos'}</b> en ${esc(exacta.m)} · desde <b>${formatearPrecio(exacta.desde)}</b>`;
        destino = catalogoUrl(`${v ? `cat=${v}&` : ''}medida=${encodeURIComponent(exacta.slug)}`);
      } else if (sAncho.value || sPerfil.value || sRodado.value) {
        const n = parcial.length;
        texto = n ? `${n} ${n === 1 ? 'medida posible' : 'medidas posibles'}: completá los tres números` : 'No tenemos esa combinación cargada';
        if (!n) wsp = `${sAncho.value || '?'}/${sPerfil.value || '?'} R${sRodado.value || '?'}`;
      } else {
        const n = Tienda.contar(v ? { cat: [v] } : {});
        texto = `${n} modelos en ${todas.length} medidas${v ? ` para ${catDe(v).nombre.toLowerCase()}` : ''}`;
      }
      if (res) res.innerHTML = texto + (wsp ? ` · <a href="${esc(wspLink(`Hola Borda Neumáticos! Busco cubiertas en ${wsp}. Las consiguen?`))}" target="_blank" rel="noopener">Pedila por WhatsApp</a>` : '');
      if (ir && !enCatalogo) ir.dataset.destino = destino;
      form.dataset.exacta = exacta ? exacta.slug : '';
      return exacta;
    };
    form.addEventListener('change', e => {
      if (e.target === sAncho) { sPerfil.value = ''; sRodado.value = ''; }
      if (e.target === sPerfil) sRodado.value = '';
      const exacta = pintar();
      if (enCatalogo && exacta) document.dispatchEvent(new CustomEvent('finder:medida', { detail: exacta.slug }));
      if (enCatalogo && e.target.name === 'veh') document.dispatchEvent(new CustomEvent('finder:veh', { detail: vehiculo() }));
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (enCatalogo) {
        const exacta = pintar();
        if (exacta) document.dispatchEvent(new CustomEvent('finder:medida', { detail: exacta.slug }));
        return;
      }
      pintar();
      window.location.href = ir?.dataset.destino || catalogoUrl();
    });
    form.addEventListener('finder:refrescar', () => pintar());
    form.addEventListener('finder:set', e => {
      const x = e.detail ? Tienda.indiceMedidas({}).find(m => m.slug === e.detail) : null;
      if (!x) { sAncho.value = ''; sPerfil.value = ''; sRodado.value = ''; pintar(); return; }
      pintar(); sAncho.value = x.ancho; pintar(); sPerfil.value = x.perfil; pintar(); sRodado.value = x.rodado + x.sufijo; pintar();
    });
    pintar();
  });
}

function initGridVehiculo() {
  const ul = document.querySelector('[data-vgrid]');
  if (!ul) return;
  const tabs = [...document.querySelectorAll('[data-vtab]')];
  const pintar = (cat, animar) => {
    const f = cat ? { cat: [cat] } : {};
    const total = Tienda.contar(f);
    const { items } = Tienda.consultar({ filtros: f, limite: 8 });
    let html = items.map(p => cardHTML(p)).join('');
    if (items.length < 8 && items.length % 4) {
      const c = cat ? catDe(cat) : null;
      html += `<li class="card card--ir" data-animate="subir" style="opacity:0;transform:translateY(40px)"><a href="${catalogoUrl(cat ? `cat=${cat}` : '')}"><span class="card--ir__n">${total}</span><span class="card--ir__t">${c ? `Ver ${c.nombre.toLowerCase()} con filtros por medida` : 'Ver el catálogo completo'}</span><span class="card--ir__f">${ICO.flecha}</span></a></li>`;
    }
    ul.innerHTML = html;
    const ver = document.querySelector('[data-vgrid-ver]');
    if (ver) {
      ver.href = catalogoUrl(cat ? `cat=${cat}` : '');
      const s = ver.querySelector('span');
      if (s) s.textContent = cat ? `Ver todas las de ${catDe(cat).nombre.toLowerCase()}` : `Ver los ${total} modelos en el catálogo`;
    }
    if (animar) { revelarNuevos(ul); refrescarST(); }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      tabs.forEach(o => { o.setAttribute('aria-selected', String(o === t)); o.tabIndex = o === t ? 0 : -1; });
      pintar(t.dataset.vtab, true);
    });
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); const o = tabs[(i + d + tabs.length) % tabs.length]; o.click(); o.focus(); }
    });
  });
  pintar('', false);
}

function initLeerMedida() {
  const box = document.querySelector('[data-leer]');
  if (!box) return;
  const partes = [...box.querySelectorAll('[data-parte]')];
  const salida = box.querySelector('[data-leer-txt]');
  const TXT = {
    ancho: ['205', 'Ancho de la cubierta, en milímetros, de un costado al otro.'],
    perfil: ['55', 'Alto del flanco: es el 55 % del ancho. Cuanto más bajo, más deportivo y más firme.'],
    rodado: ['R16', 'Construcción radial y diámetro de la llanta: 16 pulgadas. Tiene que coincidir con tu llanta.'],
    indice: ['91V', 'Índice de carga y de velocidad: 91 aguanta 615 kg por cubierta y V llega hasta 240 km/h.'],
  };
  const mostrar = (b, foco = false) => {
    partes.forEach(o => { o.setAttribute('aria-pressed', String(o === b)); });
    const t = TXT[b.dataset.parte];
    if (salida && t) salida.innerHTML = `<b>${esc(t[0])}</b> ${esc(t[1])}`;
    if (foco) b.focus();
  };
  partes.forEach(b => b.addEventListener('click', () => mostrar(b)));
  mostrar(partes[0]);
}

function initComparador() {
  const c = document.querySelector('[data-comp]');
  if (!c) return;
  const sA = c.querySelector('[data-c-ancho]');
  const sP = c.querySelector('[data-c-perfil]');
  const sR = c.querySelector('[data-c-rodado]');
  const sN = c.querySelector('[data-c-nueva]');
  const out = c.querySelector('[data-c-res]');
  if (!sA || !sP || !sR || !sN || !out) return;
  const anchos = [];
  for (let a = 145; a <= 335; a += 10) anchos.push(String(a));
  const perfiles = [];
  for (let p = 30; p <= 85; p += 5) perfiles.push(String(p));
  const rodados = ['13', '14', '15', '16', '17', '17.5', '18', '19', '20', '22.5'];
  const ini = parseMedida(COMPARAR_DEFAULT.actual);
  sA.innerHTML = anchos.map(v => `<option value="${v}"${v === ini.ancho ? ' selected' : ''}>${v}</option>`).join('');
  sP.innerHTML = perfiles.map(v => `<option value="${v}"${v === ini.perfil ? ' selected' : ''}>${v}</option>`).join('');
  sR.innerHTML = rodados.map(v => `<option value="${v}"${v === ini.rodado ? ' selected' : ''}>R${rodadoTexto(v)}</option>`).join('');
  const todas = Tienda.indiceMedidas({});
  sN.innerHTML = CATEGORIAS.map(cat => {
    const ms = todas.filter(m => m.cats.includes(cat.id));
    return ms.length ? `<optgroup label="${esc(cat.nombre)}">${ms.map(m => `<option value="${esc(m.slug)}"${m.m === COMPARAR_DEFAULT.nueva ? ' selected' : ''}>${esc(m.m)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const pintar = () => {
    const actual = { ancho: sA.value, perfil: sP.value, rodado: sR.value };
    const nueva = todas.find(m => m.slug === sN.value) || todas[0];
    const d1 = diametro(actual);
    const d2 = diametro(nueva);
    const dif = (d2 - d1) / d1 * 100;
    const vel = 100 * d2 / d1;
    const dentro = Math.abs(dif) <= 3;
    const igual = Math.abs(dif) < 0.05;
    const pos = Math.max(0, Math.min(100, 50 + dif / 6 * 50));
    const actualTxt = `${actual.ancho}/${actual.perfil} R${actual.rodado}`;
    const llanta = actual.rodado !== nueva.rodado;
    const mm = n => `${Math.round(n).toLocaleString('es-AR')} mm`;
    const pct = n => `${n > 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')} %`;
    const veredicto = igual
      ? 'Es la misma altura: no cambia nada en el velocímetro.'
      : dentro
        ? 'Está dentro del 3 % que recomiendan los fabricantes.'
        : 'Se pasa del 3 %: no conviene sin consultarlo antes.';
    out.innerHTML = `
      <div class="comp__regla" role="img" aria-label="Diferencia de diámetro ${pct(dif)}, el margen recomendado es de 3 % para cada lado">
        <span class="comp__zona"></span><span class="comp__cero"></span>
        <span class="comp__aguja${dentro ? '' : ' fuera'}" style="left:${pos}%"><i>${pct(dif)}</i></span>
        <span class="comp__esc comp__esc--a">-6 %</span><span class="comp__esc comp__esc--b">-3 %</span><span class="comp__esc comp__esc--c">0</span><span class="comp__esc comp__esc--d">+3 %</span><span class="comp__esc comp__esc--e">+6 %</span>
      </div>
      <p class="comp__veredicto${dentro ? '' : ' fuera'}">${dentro ? ICO.check : ICO.alerta}<span>${veredicto}</span></p>
      <dl class="comp__datos">
        <div><dt>Diámetro de ${esc(actualTxt)}</dt><dd>${mm(d1)}</dd></div>
        <div><dt>Diámetro de ${esc(nueva.m)}</dt><dd>${mm(d2)}</dd></div>
        <div><dt>Con el velocímetro en 100 km/h vas a</dt><dd>${vel.toFixed(1).replace('.', ',')} km/h</dd></div>
      </dl>
      ${llanta ? `<p class="comp__nota">Ojo: ${esc(nueva.m)} va en llanta de ${rodadoTexto(nueva.rodado)} pulgadas y la tuya es de ${rodadoTexto(actual.rodado)}. Para ponerla hay que cambiar las llantas.</p>` : ''}
      <div class="comp__acciones">
        <a class="btn btn--cta" href="${catalogoUrl(`medida=${encodeURIComponent(nueva.slug)}`)}"><span>Ver cubiertas en ${esc(nueva.m)}</span></a>
        <a class="btn btn--linea" href="${esc(wspLink(`Hola Borda Neumáticos! Tengo ${actualTxt} y quiero pasar a ${nueva.m}. Me confirman si va en mi vehículo?`))}" target="_blank" rel="noopener"><span>Consultarlo por WhatsApp</span></a>
      </div>`;
  };
  [sA, sP, sR, sN].forEach(s => s.addEventListener('change', pintar));
  pintar();
}

function leerEstadoUrl() {
  const u = new URLSearchParams(location.search);
  const listaDe = (k, validos) => (u.get(k) || '').split(',').map(s => s.trim()).filter(v => validos.includes(v));
  const rodadosValidos = [...new Set(Tienda.indiceMedidas({}).map(m => m.rodado))];
  const medidasValidas = Tienda.indiceMedidas({}).map(m => m.slug);
  const medida = (u.get('medida') || '').toLowerCase();
  const orden = u.get('orden') || '';
  return {
    cat: listaDe('cat', CATEGORIAS.map(c => c.id)),
    uso: listaDe('uso', USOS.map(x => x.id)),
    rodado: listaDe('rodado', rodadosValidos),
    precio: listaDe('precio', PRECIOS.map(x => x.id)),
    medida: medidasValidas.includes(medida) ? medida : '',
    q: (u.get('q') || '').slice(0, 80),
    orden: ORDENES.some(o => o.id === orden) ? orden : 'destacados',
  };
}

function initCatalogo() {
  const root = document.querySelector('[data-catalogo]');
  if (!root) return;
  const grid = root.querySelector('[data-cat-grid]');
  const mas = root.querySelector('[data-cat-mas]');
  const vacio = root.querySelector('[data-cat-vacio]');
  const cuenta = root.querySelector('[data-cat-n]');
  const q = root.querySelector('[data-cat-q]');
  const orden = root.querySelector('[data-cat-orden]');
  const activos = root.querySelector('[data-cat-activos]');
  const finder = document.querySelector('[data-finder-catalogo]');
  const h1 = document.querySelector('[data-cat-h1]');
  const miga = document.querySelector('[data-cat-miga]');
  const bajada = document.querySelector('[data-cat-bajada]');
  const st = leerEstadoUrl();
  let cursor = null;
  const PAG = 16;
  const filtros = () => ({ cat: st.cat, uso: st.uso, rodado: st.rodado, precio: st.precio, medida: st.medida || undefined, q: st.q });
  const sincUrl = () => {
    const u = new URLSearchParams();
    if (st.cat.length) u.set('cat', st.cat.join(','));
    if (st.medida) u.set('medida', st.medida);
    if (st.rodado.length) u.set('rodado', st.rodado.join(','));
    if (st.uso.length) u.set('uso', st.uso.join(','));
    if (st.precio.length) u.set('precio', st.precio.join(','));
    if (st.q) u.set('q', st.q);
    if (st.orden !== 'destacados') u.set('orden', st.orden);
    const prod = new URLSearchParams(location.search).get('producto');
    if (prod) u.set('producto', prod);
    const s = u.toString();
    window.history.replaceState(null, '', `${location.pathname}${s ? `?${s}` : ''}`);
  };
  const sincControles = () => {
    root.querySelectorAll('[data-f]').forEach(el => {
      const lista = st[el.dataset.f] || [];
      const on = el.hasAttribute('data-unico') ? (el.value ? lista.includes(el.value) : !lista.length) : lista.includes(el.value);
      if (el.tagName === 'INPUT') el.checked = on;
      else el.setAttribute('aria-pressed', String(on));
    });
    if (q && document.activeElement !== q) q.value = st.q;
    if (orden) orden.value = st.orden;
    const vehInput = finder?.querySelector(`input[name="veh"][value="${st.cat.length === 1 ? st.cat[0] : ''}"]`);
    if (vehInput && !vehInput.checked) { vehInput.checked = true; finder.dispatchEvent(new CustomEvent('finder:refrescar')); }
  };
  const cabecera = () => {
    const c = st.cat.length === 1 ? catDe(st.cat[0]) : null;
    if (h1) h1.textContent = c ? c.titulo : 'Catálogo de neumáticos';
    if (miga) {
      const inicio = modelo() === '2' ? 'modelo-2.html' : './';
      miga.innerHTML = `<li><a href="${inicio}">Inicio</a></li>` + (c
        ? `<li><a href="${catalogoUrl()}">Catálogo</a></li><li aria-current="page">${esc(c.nombre)}</li>`
        : '<li aria-current="page">Catálogo</li>');
    }
    if (bajada) {
      const n = Tienda.contar(c ? { cat: [c.id] } : {});
      const meds = Tienda.indiceMedidas(c ? { cat: [c.id] } : {}).length;
      bajada.textContent = `${n} modelos en ${meds} medidas${c ? `: ${c.bajada.toLowerCase()}` : ''}. Elegí la medida en cada tarjeta y sumala al carrito.`;
    }
    document.title = `${c ? c.titulo : 'Catálogo de neumáticos'} — Borda Neumáticos`;
  };
  const chipsActivos = () => {
    if (!activos) return;
    const chips = [];
    if (st.medida) chips.push(['medida', '', `Medida ${Tienda.indiceMedidas({}).find(m => m.slug === st.medida)?.m || ''}`]);
    st.cat.forEach(v => chips.push(['cat', v, catDe(v).nombre]));
    st.rodado.forEach(v => chips.push(['rodado', v, `Rodado ${rodadoTexto(v)}`]));
    st.uso.forEach(v => chips.push(['uso', v, usoDe(v).nombre]));
    st.precio.forEach(v => chips.push(['precio', v, PRECIOS.find(x => x.id === v)?.nombre || v]));
    if (st.q) chips.push(['q', '', `"${st.q}"`]);
    activos.innerHTML = chips.map(([k, v, t]) => `<button type="button" class="chip-activo" data-quitar-f="${k}" data-v="${esc(v)}" aria-label="Quitar ${esc(t)}">${esc(t)} ${ICO.x}</button>`).join('');
    activos.hidden = !chips.length;
  };
  const pintar = (reset = true) => {
    if (reset) { cursor = null; grid.innerHTML = ''; }
    const r = Tienda.consultar({ filtros: filtros(), orden: st.orden, cursor, limite: PAG });
    cursor = r.cursor;
    grid.insertAdjacentHTML('beforeend', r.items.map(p => cardHTML(p, { acciones: 'completas', medida: st.medida })).join(''));
    const total = Tienda.contar(filtros());
    if (cuenta) cuenta.textContent = `${total} ${total === 1 ? 'modelo' : 'modelos'}${st.medida ? ' en tu medida' : ''}`;
    if (mas) mas.hidden = !cursor;
    if (vacio) {
      vacio.hidden = total > 0;
      const w = vacio.querySelector('[data-vacio-wsp]');
      if (w) {
        const qué = st.medida ? Tienda.indiceMedidas({}).find(m => m.slug === st.medida)?.m : st.q;
        w.href = wspLink(`Hola Borda Neumáticos! Busco cubiertas${qué ? ` en ${qué}` : ''}. Las consiguen?`);
      }
    }
    grid.hidden = total === 0;
    cabecera();
    chipsActivos();
    sincControles();
    sincUrl();
    revelarNuevos(grid);
    refrescarST();
  };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-f]');
    if (t && t.tagName === 'BUTTON') {
      const k = t.dataset.f;
      if (t.hasAttribute('data-unico')) st[k] = t.value ? [t.value] : [];
      else st[k] = st[k].includes(t.value) ? st[k].filter(v => v !== t.value) : [...st[k], t.value];
      if (k === 'cat' && st.medida && !Tienda.contar({ medida: st.medida, cat: st.cat })) st.medida = '';
      pintar();
      return;
    }
    const quitar = e.target.closest('[data-quitar-f]');
    if (quitar) {
      const k = quitar.dataset.quitarF;
      if (k === 'medida') { st.medida = ''; finder?.dispatchEvent(new CustomEvent('finder:set', { detail: '' })); }
      else if (k === 'q') st.q = '';
      else st[k] = st[k].filter(v => v !== quitar.dataset.v);
      pintar();
      return;
    }
    if (e.target.closest('[data-cat-limpiar]')) {
      Object.assign(st, { cat: [], uso: [], rodado: [], precio: [], medida: '', q: '' });
      finder?.dispatchEvent(new CustomEvent('finder:set', { detail: '' }));
      pintar();
    }
  });
  root.addEventListener('change', e => {
    const t = e.target.closest('input[data-f]');
    if (!t) return;
    const k = t.dataset.f;
    st[k] = [...root.querySelectorAll(`input[data-f="${k}"]:checked`)].map(i => i.value);
    pintar();
  });
  let tq = 0;
  q?.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { st.q = q.value.trim().slice(0, 80); pintar(); }, 220); });
  q?.closest('form')?.addEventListener('submit', e => { e.preventDefault(); st.q = q.value.trim().slice(0, 80); pintar(); });
  orden?.addEventListener('change', () => { st.orden = orden.value; pintar(); });
  mas?.addEventListener('click', () => {
    const antes = grid.children.length;
    pintar(false);
    grid.children[antes]?.querySelector('a, button')?.focus({ preventScroll: true });
  });
  document.addEventListener('finder:medida', e => { st.medida = e.detail; pintar(); });
  document.addEventListener('finder:veh', e => { st.cat = e.detail ? [e.detail] : []; if (st.medida && !Tienda.contar({ medida: st.medida, cat: st.cat })) st.medida = ''; pintar(); });
  if (st.medida) finder?.dispatchEvent(new CustomEvent('finder:set', { detail: st.medida }));
  if (location.hash === '#buscar') setTimeout(() => q?.focus(), 300);
  pintar();
}

function initFiltrosMovil() {
  const panel = document.querySelector('[data-filtros]');
  const abrir = document.querySelector('[data-filtros-abrir]');
  if (!panel || !abrir) return;
  const cerrarBtns = document.querySelectorAll('[data-filtros-cerrar]');
  const mq = window.matchMedia('(max-width: 900px)');
  const cerrar = () => { panel.classList.remove('open'); document.body.classList.remove('no-scroll'); abrir.setAttribute('aria-expanded', 'false'); if (mq.matches) panel.setAttribute('inert', ''); };
  const abrirF = () => { panel.removeAttribute('inert'); panel.classList.add('open'); document.body.classList.add('no-scroll'); abrir.setAttribute('aria-expanded', 'true'); panel.querySelector('input, button, select')?.focus(); };
  abrir.addEventListener('click', abrirF);
  cerrarBtns.forEach(b => b.addEventListener('click', () => { cerrar(); abrir.focus(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) { cerrar(); abrir.focus(); } });
  const sync = () => { if (mq.matches) { if (!panel.classList.contains('open')) panel.setAttribute('inert', ''); } else { panel.removeAttribute('inert'); panel.classList.remove('open'); } };
  mq.addEventListener('change', sync);
  sync();
}

function trapFocus(cont, e) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

let volverFoco = null;
function abrirQuick(id, medidaSel = '') {
  const modal = document.getElementById('quick');
  const p = getProducto(id);
  if (!modal || !p) return;
  const body = modal.querySelector('[data-quick-body]');
  let sel = medidaInicial(p, medidaSel);
  const j = juegoDe(p);
  const relacionados = Tienda.consultar({ filtros: { cat: [p.cat], excluir: [p.id] }, limite: 3 }).items;
  body.dataset.qId = p.id;
  body.innerHTML = `
    <div class="quick__foto"><img src="${imgGrande(p)}" alt="${esc(p.nombre)}" width="1000" height="1000"><span data-q-rotulo></span></div>
    <div class="quick__info">
      <p class="quick__meta">${esc(catDe(p.cat).nombre)} · ${esc(usoDe(p.uso).nombre)}</p>
      <h2 class="quick__nombre">${esc(p.nombre)}</h2>
      <p class="quick__corto">${esc(p.corto)}</p>
      <fieldset class="quick__medidas"><legend>Elegí la medida</legend>
        ${p.medidas.map(m => {
          const s = slugMedida(m.m);
          return `<label class="med-op"><input type="radio" name="q-medida" value="${esc(s)}"${s === sel ? ' checked' : ''}${m.stock <= 0 ? ' disabled' : ''}><span class="med-op__m">${esc(m.m)}</span><span class="med-op__ic">${esc(m.ic)}</span><span class="med-op__p">${formatearPrecio(m.precio)}</span></label>`;
        }).join('')}
      </fieldset>
      <p class="quick__precio"><b data-q-precio></b><span>c/u</span><small data-q-juego></small></p>
      <p class="quick__stock" data-q-stock></p>
      <div class="quick__acciones">${stepperHTML()}<button type="button" class="btn btn--cta" data-q-add>${ICO.carro}<span>Agregar al carrito</span></button><button type="button" class="btn btn--linea" data-q-comprar><span>Comprar ahora</span></button></div>
      <p class="quick__desc">${esc(p.desc)}</p>
      <dl class="quick__specs">${p.specs.map(s => `<div><dt>${esc(s[0])}</dt><dd>${esc(s[1])}</dd></div>`).join('')}</dl>
      <a class="quick__wsp" data-q-wsp target="_blank" rel="noopener">${ICO.wsp}<span>Consultar esta medida por WhatsApp</span></a>
      ${relacionados.length ? `<div class="quick__rel"><p class="quick__rel-t">También para ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-q-rel="${esc(r.id)}"><img src="${imgChica(r)}" alt="" width="64" height="64"><span>${esc(r.nombre)}<small>desde ${formatearPrecio(desde(r))}</small></span></button></li>`).join('')}</ul></div>` : ''}
    </div>`;
  const n = body.querySelector('.stepper__n');
  const pintar = () => {
    const m = getMedida(p, sel);
    body.querySelector('[data-q-rotulo]').innerHTML = rotuloHTML(m, 'rotulo--grande');
    body.querySelector('[data-q-precio]').textContent = formatearPrecio(m.precio);
    body.querySelector('[data-q-juego]').textContent = `${j.txt}: ${formatearPrecio(m.precio * j.n)}`;
    body.querySelector('[data-q-stock]').textContent = m.stock <= 4 ? `Quedan pocas en ${m.m}: te confirmamos por WhatsApp` : `Hay stock en ${m.m}`;
    body.querySelector('[data-q-wsp]').href = wspLink(`Hola Borda Neumáticos! Quiero consultar por ${p.nombre} en ${m.m}.`);
    if (Number(n.textContent) > m.stock) n.textContent = String(m.stock);
  };
  body.querySelectorAll('input[name="q-medida"]').forEach(r => r.addEventListener('change', () => { sel = r.value; pintar(); }));
  body.querySelectorAll('[data-q-rel]').forEach(b => b.addEventListener('click', () => abrirQuick(b.dataset.qRel)));
  const agregar = () => {
    const qty = Number(n.textContent) || 1;
    if (Cart.add(p, sel, qty)) showToast(`Sumaste ${unidades(qty)} en ${getMedida(p, sel).m}`);
  };
  body.querySelector('[data-q-add]').addEventListener('click', agregar);
  body.querySelector('[data-q-comprar]').addEventListener('click', () => { agregar(); cerrarQuick(); openCartDrawer(); });
  pintar();
  if (modal.hidden) volverFoco = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => modal.classList.add('open'));
  modal.querySelector('.quick__cerrar')?.focus();
  const u = new URLSearchParams(location.search);
  u.set('producto', p.id);
  window.history.replaceState(null, '', `${location.pathname}?${u.toString()}`);
}

function cerrarQuick() {
  const modal = document.getElementById('quick');
  if (!modal || modal.hidden) return;
  modal.classList.remove('open');
  modal.hidden = true;
  document.body.classList.remove('no-scroll');
  const u = new URLSearchParams(location.search);
  u.delete('producto');
  const s = u.toString();
  window.history.replaceState(null, '', `${location.pathname}${s ? `?${s}` : ''}`);
  if (volverFoco && document.contains(volverFoco)) volverFoco.focus();
}

function initQuick() {
  const modal = document.getElementById('quick');
  if (!modal) return;
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-quick-cerrar]')) cerrarQuick(); });
  modal.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarQuick(); trapFocus(modal.querySelector('.quick__caja'), e); });
  const id = new URLSearchParams(location.search).get('producto');
  if (id && getProducto(id)) abrirQuick(id, new URLSearchParams(location.search).get('medida') || '');
}

function lineasHTML() {
  return Cart.get().map(i => {
    const p = getProducto(i.id);
    const m = getMedida(p, i.m);
    if (!p || !m) return '';
    return `<li class="linea" data-linea="${esc(p.id)}" data-m="${esc(i.m)}">
      <img src="${imgChica(p)}" alt="" width="76" height="76">
      <div class="linea__info"><p class="linea__nombre">${esc(p.nombre)}</p>${rotuloHTML(m, 'rotulo--chico')}<p class="linea__meta">${i.qty} × ${formatearPrecio(m.precio)}</p>
        <div class="stepper stepper--chico"><button type="button" class="stepper__btn" data-linea-step="-1" aria-label="Restar una"${i.qty <= 1 ? ' disabled' : ''}>${ICO.menos}</button><span class="stepper__n">${i.qty}</span><button type="button" class="stepper__btn" data-linea-step="1" aria-label="Sumar una"${i.qty >= m.stock ? ' disabled' : ''}>${ICO.mas}</button></div>
      </div>
      <div class="linea__der"><p class="linea__total">${formatearPrecio(m.precio * i.qty)}</p><button type="button" class="linea__quitar" data-quitar aria-label="Quitar ${esc(p.nombre)} ${esc(m.m)}">${ICO.x}</button></div>
    </li>`;
  }).join('');
}

function pedidoWsp() {
  const items = Cart.get();
  if (!items.length) return wspLink();
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    const m = getMedida(p, i.m);
    return p && m ? `- ${i.qty} x ${p.nombre} ${m.m} ${m.ic}: ${formatearPrecio(m.precio * i.qty)}` : '';
  }).filter(Boolean);
  return wspLink(`Hola Borda Neumáticos! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}\nMe confirman stock y cómo coordinamos la entrega?`);
}

let drawerVolver = null;
function openCartDrawer() {
  const d = document.getElementById('drawer');
  if (!d) return;
  if (d.hidden) drawerVolver = document.activeElement;
  d.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => d.classList.add('open'));
  d.querySelector('.drawer__cerrar')?.focus();
}
function closeCartDrawer() {
  const d = document.getElementById('drawer');
  if (!d || d.hidden) return;
  d.classList.remove('open');
  document.body.classList.remove('no-scroll');
  setTimeout(() => { d.hidden = true; }, reduceMotion ? 0 : 340);
  if (drawerVolver && document.contains(drawerVolver)) drawerVolver.focus();
}

function initDrawer() {
  const d = document.getElementById('drawer');
  if (!d) return;
  const lista = d.querySelector('[data-drawer-lista]');
  const vacio = d.querySelector('[data-drawer-vacio]');
  const pie = d.querySelector('[data-drawer-pie]');
  const n = d.querySelector('[data-drawer-n]');
  const pintar = () => {
    const items = Cart.get();
    lista.innerHTML = lineasHTML();
    vacio.hidden = items.length > 0;
    pie.hidden = !items.length;
    lista.hidden = !items.length;
    const c = Cart.count();
    if (n) n.textContent = c ? `(${c})` : '';
    const tot = d.querySelector('[data-drawer-total]');
    if (tot) tot.textContent = formatearPrecio(Cart.total());
    const w = d.querySelector('[data-drawer-wsp]');
    if (w) w.href = pedidoWsp();
  };
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-drawer-cerrar]')) { closeCartDrawer(); return; }
    const li = e.target.closest('[data-linea]');
    const step = e.target.closest('[data-linea-step]');
    if (li && step) {
      const it = Cart.get().find(i => i.id === li.dataset.linea && i.m === li.dataset.m);
      if (it) Cart.setQty(it.id, it.m, it.qty + Number(step.dataset.lineaStep));
    }
    if (li && e.target.closest('[data-quitar]')) Cart.remove(li.dataset.linea, li.dataset.m);
    if (e.target.closest('[data-finalizar]')) showToast('¡Genial! El pago online se activa al pasar la web a producción.');
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') closeCartDrawer(); trapFocus(d.querySelector('.drawer__panel'), e); });
  document.querySelectorAll('[data-abrir-carrito]').forEach(b => b.addEventListener('click', openCartDrawer));
  document.addEventListener('cart:updated', pintar);
  pintar();
}

function initTarjetas() {
  document.addEventListener('change', e => {
    const s = e.target.closest('[data-medida-sel]');
    if (s) actualizarCard(s.closest('[data-card]'));
  });
  document.addEventListener('click', e => {
    const card = e.target.closest('[data-card]');
    const quick = e.target.closest('[data-quick]');
    if (card && quick) {
      e.preventDefault();
      abrirQuick(card.dataset.card, card.querySelector('[data-medida-sel]')?.value || '');
      return;
    }
    const step = e.target.closest('[data-stepper] [data-step]');
    if (step && !step.closest('.quick')) {
      const nEl = step.closest('[data-stepper]').querySelector('.stepper__n');
      const p = getProducto(card?.dataset.card);
      const m = p ? getMedida(p, card.querySelector('[data-medida-sel]')?.value) : null;
      const max = m?.stock ?? 99;
      nEl.textContent = String(Math.max(1, Math.min(max, (Number(nEl.textContent) || 1) + Number(step.dataset.step))));
      return;
    }
    if (step && step.closest('.quick')) {
      const caja = step.closest('[data-quick-body]');
      const p = getProducto(caja?.dataset.qId);
      const m = p ? getMedida(p, caja.querySelector('input[name="q-medida"]:checked')?.value) : null;
      const nEl = step.closest('[data-stepper]').querySelector('.stepper__n');
      nEl.textContent = String(Math.max(1, Math.min(m?.stock ?? 99, (Number(nEl.textContent) || 1) + Number(step.dataset.step))));
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add && card) {
      const p = getProducto(card.dataset.card);
      const slug = card.querySelector('[data-medida-sel]')?.value;
      const qty = Number(card.querySelector('.stepper__n')?.textContent) || 1;
      if (p && Cart.add(p, slug, qty)) {
        showToast(`Sumaste ${unidades(qty)} en ${getMedida(p, slug).m}`);
        add.classList.remove('ok'); void add.offsetWidth; add.classList.add('ok');
      }
    }
  });
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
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
  cart?.addEventListener('click', openCartDrawer);
  sync();
}

function initRuedas() {
  const anillos = [...document.querySelectorAll('[data-gira]')];
  if (!anillos.length || reduceMotion) return;
  let frame = 0;
  const update = () => {
    frame = 0;
    const y = window.scrollY;
    anillos.forEach(a => { a.style.transform = `rotate(${(y * 0.12) % 360}deg)`; });
  };
  window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
  update();
}

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const img = hero.querySelector('[data-hero-img]');
  if (img) tl.from(img, { scale: 1.08, duration: 1.8 }, 0);
  tl.from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.1)
    .from(hero.querySelectorAll('h1'), { x: -36, skewX: -6, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.2)
    .from(hero.querySelectorAll('.hero-lead'), { y: 26, opacity: 0, duration: 1 }, 0.42)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 22, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.veh'), { y: 48, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.5)
    .from(hero.querySelectorAll('.sello, .hero-badge'), { scale: 0.92, opacity: 0, duration: 1.1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.7);
}

function initParallax() {
  if (reduceMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const foto = document.querySelector('.hero-estudio__foto img');
  if (foto && window.matchMedia('(min-width: 861px)').matches) gsap.to(foto, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.hero-estudio', start: 'top top', end: 'bottom top', scrub: true } });
  document.querySelectorAll('[data-parallax]').forEach(el => {
    gsap.fromTo(el, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

if (ES_NAV) {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
  Cart.syncStock();
  initModelBarScroll();
  initRail();
  initGridVehiculo();
  initFinder();
  initCatalogo();
  initVehiculos();
  initCuentas();
  initLeerMedida();
  initComparador();
  initReveals();
  initNav();
  initCatsMenu();
  initFiltrosMovil();
  initTarjetas();
  initQuick();
  initDrawer();
  initFloats();
  initRuedas();
  initHeroMotion();
  initParallax();
  updateCartBadge();
  document.addEventListener('cart:updated', updateCartBadge);
  if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());
}
