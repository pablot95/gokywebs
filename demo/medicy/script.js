const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WSP = '5491123025650';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
if (typeof gsap === 'undefined') document.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
if (typeof ScrollTrigger !== 'undefined') window.addEventListener('load', () => ScrollTrigger.refresh());

const refrescar = () => { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); };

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

const wspHref = msg => `https://wa.me/${WSP}?text=${encodeURIComponent(msg)}`;

function initWspLinks() {
  document.querySelectorAll('a[data-wsp-msg]').forEach(a => { a.href = wspHref(a.dataset.wspMsg); });
}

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

function initWspFloat() {
  const btn = document.getElementById('wsp-float');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 600) btn.classList.add('visible'); else btn.classList.remove('visible');
  }, { passive: true });
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; (document.querySelector('.site-header') || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 961px)');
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
    if (desktopMq.matches) nav.removeAttribute('inert');
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initFiltros() {
  const grilla = document.getElementById('tratGrilla');
  const botones = document.querySelectorAll('.filtro[data-filtro]');
  if (!grilla || !botones.length) return;
  botones.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.filtro;
    botones.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    grilla.classList.toggle('filtrada', f !== 'todos');
    grilla.querySelectorAll('.trat').forEach(card => { card.hidden = f !== 'todos' && card.dataset.foco !== f; });
    revelarNuevos(grilla);
    refrescar();
  }));
}

function initTabs() {
  const lista = document.querySelector('.tabs__lista');
  if (!lista) return;
  const tabs = [...lista.querySelectorAll('[role="tab"]')];
  const activar = (tab, foco) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      panel.hidden = !on;
      if (on && !reduceMotion) {
        panel.classList.remove('entra');
        void panel.offsetWidth;
        panel.classList.add('entra');
      }
    });
    if (foco) tab.focus();
    refrescar();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activar(t, false));
    t.addEventListener('keydown', e => {
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      activar(tabs[j], true);
    });
  });
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_C = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const TURNOS_HORAS = { 'Mañana': ['9:00', '10:00', '11:00', '12:00'], 'Tarde': ['15:00', '16:00', '17:00', '18:00'] };
const DIAS_AGENDA = 21;
const KEY_TURNOS = 'medicy_turnos_demo';

const claveDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const diaLargo = d => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function semilla(texto) {
  let s = 7;
  for (const c of texto) s = (s * 31 + c.charCodeAt(0)) % 1009;
  return s;
}

function leerTurnos() {
  try { return JSON.parse(localStorage.getItem(KEY_TURNOS)) || []; } catch { return []; }
}

function guardarTurnos(lista) {
  try { localStorage.setItem(KEY_TURNOS, JSON.stringify(lista)); } catch { /* sin almacenamiento */ }
}

function rangoAgenda() {
  const ini = new Date();
  ini.setHours(12, 0, 0, 0);
  ini.setDate(ini.getDate() + 1);
  return Array.from({ length: DIAS_AGENDA }, (_, i) => {
    const d = new Date(ini);
    d.setDate(ini.getDate() + i);
    return d;
  });
}

function horasDelDia(d) {
  return d.getDay() === 6 ? { 'Mañana': TURNOS_HORAS['Mañana'] } : TURNOS_HORAS;
}

function estadoHora(clave, hora, turnos) {
  if (turnos.some(t => t.dia === clave && t.hora === hora)) return 'tuya';
  return semilla(clave + hora) % 3 === 0 ? 'ocupada' : 'libre';
}

function infoDia(d, turnos) {
  if (d.getDay() === 0) return { estado: 'cerrado', libres: 0 };
  const clave = claveDia(d);
  if (semilla('c' + clave) % 5 === 0) return { estado: 'completo', libres: 0 };
  const libres = Object.values(horasDelDia(d)).flat().filter(h => estadoHora(clave, h, turnos) === 'libre').length;
  return { estado: libres ? 'libre' : 'completo', libres };
}

