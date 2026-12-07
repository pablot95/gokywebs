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
  /* Mercado Libre: cada comercio conecta su cuenta una vez y sus ventas Flex llegan solas (en la demo, simulado) */
  function mlSeed() {
    if (DB.mlv) return; DB.mlv = 1; var desde = Date.now() - 20 * DAY;
    DB.comercios.forEach(function (c, i) { if (i % 3 !== 2) c.ml = { cuenta: c.nombre.toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 14), desde: desde }; });
    DB.pedidos.forEach(function (p) { var c = com(p.comercioId); if (c && c.ml && p.fecha >= c.ml.desde) p.origen = 'ml'; });
    save();
  }
  var mlTag = function (p) { return p.origen === 'ml' ? '<span class="pill pill-ml" title="Llegó solo desde Mercado Libre, sin escanear">ML Flex</span>' : ''; };
  var zon = function (id) { return byId(DB.zonas, id); };
  var ped = function (id) { return byId(DB.pedidos, id); };
  if (!DB.operadores) DB.operadores = [];
  var activos = function () { return DB.cadetes.filter(function (c) { return c.activo !== false; }); };
  var cadNom = function (id) { var c = cad(id); return c ? c.nombre : 'Sin cadete'; };
  var abierto = function (p) { return p.estado === 'escaneado' || p.estado === 'en_deposito' || p.estado === 'en_camino'; };
  var porConfirmar = function () { return DB.pedidos.filter(function (p) { return abierto(p) && !p.confirmado; }); };
  var cadOpts = function (sel, vacio) { return '<option value="">' + (vacio || 'Sin cadete') + '</option>' + activos().map(function (k) { return '<option value="' + k.id + '"' + (k.id === sel ? ' selected' : '') + '>' + esc(k.nombre) + '</option>'; }).join(''); };
  var slug = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var genClave = function () { var a = 'abcdefghjkmnpqrstuvwxyz23456789', o = ''; for (var i = 0; i < 7; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  var mesNombre = function (t) { return new Date(t).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  var EST = {
    escaneado: 'En comercio', en_deposito: 'En depósito', en_camino: 'En reparto',
    entregado: 'Entregado', no_entregado: 'No entregado', anulado: 'Anulado'
  };
  var estTag = function (e) { return '<span class="est est-' + e + '">' + EST[e] + '</span>'; };
  var asigTag = function (p) { return cadTag(p.cadeteId) + (abierto(p) && !p.confirmado ? ' <span class="pill pill-warn">sin confirmar</span>' : ''); };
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
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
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

  function restaurar(snaps) {
    snaps.forEach(function (sn) { var o = JSON.parse(sn), p = ped(o.id); if (!p) return; Object.keys(p).forEach(function (k) { delete p[k]; }); Object.assign(p, o); });
    save(); render();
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
  function login(rol, id) { sesion = { rol: rol, id: id }; sessionStorage.setItem(SES_KEY, JSON.stringify(sesion)); location.hash = rol === 'admin' ? '#/mapa' : '#/'; render(); }
  function logout() { sesion = null; sessionStorage.removeItem(SES_KEY); location.hash = ''; render(); }

  /* Sincronización entre pestañas: cuando un comercio escanea, al admin le aparece el punto rojo */
  window.addEventListener('storage', function (e) {
    if (e.key !== B.KEY || !e.newValue) return;
    var antes = {}; DB.pedidos.forEach(function (p) { antes[p.id] = p.estado; });
    DB = JSON.parse(e.newValue);
    if (sesion && sesion.rol === 'admin') {
      var nuevos = DB.pedidos.filter(function (p) { return !antes[p.id] && p.estado === 'escaneado'; });
      if (nuevos.length) {
        var c = com(nuevos[0].comercioId), deML = nuevos.every(function (p) { return p.origen === 'ml'; });
        if (deML) toast('<b>' + esc(c ? c.nombre : 'Un comercio') + '</b>: ' + (nuevos.length > 1 ? 'llegaron ' + nuevos.length + ' ventas Flex' : 'llegó una venta Flex') + ' de Mercado Libre. Ya está en el mapa para asignar.', { red: true, action: 'Ver en el mapa', onAction: function () { if (location.hash === '#/mapa') render(); else location.hash = '#/mapa'; }, ms: 8000 });
        else toast('<b>' + esc(c ? c.nombre : 'Un comercio') + '</b> escaneó ' + (nuevos.length > 1 ? nuevos.length + ' paquetes' : 'el paquete ' + nuevos[0].id) + '. Ya está en el mapa para asignar.', { red: true, action: 'Ver en el mapa', onAction: function () { if (location.hash === '#/mapa') render(); else location.hash = '#/mapa'; }, ms: 8000 });
      }
      avisosCadetes(DB.pedidos.filter(function (p) { return antes[p.id] && antes[p.id] !== p.estado; }));
    }
    if (!$('#modal')) render();
  });

  /* Lo que marcan los cadetes desde su celular le llega a la oficina */
  function avisosCadetes(cambios) {
    var g = {}, orden = [];
    cambios.forEach(function (p) {
      var quien = p.estado === 'en_deposito' ? (p.retiradoPor || p.cadeteId) : (p.cerradoPor || p.cadeteId);
      var key = p.estado + '|' + quien + (p.estado === 'en_deposito' ? '|' + p.comercioId : '');
      if (!g[key]) { g[key] = []; orden.push(key); } g[key].push(p);
    });
    orden.slice(0, 3).forEach(function (key) {
      var ps = g[key], p = ps[0], n = ps.length, k = '<b>' + esc(cadNom(key.split('|')[1]).split(' ')[0]) + '</b>', txt = '';
      if (p.estado === 'en_deposito') txt = k + ' retiró ' + (n > 1 ? n + ' paquetes' : 'el ' + p.id) + ' de <b>' + esc(com(p.comercioId).nombre) + '</b>';
      else if (p.estado === 'en_camino') txt = k + ' salió a repartir con ' + n + ' paquete' + (n > 1 ? 's' : '');
      else if (p.estado === 'entregado') txt = k + ' entregó ' + (n > 1 ? n + ' paquetes' : 'el ' + p.id + ' a ' + esc(p.dest.nombre));
      else if (p.estado === 'no_entregado') txt = k + ' no pudo entregar el ' + p.id + ' (' + esc(p.motivo || '') + ')';
      if (txt) toast(txt, n === 1 ? { action: 'Ver', onAction: function () { detallePedido(p.id); }, ms: 7000 } : { ms: 7000 });
    });
  }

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
      '<div class="demo-users"><h4>Demo: entrar con un clic</h4><div class="chips" style="margin-bottom:10px"><button class="chip admin" data-l="admin|admin"><span class="dot"></span>Jorge · Administración</button>' + DB.operadores.map(function (o) { return '<button class="chip" data-l="admin|' + o.id + '"><span class="dot" style="background:var(--ink3)"></span>' + esc(o.nombre.split(' ')[0]) + ' · Oficina</button>'; }).join('') + '</div>' +
      '<div class="lbl" style="margin:12px 0 6px">Cadetes</div><div class="chips">' + activos().map(function (c) { return '<button class="chip" data-l="cadete|' + c.id + '"><span class="dot" style="background:' + c.color + '"></span>' + esc(c.nombre.split(' ')[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="lbl" style="margin:12px 0 6px">Comercios</div><div class="chips">' + DB.comercios.filter(function (c) { return c.acceso !== false; }).map(function (c) { return '<button class="chip" data-l="comercio|' + c.id + '"><span class="dot" style="background:var(--coral)"></span>' + esc(c.nombre) + '</button>'; }).join('') + '</div>' +
      '<p class="muted" style="font-size:12.5px;margin-top:14px">Tip: abrí un comercio en otra pestaña, escaneá un paquete y mirá cómo le aparece en el mapa a Jorge.</p></div></div></div></div>';
    $$('[data-l]').forEach(function (b) { b.onclick = function () { var p = b.dataset.l.split('|'); login(p[0], p[1]); }; });
    $('#lf').onsubmit = function (e) {
      e.preventDefault();
      var u = $('#lu').value.trim().toLowerCase(), p = $('#lp').value;
      if (u === DB.config.admin.usuario && p === DB.config.admin.clave) return login('admin', 'admin');
      var o = DB.operadores.filter(function (x) { return x.usuario === u && x.clave === p; })[0]; if (o) return login('admin', o.id);
      var c = activos().filter(function (x) { return x.usuario === u && x.clave === p; })[0]; if (c) return login('cadete', c.id);
      var m = DB.comercios.filter(function (x) { return x.acceso !== false && x.usuario === u && x.clave === p; })[0]; if (m) return login('comercio', m.id);
      $('#lerr').textContent = 'Usuario o contraseña incorrectos.';
    };
  }

  /* ================= Admin: shell ================= */
  var NAV = [
    ['mapa', 'Mapa de pedidos', 'map'], ['inicio', 'Resumen del día', 'home'], ['pedidos', 'Pedidos', 'box'], ['consulta', 'Consulta de paquetes', 'search'],
    ['t', 'Gestión'], ['comercios', 'Comercios', 'store'], ['cadetes', 'Cadetes', 'bike'], ['finanzas', 'Pagos y cobros', 'cash'], ['exportar', 'Exportar a Excel', 'excel'],
    ['t', 'Configuración'], ['zonas', 'Zonas', 'draw'], ['usuarios', 'Usuarios y accesos', 'user'], ['ajustes', 'Ajustes', 'cog']
  ];
  function rojos() { return DB.pedidos.filter(function (p) { return p.estado === 'escaneado'; }); }
  function quienSoy() { if (sesion.id === 'admin') return { nombre: DB.config.admin.nombre, rol: 'Administración' }; var o = byId(DB.operadores, sesion.id); return o ? { nombre: o.nombre, rol: o.rol || 'Oficina' } : { nombre: DB.config.admin.nombre, rol: 'Administración' }; }
  function shell(active, html, wide) {
    var nRojo = porConfirmar().length, yo = quienSoy();
    root.innerHTML = '<div class="shell" id="shell"><aside class="side" id="side"><a class="logo" href="#/mapa">' + LOGO + '</a><nav class="nav">' +
      NAV.map(function (n) {
        if (n[0] === 'sep') return '<div class="sep"></div>';
        if (n[0] === 't') return '<div class="nav-t">' + n[1] + '</div>';
        var badge = n[0] === 'mapa' && nRojo ? '<span class="badge-red" title="Pedidos por confirmar">' + nRojo + '</span>' : '';
        return '<a href="#/' + n[0] + '" class="' + (active === n[0] ? 'on' : '') + '">' + ic(n[2]) + n[1] + badge + '</a>';
      }).join('') +
      '</nav><div class="side-user"><span class="avatar">' + iniciales(yo.nombre) + '</span><div><b>' + esc(yo.nombre) + '</b><span>' + esc(yo.rol) + '</span></div><button id="logout" title="Salir" aria-label="Salir">' + ic('out') + '</button></div></aside>' +
      '<div class="main"><div class="topbar"><button class="hb" id="hb" aria-label="Menú">' + ic('menu') + '</button><a class="logo" href="#/mapa">' + LOGO + '</a>' +
      (nRojo ? '<a class="tb-red" href="#/mapa"><span class="reddot"></span>' + nRojo + ' por confirmar</a>' : '') + '</div><div class="page' + (wide ? ' page-wide' : '') + '" id="page">' + html + '</div></div></div>';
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
        '<div class="r-sub">' + esc(c.direccion) + ' · último escaneo ' + ftime(ult) + '</div><div class="r-cads">' + Object.keys(cads).map(function (k) { var x = cad(k); return '<span class="pill"><i style="width:8px;height:8px;border-radius:50%;background:' + (x ? x.color : '#9CA3AF') + '"></i>' + esc(x ? x.nombre.split(' ')[0] : 'Sin cadete') + ' · ' + cads[k] + '</span>'; }).join('') + '</div></div>' +
        '<div class="r-n">' + list.length + '</div><button class="btn btn-sm" data-ver-com="' + cid + '">Ver</button><button class="btn btn-sm btn-pri" data-retirar="' + cid + '">' + ic('check') + 'Retirado</button></div>';
    }).join('') : '<div class="empty">' + ic('check') + '<div>No hay paquetes esperando en comercios.</div></div>';

    var depHtml = Object.keys(porCad).length ? DB.cadetes.filter(function (c) { return porCad[c.id]; }).map(function (c) {
      return '<div class="retiro"><span class="avatar" style="background:' + c.color + '">' + iniciales(c.nombre) + '</span><div class="r-info"><b>' + esc(c.nombre) + '</b><div class="r-sub">' +
        porCad[c.id].map(function (p) { return p.id; }).slice(0, 4).join(', ') + (porCad[c.id].length > 4 ? '…' : '') + '</div></div><div class="r-n">' + porCad[c.id].length + '</div><button class="btn btn-sm" data-despachar="' + c.id + '">' + ic('truck') + 'Salió a reparto</button></div>';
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

    shell('inicio', head('Resumen del día', cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })) + ' · así viene el día', '<button class="btn" id="btn-scan">' + ic('scan') + 'Escanear paquete</button><button class="btn btn-pri" id="btn-nuevo">' + ic('plus') + 'Nuevo pedido</button>') +
      '<div class="grid g4 mb">' +
      '<div class="card kpi dark"><div class="k-l">Pedidos de hoy</div><div class="k-v">' + num(hoyP.length) + '</div><div class="k-s">' + entHoy + ' entregados · ' + calle + ' en reparto</div></div>' +
      '<div class="card kpi"><div class="k-l"><span class="reddot"></span>Esperando retiro</div><div class="k-v">' + rj.length + '</div><div class="k-s">en ' + Object.keys(porCom).length + ' comercio' + (Object.keys(porCom).length === 1 ? '' : 's') + '</div></div>' +
      '<div class="card kpi"><div class="k-l">Envíos del mes</div><div class="k-v">' + num(nMes.length) + '</div><div class="k-s"><span class="' + (varPct >= 0 ? 'up' : 'down') + '">' + (varPct >= 0 ? '▲ ' : '▼ ') + Math.abs(varPct) + '%</span> vs. mismos días del mes pasado</div></div>' +
      '<div class="card kpi"><div class="k-l">Facturado en el mes</div><div class="k-v">' + money(factMes) + '</div><div class="k-s">Por cobrar en total: <b>' + money(porCobrar) + '</b></div></div></div>' +
      '<div class="grid g2 mb"><div class="card"><div class="card-h"><h3><span class="reddot" style="margin-right:8px"></span>Para retirar en comercios</h3><span class="muted">Se actualiza solo cuando escanean</span></div><div class="retiros">' + retirosHtml + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>En depósito</h3><span class="muted">Lo marcan los cadetes al retirar</span></div><div class="retiros">' + depHtml + '</div></div></div>' +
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

  /* Estilos de mapa base */
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
  var MAPAS = {
    gris: { n: 'Gris claro', capas: [ESRI + 'World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', ESRI + 'World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'] },
    limpio: { n: 'Gris sin nombres', capas: [ESRI + 'World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'] },
    oscuro: { n: 'Oscuro', capas: [ESRI + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', ESRI + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'] },
    calles: { n: 'Calles (OpenStreetMap)', capas: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'] }
  };
  function estiloMapa() { var e = DB.config.mapa || localStorage.getItem('blittz_mapa'); return MAPAS[e] ? e : 'gris'; }
  function fondoMapa(m) {
    var e = estiloMapa(), def = MAPAS[e], c = m.getContainer();
    Object.keys(MAPAS).forEach(function (k) { c.classList.toggle('est-' + k, k === e); });
    def.capas.forEach(function (u) { L.tileLayer(u, e === 'calles' ? { maxZoom: 19, attribution: '© OpenStreetMap' } : { maxZoom: 19, maxNativeZoom: 16, attribution: 'Mapa © Esri' }).addTo(m); });
  }

  /* ---------- Mapa de pedidos: pantalla principal ---------- */
  var DS = { tab: 'pend', sel: {}, q: '', zonas: true, conf: false, foco: null, mk: {} };
  var dsCapas = null;
  function vDespacho() {
    shell('mapa', '<div class="page-head compact"><div><h1>Mapa de pedidos</h1><p>Lo que escanean los comercios aparece acá. Elegí el cadete de cada pedido y confirmá: recién ahí le aparece en su cuenta.</p></div>' +
      '<div class="actions"><button class="btn" id="ds-scan">' + ic('scan') + 'Escanear</button><button class="btn" id="ds-nuevo">' + ic('plus') + 'Nuevo pedido</button></div></div>' +
      '<div class="esc-top" id="ds-top"></div>' +
      '<div class="desp"><div class="desp-map"><div id="map"></div>' +
      '<div class="map-tools"><label><input type="checkbox" id="ds-tz"' + (DS.zonas ? ' checked' : '') + '>Zonas</label><label><input type="checkbox" id="ds-tc"' + (DS.conf ? ' checked' : '') + '>Confirmados</label></div>' +
      '<div class="map-key"><span>' + pinSvg('#D92D20', '#fff', 12) + 'Por confirmar (tocalo para ver el pedido)</span><span>' + pinSvg('#475569', '#fff', 12) + 'Confirmado, color del cadete</span></div></div>' +
      '<aside class="desp-side" id="ds-side"></aside></div>', true);
    $('#ds-scan').onclick = function () { modalEscaner('Escanear paquete', 'Apuntá al QR de Blittz para abrir el pedido.', abrirPorCodigo); };
    $('#ds-nuevo').onclick = function () { formPedido(); };
    $('#ds-tz').onchange = function () { DS.zonas = this.checked; dibujarDespacho(); };
    $('#ds-tc').onchange = function () { DS.conf = this.checked; dibujarDespacho(); };
    if (map) { map.remove(); map = null; }
    if (!window.L) { $('#map').innerHTML = '<div class="empty">No se pudo cargar el mapa (sin conexión).</div>'; return; }
    map = L.map('map', { zoomControl: true }).setView([-31.418, -64.19], 12);
    fondoMapa(map);
    var zoomCls = function () { map.getContainer().classList.toggle('z-lo', map.getZoom() < 14); };
    map.on('zoomend', zoomCls);
    dibujarDespacho();
    var pts = porConfirmar().map(function (p) { return [p.dest.lat, p.dest.lng]; });
    if (pts.length > 1) map.fitBounds(pts, { padding: [50, 50], maxZoom: 14 });
    zoomCls();
  }
  function pinSvg(fill, dot, w) {
    w = w || 26; var h = Math.round(w * 34 / 24);
    return '<svg class="gp" viewBox="0 0 24 34" width="' + w + '" height="' + h + '" aria-hidden="true"><path d="M12 .8C5.8.8.8 5.7.8 11.9c0 8.3 11.2 21.3 11.2 21.3s11.2-13 11.2-21.3C23.2 5.7 18.2.8 12 .8z" fill="' + fill + '" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="12" r="4.3" fill="' + dot + '"/></svg>';
  }
  function pinIcon(fill, dot, cls, w) {
    w = w || 26; var h = Math.round(w * 34 / 24);
    return L.divIcon({ className: 'gpin' + (cls ? ' ' + cls : ''), html: pinSvg(fill, dot, w), iconSize: [w, h], iconAnchor: [w / 2, h], popupAnchor: [0, -h + 4] });
  }
  function popupPedido(p) {
    var c = com(p.comercioId), z = zon(p.zonaId);
    return '<div class="pp"><div class="pp-c">' + esc(c ? c.nombre : '') + '</div><div class="pp-id">' + p.id + ' · ' + EST[p.estado] + (p.confirmado ? ' · confirmado' : '') + (p.origen === 'ml' ? ' · desde Mercado Libre' : '') + '</div><b>' + esc(p.dest.nombre) + '</b><div>' + esc(p.dest.direccion) + ', ' + esc(p.dest.barrio) + '</div><div class="muted" style="font-size:12px">' + (z ? esc(z.nombre) : 'Fuera de zona') + ' · ' + fdt(p.fecha) + '</div>' +
      '<label class="pp-l" for="pk-' + p.id + '">Cadete</label><select class="input" id="pk-' + p.id + '" data-pk="' + p.id + '">' + cadOpts(p.cadeteId) + '</select>' +
      '<div class="pp-b"><button class="btn btn-sm" data-pe="' + p.id + '">' + ic('edit') + 'Editar</button>' + (!p.confirmado ? '<button class="btn btn-sm btn-pri" data-pc="' + p.id + '">' + ic('check') + 'Confirmar</button>' : '') + '</div></div>';
  }
  function dibujarDespacho() {
    var side = $('#ds-side'); if (!side) return;
    var scroll = $('#ds-list') ? $('#ds-list').scrollTop : 0;
    var pend = porConfirmar(), conf = DB.pedidos.filter(function (p) { return abierto(p) && p.confirmado; });
    var navA = $('.nav a[href="#/mapa"]');
    if (navA) { var bd = $('.badge-red', navA); if (pend.length) { if (!bd) { bd = document.createElement('span'); bd.className = 'badge-red'; navA.appendChild(bd); } bd.textContent = pend.length; } else if (bd) bd.remove(); }
    var tb = $('.tb-red'); if (tb) tb.innerHTML = pend.length ? '<span class="reddot"></span>' + pend.length + ' por confirmar' : 'Todo confirmado';
    Object.keys(DS.sel).forEach(function (id) { var p = ped(id); if (!p || !abierto(p) || p.confirmado) delete DS.sel[id]; });
    var q = DS.q.toLowerCase().trim();
    var match = function (p) { if (!q) return true; var c = com(p.comercioId); return (p.id + ' ' + p.dest.nombre + ' ' + p.dest.barrio + ' ' + p.dest.direccion + ' ' + (c ? c.nombre : '') + ' ' + cadNom(p.cadeteId)).toLowerCase().indexOf(q) >= 0; };
    var lista = (DS.tab === 'pend' ? pend : conf).filter(match).sort(function (a, b) { return b.fecha - a.fecha; });
    var row = function (p) {
      var z = zon(p.zonaId), sel = !!DS.sel[p.id];
      return '<div class="ds-row' + (sel ? ' sel' : '') + (DS.foco === p.id ? ' foco' : '') + '" data-row="' + p.id + '">' +
        (DS.tab === 'pend' ? '<input type="checkbox" class="chk" data-s="' + p.id + '"' + (sel ? ' checked' : '') + ' aria-label="Seleccionar ' + p.id + '">' : '') +
        '<div class="ds-i"><div class="l1"><span class="id">' + p.id + '</span>' + mlTag(p) + (DS.tab === 'conf' ? estTag(p.estado) : (!p.visto ? '<span class="pill pill-new">nuevo</span>' : '')) + '</div>' +
        '<div class="l2">' + esc(p.dest.nombre) + '</div><small>' + esc(p.dest.barrio) + (z ? ' · ' + esc(z.nombre) : '') + ' · ' + ftime(p.fecha) + (p.bultos > 1 ? ' · ' + p.bultos + ' bultos' : '') + '</small></div>' +
        '<div class="ds-a"><select class="input' + (p.cadeteId ? '' : ' none') + '" data-k="' + p.id + '" aria-label="Cadete de ' + p.id + '">' + cadOpts(p.cadeteId) + '</select><button type="button" class="icon-btn" data-e="' + p.id + '" title="Ver y editar el pedido" aria-label="Editar ' + p.id + '">' + ic('edit') + '</button></div></div>';
    };
    var grupos = {}, orden = [];
    lista.forEach(function (p) { var g = DS.tab === 'pend' ? p.comercioId : (p.cadeteId || '-'); if (!grupos[g]) { grupos[g] = []; orden.push(g); } grupos[g].push(p); });
    if (DS.tab === 'conf') orden.sort(function (a, b) { return cadNom(a).localeCompare(cadNom(b)); });
    var listHtml = orden.length ? orden.map(function (g) {
      var ps = grupos[g], hd;
      if (DS.tab === 'pend') {
        var c = com(g), todos = ps.every(function (p) { return DS.sel[p.id]; });
        hd = '<div class="grp-h"><input type="checkbox" class="chk" data-gs="' + g + '"' + (todos ? ' checked' : '') + ' aria-label="Seleccionar los de ' + esc(c ? c.nombre : '') + '"><span class="reddot"></span><div class="gi"><b>' + esc(c ? c.nombre : 'Comercio') + '</b><small>Retirar en ' + esc(c ? c.direccion : '') + '</small></div><span class="gn">' + ps.length + '</span></div>';
      } else {
        var k = cad(g);
        hd = '<div class="grp-h"><span class="avatar sm" style="background:' + (k ? k.color : '#9CA3AF') + '">' + (k ? iniciales(k.nombre) : '?') + '</span><div class="gi"><b>' + esc(k ? k.nombre : 'Sin cadete') + '</b><small>Los ve en su cuenta</small></div><span class="gn">' + ps.length + '</span></div>';
      }
      return '<div class="grp">' + hd + ps.map(row).join('') + '</div>';
    }).join('') : '<div class="empty">' + ic('check') + '<div>' + (q ? 'Nada coincide con «' + esc(DS.q) + '».' : DS.tab === 'pend' ? 'No hay pedidos por confirmar.<br>Cuando un comercio escanee, aparece acá.' : 'No hay pedidos confirmados en curso.') + '</div></div>';
    var selIds = Object.keys(DS.sel);
    var objetivo = (selIds.length ? selIds.map(ped) : pend).filter(function (p) { return p && p.cadeteId; });
    var sinCad = pend.filter(function (p) { return !p.cadeteId; }).length;
    var foot = DS.tab !== 'pend' ? '<div class="ds-f"><div class="ds-hint">Si le cambiás el cadete a un pedido confirmado, vuelve a «Por confirmar» y deja de verlo el cadete anterior.</div></div>' :
      '<div class="ds-f">' + (selIds.length ? '<div class="ds-bulk"><span><b>' + selIds.length + '</b> seleccionado' + (selIds.length > 1 ? 's' : '') + '</span><select class="input" id="ds-bk" aria-label="Asignar los seleccionados">' + cadOpts('', 'Asignar a…') + '</select><button type="button" class="btn btn-sm btn-ghost" id="ds-bx">Quitar</button></div>'
        : '<div class="ds-hint">' + (sinCad ? '<b>' + sinCad + '</b> sin cadete. ' : '') + 'Tildá varios para asignarlos juntos o elegí el cadete en cada fila.</div>') +
      '<button type="button" class="btn btn-pri btn-block btn-lg" id="ds-ok"' + (objetivo.length ? '' : ' disabled') + '>' + ic('check') + (objetivo.length ? 'Confirmar ' + objetivo.length + ' pedido' + (objetivo.length > 1 ? 's' : '') + (selIds.length ? ' seleccionado' + (objetivo.length > 1 ? 's' : '') : '') : 'Confirmar') + '</button></div>';
    side.innerHTML = '<div class="ds-h"><div class="seg"><button type="button" data-tab="pend" class="' + (DS.tab === 'pend' ? 'on' : '') + '">Por confirmar <b>' + pend.length + '</b></button><button type="button" data-tab="conf" class="' + (DS.tab === 'conf' ? 'on' : '') + '">Confirmados en curso <b>' + conf.length + '</b></button></div>' +
      '<div class="search">' + ic('search') + '<input class="input" id="ds-q" placeholder="Buscar comercio, cliente, barrio o cadete" value="' + esc(DS.q) + '" autocomplete="off"></div></div>' +
      '<div class="ds-list" id="ds-list">' + listHtml + '</div>' + foot;
    $('#ds-list').scrollTop = scroll;

    var top = $('#ds-top');
    if (top) {
      var h0 = hoy0(), cnt = {}, pc = {};
      DB.pedidos.forEach(function (p) { if (p.estado === 'escaneado' || (abierto(p) && !p.confirmado) || (p.escaneadoEn || p.fecha) >= h0) cnt[p.comercioId] = (cnt[p.comercioId] || 0) + 1; });
      pend.forEach(function (p) { pc[p.comercioId] = (pc[p.comercioId] || 0) + 1; });
      var conN = DB.comercios.filter(function (c) { return cnt[c.id]; }).sort(function (a, b) { return cnt[b.id] - cnt[a.id]; });
      var sinN = DB.comercios.filter(function (c) { return !cnt[c.id]; });
      var tot = conN.reduce(function (a, c) { return a + cnt[c.id]; }, 0);
      top.innerHTML = '<div class="et-h"><b>Comercios que escanearon</b><span>' + tot + ' paquete' + (tot === 1 ? '' : 's') + ' de ' + conN.length + ' comercio' + (conN.length === 1 ? '' : 's') + ' · hoy y sin retirar</span></div>' +
        '<div class="et-l">' + (conN.length ? conN.map(function (c) {
          var on = DS.q && DS.q.toLowerCase() === c.nombre.toLowerCase();
          return '<button type="button" class="et-c' + (on ? ' on' : '') + '" data-ec="' + esc(c.nombre) + '" title="Ver los de ' + esc(c.nombre) + '">' + (pc[c.id] ? '<span class="reddot"></span>' : '') + '<b>' + esc(c.nombre) + '</b><span class="n">' + cnt[c.id] + '</span>' + (pc[c.id] ? '<small>' + pc[c.id] + ' por confirmar</small>' : '<small>todo confirmado</small>') + '</button>';
        }).join('') : '<span class="et-v">Todavía ningún comercio escaneó.</span>') + '</div>' +
        (sinN.length ? '<div class="et-s">Todavía no escanearon: ' + sinN.map(function (c) { return esc(c.nombre); }).join(', ') + '</div>' : '');
      $$('[data-ec]', top).forEach(function (b) { b.onclick = function () { var v = b.dataset.ec; DS.q = (DS.q.toLowerCase() === v.toLowerCase()) ? '' : v; DS.tab = 'pend'; dibujarDespacho(); }; });
    }

    $$('[data-tab]', side).forEach(function (b) { b.onclick = function () { DS.tab = b.dataset.tab; DS.sel = {}; DS.foco = null; dibujarDespacho(); $('#ds-list').scrollTop = 0; }; });
    var qt; $('#ds-q').oninput = function () { var v = this.value; clearTimeout(qt); qt = setTimeout(function () { DS.q = v; dibujarDespacho(); var i = $('#ds-q'); i.focus(); i.setSelectionRange(v.length, v.length); }, 220); };
    $$('[data-s]', side).forEach(function (c) { c.onchange = function () { if (c.checked) DS.sel[c.dataset.s] = 1; else delete DS.sel[c.dataset.s]; dibujarDespacho(); }; });
    $$('[data-gs]', side).forEach(function (c) { c.onchange = function () { var on = c.checked; pend.filter(function (p) { return p.comercioId === c.dataset.gs && match(p); }).forEach(function (p) { if (on) DS.sel[p.id] = 1; else delete DS.sel[p.id]; }); dibujarDespacho(); }; });
    $$('[data-k]', side).forEach(function (sl) {
      sl.onchange = function () {
        var p = ped(sl.dataset.k), eraConf = p.confirmado;
        asignar(p, sl.value); save(); dibujarDespacho();
        if (eraConf && !p.confirmado) toast(p.id + ' volvió a «Por confirmar». Confirmalo para que le aparezca a <b>' + esc(cadNom(p.cadeteId)) + '</b>.', { action: 'Confirmar ahora', ms: 7000, onAction: function () { confirmarPedidos([p]); save(); render(); toast(p.id + ' confirmado a <b>' + esc(cadNom(p.cadeteId)) + '</b>'); } });
      };
    });
    $$('[data-e]', side).forEach(function (b) { b.onclick = function () { detallePedido(b.dataset.e); }; });
    $$('[data-row]', side).forEach(function (r) {
      r.onclick = function (e) {
        if (e.target.closest('input,select,button')) return;
        enfocar(r.dataset.row, true);
      };
    });
    if ($('#ds-bk')) $('#ds-bk').onchange = function () {
      var k = this.value; if (!k) return; var n = 0;
      Object.keys(DS.sel).forEach(function (id) { if (asignar(ped(id), k) || ped(id).cadeteId === k) n++; });
      save(); dibujarDespacho(); toast(n + ' pedido' + (n > 1 ? 's' : '') + ' para <b>' + esc(cadNom(k)) + '</b>. Falta confirmar.');
    };
    if ($('#ds-bx')) $('#ds-bx').onclick = function () { DS.sel = {}; dibujarDespacho(); };
    if ($('#ds-ok')) $('#ds-ok').onclick = function () { modalConfirmar(objetivo); };

    // Mapa
    if (!map) return;
    if (dsCapas) dsCapas.remove();
    dsCapas = L.layerGroup().addTo(map);
    DS.mk = {};
    if (DS.zonas) DB.zonas.forEach(function (z) {
      L.polygon(z.poly, { color: z.color, weight: 1.5, opacity: .55, fillOpacity: .05, interactive: false }).addTo(dsCapas)
        .bindTooltip(z.nombre + (z.cadeteId ? ' · ' + cadNom(z.cadeteId).split(' ')[0] : ''), { permanent: true, direction: 'center', className: 'zlabel' });
    });
    if (DS.conf) conf.forEach(function (p) {
      var k = cad(p.cadeteId);
      DS.mk[p.id] = L.marker([p.dest.lat, p.dest.lng], { icon: pinIcon(k ? k.color : '#64748B', '#fff', 'conf', 20) }).addTo(dsCapas).bindPopup(popupPedido(p));
    });
    pend.filter(match).forEach(function (p) {
      var k = cad(p.cadeteId), grande = DS.foco === p.id || DS.sel[p.id];
      var icon = pinIcon(DS.foco === p.id ? '#9F1D14' : '#D92D20', k ? k.color : '#fff', (DS.sel[p.id] ? 'sel' : '') + (DS.foco === p.id ? ' foco' : ''), grande ? 32 : 26);
      var mk = L.marker([p.dest.lat, p.dest.lng], { icon: icon, title: p.id, zIndexOffset: 1000 + (DS.foco === p.id ? 2000 : 0) }).addTo(dsCapas).bindPopup(popupPedido(p), { autoPanPaddingTopLeft: [10, 60] });
      mk.on('click', function () { enfocar(p.id, false); });
      DS.mk[p.id] = mk;
    });
    map.off('popupopen').on('popupopen', function (e) {
      var el = e.popup.getElement();
      var sl = el.querySelector('[data-pk]');
      if (sl) sl.onchange = function () { var p = ped(sl.dataset.pk), era = p.confirmado; asignar(p, sl.value); save(); dibujarDespacho(); toast(p.id + ' → <b>' + esc(cadNom(p.cadeteId)) + '</b>' + (era || !p.confirmado ? '. Falta confirmar.' : '')); };
      var be = el.querySelector('[data-pe]'); if (be) be.onclick = function () { detallePedido(be.dataset.pe); };
      var bc = el.querySelector('[data-pc]'); if (bc) bc.onclick = function () {
        var p = ped(bc.dataset.pc);
        if (!p.cadeteId) { toast('Elegí un cadete primero'); return; }
        confirmarPedidos([p]); save(); map.closePopup(); dibujarDespacho(); toast(p.id + ' confirmado: ya le aparece a <b>' + esc(cadNom(p.cadeteId)) + '</b>');
      };
    });
  }
  function enfocar(id, desdeLista) {
    DS.foco = id;
    $$('.ds-row').forEach(function (r) { r.classList.toggle('foco', r.dataset.row === id); });
    // Clic en el mapa: la página no se mueve. En compu solo se desplaza la lista del costado (tiene su propio scroll).
    var r = $('.ds-row[data-row="' + id + '"]'), lst = $('#ds-list');
    if (r && lst && !desdeLista && window.innerWidth > 960) {
      var rr = r.getBoundingClientRect(), lr = lst.getBoundingClientRect();
      if (rr.top < lr.top + 50 || rr.bottom > lr.bottom) lst.scrollTo({ top: lst.scrollTop + (rr.top - lr.top) - lst.clientHeight / 2 + rr.height / 2, behavior: 'smooth' });
    }
    var mk = DS.mk[id];
    var centrar = function () { if (mk && map) { map.setView(mk.getLatLng(), Math.max(map.getZoom(), 14), { animate: true }); setTimeout(function () { mk.openPopup(); }, 300); } };
    if (!desdeLista) return;
    if (window.innerWidth > 960) return centrar();
    // Celular: primero subir hasta el mapa (debajo de la barra de arriba) y recién después mover el mapa
    var tb = $('.topbar'), alto = tb ? tb.offsetHeight : 0;
    var destino = Math.max(0, Math.round($('.desp-map').getBoundingClientRect().top + window.scrollY - alto - 8));
    window.scrollTo({ top: destino, behavior: 'smooth' });
    var t0 = Date.now();
    (function esperar() {
      if (Math.abs(window.scrollY - destino) <= 2 || Date.now() - t0 > 900) { window.scrollTo(0, destino); centrar(); }
      else requestAnimationFrame(esperar);
    })();
  }
  function modalConfirmar(list) {
    var por = {}, orden = [];
    list.forEach(function (p) { if (!por[p.cadeteId]) { por[p.cadeteId] = []; orden.push(p.cadeteId); } por[p.cadeteId].push(p); });
    var sinCad = porConfirmar().filter(function (p) { return !p.cadeteId; }).length;
    var m = modal('Confirmar asignación', '<p style="margin-top:0">Apenas confirmes, cada cadete ve estos pedidos en su cuenta.</p><div class="conf-list">' + orden.map(function (kid) {
      var k = cad(kid), coms = [];
      por[kid].forEach(function (p) { var n = com(p.comercioId).nombre; if (coms.indexOf(n) < 0) coms.push(n); });
      return '<div class="conf-row"><span class="avatar sm" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div style="flex:1;min-width:0"><b>' + esc(k.nombre) + '</b><small>Retira en ' + esc(coms.join(', ')) + '</small></div><b class="cn">' + por[kid].length + '</b></div>';
    }).join('') + '</div>' + (sinCad ? '<p class="muted" style="font-size:13px;margin:12px 0 0">' + sinCad + ' pedido' + (sinCad > 1 ? 's' : '') + ' sin cadete quedan en «Por confirmar».</p>' : ''),
      '<button class="btn" data-close>Volver</button><button class="btn btn-pri" id="cf-go">' + ic('check') + 'Confirmar y enviar a ' + (orden.length > 1 ? 'los ' + orden.length + ' cadetes' : 'el cadete') + '</button>');
    $('#cf-go', m).onclick = function () {
      var snap = list.map(function (p) { return JSON.stringify(p); });
      var n = confirmarPedidos(list); DS.sel = {}; save(); closeModal(); render();
      toast(n + ' pedido' + (n > 1 ? 's' : '') + ' confirmado' + (n > 1 ? 's' : '') + '. Ya les aparece' + (n > 1 ? 'n' : '') + ' a ' + (orden.length > 1 ? orden.length + ' cadetes' : esc(cadNom(orden[0]))) + '.', { action: 'Deshacer', ms: 7000, onAction: function () { restaurar(snap); } });
    };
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
      '<div class="card">' + (nSel ? '<div class="bulk"><b>' + nSel + ' seleccionado' + (nSel > 1 ? 's' : '') + '</b><select class="input" id="bk-cad"><option value="">Asignar a cadete…</option>' + activos().map(function (c) { return '<option value="' + c.id + '">' + esc(c.nombre) + '</option>'; }).join('') + '</select><select class="input" id="bk-est"><option value="">Cambiar estado…</option>' + Object.keys(EST).map(function (k) { return '<option value="' + k + '">' + EST[k] + '</option>'; }).join('') + '</select><button class="btn btn-sm btn-pri" id="bk-conf">' + ic('check') + 'Confirmar a sus cadetes</button><button class="btn btn-sm btn-ghost" id="bk-x">Quitar selección</button></div>' : '') +
      '<div class="tbl-wrap"><table class="tbl resp tbl-ped"><thead><tr><th><input type="checkbox" class="chk" id="chk-all" aria-label="Seleccionar página"></th><th>ID</th><th>Fecha</th><th>Venta ML</th><th>Comercio</th><th>Destinatario</th><th>Zona</th><th>Asignado a</th><th>Cerró</th><th>Estado</th><th class="r">Unit.</th><th class="r">Total</th></tr></thead><tbody>' +
      (slice.length ? slice.map(function (p) {
        var c = com(p.comercioId), z = zon(p.zonaId), red = p.estado === 'escaneado';
        return '<tr class="click' + (red ? ' is-red' : '') + '" data-p="' + p.id + '"><td class="nolab c-chk"><input type="checkbox" class="chk" data-sel="' + p.id + '"' + (PF.sel[p.id] ? ' checked' : '') + ' aria-label="Seleccionar ' + p.id + '"></td>' +
          '<td data-l="ID" class="c-id"><span class="id">' + (red ? '<span class="reddot" style="margin-right:7px;width:9px;height:9px"></span>' : '') + p.id + '</span>' + (red && !p.visto ? ' <span class="pill pill-new">nuevo</span>' : '') + '</td>' +
          '<td data-l="Fecha" class="c-fecha">' + fdate(p.fecha) + '<span class="sub">' + ftime(p.fecha) + '</span></td><td data-l="Venta ML" class="tnum c-venta">' + p.ventaML + '</td>' +
          '<td data-l="Comercio" class="c-com">' + esc(c ? c.nombre : '') + '</td><td data-l="Destinatario" class="c-dest">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.barrio) + '</span></td>' +
          '<td data-l="Zona" class="c-zona">' + esc(z ? z.nombre : '—') + '</td><td data-l="Asignado a" class="c-asig">' + asigTag(p) + '</td><td data-l="Cerró" class="c-cerro">' + (p.cerradoPor ? cadTag(p.cerradoPor) : '<span class="muted">—</span>') + '</td>' +
          '<td data-l="Estado" class="c-est">' + estTag(p.estado) + '</td><td data-l="Unitario" class="r c-unit">' + money(p.costoUnit) + '</td><td data-l="Total" class="r c-total"><b>' + money(p.total) + '</b>' + (p.bultos > 1 ? '<span class="sub">' + p.bultos + ' bultos</span>' : '') + '</td></tr>';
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
      $('#bk-cad').onchange = function () {
        var k = this.value; if (!k) return; var ids = Object.keys(PF.sel);
        ids.forEach(function (id) { asignar(ped(id), k); }); PF.sel = {}; save(); vPedidos();
        toast(ids.length + ' pedido' + (ids.length > 1 ? 's' : '') + ' asignado' + (ids.length > 1 ? 's' : '') + ' a <b>' + esc(cad(k).nombre) + '</b>. Falta confirmar para que los vea.', { action: 'Confirmar', ms: 7000, onAction: function () { confirmarPedidos(ids.map(ped).filter(Boolean)); save(); render(); toast('Confirmado: ya le aparecen a <b>' + esc(cad(k).nombre) + '</b>'); } });
      };
      $('#bk-conf').onclick = function () {
        var list = Object.keys(PF.sel).map(ped).filter(function (p) { return p && abierto(p) && p.cadeteId && !p.confirmado; });
        PF.sel = {}; confirmarPedidos(list); save(); vPedidos();
        toast(list.length ? list.length + ' pedido' + (list.length > 1 ? 's' : '') + ' confirmado' + (list.length > 1 ? 's' : '') + ': ya les aparecen a sus cadetes' : 'Entre los seleccionados no había pedidos por confirmar');
      };
      $('#bk-est').onchange = function () { var e = this.value; if (!e) return; Object.keys(PF.sel).forEach(function (id) { cambiarEstado(ped(id), e, 'admin'); }); var n = nSel; PF.sel = {}; save(); vPedidos(); toast(n + ' pedidos pasaron a <b>' + EST[e] + '</b>'); };
    }
  }

  /* Asignar deja el pedido «sin confirmar»: el cadete recién lo ve cuando se confirma */
  function asignar(p, cid) {
    cid = cid || null;
    if (!p || p.cadeteId === cid) return false;
    if (abierto(p)) { p.cadeteId = cid; p.confirmado = false; return true; }
    p.log = p.log || [];
    p.log.push({ t: Date.now(), txt: 'Cadete cambiado de ' + cadNom(p.cadeteId) + ' a ' + cadNom(cid) });
    p.cadeteId = cid; return true;
  }
  function confirmarPedidos(list) {
    var t = Date.now(), n = 0;
    list.forEach(function (p) {
      if (!p || !p.cadeteId || p.confirmado) return;
      p.log = p.log || [];
      if (p.cadeteConf && p.cadeteConf !== p.cadeteId) {
        if (!p.asignadoInicial) p.asignadoInicial = p.cadeteConf;
        p.log.push({ t: t, txt: 'Reasignado de ' + cadNom(p.cadeteConf) + ' a ' + cadNom(p.cadeteId) });
      }
      p.confirmado = true; p.cadeteConf = p.cadeteId; p.confirmadoEn = t; p.visto = true;
      if (!p.asignadoEn) p.asignadoEn = t;
      n++;
    });
    return n;
  }
  function cambiarEstado(p, e, quien, extra) {
    var t = Date.now(); extra = extra || {};
    if (p.estado === e) return;
    p.log = p.log || [];
    if (e === 'escaneado') { p.visto = true; }
    if (e === 'en_deposito') { if (quien && quien !== 'admin') p.retiradoPor = quien; p.retiradoEn = p.retiradoEn || t; p.asignadoEn = p.asignadoEn || t; if (p.estado === 'no_entregado') { p.intento = (p.intento || 1) + 1; p.log.push({ t: t, txt: 'Vuelve a salir: intento ' + p.intento }); delete p.noEntregadoEn; delete p.motivo; delete p.cerradoPor; } }
    if (e === 'en_camino') { p.retiradoEn = p.retiradoEn || t; p.asignadoEn = p.asignadoEn || t; p.salioEn = t; }
    if (e === 'entregado') { p.retiradoEn = p.retiradoEn || t; p.salioEn = p.salioEn || t; p.entregadoEn = t; p.cerradoPor = quien === 'admin' ? p.cadeteId : quien; p.recibio = extra.recibio || 'Titular'; delete p.noEntregadoEn; delete p.motivo; }
    if (e === 'no_entregado') { p.noEntregadoEn = t; p.motivo = extra.motivo || 'Sin motivo'; p.cerradoPor = quien === 'admin' ? p.cadeteId : quien; }
    if (e === 'anulado') { p.log.push({ t: t, txt: 'Pedido anulado (no se factura)' }); }
    if (p.estado === 'entregado' && e !== 'entregado') { p.log.push({ t: t, txt: 'Se deshizo la entrega' }); delete p.entregadoEn; delete p.cerradoPor; }
    p.estado = e;
  }

  function timeline(p) {
    var c = com(p.comercioId), ev = [];
    ev.push({ t: p.escaneadoEn || p.fecha, txt: p.origen === 'ml' ? 'Venta Flex de <b>' + esc(c ? c.nombre : 'comercio') + '</b> recibida de Mercado Libre (sin escanear)' : 'Escaneado por <b>' + esc(c ? c.nombre : 'comercio') + '</b>', cls: 'red' });
    if (p.retiradoEn) ev.push({ t: p.retiradoEn, txt: 'Retirado del comercio' + (p.retiradoPor ? ' por <b>' + esc(cadNom(p.retiradoPor)) + '</b>' : '') + ', va al depósito Blittz' });
    if (p.asignadoEn) { var ai = cad(p.asignadoInicial || p.cadeteConf || p.cadeteId), z = zon(p.zonaId); ev.push({ t: p.asignadoEn, txt: 'Asignado a <b>' + esc(ai ? ai.nombre : '—') + '</b>' + (z ? ' (' + esc(z.nombre) + ')' : '') }); }
    (p.log || []).forEach(function (l) { ev.push({ t: l.t, txt: esc(l.txt), cls: 'warn' }); });
    if (p.salioEn) ev.push({ t: p.salioEn, txt: 'Salió a reparto con ' + esc((cad(p.cadeteId) || {}).nombre || '') });
    if (p.entregadoEn) ev.push({ t: p.entregadoEn, txt: 'Entregado por <b>' + esc((cad(p.cerradoPor) || {}).nombre || '') + '</b> · recibió: ' + esc(p.recibio || 'Titular'), cls: 'ok' });
    if (p.noEntregadoEn) ev.push({ t: p.noEntregadoEn, txt: 'No entregado: ' + esc(p.motivo) + ' (' + esc((cad(p.cerradoPor) || {}).nombre || '') + ')', cls: 'warn' });
    ev.sort(function (a, b) { return a.t - b.t; });
    return '<ul class="timeline">' + ev.map(function (e) { return '<li class="' + (e.cls || '') + '"><time>' + fdt(e.t) + '</time>' + e.txt + '</li>'; }).join('') + '</ul>';
  }

  function detallePedido(id) {
    var p = ped(id); if (!p) return;
    var admin = sesion.rol === 'admin';
    if (p.estado === 'escaneado' && !p.visto && admin) { p.visto = true; save(); }
    var c = com(p.comercioId), z = zon(p.zonaId), k = cad(p.cadeteId), ini = cad(p.asignadoInicial);
    var conf = p.confirmado && k;
    var estAsig = !admin || !abierto(p) ? '' : '<div class="asig-st ' + (conf ? 'ok' : 'pend') + '">' + (conf ? ic('check') + '<span>Confirmado: le aparece a <b>' + esc(k.nombre) + '</b> en su cuenta.</span>' : ic('alert') + '<span>' + (k ? 'Sin confirmar: <b>' + esc(k.nombre) + '</b> todavía no lo ve.' : 'Todavía no tiene cadete.') + '</span>') + '</div>';
    var body = '<div class="ped"><div><div class="qr-box"><div class="qr">' + qrSvg(qrTexto(p)) + '</div><div class="pid">' + p.id + '</div><div class="muted" style="font-size:12.5px">QR propio del pedido</div>' +
      '<button class="btn btn-sm btn-block" style="margin-top:10px" id="pd-print">' + ic('print') + 'Imprimir etiqueta</button></div>' +
      (k ? '<div class="assigned-box"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div><div class="muted" style="font-size:12px">Cadete</div><b>' + esc(k.nombre) + '</b>' + (ini && ini.id !== p.cadeteId ? '<div class="muted" style="font-size:12px">Antes: ' + esc(ini.nombre) + '</div>' : '') + '</div></div>' : '') +
      '</div><div>' + estAsig + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">' + estTag(p.estado) + (p.intento > 1 ? '<span class="pill">Intento ' + p.intento + '</span>' : '') + '<span class="pill">' + esc(z ? z.nombre : 'Sin zona') + '</span></div>' +
      '<dl class="dl"><div><dt>Comercio</dt><dd><b>' + esc(c ? c.nombre : '') + '</b></dd></div><div><dt>N.º de venta ML</dt><dd class="tnum">' + p.ventaML + '</dd></div>' +
      '<div><dt>Fecha de ingreso</dt><dd>' + fdt(p.fecha) + '</dd></div><div><dt>Cerró el pedido</dt><dd>' + (p.cerradoPor ? esc(cadNom(p.cerradoPor)) : '—') + '</dd></div>' +
      '<div><dt>Destinatario</dt><dd>' + esc(p.dest.nombre) + '</dd></div><div><dt>Teléfono</dt><dd><a href="tel:' + p.dest.tel.replace(/\D/g, '') + '">' + esc(p.dest.tel) + '</a></dd></div>' +
      '<div class="full"><dt>Dirección</dt><dd>' + esc(p.dest.direccion) + ', ' + esc(p.dest.barrio) + ', Córdoba · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + p.dest.lat + ',' + p.dest.lng + '">Ver en Google Maps</a></dd></div>' +
      (p.dest.notas ? '<div class="full"><dt>Notas</dt><dd>' + esc(p.dest.notas) + '</dd></div>' : '') +
      '<div><dt>Costo unitario</dt><dd>' + money(p.costoUnit) + '</dd></div><div><dt>Costo total</dt><dd><b>' + money(p.total) + '</b>' + (p.bultos > 1 ? ' (' + p.bultos + ' bultos)' : '') + '</dd></div></dl>' +
      (admin ? '<div class="row2" style="margin-top:18px"><div class="field"><label for="pd-cad">Cadete</label><select class="input" id="pd-cad">' + cadOpts(p.cadeteId) + '</select></div>' +
        '<div class="field"><label for="pd-est">Estado</label><select class="input" id="pd-est">' + Object.keys(EST).map(function (e) { return '<option value="' + e + '"' + (e === p.estado ? ' selected' : '') + '>' + EST[e] + '</option>'; }).join('') + '</select></div></div>' : '') +
      '<div class="section-t">Recorrido del paquete</div>' + timeline(p) + '</div></div>';
    var foot = admin ? '<button class="btn btn-danger" id="pd-del" aria-label="Eliminar pedido">' + ic('trash') + '</button><button class="btn" id="pd-edit">' + ic('edit') + 'Editar datos</button><span style="flex:1"></span><button class="btn" id="pd-save">Guardar</button>' + (abierto(p) ? '<button class="btn btn-pri" id="pd-conf">' + ic('check') + 'Confirmar al cadete</button>' : '') : '<button class="btn" data-close>Cerrar</button>';
    var m = modal('Pedido ' + p.id + (c ? ' · ' + esc(c.nombre) : ''), body, foot, 'lg');
    $('#pd-print', m).onclick = function () { imprimirEtiqueta([p]); };
    if (!admin) return;
    var aplicar = function () {
      var cambio = asignar(p, $('#pd-cad', m).value);
      var e = $('#pd-est', m).value; if (e !== p.estado) cambiarEstado(p, e, 'admin');
      return cambio;
    };
    $('#pd-save', m).onclick = function () {
      var cambio = aplicar(); save(); closeModal(); render();
      if (cambio && abierto(p) && p.cadeteId) toast('Guardado. Falta confirmar para que le aparezca a <b>' + esc(cadNom(p.cadeteId)) + '</b>.', { action: 'Confirmar', ms: 7000, onAction: function () { confirmarPedidos([p]); save(); render(); toast(p.id + ' confirmado a <b>' + esc(cadNom(p.cadeteId)) + '</b>'); } });
      else toast('Cambios guardados');
    };
    if ($('#pd-conf', m)) $('#pd-conf', m).onclick = function () {
      aplicar();
      if (!p.cadeteId) { save(); toast('Elegí un cadete para poder confirmar'); $('#pd-cad', m).focus(); return; }
      var yaEstaba = p.confirmado; confirmarPedidos([p]); save(); closeModal(); render();
      toast(yaEstaba ? p.id + ' ya estaba confirmado a <b>' + esc(cadNom(p.cadeteId)) + '</b>' : p.id + ' confirmado: ya le aparece a <b>' + esc(cadNom(p.cadeteId)) + '</b>');
    };
    $('#pd-edit', m).onclick = function () { formEditarPedido(p); };
    $('#pd-del', m).onclick = function () {
      confirmar('Se borra el pedido <b>' + p.id + '</b> y deja de figurar en la cuenta de ' + esc(c ? c.nombre : 'el comercio') + '. Si solo no hay que cobrarlo, mejor pasalo a «Anulado».', 'Eliminar', function () {
        var i = DB.pedidos.indexOf(p), copia = JSON.stringify(p); DB.pedidos.splice(i, 1); save(); render();
        toast('Pedido ' + p.id + ' eliminado', { action: 'Deshacer', onAction: function () { DB.pedidos.splice(i, 0, JSON.parse(copia)); save(); render(); } });
      });
    };
  }

  function formEditarPedido(p) {
    var d = p.dest;
    var m = modal('Editar ' + p.id, '<form id="fe">' +
      '<div class="row2"><div class="field"><label for="fe-c">Comercio</label><select class="input" id="fe-c">' + DB.comercios.map(function (c) { return '<option value="' + c.id + '"' + (c.id === p.comercioId ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="fe-v">N.º de venta ML</label><input class="input" id="fe-v" required inputmode="numeric" value="' + esc(p.ventaML) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="fe-n">Destinatario</label><input class="input" id="fe-n" required value="' + esc(d.nombre) + '"></div><div class="field"><label for="fe-t">Teléfono</label><input class="input" id="fe-t" type="tel" value="' + esc(d.tel) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="fe-d">Dirección</label><input class="input" id="fe-d" required value="' + esc(d.direccion) + '"></div><div class="field"><label for="fe-ba">Barrio</label><select class="input" id="fe-ba">' + BARRIOS().map(function (x) { return '<option value="' + esc(x.b) + '"' + (x.b === d.barrio ? ' selected' : '') + '>' + esc(x.b) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="row2"><div class="field"><label for="fe-b">Bultos</label><input class="input" id="fe-b" type="number" min="1" max="20" value="' + p.bultos + '"></div><div class="field"><label for="fe-no">Notas para el cadete</label><input class="input" id="fe-no" value="' + esc(d.notas || '') + '"></div></div>' +
      '<p class="muted" style="font-size:12.5px;margin:0">Si cambiás el barrio, el pedido pasa a la zona que corresponde y se recalcula el costo.</p></form>',
      '<button class="btn" id="fe-back">Volver</button><span style="flex:1"></span><button class="btn btn-pri" id="fe-ok">Guardar cambios</button>');
    $('#fe-back', m).onclick = function () { detallePedido(p.id); };
    $('#fe-ok', m).onclick = function () {
      if (!$('#fe', m).reportValidity()) return;
      var b = $('#fe-ba', m).value, x = BARRIOS().filter(function (y) { return y.b === b; })[0];
      var cId = $('#fe-c', m).value, bultos = Math.max(1, +$('#fe-b', m).value || 1);
      var recalcular = cId !== p.comercioId || b !== d.barrio || bultos !== p.bultos;
      p.comercioId = cId; p.ventaML = $('#fe-v', m).value.trim(); p.bultos = bultos;
      d.nombre = $('#fe-n', m).value.trim(); d.tel = $('#fe-t', m).value.trim() || '—'; d.direccion = $('#fe-d', m).value.trim(); d.notas = $('#fe-no', m).value.trim();
      if (b !== d.barrio && x) {
        d.barrio = b; var pt = B.puntoEnZona(x.z, Math.random); d.lat = pt[0]; d.lng = pt[1];
        if (p.zonaId !== x.z.id) { p.zonaId = x.z.id; if (abierto(p) && !p.confirmado && x.z.cadeteId) p.cadeteId = x.z.cadeteId; }
      }
      if (recalcular) { p.costoUnit = B.costoUnit(DB, com(p.comercioId), zon(p.zonaId)); p.total = p.costoUnit * p.bultos; }
      p.log = p.log || []; p.log.push({ t: Date.now(), txt: 'Datos del pedido editados' });
      save(); toast('Datos de ' + p.id + ' guardados'); detallePedido(p.id); render(true);
    };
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
      if (x) { var u = B.costoUnit(DB, cm, x.z); $('#fp-info', m).innerHTML = 'Zona <b>' + esc(x.z.nombre) + '</b> · cadete sugerido: <b>' + esc(cadNom(x.z.cadeteId)) + '</b> · ' + money(u) + ' por envío' + (bultos > 1 ? ' × ' + bultos + ' = <b>' + money(u * bultos) + '</b>' : ''); }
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
        zonaId: z.id, cadeteId: z.cadeteId, bultos: bultos, costoUnit: unit, total: unit * bultos, estado: 'escaneado', visto: !comercioFijo, confirmado: false, log: [] };
      DB.pedidos.push(p); save(); closeModal();
      if (onDone) onDone(p); else { toast('Pedido <b>' + p.id + '</b> cargado'); render(); detallePedido(p.id); }
    };
  }

  /* ---------- Mapa y zonas ---------- */
  var MAPA = { dia: 'hoy', soloPend: true };
  var map = null, drawing = null;
  function vMapa() {
    shell('zonas', head('Zonas', 'Dibujá zonas sobre el mapa. Cada pedido nuevo trae como sugerido al cadete de la zona donde cae la dirección.', '<button class="btn" id="mz-re">' + ic('refresh') + 'Reasignar pendientes por zona</button><button class="btn btn-pri" id="mz-new">' + ic('draw') + 'Dibujar zona</button>') +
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
        if (z.cadeteId && p.cadeteId !== z.cadeteId) { asignar(p, z.cadeteId); n++; }
      });
      save(); dibujarMapa(); toast(n ? n + ' pedidos reasignados según las zonas. Falta confirmarlos en el mapa de pedidos.' : 'Todo ya estaba asignado según las zonas', n ? { action: 'Ir al mapa', ms: 7000, onAction: function () { location.hash = '#/mapa'; } } : {});
    };
    if (map) { map.remove(); map = null; }
    if (!window.L) { $('#map').innerHTML = '<div class="empty">No se pudo cargar el mapa (sin conexión).</div>'; return; }
    map = L.map('map', { zoomControl: true }).setView([-31.418, -64.19], 12);
    fondoMapa(map);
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

    $('#legend').innerHTML = activos().map(function (k) { var n = lista.filter(function (p) { return p.cadeteId === k.id && p.estado !== 'escaneado'; }).length; return '<span class="cad"><i style="background:' + k.color + '"></i>' + esc(k.nombre) + ' (' + n + ')</span>'; }).join('') + '<span class="cad"><span class="reddot" style="width:9px;height:9px"></span>Comercio con paquetes para retirar</span>';
    $('#zlist').innerHTML = DB.zonas.map(function (z) {
      var n = lista.filter(function (p) { return p.zonaId === z.id; }).length;
      return '<div class="zitem" data-z="' + z.id + '"><div class="zh"><span class="sw" style="background:' + z.color + '"></span><b>' + esc(z.nombre) + '</b><span class="pill">' + n + ' ped.</span></div>' +
        '<div class="zm"><select class="input" data-zc aria-label="Cadete de la zona">' + cadOpts(z.cadeteId) + '</select><input class="input" type="number" step="50" min="0" value="' + z.precio + '" data-zp aria-label="Precio base de la zona"></div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">' + esc(z.barrios.slice(0, 5).join(', ')) + (z.barrios.length > 5 ? '…' : '') + '</div>' +
        '<div class="zb"><button class="btn btn-sm" data-zf>Ver</button><button class="btn btn-sm" data-ze>' + ic('edit') + 'Editar forma</button><button class="btn btn-sm" data-zn>Renombrar</button><button class="btn btn-sm btn-ghost" data-zd aria-label="Eliminar zona">' + ic('trash') + '</button></div></div>';
    }).join('');
    $$('#zlist [data-z]').forEach(function (el) {
      var z = zon(el.dataset.z);
      $('[data-zc]', el).onchange = function () { z.cadeteId = this.value || null; save(); dibujarMapa(); toast('Zona ' + esc(z.nombre) + ' → <b>' + esc(cadNom(z.cadeteId)) + '</b>. Usá «Reasignar pendientes» para mover los pedidos de hoy.'); };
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
      if (drawing.pts.length) L.polygon(drawing.pts, { color: '#334155', weight: 2, dashArray: '5 5', fillOpacity: .15 }).addTo(drawing.layer);
      drawing.pts.forEach(function (p) { L.circleMarker(p, { radius: 5, color: '#334155', fillColor: '#fff', fillOpacity: 1 }).addTo(drawing.layer); });
      $('#dz-ok').disabled = drawing.pts.length < 3;
    };
    var onClick = function (e) { drawing.pts.push([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]); redraw(); };
    map.on('click', onClick);
    var fin = function () { map.off('click', onClick); drawing.layer.remove(); drawing = null; $('#map').style.cursor = ''; hint(null); };
    $('#dz-x', hEl).onclick = fin;
    $('#dz-ok', hEl).onclick = function () {
      var pts = drawing.pts.slice(); fin();
      var colores = ['#06B6D4', '#84CC16', '#EF4444', '#8B5CF6', '#14B8A6', '#F43F5E', '#0EA5E9'];
      var mm = modal('Nueva zona', '<div class="field"><label for="nz-n">Nombre de la zona</label><input class="input" id="nz-n" placeholder="Ej.: Villa Allende" required></div><div class="row2"><div class="field"><label for="nz-c">Cadete</label><select class="input" id="nz-c">' + cadOpts((activos()[0] || {}).id) + '</select></div><div class="field"><label for="nz-p">Precio base por envío</label><input class="input" id="nz-p" type="number" step="50" value="4000"></div></div><div class="field"><label for="nz-b">Barrios (separados por coma)</label><input class="input" id="nz-b" placeholder="Para elegirlos al cargar un pedido"></div>', '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="nz-ok">Crear zona</button>');
      $('#nz-ok', mm).onclick = function () {
        var n = $('#nz-n', mm).value.trim(); if (!n) { $('#nz-n', mm).focus(); return; }
        DB.zonas.unshift({ id: 'z' + Date.now(), nombre: n, cadeteId: $('#nz-c', mm).value || null, precio: +$('#nz-p', mm).value || 0, poly: pts, barrios: $('#nz-b', mm).value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), color: colores[DB.zonas.length % colores.length] });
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
      poly = L.polygon(z.poly, { color: '#334155', weight: 3, fillOpacity: .18 }).addTo(drawing.layer);
      z.poly.forEach(function (pt, i) {
        var mk = L.marker(pt, { draggable: true, icon: L.divIcon({ className: '', html: '<div class="vtx"></div>', iconSize: [14, 14], iconAnchor: [7, 7] }) }).addTo(drawing.layer);
        mk.on('drag', function (e) { z.poly[i] = [+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]; poly.setLatLngs(z.poly); });
      });
    };
    redraw();
    var hEl = hint('<span>Arrastrá los puntos para cambiar <b>' + esc(z.nombre) + '</b>.</span><button class="btn btn-sm btn-volt" id="ez-ok">Guardar</button><button class="btn btn-sm" id="ez-x">Cancelar</button>');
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
      (q ? (uno ? fichaConsulta(uno) : '<div class="card"><div class="card-h"><h3>' + res.length + (res.length === 30 ? '+' : '') + ' resultado' + (res.length === 1 ? '' : 's') + '</h3></div>' + (res.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>ID</th><th>Fecha</th><th>Destinatario</th><th>Comercio</th><th>Asignado a</th><th>Estado</th></tr></thead><tbody>' + res.map(function (p) { return '<tr class="click" data-p="' + p.id + '"><td data-l="ID" class="id">' + p.id + '</td><td data-l="Fecha">' + fdt(p.fecha) + '</td><td data-l="Destinatario">' + esc(p.dest.nombre) + '<span class="sub">' + esc(p.dest.direccion) + '</span></td><td data-l="Comercio">' + esc(com(p.comercioId).nombre) + '</td><td data-l="Asignado a">' + asigTag(p) + '</td><td data-l="Estado">' + estTag(p.estado) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No encontramos nada con «' + esc(CQ) + '».</div>') + '</div>')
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
        return '<a class="card ccard" href="#/comercio/' + x.c.id + '"><div class="top"><span class="avatar" style="background:var(--ink);border-radius:12px">' + iniciales(x.c.nombre) + '</span><div style="flex:1;min-width:0"><b>' + esc(x.c.nombre) + '</b><span class="muted" style="font-size:12.5px">' + esc(x.c.rubro) + (x.c.descuento ? ' · ' + x.c.descuento + '% desc.' : '') + '</span>' + (x.c.ml ? '<span class="ml-st on">Mercado Libre conectado</span>' : '<span class="ml-st">Sin conectar a Mercado Libre</span>') + '</div>' + (rj ? '<span class="reddot" title="' + rj + ' para retirar"></span>' : '') + '</div>' +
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
      var uu = $('#c-u', m).value.trim().toLowerCase(); if (usuarioTomado(uu, nuevo ? null : c)) { toast('El usuario «' + esc(uu) + '» ya lo usa otra cuenta. Elegí otro.'); $('#c-u', m).focus(); return; }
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
      '<div class="page-head"><div class="ficha-head"><span class="avatar" style="background:var(--ink)">' + iniciales(c.nombre) + '</span><div><h1>' + esc(c.nombre) + (rj ? ' <span class="reddot"></span>' : '') + '</h1><p class="muted" style="margin:2px 0 0">' + esc(c.rubro) + ' · ' + esc(c.contacto) + ' · ' + esc(c.tel) + ' · ' + esc(c.direccion) + '</p><p class="muted" style="margin:2px 0 0;font-size:13px">Usuario: <b>' + esc(c.usuario) + '</b> · ' + (c.descuento ? c.descuento + '% de descuento sobre la tarifa' : 'Tarifa de lista') + ' · ' + esc(c.alta || '') + '</p><p style="margin:4px 0 0">' + (c.ml ? '<span class="ml-st on" style="display:inline">Mercado Libre conectado · cuenta ' + esc(c.ml.cuenta) + ': sus ventas Flex llegan solas</span>' : '<span class="ml-st" style="display:inline">Sin conectar a Mercado Libre: carga sus envíos escaneando</span>') + '</p></div></div>' +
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
    shell('cadetes', head('Cadetes', 'Qué tiene cada uno hoy, cuántas entregas cerró y cuánto se le debe.', '<button class="btn" id="k-pago">' + ic('wallet') + 'Registrar pago</button><button class="btn btn-pri" id="k-new">' + ic('plus') + 'Nuevo cadete</button>') +
      '<div class="card mb"><div class="filters">' + rangoUI(KF, 'kf') + '</div><div class="sumbar"><span>Pago por entrega: <b>' + money(DB.config.pagoPorEntrega) + '</b></span><span class="muted">Se cambia en Ajustes</span></div></div>' +
      '<div class="list-cards">' + activos().map(function (k) {
        var cu = cuentaCadete(k.id, r);
        var pend = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && (p.estado === 'en_camino' || p.estado === 'en_deposito'); }).length;
        var entHoy = DB.pedidos.filter(function (p) { return p.cerradoPor === k.id && p.estado === 'entregado' && p.entregadoEn >= h; }).length;
        var zonas = DB.zonas.filter(function (z) { return z.cadeteId === k.id; }).map(function (z) { return z.nombre; }).join(', ');
        return '<a class="card ccard" href="#/cadete/' + k.id + '"><div class="top"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div style="flex:1;min-width:0"><b>' + esc(k.nombre) + '</b><span class="muted" style="font-size:12.5px">' + esc(zonas || 'Sin zona fija') + '</span></div></div>' +
          '<div class="stats" style="grid-template-columns:repeat(4,1fr)"><div><span>Hoy</span><b>' + entHoy + '/' + (entHoy + pend) + '</b></div><div><span>Entregas</span><b>' + num(cu.entregas) + '</b></div><div><span>Ganado</span><b>' + money(cu.ganado) + '</b></div><div><span>Se le debe</span><b class="' + (cu.saldo > 0 ? 'saldo-neg' : 'saldo-ok') + '">' + money(Math.max(0, cu.saldo)) + '</b></div></div></a>';
      }).join('') + '<button type="button" class="card ccard add" id="k-new2"><div>' + ic('plus') + '<div><b>Agregar cadete</b></div><span style="font-size:12.5px">Con su usuario y contraseña</span></div></button></div>');
    bindRango(KF, 'kf', vCadetes);
    $('#k-pago').onclick = function () { formMovimiento('pago'); };
    $('#k-new').onclick = $('#k-new2').onclick = function () { formCadete(); };
  }
  function vCadete(id) {
    var k = cad(id); if (!k) { location.hash = '#/cadetes'; return; }
    var r = rango(KF), cu = cuentaCadete(id, r);
    var list = DB.pedidos.filter(function (p) { return (p.cadeteId === id || p.cerradoPor === id) && p.fecha >= r[0] && p.fecha < r[1]; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var pagos = DB.movimientos.filter(function (m) { return m.tipo === 'pago' && m.cadeteId === id; }).slice().reverse();
    var efect = cu.entregas + cu.noEnt ? Math.round(cu.entregas / (cu.entregas + cu.noEnt) * 100) : 100;
    shell('cadetes', '<a href="#/cadetes" class="btn btn-sm btn-ghost" style="margin-bottom:10px">← Cadetes</a>' +
      '<div class="page-head"><div class="ficha-head"><span class="avatar" style="background:' + k.color + '">' + iniciales(k.nombre) + '</span><div><h1>' + esc(k.nombre) + '</h1><p class="muted" style="margin:2px 0 0">' + esc(k.vehiculo) + ' · ' + esc(k.tel) + ' · usuario <b>' + esc(k.usuario) + '</b></p></div></div>' +
      '<div class="actions"><button class="btn btn-danger" id="k-del">' + ic('trash') + 'Eliminar</button><button class="btn" id="k-edit">' + ic('edit') + 'Editar datos y acceso</button><button class="btn btn-pri" id="k-pago">' + ic('wallet') + 'Registrar pago</button></div></div>' +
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
    $('#k-edit').onclick = function () { formCadete(k); };
    $('#k-del').onclick = function () { bajaCadete(k); };
  }

  /* ---------- Alta, edición y baja de cadetes ---------- */
  var COLORES_CAD = ['#2F5D8C', '#2F7D62', '#6B5B95', '#B7791F', '#8E4A5B', '#4A6670', '#7A6A4F', '#3E4C7A', '#5B7A3A'];
  function usuarioTomado(u, obj) {
    if (DB.config.admin.usuario === u && obj !== DB.config.admin) return true;
    return DB.operadores.concat(activos(), DB.comercios).some(function (x) { return x !== obj && x.usuario === u; });
  }
  function campoAcceso(pref, u, k, ayuda) {
    return '<div class="acc-box"><div class="acc-t">' + ic('user') + 'Cuenta para entrar al sistema</div><div class="row2"><div class="field"><label for="' + pref + '-u">Usuario</label><input class="input mono" id="' + pref + '-u" required autocapitalize="none" autocomplete="off" value="' + esc(u) + '"></div>' +
      '<div class="field"><label for="' + pref + '-k">Contraseña</label><div class="pw"><input class="input" id="' + pref + '-k" required autocomplete="off" value="' + esc(k) + '"><button type="button" class="btn btn-sm" id="' + pref + '-gen">Generar</button></div></div></div>' +
      (ayuda ? '<p class="muted" style="font-size:12.5px;margin:-4px 0 0">' + ayuda + '</p>' : '') + '</div>';
  }
  function bindAcceso(m, pref, nombreSel, nuevo) {
    var tocado = !nuevo;
    $('#' + pref + '-gen', m).onclick = function () { $('#' + pref + '-k', m).value = genClave(); };
    $('#' + pref + '-u', m).oninput = function () { tocado = true; };
    if (nombreSel) $(nombreSel, m).addEventListener('input', function () { if (!tocado) $('#' + pref + '-u', m).value = slug(this.value.split(' ')[0]); });
  }
  function leerAcceso(m, pref, obj) {
    var u = slug($('#' + pref + '-u', m).value) || $('#' + pref + '-u', m).value.trim().toLowerCase();
    if (usuarioTomado(u, obj)) { toast('El usuario «' + esc(u) + '» ya lo usa otra cuenta. Elegí otro.'); $('#' + pref + '-u', m).focus(); return null; }
    return { usuario: u, clave: $('#' + pref + '-k', m).value };
  }
  function formCadete(k, onDone) {
    var nuevo = !k; k = k || { nombre: '', tel: '', vehiculo: '', usuario: '', clave: genClave(), color: COLORES_CAD[DB.cadetes.length % COLORES_CAD.length] };
    var color = k.color;
    var m = modal(nuevo ? 'Nuevo cadete' : 'Editar ' + esc(k.nombre), '<form id="fk2"><div class="row2"><div class="field"><label for="k-n">Nombre y apellido</label><input class="input" id="k-n" required autocomplete="off" value="' + esc(k.nombre) + '"></div>' +
      '<div class="field"><label for="k-t">Celular</label><input class="input" id="k-t" type="tel" inputmode="tel" placeholder="351 555-1234" value="' + esc(k.tel) + '"></div></div>' +
      '<div class="field"><label for="k-v">Vehículo</label><input class="input" id="k-v" placeholder="Ej.: Moto Honda Wave" value="' + esc(k.vehiculo) + '"></div>' +
      campoAcceso('k', k.usuario, k.clave, 'Con este usuario entra desde el celular y ve solo los pedidos que le confirmás.') +
      '<div class="field" style="margin:14px 0 0"><label>Color en el mapa</label><div class="swatches">' + COLORES_CAD.map(function (c) { return '<button type="button" class="sw' + (c === color ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '" aria-label="Elegir color"></button>'; }).join('') + '</div></div></form>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="k-ok">' + (nuevo ? ic('plus') + 'Crear cadete' : 'Guardar') + '</button>');
    bindAcceso(m, 'k', '#k-n', nuevo);
    $$('.sw', m).forEach(function (b) { b.onclick = function () { color = b.dataset.c; $$('.sw', m).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $('#k-ok', m).onclick = function () {
      if (!$('#fk2', m).reportValidity()) return;
      var acc = leerAcceso(m, 'k', nuevo ? null : k); if (!acc) return;
      var o = { nombre: $('#k-n', m).value.trim(), tel: $('#k-t', m).value.trim(), vehiculo: $('#k-v', m).value.trim(), usuario: acc.usuario, clave: acc.clave, color: color };
      if (nuevo) { o.id = 'c' + Date.now(); o.activo = true; DB.cadetes.push(o); } else Object.assign(k, o);
      save(); closeModal(); if (onDone) onDone(o); else render();
      toast(nuevo ? 'Cadete <b>' + esc(o.nombre) + '</b> creado. Entra con el usuario <b>' + esc(o.usuario) + '</b>.' : 'Cambios guardados');
    };
  }
  function bajaCadete(k) {
    var abiertos = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && abierto(p); });
    var zs = DB.zonas.filter(function (z) { return z.cadeteId === k.id; });
    confirmar('Se da de baja a <b>' + esc(k.nombre) + '</b> y su usuario deja de funcionar.' +
      (abiertos.length ? ' Sus <b>' + abiertos.length + ' pedidos en curso</b> vuelven al mapa como «Por confirmar» para que se los des a otro.' : '') +
      (zs.length ? (zs.length > 1 ? ' Las zonas ' : ' La zona ') + zs.map(function (z) { return '<b>' + esc(z.nombre) + '</b>'; }).join(', ') + (zs.length > 1 ? ' quedan' : ' queda') + ' sin cadete.' : '') +
      ' Las entregas que ya hizo y lo que se le debe quedan en el historial.', 'Eliminar cadete', function () {
        var snap = abiertos.map(function (p) { return JSON.stringify(p); });
        k.activo = false;
        abiertos.forEach(function (p) { p.cadeteId = null; p.confirmado = false; p.log = p.log || []; p.log.push({ t: Date.now(), txt: 'Se le sacó a ' + k.nombre + ' (cadete dado de baja)' }); });
        zs.forEach(function (z) { z.cadeteId = null; });
        save();
        if (/^#\/cadete\//.test(location.hash)) location.hash = '#/cadetes'; else render();
        toast('<b>' + esc(k.nombre) + '</b> eliminado', { action: 'Deshacer', ms: 7000, onAction: function () { k.activo = true; zs.forEach(function (z) { z.cadeteId = k.id; }); restaurar(snap); } });
      });
  }

  /* ---------- Usuarios y accesos ---------- */
  var PERM = { asignar: 'Asignar y confirmar pedidos', pedidos: 'Ver y editar pedidos', consulta: 'Consulta de paquetes', comercios: 'Comercios', finanzas: 'Pagos y cobros', zonas: 'Editar zonas', exportar: 'Exportar a Excel', usuarios: 'Crear usuarios' };
  var UF = { rol: '' };
  function cuentas() {
    var a = [{ tipo: 'admin', ref: DB.config.admin, nombre: DB.config.admin.nombre, rol: 'Administración', det: 'Acceso total' }];
    DB.operadores.forEach(function (o) { a.push({ tipo: 'oficina', ref: o, nombre: o.nombre, rol: o.rol || 'Oficina', det: (o.permisos || []).length + ' permisos' }); });
    activos().forEach(function (k) { a.push({ tipo: 'cadete', ref: k, nombre: k.nombre, rol: 'Cadete', det: k.vehiculo || '' }); });
    DB.comercios.forEach(function (c) { a.push({ tipo: 'comercio', ref: c, nombre: c.nombre, rol: 'Comercio', det: c.rubro || '' }); });
    return a;
  }
  function vUsuarios() {
    var all = cuentas();
    var es = function (x, t) { return !t || x.tipo === t || (t === 'oficina' && x.tipo === 'admin'); };
    var list = all.filter(function (x) { return es(x, UF.rol); });
    shell('usuarios', head('Usuarios y accesos', 'Quién entra al sistema, con qué usuario y qué puede hacer.', '<button class="btn btn-pri" id="u-new">' + ic('plus') + 'Nuevo usuario</button>') +
      '<div class="card"><div class="card-h"><div class="seg seg-inline">' + [['', 'Todos'], ['oficina', 'Oficina'], ['cadete', 'Cadetes'], ['comercio', 'Comercios']].map(function (t) { return '<button data-ur="' + t[0] + '" class="' + (UF.rol === t[0] ? 'on' : '') + '">' + t[1] + ' <b>' + all.filter(function (x) { return es(x, t[0]); }).length + '</b></button>'; }).join('') + '</div></div>' +
      '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Nombre</th><th>Rol</th><th>Usuario</th><th>Contraseña</th><th>Estado</th><th></th></tr></thead><tbody>' +
      list.map(function (x, i) {
        var off = x.tipo === 'comercio' && x.ref.acceso === false;
        return '<tr><td data-l="Nombre"><div class="u-n"><span class="avatar sm" style="background:' + (x.tipo === 'cadete' ? x.ref.color : x.tipo === 'comercio' ? '#64748B' : 'var(--ink)') + '">' + iniciales(x.nombre) + '</span><div><b>' + esc(x.nombre) + '</b><span class="sub">' + esc(x.det) + '</span></div></div></td>' +
          '<td data-l="Rol"><span class="rol rol-' + x.tipo + '">' + esc(x.rol) + '</span></td><td data-l="Usuario" class="mono">' + esc(x.ref.usuario) + '</td>' +
          '<td data-l="Contraseña"><span class="pwv mono" data-pw="' + i + '">•••••••</span> <button class="icon-btn" data-ver="' + i + '" aria-label="Mostrar contraseña" title="Mostrar">' + ic('eye') + '</button></td>' +
          '<td data-l="Estado">' + (off ? '<span class="est est-no_entregado">Sin acceso</span>' : '<span class="est est-entregado">Activo</span>') + '</td>' +
          '<td class="nolab r" style="white-space:nowrap"><button class="btn btn-sm" data-ued="' + i + '">' + ic('edit') + 'Editar</button>' +
          (x.tipo === 'admin' ? '' : off ? ' <button class="btn btn-sm" data-uon="' + i + '">Dar acceso</button>' : ' <button class="icon-btn" data-udel="' + i + '" aria-label="' + (x.tipo === 'comercio' ? 'Quitar acceso' : 'Eliminar') + '" title="' + (x.tipo === 'comercio' ? 'Quitar acceso' : 'Eliminar') + '">' + ic('trash') + '</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>');
    $$('[data-ur]').forEach(function (b) { b.onclick = function () { UF.rol = b.dataset.ur; vUsuarios(); }; });
    $$('[data-ver]').forEach(function (b) { b.onclick = function () { var sp = $('[data-pw="' + b.dataset.ver + '"]'), x = list[+b.dataset.ver]; sp.textContent = sp.textContent.indexOf('•') === 0 ? x.ref.clave : '•••••••'; }; });
    $$('[data-ued]').forEach(function (b) { b.onclick = function () { var x = list[+b.dataset.ued]; if (x.tipo === 'admin') formAdmin(); else if (x.tipo === 'oficina') formOperador(x.ref); else if (x.tipo === 'cadete') formCadete(x.ref); else formComercio(x.ref); }; });
    $$('[data-uon]').forEach(function (b) { b.onclick = function () { var x = list[+b.dataset.uon]; delete x.ref.acceso; save(); vUsuarios(); toast('<b>' + esc(x.nombre) + '</b> puede volver a entrar'); }; });
    $$('[data-udel]').forEach(function (b) {
      b.onclick = function () {
        var x = list[+b.dataset.udel];
        if (x.tipo === 'cadete') return bajaCadete(x.ref);
        if (x.tipo === 'comercio') return confirmar('<b>' + esc(x.nombre) + '</b> ya no va a poder entrar a escanear. Sus envíos y su cuenta corriente se conservan.', 'Quitar acceso', function () { x.ref.acceso = false; save(); vUsuarios(); toast('Acceso quitado', { action: 'Deshacer', onAction: function () { delete x.ref.acceso; save(); render(); } }); });
        confirmar('Se elimina el usuario <b>' + esc(x.ref.usuario) + '</b> de ' + esc(x.nombre) + '.', 'Eliminar usuario', function () {
          var i = DB.operadores.indexOf(x.ref); DB.operadores.splice(i, 1); save(); vUsuarios();
          toast('Usuario eliminado', { action: 'Deshacer', onAction: function () { DB.operadores.splice(i, 0, x.ref); save(); render(); } });
        });
      };
    });
    $('#u-new').onclick = nuevoUsuario;
  }
  function nuevoUsuario() {
    var m = modal('Nuevo usuario', '<p class="muted" style="margin-top:0">¿Qué tipo de cuenta querés crear?</p><div class="rolpick">' +
      '<button type="button" data-t="oficina">' + ic('cog') + '<b>Oficina</b><span>Alguien que te ayuda a asignar y controlar pedidos.</span></button>' +
      '<button type="button" data-t="cadete">' + ic('bike') + '<b>Cadete</b><span>Entra desde el celular y ve sus pedidos.</span></button>' +
      '<button type="button" data-t="comercio">' + ic('store') + '<b>Comercio</b><span>Escanea sus paquetes y ve su cuenta.</span></button></div>');
    $$('[data-t]', m).forEach(function (b) { b.onclick = function () { var t = b.dataset.t; if (t === 'oficina') formOperador(); else if (t === 'cadete') formCadete(); else formComercio(); }; });
  }
  function formOperador(o) {
    var nuevo = !o; o = o || { nombre: '', rol: 'Operador/a de oficina', usuario: '', clave: genClave(), permisos: ['asignar', 'pedidos', 'consulta'] };
    var m = modal(nuevo ? 'Nuevo usuario de oficina' : 'Editar ' + esc(o.nombre), '<form id="fo"><div class="row2"><div class="field"><label for="o-n">Nombre y apellido</label><input class="input" id="o-n" required autocomplete="off" value="' + esc(o.nombre) + '"></div>' +
      '<div class="field"><label for="o-r">Puesto</label><input class="input" id="o-r" value="' + esc(o.rol) + '"></div></div>' + campoAcceso('o', o.usuario, o.clave) +
      '<div class="field" style="margin:14px 0 0"><label>Qué puede hacer</label><div class="perm">' + Object.keys(PERM).map(function (p) { return '<label><input type="checkbox" value="' + p + '"' + ((o.permisos || []).indexOf(p) >= 0 ? ' checked' : '') + '>' + PERM[p] + '</label>'; }).join('') + '</div></div></form>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="o-ok">' + (nuevo ? ic('plus') + 'Crear usuario' : 'Guardar') + '</button>');
    bindAcceso(m, 'o', '#o-n', nuevo);
    $('#o-ok', m).onclick = function () {
      if (!$('#fo', m).reportValidity()) return;
      var acc = leerAcceso(m, 'o', nuevo ? null : o); if (!acc) return;
      var d = { nombre: $('#o-n', m).value.trim(), rol: $('#o-r', m).value.trim() || 'Oficina', usuario: acc.usuario, clave: acc.clave, permisos: $$('.perm input:checked', m).map(function (x) { return x.value; }) };
      if (nuevo) { d.id = 'u' + Date.now(); DB.operadores.push(d); } else Object.assign(o, d);
      save(); closeModal(); render(); toast(nuevo ? 'Usuario <b>' + esc(d.usuario) + '</b> creado' : 'Cambios guardados');
    };
  }
  function formAdmin() {
    var a = DB.config.admin;
    var m = modal('Acceso de administración', '<form id="fa"><div class="field"><label for="a-n">Nombre</label><input class="input" id="a-n" required value="' + esc(a.nombre) + '"></div>' + campoAcceso('ad', a.usuario, a.clave, 'Es la cuenta principal: ve y puede cambiar todo.') + '</form>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-pri" id="a-ok">Guardar</button>');
    bindAcceso(m, 'ad', null, false);
    $('#a-ok', m).onclick = function () {
      if (!$('#fa', m).reportValidity()) return;
      var acc = leerAcceso(m, 'ad', a); if (!acc) return;
      a.nombre = $('#a-n', m).value.trim(); a.usuario = acc.usuario; a.clave = acc.clave; save(); closeModal(); render(); toast('Acceso actualizado');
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
      '<div class="section-t">A pagar a cadetes</div>' + DB.cadetes.filter(function (k) { return k.activo !== false || cuentaCadete(k.id).saldo > 0; }).map(function (k) { var s = cuentaCadete(k.id).saldo; return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line2)"><a href="#/cadete/' + k.id + '">' + cadTag(k.id) + '</a><b>' + money(Math.max(0, s)) + '</b></div>'; }).join('') + '</div></div></div>');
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
      '<p class="muted" style="font-size:13px">El precio por envío se define por zona (en <a href="#/zonas">Zonas</a>) y cada comercio puede tener un descuento propio.</p>' +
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
    var k = cad(sesion.id); if (!k || k.activo === false) return logout();
    var h = hoy0();
    var pend = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && p.confirmado && abierto(p); }).sort(function (a, b) { var o = { en_camino: 0, en_deposito: 1, escaneado: 2 }; return o[a.estado] - o[b.estado] || a.fecha - b.fecha; });
    var entHoy = DB.pedidos.filter(function (p) { return p.cerradoPor === k.id && (p.entregadoEn >= h || p.noEntregadoEn >= h); }).sort(function (a, b) { return (b.entregadoEn || b.noEntregadoEn) - (a.entregadoEn || a.noEntregadoEn); });
    var mes = rango({ rango: 'mes' }), cu = cuentaCadete(k.id, mes), cuAll = cuentaCadete(k.id);
    var body;
    if (CT.tab === 'pend') {
      var aRet = pend.filter(function (p) { return p.estado === 'escaneado'; }), enDep = pend.filter(function (p) { return p.estado === 'en_deposito'; }), enCal = pend.filter(function (p) { return p.estado === 'en_camino'; });
      var porCom = {}, ordCom = []; aRet.forEach(function (p) { if (!porCom[p.comercioId]) { porCom[p.comercioId] = []; ordCom.push(p.comercioId); } porCom[p.comercioId].push(p); });
      var linea = function (p) { return '<li><span class="id">' + p.id + '</span><span>' + esc(p.dest.nombre) + ' · ' + esc(p.dest.barrio) + '</span></li>'; };
      body = !pend.length ? '<div class="card"><div class="empty">' + ic('check') + '<div><b>¡No te queda nada!</b><br>Cuando la oficina te confirme pedidos, aparecen acá.</div></div></div>' :
        (aRet.length ? '<div class="msec"><span class="n">1</span>Retirar en comercios<b>' + aRet.length + '</b></div>' + ordCom.map(function (cid) {
          var c = com(cid), ps = porCom[cid];
          return '<div class="card rcard"><div class="rc-h"><span class="reddot"></span><div class="rc-t"><b>' + esc(c.nombre) + '</b><small>' + esc(c.direccion) + '</small></div><a class="btn btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + c.lat + ',' + c.lng + '">' + ic('pin') + 'Ir</a></div><ul class="rc-l">' + ps.map(linea).join('') + '</ul>' +
            (c.ml ? '<p class="rc-n">Si los escaneás con la app <b>Mercado Envíos Flex</b>, se marcan retirados solos. Si no, tocá el botón.</p>' : '') +
            '<button class="btn btn-pri btn-block btn-lg" data-ret="' + cid + '">' + ic('check') + 'Retiré ' + (ps.length > 1 ? 'los ' + ps.length + ' paquetes' : 'el paquete') + '</button></div>';
        }).join('') : '') +
        (enDep.length ? '<div class="msec"><span class="n">2</span>En el depósito<b>' + enDep.length + '</b></div><div class="card rcard"><ul class="rc-l">' + enDep.map(linea).join('') + '</ul><button class="btn btn-pri btn-block btn-lg" id="salgo">' + ic('truck') + 'Salgo a repartir con ' + (enDep.length > 1 ? 'los ' + enDep.length : 'el paquete') + '</button></div>' : '') +
        (enCal.length ? '<div class="msec"><span class="n">3</span>Para entregar<b>' + enCal.length + '</b></div>' + enCal.map(function (p) { return cardPedido(p, true); }).join('') : '');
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
          if (p.cadeteId !== k.id || !p.confirmado) return toast('El ' + p.id + ' no está confirmado para vos.');
          detallePedido(p.id);
        });
        CT.tab = b.dataset.tab; vCadeteApp(); window.scrollTo(0, 0);
      };
    });
    bindCards(k);
    $$('[data-ret]').forEach(function (b) {
      b.onclick = function () {
        var list = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && p.confirmado && p.estado === 'escaneado' && p.comercioId === b.dataset.ret; });
        var snap = list.map(function (p) { return JSON.stringify(p); });
        list.forEach(function (p) { cambiarEstado(p, 'en_deposito', k.id); }); save(); vCadeteApp();
        toast('Retiraste ' + list.length + ' paquete' + (list.length > 1 ? 's' : '') + ' de <b>' + esc(com(b.dataset.ret).nombre) + '</b>. Llevalos al depósito.', { action: 'Deshacer', onAction: function () { restaurar(snap); } });
      };
    });
    if ($('#salgo')) $('#salgo').onclick = function () {
      var list = DB.pedidos.filter(function (p) { return p.cadeteId === k.id && p.confirmado && p.estado === 'en_deposito'; });
      var snap = list.map(function (p) { return JSON.stringify(p); });
      list.forEach(function (p) { cambiarEstado(p, 'en_camino', k.id); }); save(); vCadeteApp();
      toast('¡A repartir! ' + list.length + ' paquete' + (list.length > 1 ? 's' : '') + ' en la calle.', { action: 'Deshacer', onAction: function () { restaurar(snap); } });
    };
  }
  function cardPedido(p, acciones) {
    var c = com(p.comercioId), tel = p.dest.tel.replace(/\D/g, '');
    return '<div class="card pcard' + (acciones ? '' : ' done') + '" data-pc="' + p.id + '"><div class="ph"><span class="id">' + p.id + '</span>' + estTag(p.estado) + '</div>' +
      '<h4>' + esc(p.dest.nombre) + '</h4><div class="addr">' + esc(p.dest.direccion) + ' · <b>' + esc(p.dest.barrio) + '</b></div>' +
      '<div class="meta"><span>' + esc(c ? c.nombre : '') + '</span><span>Venta ' + p.ventaML.slice(-6) + '</span>' + (p.bultos > 1 ? '<span><b>' + p.bultos + ' bultos</b></span>' : '') + (p.entregadoEn ? '<span>Entregado ' + ftime(p.entregadoEn) + '</span>' : '') + (p.noEntregadoEn ? '<span>' + esc(p.motivo) + '</span>' : '') + '</div>' +
      (acciones && p.estado === 'escaneado' ? '<div class="retirar"><span class="reddot"></span><span>Primero retiralo en <b>' + esc(c ? c.nombre : '') + '</b> · ' + esc(c ? c.direccion : '') + '</span></div>' : '') +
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
      body = (last ? '<div class="card mb"><div class="ok-screen"><div class="big">' + ic('check') + '</div><h3>Envío ' + last.id + ' cargado</h3><p class="muted">Ya le aparece a Blittz en el mapa para pasar a retirarlo.<br>Zona ' + esc(zon(last.zonaId).nombre) + '.</p><div class="qr-box" style="display:inline-block;margin-top:6px"><div class="qr">' + qrSvg(qrTexto(last)) + '</div></div><div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap"><button class="btn" id="ok-print">' + ic('print') + 'Imprimir etiqueta</button><button class="btn btn-pri" id="ok-otro">Cargar otro</button></div></div></div>' : '') +
        (c.ml ? '<div class="card mb ml-card on"><div class="ml-h"><span class="ml-logo">' + ic('check') + '</span><div><b>Mercado Libre conectado</b><small>Cuenta ' + esc(c.ml.cuenta) + '. Cada venta con Flex le llega sola a Blittz, no hace falta escanear.</small></div></div><div class="ml-b"><button class="btn btn-block" id="ml-sim">' + ic('plus') + 'Simular una venta nueva (demo)</button><button class="btn btn-ghost btn-sm" id="ml-off">Desconectar</button></div></div>'
          : '<div class="card mb ml-card"><div class="ml-h"><span class="ml-logo">ML</span><div><b>Conectá tu cuenta de Mercado Libre</b><small>Así cada venta con Flex le llega sola a Blittz y no tenés que escanear nada.</small></div></div><button class="btn btn-ml btn-block btn-lg" id="ml-on" style="margin-top:12px">Conectar con Mercado Libre</button></div>') +
        '<div class="card mb"><div class="card-b" style="text-align:center;padding:26px 18px"><div class="scan-ico">' + ic('scan') + '</div><h3 style="font-size:18px">' + (c.ml ? '¿No apareció alguno? Escaneá la etiqueta' : 'Escaneá la etiqueta de Mercado Libre') + '</h3><p class="muted" style="margin:6px 0 16px">Apenas lo escaneás, a Blittz le aparece en el mapa con el nombre de tu comercio para pasar a retirarlo.</p>' +
        '<button class="btn btn-volt btn-lg btn-block" id="sc-cam">' + ic('scan') + 'Abrir cámara</button><button class="btn btn-lg btn-block" style="margin-top:8px" id="sc-man">Cargar a mano</button><button class="btn btn-ghost btn-block" style="margin-top:4px" id="sc-sim">Simular un escaneo (demo)</button></div></div>' +
        '<div class="card"><div class="card-h"><h3>Envíos de hoy</h3><span class="muted">' + hoyN.length + '</span></div>' + (hoyN.length ? hoyN.slice(0, 12).map(function (p) { return '<div class="retiro" data-p="' + p.id + '" style="cursor:pointer">' + (p.estado === 'escaneado' ? '<span class="reddot"></span>' : '') + '<div class="r-info"><b>' + p.id + '</b> ' + mlTag(p) + ' · ' + esc(p.dest.nombre) + '<div class="r-sub">' + ftime(p.fecha) + ' · ' + esc(p.dest.barrio) + '</div></div>' + estTag(p.estado) + '</div>'; }).join('') : '<div class="empty">Todavía no cargaste envíos hoy.</div>') + '</div>';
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
      if ($('#ml-on')) $('#ml-on').onclick = function () { conectarML(c); };
      if ($('#ml-sim')) $('#ml-sim').onclick = function () { var p = pedidoML(c); save(); MT.last = null; vComercioApp(); toast('Entró una venta Flex: <b>' + p.id + '</b> para ' + esc(p.dest.nombre) + '. Ya le aparece a Blittz en el mapa.'); };
      if ($('#ml-off')) $('#ml-off').onclick = function () { confirmar('Si desconectás, las ventas nuevas ya no le llegan solas a Blittz y vas a tener que escanearlas.', 'Desconectar', function () { delete c.ml; save(); vComercioApp(); toast('Mercado Libre desconectado'); }); };
      $('#sc-sim').onclick = function () { formPedido(datosAzar(), c.id, cargado); };
      if ($('#ok-print')) $('#ok-print').onclick = function () { imprimirEtiqueta([ped(MT.last)]); };
      if ($('#ok-otro')) $('#ok-otro').onclick = function () { MT.last = null; vComercioApp(); };
    }
    if ($('#me-q')) { var t; $('#me-q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { MT.q = v; vComercioApp(); var i = $('#me-q'); i.focus(); i.setSelectionRange(v.length, v.length); }, 250); }; }
  }

  function pedidoML(cm) {
    var d = datosAzar(), x = BARRIOS().filter(function (y) { return y.b === d.barrio; })[0], z = x.z, unit = B.costoUnit(DB, cm, z), pt = B.puntoEnZona(z, Math.random), t = Date.now(), bultos = Math.random() < .2 ? 2 : 1;
    DB.seq++;
    var p = { id: 'BL-' + DB.seq, ventaML: d.venta, comercioId: cm.id, fecha: t, escaneadoEn: t, origen: 'ml',
      dest: { nombre: d.nombre, tel: d.tel, direccion: d.dir, barrio: d.barrio, notas: '', lat: pt[0], lng: pt[1] },
      zonaId: z.id, cadeteId: z.cadeteId, bultos: bultos, costoUnit: unit, total: unit * bultos, estado: 'escaneado', visto: false, confirmado: false, log: [] };
    DB.pedidos.push(p); return p;
  }
  function conectarML(c) {
    var m = modal('Conectar con Mercado Libre',
      '<ol class="ml-pasos"><li>Te llevamos a Mercado Libre y entrás con tu cuenta, en la página de ellos: <b>Blittz nunca ve tu contraseña</b>.</li><li>Autorizás a Blittz a ver tus ventas con envío Flex.</li><li>Listo: cada venta Flex le aparece sola a Blittz en el mapa para pasar a retirarla.</li></ol>' +
      '<div class="ml-perm"><b>Blittz va a poder ver</b><ul><li>' + ic('check') + 'Tus ventas con envío Flex</li><li>' + ic('check') + 'Destinatario, teléfono y dirección de entrega</li><li>' + ic('check') + 'El estado de cada envío (retirado, entregado)</li></ul><small>No puede cobrar, publicar ni cambiar nada de tu cuenta. Podés desconectarla cuando quieras.</small></div>' +
      '<p class="muted" style="font-size:12.5px;margin:12px 0 0">En esta demo la conexión es simulada.</p>',
      '<button class="btn" data-close>Cancelar</button><button class="btn btn-ml" id="ml-ok">Ir a Mercado Libre y autorizar</button>');
    $('#ml-ok', m).onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Conectando…';
      setTimeout(function () {
        c.ml = { cuenta: c.nombre.toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 14), desde: Date.now() };
        var n = 2; for (var i = 0; i < n; i++) pedidoML(c);
        save(); closeModal(); MT.last = null; vComercioApp(); window.scrollTo(0, 0);
        toast('¡Listo! Tu cuenta de Mercado Libre quedó conectada. Trajimos ' + n + ' ventas Flex pendientes de despacho.');
      }, 1100);
    };
  }

  /* ================= Router ================= */
  function render(soft) {
    if (soft && $('#modal')) { // refresca la vista de fondo sin cerrar el modal
      var m = $('#modal'); m.remove(); route(); document.body.appendChild(m); return;
    }
    route();
  }
  function route() {
    mlSeed();
    if (!sesion) return vLogin();
    if (sesion.rol === 'cadete') return vCadeteApp();
    if (sesion.rol === 'comercio') return vComercioApp();
    if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/mapa');
    var h = location.hash.replace('#/', '').split('/');
    if (map && !(h[0] === 'mapa' && $('#ds-side')) && !(h[0] === 'zonas' && $('#zlist'))) { map.remove(); map = null; capas = null; dsCapas = null; }
    switch (h[0]) {
      case 'pedidos': return vPedidos();
      case 'mapa': return map ? dibujarDespacho() : vDespacho();
      case 'zonas': return map ? dibujarMapa() : vMapa();
      case 'inicio': return vInicio();
      case 'usuarios': return vUsuarios();
      case 'consulta': return vConsulta();
      case 'comercios': return vComercios();
      case 'comercio': return vComercio(h[1]);
      case 'cadetes': return vCadetes();
      case 'cadete': return vCadete(h[1]);
      case 'finanzas': return vFinanzas();
      case 'exportar': return vExportar();
      case 'ajustes': return vAjustes();
      default: history.replaceState(null, '', '#/mapa'); return vDespacho();
    }
  }
  window.addEventListener('hashchange', function () { closeModal(); if (map) { map.remove(); map = null; capas = null; dsCapas = null; } route(); window.scrollTo(0, 0); });
  render();
})();
