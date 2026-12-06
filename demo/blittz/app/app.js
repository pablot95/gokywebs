/* Blittz — sistema de gestión de envíos Flex (demo, datos en el navegador) */
(function () {
  'use strict';
  var B = window.Blittz;
  var DB = B.load();
  var DAY = 86400000;
  var root = document.getElementById('root');

  /* ================= Utilidades ================= */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fARS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
  var fNum = new Intl.NumberFormat('es-AR');
  var money = function (n) { return fARS.format(Math.round(n || 0)); };
  var num = function (n) { return fNum.format(n || 0); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var fdate = function (t) { if (!t) return '—'; var d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
  var ftime = function (t) { if (!t) return ''; var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var fdt = function (t) { return t ? fdate(t) + ' ' + ftime(t) : '—'; };
  var iso = function (t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parseIso = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); };
  var hoy0 = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  var iniciales = function (n) { return String(n || '').split(' ').map(function (x) { return x[0]; }).slice(0, 2).join('').toUpperCase(); };
  var save = function () { B.save(DB); };
  var byId = function (arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; };
  var cad = function (id) { return byId(DB.cadetes, id); };
  var com = function (id) { return byId(DB.comercios, id); };
  var zon = function (id) { return byId(DB.zonas, id); };
  var ped = function (id) { return byId(DB.pedidos, id); };
  var mesNombre = function (t) { return new Date(t).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  var EST = {
    escaneado: 'En comercio', en_deposito: 'En depósito', en_camino: 'En reparto',
    entregado: 'Entregado', no_entregado: 'No entregado', anulado: 'Anulado'
  };
  var estTag = function (e) { return '<span class="est est-' + e + '">' + EST[e] + '</span>'; };
  var cadTag = function (id) { var c = cad(id); return c ? '<span class="cad"><i style="background:' + c.color + '"></i>' + esc(c.nombre) + '</span>' : '<span class="muted">Sin asignar</span>'; };

  /* Íconos (trazos estilo Lucide) */
  var IC = {
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    store: '<path d="M3 9 5 4h14l2 5"/><path d="M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',
    bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h2l3 11.5M5.5 17.5 9 10h7l-3.5 7.5M9 10 7.5 6H5"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
    excel: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13l4 5M13 13l-4 5"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    wa: '<path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8c-1-.4-1.9-1.3-2.3-2.3l.8-1-1-2z"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    draw: '<path d="m12 19 7-7 3 3-7 7zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'
  };
  var ic = function (n, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; };
  var LOGO = '<span class="bolt">' + ic('bolt') + '</span>Blittz';

  function toast(msg, opts) {
    opts = opts || {};
    var t = document.createElement('div');
    t.className = 'toast' + (opts.red ? ' red' : '');
    t.innerHTML = (opts.red ? '<span class="reddot"></span>' : ic('check')) + '<span style="flex:1">' + msg + '</span>' + (opts.action ? '<button type="button">' + esc(opts.action) + '</button>' : '');
    if (opts.action) t.querySelector('button').onclick = function () { opts.onAction(); t.remove(); };
    $('#toasts').appendChild(t);
    setTimeout(function () { t.style.transition = '.3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); }, opts.ms || 4200);
  }

  function modal(title, body, foot, cls) {
    closeModal();
    var bg = document.createElement('div');
    bg.className = 'modal-bg'; bg.id = 'modal';
    bg.innerHTML = '<div class="modal ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="modal-h"><h3>' + title + '</h3><button class="x" data-close aria-label="Cerrar">' + ic('x') + '</button></div><div class="modal-b">' + body + '</div>' + (foot ? '<div class="modal-f">' + foot + '</div>' : '') + '</div>';
    document.body.appendChild(bg);
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-close]')) closeModal(); });
    var f = bg.querySelector('input,select,textarea'); if (f && window.innerWidth > 720) setTimeout(function () { f.focus(); }, 50);
    return bg;
  }
  function closeModal() { var m = $('#modal'); if (m) { stopScanner(); m.remove(); } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  function confirmar(texto, okLabel, fn) {
    var m = modal('¿Confirmás?', '<p style="margin:0">' + texto + '</p>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="cf-ok">' + esc(okLabel || 'Confirmar') + '</button>');
    $('#cf-ok', m).onclick = function () { closeModal(); fn(); };
  }

  /* ================= Rangos y cuentas ================= */
  var PRESETS = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7d', 'Últimos 7 días'], ['mes', 'Este mes'], ['mes_ant', 'Mes pasado'], ['30d', 'Últimos 30 días'], ['todo', 'Todo'], ['custom', 'Elegir fechas…']];
  function rango(f) {
    var h = hoy0(), d = new Date(h);
    switch (f.rango) {
      case 'hoy': return [h, h + DAY];
      case 'ayer': return [h - DAY, h];
      case '7d': return [h - 6 * DAY, h + DAY];
      case '30d': return [h - 29 * DAY, h + DAY];
      case 'mes': return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), h + DAY];
      case 'mes_ant': return [new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), new Date(d.getFullYear(), d.getMonth(), 1).getTime()];
      case 'custom': return [f.desde ? parseIso(f.desde) : 0, f.hasta ? parseIso(f.hasta) + DAY : h + DAY];
      default: return [0, h + 10 * DAY];
    }
  }
  function rangoTexto(f) {
    if (f.rango === 'custom') return (f.desde ? fdate(parseIso(f.desde)) : 'inicio') + ' al ' + (f.hasta ? fdate(parseIso(f.hasta)) : 'hoy');
    var p = PRESETS.filter(function (x) { return x[0] === f.rango; })[0];
    return p ? p[1].toLowerCase() : '';
  }
  function rangoUI(f, prefix) {
    prefix = prefix || 'f';
    return '<div class="f"><label for="' + prefix + '-rango">Período</label><select class="input" id="' + prefix + '-rango">' +
      PRESETS.map(function (p) { return '<option value="' + p[0] + '"' + (f.rango === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="f' + (f.rango === 'custom' ? '' : ' hidden') + '" id="' + prefix + '-custom"><label>Desde / hasta</label><div class="range-custom"><input type="date" class="input" id="' + prefix + '-desde" value="' + (f.desde || '') + '" aria-label="Desde"><input type="date" class="input" id="' + prefix + '-hasta" value="' + (f.hasta || '') + '" aria-label="Hasta"></div></div>';
  }
  function bindRango(f, prefix, onChange) {
    prefix = prefix || 'f';
    var sel = $('#' + prefix + '-rango');
    sel.onchange = function () {
      f.rango = sel.value;
      if (f.rango === 'custom' && !f.desde) { f.desde = iso(hoy0() - 13 * DAY); f.hasta = iso(hoy0()); }
      onChange();
    };
    ['desde', 'hasta'].forEach(function (k) { var el = $('#' + prefix + '-' + k); if (el) el.onchange = function () { f[k] = el.value; onChange(); }; });
  }

  var facturable = function (p) { return p.estado !== 'anulado'; };
  function cuentaComercio(cid, r) {
    var fact = 0, n = 0, cob = 0, factAll = 0, cobAll = 0;
    DB.pedidos.forEach(function (p) {
      if (p.comercioId !== cid || !facturable(p)) return;
      factAll += p.total;
      if (!r || (p.fecha >= r[0] && p.fecha < r[1])) { fact += p.total; n++; }
    });
    DB.movimientos.forEach(function (m) {
      if (m.tipo !== 'cobro' || m.comercioId !== cid) return;
      cobAll += m.monto;
      if (!r || (m.fecha >= r[0] && m.fecha < r[1])) cob += m.monto;
    });
    return { n: n, facturado: fact, cobrado: cob, saldo: factAll - cobAll, factAll: factAll, cobAll: cobAll };
  }
  function cuentaCadete(cid, r) {
    var pago = DB.config.pagoPorEntrega, ent = 0, entAll = 0, pag = 0, pagAll = 0, noEnt = 0;
    DB.pedidos.forEach(function (p) {
      if (p.cerradoPor !== cid) return;
      if (p.estado === 'entregado') { entAll++; if (!r || (p.entregadoEn >= r[0] && p.entregadoEn < r[1])) ent++; }
      if (p.estado === 'no_entregado' && (!r || (p.noEntregadoEn >= r[0] && p.noEntregadoEn < r[1]))) noEnt++;
    });
    DB.movimientos.forEach(function (m) {
      if (m.tipo !== 'pago' || m.cadeteId !== cid) return;
      pagAll += m.monto; if (!r || (m.fecha >= r[0] && m.fecha < r[1])) pag += m.monto;
    });
    return { entregas: ent, noEnt: noEnt, ganado: ent * pago, pagado: pag, saldo: entAll * pago - pagAll };
  }

  /* ================= QR ================= */
  function qrTexto(p) {
    var c = com(p.comercioId), z = zon(p.zonaId), k = cad(p.cadeteId);
    return ['BLITTZ ' + p.id, 'Venta ML: ' + p.ventaML, 'Comercio: ' + (c ? c.nombre : ''), 'Destinatario: ' + p.dest.nombre + ' · ' + p.dest.tel,
      'Dirección: ' + p.dest.direccion + ', ' + p.dest.barrio + ', Córdoba', p.dest.notas ? 'Notas: ' + p.dest.notas : '',
      'Zona: ' + (z ? z.nombre : '—') + ' · Cadete: ' + (k ? k.nombre : '—'), 'Ingreso: ' + fdt(p.fecha) + ' · Bultos: ' + p.bultos].filter(Boolean).join('\n');
  }
  function qrSvg(text) {
    if (!window.qrcode) return '<div style="width:190px;height:190px;display:grid;place-items:center" class="muted">QR</div>';
    var q = window.qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text))); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }
  function idDeQR(text) {
    var m = String(text).match(/BL-\d{4,}/i);
    if (m) return m[0].toUpperCase();
    try { var j = JSON.parse(text); if (j && j.id) return String(j.id); } catch (e) { }
    return String(text).trim();
  }

  /* ================= Escáner (cámara) ================= */
  var scanner = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[src="' + src + '"]')) return res();
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function startScanner(elId, onCode) {
    var el = document.getElementById(elId);
    el.innerHTML = '<div class="empty" style="color:#bbb">Abriendo la cámara…</div>';
    loadScript('https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js').then(function () {
      el.innerHTML = '';
      scanner = new window.Html5Qrcode(elId);
      return scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 230, height: 230 } }, function (txt) {
        var s = scanner; scanner = null; s.stop().catch(function () { }).then(function () { onCode(txt); });
      });
    }).catch(function () {
      el.innerHTML = '<div class="empty" style="color:#ddd">No pudimos abrir la cámara.<br>Escribí el número a mano abajo.</div>';
    });
  }
  function stopScanner() { if (scanner) { try { scanner.stop().catch(function () { }); } catch (e) { } scanner = null; } }
  function modalEscaner(titulo, ayuda, onCode) {
    var m = modal(titulo, '<div class="scan-area"><div id="reader"></div></div><p class="muted" style="font-size:13px;margin:12px 0">' + ayuda + '</p>' +
      '<form id="sc-f" style="display:flex;gap:8px"><input class="input" id="sc-in" placeholder="BL-10234 o número de venta" autocomplete="off"><button class="btn btn-pri">Buscar</button></form>');
    startScanner('reader', function (t) { closeModal(); onCode(t); });
    $('#sc-f', m).onsubmit = function (e) { e.preventDefault(); var v = $('#sc-in', m).value.trim(); if (v) { closeModal(); onCode(v); } };
  }

  /* ================= Excel ================= */
  function exportar(nombre, hojas) {
    var go = function () {
      var wb = window.XLSX.utils.book_new();
      hojas.forEach(function (h) {
        var ws = window.XLSX.utils.json_to_sheet(h.rows);
        if (h.rows.length) ws['!cols'] = Object.keys(h.rows[0]).map(function (k) { return { wch: Math.min(42, Math.max(k.length + 2, ...h.rows.slice(0, 80).map(function (r) { return String(r[k] == null ? '' : r[k]).length + 1; }))) }; });
        window.XLSX.utils.book_append_sheet(wb, ws, h.nombre.slice(0, 31));
      });
      window.XLSX.writeFile(wb, nombre + '.xlsx');
      toast('Descargado <b>' + esc(nombre) + '.xlsx</b>');
    };
    if (window.XLSX) return go();
    toast('Preparando el Excel…', { ms: 1500 });
    loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js').then(go).catch(function () { toast('No se pudo generar el Excel (sin conexión).'); });
  }
  function filaPedido(p) {
    var c = com(p.comercioId), z = zon(p.zonaId), k = cad(p.cadeteId), cc = cad(p.cerradoPor);
    return {
      'ID': p.id, 'Fecha': fdate(p.fecha), 'Hora': ftime(p.fecha), 'N.º de venta ML': p.ventaML, 'Comercio': c ? c.nombre : '',
      'Destinatario': p.dest.nombre, 'Teléfono': p.dest.tel, 'Dirección': p.dest.direccion, 'Barrio': p.dest.barrio, 'Zona': z ? z.nombre : '',
      'Cadete asignado': k ? k.nombre : '', 'Cerró': cc ? cc.nombre : '', 'Estado': EST[p.estado],
      'Entregado': p.entregadoEn ? fdt(p.entregadoEn) : '', 'Bultos': p.bultos, 'Costo unitario': p.costoUnit, 'Costo total': p.total
    };
  }

  /* ================= Sesión ================= */
  var SES_KEY = 'blittz_sesion';
  var sesion = null;
  try { sesion = JSON.parse(sessionStorage.getItem(SES_KEY) || 'null'); } catch (e) { }
  function login(rol, id) { sesion = { rol: rol, id: id }; sessionStorage.setItem(SES_KEY, JSON.stringify(sesion)); location.hash = rol === 'admin' ? '#/inicio' : '#/'; render(); }
  function logout() { sesion = null; sessionStorage.removeItem(SES_KEY); location.hash = ''; render(); }

  /* Sincronización entre pestañas: cuando un comercio escanea, al admin le aparece el punto rojo */
  window.addEventListener('storage', function (e) {
    if (e.key !== B.KEY || !e.newValue) return;
    var antes = {}; DB.pedidos.forEach(function (p) { antes[p.id] = 1; });
    DB = JSON.parse(e.newValue);
    if (sesion && sesion.rol === 'admin') {
      var nuevos = DB.pedidos.filter(function (p) { return !antes[p.id] && p.estado === 'escaneado'; });
      if (nuevos.length) {
        var c = com(nuevos[0].comercioId);
        toast('<b>' + esc(c ? c.nombre : 'Un comercio') + '</b> escaneó ' + (nuevos.length > 1 ? nuevos.length + ' paquetes' : 'el paquete ' + nuevos[0].id), { red: true, action: 'Ver', onAction: function () { location.hash = '#/inicio'; }, ms: 7000 });
      }
    }
    if (!$('#modal')) render();
  });

  /* ================= Login ================= */
  function vLogin() {
    var ped30 = DB.pedidos.filter(function (p) { return p.fecha >= hoy0() - 29 * DAY; });
    var ent = ped30.filter(function (p) { return p.estado === 'entregado'; }).length;
    root.innerHTML = '<div class="login"><div class="login-art"><a class="logo" href="../">' + LOGO + '</a>' +
      '<div><h1>Cada paquete, con <em>nombre y apellido.</em></h1><p style="margin-top:16px">Escaneo por comercio, zonas en el mapa, cadetes con su propio panel y la cuenta de cada cliente al día.</p></div>' +
      '<div class="login-grid"><div><b>' + num(ped30.length) + '</b><span>envíos en 30 días (demo)</span></div><div><b>' + Math.round(ent / Math.max(1, ped30.length) * 100) + '%</b><span>entregados al primer intento</span></div><div><b>' + DB.cadetes.length + '</b><span>cadetes en la calle</span></div></div></div>' +
      '<div class="login-box"><div class="login-card"><h2>Ingresar</h2><p class="sub">Con tu usuario y contraseña de Blittz.</p>' +
      '<form id="lf"><div class="field"><label for="lu">Usuario</label><input class="input" id="lu" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="field"><label for="lp">Contraseña</label><input class="input" id="lp" type="password" autocomplete="current-password" required></div>' +
      '<div class="err" id="lerr"></div><button class="btn btn-pri btn-block btn-lg">Entrar</button></form>' +
      '<div class="demo-users"><h4>Demo: entrar con un clic</h4><div class="chips" style="margin-bottom:10px"><button class="chip admin" data-l="admin|admin"><span class="dot"></span>Jorge · Administración</button></div>' +
      '<div class="lbl" style="margin:12px 0 6px">Cadetes</div><div class="chips">' + DB.cadetes.map(function (c) { return '<button class="chip" data-l="cadete|' + c.id + '"><span class="dot" style="background:' + c.color + '"></span>' + esc(c.nombre.split(' ')[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="lbl" style="margin:12px 0 6px">Comercios</div><div class="chips">' + DB.comercios.map(function (c) { return '<button class="chip" data-l="comercio|' + c.id + '"><span class="dot" style="background:var(--ink)"></span>' + esc(c.nombre) + '</button>'; }).join('') + '</div>' +
      '<p class="muted" style="font-size:12.5px;margin-top:14px">Tip: abrí un comercio en otra pestaña, escaneá un paquete y mirá cómo le aparece el punto rojo a Jorge.</p></div></div></div></div>';
    $$('[data-l]').forEach(function (b) { b.onclick = function () { var p = b.dataset.l.split('|'); login(p[0], p[1]); }; });
    $('#lf').onsubmit = function (e) {
      e.preventDefault();
      var u = $('#lu').value.trim().toLowerCase(), p = $('#lp').value;
      if (u === DB.config.admin.usuario && p === DB.config.admin.clave) return login('admin', 'admin');
      var c = DB.cadetes.filter(function (x) { return x.usuario === u && x.clave === p; })[0]; if (c) return login('cadete', c.id);
      var m = DB.comercios.filter(function (x) { return x.usuario === u && x.clave === p; })[0]; if (m) return login('comercio', m.id);
      $('#lerr').textContent = 'Usuario o contraseña incorrectos.';
    };
  }

  /* ================= Admin: shell ================= */
  var NAV = [
    ['inicio', 'Inicio', 'home'], ['pedidos', 'Pedidos', 'box'], ['mapa', 'Mapa y zonas', 'map'], ['consulta', 'Consulta de paquetes', 'search'],
    ['sep'], ['comercios', 'Comercios', 'store'], ['cadetes', 'Cadetes', 'bike'], ['finanzas', 'Pagos y cobros', 'cash'], ['exportar', 'Exportar a Excel', 'excel'],
    ['sep'], ['ajustes', 'Ajustes', 'cog']
  ];
  function rojos() { return DB.pedidos.filter(function (p) { return p.estado === 'escaneado'; }); }
  function shell(active, html) {
    var nRojo = rojos().length;
    root.innerHTML = '<div class="shell" id="shell"><aside class="side" id="side"><a class="logo" href="#/inicio">' + LOGO + '</a><nav class="nav">' +
      NAV.map(function (n) {
        if (n[0] === 'sep') return '<div class="sep"></div>';
        var badge = n[0] === 'inicio' && nRojo ? '<span class="badge-red" title="Paquetes escaneados para retirar">' + nRojo + '</span>' : '';
        return '<a href="#/' + n[0] + '" class="' + (active === n[0] ? 'on' : '') + '">' + ic(n[2]) + n[1] + badge + '</a>';
      }).join('') +
      '</nav><div class="side-user"><span class="avatar" style="background:var(--volt);color:var(--ink)">JC</span><div><b>' + esc(DB.config.admin.nombre) + '</b><span>Administración</span></div><button id="logout" title="Salir" aria-label="Salir">' + ic('out') + '</button></div></aside>' +
      '<div class="main"><div class="topbar"><button class="hb" id="hb" aria-label="Menú">' + ic('menu') + '</button><a class="logo" href="#/inicio">' + LOGO + '</a>' +
      (nRojo ? '<a class="tb-red" href="#/inicio"><span class="reddot"></span>' + nRojo + ' para retirar</a>' : '') + '</div><div class="page" id="page">' + html + '</div></div></div>';
    $('#logout').onclick = logout;
    $('#hb').onclick = function () { $('#shell').classList.toggle('menu-open'); };
    $('#shell').addEventListener('click', function (e) { if (e.target.id === 'shell' || e.target.closest('.nav a')) $('#shell').classList.remove('menu-open'); });
  }
  function head(t, sub, acts) { return '<div class="page-head"><div><h1>' + t + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="actions">' + (acts || '') + '</div></div>'; }

  /* ---------- Inicio ---------- */
  function vInicio() {
    var h = hoy0(), hoyP = DB.pedidos.filter(function (p) { return p.fecha >= h; });
    var rj = rojos();
    var porCom = {};
    rj.forEach(function (p) { (porCom[p.comercioId] = porCom[p.comercioId] || []).push(p); });
    var dep = DB.pedidos.filter(function (p) { return p.estado === 'en_deposito'; });
    var porCad = {};
    dep.forEach(function (p) { (porCad[p.cadeteId] = porCad[p.cadeteId] || []).push(p); });
    var calle = DB.pedidos.filter(function (p) { return p.estado === 'en_camino'; }).length;
    var entHoy = DB.pedidos.filter(function (p) { return p.estado === 'entregado' && p.entregadoEn >= h; }).length;
    var mes = rango({ rango: 'mes' }), mesAnt = rango({ rango: 'mes_ant' });
    var nMes = DB.pedidos.filter(function (p) { return facturable(p) && p.fecha >= mes[0] && p.fecha < mes[1]; });
    var factMes = nMes.reduce(function (a, p) { return a + p.total; }, 0);
    var porCobrar = DB.comercios.reduce(function (a, c) { return a + Math.max(0, cuentaComercio(c.id).saldo); }, 0);
    // mismo tramo del mes pasado
    var diasMes = new Date().getDate();
    var nAntTramo = DB.pedidos.filter(function (p) { return facturable(p) && p.fecha >= mesAnt[0] && p.fecha < mesAnt[0] + diasMes * DAY; }).length;
    var varPct = nAntTramo ? Math.round((nMes.length - nAntTramo) / nAntTramo * 100) : 0;

    var retirosHtml = Object.keys(porCom).length ? Object.keys(porCom).map(function (cid) {
      var c = com(cid), list = porCom[cid], nuevos = list.filter(function (p) { return !p.visto; }).length;
      var cads = {}; list.forEach(function (p) { cads[p.cadeteId] = (cads[p.cadeteId] || 0) + 1; });
      var ult = Math.max.apply(null, list.map(function (p) { return p.escaneadoEn; }));
      return '<div class="retiro"><span class="reddot"></span><div class="r-info"><b>' + esc(c.nombre) + '</b>' + (nuevos ? ' <span class="pill pill-new">' + nuevos + ' nuevo' + (nuevos > 1 ? 's' : '') + '</span>' : '') +
        '<div class="r-sub">' + esc(c.direccion) + ' · último escaneo ' + ftime(ult) + '</div><div class="r-cads">' + Object.keys(cads).map(function (k) { var x = cad(k); return '<span class="pill"><i style="width:8px;height:8px;border-radius:50%;background:' + x.color + '"></i>' + esc(x.nombre.split(' ')[0]) + ' · ' + cads[k] + '</span>'; }).join('') + '</div></div>' +
        '<div class="r-n">' + list.length + '</div><button class="btn btn-sm" data-ver-com="' + cid + '">Ver</button><button class="btn btn-sm btn-pri" data-retirar="' + cid + '">' + ic('check') + 'Retirado</button></div>';
    }).join('') : '<div class="empty">' + ic('check') + '<div>No hay paquetes esperando en comercios.</div></div>';

    var depHtml = Object.keys(porCad).length ? DB.cadetes.filter(function (c) { return porCad[c.id]; }).map(function (c) {
      return '<div class="retiro"><span class="avatar" style="background:' + c.color + '">' + iniciales(c.nombre) + '</span><div class="r-info"><b>' + esc(c.nombre) + '</b><div class="r-sub">' +
        porCad[c.id].map(function (p) { return p.id; }).slice(0, 4).join(', ') + (porCad[c.id].length > 4 ? '…' : '') + '</div></div><div class="r-n">' + porCad[c.id].length + '</div><button class="btn btn-sm btn-volt" data-despachar="' + c.id + '">' + ic('truck') + 'Entregado al cadete</button></div>';
    }).join('') : '<div class="empty">Nada en depósito.</div>';

    // últimos 30 días
    var dias = [];
    for (var i = 29; i >= 0; i--) {
      var d0 = h - i * DAY, n = 0;
      DB.pedidos.forEach(function (p) { if (p.fecha >= d0 && p.fecha < d0 + DAY && facturable(p)) n++; });
      dias.push({ t: d0, n: n });
    }
    var max = Math.max.apply(null, dias.map(function (d) { return d.n; })) || 1;
    var rankRows = DB.comercios.map(function (c) { return { c: c, n: nMes.filter(function (p) { return p.comercioId === c.id; }).length }; }).sort(function (a, b) { return b.n - a.n; });
    var rmax = rankRows[0] ? rankRows[0].n || 1 : 1;

    shell('inicio', head('Hola, Jorge', cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })) + ' · así viene el día', '<button class="btn" id="btn-scan">' + ic('scan') + 'Escanear paquete</button><button class="btn btn-pri" id="btn-nuevo">' + ic('plus') + 'Nuevo pedido</button>') +
      '<div class="grid g4 mb">' +
      '<div class="card kpi dark"><div class="k-l">Pedidos de hoy</div><div class="k-v">' + num(hoyP.length) + '</div><div class="k-s">' + entHoy + ' entregados · ' + calle + ' en reparto</div></div>' +
      '<div class="card kpi"><div class="k-l"><span class="reddot"></span>Esperando retiro</div><div class="k-v">' + rj.length + '</div><div class="k-s">en ' + Object.keys(porCom).length + ' comercio' + (Object.keys(porCom).length === 1 ? '' : 's') + '</div></div>' +
      '<div class="card kpi"><div class="k-l">Envíos del mes</div><div class="k-v">' + num(nMes.length) + '</div><div class="k-s"><span class="' + (varPct >= 0 ? 'up' : 'down') + '">' + (varPct >= 0 ? '▲ ' : '▼ ') + Math.abs(varPct) + '%</span> vs. mismos días del mes pasado</div></div>' +
      '<div class="card kpi"><div class="k-l">Facturado en el mes</div><div class="k-v">' + money(factMes) + '</div><div class="k-s">Por cobrar en total: <b>' + money(porCobrar) + '</b></div></div></div>' +
      '<div class="grid g2 mb"><div class="card"><div class="card-h"><h3><span class="reddot" style="margin-right:8px"></span>Para retirar en comercios</h3><span class="muted">Se actualiza solo cuando escanean</span></div><div class="retiros">' + retirosHtml + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>En depósito: a quién dárselo</h3><span class="muted">Según la zona de cada pedido</span></div><div class="retiros">' + depHtml + '</div></div></div>' +
      '<div class="grid g21"><div class="card"><div class="card-h"><h3>Envíos por día</h3><span class="muted">Últimos 30 días</span></div><div class="card-b"><div class="bars">' +
      dias.map(function (d) { var dw = new Date(d.t).getDay(); return '<div class="b' + (d.t === h ? ' today' : (dw === 0 || dw === 6 ? ' we' : '')) + '" style="height:' + Math.max(2, d.n / max * 100) + '%" data-t="' + fdate(d.t).slice(0, 5) + ' · ' + d.n + ' envíos"></div>'; }).join('') +
      '</div><div class="bars-x"><span>' + fdate(dias[0].t).slice(0, 5) + '</span><span>Hoy</span></div></div></div>' +
      '<div class="card"><div class="card-h"><h3>Comercios del mes</h3><a class="btn btn-sm btn-ghost" href="#/comercios">Ver todos</a></div><div class="card-b"><div class="rank">' +
      rankRows.slice(0, 6).map(function (r) { return '<div class="rank-row"><span>' + esc(r.c.nombre) + '</span><b>' + r.n + '</b><div class="bar"><i style="width:' + (r.n / rmax * 100) + '%"></i></div></div>'; }).join('') + '</div></div></div></div>');

    $$('[data-retirar]').forEach(function (b) {
      b.onclick = function () {
        var cid = b.dataset.retirar, t = Date.now(), list = rojos().filter(function (p) { return p.comercioId === cid; });
        var prev = list.map(function (p) { return JSON.stringify(p); });
        list.forEach(function (p) { p.estado = 'en_deposito'; p.retiradoEn = t; p.asignadoEn = t; p.visto = true; });
        save(); render();
        toast(list.length + ' paquete' + (list.length > 1 ? 's' : '') + ' de <b>' + esc(com(cid).nombre) + '</b> pasaron a depósito', {
          action: 'Deshacer', onAction: function () { prev.forEach(function (s) { var o = JSON.parse(s), p = ped(o.id); Object.keys(p).forEach(function (k) { delete p[k]; }); Object.assign(p, o); }); save(); render(); }
        });
      };
    });
    $$('[data-ver-com]').forEach(function (b) { b.onclick = function () { rojos().filter(function (p) { return p.comercioId === b.dataset.verCom; }).forEach(function (p) { p.visto = true; }); save(); PF.comercio = b.dataset.verCom; PF.estado = 'escaneado'; PF.rango = 'todo'; location.hash = '#/pedidos'; }; });
    $$('[data-despachar]').forEach(function (b) {
      b.onclick = function () {
        var c = cad(b.dataset.despachar), t = Date.now(), list = DB.pedidos.filter(function (p) { return p.estado === 'en_deposito' && p.cadeteId === c.id; });
        list.forEach(function (p) { p.estado = 'en_camino'; p.salioEn = t; });
        save(); render(); toast(list.length + ' paquete' + (list.length > 1 ? 's' : '') + ' en la calle con <b>' + esc(c.nombre) + '</b>');
      };
    });
    $('#btn-nuevo').onclick = function () { formPedido(); };
    $('#btn-scan').onclick = function () { modalEscaner('Escanear paquete', 'Apuntá al QR de Blittz para abrir el pedido.', abrirPorCodigo); };
  }

  function abrirPorCodigo(txt) {
    var id = idDeQR(txt), p = ped(id) || DB.pedidos.filter(function (x) { return x.ventaML === id; })[0];
    if (p) detallePedido(p.id); else toast('No encontramos el pedido «' + esc(id) + '»');
  }

  /* ---------- Pedidos ---------- */
  var PF = { rango: 'mes', q: '', comercio: '', cadete: '', estado: '', zona: '', page: 0, sel: {} };
  function filtrarPedidos(f) {
    var r = rango(f), q = (f.q || '').toLowerCase().trim();
    return DB.pedidos.filter(function (p) {
      if (p.fecha < r[0] || p.fecha >= r[1]) return false;
      if (f.comercio && p.comercioId !== f.comercio) return false;
      if (f.cadete && p.cadeteId !== f.cadete && p.cerradoPor !== f.cadete) return false;
      if (f.estado && p.estado !== f.estado) return false;
      if (f.zona && p.zonaId !== f.zona) return false;
      if (q) {
        var hay = (p.id + ' ' + p.ventaML + ' ' + p.dest.nombre + ' ' + p.dest.direccion + ' ' + p.dest.barrio + ' ' + p.dest.tel).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function opts(arr, sel, all) { return '<option value="">' + all + '</option>' + arr.map(function (x) { return '<option value="' + x.id + '"' + (sel === x.id ? ' selected' : '') + '>' + esc(x.nombre) + '</option>'; }).join(''); }

  function vPedidos() {
    var list = filtrarPedidos(PF), per = 40, pages = Math.max(1, Math.ceil(list.length / per));
    if (PF.page >= pages) PF.page = pages - 1;
    var slice = list.slice(PF.page * per, PF.page * per + per);
    var fact = list.filter(facturable), tot = fact.reduce(function (a, p) { return a + p.total; }, 0);
    var ent = list.filter(function (p) { return p.estado === 'entregado'; }).length;
    var nSel = Object.keys(PF.sel).length;
    var rjN = list.filter(function (p) { return p.estado === 'escaneado'; }).length;

    shell('pedidos', head('Pedidos', 'Todos los envíos, con quién los trajo, a quién se asignaron y quién los cerró.', '<button class="btn" id="exp">' + ic('excel') + 'Exportar lo filtrado</button><button class="btn btn-pri" id="nuevo">' + ic('plus') + 'Nuevo pedido</button>') +
      '<div class="card mb"><div class="filters">' +
      '<div class="f grow"><label for="q">Buscar</label><div class="search">' + ic('search') + '<input class="input" id="q" placeholder="ID, venta ML, destinatario, dirección, teléfono" value="' + esc(PF.q) + '"></div></div>' +
      rangoUI(PF) +
      '<div class="f"><label for="fc">Comercio</label><select class="input" id="fc">' + opts(DB.comercios, PF.comercio, 'Todos') + '</select></div>' +
      '<div class="f"><label for="fk">Cadete</label><select class="input" id="fk">' + opts(DB.cadetes, PF.cadete, 'Todos') + '</select></div>' +
      '<div class="f"><label for="fz">Zona</label><select class="input" id="fz">' + opts(DB.zonas, PF.zona, 'Todas') + '</select></div>' +
      '<div class="f"><label for="fe">Estado</label><select class="input" id="fe"><option value="">Todos</option>' + Object.keys(EST).map(function (k) { return '<option value="' + k + '"' + (PF.estado === k ? ' selected' : '') + '>' + EST[k] + '</option>'; }).join('') + '</select></div>' +
      '</div><div class="sumbar"><span><b>' + num(list.length) + '</b> envíos</span><span>Total: <b>' + money(tot) + '</b></span><span>Promedio por envío: <b>' + money(fact.length ? tot / fact.length : 0) + '</b></span><span>Entregados: <b>' + (list.length ? Math.round(ent / list.length * 100) : 0) + '%</b></span>' + (rjN ? '<span><span class="reddot"></span> <b>' + rjN + '</b> esperando retiro</span>' : '') + (PF.comercio || PF.cadete || PF.estado || PF.zona || PF.q ? '<button class="btn btn-sm btn-ghost" id="limpiar" style="margin-left:auto">Limpiar filtros</button>' : '') + '</div></div>' +
      '<div class="card">' + (nSel ? '<div class="bulk"><b>' + nSel + ' seleccionado' + (nSel > 1 ? 's' : '') + '</b><select class="input" id="bk-cad"><option value="">Asignar a cadete…</option>' + DB.cadetes.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nombre) + '</option>'; }).join('') + '</select><select class="input" id="bk-est"><option value="">Cambiar estado…</option>' + Object.keys(EST).map(function (k) { return '<option value="' + k + '">' + EST[k] + '</option>'; }).join('') + '</select><button class="btn btn-sm btn-ghost" style="color:#fff" id="bk-x">Quitar selección</button></div>' : '') +
      '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th><input type="checkbox" class="chk" id="chk-all" aria-label="Seleccionar página"></th><th>ID</th><th>Fecha</th><th>Venta ML</th><th>Comercio</th><th>Destinatario</th><th>Zona</th><th>Asignado a</th><th>Cerró</th><th>Estado</th><th class="r">Unit.</th><th class="r">Total</th></tr></thead><tbody>' +
      (slice.length ? slice.map(function (p) {
        var c = com(p.comercioId), z = zon(p.zonaId), red = p.estado === 'escaneado';
        return '<tr class="click' + (red ? ' is-red' : '') + '" data-p="' + p.id + '"><td class="nolab"><input type="checkbox" class="chk" data-sel="' + p.id + '"' + (PF.sel[p.id] ? ' checked' : '') + ' aria-label="Seleccionar ' + p.id + '"></td>' +
          '<td data-l="ID"><span class="id">' + (red ? '<span class="reddot" style="margin-right:7px;width:9px;height:9px"></span>' : '') + p.id + '</span>' + (red && !p.visto ? ' <span class="pill pill-new">nuevo</span>' : '') + '</td>' +
          '<td data-l="Fecha">' + fdate(p.fecha) + '<span class="sub">' + ftime(p.fecha) + '</span></td><td data-l="Venta ML" class="tnum">' + p.ventaML + '</td>' +
          '<td data-l="Comercio">' + esc(c ? c.nombre : '') + '</td><td data-l="Destinatario">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.barrio) + '</span></td>' +
          '<td data-l="Zona">' + esc(z ? z.nombre : '—') + '</td><td data-l="Asignado a">' + cadTag(p.cadeteId) + '</td><td data-l="Cerró">' + (p.cerradoPor ? cadTag(p.cerradoPor) : '<span class="muted">—</span>') + '</td>' +
          '<td data-l="Estado">' + estTag(p.estado) + '</td><td data-l="Unitario" class="r">' + money(p.costoUnit) + '</td><td data-l="Total" class="r"><b>' + money(p.total) + '</b>' + (p.bultos > 1 ? '<span class="sub">' + p.bultos + ' bultos</span>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="12" class="nolab"><div class="empty">No hay pedidos con esos filtros.</div></td></tr>') +
      '</tbody></table></div><div class="pager"><span>Mostrando ' + (list.length ? PF.page * per + 1 : 0) + '–' + Math.min(list.length, PF.page * per + per) + ' de ' + num(list.length) + '</span><div class="btns"><button class="btn btn-sm" id="pg-prev"' + (PF.page ? '' : ' disabled') + '>Anterior</button><button class="btn btn-sm" id="pg-next"' + (PF.page < pages - 1 ? '' : ' disabled') + '>Siguiente</button></div></div></div>');

    var re = function () { PF.page = 0; vPedidos(); };
    var qt; $('#q').oninput = function () { clearTimeout(qt); var v = this.value; qt = setTimeout(function () { PF.q = v; re(); var q = $('#q'); q.focus(); q.setSelectionRange(v.length, v.length); }, 250); };
    bindRango(PF, 'f', re);
    $('#fc').onchange = function () { PF.comercio = this.value; re(); };
    $('#fk').onchange = function () { PF.cadete = this.value; re(); };
    $('#fz').onchange = function () { PF.zona = this.value; re(); };
    $('#fe').onchange = function () { PF.estado = this.value; re(); };
    if ($('#limpiar')) $('#limpiar').onclick = function () { PF.comercio = PF.cadete = PF.estado = PF.zona = PF.q = ''; re(); };
    $('#pg-prev').onclick = function () { PF.page--; vPedidos(); window.scrollTo(0, 0); };
    $('#pg-next').onclick = function () { PF.page++; vPedidos(); window.scrollTo(0, 0); };
    $('#nuevo').onclick = function () { formPedido(); };
    $('#exp').onclick = function () { exportar('Blittz pedidos ' + rangoTexto(PF), [{ nombre: 'Pedidos', rows: list.map(filaPedido) }]); };
    $$('tr[data-p]').forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('input')) return; detallePedido(tr.dataset.p); }; });
    $$('[data-sel]').forEach(function (c) { c.onchange = function () { if (c.checked) PF.sel[c.dataset.sel] = 1; else delete PF.sel[c.dataset.sel]; vPedidos(); }; });
    $('#chk-all').onchange = function () { var on = this.checked; slice.forEach(function (p) { if (on) PF.sel[p.id] = 1; else delete PF.sel[p.id]; }); vPedidos(); };
    if (nSel) {
      $('#bk-x').onclick = function () { PF.sel = {}; vPedidos(); };
      $('#bk-cad').onchange = function () { var k = this.value; if (!k) return; Object.keys(PF.sel).forEach(function (id) { asignar(ped(id), k); }); var n = nSel; PF.sel = {}; save(); vPedidos(); toast(n + ' pedidos asignados a <b>' + esc(cad(k).nombre) + '</b>'); };
      $('#bk-est').onchange = function () { var e = this.value; if (!e) return; Object.keys(PF.sel).forEach(function (id) { cambiarEstado(ped(id), e, 'admin'); }); var n = nSel; PF.sel = {}; save(); vPedidos(); toast(n + ' pedidos pasaron a <b>' + EST[e] + '</b>'); };
    }
  }

  function asignar(p, cid) {
    if (!p || p.cadeteId === cid) return;
    var antes = cad(p.cadeteId);
    if (!p.asignadoInicial) p.asignadoInicial = p.cadeteId;
    p.log = p.log || [];
    p.log.push({ t: Date.now(), txt: 'Reasignado de ' + (antes ? antes.nombre : 'sin asignar') + ' a ' + cad(cid).nombre });
    p.cadeteId = cid;
    if (!p.asignadoEn) p.asignadoEn = Date.now();
  }
  function cambiarEstado(p, e, quien, extra) {
    var t = Date.now(); extra = extra || {};
    if (p.estado === e) return;
    p.log = p.log || [];
    if (e === 'escaneado') { p.visto = true; }
    if (e === 'en_deposito') { p.retiradoEn = p.retiradoEn || t; p.asignadoEn = p.asignadoEn || t; if (p.estado === 'no_entregado') { p.intento = (p.intento || 1) + 1; p.log.push({ t: t, txt: 'Vuelve a salir: intento ' + p.intento }); delete p.noEntregadoEn; delete p.motivo; delete p.cerradoPor; } }
    if (e === 'en_camino') { p.retiradoEn = p.retiradoEn || t; p.asignadoEn = p.asignadoEn || t; p.salioEn = t; }
    if (e === 'entregado') { p.retiradoEn = p.retiradoEn || t; p.salioEn = p.salioEn || t; p.entregadoEn = t; p.cerradoPor = quien === 'admin' ? p.cadeteId : quien; p.recibio = extra.recibio || 'Titular'; delete p.noEntregadoEn; delete p.motivo; }
    if (e === 'no_entregado') { p.noEntregadoEn = t; p.motivo = extra.motivo || 'Sin motivo'; p.cerradoPor = quien === 'admin' ? p.cadeteId : quien; }
    if (e === 'anulado') { p.log.push({ t: t, txt: 'Pedido anulado (no se factura)' }); }
    if (p.estado === 'entregado' && e !== 'entregado') { p.log.push({ t: t, txt: 'Se deshizo la entrega' }); delete p.entregadoEn; delete p.cerradoPor; }
    p.estado = e;
  }

  function timeline(p) {
    var c = com(p.comercioId), ev = [];
    ev.push({ t: p.escaneadoEn || p.fecha, txt: 'Escaneado por <b>' + esc(c ? c.nombre : 'comercio') + '</b>', cls: 'red' });
    if (p.retiradoEn) ev.push({ t: p.retiradoEn, txt: 'Retirado del comercio, en depósito Blittz' });
    if (p.asignadoEn) { var ai = cad(p.asignadoInicial || p.cadeteId), z = zon(p.zonaId); ev.push({ t: p.asignadoEn, txt: 'Asignado a <b>' + esc(ai ? ai.nombre : '—') + '</b>' + (z ? ' (' + esc(z.nombre) + ')' : '') }); }
    (p.log || []).forEach(function (l) { ev.push({ t: l.t, txt: esc(l.txt), cls: 'warn' }); });
    if (p.salioEn) ev.push({ t: p.salioEn, txt: 'Salió a reparto con ' + esc((cad(p.cadeteId) || {}).nombre || '') });
    if (p.entregadoEn) ev.push({ t: p.entregadoEn, txt: 'Entregado por <b>' + esc((cad(p.cerradoPor) || {}).nombre || '') + '</b> · recibió: ' + esc(p.recibio || 'Titular'), cls: 'ok' });
    if (p.noEntregadoEn) ev.push({ t: p.noEntregadoEn, txt: 'No entregado: ' + esc(p.motivo) + ' (' + esc((cad(p.cerradoPor) || {}).nombre || '') + ')', cls: 'warn' });
    ev.sort(function (a, b) { return a.t - b.t; });
    return '<ul class="timeline">' + ev.map(function (e) { return '<li class="' + (e.cls || '') + '"><time>' + fdt(e.t) + '</time>' + e.txt + '</li>'; }).join('') + '</ul>';
  }

  function detallePedido(id, opts) {
    opts = opts || {};
    var p = ped(id); if (!p) return;
    if (p.estado === 'escaneado' && !p.visto && sesion.rol === 'admin') { p.visto = true; save(); }
    var c = com(p.comercioId), z = zon(p.zonaId), k = cad(p.cadeteId);
    var admin = sesion.rol === 'admin';
    var body = '<div class="ped"><div><div class="qr-box"><div class="qr">' + qrSvg(qrTexto(p)) + '</div><div class="pid">' + p.id + '</div><div class="muted" style="font-size:12.5px">QR propio del pedido</div>' +
      '<button class="btn btn-sm btn-block" style="margin-top:10px" id="pd-print">' + ic('print') + 'Imprimir etiqueta</button></div>' +
      (k ? '<div class="assigned-box"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div><div class="muted" style="font-size:12px">Asignado a</div><b>' + esc(k.nombre) + '</b>' + (p.asignadoInicial && p.asignadoInicial !== p.cadeteId ? '<div class="muted" style="font-size:12px">Antes: ' + esc(cad(p.asignadoInicial).nombre) + '</div>' : '') + '</div></div>' : '') +
      '</div><div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">' + estTag(p.estado) + (p.intento > 1 ? '<span class="pill">Intento ' + p.intento + '</span>' : '') + '<span class="pill">' + esc(z ? z.nombre : 'Sin zona') + '</span></div>' +
      '<dl class="dl"><div><dt>N.º de venta ML</dt><dd class="tnum">' + p.ventaML + '</dd></div><div><dt>Fecha de ingreso</dt><dd>' + fdt(p.fecha) + '</dd></div>' +
      '<div><dt>Comercio</dt><dd>' + esc(c ? c.nombre : '') + '</dd></div><div><dt>Cerró el pedido</dt><dd>' + (p.cerradoPor ? esc(cad(p.cerradoPor).nombre) : '—') + '</dd></div>' +
      '<div><dt>Destinatario</dt><dd>' + esc(p.dest.nombre) + '</dd></div><div><dt>Teléfono</dt><dd><a href="tel:' + p.dest.tel.replace(/\D/g, '') + '">' + esc(p.dest.tel) + '</a></dd></div>' +
      '<div class="full"><dt>Dirección</dt><dd>' + esc(p.dest.direccion) + ', ' + esc(p.dest.barrio) + ', Córdoba · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + p.dest.lat + ',' + p.dest.lng + '">Ver en el mapa</a></dd></div>' +
      (p.dest.notas ? '<div class="full"><dt>Notas</dt><dd>' + esc(p.dest.notas) + '</dd></div>' : '') +
      '<div><dt>Costo unitario</dt><dd>' + money(p.costoUnit) + '</dd></div><div><dt>Costo total</dt><dd><b>' + money(p.total) + '</b>' + (p.bultos > 1 ? ' (' + p.bultos + ' bultos)' : '') + '</dd></div></dl>' +
      (admin ? '<div class="row2" style="margin-top:18px"><div class="field"><label for="pd-cad">Asignado a</label><select class="input" id="pd-cad">' + DB.cadetes.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.cadeteId ? ' selected' : '') + '>' + esc(x.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="pd-est">Estado</label><select class="input" id="pd-est">' + Object.keys(EST).map(function (e) { return '<option value="' + e + '"' + (e === p.estado ? ' selected' : '') + '>' + EST[e] + '</option>'; }).join('') + '</select></div></div>' : '') +
      '<div class="section-t">Recorrido del paquete</div>' + timeline(p) + '</div></div>';
    var m = modal('Pedido ' + p.id, body, admin ? '<button class="btn btn-danger" id="pd-del">' + ic('trash') + 'Eliminar</button><span style="flex:1"></span><button class="btn" data-close>Cerrar</button>' : '<button class="btn" data-close>Cerrar</button>', 'lg');
    $('#pd-print', m).onclick = function () { imprimirEtiqueta([p]); };
    if (admin) {
      $('#pd-cad', m).onchange = function () { asignar(p, this.value); save(); toast('Asignado a <b>' + esc(cad(this.value).nombre) + '</b>'); detallePedido(id); render(true); };
      $('#pd-est', m).onchange = function () { cambiarEstado(p, this.value, 'admin'); save(); toast('Estado: <b>' + EST[p.estado] + '</b>'); detallePedido(id); render(true); };
      $('#pd-del', m).onclick = function () {
        confirmar('Se borra el pedido <b>' + p.id + '</b> y deja de figurar en la cuenta de ' + esc(c.nombre) + '. Si solo no hay que cobrarlo, mejor pasalo a «Anulado».', 'Eliminar', function () {
          var i = DB.pedidos.indexOf(p), copia = JSON.stringify(p); DB.pedidos.splice(i, 1); save(); render();
          toast('Pedido ' + p.id + ' eliminado', { action: 'Deshacer', onAction: function () { DB.pedidos.splice(i, 0, JSON.parse(copia)); save(); render(); } });
        });
      };
    }
  }

  function imprimirEtiqueta(list) {
    var w = window.open('', '_blank');
    if (!w) { toast('Permití las ventanas emergentes para imprimir'); return; }
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Etiqueta Blittz</title><style>body{font-family:Inter,Arial,sans-serif;margin:0}.l{width:100mm;height:150mm;padding:7mm;box-sizing:border-box;border:1px dashed #bbb;page-break-after:always;display:flex;flex-direction:column}.h{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #000;padding-bottom:3mm}.h b{font-size:22pt;letter-spacing:-1px}.id{font:800 20pt monospace}.q{text-align:center;margin:5mm 0}.q svg{width:58mm;height:58mm}.d{font-size:10.5pt;line-height:1.35}.d strong{font-size:13pt;display:block}.f{margin-top:auto;display:flex;justify-content:space-between;font-size:9pt;border-top:1px solid #000;padding-top:2mm}@media print{.l{border:0}}</style></head><body>' +
      list.map(function (p) {
        var c = com(p.comercioId), z = zon(p.zonaId), k = cad(p.cadeteId);
        return '<div class="l"><div class="h"><b>⚡ Blittz</b><span class="id">' + p.id + '</span></div><div class="q">' + qrSvg(qrTexto(p)) + '</div><div class="d"><strong>' + esc(p.dest.nombre) + '</strong>' + esc(p.dest.direccion) + '<br>' + esc(p.dest.barrio) + ', Córdoba<br>Tel. ' + esc(p.dest.tel) + (p.dest.notas ? '<br><i>' + esc(p.dest.notas) + '</i>' : '') + '<br><br>Venta ML ' + p.ventaML + '<br>Comercio: ' + esc(c ? c.nombre : '') + '</div><div class="f"><span>' + esc(z ? z.nombre : '') + ' · ' + esc(k ? k.nombre : '') + '</span><span>' + fdt(p.fecha) + ' · ' + p.bultos + ' bulto' + (p.bultos > 1 ? 's' : '') + '</span></div></div>';
      }).join('') + '<script>setTimeout(function(){print()},300)<\/script></body></html>');
    w.document.close();
  }

  /* ---------- Formulario de pedido (admin y comercio) ---------- */
  var BARRIOS = function () { var o = []; DB.zonas.forEach(function (z) { z.barrios.forEach(function (b) { o.push({ b: b, z: z }); }); }); return o.sort(function (a, b) { return a.b.localeCompare(b.b); }); };
  function datosAzar() {
    var r = Math.random, pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var N = ['Lucía', 'Martín', 'Camila', 'Joaquín', 'Florencia', 'Tomás', 'Valentina', 'Gonzalo', 'Micaela', 'Facundo'], A = ['González', 'Rodríguez', 'Gómez', 'Romero', 'Sosa', 'Torres', 'Ledesma', 'Moyano', 'Bazán'];
    var C = ['Av. Colón', 'Bv. San Juan', 'Av. Rafael Núñez', 'Ituzaingó', 'Av. Sabattini', 'Duarte Quirós', 'Av. Patria', 'Obispo Trejo', 'Av. Fuerza Aérea'];
    return { venta: '2000' + Math.floor(1e11 + r() * 8.9e11) + Math.floor(r() * 10), nombre: pick(N) + ' ' + pick(A), tel: '351 ' + Math.floor(400 + r() * 399) + '-' + Math.floor(1000 + r() * 8999), dir: pick(C) + ' ' + Math.floor(100 + r() * 3900), barrio: pick(BARRIOS()).b };
  }
  function formPedido(pref, comercioFijo, onDone) {
    pref = pref || {};
    var body = '<form id="fp">' + (comercioFijo ? '' : '<div class="field"><label for="fp-c">Comercio</label><select class="input" id="fp-c" required>' + DB.comercios.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nombre) + '</option>'; }).join('') + '</select></div>') +
      '<div class="row2"><div class="field"><label for="fp-v">N.º de venta o envío ML</label><input class="input" id="fp-v" inputmode="numeric" required value="' + esc(pref.venta || '') + '"></div><div class="field"><label for="fp-b">Bultos</label><input class="input" id="fp-b" type="number" min="1" max="20" value="1" required></div></div>' +
      '<div class="row2"><div class="field"><label for="fp-n">Destinatario</label><input class="input" id="fp-n" required autocomplete="off" value="' + esc(pref.nombre || '') + '"></div><div class="field"><label for="fp-t">Teléfono</label><input class="input" id="fp-t" type="tel" inputmode="tel" value="' + esc(pref.tel || '') + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="fp-d">Dirección</label><input class="input" id="fp-d" required value="' + esc(pref.dir || '') + '"></div><div class="field"><label for="fp-ba">Barrio</label><select class="input" id="fp-ba" required>' + BARRIOS().map(function (x) { return '<option value="' + esc(x.b) + '"' + (pref.barrio === x.b ? ' selected' : '') + '>' + esc(x.b) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label for="fp-no">Notas para el cadete</label><input class="input" id="fp-no" placeholder="Timbre, horario, referencia…"></div>' +
      '<div class="muted" id="fp-info" style="font-size:13px"></div></form>';
    var m = modal(comercioFijo ? 'Cargar envío' : 'Nuevo pedido', body, '<button class="btn" type="button" id="fp-rand">Completar con datos de prueba</button><span style="flex:1"></span><button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="fp-ok">' + ic('check') + 'Cargar</button>');
    var info = function () {
      var b = $('#fp-ba', m).value, x = BARRIOS().filter(function (y) { return y.b === b; })[0];
      var cm = com(comercioFijo || $('#fp-c', m).value), bultos = +$('#fp-b', m).value || 1;
      if (x) { var u = B.costoUnit(DB, cm, x.z); $('#fp-info', m).innerHTML = 'Zona <b>' + esc(x.z.nombre) + '</b> · se asigna a <b>' + esc(cad(x.z.cadeteId).nombre) + '</b> · ' + money(u) + ' por envío' + (bultos > 1 ? ' × ' + bultos + ' = <b>' + money(u * bultos) + '</b>' : ''); }
    };
    info();
    ['#fp-ba', '#fp-b', '#fp-c'].forEach(function (s) { var el = $(s, m); if (el) el.onchange = el.oninput = info; });
    $('#fp-rand', m).onclick = function () { var d = datosAzar(); $('#fp-v', m).value = d.venta; $('#fp-n', m).value = d.nombre; $('#fp-t', m).value = d.tel; $('#fp-d', m).value = d.dir; $('#fp-ba', m).value = d.barrio; info(); };
    $('#fp-ok', m).onclick = function () {
      var f = $('#fp', m); if (!f.reportValidity()) return;
      var b = $('#fp-ba', m).value, x = BARRIOS().filter(function (y) { return y.b === b; })[0], z = x.z;
      var cm = com(comercioFijo || $('#fp-c', m).value), bultos = Math.max(1, +$('#fp-b', m).value || 1), unit = B.costoUnit(DB, cm, z);
      var pt = B.puntoEnZona(z, Math.random), t = Date.now();
      DB.seq++;
      var p = { id: 'BL-' + DB.seq, ventaML: $('#fp-v', m).value.trim(), comercioId: cm.id, fecha: t, escaneadoEn: t,
        dest: { nombre: $('#fp-n', m).value.trim(), tel: $('#fp-t', m).value.trim() || '—', direccion: $('#fp-d', m).value.trim(), barrio: b, notas: $('#fp-no', m).value.trim(), lat: pt[0], lng: pt[1] },
        zonaId: z.id, cadeteId: z.cadeteId, bultos: bultos, costoUnit: unit, total: unit * bultos, estado: 'escaneado', visto: !comercioFijo, log: [] };
      DB.pedidos.push(p); save(); closeModal();
      if (onDone) onDone(p); else { toast('Pedido <b>' + p.id + '</b> cargado'); render(); detallePedido(p.id); }
    };
  }

  /* ---------- Mapa y zonas ---------- */
  var MAPA = { dia: 'hoy', soloPend: true };
  var map = null, drawing = null;
  function vMapa() {
    shell('mapa', head('Mapa y zonas', 'Dibujá zonas sobre el mapa. Cada pedido se asigna solo al cadete de la zona donde cae la dirección.', '<button class="btn" id="mz-re">' + ic('refresh') + 'Reasignar pendientes por zona</button><button class="btn btn-pri" id="mz-new">' + ic('draw') + 'Dibujar zona</button>') +
      '<div class="map-wrap"><div><div style="position:relative"><div id="map"></div></div><div class="map-legend" id="legend"></div></div>' +
      '<div class="card"><div class="card-h"><h3>Zonas</h3><select class="input" id="mz-dia" style="width:auto;min-height:34px;padding:5px 9px"><option value="hoy">Pedidos de hoy</option><option value="pend">Todo lo pendiente</option><option value="ayer">Ayer</option></select></div><div class="zlist" id="zlist"></div></div></div>');
    $('#mz-dia').value = MAPA.dia;
    $('#mz-dia').onchange = function () { MAPA.dia = this.value; dibujarMapa(); };
    $('#mz-new').onclick = empezarDibujo;
    $('#mz-re').onclick = function () {
      var n = 0;
      DB.pedidos.forEach(function (p) {
        if (['escaneado', 'en_deposito', 'en_camino'].indexOf(p.estado) < 0) return;
        var z = B.zonaDePunto(DB, p.dest.lat, p.dest.lng); if (!z) return;
        if (p.zonaId !== z.id) { p.zonaId = z.id; }
        if (p.cadeteId !== z.cadeteId) { asignar(p, z.cadeteId); n++; }
      });
      save(); dibujarMapa(); toast(n ? n + ' pedidos reasignados según las zonas' : 'Todo ya estaba asignado según las zonas');
    };
    if (map) { map.remove(); map = null; }
    if (!window.L) { $('#map').innerHTML = '<div class="empty">No se pudo cargar el mapa (sin conexión).</div>'; return; }
    map = L.map('map', { zoomControl: true }).setView([-31.418, -64.19], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    dibujarMapa();
  }
  var capas = null;
  function dibujarMapa() {
    if (!map) return;
    if (capas) capas.remove();
    capas = L.layerGroup().addTo(map);
    var h = hoy0();
    var lista = DB.pedidos.filter(function (p) {
      if (p.estado === 'anulado') return false;
      if (MAPA.dia === 'hoy') return p.fecha >= h;
      if (MAPA.dia === 'ayer') return p.fecha >= h - DAY && p.fecha < h;
      return ['escaneado', 'en_deposito', 'en_camino'].indexOf(p.estado) >= 0;
    });
    DB.zonas.forEach(function (z) {
      var k = cad(z.cadeteId);
      var poly = L.polygon(z.poly, { color: z.color, weight: 2, fillOpacity: .12, dashArray: drawing && drawing.edit === z.id ? '6 6' : null }).addTo(capas);
      poly.bindTooltip(z.nombre, { permanent: true, direction: 'center', className: 'zlabel' });
      poly.bindPopup('<b>' + esc(z.nombre) + '</b><br>Cadete: ' + esc(k ? k.nombre : '—') + '<br>Precio base: ' + money(z.precio));
    });
    lista.forEach(function (p) {
      if (p.estado === 'escaneado') return;
      var k = cad(p.cadeteId);
      var done = p.estado === 'entregado' || p.estado === 'no_entregado';
      L.circleMarker([p.dest.lat, p.dest.lng], { radius: done ? 5 : 7, color: '#fff', weight: 2, fillColor: k ? k.color : '#999', fillOpacity: done ? .45 : 1 }).addTo(capas)
        .bindPopup('<b>' + p.id + '</b> · ' + EST[p.estado] + '<br>' + esc(p.dest.nombre) + '<br>' + esc(p.dest.direccion) + ', ' + esc(p.dest.barrio) + '<br>Cadete: ' + esc(k ? k.nombre : '—') + '<br><a href="#" data-open="' + p.id + '">Abrir pedido</a>');
    });
    // comercios con punto rojo
    DB.comercios.forEach(function (c) {
      var n = DB.pedidos.filter(function (p) { return p.comercioId === c.id && p.estado === 'escaneado'; }).length;
      var icon = L.divIcon({ className: '', html: '<div class="mk-com' + (n ? ' red' : '') + '">' + iniciales(c.nombre) + (n ? '<span class="n">' + n + '</span>' : '') + '</div>', iconSize: [30, 30], iconAnchor: [15, 15] });
      L.marker([c.lat, c.lng], { icon: icon, zIndexOffset: n ? 1000 : 0 }).addTo(capas).bindPopup('<b>' + esc(c.nombre) + '</b><br>' + esc(c.direccion) + (n ? '<br><b style="color:#FF3B3B">● ' + n + ' paquete' + (n > 1 ? 's' : '') + ' para retirar</b>' : '<br>Sin paquetes para retirar'));
    });
    map.off('popupopen').on('popupopen', function (e) { var a = e.popup.getElement().querySelector('[data-open]'); if (a) a.onclick = function (ev) { ev.preventDefault(); detallePedido(a.dataset.open); }; });

    $('#legend').innerHTML = DB.cadetes.map(function (k) { var n = lista.filter(function (p) { return p.cadeteId === k.id && p.estado !== 'escaneado'; }).length; return '<span class="cad"><i style="background:' + k.color + '"></i>' + esc(k.nombre) + ' (' + n + ')</span>'; }).join('') + '<span class="cad"><span class="reddot" style="width:9px;height:9px"></span>Comercio con paquetes para retirar</span>';
    $('#zlist').innerHTML = DB.zonas.map(function (z) {
      var n = lista.filter(function (p) { return p.zonaId === z.id; }).length;
      return '<div class="zitem" data-z="' + z.id + '"><div class="zh"><span class="sw" style="background:' + z.color + '"></span><b>' + esc(z.nombre) + '</b><span class="pill">' + n + ' ped.</span></div>' +
        '<div class="zm"><select class="input" data-zc aria-label="Cadete de la zona">' + DB.cadetes.map(function (k) { return '<option value="' + k.id + '"' + (k.id === z.cadeteId ? ' selected' : '') + '>' + esc(k.nombre) + '</option>'; }).join('') + '</select><input class="input" type="number" step="50" min="0" value="' + z.precio + '" data-zp aria-label="Precio base de la zona"></div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">' + esc(z.barrios.slice(0, 5).join(', ')) + (z.barrios.length > 5 ? '…' : '') + '</div>' +
        '<div class="zb"><button class="btn btn-sm" data-zf>Ver</button><button class="btn btn-sm" data-ze>' + ic('edit') + 'Editar forma</button><button class="btn btn-sm" data-zn>Renombrar</button><button class="btn btn-sm btn-ghost" data-zd aria-label="Eliminar zona">' + ic('trash') + '</button></div></div>';
    }).join('');
    $$('#zlist [data-z]').forEach(function (el) {
      var z = zon(el.dataset.z);
      $('[data-zc]', el).onchange = function () { z.cadeteId = this.value; save(); dibujarMapa(); toast('Zona ' + esc(z.nombre) + ' → <b>' + esc(cad(z.cadeteId).nombre) + '</b>. Usá «Reasignar pendientes» para mover los pedidos de hoy.'); };
      $('[data-zp]', el).onchange = function () { z.precio = Math.max(0, +this.value || 0); save(); toast('Precio de ' + esc(z.nombre) + ': <b>' + money(z.precio) + '</b> (para pedidos nuevos)'); };
      $('[data-zf]', el).onclick = function () { map.fitBounds(L.polygon(z.poly).getBounds(), { padding: [30, 30] }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      $('[data-zn]', el).onclick = function () {
        var mm = modal('Renombrar zona', '<div class="field"><label for="zn">Nombre</label><input class="input" id="zn" value="' + esc(z.nombre) + '"></div><div class="field"><label for="zb">Barrios (separados por coma)</label><textarea class="input" id="zb">' + esc(z.barrios.join(', ')) + '</textarea></div>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="zok">Guardar</button>');
        $('#zok', mm).onclick = function () { z.nombre = $('#zn', mm).value.trim() || z.nombre; z.barrios = $('#zb', mm).value.split(',').map(function (s) { return s.trim(); }).filter(Boolean); save(); closeModal(); dibujarMapa(); };
      };
      $('[data-ze]', el).onclick = function () { editarForma(z); };
      $('[data-zd]', el).onclick = function () {
        confirmar('Se elimina la zona <b>' + esc(z.nombre) + '</b>. Los pedidos que ya tienen cadete lo conservan.', 'Eliminar zona', function () {
          var i = DB.zonas.indexOf(z); DB.zonas.splice(i, 1); save(); dibujarMapa();
          toast('Zona eliminada', { action: 'Deshacer', onAction: function () { DB.zonas.splice(i, 0, z); save(); dibujarMapa(); } });
        });
      };
    });
  }
  function hint(html) { var h = $('.draw-hint'); if (h) h.remove(); if (!html) return null; var d = document.createElement('div'); d.className = 'draw-hint'; d.innerHTML = html; $('#map').parentNode.appendChild(d); return d; }
  function empezarDibujo() {
    if (drawing) return;
    drawing = { pts: [], layer: L.layerGroup().addTo(map) };
    $('#map').style.cursor = 'crosshair';
    var hEl = hint('<span>Hacé clic en el mapa para marcar las esquinas de la zona.</span><button class="btn btn-sm btn-volt" id="dz-ok" disabled>Terminar</button><button class="btn btn-sm" id="dz-x">Cancelar</button>');
    var redraw = function () {
      drawing.layer.clearLayers();
      if (drawing.pts.length) L.polygon(drawing.pts, { color: '#6D5DFC', weight: 2, dashArray: '5 5', fillOpacity: .15 }).addTo(drawing.layer);
      drawing.pts.forEach(function (p) { L.circleMarker(p, { radius: 5, color: '#6D5DFC', fillColor: '#fff', fillOpacity: 1 }).addTo(drawing.layer); });
      $('#dz-ok').disabled = drawing.pts.length < 3;
    };
    var onClick = function (e) { drawing.pts.push([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]); redraw(); };
    map.on('click', onClick);
    var fin = function () { map.off('click', onClick); drawing.layer.remove(); drawing = null; $('#map').style.cursor = ''; hint(null); };
    $('#dz-x', hEl).onclick = fin;
    $('#dz-ok', hEl).onclick = function () {
      var pts = drawing.pts.slice(); fin();
      var colores = ['#06B6D4', '#84CC16', '#EF4444', '#8B5CF6', '#14B8A6', '#F43F5E', '#0EA5E9'];
      var mm = modal('Nueva zona', '<div class="field"><label for="nz-n">Nombre de la zona</label><input class="input" id="nz-n" placeholder="Ej.: Villa Allende" required></div><div class="row2"><div class="field"><label for="nz-c">Cadete</label><select class="input" id="nz-c">' + DB.cadetes.map(function (k) { return '<option value="' + k.id + '">' + esc(k.nombre) + '</option>'; }).join('') + '</select></div><div class="field"><label for="nz-p">Precio base por envío</label><input class="input" id="nz-p" type="number" step="50" value="4000"></div></div><div class="field"><label for="nz-b">Barrios (separados por coma)</label><input class="input" id="nz-b" placeholder="Para elegirlos al cargar un pedido"></div>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="nz-ok">Crear zona</button>');
      $('#nz-ok', mm).onclick = function () {
        var n = $('#nz-n', mm).value.trim(); if (!n) { $('#nz-n', mm).focus(); return; }
        DB.zonas.unshift({ id: 'z' + Date.now(), nombre: n, cadeteId: $('#nz-c', mm).value, precio: +$('#nz-p', mm).value || 0, poly: pts, barrios: $('#nz-b', mm).value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), color: colores[DB.zonas.length % colores.length] });
        save(); closeModal(); dibujarMapa(); toast('Zona <b>' + esc(n) + '</b> creada. Los pedidos que caigan adentro van a ese cadete.');
      };
    };
  }
  function editarForma(z) {
    if (drawing) return;
    drawing = { edit: z.id, layer: L.layerGroup().addTo(map) };
    var copia = JSON.stringify(z.poly);
    map.fitBounds(L.polygon(z.poly).getBounds(), { padding: [40, 40] });
    var poly;
    var redraw = function () {
      drawing.layer.clearLayers();
      poly = L.polygon(z.poly, { color: '#6D5DFC', weight: 3, fillOpacity: .18 }).addTo(drawing.layer);
      z.poly.forEach(function (pt, i) {
        var mk = L.marker(pt, { draggable: true, icon: L.divIcon({ className: '', html: '<div class="vtx"></div>', iconSize: [14, 14], iconAnchor: [7, 7] }) }).addTo(drawing.layer);
        mk.on('drag', function (e) { z.poly[i] = [+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]; poly.setLatLngs(z.poly); });
      });
    };
    redraw();
    var hEl = hint('<span>Arrastrá los puntos violetas para cambiar <b>' + esc(z.nombre) + '</b>.</span><button class="btn btn-sm btn-volt" id="ez-ok">Guardar</button><button class="btn btn-sm" id="ez-x">Cancelar</button>');
    var fin = function () { drawing.layer.remove(); drawing = null; hint(null); dibujarMapa(); };
    $('#ez-ok', hEl).onclick = function () { save(); fin(); toast('Forma de <b>' + esc(z.nombre) + '</b> guardada'); };
    $('#ez-x', hEl).onclick = function () { z.poly = JSON.parse(copia); fin(); };
  }

  /* ---------- Consulta ---------- */
  var CQ = '';
  function vConsulta() {
    var q = CQ.trim().toLowerCase(), res = [];
    if (q) res = DB.pedidos.filter(function (p) { return (p.id + ' ' + p.ventaML + ' ' + p.dest.nombre + ' ' + p.dest.tel + ' ' + p.dest.direccion).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 30);
    var uno = res.length === 1 ? res[0] : null;
    shell('consulta', head('Consulta de paquetes', 'Buscá un paquete y mirá a quién se le asignó, por dónde pasó y quién lo cerró.') +
      '<div class="card mb"><div class="card-b"><form id="cq-f" style="display:flex;gap:10px;flex-wrap:wrap"><div class="search" style="flex:1;min-width:240px">' + ic('search') + '<input class="input" id="cq" style="min-height:50px;font-size:16px" placeholder="ID (BL-10234), número de venta, nombre o teléfono" value="' + esc(CQ) + '" autocomplete="off"></div><button class="btn btn-pri btn-lg">Buscar</button><button class="btn btn-lg" type="button" id="cq-scan">' + ic('scan') + 'Escanear QR</button></form></div></div>' +
      (q ? (uno ? fichaConsulta(uno) : '<div class="card"><div class="card-h"><h3>' + res.length + (res.length === 30 ? '+' : '') + ' resultado' + (res.length === 1 ? '' : 's') + '</h3></div>' + (res.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>ID</th><th>Fecha</th><th>Destinatario</th><th>Comercio</th><th>Asignado a</th><th>Estado</th></tr></thead><tbody>' + res.map(function (p) { return '<tr class="click" data-p="' + p.id + '"><td data-l="ID" class="id">' + p.id + '</td><td data-l="Fecha">' + fdt(p.fecha) + '</td><td data-l="Destinatario">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.direccion) + '</span></td><td data-l="Comercio">' + esc(com(p.comercioId).nombre) + '</td><td data-l="Asignado a">' + cadTag(p.cadeteId) + '</td><td data-l="Estado">' + estTag(p.estado) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No encontramos nada con «' + esc(CQ) + '».</div>') + '</div>')
        : '<div class="card"><div class="empty">' + ic('qr') + '<div>Escribí el ID o escaneá el QR de la etiqueta.<br>Probá con <a href="#" id="cq-ej">' + DB.pedidos[DB.pedidos.length - 3].id + '</a>.</div></div></div>'));
    $('#cq-f').onsubmit = function (e) { e.preventDefault(); CQ = $('#cq').value; vConsulta(); };
    $('#cq-scan').onclick = function () { modalEscaner('Escanear QR', 'Apuntá al QR de la etiqueta Blittz.', function (t) { CQ = idDeQR(t); vConsulta(); }); };
    if ($('#cq-ej')) $('#cq-ej').onclick = function (e) { e.preventDefault(); CQ = this.textContent; vConsulta(); };
    $$('tr[data-p]').forEach(function (tr) { tr.onclick = function () { CQ = tr.dataset.p; vConsulta(); }; });
    if (uno) $('#cq-det').onclick = function () { detallePedido(uno.id); };
    if (!q) $('#cq').focus();
  }
  function fichaConsulta(p) {
    var k = cad(p.cadeteId), ini = cad(p.asignadoInicial || p.cadeteId), c = com(p.comercioId);
    return '<div class="grid g21"><div class="card"><div class="card-h"><h3>' + p.id + ' · ' + esc(p.dest.nombre) + '</h3>' + estTag(p.estado) + '</div><div class="card-b">' +
      '<div class="assigned-box" style="margin:0 0 16px;background:var(--volt-bg)"><span class="avatar" style="background:' + (ini ? ini.color : '#999') + '">' + iniciales(ini ? ini.nombre : '?') + '</span><div><div class="muted" style="font-size:12px">Se le asignó previamente a</div><b style="font-size:16px">' + esc(ini ? ini.nombre : 'Sin asignar') + '</b> <span class="muted">el ' + fdt(p.asignadoEn) + '</span>' +
      (ini && k && ini.id !== k.id ? '<div style="font-size:13px;margin-top:2px">Hoy lo tiene <b>' + esc(k.nombre) + '</b></div>' : '') + '</div></div>' +
      '<dl class="dl"><div><dt>Venta ML</dt><dd>' + p.ventaML + '</dd></div><div><dt>Comercio</dt><dd>' + esc(c.nombre) + '</dd></div><div class="full"><dt>Dirección</dt><dd>' + esc(p.dest.direccion) + ', ' + esc(p.dest.barrio) + '</dd></div><div><dt>Cerró</dt><dd>' + (p.cerradoPor ? esc(cad(p.cerradoPor).nombre) : '—') + '</dd></div><div><dt>Total</dt><dd>' + money(p.total) + '</dd></div></dl>' +
      '<button class="btn" id="cq-det" style="margin-top:16px">Abrir pedido completo</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>Recorrido</h3></div><div class="card-b">' + timeline(p) + '</div></div></div>';
  }

  /* ---------- Comercios ---------- */
  var CF = { rango: 'mes' };
  function vComercios() {
    var r = rango(CF);
    var rows = DB.comercios.map(function (c) { return { c: c, k: cuentaComercio(c.id, r) }; });
    var tot = rows.reduce(function (a, x) { a.n += x.k.n; a.f += x.k.facturado; a.s += Math.max(0, x.k.saldo); return a; }, { n: 0, f: 0, s: 0 });
    shell('comercios', head('Comercios', 'Cuántos envíos trajo cada uno, cuánto se le facturó y cuánto debe.', '<button class="btn" id="cm-exp">' + ic('excel') + 'Exportar resumen</button><button class="btn btn-pri" id="cm-new">' + ic('plus') + 'Nuevo comercio</button>') +
      '<div class="card mb"><div class="filters">' + rangoUI(CF, 'cf') + '</div><div class="sumbar"><span><b>' + num(tot.n) + '</b> envíos ' + rangoTexto(CF) + '</span><span>Facturado: <b>' + money(tot.f) + '</b></span><span>Saldo pendiente total: <b class="saldo-neg">' + money(tot.s) + '</b></span></div></div>' +
      '<div class="list-cards">' + rows.sort(function (a, b) { return b.k.n - a.k.n; }).map(function (x) {
        var rj = DB.pedidos.filter(function (p) { return p.comercioId === x.c.id && p.estado === 'escaneado'; }).length;
        return '<a class="card ccard" href="#/comercio/' + x.c.id + '"><div class="top"><span class="avatar" style="background:var(--ink);border-radius:12px">' + iniciales(x.c.nombre) + '</span><div style="flex:1;min-width:0"><b>' + esc(x.c.nombre) + '</b><span class="muted" style="font-size:12.5px">' + esc(x.c.rubro) + (x.c.descuento ? ' · ' + x.c.descuento + '% desc.' : '') + '</span></div>' + (rj ? '<span class="reddot" title="' + rj + ' para retirar"></span>' : '') + '</div>' +
          '<div class="stats"><div><span>Envíos</span><b>' + num(x.k.n) + '</b></div><div><span>Facturado</span><b>' + money(x.k.facturado) + '</b></div><div><span>Debe</span><b class="' + (x.k.saldo > 0 ? 'saldo-neg' : 'saldo-ok') + '">' + money(Math.max(0, x.k.saldo)) + '</b></div></div></a>';
      }).join('') + '</div>');
    bindRango(CF, 'cf', vComercios);
    $('#cm-new').onclick = function () { formComercio(); };
    $('#cm-exp').onclick = function () {
      exportar('Blittz comercios ' + rangoTexto(CF), [{ nombre: 'Resumen por comercio', rows: rows.map(function (x) { return { 'Comercio': x.c.nombre, 'Rubro': x.c.rubro, 'Contacto': x.c.contacto, 'Teléfono': x.c.tel, 'Envíos en el período': x.k.n, 'Facturado en el período': x.k.facturado, 'Cobrado en el período': x.k.cobrado, 'Saldo total pendiente': x.k.saldo }; }) }]);
    };
  }
  function formComercio(c) {
    var nuevo = !c; c = c || { nombre: '', rubro: '', contacto: '', tel: '', direccion: '', descuento: 0, usuario: '', clave: '' };
    var m = modal(nuevo ? 'Nuevo comercio' : 'Editar ' + esc(c.nombre), '<form id="fc"><div class="row2"><div class="field"><label for="c-n">Nombre</label><input class="input" id="c-n" required value="' + esc(c.nombre) + '"></div><div class="field"><label for="c-r">Rubro</label><input class="input" id="c-r" value="' + esc(c.rubro) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="c-c">Contacto</label><input class="input" id="c-c" value="' + esc(c.contacto) + '"></div><div class="field"><label for="c-t">Teléfono</label><input class="input" id="c-t" type="tel" value="' + esc(c.tel) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="c-d">Dirección de retiro</label><input class="input" id="c-d" value="' + esc(c.direccion) + '"></div><div class="field"><label for="c-ds">Descuento sobre la tarifa (%)</label><input class="input" id="c-ds" type="number" min="0" max="80" value="' + (c.descuento || 0) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="c-u">Usuario para escanear</label><input class="input" id="c-u" required autocapitalize="none" value="' + esc(c.usuario) + '"></div><div class="field"><label for="c-k">Contraseña</label><input class="input" id="c-k" required value="' + esc(c.clave) + '"></div></div></form>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="c-ok">Guardar</button>');
    $('#c-ok', m).onclick = function () {
      if (!$('#fc', m).reportValidity()) return;
      var o = { nombre: $('#c-n', m).value.trim(), rubro: $('#c-r', m).value.trim(), contacto: $('#c-c', m).value.trim(), tel: $('#c-t', m).value.trim(), direccion: $('#c-d', m).value.trim(), descuento: +$('#c-ds', m).value || 0, usuario: $('#c-u', m).value.trim().toLowerCase(), clave: $('#c-k', m).value };
      if (nuevo) { o.id = 'm' + Date.now(); o.lat = -31.418 + (Math.random() - .5) * .03; o.lng = -64.19 + (Math.random() - .5) * .03; o.vol = 0; o.alta = 'Desde ' + new Date().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); DB.comercios.push(o); }
      else Object.assign(c, o);
      save(); closeModal(); render(); toast(nuevo ? 'Comercio creado. Ya puede entrar con su usuario.' : 'Cambios guardados');
    };
  }
  function formMovimiento(tipo, preId, onDone) {
    var esCobro = tipo === 'cobro', lista = esCobro ? DB.comercios : DB.cadetes;
    var saldoDe = function (id) { return esCobro ? cuentaComercio(id).saldo : cuentaCadete(id).saldo; };
    var m = modal(esCobro ? 'Registrar cobro' : 'Registrar pago a cadete', '<form id="fm"><div class="field"><label for="m-w">' + (esCobro ? 'Comercio' : 'Cadete') + '</label><select class="input" id="m-w">' + lista.map(function (x) { return '<option value="' + x.id + '"' + (x.id === preId ? ' selected' : '') + '>' + esc(x.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="muted" id="m-s" style="margin:-6px 0 12px;font-size:13px"></div>' +
      '<div class="row2"><div class="field"><label for="m-m">Monto</label><input class="input" id="m-m" type="number" min="1" step="1" required inputmode="numeric"></div><div class="field"><label for="m-f">Fecha</label><input class="input" id="m-f" type="date" value="' + iso(Date.now()) + '" required></div></div>' +
      '<div class="row2"><div class="field"><label for="m-me">Medio</label><select class="input" id="m-me"><option>Transferencia</option><option>Efectivo</option><option>Mercado Pago</option></select></div><div class="field"><label for="m-n">Nota</label><input class="input" id="m-n" placeholder="' + (esCobro ? 'Ej.: envíos de noviembre' : 'Ej.: semana del 1 al 7') + '"></div></div></form>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="m-ok">' + ic('check') + 'Registrar</button>');
    var upd = function () { var s = saldoDe($('#m-w', m).value); $('#m-s', m).innerHTML = (esCobro ? 'Debe: ' : 'Se le debe: ') + '<b>' + money(Math.max(0, s)) + '</b> <a href="#" id="m-all">Completar con el total</a>'; $('#m-all', m).onclick = function (e) { e.preventDefault(); $('#m-m', m).value = Math.max(0, Math.round(s)); }; };
    upd(); $('#m-w', m).onchange = upd;
    $('#m-ok', m).onclick = function () {
      if (!$('#fm', m).reportValidity()) return;
      var t = parseIso($('#m-f', m).value) + (iso(Date.now()) === $('#m-f', m).value ? (Date.now() - hoy0()) : 12 * 3600000);
      var mv = { id: 'mv' + (DB.seqMov++), tipo: tipo, fecha: t, monto: +$('#m-m', m).value, medio: $('#m-me', m).value, nota: $('#m-n', m).value.trim() || (esCobro ? 'Cobro' : 'Pago') };
      mv[esCobro ? 'comercioId' : 'cadeteId'] = $('#m-w', m).value;
      DB.movimientos.push(mv); DB.movimientos.sort(function (a, b) { return a.fecha - b.fecha; }); save(); closeModal();
      toast((esCobro ? 'Cobro' : 'Pago') + ' de <b>' + money(mv.monto) + '</b> registrado', { action: 'Deshacer', onAction: function () { DB.movimientos.splice(DB.movimientos.indexOf(mv), 1); save(); render(); } });
      if (onDone) onDone(); else render();
    };
  }

  function cuentaCorriente(cid) {
    // Débitos: facturación por mes; créditos: cobros
    var porMes = {};
    DB.pedidos.forEach(function (p) {
      if (p.comercioId !== cid || !facturable(p)) return;
      var d = new Date(p.fecha), k = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      porMes[k] = porMes[k] || { n: 0, m: 0 }; porMes[k].n++; porMes[k].m += p.total;
    });
    var mov = [];
    Object.keys(porMes).forEach(function (k) {
      var ini = +k, d = new Date(ini), fin = new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime();
      var actual = ini === new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
      mov.push({ fecha: actual ? Date.now() : fin, concepto: 'Envíos de ' + mesNombre(ini) + ' (' + porMes[k].n + ')' + (actual ? ' · mes en curso' : ''), debe: porMes[k].m, haber: 0 });
    });
    DB.movimientos.forEach(function (m) { if (m.tipo === 'cobro' && m.comercioId === cid) mov.push({ fecha: m.fecha, concepto: 'Cobro · ' + m.medio + (m.nota ? ' · ' + m.nota : ''), debe: 0, haber: m.monto, id: m.id }); });
    mov.sort(function (a, b) { return a.fecha - b.fecha; });
    var s = 0; mov.forEach(function (x) { s += x.debe - x.haber; x.saldo = s; });
    return mov;
  }

  function vComercio(id) {
    var c = com(id); if (!c) { location.hash = '#/comercios'; return; }
    var r = rango(CF), k = cuentaComercio(id, r), kAll = cuentaComercio(id);
    var list = DB.pedidos.filter(function (p) { return p.comercioId === id && p.fecha >= r[0] && p.fecha < r[1]; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var cc = cuentaCorriente(id);
    var meses = []; var d = new Date(); for (var i = 2; i >= 0; i--) { var ini = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime(), fin = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime(); meses.push({ t: ini, n: DB.pedidos.filter(function (p) { return p.comercioId === id && facturable(p) && p.fecha >= ini && p.fecha < fin; }).length }); }
    var rj = list.filter(function (p) { return p.estado === 'escaneado'; }).length;
    shell('comercios', '<a href="#/comercios" class="btn btn-sm btn-ghost" style="margin-bottom:10px">← Comercios</a>' +
      '<div class="page-head"><div class="ficha-head"><span class="avatar" style="background:var(--ink)">' + iniciales(c.nombre) + '</span><div><h1>' + esc(c.nombre) + (rj ? ' <span class="reddot"></span>' : '') + '</h1><p class="muted" style="margin:2px 0 0">' + esc(c.rubro) + ' · ' + esc(c.contacto) + ' · ' + esc(c.tel) + ' · ' + esc(c.direccion) + '</p><p class="muted" style="margin:2px 0 0;font-size:13px">Usuario: <b>' + esc(c.usuario) + '</b> · ' + (c.descuento ? c.descuento + '% de descuento sobre la tarifa' : 'Tarifa de lista') + ' · ' + esc(c.alta || '') + '</p></div></div>' +
      '<div class="actions"><button class="btn" id="c-edit">' + ic('edit') + 'Editar</button><a class="btn" href="https://wa.me/549' + c.tel.replace(/\D/g, '') + '" target="_blank" rel="noopener">' + ic('wa') + 'WhatsApp</a><button class="btn btn-pri" id="c-cobro">' + ic('wallet') + 'Registrar cobro</button></div></div>' +
      '<div class="card mb"><div class="filters">' + rangoUI(CF, 'cf') + '</div></div>' +
      '<div class="grid g4 mb"><div class="card kpi"><div class="k-l">Envíos ' + rangoTexto(CF) + '</div><div class="k-v">' + num(k.n) + '</div><div class="k-s">' + meses.map(function (m) { return cap(new Date(m.t).toLocaleDateString('es-AR', { month: 'short' })) + ': ' + m.n; }).join(' · ') + '</div></div>' +
      '<div class="card kpi"><div class="k-l">Facturado en el período</div><div class="k-v">' + money(k.facturado) + '</div><div class="k-s">Promedio ' + money(k.n ? k.facturado / k.n : 0) + ' por envío</div></div>' +
      '<div class="card kpi"><div class="k-l">Cobrado en el período</div><div class="k-v">' + money(k.cobrado) + '</div><div class="k-s">Total histórico: ' + money(kAll.cobAll) + '</div></div>' +
      '<div class="card kpi dark"><div class="k-l">Saldo que debe hoy</div><div class="k-v">' + money(Math.max(0, kAll.saldo)) + '</div><div class="k-s">Facturado total ' + money(kAll.factAll) + '</div></div></div>' +
      '<div class="tabs" id="ctabs"><button class="on" data-t="cc">Cuenta corriente</button><button data-t="ped">Envíos del período (' + list.length + ')</button></div>' +
      '<div id="t-cc" class="card"><div class="card-h"><h3>Cuenta corriente</h3><button class="btn btn-sm" id="cc-exp">' + ic('excel') + 'Exportar</button></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Fecha</th><th>Concepto</th><th class="r">Debe</th><th class="r">Haber</th><th class="r">Saldo</th><th></th></tr></thead><tbody>' +
      cc.slice().reverse().map(function (x) { return '<tr><td data-l="Fecha">' + fdate(x.fecha) + '</td><td data-l="Concepto">' + esc(x.concepto) + '</td><td data-l="Debe" class="r">' + (x.debe ? money(x.debe) : '') + '</td><td data-l="Haber" class="r saldo-ok">' + (x.haber ? money(x.haber) : '') + '</td><td data-l="Saldo" class="r"><b class="' + (x.saldo > 0 ? 'saldo-neg' : '') + '">' + money(x.saldo) + '</b></td><td class="nolab r">' + (x.id ? '<button class="btn btn-sm btn-ghost" data-delmov="' + x.id + '" aria-label="Borrar cobro">' + ic('trash') + '</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
      '<div id="t-ped" class="card hidden"><div class="card-h"><h3>Envíos ' + rangoTexto(CF) + '</h3><button class="btn btn-sm" id="cp-exp">' + ic('excel') + 'Exportar</button></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>ID</th><th>Fecha</th><th>Venta ML</th><th>Destinatario</th><th>Cadete</th><th>Estado</th><th class="r">Unit.</th><th class="r">Total</th></tr></thead><tbody>' +
      list.slice(0, 150).map(function (p) { return '<tr class="click' + (p.estado === 'escaneado' ? ' is-red' : '') + '" data-p="' + p.id + '"><td data-l="ID" class="id">' + p.id + '</td><td data-l="Fecha">' + fdt(p.fecha) + '</td><td data-l="Venta ML">' + p.ventaML + '</td><td data-l="Destinatario">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.barrio) + '</span></td><td data-l="Cadete">' + cadTag(p.cerradoPor || p.cadeteId) + '</td><td data-l="Estado">' + estTag(p.estado) + '</td><td data-l="Unitario" class="r">' + money(p.costoUnit) + '</td><td data-l="Total" class="r">' + money(p.total) + '</td></tr>'; }).join('') +
      '</tbody>' + (list.length ? '<tfoot><tr><td colspan="7" class="nolab">Total del período (' + list.length + ' envíos)</td><td class="r" data-l="Total">' + money(k.facturado) + '</td></tr></tfoot>' : '') + '</table></div>' + (list.length > 150 ? '<div class="pager">Se muestran los últimos 150. <a href="#/pedidos" id="cp-all">Ver todos en Pedidos</a></div>' : '') + '</div>');
    bindRango(CF, 'cf', function () { vComercio(id); });
    $$('#ctabs button').forEach(function (b) { b.onclick = function () { $$('#ctabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#t-cc').classList.toggle('hidden', b.dataset.t !== 'cc'); $('#t-ped').classList.toggle('hidden', b.dataset.t !== 'ped'); }; });
    $('#c-edit').onclick = function () { formComercio(c); };
    $('#c-cobro').onclick = function () { formMovimiento('cobro', id); };
    $$('tr[data-p]').forEach(function (tr) { tr.onclick = function () { detallePedido(tr.dataset.p); }; });
    $$('[data-delmov]').forEach(function (b) { b.onclick = function () { borrarMov(b.dataset.delmov); }; });
    if ($('#cp-all')) $('#cp-all').onclick = function () { PF.comercio = id; PF.rango = CF.rango; PF.desde = CF.desde; PF.hasta = CF.hasta; };
    $('#cc-exp').onclick = function () { exportar('Cuenta corriente ' + c.nombre, [{ nombre: 'Cuenta corriente', rows: cc.map(function (x) { return { 'Fecha': fdate(x.fecha), 'Concepto': x.concepto, 'Debe': x.debe || '', 'Haber': x.haber || '', 'Saldo': x.saldo }; }) }, { nombre: 'Envíos', rows: DB.pedidos.filter(function (p) { return p.comercioId === id; }).map(filaPedido) }]); };
    $('#cp-exp').onclick = function () { exportar('Envíos ' + c.nombre + ' ' + rangoTexto(CF), [{ nombre: 'Envíos', rows: list.map(filaPedido) }]); };
  }
  function borrarMov(mid) {
    var m = byId(DB.movimientos, mid); if (!m) return;
    confirmar('Se borra el ' + (m.tipo === 'cobro' ? 'cobro' : 'pago') + ' de <b>' + money(m.monto) + '</b> del ' + fdate(m.fecha) + '.', 'Borrar', function () {
      var i = DB.movimientos.indexOf(m); DB.movimientos.splice(i, 1); save(); render();
      toast('Movimiento borrado', { action: 'Deshacer', onAction: function () { DB.movimientos.splice(i, 0, m); save(); render(); } });
    });
  }

  /* ---------- Cadetes ---------- */
  var KF = { rango: 'mes' };
  function vCadetes() {
    var r = rango(KF), h = hoy0();
    shell('cadetes', head('Cadetes', 'Qué tiene cada uno hoy, cuántas entregas cerró y cuánto se le debe.', '<button class="btn btn-pri" id="k-pago">' + ic('wallet') + 'Registrar pago</button>') +
      '<div class="card mb"><div class="filters">' + rangoUI(KF, 'kf') + '</div><div class="sumbar"><span>Pago por entrega: <b>' + money(DB.config.pagoPorEntrega) + '</b></span><span class="muted">Se cambia en Ajustes</span></div></div>' +
      '<div class="list-cards">' + DB.cadetes.map(function (k) {
        var cu = cuentaCadete(k.id, r);
        var pend = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && (p.estado === 'en_camino' || p.estado === 'en_deposito'); }).length;
        var entHoy = DB.pedidos.filter(function (p) { return p.cerradoPor === k.id && p.estado === 'entregado' && p.entregadoEn >= h; }).length;
        var zonas = DB.zonas.filter(function (z) { return z.cadeteId === k.id; }).map(function (z) { return z.nombre; }).join(', ');
        return '<a class="card ccard" href="#/cadete/' + k.id + '"><div class="top"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div style="flex:1;min-width:0"><b>' + esc(k.nombre) + '</b><span class="muted" style="font-size:12.5px">' + esc(zonas || 'Sin zona fija') + '</span></div></div>' +
          '<div class="stats" style="grid-template-columns:repeat(4,1fr)"><div><span>Hoy</span><b>' + entHoy + '/' + (entHoy + pend) + '</b></div><div><span>Entregas</span><b>' + num(cu.entregas) + '</b></div><div><span>Ganado</span><b>' + money(cu.ganado) + '</b></div><div><span>Se le debe</span><b class="' + (cu.saldo > 0 ? 'saldo-neg' : 'saldo-ok') + '">' + money(Math.max(0, cu.saldo)) + '</b></div></div></a>';
      }).join('') + '</div>');
    bindRango(KF, 'kf', vCadetes);
    $('#k-pago').onclick = function () { formMovimiento('pago'); };
  }
  function vCadete(id) {
    var k = cad(id); if (!k) { location.hash = '#/cadetes'; return; }
    var r = rango(KF), cu = cuentaCadete(id, r);
    var list = DB.pedidos.filter(function (p) { return (p.cadeteId === id || p.cerradoPor === id) && p.fecha >= r[0] && p.fecha < r[1]; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var pagos = DB.movimientos.filter(function (m) { return m.tipo === 'pago' && m.cadeteId === id; }).slice().reverse();
    var efect = cu.entregas + cu.noEnt ? Math.round(cu.entregas / (cu.entregas + cu.noEnt) * 100) : 100;
    shell('cadetes', '<a href="#/cadetes" class="btn btn-sm btn-ghost" style="margin-bottom:10px">← Cadetes</a>' +
      '<div class="page-head"><div class="ficha-head"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div><h1>' + esc(k.nombre) + '</h1><p class="muted" style="margin:2px 0 0">' + esc(k.vehiculo) + ' · ' + esc(k.tel) + ' · usuario <b>' + esc(k.usuario) + '</b></p></div></div>' +
      '<div class="actions"><button class="btn" id="k-edit">' + ic('edit') + 'Editar</button><button class="btn btn-pri" id="k-pago">' + ic('wallet') + 'Registrar pago</button></div></div>' +
      '<div class="card mb"><div class="filters">' + rangoUI(KF, 'kf') + '</div></div>' +
      '<div class="grid g4 mb"><div class="card kpi"><div class="k-l">Entregas ' + rangoTexto(KF) + '</div><div class="k-v">' + num(cu.entregas) + '</div><div class="k-s">' + efect + '% de efectividad · ' + cu.noEnt + ' no entregados</div></div>' +
      '<div class="card kpi"><div class="k-l">Ganado en el período</div><div class="k-v">' + money(cu.ganado) + '</div><div class="k-s">' + money(DB.config.pagoPorEntrega) + ' por entrega</div></div>' +
      '<div class="card kpi"><div class="k-l">Pagado en el período</div><div class="k-v">' + money(cu.pagado) + '</div></div>' +
      '<div class="card kpi dark"><div class="k-l">Se le debe hoy</div><div class="k-v">' + money(Math.max(0, cu.saldo)) + '</div></div></div>' +
      '<div class="grid g21"><div class="card"><div class="card-h"><h3>Pedidos del período (' + list.length + ')</h3><button class="btn btn-sm" id="k-exp">' + ic('excel') + 'Exportar</button></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>ID</th><th>Fecha</th><th>Destinatario</th><th>Comercio</th><th>Estado</th><th>Cerró</th></tr></thead><tbody>' +
      list.slice(0, 120).map(function (p) { return '<tr class="click" data-p="' + p.id + '"><td data-l="ID" class="id">' + p.id + '</td><td data-l="Fecha">' + fdt(p.fecha) + '</td><td data-l="Destinatario">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.barrio) + '</span></td><td data-l="Comercio">' + esc(com(p.comercioId).nombre) + '</td><td data-l="Estado">' + estTag(p.estado) + '</td><td data-l="Cerró">' + (p.cerradoPor ? cadTag(p.cerradoPor) : '—') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div><div class="card"><div class="card-h"><h3>Pagos</h3></div><div class="tbl-wrap"><table class="tbl resp"><tbody>' +
      (pagos.length ? pagos.map(function (m) { return '<tr><td data-l="Fecha">' + fdate(m.fecha) + '<span class="sub">' + esc(m.nota) + '</span></td><td data-l="Monto" class="r"><b>' + money(m.monto) + '</b></td><td class="nolab r"><button class="btn btn-sm btn-ghost" data-delmov="' + m.id + '" aria-label="Borrar pago">' + ic('trash') + '</button></td></tr>'; }).join('') : '<tr><td class="nolab"><div class="empty">Sin pagos registrados.</div></td></tr>') +
      '</tbody></table></div></div></div>');
    bindRango(KF, 'kf', function () { vCadete(id); });
    $('#k-pago').onclick = function () { formMovimiento('pago', id); };
    $('#k-exp').onclick = function () { exportar('Cadete ' + k.nombre + ' ' + rangoTexto(KF), [{ nombre: 'Pedidos', rows: list.map(filaPedido) }]); };
    $$('tr[data-p]').forEach(function (tr) { tr.onclick = function () { detallePedido(tr.dataset.p); }; });
    $$('[data-delmov]').forEach(function (b) { b.onclick = function () { borrarMov(b.dataset.delmov); }; });
    $('#k-edit').onclick = function () {
      var m = modal('Editar ' + esc(k.nombre), '<div class="row2"><div class="field"><label for="ke-n">Nombre</label><input class="input" id="ke-n" value="' + esc(k.nombre) + '"></div><div class="field"><label for="ke-t">Teléfono</label><input class="input" id="ke-t" value="' + esc(k.tel) + '"></div></div><div class="field"><label for="ke-v">Vehículo</label><input class="input" id="ke-v" value="' + esc(k.vehiculo) + '"></div><div class="row2"><div class="field"><label for="ke-u">Usuario</label><input class="input" id="ke-u" value="' + esc(k.usuario) + '"></div><div class="field"><label for="ke-k">Contraseña</label><input class="input" id="ke-k" value="' + esc(k.clave) + '"></div></div>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="ke-ok">Guardar</button>');
      $('#ke-ok', m).onclick = function () { k.nombre = $('#ke-n', m).value.trim() || k.nombre; k.tel = $('#ke-t', m).value.trim(); k.vehiculo = $('#ke-v', m).value.trim(); k.usuario = $('#ke-u', m).value.trim().toLowerCase(); k.clave = $('#ke-k', m).value; save(); closeModal(); render(); toast('Cambios guardados'); };
    };
  }

  /* ---------- Pagos y cobros ---------- */
  var FF = { rango: 'mes', tipo: '' };
  function vFinanzas() {
    var r = rango(FF);
    var fact = DB.pedidos.filter(function (p) { return facturable(p) && p.fecha >= r[0] && p.fecha < r[1]; });
    var factT = fact.reduce(function (a, p) { return a + p.total; }, 0);
    var movs = DB.movimientos.filter(function (m) { return m.fecha >= r[0] && m.fecha < r[1] && (!FF.tipo || m.tipo === FF.tipo); }).slice().reverse();
    var cob = DB.movimientos.filter(function (m) { return m.tipo === 'cobro' && m.fecha >= r[0] && m.fecha < r[1]; }).reduce(function (a, m) { return a + m.monto; }, 0);
    var pag = DB.movimientos.filter(function (m) { return m.tipo === 'pago' && m.fecha >= r[0] && m.fecha < r[1]; }).reduce(function (a, m) { return a + m.monto; }, 0);
    var entP = DB.pedidos.filter(function (p) { return p.estado === 'entregado' && p.entregadoEn >= r[0] && p.entregadoEn < r[1]; }).length;
    var costoCad = entP * DB.config.pagoPorEntrega;
    var porCobrar = DB.comercios.reduce(function (a, c) { return a + Math.max(0, cuentaComercio(c.id).saldo); }, 0);
    var aPagar = DB.cadetes.reduce(function (a, c) { return a + Math.max(0, cuentaCadete(c.id).saldo); }, 0);
    shell('finanzas', head('Pagos y cobros', 'Lo que se facturó, lo que entró de los comercios y lo que se les pagó a los cadetes.', '<button class="btn" id="f-exp">' + ic('excel') + 'Exportar</button><button class="btn" id="f-pago">' + ic('bike') + 'Pago a cadete</button><button class="btn btn-pri" id="f-cobro">' + ic('wallet') + 'Registrar cobro</button>') +
      '<div class="card mb"><div class="filters">' + rangoUI(FF, 'ff') + '<div class="f"><label for="ff-t">Movimientos</label><select class="input" id="ff-t"><option value="">Cobros y pagos</option><option value="cobro"' + (FF.tipo === 'cobro' ? ' selected' : '') + '>Solo cobros</option><option value="pago"' + (FF.tipo === 'pago' ? ' selected' : '') + '>Solo pagos a cadetes</option></select></div></div></div>' +
      '<div class="grid g4 mb"><div class="card kpi"><div class="k-l">Facturado ' + rangoTexto(FF) + '</div><div class="k-v">' + money(factT) + '</div><div class="k-s">' + num(fact.length) + ' envíos</div></div>' +
      '<div class="card kpi"><div class="k-l">Cobrado a comercios</div><div class="k-v saldo-ok">' + money(cob) + '</div><div class="k-s">Queda por cobrar (total): <b class="saldo-neg">' + money(porCobrar) + '</b></div></div>' +
      '<div class="card kpi"><div class="k-l">Pagado a cadetes</div><div class="k-v">' + money(pag) + '</div><div class="k-s">Queda por pagar (total): <b>' + money(aPagar) + '</b></div></div>' +
      '<div class="card kpi dark"><div class="k-l">Margen estimado</div><div class="k-v">' + money(factT - costoCad) + '</div><div class="k-s">Facturado − ' + num(entP) + ' entregas × ' + money(DB.config.pagoPorEntrega) + '</div></div></div>' +
      '<div class="grid g21"><div class="card"><div class="card-h"><h3>Movimientos</h3><span class="muted">' + movs.length + '</span></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Fecha</th><th>Tipo</th><th>Quién</th><th>Detalle</th><th class="r">Monto</th><th></th></tr></thead><tbody>' +
      (movs.length ? movs.map(function (m) { var w = m.tipo === 'cobro' ? com(m.comercioId) : cad(m.cadeteId); return '<tr><td data-l="Fecha">' + fdate(m.fecha) + '</td><td data-l="Tipo">' + (m.tipo === 'cobro' ? '<span class="est est-entregado">Cobro</span>' : '<span class="est est-en_camino">Pago</span>') + '</td><td data-l="Quién">' + esc(w ? w.nombre : '—') + '</td><td data-l="Detalle">' + esc(m.medio) + '<span class="sub">' + esc(m.nota) + '</span></td><td data-l="Monto" class="r"><b class="' + (m.tipo === 'cobro' ? 'saldo-ok' : '') + '">' + (m.tipo === 'cobro' ? '+' : '−') + money(m.monto) + '</b></td><td class="nolab r"><button class="btn btn-sm btn-ghost" data-delmov="' + m.id + '" aria-label="Borrar">' + ic('trash') + '</button></td></tr>'; }).join('') : '<tr><td colspan="6" class="nolab"><div class="empty">Sin movimientos en el período.</div></td></tr>') +
      '</tbody></table></div></div><div class="card"><div class="card-h"><h3>Saldos al día</h3></div><div class="card-b"><div class="section-t" style="margin-top:0">Comercios que deben</div>' +
      DB.comercios.map(function (c) { return { c: c, s: cuentaComercio(c.id).saldo }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line2)"><a href="#/comercio/' + x.c.id + '">' + esc(x.c.nombre) + '</a><b class="saldo-neg">' + money(x.s) + '</b></div>'; }).join('') +
      '<div class="section-t">A pagar a cadetes</div>' + DB.cadetes.map(function (k) { var s = cuentaCadete(k.id).saldo; return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line2)"><a href="#/cadete/' + k.id + '">' + cadTag(k.id) + '</a><b>' + money(Math.max(0, s)) + '</b></div>'; }).join('') + '</div></div></div>');
    bindRango(FF, 'ff', vFinanzas);
    $('#ff-t').onchange = function () { FF.tipo = this.value; vFinanzas(); };
    $('#f-cobro').onclick = function () { formMovimiento('cobro'); };
    $('#f-pago').onclick = function () { formMovimiento('pago'); };
    $$('[data-delmov]').forEach(function (b) { b.onclick = function () { borrarMov(b.dataset.delmov); }; });
    $('#f-exp').onclick = function () { exportar('Blittz pagos y cobros ' + rangoTexto(FF), [{ nombre: 'Movimientos', rows: movs.map(function (m) { var w = m.tipo === 'cobro' ? com(m.comercioId) : cad(m.cadeteId); return { 'Fecha': fdate(m.fecha), 'Tipo': m.tipo === 'cobro' ? 'Cobro a comercio' : 'Pago a cadete', 'Quién': w ? w.nombre : '', 'Medio': m.medio, 'Detalle': m.nota, 'Monto': m.tipo === 'cobro' ? m.monto : -m.monto }; }) }]); };
  }

  /* ---------- Exportar ---------- */
  var EF = { rango: 'mes', comercio: '', cadete: '', estado: '' };
  function vExportar() {
    var n = filtrarPedidos(EF).length;
    shell('exportar', head('Exportar a Excel', 'Elegí el período y bajá la planilla que necesites. Abre con Excel o Google Sheets.') +
      '<div class="card mb"><div class="filters">' + rangoUI(EF, 'ef') +
      '<div class="f"><label for="ef-c">Comercio</label><select class="input" id="ef-c">' + opts(DB.comercios, EF.comercio, 'Todos') + '</select></div>' +
      '<div class="f"><label for="ef-k">Cadete</label><select class="input" id="ef-k">' + opts(DB.cadetes, EF.cadete, 'Todos') + '</select></div>' +
      '<div class="f"><label for="ef-e">Estado</label><select class="input" id="ef-e"><option value="">Todos</option>' + Object.keys(EST).map(function (k) { return '<option value="' + k + '"' + (EF.estado === k ? ' selected' : '') + '>' + EST[k] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="sumbar"><span><b>' + num(n) + '</b> pedidos con estos filtros (' + rangoTexto(EF) + ')</span></div></div>' +
      '<div class="grid g3">' + [
        ['ped', 'Pedidos', 'Cada envío con ID, venta ML, comercio, destinatario, zona, cadete asignado, quién lo cerró, estado, costo unitario y total.'],
        ['com', 'Resumen por comercio', 'Cuántos envíos trajo cada comercio en el período, cuánto se le facturó, cuánto pagó y el saldo que debe.'],
        ['cad', 'Liquidación de cadetes', 'Entregas y no entregas de cada cadete en el período, lo que ganó, lo que se le pagó y lo que se le debe.'],
        ['mov', 'Pagos y cobros', 'Todos los cobros a comercios y pagos a cadetes del período, con medio y detalle.'],
        ['dia', 'Envíos por día', 'Cantidad de envíos y facturación de cada día del período, para ver cómo viene el mes.'],
        ['todo', 'Todo junto', 'Un solo archivo con todas las hojas anteriores.']
      ].map(function (e) { return '<div class="card exp"><span class="ei">' + ic('excel') + '</span><h3>' + e[1] + '</h3><p>' + e[2] + '</p><button class="btn btn-pri" data-exp="' + e[0] + '">Descargar .xlsx</button></div>'; }).join('') + '</div>');
    bindRango(EF, 'ef', vExportar);
    $('#ef-c').onchange = function () { EF.comercio = this.value; vExportar(); };
    $('#ef-k').onchange = function () { EF.cadete = this.value; vExportar(); };
    $('#ef-e').onchange = function () { EF.estado = this.value; vExportar(); };
    $$('[data-exp]').forEach(function (b) { b.onclick = function () { var t = b.dataset.exp, hojas = hojasExport(t); exportar('Blittz ' + (t === 'todo' ? 'completo' : b.closest('.exp').querySelector('h3').textContent.toLowerCase()) + ' ' + rangoTexto(EF), hojas); }; });
  }
  function hojasExport(t) {
    var r = rango(EF), H = {};
    H.ped = { nombre: 'Pedidos', rows: filtrarPedidos(EF).map(filaPedido) };
    H.com = { nombre: 'Por comercio', rows: DB.comercios.map(function (c) { var k = cuentaComercio(c.id, r); return { 'Comercio': c.nombre, 'Envíos': k.n, 'Facturado': k.facturado, 'Cobrado en el período': k.cobrado, 'Saldo total que debe': k.saldo }; }) };
    H.cad = { nombre: 'Cadetes', rows: DB.cadetes.map(function (c) { var k = cuentaCadete(c.id, r); return { 'Cadete': c.nombre, 'Entregas': k.entregas, 'No entregados': k.noEnt, 'Pago por entrega': DB.config.pagoPorEntrega, 'Ganado': k.ganado, 'Pagado en el período': k.pagado, 'Saldo que se le debe': k.saldo }; }) };
    H.mov = { nombre: 'Pagos y cobros', rows: DB.movimientos.filter(function (m) { return m.fecha >= r[0] && m.fecha < r[1]; }).map(function (m) { var w = m.tipo === 'cobro' ? com(m.comercioId) : cad(m.cadeteId); return { 'Fecha': fdate(m.fecha), 'Tipo': m.tipo === 'cobro' ? 'Cobro' : 'Pago a cadete', 'Quién': w ? w.nombre : '', 'Medio': m.medio, 'Detalle': m.nota, 'Monto': m.monto }; }) };
    var dias = {}; DB.pedidos.forEach(function (p) { if (!facturable(p) || p.fecha < r[0] || p.fecha >= r[1]) return; var k = iso(p.fecha); dias[k] = dias[k] || { n: 0, m: 0 }; dias[k].n++; dias[k].m += p.total; });
    H.dia = { nombre: 'Por día', rows: Object.keys(dias).sort().map(function (k) { return { 'Fecha': fdate(parseIso(k)), 'Envíos': dias[k].n, 'Facturado': dias[k].m }; }) };
    return t === 'todo' ? [H.ped, H.com, H.cad, H.mov, H.dia] : [H[t]];
  }

  /* ---------- Ajustes ---------- */
  function vAjustes() {
    shell('ajustes', head('Ajustes', 'Tarifas, pagos y datos de acceso.') +
      '<div class="grid g2"><div class="card"><div class="card-h"><h3>Tarifas y pagos</h3></div><div class="card-b"><div class="field"><label for="a-pe">Pago al cadete por entrega</label><input class="input" id="a-pe" type="number" step="50" value="' + DB.config.pagoPorEntrega + '"></div>' +
      '<p class="muted" style="font-size:13px">El precio por envío se define por zona (en <a href="#/mapa">Mapa y zonas</a>) y cada comercio puede tener un descuento propio.</p>' +
      '<table class="tbl"><tbody>' + DB.zonas.map(function (z) { return '<tr><td><span class="cad"><i style="background:' + z.color + '"></i>' + esc(z.nombre) + '</span></td><td class="r"><b>' + money(z.precio) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      '<button class="btn btn-pri" id="a-save" style="margin-top:14px">Guardar</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>Acceso de administración</h3></div><div class="card-b"><div class="row2"><div class="field"><label for="a-u">Usuario</label><input class="input" id="a-u" value="' + esc(DB.config.admin.usuario) + '"></div><div class="field"><label for="a-k">Contraseña</label><input class="input" id="a-k" value="' + esc(DB.config.admin.clave) + '"></div></div><button class="btn" id="a-acc">Guardar acceso</button>' +
      '<div class="section-t">Datos de la demo</div><p class="muted" style="font-size:13px;margin-top:0">Esta demo guarda todo en este navegador. Si querés empezar de nuevo con los datos de ejemplo:</p><button class="btn btn-danger" id="a-reset">' + ic('refresh') + 'Restablecer datos de demo</button></div></div></div>');
    $('#a-save').onclick = function () { DB.config.pagoPorEntrega = Math.max(0, +$('#a-pe').value || 0); save(); toast('Guardado'); };
    $('#a-acc').onclick = function () { DB.config.admin.usuario = $('#a-u').value.trim().toLowerCase() || 'jorge'; DB.config.admin.clave = $('#a-k').value || 'blittz'; save(); toast('Acceso actualizado'); };
    $('#a-reset').onclick = function () { confirmar('Se borran los cambios que hiciste y vuelven los pedidos de ejemplo.', 'Restablecer', function () { DB = B.reset(); render(); toast('Datos de demo restablecidos'); }); };
  }

  /* ================= Cadete (celular) ================= */
  var CT = { tab: 'pend' };
  function mshell(titulo, sub, stats, body, tabs, active) {
    root.innerHTML = '<div class="mapp"><header class="mhead"><div class="row"><span class="logo">' + LOGO + '</span><button class="out" id="m-out">' + ic('out') + 'Salir</button></div><h2>' + titulo + '</h2><p>' + sub + '</p></header>' +
      '<div class="mstats">' + stats.map(function (s) { return '<div class="card"><span>' + s[0] + '</span><b>' + s[1] + '</b></div>'; }).join('') + '</div><main class="mbody" id="mbody">' + body + '</main>' +
      '<nav class="mtabs"><div class="in">' + tabs.map(function (t) { return t[0] === 'scan' ? '<button class="scan-btn" data-tab="scan" aria-label="' + t[1] + '"><span class="c">' + ic(t[2]) + '</span></button>' : '<button data-tab="' + t[0] + '" class="' + (active === t[0] ? 'on' : '') + '">' + ic(t[2]) + t[1] + '</button>'; }).join('') + '</div></nav></div>';
    $('#m-out').onclick = logout;
  }
  function vCadeteApp() {
    var k = cad(sesion.id); if (!k) return logout();
    var h = hoy0();
    var pend = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && (p.estado === 'en_camino' || p.estado === 'en_deposito'); }).sort(function (a, b) { return (a.estado === 'en_camino' ? 0 : 1) - (b.estado === 'en_camino' ? 0 : 1) || a.fecha - b.fecha; });
    var entHoy = DB.pedidos.filter(function (p) { return p.cerradoPor === k.id && (p.entregadoEn >= h || p.noEntregadoEn >= h); }).sort(function (a, b) { return (b.entregadoEn || b.noEntregadoEn) - (a.entregadoEn || a.noEntregadoEn); });
    var mes = rango({ rango: 'mes' }), cu = cuentaCadete(k.id, mes), cuAll = cuentaCadete(k.id);
    var body;
    if (CT.tab === 'pend') {
      body = pend.length ? pend.map(function (p) { return cardPedido(p, true); }).join('') : '<div class="card"><div class="empty">' + ic('check') + '<div><b>¡No te queda nada!</b><br>Cuando Jorge te asigne paquetes aparecen acá.</div></div></div>';
    } else if (CT.tab === 'ent') {
      var hist = DB.pedidos.filter(function (p) { return p.cerradoPor === k.id && p.estado === 'entregado' && p.entregadoEn >= mes[0]; }).length;
      body = '<div class="seg"><button class="on">Hoy (' + entHoy.length + ')</button><button disabled>Este mes: ' + hist + ' entregas</button></div>' + (entHoy.length ? entHoy.map(function (p) { return cardPedido(p, false); }).join('') : '<div class="card"><div class="empty">Todavía no cerraste pedidos hoy.</div></div>');
    } else {
      var pagos = DB.movimientos.filter(function (m) { return m.tipo === 'pago' && m.cadeteId === k.id; }).slice(-8).reverse();
      body = '<div class="card kpi dark mb"><div class="k-l">Te deben hasta hoy</div><div class="k-v">' + money(Math.max(0, cuAll.saldo)) + '</div><div class="k-s">' + money(DB.config.pagoPorEntrega) + ' por entrega · este mes: ' + cu.entregas + ' entregas = ' + money(cu.ganado) + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>Últimos pagos</h3></div>' + (pagos.length ? pagos.map(function (m) { return '<div class="retiro"><div class="r-info"><b>' + money(m.monto) + '</b><div class="r-sub">' + fdate(m.fecha) + ' · ' + esc(m.nota) + '</div></div></div>'; }).join('') : '<div class="empty">Sin pagos todavía.</div>') + '</div>';
    }
    mshell('Hola, ' + esc(k.nombre.split(' ')[0]), cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + esc(DB.zonas.filter(function (z) { return z.cadeteId === k.id; }).map(function (z) { return z.nombre; }).join(', ')),
      [['Por entregar', pend.length], ['Entregados hoy', entHoy.filter(function (p) { return p.estado === 'entregado'; }).length], ['Este mes', cu.entregas]], body,
      [['pend', 'Asignados', 'list'], ['scan', 'Escanear', 'scan'], ['ent', 'Entregados', 'check'], ['plata', 'Mi plata', 'wallet']], CT.tab);
    $$('.mtabs [data-tab]').forEach(function (b) {
      b.onclick = function () {
        if (b.dataset.tab === 'scan') return modalEscaner('Escanear paquete', 'Apuntá al QR de la etiqueta Blittz.', function (t) {
          var p = ped(idDeQR(t)); if (!p) return toast('No encontramos ese paquete');
          if (p.cadeteId !== k.id) return toast('El ' + p.id + ' está asignado a <b>' + esc(cad(p.cadeteId).nombre) + '</b>, no a vos.');
          detallePedido(p.id);
        });
        CT.tab = b.dataset.tab; vCadeteApp(); window.scrollTo(0, 0);
      };
    });
    bindCards(k);
  }
  function cardPedido(p, acciones) {
    var c = com(p.comercioId), tel = p.dest.tel.replace(/\D/g, '');
    return '<div class="card pcard' + (acciones ? '' : ' done') + '" data-pc="' + p.id + '"><div class="ph"><span class="id">' + p.id + '</span>' + estTag(p.estado) + '</div>' +
      '<h4>' + esc(p.dest.nombre) + '</h4><div class="addr">' + esc(p.dest.direccion) + ' · <b>' + esc(p.dest.barrio) + '</b></div>' +
      '<div class="meta"><span>' + esc(c ? c.nombre : '') + '</span><span>Venta ' + p.ventaML.slice(-6) + '</span>' + (p.bultos > 1 ? '<span><b>' + p.bultos + ' bultos</b></span>' : '') + (p.entregadoEn ? '<span>Entregado ' + ftime(p.entregadoEn) + '</span>' : '') + (p.noEntregadoEn ? '<span>' + esc(p.motivo) + '</span>' : '') + '</div>' +
      (p.dest.notas ? '<div class="note">' + esc(p.dest.notas) + '</div>' : '') +
      (acciones ? '<div class="pa"><a class="btn" href="tel:' + tel + '">' + ic('phone') + 'Llamar</a><a class="btn" target="_blank" rel="noopener" href="https://wa.me/549' + tel + '">' + ic('wa') + 'WhatsApp</a><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + p.dest.lat + ',' + p.dest.lng + '">' + ic('pin') + 'Ir</a></div>' +
        '<div class="pa2"><button class="btn btn-ok" data-ent="' + p.id + '">' + ic('check') + 'Entregado</button><button class="btn" data-noent="' + p.id + '">No entregado</button></div>' : '') + '</div>';
  }
  function bindCards(k) {
    $$('[data-ent]').forEach(function (b) {
      b.onclick = function () {
        var p = ped(b.dataset.ent);
        var m = modal('Entregar ' + p.id, '<p style="margin-top:0"><b>' + esc(p.dest.nombre) + '</b><br>' + esc(p.dest.direccion) + '</p><div class="field"><label for="e-r">¿Quién lo recibió?</label><select class="input" id="e-r"><option>Titular</option><option>Familiar</option><option>Portería / encargado</option><option>Vecino</option></select></div><div class="field"><label for="e-n">Nombre de quien recibe (opcional)</label><input class="input" id="e-n" autocomplete="off"></div>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-ok btn-lg" id="e-ok">' + ic('check') + 'Confirmar entrega</button>');
        $('#e-ok', m).onclick = function () {
          var rec = $('#e-r', m).value + ($('#e-n', m).value.trim() ? ' · ' + $('#e-n', m).value.trim() : '');
          var copia = JSON.stringify(p);
          cambiarEstado(p, 'entregado', k.id, { recibio: rec }); save(); closeModal(); vCadeteApp();
          toast(p.id + ' entregado. Ya figura en tu panel.', { action: 'Deshacer', onAction: function () { var o = JSON.parse(copia); Object.keys(p).forEach(function (x) { delete p[x]; }); Object.assign(p, o); save(); vCadeteApp(); } });
        };
      };
    });
    $$('[data-noent]').forEach(function (b) {
      b.onclick = function () {
        var p = ped(b.dataset.noent);
        var m = modal('No entregado ' + p.id, '<div class="field"><label for="n-m">Motivo</label><select class="input" id="n-m"><option>No estaba el destinatario</option><option>No atendió el teléfono</option><option>Dirección incorrecta</option><option>Rechazado por el cliente</option><option>Zona insegura / sin acceso</option></select></div><p class="muted" style="font-size:13px">El paquete vuelve al depósito y Jorge lo reprograma.</p>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="n-ok">Guardar</button>');
        $('#n-ok', m).onclick = function () { cambiarEstado(p, 'no_entregado', k.id, { motivo: $('#n-m', m).value }); save(); closeModal(); vCadeteApp(); toast(p.id + ' marcado como no entregado'); };
      };
    });
  }

  /* ================= Comercio (celular / compu) ================= */
  var MT = { tab: 'scan', last: null };
  function vComercioApp() {
    var c = com(sesion.id); if (!c) return logout();
    var h = hoy0(), mes = rango({ rango: 'mes' });
    var mios = DB.pedidos.filter(function (p) { return p.comercioId === c.id; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var hoyN = mios.filter(function (p) { return p.fecha >= h; }), k = cuentaComercio(c.id, mes), kAll = cuentaComercio(c.id);
    var body;
    if (MT.tab === 'scan') {
      var last = MT.last ? ped(MT.last) : null;
      body = (last ? '<div class="card mb"><div class="ok-screen"><div class="big">' + ic('check') + '</div><h3>Envío ' + last.id + ' cargado</h3><p class="muted">Ya le avisamos a Blittz que pase a retirarlo.<br>Se asignó a <b>' + esc(cad(last.cadeteId).nombre) + '</b> (zona ' + esc(zon(last.zonaId).nombre) + ').</p><div class="qr-box" style="display:inline-block;margin-top:6px"><div class="qr">' + qrSvg(qrTexto(last)) + '</div></div><div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap"><button class="btn" id="ok-print">' + ic('print') + 'Imprimir etiqueta</button><button class="btn btn-pri" id="ok-otro">Cargar otro</button></div></div></div>' : '') +
        '<div class="card mb"><div class="card-b" style="text-align:center;padding:26px 18px"><div style="width:64px;height:64px;border-radius:20px;background:var(--volt);display:grid;place-items:center;margin:0 auto 12px">' + ic('scan') + '</div><h3 style="font-size:20px">Escaneá la etiqueta de Mercado Libre</h3><p class="muted" style="margin:6px 0 16px">Apenas lo escaneás, a Blittz le aparece tu comercio con un punto rojo para pasar a retirarlo.</p>' +
        '<button class="btn btn-volt btn-lg btn-block" id="sc-cam">' + ic('scan') + 'Abrir cámara</button><button class="btn btn-lg btn-block" style="margin-top:8px" id="sc-man">Cargar a mano</button><button class="btn btn-ghost btn-block" style="margin-top:4px" id="sc-sim">Simular un escaneo (demo)</button></div></div>' +
        '<div class="card"><div class="card-h"><h3>Escaneados hoy</h3><span class="muted">' + hoyN.length + '</span></div>' + (hoyN.length ? hoyN.slice(0, 12).map(function (p) { return '<div class="retiro" data-p="' + p.id + '" style="cursor:pointer">' + (p.estado === 'escaneado' ? '<span class="reddot"></span>' : '') + '<div class="r-info"><b>' + p.id + '</b> · ' + esc(p.dest.nombre) + '<div class="r-sub">' + ftime(p.fecha) + ' · ' + esc(p.dest.barrio) + '</div></div>' + estTag(p.estado) + '</div>'; }).join('') : '<div class="empty">Todavía no escaneaste nada hoy.</div>') + '</div>';
    } else if (MT.tab === 'envios') {
      var q = (MT.q || '').toLowerCase();
      var lista = mios.filter(function (p) { return !q || (p.id + p.ventaML + p.dest.nombre).toLowerCase().indexOf(q) >= 0; }).slice(0, 60);
      body = '<div class="search mb">' + ic('search') + '<input class="input" id="me-q" placeholder="Buscar por ID, venta o nombre" value="' + esc(MT.q || '') + '"></div>' +
        lista.map(function (p) { return '<div class="card pcard" data-p="' + p.id + '" style="cursor:pointer"><div class="ph"><span class="id">' + p.id + '</span>' + estTag(p.estado) + '</div><h4>' + esc(p.dest.nombre) + '</h4><div class="meta"><span>' + fdt(p.fecha) + '</span><span>' + esc(p.dest.barrio) + '</span><span>' + money(p.total) + '</span>' + (p.cerradoPor ? '<span>Entregó ' + esc(cad(p.cerradoPor).nombre.split(' ')[0]) + '</span>' : '') + '</div></div>'; }).join('');
    } else {
      var cc = cuentaCorriente(c.id).slice().reverse();
      body = '<div class="card kpi dark mb"><div class="k-l">Saldo a pagar</div><div class="k-v">' + money(Math.max(0, kAll.saldo)) + '</div><div class="k-s">Este mes: ' + k.n + ' envíos · ' + money(k.facturado) + '</div></div>' +
        '<a class="btn btn-volt btn-block btn-lg mb" target="_blank" rel="noopener" href="https://wa.me/' + DB.config.whatsapp + '?text=' + encodeURIComponent('Hola Blittz, soy ' + c.nombre + '. Quiero coordinar el pago de mis envíos.') + '">' + ic('wa') + 'Avisar un pago por WhatsApp</a>' +
        '<div class="card"><div class="card-h"><h3>Mi cuenta</h3></div>' + cc.map(function (x) { return '<div class="retiro"><div class="r-info"><b>' + esc(x.concepto) + '</b><div class="r-sub">' + fdate(x.fecha) + '</div></div><div style="text-align:right"><b class="' + (x.haber ? 'saldo-ok' : '') + '">' + (x.haber ? '−' + money(x.haber) : money(x.debe)) + '</b><div class="r-sub">Saldo ' + money(x.saldo) + '</div></div></div>'; }).join('') + '</div>';
    }
    mshell(esc(c.nombre), 'Panel de envíos · ' + cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })),
      [['Hoy', hoyN.length], ['Este mes', k.n], ['Saldo', money(Math.max(0, kAll.saldo))]], body,
      [['envios', 'Mis envíos', 'box'], ['scan', 'Escanear', 'scan'], ['cuenta', 'Mi cuenta', 'wallet']], MT.tab);
    $$('.mtabs [data-tab]').forEach(function (b) { b.onclick = function () { MT.tab = b.dataset.tab; MT.last = null; vComercioApp(); window.scrollTo(0, 0); }; });
    $$('[data-p]').forEach(function (el) { el.onclick = function () { detallePedido(el.dataset.p); }; });
    var cargado = function (p) { MT.last = p.id; MT.tab = 'scan'; vComercioApp(); window.scrollTo(0, 0); };
    if (MT.tab === 'scan') {
      $('#sc-cam').onclick = function () { modalEscaner('Escanear etiqueta', 'Apuntá al QR de la etiqueta Flex de Mercado Libre.', function (t) { var d = datosAzar(); d.venta = idDeQR(t).replace(/\D/g, '') || d.venta; formPedido({ venta: d.venta }, c.id, cargado); }); };
      $('#sc-man').onclick = function () { formPedido({}, c.id, cargado); };
      $('#sc-sim').onclick = function () { formPedido(datosAzar(), c.id, cargado); };
      if ($('#ok-print')) $('#ok-print').onclick = function () { imprimirEtiqueta([ped(MT.last)]); };
      if ($('#ok-otro')) $('#ok-otro').onclick = function () { MT.last = null; vComercioApp(); };
    }
    if ($('#me-q')) { var t; $('#me-q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { MT.q = v; vComercioApp(); var i = $('#me-q'); i.focus(); i.setSelectionRange(v.length, v.length); }, 250); }; }
  }

  /* ================= Router ================= */
  function render(soft) {
    if (soft && $('#modal')) { // refresca la vista de fondo sin cerrar el modal
      var m = $('#modal'); m.remove(); route(); document.body.appendChild(m); return;
    }
    route();
  }
  function route() {
    if (!sesion) return vLogin();
    if (sesion.rol === 'cadete') return vCadeteApp();
    if (sesion.rol === 'comercio') return vComercioApp();
    if (map && !/^#\/mapa/.test(location.hash)) { map.remove(); map = null; capas = null; }
    var h = (location.hash || '#/inicio').replace('#/', '').split('/');
    switch (h[0]) {
      case 'pedidos': return vPedidos();
      case 'mapa': return map ? dibujarMapa() : vMapa();
      case 'consulta': return vConsulta();
      case 'comercios': return vComercios();
      case 'comercio': return vComercio(h[1]);
      case 'cadetes': return vCadetes();
      case 'cadete': return vCadete(h[1]);
      case 'finanzas': return vFinanzas();
      case 'exportar': return vExportar();
      case 'ajustes': return vAjustes();
      default: return vInicio();
    }
  }
  window.addEventListener('hashchange', function () { closeModal(); if (map) { map.remove(); map = null; capas = null; } route(); window.scrollTo(0, 0); });
  render();
})();
