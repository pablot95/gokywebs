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

const WSP = '5491150129526';
const WSP_TEXTO = 'Hola! Vi la web de El Ángel Libros y quiero consultar por un libro.';
const wspLink = (texto = WSP_TEXTO) => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = [
  { id: 'derecho', nombre: 'Derecho', corto: 'Derecho', bajada: 'Códigos, manuales y tratados', num: 'I' },
  { id: 'historia', nombre: 'Historia', corto: 'Historia', bajada: 'Argentina, América y el mundo', num: 'II' },
  { id: 'religion', nombre: 'Religión', corto: 'Religión', bajada: 'Biblias, espiritualidad y teología', num: 'III' },
  { id: 'general', nombre: 'Temática general', corto: 'General', bajada: 'Literatura y ensayo', num: 'IV' },
];

const RAMAS = [
  { id: 'civil', cat: 'derecho', nombre: 'Civil y comercial' },
  { id: 'penal', cat: 'derecho', nombre: 'Penal' },
  { id: 'publico', cat: 'derecho', nombre: 'Constitucional y administrativo' },
  { id: 'procesal', cat: 'derecho', nombre: 'Procesal' },
  { id: 'laboral', cat: 'derecho', nombre: 'Laboral' },
  { id: 'teoria', cat: 'derecho', nombre: 'Introducción y teoría' },
  { id: 'argentina', cat: 'historia', nombre: 'Historia argentina' },
  { id: 'universal', cat: 'historia', nombre: 'América y el mundo' },
  { id: 'biblias', cat: 'religion', nombre: 'Biblias' },
  { id: 'espiritualidad', cat: 'religion', nombre: 'Espiritualidad y teología' },
  { id: 'literatura', cat: 'general', nombre: 'Literatura' },
  { id: 'ensayo', cat: 'general', nombre: 'Ensayo' },
];

const TAPAS = [
  { id: 'dura', nombre: 'Tapa dura' },
  { id: 'rustica', nombre: 'Rústica' },
];

const PRECIOS = [
  { id: 'hasta30', nombre: 'Hasta $30.000', min: 0, max: 30000 },
  { id: '30a60', nombre: '$30.000 a $60.000', min: 30000, max: 60000 },
  { id: 'mas60', nombre: 'Más de $60.000', min: 60000, max: Infinity },
];

const ORDENES = [
  { id: 'destacados', nombre: 'Destacados' },
  { id: 'precio-asc', nombre: 'Menor precio' },
  { id: 'precio-desc', nombre: 'Mayor precio' },
  { id: 'titulo', nombre: 'Título (A-Z)' },
  { id: 'autor', nombre: 'Autor (A-Z)' },
];

