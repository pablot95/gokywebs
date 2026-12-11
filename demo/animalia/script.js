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

const WSP = '5493794029329';
const WSP_TEXTO = 'Hola Animalia! Vi la web y quiero hacer una consulta.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const ESPECIES = [
  { id: 'perro', nombre: 'Perros', uno: 'perro', img: 'retrato-perro' },
  { id: 'gato', nombre: 'Gatos', uno: 'gato', img: 'retrato-gato' },
];

const CATEGORIAS = [
  { id: 'alimentos', nombre: 'Alimento balanceado', corto: 'Alimento', bajada: 'Cachorro, adulto y castrado', img: 'p-alimento-perro-adulto' },
  { id: 'farmacia', nombre: 'Farmacia veterinaria', corto: 'Farmacia', bajada: 'Antiparasitarios y cuidado', img: 'p-comprimido-antipulgas' },
  { id: 'higiene', nombre: 'Higiene y cuidado', corto: 'Higiene', bajada: 'Baño, cepillado y piedras', img: 'p-shampoo-piel-sensible' },
  { id: 'accesorios', nombre: 'Paseo y descanso', corto: 'Paseo y descanso', bajada: 'Pretales, camas y transporte', img: 'p-pretal-acolchado' },
  { id: 'juguetes', nombre: 'Juguetes', corto: 'Juguetes', bajada: 'Para morder, correr y cazar', img: 'p-aro-de-arrastre' },
];

const PRECIOS = [
  { id: 'hasta10', nombre: 'Hasta $10.000', min: 0, max: 10000 },
  { id: '10a30', nombre: '$10.000 a $30.000', min: 10000, max: 30000 },
  { id: 'mas30', nombre: 'Más de $30.000', min: 30000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'nombre', nombre: 'Nombre (A-Z)' },
];

const NECESIDADES = [
  { id: 'pulgas', nombre: 'Pulgas y garrapatas' },
  { id: 'internos', nombre: 'Parásitos internos' },
  { id: 'piel', nombre: 'Piel, pelo y baño' },
  { id: 'edad', nombre: 'Comida según la edad' },
  { id: 'articulaciones', nombre: 'Articulaciones y descanso' },
];

const GUIA = {
  pulgas: {
    perro: 'La dosis de la pipeta, el comprimido o el collar va según el peso: pesalo antes de elegir. Si convive con gatos, avisanos, porque no todos los antiparasitarios para perros sirven para ellos.',
    gato: 'Usá siempre productos hechos para gatos: algunos antiparasitarios de perro les hacen mal. La pipeta se elige según su peso y se aplica en la nuca, donde no se puede lamer.',
  },
  internos: {
    perro: 'El antiparasitario interno se da según el peso y cada cierto tiempo. Si es cachorro el plan es distinto: consultanos antes de darle la primera dosis.',
    gato: 'En gatos el comprimido también va por peso. Si sale al exterior o convive con otros animales conviene repetirlo más seguido: te decimos cada cuánto.',
  },
  piel: {
    perro: 'Para el baño en casa, shampoo suave y un buen cepillado antes de mojarlo. Si se rasca mucho o tiene zonas sin pelo, mejor una consulta antes de probar productos.',
    gato: 'El cepillado frecuente evita las bolas de pelo. Si tiene caspa, costras o se lame una zona sin parar, escribinos antes de comprar nada.',
  },
  edad: {
    perro: 'Alimento de cachorro hasta el año (hasta los 18 meses en razas grandes) y después adulto según el tamaño. El cambio se hace de a poco, mezclando durante una semana.',
    gato: 'Alimento de gatito hasta el año y después adulto. Si está castrado, un alimento para castrados ayuda a cuidar el peso.',
  },
  articulaciones: {
    perro: 'Si le cuesta levantarse o subir escaleras, un suplemento articular y una cama firme lo ayudan, pero primero conviene revisarlo en consulta.',
    gato: 'Los gatos disimulan el dolor: si dejó de subir a lugares altos, consultanos antes de darle cualquier suplemento.',
  },
};

const QTY_MAX = 20;