function initAgenda() {
  const form = document.getElementById('reserva');
  if (!form) return;
  const grilla = document.getElementById('calGrilla');
  const mes = document.getElementById('calMes');
  const horasBox = document.getElementById('horas');
  const resumen = document.getElementById('resumen');
  const listo = document.getElementById('reservaLista');
  const listoDet = document.getElementById('listoDet');
  const listoWsp = document.getElementById('listoWsp');
  const listoOtro = document.getElementById('listoOtro');
  const nombre = form.elements.nombre;
  const nota = form.elements.nota;
  const primera = form.elements.primera;
  const enviar = form.querySelector('.agenda__enviar');
  const dias = rangoAgenda();
  const porClave = new Map(dias.map(d => [claveDia(d), d]));
  const HORAS_VACIO = '<p class="horas__vacio">Elegí un día y te mostramos los horarios libres.</p>';
  const elegido = n => form.querySelector(`input[name="${n}"]:checked`);

  const marcar = (id, msg) => {
    const p = document.getElementById(id);
    if (p) { p.textContent = msg || ''; p.hidden = !msg; }
    if (id === 'err-nombre') {
      nombre.setAttribute('aria-invalid', msg ? 'true' : 'false');
      nombre.closest('.campo')?.classList.toggle('error', Boolean(msg));
    }
  };

  const pintarMes = () => {
    const meses = [...new Set(dias.map(d => `${d.getMonth()}-${d.getFullYear()}`))].map(k => {
      const [m, a] = k.split('-').map(Number);
      return { m, a };
    });
    mes.textContent = meses.length === 1
      ? `${cap(MESES[meses[0].m])} ${meses[0].a}`
      : `${cap(MESES[meses[0].m])} y ${MESES[meses[meses.length - 1].m]}`;
  };

  const pintarCalendario = () => {
    const turnos = leerTurnos();
    const sel = elegido('dia')?.value;
    const ini = new Date(dias[0]);
    ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
    const fin = new Date(dias[dias.length - 1]);
    fin.setDate(fin.getDate() + ((7 - fin.getDay()) % 7));
    const celdas = [];
    for (const d = new Date(ini); d <= fin; d.setDate(d.getDate() + 1)) {
      const clave = claveDia(d);
      const mesMini = d.getDate() === 1 ? `<span class="cal__mesmini" aria-hidden="true">${MESES_C[d.getMonth()]}</span>` : '';
      if (!porClave.has(clave)) {
        celdas.push(`<span class="cal__dia cal__dia--fuera" aria-hidden="true">${mesMini}${d.getDate()}</span>`);
        continue;
      }
      const info = infoDia(d, turnos);
      const largo = diaLargo(d);
      if (info.estado === 'libre') {
        const n = info.libres === 1 ? '1 horario libre' : `${info.libres} horarios libres`;
        celdas.push(`<label class="cal__dia cal__dia--libre">${mesMini}<input type="radio" name="dia" value="${clave}" aria-label="${largo}, ${n}"${clave === sel ? ' checked' : ''}><span>${d.getDate()}</span></label>`);
      } else {
        const txt = info.estado === 'cerrado' ? 'cerrado' : 'completo';
        celdas.push(`<label class="cal__dia cal__dia--${info.estado}">${mesMini}<input type="radio" name="dia" value="${clave}" disabled aria-label="${largo}, ${txt}"><span>${d.getDate()}</span></label>`);
      }
    }
    grilla.innerHTML = celdas.join('');
  };

  const pintarHoras = clave => {
    const d = porClave.get(clave);
    if (!d) { horasBox.innerHTML = HORAS_VACIO; return; }
    const turnos = leerTurnos();
    const sel = elegido('hora')?.value;
    const grupos = Object.entries(horasDelDia(d)).map(([nombreGrupo, horas]) => {
      const chips = horas.map(h => {
        const est = estadoHora(clave, h, turnos);
        const libre = est === 'libre';
        const etiqueta = est === 'tuya' ? `${h} h, tu turno` : `${h} h${libre ? '' : ', ocupado'}`;
        return `<label class="hora${libre ? '' : ` hora--${est}`}"><input type="radio" name="hora" value="${h}"${libre ? '' : ' disabled'}${libre && h === sel ? ' checked' : ''} aria-label="${etiqueta}"><span>${h}</span></label>`;
      }).join('');
      return `<div class="horas__grupo"><p class="horas__tit">${nombreGrupo}</p><div class="horas__fila">${chips}</div><span class="regla" aria-hidden="true"></span></div>`;
    }).join('');
    const aviso = d.getDay() === 6 ? '<p class="horas__aviso">Los sábados atendemos solo a la mañana.</p>' : '';
    horasBox.innerHTML = grupos + aviso;
  };

  const pintarProximos = () => {
    const turnos = leerTurnos();
    const libres = dias.map(d => ({ d, info: infoDia(d, turnos) })).filter(x => x.info.estado === 'libre');
    document.querySelectorAll('.proximos__lista').forEach(ul => {
      const n = Number(ul.dataset.cantidad) || 3;
      ul.innerHTML = libres.slice(0, n).map(({ d, info }) => {
        const txt = info.libres === 1 ? '1 libre' : `${info.libres} libres`;
        return `<li><button type="button" class="prox-dia" data-ir-dia="${claveDia(d)}" aria-label="Ver horarios del ${diaLargo(d)}, ${info.libres} ${info.libres === 1 ? 'horario libre' : 'horarios libres'}">`
          + `<span class="prox-dia__d">${DIAS_C[d.getDay()]}</span><span class="prox-dia__n">${d.getDate()}</span><span class="prox-dia__m">${MESES_C[d.getMonth()]}</span><span class="prox-dia__l">${txt}</span></button></li>`;
      }).join('');
    });
  };

  const actualizarResumen = () => {
    const t = elegido('trat');
    const d = elegido('dia');
    const h = elegido('hora');
    if (!t && !d && !h) {
      resumen.textContent = 'Elegí tratamiento, día y horario.';
      resumen.classList.remove('listo-para');
      return;
    }
    const partes = [
      t ? `${t.dataset.nombre} (${t.dataset.dur} min)` : 'Tratamiento sin elegir',
      d ? diaLargo(porClave.get(d.value)) : 'día sin elegir',
      h ? `${h.value} h` : 'horario sin elegir',
    ];
    resumen.textContent = partes.join(' · ');
    resumen.classList.toggle('listo-para', Boolean(t && d && h));
  };

  const elegirDia = (clave, irAlBloque) => {
    const radio = form.querySelector(`input[name="dia"][value="${clave}"]:not(:disabled)`);
    if (!radio) return;
    radio.checked = true;
    marcar('err-dia', '');
    pintarHoras(clave);
    actualizarResumen();
    refrescar();
    if (irAlBloque) {
      document.getElementById('turnos')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'dia') { marcar('err-dia', ''); marcar('err-hora', ''); pintarHoras(t.value); refrescar(); }
    if (t.name === 'trat') marcar('err-trat', '');
    if (t.name === 'hora') marcar('err-hora', '');
    actualizarResumen();
  });
  nombre.addEventListener('input', () => marcar('err-nombre', ''));

  document.addEventListener('click', e => {
    const dia = e.target.closest('[data-ir-dia]');
    if (dia) { elegirDia(dia.dataset.irDia, true); return; }
    const res = e.target.closest('[data-reservar]');
    if (res) {
      const radio = form.querySelector(`input[name="trat"][value="${res.dataset.reservar}"]`);
      if (radio) { radio.checked = true; marcar('err-trat', ''); actualizarResumen(); }
    }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const t = elegido('trat');
    const d = elegido('dia');
    const h = elegido('hora');
    const quien = nombre.value.trim();
    let primero = null;
    if (!t) { marcar('err-trat', 'Elegí qué tratamiento querés reservar.'); primero = primero || form.querySelector('input[name="trat"]'); }
    if (!d) { marcar('err-dia', 'Elegí uno de los días disponibles.'); primero = primero || form.querySelector('input[name="dia"]:not(:disabled)'); }
    else if (!h) { marcar('err-hora', 'Elegí uno de los horarios libres.'); primero = primero || form.querySelector('input[name="hora"]:not(:disabled)'); }
    if (quien.length < 2) { marcar('err-nombre', 'Contanos tu nombre así sabemos a quién le confirmamos.'); primero = primero || nombre; }
    if (primero) {
      primero.focus();
      showToast('Te falta completar un paso para reservar.');
      return;
    }
    const fecha = porClave.get(d.value);
    const detalle = `${t.dataset.nombre} · ${diaLargo(fecha)} · ${h.value} h`;
    let msg = `Hola! Soy ${quien}. Reservé un turno desde la web: ${t.dataset.nombre}, el ${diaLargo(fecha)} a las ${h.value} h.`;
    if (primera.checked) msg += ' Es mi primera consulta.';
    if (nota.value.trim()) msg += ` ${nota.value.trim()}`;
    msg += ' Me lo confirmás?';
    enviar.disabled = true;
    enviar.textContent = 'Reservando…';
    setTimeout(() => {
      const turnos = leerTurnos();
      turnos.push({ dia: d.value, hora: h.value, trat: t.value, nombre: quien });
      guardarTurnos(turnos.slice(-30));
      listoDet.textContent = detalle;
      listoWsp.href = wspHref(msg);
      listo.hidden = false;
      listo.querySelector('.listo__tit')?.focus({ preventScroll: true });
      showToast(`Turno reservado para el ${diaLargo(fecha)} a las ${h.value} h.`);
      form.reset();
      [...form.querySelectorAll('.campo__error')].forEach(p => { p.hidden = true; });
      enviar.disabled = false;
      enviar.textContent = 'Reservar turno';
      pintarCalendario();
      horasBox.innerHTML = HORAS_VACIO;
      pintarProximos();
      actualizarResumen();
      refrescar();
    }, 800);
  });

  listoOtro?.addEventListener('click', () => {
    listo.hidden = true;
    form.querySelector('input[name="trat"]')?.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !listo.hidden) { listo.hidden = true; form.querySelector('input[name="trat"]')?.focus(); }
  });

  pintarMes();
  pintarCalendario();
  pintarProximos();
  actualizarResumen();
}

