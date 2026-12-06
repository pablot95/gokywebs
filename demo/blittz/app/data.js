/* Blittz — datos de demo y almacenamiento local.
   Todo se guarda en localStorage (clave KEY). "Restablecer demo" vuelve a generar. */
(function () {
  'use strict';
  var KEY = 'blittz_demo_v2';
  var DAY = 86400000;

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pointInPoly(lat, lng, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var yi = poly[i][0], xi = poly[i][1], yj = poly[j][0], xj = poly[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function zonaDePunto(db, lat, lng) {
    for (var i = 0; i < db.zonas.length; i++) {
      if (pointInPoly(lat, lng, db.zonas[i].poly)) return db.zonas[i];
    }
    return null;
  }

  function puntoEnZona(z, r) {
    var lats = z.poly.map(function (p) { return p[0]; }), lngs = z.poly.map(function (p) { return p[1]; });
    var a = Math.min.apply(null, lats), b = Math.max.apply(null, lats), c = Math.min.apply(null, lngs), d = Math.max.apply(null, lngs);
    for (var k = 0; k < 60; k++) {
      var lat = a + (b - a) * r(), lng = c + (d - c) * r();
      if (pointInPoly(lat, lng, z.poly)) return [+lat.toFixed(5), +lng.toFixed(5)];
    }
    return [(a + b) / 2, (c + d) / 2];
  }

  var CADETES = [
    { id: 'c1', nombre: 'Matías Ferreyra', usuario: 'matias', clave: '1234', tel: '3515 41-2287', vehiculo: 'Moto Honda Wave', color: '#2F5D8C', activo: true },
    { id: 'c2', nombre: 'Lucas Bustos', usuario: 'lucas', clave: '1234', tel: '3516 70-9932', vehiculo: 'Moto Yamaha YBR', color: '#2F7D62', activo: true },
    { id: 'c3', nombre: 'Agustina Molina', usuario: 'agustina', clave: '1234', tel: '3513 18-4406', vehiculo: 'Moto Motomel Skua', color: '#6B5B95', activo: true },
    { id: 'c4', nombre: 'Franco Quinteros', usuario: 'franco', clave: '1234', tel: '3517 02-1175', vehiculo: 'Utilitario Fiorino', color: '#B7791F', activo: true },
    { id: 'c5', nombre: 'Brian Ledesma', usuario: 'brian', clave: '1234', tel: '3515 96-3380', vehiculo: 'Moto Honda CG', color: '#8E4A5B', activo: true }
  ];

  var ZONAS = [
    { id: 'z1', nombre: 'Centro', cadeteId: 'c1', precio: 3200,
      poly: [[-31.4045, -64.2000], [-31.4040, -64.1860], [-31.4060, -64.1720], [-31.4245, -64.1715], [-31.4250, -64.1880], [-31.4240, -64.2005]],
      barrios: ['Centro', 'Observatorio', 'Paso de los Andes', 'Cofico Sur'] },
    { id: 'z2', nombre: 'Nueva Córdoba y Güemes', cadeteId: 'c3', precio: 3200,
      poly: [[-31.4240, -64.2055], [-31.4250, -64.1880], [-31.4245, -64.1715], [-31.4470, -64.1700], [-31.4490, -64.1880], [-31.4480, -64.2060]],
      barrios: ['Nueva Córdoba', 'Güemes', 'Bella Vista', 'Parque Sarmiento'] },
    { id: 'z3', nombre: 'Zona Norte', cadeteId: 'c2', precio: 3800,
      poly: [[-31.4045, -64.2420], [-31.3720, -64.2480], [-31.3580, -64.2050], [-31.3620, -64.1600], [-31.3860, -64.1480], [-31.4060, -64.1720], [-31.4040, -64.1860], [-31.4045, -64.2000]],
      barrios: ['Alta Córdoba', 'Cerro de las Rosas', 'Urca', 'Cofico', 'Alto Verde', 'Villa Cabrera', 'Las Rosas'] },
    { id: 'z4', nombre: 'Zona Oeste', cadeteId: 'c4', precio: 3800,
      poly: [[-31.4045, -64.2420], [-31.4045, -64.2000], [-31.4240, -64.2005], [-31.4240, -64.2055], [-31.4480, -64.2060], [-31.4500, -64.2600], [-31.4200, -64.2700]],
      barrios: ['Alberdi', 'Alto Alberdi', 'Villa Páez', 'Quebrada de las Rosas', 'Marechal'] },
    { id: 'z5', nombre: 'Zona Este', cadeteId: 'c5', precio: 3500,
      poly: [[-31.3860, -64.1480], [-31.3900, -64.1150], [-31.4300, -64.1100], [-31.4600, -64.1250], [-31.4470, -64.1700], [-31.4245, -64.1715], [-31.4060, -64.1720]],
      barrios: ['General Paz', 'Juniors', 'San Vicente', 'Pueyrredón', 'Maldonado', 'Yofre'] },
    { id: 'z6', nombre: 'Zona Sur', cadeteId: 'c4', precio: 4200,
      poly: [[-31.4480, -64.2060], [-31.4490, -64.1880], [-31.4470, -64.1700], [-31.4600, -64.1250], [-31.4900, -64.1500], [-31.4950, -64.2100], [-31.4500, -64.2600]],
      barrios: ['Jardín', 'Parque Vélez Sarsfield', 'Villa El Libertador', 'Rogelio Martínez', 'Santa Isabel', 'Inaudi'] }
  ];
  var COLORES_ZONA = { z1: '#2F5D8C', z2: '#6B5B95', z3: '#2F7D62', z4: '#B7791F', z5: '#8E4A5B', z6: '#4A6670' };

  var COMERCIOS = [
    { id: 'm1', nombre: 'Kalma Deco', rubro: 'Deco y bazar', contacto: 'Valeria Ríos', tel: '3516 22-1408', direccion: 'Av. Hipólito Yrigoyen 420', lat: -31.4262, lng: -64.1866, descuento: 0, usuario: 'kalma', clave: '1234', vol: 4.2, alta: 'Desde julio 2026' },
    { id: 'm2', nombre: 'TecnoPoint Cba', rubro: 'Tecnología', contacto: 'Diego Paz', tel: '3515 08-7713', direccion: 'Deán Funes 165, local 12', lat: -31.4148, lng: -64.1870, descuento: 10, usuario: 'tecnopoint', clave: '1234', vol: 6.0, alta: 'Desde marzo 2026' },
    { id: 'm3', nombre: 'Mundo Bebé Güemes', rubro: 'Bebés y juguetería', contacto: 'Carla Oviedo', tel: '3514 77-2391', direccion: 'Belgrano 760', lat: -31.4318, lng: -64.1932, descuento: 0, usuario: 'mundobebe', clave: '1234', vol: 3.1, alta: 'Desde agosto 2026' },
    { id: 'm4', nombre: 'Ferretería El Tornillo', rubro: 'Ferretería', contacto: 'Raúl Gaitán', tel: '3516 63-0054', direccion: 'Av. Colón 2850', lat: -31.4098, lng: -64.2175, descuento: 5, usuario: 'tornillo', clave: '1234', vol: 2.4, alta: 'Desde mayo 2026' },
    { id: 'm5', nombre: 'Vértice Indumentaria', rubro: 'Ropa', contacto: 'Sofía Luján', tel: '3517 41-8820', direccion: 'Rafael Núñez 4510', lat: -31.3712, lng: -64.2310, descuento: 5, usuario: 'vertice', clave: '1234', vol: 3.8, alta: 'Desde junio 2026' },
    { id: 'm6', nombre: 'PetLand Córdoba', rubro: 'Mascotas', contacto: 'Nicolás Arce', tel: '3515 52-6197', direccion: 'Av. Sabattini 2240', lat: -31.4290, lng: -64.1560, descuento: 0, usuario: 'petland', clave: '1234', vol: 2.6, alta: 'Desde septiembre 2026' },
    { id: 'm7', nombre: 'Bazar La Cañada', rubro: 'Bazar y cocina', contacto: 'Mónica Ferro', tel: '3514 10-3367', direccion: 'Marcelo T. de Alvear 380', lat: -31.4205, lng: -64.1915, descuento: 0, usuario: 'lacanada', clave: '1234', vol: 1.8, alta: 'Desde octubre 2026' },
    { id: 'm8', nombre: 'NutriFit Suplementos', rubro: 'Suplementos', contacto: 'Ezequiel Toledo', tel: '3516 89-4402', direccion: 'Av. Vélez Sarsfield 1120', lat: -31.4405, lng: -64.1905, descuento: 15, usuario: 'nutrifit', clave: '1234', vol: 5.0, alta: 'Desde febrero 2026' }
  ];

  var CALLES = ['Av. Colón', 'Av. Vélez Sarsfield', 'Bv. San Juan', 'Av. Rafael Núñez', 'Obispo Trejo', 'Ituzaingó', 'Av. Hipólito Yrigoyen', 'Av. Sabattini', 'Av. Fuerza Aérea', 'Av. Juan B. Justo', 'Av. Monseñor Pablo Cabrera', 'Av. Castro Barros', 'Bv. Los Granaderos', 'Av. Patria', 'Av. O\'Higgins', 'Duarte Quirós', '27 de Abril', 'Deán Funes', 'Santa Rosa', 'Jujuy', 'La Rioja', 'Av. Richieri', 'Av. Valparaíso', 'Bv. Chacabuco', 'Av. Maipú', 'Corro', 'Rondeau', 'Belgrano', 'Independencia', 'Laprida', 'Av. Emilio Caraffa', 'Tucumán', 'Mendoza', 'Rivera Indarte', 'Av. Ricchieri', 'Av. Armada Argentina', 'Sucre', 'Lima', 'Entre Ríos', 'Fragueiro'];
  var NOMBRES = ['Lucía', 'Martín', 'Camila', 'Joaquín', 'Florencia', 'Tomás', 'Valentina', 'Gonzalo', 'Micaela', 'Facundo', 'Julieta', 'Santiago', 'Rocío', 'Nahuel', 'Carolina', 'Ignacio', 'Daniela', 'Federico', 'Paula', 'Emiliano', 'Antonella', 'Leandro', 'Milagros', 'Ramiro', 'Belén', 'Cristian', 'Abril', 'Marcos', 'Luciana', 'Sebastián', 'Eugenia', 'Hernán', 'Natalia', 'Pablo', 'Agostina', 'Alejandro'];
  var APELLIDOS = ['González', 'Rodríguez', 'Gómez', 'Fernández', 'López', 'Díaz', 'Martínez', 'Pérez', 'Romero', 'Sosa', 'Álvarez', 'Torres', 'Ruiz', 'Ramírez', 'Flores', 'Acosta', 'Benítez', 'Medina', 'Herrera', 'Suárez', 'Aguirre', 'Giménez', 'Gutiérrez', 'Pereyra', 'Rojas', 'Molina', 'Castro', 'Ortiz', 'Ledesma', 'Vera', 'Peralta', 'Cabrera', 'Moyano', 'Bazán', 'Heredia', 'Villarreal'];
  var NOTAS = ['', '', '', '', 'Timbre 3B', 'Dejar en portería', 'Casa con rejas verdes', 'Llamar antes de llegar', 'Después de las 14 h', 'Depto 5° C', 'Local a la calle', 'Portón negro', 'Preguntar por la mamá'];
  var MOTIVOS = ['No estaba el destinatario', 'Dirección incorrecta', 'Rechazado por el cliente', 'No atendió el teléfono'];

  function costoUnit(db, comercio, zona) {
    var base = zona ? zona.precio : 3500;
    return Math.round(base * (1 - (comercio.descuento || 0) / 100) / 50) * 50;
  }

  function seed() {
    var r = rng(20261206);
    var pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var now = Date.now();
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var DIAS = 66;

    var db = {
      v: 1, creado: now,
      config: { empresa: 'Blittz', whatsapp: '5493513246479', pagoPorEntrega: 1500, admin: { nombre: 'Jorge Colombetti', usuario: 'jorge', clave: 'blittz' } },
      cadetes: JSON.parse(JSON.stringify(CADETES)),
      zonas: ZONAS.map(function (z) { var o = JSON.parse(JSON.stringify(z)); o.color = COLORES_ZONA[z.id]; return o; }),
      comercios: JSON.parse(JSON.stringify(COMERCIOS)),
      operadores: [{ id: 'u1', nombre: 'Carla Medina', rol: 'Operadora de oficina', usuario: 'carla', clave: '1234', permisos: ['asignar', 'pedidos', 'consulta'] }],
      pedidos: [], movimientos: [], seq: 10000, seqMov: 1
    };
    var cadById = {}; db.cadetes.forEach(function (c) { cadById[c.id] = c; });
    var zonaPeso = [1.3, 1.4, 1.2, 0.8, 0.9, 0.6];

    function zonaAzar() {
      var tot = zonaPeso.reduce(function (a, b) { return a + b; }, 0), x = r() * tot;
      for (var i = 0; i < zonaPeso.length; i++) { x -= zonaPeso[i]; if (x <= 0) return db.zonas[i]; }
      return db.zonas[0];
    }

    function nuevoPedido(com, tIngreso) {
      var z = zonaAzar();
      var pt = puntoEnZona(z, r);
      var bultos = r() < 0.86 ? 1 : (r() < 0.75 ? 2 : 3);
      var unit = costoUnit(db, com, z);
      db.seq++;
      return {
        id: 'BL-' + db.seq,
        ventaML: '2000' + String(Math.floor(1e11 + r() * 8.9e11)) + String(Math.floor(r() * 10)),
        comercioId: com.id,
        fecha: tIngreso,
        escaneadoEn: tIngreso,
        dest: {
          nombre: pick(NOMBRES) + ' ' + pick(APELLIDOS),
          tel: '351 ' + (4 + Math.floor(r() * 4)) + String(Math.floor(10 + r() * 89)) + '-' + String(Math.floor(1000 + r() * 8999)),
          direccion: pick(CALLES) + ' ' + Math.floor(100 + r() * 4400),
          barrio: pick(z.barrios), notas: pick(NOTAS), lat: pt[0], lng: pt[1]
        },
        zonaId: z.id, cadeteId: z.cadeteId, bultos: bultos, costoUnit: unit, total: unit * bultos,
        estado: 'escaneado', visto: true, log: []
      };
    }

    for (var d = DIAS; d >= 0; d--) {
      var dia = new Date(hoy.getTime() - d * DAY);
      var dow = dia.getDay();
      var fDia = d === 0 ? 1.15 : (dow === 0 ? 0.25 : (dow === 6 ? 0.55 : 1));
      var crec = 0.78 + 0.42 * (1 - d / DIAS);
      db.comercios.forEach(function (com) {
        var n = Math.round(com.vol * fDia * crec * (0.55 + r() * 0.9));
        if (com.id === 'm7' && d > 50) n = 0; // alta en octubre
        for (var k = 0; k < n; k++) {
          var tIng, p;
          if (d === 0) {
            var span = Math.max(600000, Math.min(7 * 3600000, now - hoy.getTime() - 120000));
            tIng = now - 60000 - Math.floor(r() * span);
          } else {
            tIng = dia.getTime() + (8 + r() * 8) * 3600000;
          }
          p = nuevoPedido(com, Math.floor(tIng));
          var tRet = p.fecha + (25 + r() * 70) * 60000;
          var tAsig = tRet + (10 + r() * 40) * 60000;
          var tSal = tAsig + (15 + r() * 60) * 60000;
          var tEnt = tSal + (35 + r() * 260) * 60000;
          if (d > 0) {
            p.retiradoEn = tRet; p.asignadoEn = tAsig; p.salioEn = tSal;
            if (r() < 0.955) {
              p.estado = 'entregado'; p.entregadoEn = tEnt;
              p.cerradoPor = r() < 0.06 ? pick(db.cadetes).id : p.cadeteId;
              p.recibio = r() < 0.8 ? 'Titular' : pick(NOMBRES) + ' (familiar)';
            } else {
              p.estado = 'no_entregado'; p.noEntregadoEn = tEnt; p.motivo = pick(MOTIVOS); p.cerradoPor = p.cadeteId;
            }
          } else {
            var x = r(), gap = now - p.fecha, st = function (f) { return p.fecha + Math.floor(gap * f); };
            if (x < 0.22) { p.estado = 'escaneado'; p.visto = r() < 0.3; }
            else if (x < 0.40) { p.estado = 'en_deposito'; p.retiradoEn = st(0.4); p.asignadoEn = st(0.5); }
            else if (x < 0.70) { p.estado = 'en_camino'; p.retiradoEn = st(0.3); p.asignadoEn = st(0.4); p.salioEn = st(0.55); }
            else {
              p.retiradoEn = st(0.2); p.asignadoEn = st(0.3); p.salioEn = st(0.45); p.entregadoEn = st(0.9);
              p.estado = 'entregado'; p.cerradoPor = p.cadeteId; p.recibio = 'Titular';
            }
            if (p.asignadoEn && p.asignadoEn > now) p.asignadoEn = now - 60000;
          }
          if (r() < 0.03 && p.asignadoEn) {
            var otro = pick(db.cadetes);
            if (otro.id !== p.cadeteId) {
              p.log.push({ t: p.asignadoEn + 1200000, txt: 'Reasignado de ' + otro.nombre + ' a ' + cadById[p.cadeteId].nombre + ' (cambio de recorrido)' });
              p.asignadoInicial = otro.id;
            }
          }
          if (p.estado === 'escaneado') { p.confirmado = false; }
          else { p.confirmado = true; p.cadeteConf = p.cadeteId; p.confirmadoEn = p.asignadoEn; }
          db.pedidos.push(p);
        }
      });
    }
    db.pedidos.sort(function (a, b) { return a.fecha - b.fecha; });
    // renumerar en orden cronológico
    db.pedidos.forEach(function (p, i) { p.id = 'BL-' + (10001 + i); });
    db.seq = 10000 + db.pedidos.length;

    // Cobros a comercios: mes completo anterior pagado, último mes parcial
    var mesActual = new Date(hoy.getFullYear(), hoy.getMonth(), 1).getTime();
    var mesPasado = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1).getTime();
    var patronUltimo = { m1: 1, m2: 1, m3: 0.5, m4: 0, m5: 1, m6: 0.7, m7: 1, m8: 0.4 };
    var medios = ['Transferencia', 'Transferencia', 'Mercado Pago', 'Efectivo'];
    db.comercios.forEach(function (com) {
      var porMes = {};
      db.pedidos.forEach(function (p) {
        if (p.comercioId !== com.id || p.fecha >= mesActual) return;
        var dt = new Date(p.fecha), k = dt.getFullYear() + '-' + dt.getMonth();
        porMes[k] = (porMes[k] || 0) + p.total;
      });
      Object.keys(porMes).forEach(function (k) {
        var parts = k.split('-'), y = +parts[0], m = +parts[1];
        var inicio = new Date(y, m, 1).getTime();
        var cobroDia = new Date(y, m + 1, 3 + Math.floor(r() * 5), 11, 30).getTime();
        if (cobroDia > now) cobroDia = now - DAY;
        var frac = inicio === mesPasado ? patronUltimo[com.id] : 1;
        if (frac <= 0) return;
        var mes = new Date(y, m, 1).toLocaleDateString('es-AR', { month: 'long' });
        if (frac >= 1) {
          db.movimientos.push({ id: 'mv' + (db.seqMov++), tipo: 'cobro', comercioId: com.id, fecha: cobroDia, monto: porMes[k], medio: pick(medios), nota: 'Envíos de ' + mes });
        } else {
          db.movimientos.push({ id: 'mv' + (db.seqMov++), tipo: 'cobro', comercioId: com.id, fecha: cobroDia, monto: Math.round(porMes[k] * frac / 1000) * 1000, medio: pick(medios), nota: 'Pago a cuenta, envíos de ' + mes });
        }
      });
    });

    // Pagos a cadetes: cada lunes se liquida la semana anterior
    var lunes = new Date(hoy); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    var primerDia = hoy.getTime() - DIAS * DAY;
    for (var L = lunes.getTime(); L - 7 * DAY >= primerDia - 7 * DAY; L -= 7 * DAY) {
      var desde = L - 7 * DAY, hasta = L;
      db.cadetes.forEach(function (c, i) {
        if (L === lunes.getTime() && (i === 1 || i === 4)) return; // dos cadetes sin cobrar todavía
        var n = db.pedidos.filter(function (p) { return p.estado === 'entregado' && p.cerradoPor === c.id && p.entregadoEn >= desde && p.entregadoEn < hasta; }).length;
        if (!n) return;
        var f1 = new Date(desde).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
        var f2 = new Date(hasta - DAY).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
        db.movimientos.push({ id: 'mv' + (db.seqMov++), tipo: 'pago', cadeteId: c.id, fecha: Math.min(L + 18 * 3600000, now - 3600000), monto: n * db.config.pagoPorEntrega, medio: 'Transferencia', nota: 'Liquidación semana ' + f1 + ' al ' + f2 + ' (' + n + ' entregas)' });
      });
    }
    db.movimientos.sort(function (a, b) { return a.fecha - b.fecha; });
    return db;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { }
    var db = seed(); save(db); return db;
  }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('No se pudo guardar', e); } }
  function reset() { var db = seed(); save(db); return db; }

  window.Blittz = { KEY: KEY, load: load, save: save, reset: reset, pointInPoly: pointInPoly, zonaDePunto: zonaDePunto, puntoEnZona: puntoEnZona, costoUnit: costoUnit, rng: rng };
})();