const PRODUCTOS = [
  { id: 'alimento-perro-adulto', num: 1, nombre: 'Alimento balanceado perro adulto, razas medianas y grandes', cat: 'alimentos', esp: ['perro'], nec: ['edad'], varTipo: 'Presentación', vars: [['3 kg', 16900], ['7,5 kg', 34900], ['15 kg', 59900]], desc: 'Croquetas para perros adultos de razas medianas y grandes. Elegí la bolsa según cuánto come por día.', alt: 'Comedero blanco con alimento balanceado sobre un piso de madera' },
  { id: 'pipeta-perro', num: 2, nombre: 'Pipeta antipulgas y garrapatas para perros', cat: 'farmacia', esp: ['perro'], nec: ['pulgas'], varTipo: 'Peso del perro', dosis: true, vars: [['Hasta 10 kg', 9900], ['10 a 20 kg', 11900], ['20 a 40 kg', 13900], ['40 a 60 kg', 15900]], desc: 'Se aplica en la nuca, sobre la piel. La dosis depende del peso: elegí el rango de tu perro o consultá antes.', alt: 'Veterinario revisando el cuello de un perro pomerania sobre la camilla' },
  { id: 'alimento-gato-castrado', num: 3, nombre: 'Alimento balanceado gato castrado', cat: 'alimentos', esp: ['gato'], nec: ['edad'], varTipo: 'Presentación', vars: [['1,5 kg', 13400], ['3 kg', 24900], ['7,5 kg', 52900]], desc: 'Alimento para gatos adultos castrados, pensado para cuidar el peso.', alt: 'Gato negro de ojos amarillos frente a un comedero celeste con alimento' },
  { id: 'comprimido-antipulgas', num: 4, nombre: 'Comprimido masticable antipulgas y garrapatas', cat: 'farmacia', esp: ['perro'], nec: ['pulgas'], varTipo: 'Peso del perro', dosis: true, nuevo: true, vars: [['2 a 4,5 kg', 38900], ['4,5 a 10 kg', 41900], ['10 a 20 kg', 45900], ['20 a 40 kg', 49900]], desc: 'Comprimido masticable que se da con la comida. Elegí el rango de peso de tu perro; si está entre dos, consultanos.', alt: 'Manos sacando comprimidos blancos de un blíster' },
  { id: 'pretal-acolchado', num: 5, nombre: 'Pretal acolchado con anilla para correa', cat: 'accesorios', esp: ['perro'], nec: [], varTipo: 'Talle', vars: [['S', 15900], ['M', 17900], ['L', 19900]], desc: 'Pretal acolchado y regulable, con anilla en la espalda para enganchar la correa. Medí el contorno del pecho antes de elegir el talle.', alt: 'Perro con pretal violeta acolchado sentado en la nieve' },
  { id: 'piedras-sanitarias', num: 6, nombre: 'Piedras sanitarias aglomerantes', cat: 'higiene', esp: ['gato'], nec: [], varTipo: 'Presentación', vars: [['4 kg', 7400], ['8 kg', 13400]], desc: 'Forman bloques al contacto con el líquido y se sacan fácil con la pala.', alt: 'Gato blanco y naranja saliendo de una bandeja sanitaria' },
  { id: 'cama-acolchada', num: 7, nombre: 'Cama acolchada con borde', cat: 'accesorios', esp: ['perro', 'gato'], nec: ['articulaciones'], varTipo: 'Tamaño', vars: [['Chica · 50 cm', 24900], ['Mediana · 70 cm', 32900], ['Grande · 90 cm', 42900]], desc: 'Cama con borde para apoyar la cabeza y base acolchada. La funda se saca para lavar.', alt: 'Perro marrón acostado en una cama rayada con borde' },
  { id: 'shampoo-piel-sensible', num: 8, nombre: 'Shampoo para piel sensible', cat: 'higiene', esp: ['perro'], nec: ['piel'], varTipo: 'Presentación', vars: [['250 ml', 7900], ['500 ml', 12900]], desc: 'Shampoo suave para el baño en casa. Enjuagá bien y secalo del todo antes de que salga.', alt: 'Perro blanco mojado en la bañera mirando a cámara' },
  { id: 'alimento-cachorro', num: 9, nombre: 'Alimento balanceado cachorro', cat: 'alimentos', esp: ['perro'], nec: ['edad'], varTipo: 'Presentación', vars: [['3 kg', 18900], ['7,5 kg', 38900], ['15 kg', 66900]], desc: 'Croquetas chicas para cachorros. Hasta el año, o hasta los 18 meses en razas grandes.', alt: 'Cachorro dorado comiendo croquetas al sol' },
  { id: 'alimento-gato-adulto', num: 10, nombre: 'Alimento balanceado gato adulto', cat: 'alimentos', esp: ['gato'], nec: ['edad'], varTipo: 'Presentación', vars: [['1,5 kg', 11900], ['3 kg', 21900], ['7,5 kg', 47900]], desc: 'Alimento completo para gatos adultos. Dejá siempre agua fresca al lado del comedero.', alt: 'Gato gris comiendo de un comedero verde' },
  { id: 'antiparasitario-interno', num: 11, nombre: 'Antiparasitario interno en comprimidos', cat: 'farmacia', esp: ['perro', 'gato'], nec: ['internos'], varTipo: 'Peso', dosis: true, vars: [['Gatos hasta 5 kg', 4400], ['Perros hasta 10 kg', 4900], ['Perros 10 a 20 kg', 6400], ['Perros 20 a 40 kg', 8900]], desc: 'Comprimidos para desparasitar por dentro. La dosis va por peso y se repite según lo que indique la veterinaria.', alt: 'Dos comprimidos blancos en la palma de una mano' },
  { id: 'pipeta-gato', num: 12, nombre: 'Pipeta antipulgas para gatos', cat: 'farmacia', esp: ['gato'], nec: ['pulgas'], varTipo: 'Peso del gato', dosis: true, vars: [['Hasta 4 kg', 8900], ['4 a 8 kg', 10400]], desc: 'Pipeta hecha para gatos: no uses una de perro. Se aplica en la nuca, donde no llega a lamerse.', alt: 'Gato blanco de pelo largo sostenido por una veterinaria con guantes' },
  { id: 'collar-antiparasitario', num: 13, nombre: 'Collar antiparasitario para perros', cat: 'farmacia', esp: ['perro'], nec: ['pulgas'], varTipo: 'Talle', vars: [['Chico y mediano', 14900], ['Grande', 17900]], desc: 'Collar que se ajusta dejando dos dedos de espacio y se corta el sobrante.', alt: 'Perro de pelo rojizo con collar negro mirando de perfil' },
  { id: 'suplemento-articular', num: 14, nombre: 'Suplemento articular para perros y gatos', cat: 'farmacia', esp: ['perro', 'gato'], nec: ['articulaciones'], varTipo: 'Presentación', dosis: true, vars: [['30 comprimidos', 14900], ['60 comprimidos', 24900]], desc: 'Suplemento para acompañar el cuidado de las articulaciones en mascotas mayores. La dosis la indica la veterinaria según el peso.', alt: 'Comprimidos amarillos apilados sobre un fondo claro' },
  { id: 'limpiador-oidos', num: 15, nombre: 'Limpiador de oídos para perros y gatos', cat: 'farmacia', esp: ['perro', 'gato'], nec: ['piel'], varTipo: 'Presentación', vars: [['120 ml', 8900]], desc: 'Para la limpieza de rutina del pabellón de la oreja. Si hay olor fuerte o dolor, consultá antes de usarlo.', alt: 'Veterinaria limpiando la oreja de un gato atigrado' },
  { id: 'cepillo-deslanador', num: 16, nombre: 'Cepillo deslanador de cerdas metálicas', cat: 'higiene', esp: ['perro', 'gato'], nec: ['piel'], varTipo: 'Tamaño', vars: [['Chico', 9900], ['Grande', 12900]], desc: 'Saca el pelo muerto y evita los nudos. Cepillá a favor del pelo, sin apretar.', alt: 'Mano cepillando el pelo largo de un perro blanco' },
  { id: 'galletitas-horneadas', num: 17, nombre: 'Galletitas horneadas para perro', cat: 'alimentos', esp: ['perro'], nec: [], varTipo: 'Presentación', vars: [['500 g', 6900], ['1 kg', 12400]], desc: 'Galletitas con forma de hueso para premiar en el paseo o en el adiestramiento.', alt: 'Galletitas con forma de hueso en un comedero de acero' },
  { id: 'rascador-con-plataforma', num: 18, nombre: 'Rascador de sisal con plataforma', cat: 'accesorios', esp: ['gato'], nec: [], varTipo: 'Altura', vars: [['70 cm', 36900]], desc: 'Poste de sisal con plataforma arriba para que se afile las uñas y descanse en altura.', alt: 'Gato naranja acostado sobre un rascador con plataforma' },
  { id: 'alimento-raza-pequena', num: 19, nombre: 'Alimento balanceado perro adulto, razas pequeñas', cat: 'alimentos', esp: ['perro'], nec: ['edad'], varTipo: 'Presentación', vars: [['1 kg', 8900], ['3 kg', 19900], ['7,5 kg', 41900]], desc: 'Croquetas más chicas, pensadas para perros adultos de razas pequeñas.', alt: 'Perro marrón comiendo de un comedero blanco' },
  { id: 'transportadora', num: 20, nombre: 'Bolso transportador con ventana de red', cat: 'accesorios', esp: ['perro', 'gato'], nec: [], varTipo: 'Tamaño', vars: [['Hasta 6 kg', 39900]], desc: 'Bolso con ventana de red y manijas, para la visita al consultorio o un viaje corto.', alt: 'Chihuahua asomado de un bolso transportador marrón' },
  { id: 'cortaunas', num: 21, nombre: 'Cortaúñas tipo alicate', cat: 'higiene', esp: ['perro', 'gato'], nec: [], varTipo: 'Tamaño', vars: [['Único', 8400]], desc: 'Cortá solo la punta clara de la uña. Si son oscuras o tenés dudas, lo hacemos en la peluquería.', alt: 'Cortaúñas recortando la uña de la pata de un perro' },
  { id: 'aro-de-arrastre', num: 22, nombre: 'Aro de arrastre para perros', cat: 'juguetes', esp: ['perro'], nec: [], varTipo: 'Tamaño', vars: [['Chico', 5900], ['Grande', 7900]], desc: 'Aro flexible para tirar y traer. Guardalo después de jugar para que no lo muerda sin control.', alt: 'Caniche corriendo por el pasto con un aro lila en la boca' },
  { id: 'juguete-plumas', num: 23, nombre: 'Juguete con plumas y cascabel', cat: 'juguetes', esp: ['gato'], nec: [], varTipo: 'Modelo', vars: [['Único', 3900]], desc: 'Juguete liviano con plumas para que cace y salte dentro de casa.', alt: 'Pata de gato jugando con un juguete de plumas sobre una alfombra' },
  { id: 'mordillo-de-goma', num: 24, nombre: 'Mordillo de goma resistente', cat: 'juguetes', esp: ['perro'], nec: [], varTipo: 'Tamaño', vars: [['Mediano', 6900], ['Grande', 8900]], desc: 'Mordillo de goma con relieve para los que muerden todo. Elegilo más grande que su boca.', alt: 'Perro boston terrier mordiendo un mordillo amarillo' },
];