const PRODUCTOS = [
  { id: 'codigo-civil-comercial', num: 1, nombre: 'Código Civil y Comercial de la Nación', autor: 'Ley 26.994 · texto completo', orden: 'Codigo Civil', editorial: 'Editorial Estudio', tapa: 'rustica', cat: 'derecho', sub: 'civil', precio: 24900, stock: 6, nuevo: true, tono: 'rústica azul', claves: ['ccyc', 'codigo', 'civil', 'comercial', 'unificado', 'bolsillo'], desc: 'El Código Civil y Comercial completo, en formato de bolsillo para llevar a clase, al estudio y a tribunales.' },
  { id: 'zaffaroni-penal', num: 2, nombre: 'Manual de Derecho Penal. Parte general', autor: 'Eugenio Raúl Zaffaroni, Alejandro Alagia y Alejandro Slokar', orden: 'Zaffaroni', editorial: 'Ediar', tapa: 'dura', cat: 'derecho', sub: 'penal', precio: 74900, stock: 3, tono: 'tela bordó', claves: ['penal', 'delito', 'pena', 'manual'], desc: 'El manual de referencia de la parte general: teoría del delito, de la pena y de la ley penal.' },
  { id: 'bidart-campos-constitucion', num: 3, nombre: 'Manual de la Constitución reformada', autor: 'Germán J. Bidart Campos', orden: 'Bidart Campos', editorial: 'Ediar', tapa: 'dura', cat: 'derecho', sub: 'publico', precio: 68900, stock: 2, tono: 'tela verde', claves: ['constitucion', 'constitucional', 'reforma', '1994', 'garantias'], desc: 'Derechos, garantías y organización del poder en la Constitución Nacional, después de la reforma de 1994.' },
  { id: 'palacio-procesal', num: 4, nombre: 'Manual de Derecho Procesal Civil', autor: 'Lino Enrique Palacio', orden: 'Palacio', editorial: 'Abeledo-Perrot', tapa: 'dura', cat: 'derecho', sub: 'procesal', precio: 79900, stock: 2, tono: 'tela verde inglés', claves: ['procesal', 'proceso', 'juicio', 'civil', 'manual'], desc: 'Los principios, los actos y los procesos civiles explicados paso a paso, del juicio ordinario a la ejecución.' },
  { id: 'codigo-penal', num: 5, nombre: 'Código Penal de la Nación Argentina', autor: 'Ley 11.179 · texto completo', orden: 'Codigo Penal', editorial: 'Editorial Estudio', tapa: 'rustica', cat: 'derecho', sub: 'penal', precio: 21900, stock: 5, tono: 'rústica bordó', claves: ['codigo', 'penal', 'bolsillo'], desc: 'El Código Penal con su texto completo, en formato de bolsillo y fácil de subrayar.' },
  { id: 'nino-introduccion', num: 6, nombre: 'Introducción al análisis del derecho', autor: 'Carlos Santiago Nino', orden: 'Nino', editorial: 'Astrea', tapa: 'dura', cat: 'derecho', sub: 'teoria', precio: 46900, stock: 4, tono: 'tela terracota', claves: ['introduccion', 'filosofia', 'teoria', 'normas'], desc: 'Un clásico de los primeros años: qué es el derecho, las normas, el sistema jurídico y su interpretación.' },
  { id: 'lorenzetti-contratos', num: 7, nombre: 'Tratado de los contratos. Tomo I', autor: 'Ricardo Luis Lorenzetti', orden: 'Lorenzetti', editorial: 'Rubinzal-Culzoni', tapa: 'dura', cat: 'derecho', sub: 'civil', precio: 129900, stock: 1, tono: 'cuero verde', claves: ['contratos', 'civil', 'tratado', 'obligaciones'], desc: 'Teoría general y contratos en particular, con el análisis de la doctrina y la jurisprudencia.' },
  { id: 'grisolia-laboral', num: 8, nombre: 'Manual de Derecho Laboral', autor: 'Julio Armando Grisolía', orden: 'Grisolia', editorial: 'Abeledo-Perrot', tapa: 'rustica', cat: 'derecho', sub: 'laboral', precio: 58900, stock: 4, tono: 'rústica gris', claves: ['laboral', 'trabajo', 'despido', 'seguridad social'], desc: 'Contrato de trabajo, remuneración, despido y seguridad social, con un enfoque práctico.' },
  { id: 'gordillo-administrativo', num: 9, nombre: 'Tratado de Derecho Administrativo. Tomo 1', autor: 'Agustín Gordillo', orden: 'Gordillo', editorial: 'Fundación de Derecho Administrativo', tapa: 'dura', cat: 'derecho', sub: 'publico', precio: 82900, stock: 1, tono: 'tela azul', claves: ['administrativo', 'publico', 'tratado', 'estado'], desc: 'Parte general del derecho administrativo: fuentes, organización y control de la administración.' },
  { id: 'kelsen-teoria-pura', num: 10, nombre: 'Teoría pura del derecho', autor: 'Hans Kelsen', orden: 'Kelsen', editorial: 'Eudeba', tapa: 'dura', cat: 'derecho', sub: 'teoria', precio: 32900, stock: 3, tono: 'tela azul noche', claves: ['teoria', 'filosofia', 'norma', 'validez'], desc: 'La obra central de Kelsen sobre la norma jurídica, la validez y el orden jurídico.' },
  { id: 'arguello-romano', num: 11, nombre: 'Manual de Derecho Romano', autor: 'Luis Rodolfo Argüello', orden: 'Arguello', editorial: 'Astrea', tapa: 'dura', cat: 'derecho', sub: 'teoria', precio: 54900, stock: 2, tono: 'cuero suela', claves: ['romano', 'roma', 'privado', 'instituciones'], desc: 'Historia e instituciones del derecho romano, base del derecho privado: personas, cosas, obligaciones y sucesiones.' },
  { id: 'luna-breve-historia', num: 12, nombre: 'Breve historia de los argentinos', autor: 'Félix Luna', orden: 'Luna', editorial: 'Planeta', tapa: 'dura', cat: 'historia', sub: 'argentina', precio: 29900, stock: 5, nuevo: true, tono: 'tela azul petróleo', claves: ['argentina', 'historia', 'colonia'], desc: 'La historia argentina contada de punta a punta, desde la colonia, con la prosa amena de Félix Luna.' },
  { id: 'romero-historia-contemporanea', num: 13, nombre: 'Breve historia contemporánea de la Argentina', autor: 'Luis Alberto Romero', orden: 'Romero', editorial: 'Fondo de Cultura Económica', tapa: 'dura', cat: 'historia', sub: 'argentina', precio: 36900, stock: 4, tono: 'tela mostaza', claves: ['argentina', 'siglo xx', 'contemporanea', 'democracia'], desc: 'Del radicalismo a la democracia recuperada: un recorrido claro por la Argentina del siglo XX.' },
  { id: 'sarmiento-facundo', num: 14, nombre: 'Facundo. Civilización y barbarie', autor: 'Domingo Faustino Sarmiento', orden: 'Sarmiento', editorial: 'Colihue', tapa: 'dura', cat: 'historia', sub: 'argentina', precio: 23900, stock: 3, tono: 'cuero marrón', claves: ['facundo', 'quiroga', 'caudillos', 'siglo xix', 'clasico'], desc: 'El ensayo fundacional sobre Facundo Quiroga, el caudillismo y la Argentina del siglo XIX.' },
  { id: 'beard-spqr', num: 15, nombre: 'SPQR. Una historia de la antigua Roma', autor: 'Mary Beard', orden: 'Beard', editorial: 'Crítica', tapa: 'dura', cat: 'historia', sub: 'universal', precio: 44900, stock: 3, nuevo: true, tono: 'tela roja', claves: ['roma', 'antigua', 'imperio', 'universal'], desc: 'Mil años de historia romana, de la fundación de la ciudad al año 212.' },
  { id: 'halperin-america-latina', num: 16, nombre: 'Historia contemporánea de América Latina', autor: 'Tulio Halperin Donghi', orden: 'Halperin Donghi', editorial: 'Alianza Editorial', tapa: 'dura', cat: 'historia', sub: 'universal', precio: 38900, stock: 2, tono: 'tela lino', claves: ['america latina', 'latinoamerica', 'independencia'], desc: 'Una síntesis de la historia latinoamericana desde la independencia hasta el siglo XX.' },
  { id: 'montanelli-roma', num: 17, nombre: 'Historia de Roma', autor: 'Indro Montanelli', orden: 'Montanelli', editorial: 'Plaza & Janés', tapa: 'dura', cat: 'historia', sub: 'universal', precio: 27900, stock: 4, tono: 'cuero bordó', claves: ['roma', 'imperio', 'antigua'], desc: 'La historia de Roma narrada con humor y ritmo de crónica, de Rómulo a la caída del Imperio.' },
  { id: 'biblia-reina-valera', num: 18, nombre: 'Santa Biblia Reina-Valera 1960', autor: 'Antiguo y Nuevo Testamento', orden: 'Biblia Reina Valera', editorial: 'Sociedades Bíblicas Unidas', tapa: 'dura', cat: 'religion', sub: 'biblias', precio: 39900, stock: 5, nuevo: true, tono: 'símil cuero violeta con esquineros dorados', claves: ['biblia', 'evangelica', 'rvr', 'reina valera', 'testamento'], desc: 'La versión Reina-Valera 1960, en tapa símil cuero con esquineros dorados y letra legible.' },
  { id: 'biblia-jerusalen', num: 19, nombre: 'Biblia de Jerusalén', autor: 'Escuela Bíblica y Arqueológica de Jerusalén', orden: 'Biblia de Jerusalen', editorial: 'Desclée de Brouwer', tapa: 'dura', cat: 'religion', sub: 'biblias', precio: 59900, stock: 3, tono: 'símil cuero negro con esquineros dorados', claves: ['biblia', 'catolica', 'testamento', 'notas'], desc: 'Edición católica con introducciones a cada libro, notas al pie y referencias cruzadas.' },
  { id: 'agustin-confesiones', num: 20, nombre: 'Confesiones', autor: 'San Agustín', orden: 'Agustin', editorial: 'Alianza Editorial', tapa: 'dura', cat: 'religion', sub: 'espiritualidad', precio: 26900, stock: 2, tono: 'cuero granate', claves: ['agustin', 'hipona', 'clasico', 'cristiano'], desc: 'La autobiografía espiritual de Agustín de Hipona, un clásico de la literatura cristiana.' },
  { id: 'kempis-imitacion', num: 21, nombre: 'Imitación de Cristo', autor: 'Tomás de Kempis', orden: 'Kempis', editorial: 'San Pablo', tapa: 'dura', cat: 'religion', sub: 'espiritualidad', precio: 18900, stock: 6, tono: 'símil cuero azul con esquineros dorados', claves: ['meditacion', 'oracion', 'cristo', 'devocional'], desc: 'Breves capítulos de meditación para la vida interior, leídos desde hace más de cinco siglos.' },
  { id: 'lewis-mero-cristianismo', num: 22, nombre: 'Mero cristianismo', autor: 'C. S. Lewis', orden: 'Lewis', editorial: 'Rialp', tapa: 'rustica', cat: 'religion', sub: 'espiritualidad', precio: 24900, stock: 3, tono: 'rústica arena', claves: ['fe', 'cristianismo', 'lewis'], desc: 'Las charlas radiales de Lewis sobre la fe cristiana, reunidas en un libro claro y directo.' },
  { id: 'eliade-creencias', num: 23, nombre: 'Historia de las creencias y de las ideas religiosas. Tomo I', autor: 'Mircea Eliade', orden: 'Eliade', editorial: 'Paidós', tapa: 'dura', cat: 'religion', sub: 'espiritualidad', precio: 49900, stock: 1, tono: 'tela ciruela', claves: ['religiones', 'mitos', 'teologia', 'historia'], desc: 'De la prehistoria a los misterios de Eleusis: el primer tomo de la gran historia de las religiones de Eliade.' },
  { id: 'hernandez-martin-fierro', num: 24, nombre: 'Martín Fierro', autor: 'José Hernández', orden: 'Hernandez', editorial: 'Colihue', tapa: 'dura', cat: 'general', sub: 'literatura', precio: 19900, stock: 5, tono: 'tela celeste', claves: ['gaucho', 'poema', 'clasico', 'argentina'], desc: 'La ida y la vuelta del gaucho Martín Fierro, el poema nacional argentino.' },
  { id: 'cervantes-quijote', num: 25, nombre: 'Don Quijote de la Mancha', autor: 'Miguel de Cervantes', orden: 'Cervantes', editorial: 'Real Academia Española', tapa: 'dura', cat: 'general', sub: 'literatura', precio: 42900, stock: 2, nuevo: true, tono: 'símil cuero bordó con esquineros dorados', claves: ['quijote', 'novela', 'clasico'], desc: 'La edición de la Real Academia Española, con notas y glosario para leer el clásico sin perderse.' },
  { id: 'sabato-heroes-tumbas', num: 26, nombre: 'Sobre héroes y tumbas', autor: 'Ernesto Sabato', orden: 'Sabato', editorial: 'Seix Barral', tapa: 'rustica', cat: 'general', sub: 'literatura', precio: 28900, stock: 2, tono: 'rústica negra', claves: ['novela', 'buenos aires', 'ciegos'], desc: 'La novela de Martín, Alejandra y el «Informe sobre ciegos», en la Buenos Aires de los años cincuenta.' },
  { id: 'frankl-sentido', num: 27, nombre: 'El hombre en busca de sentido', autor: 'Viktor E. Frankl', orden: 'Frankl', editorial: 'Herder', tapa: 'dura', cat: 'general', sub: 'ensayo', precio: 22900, stock: 4, tono: 'tela oliva', claves: ['logoterapia', 'psicologia', 'sentido'], desc: 'El testimonio de Frankl en los campos de concentración y las bases de la logoterapia.' },
  { id: 'codigo-procesal-borrador', num: 99, nombre: 'Código Procesal Civil y Comercial de la Nación', autor: 'Texto completo', orden: 'Codigo Procesal', editorial: 'Editorial Estudio', tapa: 'rustica', cat: 'derecho', sub: 'procesal', precio: 22900, stock: 0, visible: false, tono: 'rústica', claves: [], desc: 'Ficha cargada como borrador: no se publica.' },
];