function initCompartir() {
  document.querySelectorAll('[data-compartir]').forEach(b => b.addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#turnos`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Turnos de Medicy', url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Copiamos el link de turnos. Pegalo donde quieras.');
    } catch {
      showToast(`Link de turnos: ${url}`);
    }
  }));
}

function initFaq() {
  document.querySelectorAll('.faq__item').forEach(d => d.addEventListener('toggle', refrescar));
}

let revealsListos = false;

function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll('[data-animate]:not(.in)')].filter(el => el.getClientRects().length);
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

function initHeroMotion() {
  if (reduceMotion || typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const paso = (sel, vars, t) => {
    const els = hero.querySelectorAll(sel);
    if (els.length) tl.from(els, vars, t);
  };
  paso('[data-hero-img]', { scale: 1.08, duration: 1.8 }, 0);
  paso('.hero-eyebrow', { y: 16, opacity: 0, duration: 0.9 }, 0.1);
  paso('h1', { y: 32, opacity: 0, filter: 'blur(8px)', duration: 1.15, clearProps: 'filter' }, 0.2);
  paso('.regla--hero', { scaleX: 0, duration: 1.1, ease: 'power3.inOut', clearProps: 'transform' }, 0.4);
  paso('.regla--v', { scaleY: 0, duration: 1.2, ease: 'power3.inOut', clearProps: 'transform' }, 0.35);
  paso('.hero-lead', { y: 22, opacity: 0, duration: 1 }, 0.45);
  paso('.hero-ctas .btn', { y: 18, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'transform,opacity' }, 0.6);
  paso('.hero__foto--cuadrada, .proximos', { y: 24, opacity: 0, duration: 1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.5);
  paso('.placa', { y: 14, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.75);
  paso('.prox-dia', { y: 10, opacity: 0, duration: 0.6, stagger: 0.05, clearProps: 'transform,opacity' }, 0.8);
  if (typeof ScrollTrigger === 'undefined') return;
  hero.querySelectorAll('[data-parallax]').forEach(img => {
    gsap.fromTo(img, { yPercent: -2.5 }, { yPercent: 2.5, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });
}

[initWspLinks, initModelBarScroll, initWspFloat, initNav, initFiltros, initTabs, initAgenda, initCompartir, initFaq, initReveals, initHeroMotion].forEach(fn => {
  try { fn(); } catch (e) { console.error(e); }
});