const DESTACADOS = ['alimento-perro-adulto', 'pipeta-perro', 'alimento-gato-castrado', 'comprimido-antipulgas', 'pretal-acolchado', 'piedras-sanitarias', 'cama-acolchada', 'shampoo-piel-sensible'];

PRODUCTOS.forEach(p => { p.img = `p-${p.id}`; });

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const espDe = id => ESPECIES.find(e => e.id === id) || null;
const necDe = id => NECESIDADES.find(n => n.id === id) || null;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const varValida = (p, v) => { const n = Math.round(Number(v)); return Number.isInteger(n) && n >= 0 && n < p.vars.length ? n : 0; };
const precioDe = (p, v = 0) => p.vars[varValida(p, v)][1];
const precioBase = p => Math.min(...p.vars.map(x => x[1]));
const espTxt = p => (p.esp.length > 1 ? 'Perros y gatos' : espDe(p.esp[0])?.nombre || '');

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, catDe(p.cat).nombre, p.cat, p.desc, p.varTipo,
    ...(p.esp || []).map(e => espDe(e)?.nombre || e),
    ...(p.nec || []).map(n => necDe(n)?.nombre || n),
    ...p.vars.map(v => v[0]),
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), esp = lista(f.esp), nec = lista(f.nec), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (esp.length && !esp.some(e => p.esp.includes(e))) return false;
    if (nec.length && !nec.some(n => (p.nec || []).includes(n))) return false;
    if (precio.length && !precio.some(id => { const r = PRECIOS.find(x => x.id === id); return r && precioBase(p) >= r.min && precioBase(p) < r.max; })) return false;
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
  KEY: 'animalia_cart',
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
  cruz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const modelo = () => (ES_NAV && document.body?.dataset.modelo === '2' ? '2' : '1');