const RECIEN = ['biblia-reina-valera', 'beard-spqr', 'luna-breve-historia', 'cervantes-quijote', 'kelsen-teoria-pura', 'kempis-imitacion', 'sarmiento-facundo', 'frankl-sentido'];
const MOSAICO = ['biblia-reina-valera', 'zaffaroni-penal', 'codigo-civil-comercial', 'beard-spqr', 'bidart-campos-constitucion', 'luna-breve-historia', 'cervantes-quijote', 'kempis-imitacion'];
const POR_MATERIA = 6;

PRODUCTOS.forEach(p => {
  p.img = `p-${p.id}`;
  p.alt = `Libro de ${p.tono} sobre un fondo claro: tapa ilustrativa de ${p.nombre}`;
});

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = p => (p.descuento > 0 ? Math.round(p.precio * (1 - p.descuento / 100)) : p.precio);
const catDe = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS[0];
const ramaDe = id => RAMAS.find(r => r.id === id) || null;
const tapaDe = id => TAPAS.find(t => t.id === id) || TAPAS[0];
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const metaDe = p => `${catDe(p.cat).nombre} · ${ramaDe(p.sub)?.nombre || ''}`;

function crearTienda(coleccion, { tope = 100 } = {}) {
  const visibles = coleccion.filter(p => p.visible !== false);
  const voces = new Map(visibles.map(p => [p.id, norm([
    p.nombre, p.autor, p.editorial, catDe(p.cat).nombre, ramaDe(p.sub)?.nombre, tapaDe(p.tapa).nombre,
    ...(p.claves || []), p.desc,
  ].join(' ')).split(/[^a-z0-9]+/).filter(Boolean)]));
  const lista = v => (Array.isArray(v) ? v : v ? [v] : []);
  const copia = p => JSON.parse(JSON.stringify(p));
  const limitar = n => Math.min(Math.max(parseInt(n, 10) || 1, 1), tope);
  const cacheOrden = new Map();

  function coincide(p, f) {
    const cat = lista(f.cat), sub = lista(f.sub), tapa = lista(f.tapa), precio = lista(f.precio), excluir = lista(f.excluir), ids = lista(f.ids);
    if (cat.length && !cat.includes(p.cat)) return false;
    if (sub.length && !sub.includes(p.sub)) return false;
    if (tapa.length && !tapa.includes(p.tapa)) return false;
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
      case 'titulo': return (a, b) => a.nombre.localeCompare(b.nombre, 'es') || desempate(a, b);
      case 'autor': return (a, b) => (a.orden || a.autor).localeCompare(b.orden || b.autor, 'es') || desempate(a, b);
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

const Cart = {
  KEY: 'elangellibros_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(i => i && getProducto(i.id) && i.qty > 0).map(i => ({ id: i.id, qty: Math.min(Math.floor(i.qty), getProducto(i.id).stock) })).filter(i => i.qty > 0);
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) { void e; }
    if (ES_NAV) document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  add(producto, qty = 1) {
    if (!producto) return 0;
    const items = this.get();
    const existing = items.find(i => i.id === producto.id);
    const antes = existing ? existing.qty : 0;
    const despues = Math.min(antes + Math.max(1, Math.floor(qty) || 1), producto.stock ?? 99);
    if (despues <= antes) return 0;
    if (existing) existing.qty = despues;
    else items.push({ id: producto.id, qty: despues });
    this.save(items);
    return despues - antes;
  },
  setQty(id, qty) {
    const items = this.get(); const it = items.find(i => i.id === id); if (!it) return;
    const p = getProducto(id); it.qty = Math.max(1, Math.min(Math.floor(qty) || 1, p?.stock ?? 99)); this.save(items);
  },
  remove(id) { this.save(this.get().filter(i => i.id !== id)); },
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

function stockHTML(p) {
  if (p.stock <= 1) return '<span class="ficha__stock ficha__stock--ultimo">Último<span class="st-largo"> ejemplar</span></span>';
  if (p.nuevo) return '<span class="ficha__stock">Nuevo<span class="st-largo"> ingreso</span></span>';
  return '';
}

function cardHTML(p, { tag = 'li', revelar = true, anim = 'subir', grande = false } = {}) {
  const estados = { subir: 'opacity:0;transform:translateY(40px)', der: 'opacity:0;transform:translateX(48px)' };
  const a = revelar ? ` data-animate="${anim}" style="${estados[anim] || estados.subir}"` : '';
  return `<${tag} class="card${grande ? ' card--grande' : ''}"${a}>
  <article class="ficha" data-card="${esc(p.id)}">
    <button type="button" class="ficha__foto" data-qv="${esc(p.id)}" aria-label="Ver la ficha de ${esc(p.nombre)}">
      <img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900">
    </button>
    <div class="ficha__info">
      <p class="ficha__materia"><span class="ficha__tag">${esc(catDe(p.cat).corto)}</span>${stockHTML(p)}</p>
      <h3 class="ficha__titulo"><button type="button" data-qv="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      <p class="ficha__autor">${esc(p.autor)}</p>
      <p class="ficha__edicion">${esc(p.editorial)} · ${esc(tapaDe(p.tapa).nombre)}</p>
      <div class="ficha__compra">
        <p class="ficha__precio">${formatearPrecio(precioFinal(p))}</p>
        <button type="button" class="ficha__ya" data-comprar="${esc(p.id)}">Comprar ahora</button>
      </div>
      <div class="prod-actions">
        <div class="stepper" data-stepper>
          <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar un ejemplar">${ICO.menos}</button>
          <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad de ${esc(p.nombre)}" data-cant>
          <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar un ejemplar">${ICO.mas}</button>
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
    const [g, v] = el.dataset.cuentaCat.split(':');
    const n = Tienda.contar({ [g]: [v] });
    el.textContent = el.dataset.sufijo ? `${n} ${n === 1 ? el.dataset.sufijo : el.dataset.sufijoPl || el.dataset.sufijo}` : n;
  });
}

function porIds(ids) {
  const r = Tienda.consultar({ filtros: { ids }, limite: ids.length });
  const orden = new Map(ids.map((id, i) => [id, i]));
  return r.items.sort((a, b) => orden.get(a.id) - orden.get(b.id));
}

function initMosaico() {
  const cont = document.querySelector('[data-mosaico]');
  if (!cont) return;
  cont.insertAdjacentHTML('afterbegin', porIds(MOSAICO).map((p, i) => cardHTML(p, { grande: i === 0 })).join(''));
}

function initRecien() {
  const track = document.querySelector('[data-recien]');
  if (!track) return;
  track.innerHTML = porIds(RECIEN).map(p => cardHTML(p, { anim: 'der' })).join('');
}

function initMaterias() {
  const raiz = document.querySelector('[data-materias]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  const grid = raiz.querySelector('[data-materia-grid]');
  const ramas = raiz.querySelector('[data-materia-ramas]');
  const ver = raiz.querySelector('[data-materia-ver]');
  const verTxt = raiz.querySelector('[data-materia-ver-txt]');
  const bajada = raiz.querySelector('[data-materia-bajada]');
  const panel = raiz.querySelector('[role="tabpanel"]');
  const pintar = (cat, foco = false) => {
    tabs.forEach(t => {
      const activo = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
      if (activo) { panel?.setAttribute('aria-labelledby', t.id); if (foco) t.focus(); }
    });
    const c = catDe(cat);
    const r = Tienda.consultar({ filtros: { cat: [cat] }, limite: POR_MATERIA });
    grid.innerHTML = r.items.map(p => cardHTML(p)).join('');
    const n = Tienda.contar({ cat: [cat] });
    if (bajada) bajada.textContent = c.bajada;
    if (ramas) {
      ramas.innerHTML = RAMAS.filter(x => x.cat === cat).map(x => `<li><a href="${catalogoUrl()}?cat=${cat}&amp;sub=${x.id}"><span>${esc(x.nombre)}</span><small>${Tienda.contar({ sub: [x.id] })}</small></a></li>`).join('');
    }
    if (ver) ver.href = `${catalogoUrl()}?cat=${cat}`;
    if (verTxt) verTxt.textContent = `Ver los ${plural(n, 'título', 'títulos')} de ${c.nombre.toLowerCase()}`;
    revelarNuevos(grid);
    refrescarST();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pintar(t.dataset.cat));
    t.addEventListener('keydown', e => {
      const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (paso) { e.preventDefault(); pintar(tabs[(i + paso + tabs.length) % tabs.length].dataset.cat, true); }
      else if (e.key === 'Home') { e.preventDefault(); pintar(tabs[0].dataset.cat, true); }
      else if (e.key === 'End') { e.preventDefault(); pintar(tabs[tabs.length - 1].dataset.cat, true); }
    });
  });
  pintar(tabs[0]?.dataset.cat || 'derecho');
}

function initConsulta() {
  document.querySelectorAll('[data-consulta]').forEach(form => {
    const input = form.querySelector('[data-consulta-q]');
    const lista = form.querySelector('[data-sugerencias]');
    if (!input || !lista) return;
    const destino = form.getAttribute('action') || catalogoUrl();
    const opciones = () => [...lista.querySelectorAll('button, a')];
    const cerrar = () => { lista.hidden = true; };
    const pintar = () => {
      const q = input.value.trim();
      if (q.length < 2) { cerrar(); return; }
      const r = Tienda.consultar({ filtros: { q }, limite: 5 });
      const n = Tienda.contar({ q });
      lista.innerHTML = r.items.length
        ? r.items.map(p => `<li><button type="button" data-qv="${esc(p.id)}"><img src="images/${esc(p.img)}.webp" alt="" width="900" height="900"><span class="sug__txt"><strong>${esc(p.nombre)}</strong><small>${esc(p.autor)} · ${esc(catDe(p.cat).nombre)}</small></span><span class="sug__precio">${formatearPrecio(precioFinal(p))}</span></button></li>`).join('')
          + `<li class="sug__todo"><a href="${destino}?q=${encodeURIComponent(q)}">Ver ${plural(n, 'resultado', 'resultados')} en el catálogo ${ICO.flecha}</a></li>`
        : `<li class="sug__vacio">No encontramos «${esc(q)}» en el catálogo. <a href="${wspLink(`Hola! Busco este libro: ${q}. Lo tenés o lo podés conseguir?`)}" target="_blank" rel="noopener">Preguntanos por WhatsApp</a></li>`;
      lista.hidden = false;
    };
    let t = 0;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintar, 120); });
    input.addEventListener('focus', () => { if (input.value.trim().length >= 2) pintar(); });
    input.addEventListener('keydown', e => {
      const ops = opciones();
      if (e.key === 'ArrowDown' && ops.length && !lista.hidden) { e.preventDefault(); ops[0].focus(); }
      else if (e.key === 'Escape') cerrar();
    });
    lista.addEventListener('keydown', e => {
      const ops = opciones();
      const k = ops.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); ops[Math.min(k + 1, ops.length - 1)]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (k <= 0) input.focus(); else ops[k - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); cerrar(); input.focus(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      window.location.href = q ? `${destino}?q=${encodeURIComponent(q)}` : destino;
    });
    lista.addEventListener('click', e => { if (e.target.closest('button')) cerrar(); });
    document.addEventListener('click', e => { if (!form.contains(e.target)) cerrar(); });

    const ejemplos = (input.dataset.ejemplos || '').split('|').filter(Boolean);
    if (ejemplos.length && !reduceMotion) {
      let k = 0;
      setInterval(() => {
        if (document.activeElement === input || input.value) return;
        k = (k + 1) % ejemplos.length;
        input.setAttribute('placeholder', ejemplos[k]);
      }, 2600);
    }
  });
}

function initEncargo() {
  document.querySelectorAll('[data-encargo]').forEach(form => {
    const titulo = form.querySelector('[name="titulo"]');
    const autor = form.querySelector('[name="autor"]');
    const edicion = form.querySelector('[name="edicion"]');
    const error = form.querySelector('[data-encargo-error]');
    const marcar = mal => {
      titulo.setAttribute('aria-invalid', String(mal));
      if (error) error.hidden = !mal;
    };
    titulo?.addEventListener('input', () => { if (titulo.value.trim()) marcar(false); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = titulo?.value.trim() || '';
      if (t.length < 2) { marcar(true); titulo?.focus(); return; }
      marcar(false);
      const partes = [`Hola! Busco este libro: ${t}.`];
      if (autor?.value.trim()) partes.push(`Autor: ${autor.value.trim()}.`);
      if (edicion?.value.trim()) partes.push(`Editorial o edición: ${edicion.value.trim()}.`);
      partes.push('Lo tenés o lo podés conseguir?');
      window.open(wspLink(partes.join(' ')), '_blank', 'noopener');
      showToast('Te abrimos WhatsApp con el pedido del libro armado.');
      form.reset();
    });
  });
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
    return `- ${i.qty} x ${p.nombre} (${p.autor}, ${p.editorial}): ${formatearPrecio(precioFinal(p) * i.qty)}`;
  });
  return `Hola! Quiero hacer este pedido de libros:\n${lineas.join('\n')}\nTotal: ${formatearPrecio(Cart.total())}`;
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
    return `<li class="linea" style="--k:${k}">
      <img src="images/${esc(p.img)}.webp" alt="" width="900" height="900">
      <div class="linea__info">
        <p class="linea__nombre">${esc(p.nombre)}</p>
        <p class="linea__var">${esc(p.editorial)} · ${formatearPrecio(precioFinal(p))}</p>
        <div class="stepper stepper--chico">
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-paso="-1" aria-label="Restar un ejemplar de ${esc(p.nombre)}">${ICO.menos}</button>
          <span class="stepper__n" aria-live="polite">${i.qty}</span>
          <button type="button" class="stepper__btn" data-linea="${esc(p.id)}" data-paso="1" aria-label="Sumar un ejemplar de ${esc(p.nombre)}"${i.qty >= p.stock ? ' disabled' : ''}>${ICO.mas}</button>
        </div>
      </div>
      <div class="linea__fin">
        <p class="linea__total">${formatearPrecio(precioFinal(p) * i.qty)}</p>
        <button type="button" class="linea__quitar" data-quitar="${esc(p.id)}" aria-label="Quitar ${esc(p.nombre)} del carrito">${ICO.tacho}</button>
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
      const it = Cart.get().find(x => x.id === id);
      if (it) {
        const n = it.qty + Number(paso.dataset.paso);
        if (n < 1) Cart.remove(id); else Cart.setQty(id, n);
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

function agregar(id, qty, { comprar = false, origen = null } = {}) {
  const p = getProducto(id);
  if (!p) return;
  if (p.stock <= 0) { showToast('Ese libro no tiene stock por ahora. Consultanos por WhatsApp.'); return; }
  const n = Cart.add(p, Math.max(1, qty || 1));
  if (!n) showToast(p.stock === 1 ? 'Ya tenés el último ejemplar en el carrito.' : `Ya tenés los ${p.stock} ejemplares en el carrito.`);
  else if (!comprar) showToast(`${p.nombre} quedó en el carrito.`);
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
  const datos = [
    ['Autor', p.autor],
    ['Editorial', p.editorial],
    ['Encuadernación', tapaDe(p.tapa).nombre],
    ['Materia', `${catDe(p.cat).nombre} · ${ramaDe(p.sub)?.nombre || ''}`],
    ['Disponibilidad', p.stock <= 1 ? 'Último ejemplar' : `${p.stock} ejemplares`],
  ];
  return `<div class="qv__media"><img src="images/${esc(p.img)}.webp" alt="${esc(p.alt)}" width="900" height="900"><p class="qv__nota">Tapa ilustrativa</p></div>
  <div class="qv__info">
    <p class="qv__cat">${esc(metaDe(p))}</p>
    <h2 class="qv__nombre">${esc(p.nombre)}</h2>
    <p class="qv__autor">${esc(p.autor)}</p>
    <p class="qv__precio">${formatearPrecio(precioFinal(p))}</p>
    <p class="qv__stock">${p.stock <= 1 ? 'Queda el último ejemplar' : `Hay ${p.stock} ejemplares`}</p>
    <div class="qv__acciones" data-card="${esc(p.id)}">
      <div class="stepper" data-stepper>
        <button type="button" class="stepper__btn" data-paso="-1" aria-label="Restar un ejemplar">${ICO.menos}</button>
        <input class="stepper__n" type="number" inputmode="numeric" min="1" max="${p.stock || 1}" value="1" aria-label="Cantidad" data-cant>
        <button type="button" class="stepper__btn" data-paso="1" aria-label="Sumar un ejemplar">${ICO.mas}</button>
      </div>
      <button type="button" class="btn btn--cta" data-qv-add>Agregar al carrito</button>
      <button type="button" class="btn btn--linea" data-qv-comprar>Comprar ahora</button>
    </div>
    <a class="qv__wsp" href="${wspLink(`Hola! Quiero consultar por el libro «${p.nombre}» de ${p.autor} (${p.editorial}).`)}" target="_blank" rel="noopener">${ICO.wsp}<span>Consultar por esta edición</span></a>
    <p class="qv__desc">${esc(p.desc)}</p>
    <dl class="qv__datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${relacionados.length ? `<div class="qv__rel"><p class="qv__rel-titulo">Más de ${esc(catDe(p.cat).nombre.toLowerCase())}</p><ul>${relacionados.map(r => `<li><button type="button" data-qv="${esc(r.id)}"><img src="images/${esc(r.img)}.webp" alt="" width="900" height="900"><span>${esc(r.nombre)}</span><small>${formatearPrecio(precioFinal(r))}</small></button></li>`).join('')}</ul></div>` : ''}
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
      const id = QV.id;
      if (comprar) cerrarQV(false);
      agregar(id, Number(cant?.value) || 1, { comprar, origen: QV.foco });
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
  const grupos = ['cat', 'sub', 'tapa', 'precio'];
  const validos = { cat: CATEGORIAS.map(c => c.id), sub: RAMAS.map(r => r.id), tapa: TAPAS.map(t => t.id), precio: PRECIOS.map(p => p.id) };
  const estado = { cat: [], sub: [], tapa: [], precio: [], q: '', orden: 'destacados', cursor: null };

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
    const rama = estado.sub.length === 1 ? ramaDe(estado.sub[0]) : null;
    if (titulo) titulo.textContent = rama ? rama.nombre : cat ? cat.nombre : estado.q.trim() ? `Resultados para «${estado.q.trim()}»` : 'Todos los libros';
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
    raiz.querySelectorAll('[data-rama-de]').forEach(el => {
      el.hidden = estado.cat.length > 0 && !estado.cat.includes(el.dataset.ramaDe);
    });
    document.querySelectorAll('[data-cat-link]').forEach(a => {
      const [g, v] = a.dataset.catLink.split(':');
      if (estado[g]?.length === 1 && estado[g][0] === v && grupos.every(x => x === g || !estado[x].length)) a.setAttribute('aria-current', 'page');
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
    if (contador) contador.textContent = plural(total, 'libro', 'libros');
    if (vacio) vacio.hidden = total > 0;
    if (mas) mas.hidden = !estado.cursor;
    revelarNuevos(grid);
    refrescarST();
  };
  const cambiar = () => { syncUrl(); syncControles(); pintar(true); };

  raiz.querySelectorAll('input[data-f]').forEach(i => i.addEventListener('change', () => {
    const g = i.dataset.f;
    estado[g] = i.checked ? [...new Set([...estado[g], i.value])] : estado[g].filter(v => v !== i.value);
    if (g === 'cat' && estado.cat.length) estado.sub = estado.sub.filter(s => estado.cat.includes(ramaDe(s)?.cat));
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
  const filetes = hero.querySelectorAll('[data-filete]');
  if (filetes.length) tl.from(filetes, { scaleX: 0, duration: 1.1, ease: 'power3.inOut', stagger: 0.08, clearProps: 'transform' }, 0.05);
  const filetesV = hero.querySelectorAll('[data-filete-v]');
  if (filetesV.length) tl.from(filetesV, { scaleY: 0, duration: 1.1, ease: 'power3.inOut', stagger: 0.08, clearProps: 'transform' }, 0.05);
  tl.from(hero.querySelectorAll('.esquinero'), { scale: 0.92, opacity: 0, duration: 0.9, stagger: 0.06, clearProps: 'transform,opacity' }, 0.35)
    .from(hero.querySelectorAll('.hero__tejuelo'), { scale: 0.94, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.1)
    .from(hero.querySelectorAll('.hero-eyebrow'), { y: 18, opacity: 0, duration: 0.9 }, 0.18)
    .from(hero.querySelectorAll('h1'), { y: 36, opacity: 0, filter: 'blur(10px)', duration: 1.2, clearProps: 'filter' }, 0.26)
    .from(hero.querySelectorAll('.hero-lead'), { y: 24, opacity: 0, duration: 1 }, 0.44)
    .from(hero.querySelectorAll('.consulta'), { y: 24, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.55)
    .from(hero.querySelectorAll('.hero-ctas .btn'), { y: 20, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6)
    .from(hero.querySelectorAll('.frecuentes li'), { y: 12, opacity: 0, duration: 0.7, stagger: 0.05, clearProps: 'transform,opacity' }, 0.7);
  hero.querySelectorAll('.h1-oro').forEach(el => el.classList.add('h1-oro--brillo'));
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
  initMosaico();
  initRecien();
  initMaterias();
  initCatalogo();
  initReveals();
  initModelBarScroll();
  initNav();
  initCatsMenu();
  initConsulta();
  initEncargo();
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { crearTienda, PRODUCTOS, CATEGORIAS, RAMAS, TAPAS, PRECIOS, ORDENES, MOSAICO, RECIEN, Cart, precioFinal, getProducto, Tienda };
}
