(function () {
  'use strict';
  var nav = document.getElementById('nav');
  var onScroll = function () { nav.classList.toggle('sc', window.scrollY > 20); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var hb = document.getElementById('hb'), mnav = document.getElementById('mnav');
  var cerrar = function () { hb.setAttribute('aria-expanded', 'false'); mnav.hidden = true; };
  hb.addEventListener('click', function () { var open = hb.getAttribute('aria-expanded') === 'true'; hb.setAttribute('aria-expanded', String(!open)); mnav.hidden = open; nav.classList.add('sc'); });
  mnav.addEventListener('click', function (e) { if (e.target.tagName === 'A') cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) { cerrar(); hb.focus(); } });

  // Aparición al hacer scroll
  var els = document.querySelectorAll('[data-rv]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { var el = en.target, sib = Array.prototype.indexOf.call(el.parentNode.children, el); el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms'; el.classList.add('in'); io.unobserve(el); } });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });

  // Zonas (las mismas del sistema)
  var Z = [
    { n: 'Centro', c: '#3B82F6', b: 'Centro, Observatorio, Paso de los Andes', p: [[-31.4045, -64.2000], [-31.4040, -64.1860], [-31.4060, -64.1720], [-31.4245, -64.1715], [-31.4250, -64.1880], [-31.4240, -64.2005]] },
    { n: 'Nueva Córdoba y Güemes', c: '#A855F7', b: 'Nueva Córdoba, Güemes, Bella Vista', p: [[-31.4240, -64.2055], [-31.4250, -64.1880], [-31.4245, -64.1715], [-31.4470, -64.1700], [-31.4490, -64.1880], [-31.4480, -64.2060]] },
    { n: 'Zona Norte', c: '#10B981', b: 'Alta Córdoba, Cerro de las Rosas, Urca, Villa Cabrera', p: [[-31.4045, -64.2420], [-31.3720, -64.2480], [-31.3580, -64.2050], [-31.3620, -64.1600], [-31.3860, -64.1480], [-31.4060, -64.1720], [-31.4040, -64.1860], [-31.4045, -64.2000]] },
    { n: 'Zona Oeste', c: '#F59E0B', b: 'Alberdi, Alto Alberdi, Villa Páez, Quebrada de las Rosas', p: [[-31.4045, -64.2420], [-31.4045, -64.2000], [-31.4240, -64.2005], [-31.4240, -64.2055], [-31.4480, -64.2060], [-31.4500, -64.2600], [-31.4200, -64.2700]] },
    { n: 'Zona Este', c: '#EC4899', b: 'General Paz, Juniors, San Vicente, Pueyrredón', p: [[-31.3860, -64.1480], [-31.3900, -64.1150], [-31.4300, -64.1100], [-31.4600, -64.1250], [-31.4470, -64.1700], [-31.4245, -64.1715], [-31.4060, -64.1720]] },
    { n: 'Zona Sur', c: '#F97316', b: 'Jardín, Villa El Libertador, Santa Isabel, Inaudi', p: [[-31.4480, -64.2060], [-31.4490, -64.1880], [-31.4470, -64.1700], [-31.4600, -64.1250], [-31.4900, -64.1500], [-31.4950, -64.2100], [-31.4500, -64.2600]] }
  ];
  var all = []; Z.forEach(function (z) { all = all.concat(z.p); });
  var minLat = Math.min.apply(null, all.map(function (p) { return p[0]; })), maxLat = Math.max.apply(null, all.map(function (p) { return p[0]; }));
  var minLng = Math.min.apply(null, all.map(function (p) { return p[1]; })), maxLng = Math.max.apply(null, all.map(function (p) { return p[1]; }));
  function dibujar(svg, W, H, pad, labels) {
    if (!svg) return;
    var k = Math.min((W - 2 * pad) / (maxLng - minLng), (H - 2 * pad) / (maxLat - minLat));
    var ox = (W - (maxLng - minLng) * k) / 2, oy = (H - (maxLat - minLat) * k) / 2;
    var pr = function (p) { return [ox + (p[1] - minLng) * k, oy + (maxLat - p[0]) * k]; };
    var ns = 'http://www.w3.org/2000/svg', html = '';
    Z.forEach(function (z) {
      var pts = z.p.map(pr);
      html += '<polygon class="zpoly" points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="' + z.c + '" fill-opacity=".22" stroke="' + z.c + '" stroke-width="2" stroke-linejoin="round"><title>' + z.n + '</title></polygon>';
    });
    if (labels) Z.forEach(function (z) {
      var pts = z.p.map(pr), cx = 0, cy = 0; pts.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
      var t = z.n.replace('Nueva Córdoba y Güemes', 'N. Córdoba');
      html += '<text x="' + cx.toFixed(1) + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="middle" font-family="Bricolage Grotesque, Inter, sans-serif" font-weight="800" font-size="' + (t.length > 8 ? 13 : 15) + '" fill="#11142A" paint-order="stroke" stroke="#fff" stroke-width="4">' + t + '</text>';
    });
    // puntos de entregas
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var i = 0; i < (labels ? 60 : 26); i++) {
      var z = Z[Math.floor(rnd() * Z.length)], a = z.p[Math.floor(rnd() * z.p.length)], b = z.p[Math.floor(rnd() * z.p.length)], c = z.p[Math.floor(rnd() * z.p.length)];
      var u = rnd(), v = rnd() * (1 - u), w = 1 - u - v;
      var q = pr([a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w]);
      html += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (labels ? 4 : 3) + '" fill="' + z.c + '" stroke="#fff" stroke-width="1.5"/>';
    }
    if (labels) { var s = pr([-31.4201, -64.1888]); html += '<g><circle cx="' + s[0] + '" cy="' + s[1] + '" r="9" fill="#FF3B3B" opacity=".25"><animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".4;0;.4" dur="2s" repeatCount="indefinite"/></circle><circle cx="' + s[0] + '" cy="' + s[1] + '" r="6" fill="#FF3B3B" stroke="#fff" stroke-width="2"/></g>'; }
    svg.innerHTML = html;
  }
  dibujar(document.getElementById('zmap'), 520, 440, 20, true);
  dibujar(document.getElementById('zmap-mini'), 300, 220, 8, false);
  var ul = document.getElementById('zlist');
  if (ul) ul.innerHTML = Z.map(function (z) { return '<li><i style="background:' + z.c + '"></i><div><b>' + z.n + '</b><small>' + z.b + '</small></div></li>'; }).join('');
})();