const catalogoUrl = () => (modelo() === '2' ? 'catalogo-2.html' : 'catalogo.html');

function badgeHTML(p) {
  if (p.nuevo) return '<span class="ficha__etiqueta">Nuevo</span>';
  if (p.dosis) return '<span class="ficha__etiqueta ficha__etiqueta--dosis">Dosis por peso</span>';
  return '';
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', clase = '' } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(28px)', der: 'opacity:0;transform:translateX(36px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  const varios = p.vars.length > 1;
  return `<${tag} class="card${clase ? ` ${clase}` : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200">
      ${badgeHTML(p)}
    </button>
    <div class="ficha__info">
      <p class="ficha__cat">${esc(catDe(p.cat).corto)} · ${esc(espTxt(p))}</p>
      <h3 class="ficha__nombre"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="ficha__var">${esc(p.vars[0][0])}${varios ? ` <button type="button" class="ficha__cambiar" data-qv="${esc(p.id)}">${p.dosis ? 'Elegir peso' : 'Cambiar'}</button>` : ''}</p>
      <div class="ficha__compra">
        <p class="ficha__precio">${varios ? '<span>desde</span> ' : ''}<strong>${formatearPrecio(precioDe(p, 0))}</strong></p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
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
  document.querySelectorAll('[data-cuenta-esp]').forEach(el => {
    const n = Tienda.contar({ esp: [el.dataset.cuentaEsp] });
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
  if (grid) grid.innerHTML = porIds(DESTACADOS).map(p => cardHTML(p)).join('');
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
const detalleLinea = (p, i) => `${p.varTipo}: ${p.vars[varValida(p, i.v)][0]}`;
function pedidoTexto(items = Cart.get()) {
  const lineas = items.map(i => {
    const p = getProducto(i.id);
    return `- ${i.qty} x ${p.nombre} (${detalleLinea(p, i)}): ${formatearPrecio(precioDe(p, i.v) * i.qty)}`;
  });
  return `Hola Animalia! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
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
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="-1" aria-label="Restar uno de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${clave}" data-paso="1" aria-label="Sumar uno de ${esc(p.nombre)}"${i.qty >= QTY_MAX ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioDe(p, i.v) * i.qty)}</p>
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

function agregar(id, qty, { v = 0, comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  const vi = varValida(p, v);
  const n = Cart.add(p, Math.max(1, qty || 1), vi);
  if (!n) showToast(`Ya tenés ${QTY_MAX} iguales en el carrito. Para más, escribinos por WhatsApp.`);
  else if (!comprar) showToast(`${p.nombre} (${p.vars[vi][0]}) quedó en tu carrito.`);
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
      agregar(id, Number(cant?.value) || 1, { v: Number(btn.dataset.v) || 0, comprar: btn.hasAttribute('data-comprar'), origen: btn });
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

const QV = { el: null, panel: null, cont: null, foco: null, id: null };
function qvHTML(p) {
  const relacionados = Tienda.consultar({ filtros: { cat: p.cat, esp: p.esp, excluir: p.id }, limite: 3 }).items;
  const datos = [
    ['Para', espTxt(p)],
    ['Categoría', catDe(p.cat).nombre],
    ...(p.nec.length ? [['Sirve para', p.nec.map(n => necDe(n)?.nombre).filter(Boolean).join(' · ')]] : []),
  ];
  const chips = p.vars.map(([n, precio], i) => `<label class="var-chip"><input type="radio" name="qv-var" value="${i}"${i === 0 ? ' checked' : ''}><span>${esc(n)}<small>${formatearPrecio(precio)}</small></span></label>`).join('');
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="960" height="1200"><p class="qv__nota">Foto ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(catDe(p.cat).nombre)} · ${esc(espTxt(p))}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__precio"><strong data-qv-precio>${formatearPrecio(precioDe(p, 0))}</strong></p>
    <form class="conf" data-qv-form novalidate>
      <fieldset class="conf__grupo"><legend>${esc(p.varTipo)}</legend><div class="conf__chips">${chips}</div></fieldset>
    </form>
    ${p.dosis ? `<p class="qv__dosis">${ICO.cruz}<span>La dosis va según el peso. Si no sabés cuánto pesa o está entre dos rangos, consultá a la veterinaria antes de comprar.</span></p>` : ''}
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar uno">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${QTY_MAX}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar uno">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" data-qv-wsp href="${wspLink(`Hola Valeria! Tengo una consulta sobre ${p.nombre} (${p.vars[0][0]}).`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar a la veterinaria</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">También te puede servir</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="960" height="1200"><span>${esc(r.nombre)}</span><small>${r.vars.length > 1 ? 'desde ' : ''}${formatearPrecio(precioDe(r, 0))}</small></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
function syncQV() {
  const p = getProducto(QV.id);
  if (!p) return 0;
  const v = varValida(p, QV.cont.querySelector('[name="qv-var"]:checked')?.value);
  const precio = QV.cont.querySelector('[data-qv-precio]');
  if (precio) precio.textContent = formatearPrecio(precioDe(p, v));
  const wsp = QV.cont.querySelector('[data-qv-wsp]');
  if (wsp) wsp.href = wspLink(`Hola Valeria! Tengo una consulta sobre ${p.nombre} (${p.vars[v][0]}).`);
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

function guiaResultado(esp, nec) {
  const e = ESPECIES.some(x => x.id === esp) ? esp : 'perro';
  const n = NECESIDADES.some(x => x.id === nec) ? nec : 'pulgas';
  const productos = Tienda.consultar({ filtros: { esp: e, nec: n }, limite: 3 }).items;
  return { esp: e, nec: n, nota: GUIA[n][e], productos };
}

function initGuia() {
  const raiz = document.querySelector('[data-guia]');
  if (!raiz) return;
  const out = {
    titulo: raiz.querySelector('[data-guia-titulo]'),
    nota: raiz.querySelector('[data-guia-nota]'),
    lista: raiz.querySelector('[data-guia-productos]'),
    wsp: raiz.querySelector('[data-guia-wsp]'),
    receta: raiz.querySelector('[data-guia-receta]'),
  };
  const estado = { esp: 'perro', nec: 'pulgas' };
  const pintar = () => {
    const r = guiaResultado(estado.esp, estado.nec);
    const especie = espDe(r.esp);
    const necesidad = necDe(r.nec);
    raiz.querySelectorAll('[data-guia-esp]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.guiaEsp === r.esp)));
    raiz.querySelectorAll('[data-guia-nec]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.guiaNec === r.nec)));
    if (out.titulo) out.titulo.textContent = `${necesidad.nombre} · ${especie.nombre.toLowerCase()}`;
    if (out.nota) out.nota.textContent = r.nota;
    if (out.lista) {
      out.lista.innerHTML = r.productos.length ? r.productos.map(p => `<li class="rec" data-card="${esc(p.id)}">
        <button type="button" class="rec__foto" data-qv="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}"><img src="images/${esc(p.img)}.webp" alt="" width="960" height="1200"></button>
        <div class="rec__info"><button type="button" class="rec__nombre" data-qv="${esc(p.id)}">${esc(p.nombre)}</button><p class="rec__precio">${p.vars.length > 1 ? 'desde ' : ''}<strong>${formatearPrecio(precioDe(p, 0))}</strong></p></div>
        <button type="button" class="rec__add" data-${p.dosis && p.vars.length > 1 ? 'qv' : 'add'}="${esc(p.id)}" aria-label="${p.dosis && p.vars.length > 1 ? `Elegir el peso de ${esc(p.nombre)}` : `Agregar ${esc(p.nombre)} al carrito`}">${p.dosis && p.vars.length > 1 ? 'Elegir peso' : 'Agregar'}</button>
      </li>`).join('') : '<li class="rec rec--vacio">Para esto conviene una consulta antes de comprar.</li>';
    }
    if (out.wsp) out.wsp.href = wspLink(`Hola Valeria! Tengo un ${especie.uno} y te quiero consultar por ${necesidad.nombre.toLowerCase()}.`);
    if (out.receta && !reduceMotion) { out.receta.classList.remove('cambia'); void out.receta.offsetWidth; out.receta.classList.add('cambia'); }
  };
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-guia-esp], [data-guia-nec]');
    if (!b) return;
    if (b.dataset.guiaEsp) estado.esp = b.dataset.guiaEsp;
    if (b.dataset.guiaNec) estado.nec = b.dataset.guiaNec;
    pintar();
  });
  raiz.querySelectorAll('[role="tablist"]').forEach(lista => {
    lista.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const bs = [...lista.querySelectorAll('button')];
      const i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const j = (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
      bs[j].focus();
      bs[j].click();
    });
  });
  pintar();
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
  const grupos = ['esp', 'cat', 'precio'];
  const validos = { esp: ESPECIES.map(e => e.id), cat: CATEGORIAS.map(c => c.id), precio: PRECIOS.map(p => p.id) };
  const estado = { esp: [], cat: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const esp = estado.esp.length === 1 ? espDe(estado.esp[0]) : null;
    let t = 'Todo para tu mascota';
    if (cat && esp) t = `${cat.nombre} para ${esp.nombre.toLowerCase()}`;
    else if (cat) t = cat.nombre;
    else if (esp) t = `Todo para ${esp.nombre.toLowerCase()}`;
    else if (estado.q.trim()) t = `Resultados para «${estado.q.trim()}»`;
    if (titulo) titulo.textContent = t;
    if (miga) { const m = [esp?.nombre, cat?.nombre].filter(Boolean).join(' · '); miga.textContent = m; miga.hidden = !m; }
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
      if (estado.cat.length === 1 && estado.cat[0] === v && !estado.precio.length) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-esp-link]').forEach(a => {
      const v = a.dataset.espLink;
      if (estado.esp.length === 1 && estado.esp[0] === v && !estado.cat.length && !estado.precio.length) a.setAttribute('aria-current', 'page');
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
  document.querySelectorAll('[data-esp-chip]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const v = b.dataset.espChip;
    estado.esp = v && !(estado.esp.length === 1 && estado.esp[0] === v) ? [v] : [];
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
  const imgs = hero.querySelectorAll('[data-hero-img]');
  if (imgs.length) tl.from(imgs, { scale: 1.09, duration: 1.8, stagger: 0.12, clearProps: 'transform' }, 0);
  const mitades = hero.querySelectorAll('[data-hero-mitad]');
  if (mitades.length) tl.from(mitades, { clipPath: (i) => (i === 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)'), duration: 1.3, ease: 'power3.inOut', clearProps: 'clipPath' }, 0);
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
  initMicro();
}

if (ES_NAV) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

const modulo = typeof globalThis === 'object' ? globalThis.module : undefined;
if (modulo && modulo.exports) {
  modulo.exports = { crearTienda, PRODUCTOS, CATEGORIAS, ESPECIES, PRECIOS, ORDENES, NECESIDADES, GUIA, DESTACADOS, Cart, precioDe, precioBase, varValida, getProducto, Tienda, claveLinea, guiaResultado, QTY_MAX };
}
