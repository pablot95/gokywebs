import { auth, db } from "./firebase-config.js";
import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
    writeBatch,
    getDocs,
    where,
    Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { pendientesIniciales, normalizarPendientes, ayudaDePendiente, PENDIENTES_VERSION } from "./pendientes-catalogo.js?v=20261023-tres";

const TYPE_LABELS = { landing: 'Landing Page', 'web-completa': 'Web Completa', ecommerce: 'E-commerce', inmobiliaria: 'Inmobiliaria' };

// --- Checklist de entrega (solo clientes confirmados) ---
const TAREAS_CLIENTE = [
    { key: "ecommerce", label: "Completar el ecommerce (admin)" },
    { key: "firebase",  label: "Crear Firebase" },
    { key: "dominio",   label: "Conectar con dominio" },
    { key: "mail",      label: "Crear mail" },
    { key: "emailjs",   label: "Conectar EmailJS" },
    { key: "mp",        label: "Conectar Mercado Pago" },
    { key: "probada",   label: "Probarla" },
];

// --- Auth guard ---
let currentUser = null;
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.replace("index.html");
        return;
    }
    currentUser = user;
    initRealtime();
    cargarErrores({ silencioso: true });
    escucharErrores();
    sincronizarNoLeidosWabot();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
    window.location.replace("index.html");
});

// --- Referencias DOM ---
const tbody = document.getElementById("clientsTbody");
const modal = document.getElementById("clientModal");
const form = document.getElementById("clientForm");
const modalTitle = document.getElementById("modalTitle");
const searchInput = document.getElementById("searchInput");

const statCount = null; // eliminado

// 4-nov: desde Clientes nace como Cliente (antes nacía en Seguimiento y no aparecía en esta lista).
document.getElementById("openModalBtn").addEventListener("click", () => openModal(null, "cliente"));
document.getElementById("closeModalBtn").addEventListener("click", tryCloseModal);
document.getElementById("cancelBtn").addEventListener("click", tryCloseModal);
modal.addEventListener("click", (e) => { if (e.target === modal && !window.getSelection().toString().length) tryCloseModal(); });
searchInput.addEventListener("input", render);

/* ── Teclado y lectores de pantalla (4-nov) ──
   Todo el admin se usaba solo con el mouse. Sin tocar cada render:
   - Escape cierra el modal de arriba con su propia ✕ (así respeta «¿Salir sin guardar?»).
   - Los modales se anuncian como diálogo, toman el foco al abrir y lo devuelven al cerrar.
   - Las filas que se abren con un clic y los <span> clickeables (teléfono, notas) se pueden
     enfocar con Tab y abrir con Enter o espacio.
   - Los botones que son solo un ícono (✎ 🗑 📅 🧾…) toman su title como nombre. */
const A11Y_FILAS = "tr.client-row[data-row-id], tr[data-row-prop-id]";
const A11Y_CLICKEABLES = ".phone-copy, .notes-label";
function _a11yPasada() {
    document.querySelectorAll(`${A11Y_FILAS}`).forEach(tr => {
        if (!tr.hasAttribute("tabindex")) tr.tabIndex = 0;
    });
    document.querySelectorAll(A11Y_CLICKEABLES).forEach(el => {
        if (el.hasAttribute("tabindex")) return;
        el.tabIndex = 0;
        el.setAttribute("role", "button");
    });
    document.querySelectorAll("button:not([aria-label])").forEach(b => {
        const texto = (b.textContent || "").trim();
        if (b.title && !/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(texto)) b.setAttribute("aria-label", b.title);
    });
}
let _a11yPendiente = false;
new MutationObserver(() => {
    if (_a11yPendiente) return;
    _a11yPendiente = true;
    // setTimeout y no requestAnimationFrame: con la pestaña del navegador en segundo plano rAF no corre.
    setTimeout(() => { _a11yPendiente = false; _a11yPasada(); }, 30);
}).observe(document.body, { childList: true, subtree: true });
_a11yPasada();

document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const t = e.target;
    if (!(t instanceof Element) || !(t.matches(A11Y_FILAS) || t.matches(A11Y_CLICKEABLES))) return;
    e.preventDefault();
    t.click();
});

window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const abiertos = [...document.querySelectorAll(".modal-backdrop")].filter(m => !m.hidden && m.getClientRects().length);
    const arriba = abiertos[abiertos.length - 1];
    const cerrar = arriba?.querySelector(".modal-close");
    if (!cerrar) return;
    e.preventDefault();
    e.stopPropagation();
    cerrar.click();
}, true);

(function modalesComoDialogo() {
    const opener = new WeakMap();
    const preparar = (fondo) => {
        const m = fondo.querySelector(".modal");
        if (!m || m.hasAttribute("role")) return;
        m.setAttribute("role", "dialog");
        m.setAttribute("aria-modal", "true");
        const h = m.querySelector(".modal-header h2");
        if (h) {
            if (!h.id) h.id = (fondo.id || "modal") + "Titulo";
            m.setAttribute("aria-labelledby", h.id);
        }
    };
    const alCambiar = (fondo) => {
        if (!fondo.hidden) {
            preparar(fondo);
            opener.set(fondo, document.activeElement);
            // El primer campo o, si no hay, la ✕; después de que el código que lo abrió termine de llenarlo.
            setTimeout(() => {
                if (fondo.hidden || fondo.contains(document.activeElement)) return;
                // En el celular, la ✕ (enfocar un campo abriría el teclado encima del modal).
                const tactil = matchMedia("(pointer: coarse)").matches;
                const foco = (!tactil && fondo.querySelector(".modal input:not([type=hidden]):not([disabled]), .modal select, .modal textarea, .modal [autofocus]"))
                    || fondo.querySelector(".modal-close");
                foco?.focus({ preventScroll: true });
            }, 30);
        } else {
            const antes = opener.get(fondo);
            if (antes && document.contains(antes) && typeof antes.focus === "function") antes.focus({ preventScroll: true });
        }
    };
    document.querySelectorAll(".modal-backdrop").forEach(fondo => {
        preparar(fondo);
        new MutationObserver(() => alCambiar(fondo)).observe(fondo, { attributes: true, attributeFilter: ["hidden"] });
    });
})();

// --- Tabs ---
/* 4-nov: los números de las pestañas se esconden en 0 (son pendientes: un «0» no dice nada). */
(function contadoresSoloConAlgo() {
    const sync = el => { el.hidden = (el.textContent || "").trim() === "0" || (el.textContent || "").trim() === ""; };
    document.querySelectorAll(".tab-nav .pill-count").forEach(el => {
        sync(el);
        new MutationObserver(() => sync(el)).observe(el, { childList: true, characterData: true, subtree: true });
    });
})();
let activeTab = "clientes";
// ¿El panel del bot está en pantalla fija (Conversaciones) o crece con su
// contenido (Textos, Entrenamiento)? Lo avisa el propio iframe por postMessage.
let wabotPantallaFija = true;
// Solo las pestañas de arriba ([data-tab]): los botones «Consumidor final / Con datos» de los
// modales de factura también usan .tab-btn y, al tocarlos, escondían todas las pestañas (4-nov).
document.querySelectorAll(".tab-btn[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
        const tabAnterior = activeTab;
        document.querySelectorAll(".tab-btn[data-tab]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeTab = btn.dataset.tab;
        document.getElementById("tabClientes").hidden      = activeTab !== "clientes";
        document.getElementById("tabCalendario").hidden    = activeTab !== "calendario";
        document.getElementById("tabPropuestas").hidden    = activeTab !== "propuestas";
        document.getElementById("tabPresupuestos").hidden  = activeTab !== "presupuestos";
        document.getElementById("tabLeads").hidden         = activeTab !== "leads";
        document.getElementById("tabCompletados").hidden   = activeTab !== "completados";
        document.getElementById("tabSeguimientos").hidden  = activeTab !== "seguimientos";
        document.getElementById("tabMetricas").hidden      = activeTab !== "metricas";
        document.getElementById("tabWabot").hidden         = activeTab !== "wabot";
        // La página deja de scrollear solo si el panel está en pantalla fija
        // (Conversaciones). En las pestañas largas del bot scrollea el admin.
        document.body.classList.toggle("wabot-tab", activeTab === "wabot");
        document.body.classList.toggle("wabot-tab", activeTab === "wabot");
    document.body.classList.toggle("wabot-full", activeTab === "wabot" && wabotPantallaFija);
        document.body.classList.toggle("propuestas-tab", activeTab === "propuestas");
        document.getElementById("tabMantenimiento").hidden = activeTab !== "mantenimiento";
        document.getElementById("tabInversion").hidden     = activeTab !== "inversion";
        document.getElementById("tabErrores").hidden       = activeTab !== "errores";
        document.getElementById("tabFinanzas").hidden      = activeTab !== "finanzas";
        if (activeTab === "finanzas") { renderFinanzas(); cargarIngresosMp(); }
        if (activeTab === "calendario") { renderCal(); cargarIngresosMp(); if (!intentosCobro && !intentosCobroCargando) cargarIntentosCobro(); }
        if (activeTab === "propuestas") sincronizarAvisosBoceto();
        if (activeTab === "seguimientos") { renderSeg(); sincronizarPresentados(); }
        if (activeTab === "completados") renderCompletados();
        if (activeTab === "metricas") renderSubMetrica(subMetrica);
        if (activeTab === "wabot") {
            abrirWabot();
            requestAnimationFrame(() => {
                ajustarAltoWabot();
                // El chat que quedó abierto adentro se marca leído recién ahora,
                // que vuelve a estar a la vista (wabot/admin.php, chatALaVista), y
                // la lista se pone al día: con el iframe oculto no se refresca.
                try {
                    const w = document.getElementById("wabotFrame").contentWindow;
                    w.refrescar?.();
                    w.refrescarLista?.();
                } catch (_) {}
            });
        }
        // 16-oct: Mantenimiento también cruza con Mercado Pago (quién paga por afuera, _mpVinculoHTML).
        if (activeTab === "mantenimiento") { renderMantenimiento(); cargarIngresosMp(); }
        if (activeTab === "inversion") {
            abrirInversion(); renderInversionVista();
            // 30-nov: las de baja antes del tercer pago se cuentan con los cobros de MP y la lista de Bajas.
            cargarIngresosMp();
            if (!websBajas && !websBajasCargando) cargarWebsBajas();
        }
        if (activeTab === "errores") cargarErrores();
        if (tabAnterior === "wabot" && activeTab !== "wabot") sincronizarNoLeidosWabot();
    });
});

/* ── Sub-pestañas de Métricas (Stats · Embudo · Visitas demos) ──
   Van juntas bajo una sola pestaña para no llenar la barra de arriba. */
let subMetrica = "stats";

function renderSubMetrica(sub) {
    subMetrica = sub;
    document.querySelectorAll("#metricasNav .subtab-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.sub === sub);
    });
    document.getElementById("tabStats").hidden  = sub !== "stats";
    document.getElementById("tabEmbudo").hidden = sub !== "embudo";
    document.getElementById("tabDemos").hidden  = sub !== "demos";
    if (sub === "stats")  renderStats();
    if (sub === "embudo") { renderEmbudo(); renderEmbudoPresupuesto(); }
    if (sub === "demos")  renderDemos();
}

document.querySelectorAll("#metricasNav .subtab-btn").forEach(btn => {
    btn.addEventListener("click", () => renderSubMetrica(btn.dataset.sub));
});

/* ¿Está a la vista esta métrica? Los onSnapshot de abajo la usan para redibujar
   solo lo que el usuario está mirando (antes alcanzaba con activeTab). */
function enMetrica(sub) {
    return activeTab === "metricas" && subMetrica === sub;
}

/* ── Panel del bot de WhatsApp (wabot/admin.php en un iframe) ──
   Se carga recién al entrar a la pestaña: así el admin no arranca una sesión
   PHP ni consulta las conversaciones si Pablo nunca abre esta solapa. */

// Handshake: le pasamos el ID token de Firebase a wabot/auth.php, que lo
// valida contra Google y abre la sesión del panel. Así no pide otra clave.
// La usan tanto el iframe como los fetch directos a wabot/admin.php.
async function wabotAuthHandshake() {
    const idToken = currentUser ? await currentUser.getIdToken() : "";
    if (!idToken) return;
    await fetch("../wabot/auth.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id_token: idToken }),
        credentials: "same-origin"
    });
}

async function abrirWabot() {
    const f = document.getElementById("wabotFrame");
    if (!f || f.src.indexOf("wabot") !== -1) return;

    // Si el handshake falla, el iframe carga igual y muestra su propio login.
    try { await wabotAuthHandshake(); } catch (e) {
        console.warn("No se pudo abrir sesión automática en el panel del bot:", e);
    }
    f.src = "../wabot/admin.php?embed=1";
}

/* ── Pestaña Inversión: cuántos de los que escribieron por primera vez en
   wabot esa semana (cohorte) terminaron pasando a Cliente acá, sin importar
   cuándo. No usa "pago_avisado_ts" del chat (lo que el bot CREE que entendió)
   ni el anuncio de Meta (Pablo, 26-sep: no importa de dónde vino, importa si
   se convirtió) — el dato real es "pasó a Cliente" en este mismo panel,
   cruzado por teléfono contra los contactos de wabot. */

// Domingo (fecha, "YYYY-MM-DD") de la semana que contiene $ts, en huso de
// Argentina. Solo se usa aritmética de fecha calendario (sin hora), así que
// no hay que lidiar con DST.
function argYmd(ts) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(ts * 1000));
}
/* Hora de Argentina (24-nov): Pablo está en España y sus clientes en Argentina,
   así que las horas del admin (entregas de demos, Bocetos, logs) van en hora
   argentina. aAR(d) devuelve un Date cuyos getHours()/getDate()/… LOCALES son los
   de Argentina; sirve solo para leer y comparar contra aAR(new Date()), nunca para
   guardar ni para comparar con Date.now(). */
const _AR_PARTES = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
});
function aAR(d) {
    if (!(d instanceof Date) || isNaN(d)) return d;
    const p = {};
    for (const x of _AR_PARTES.formatToParts(d)) p[x.type] = Number(x.value);
    return new Date(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second, d.getMilliseconds());
}
/* AAAA-MM-DD de la fecha LOCAL (4-nov): toISOString() da la de UTC y después
   de las 21 h de Argentina «hoy» salía como mañana (tareas, facturas, seguimientos). */
function ymdLocal(d = new Date()) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function ymdAgregarDias(ymd, dias) {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + dias);
    return dt.toISOString().slice(0, 10);
}
function ymdDiaSemana(ymd) {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
}
function semanaClave(ts) {
    const ymd = argYmd(ts);
    return ymdAgregarDias(ymd, -ymdDiaSemana(ymd));
}
function fechaCorta(ymd) {
    const [, m, d] = ymd.split('-');
    return `${d}/${m}`;
}
function fechaHoraContacto(ts) {
    return new Date(ts * 1000).toLocaleString('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    });
}

/* El doc de Firestore no guarda "el día que pasó a Cliente" como campo propio
   (createdAt es de cuando se cargó, y puede haber sido mucho antes, como
   prospecto en Seguimientos). La mejor fecha real disponible es la del
   dinero: la seña (plan anual/web propia), el primer pago o el arranque de
   la suscripción (plan mensual) — createdAt queda como último recurso. */
function fechaPasoACliente(c) {
    return mantToDate(c.senaAt) || mantToDate(c.primerPagoAt) || mantToDate(c.suscripcionDesde) || mantToDate(c.createdAt) || null;
}
function fechaCortaJs(d) {
    return d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
}

let inversionContactos = null;   // cache: null = todavía no se pidió
let inversionSemanaSel = null;   // clave de semana elegida, o "todas"
let gastoAdsPorSemana = new Map();   // clave de semana (domingo "YYYY-MM-DD") -> { ingresado, total, recargo }
const INGRESO_MENSUAL_BASE = 27100;  // el costo se muestra por cada tanto de ingreso mensual (Pablo, 12-oct), no por suscriptor; $27.100 desde el 23-oct (antes 26.500), también en las semanas viejas
const COSTO_POR_PAGINA = 10000;     // lo que cuesta cada página hecha, se suma al costo del cliente
/* Los números verdes de Inversión (el costo por cada $27.100) llevan al lado cuánto son en dólares (Pablo, 30-oct): a 1510 y
   editable en la casilla junto a "Actualizar". Se guarda en gastoPublicidad/_cotizacionDolar
   (las semanas se buscan por su domingo, así que ese doc no se mezcla con ellas). */
const COTIZACION_DOLAR_DOC = "_cotizacionDolar";
let cotizacionDolar = 1510;
const enDolares = pesos => cotizacionDolar > 0 && pesos
    ? ` <span class="muted" style="font-size:.6em;font-weight:500">(US$${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(pesos / cotizacionDolar)})</span>` : "";
/* Desde el 11-oct Pablo tipea el gasto de la semana sin impuestos y lo que cuenta es
   ese número × 1,23. Se guarda lo tipeado con `recargo: 1.23` y el recargo se aplica
   al calcular. Lo cargado antes (sin `recargo`) ya incluía los impuestos: cuenta tal
   cual. Si se cambia una semana vieja, el número nuevo se toma sin impuestos. */
const RECARGO_PUBLICIDAD = 1.23;
function gastoDeSemana(data) {
    const ingresado = Number(data?.monto) || 0;
    const recargo = Number(data?.recargo) > 0 ? Number(data.recargo) : 0;
    return { ingresado, recargo, total: recargo ? Math.round(ingresado * recargo) : ingresado };
}
/* El gasto de cada semana leído de Meta (wabot/meta-gasto.php, Pablo 13-oct: "¿no
   podríamos agregar en Inversión el gasto semanal de publicidad automáticamente?").
   Meta lo da sin impuestos, así que lleva el mismo × 1,23 que lo tipeado. Una semana
   cargada a mano en `gastoPublicidad` gana: lo de Meta se muestra al lado. Vaciar el
   campo borra el número a mano y vuelve el de Meta. */
let gastoMeta = null;   // { configurado, semanas: { domingo: gasto sin impuestos }, actualizado, error, hoy }
let gastoMetaError = "";
async function cargarGastoMeta(forzar = false) {
    try {
        const res = await fetch("../wabot/admin.php?accion=meta_gasto_json" + (forzar ? "&forzar=1" : ""), { credentials: "same-origin" });
        if (!res.ok) throw new Error("El panel del bot devolvió " + res.status);
        gastoMeta = await res.json();
        gastoMetaError = "";
    } catch (e) {
        console.error(e);
        gastoMetaError = e.message || "error";
    }
    if (activeTab === "inversion" && inversionContactos !== null) renderInversion();
}
function gastoSemanaInversion(key) {
    const crudo = gastoMeta?.semanas?.[key];
    const meta = crudo != null && Number.isFinite(Number(crudo)) ? Number(crudo) : null;
    const manual = gastoAdsPorSemana.get(key);
    if (manual) return { ...manual, origen: "manual", meta };
    if (meta !== null) return { ingresado: meta, recargo: RECARGO_PUBLICIDAD, total: Math.round(meta * RECARGO_PUBLICIDAD), origen: "meta", meta };
    return { ...gastoDeSemana(null), origen: "", meta: null };
}
function gastoMetaEstadoHtml() {
    if (gastoMetaError) return `<p class="muted inv-meta-estado">No se pudo leer el gasto de Meta: ${escapeHtml(gastoMetaError)}.</p>`;
    if (!gastoMeta) return "";
    if (!gastoMeta.configurado) return `<p class="muted inv-meta-estado">El gasto de cada semana se puede llenar solo desde Meta: cargá un token con <strong>ads_read</strong> en el panel del bot → Ajustes → Gasto en publicidad. Mientras tanto, cargalo a mano.</p>`;
    const leido = gastoMeta.actualizado ? new Date(gastoMeta.actualizado * 1000).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }) : "";
    if (gastoMeta.error) return `<p class="muted inv-meta-estado inv-meta-estado--error">⚠ Meta: ${escapeHtml(gastoMeta.error)}${leido ? ` Se muestra lo último que se leyó (${escapeHtml(leido)}).` : ""}</p>`;
    return `<p class="muted inv-meta-estado">El gasto de las semanas sin número a mano viene de Meta${leido ? ` (leído el ${escapeHtml(leido)})` : ""}. Si escribís uno, gana el tuyo; si lo borrás, vuelve el de Meta.</p>`;
}

/* Gasto en publicidad de una semana, cargado a mano por Pablo. Un doc por
   semana en `gastoPublicidad`, con el mismo id que usa el resto de Inversión
   (el domingo). Vive en Firestore, no en wabot: es un número que Pablo tipea,
   nada que el bot sepa. Vacío = se borra y la semana vuelve al gasto de Meta. */
async function guardarGastoSemana(key, monto) {
    const valor = Number(monto);
    try {
        if (String(monto ?? "").trim() === "") {
            await deleteDoc(doc(db, "gastoPublicidad", key));
            // Si no había doc, el snapshot no avisa: se redibuja igual para que vuelva el de Meta.
            if (activeTab === "inversion" && inversionContactos !== null) renderInversion();
            return;
        }
        await setDoc(doc(db, "gastoPublicidad", key), {
            monto: Number.isFinite(valor) && valor >= 0 ? valor : 0,
            recargo: RECARGO_PUBLICIDAD,   // lo tipeado es sin impuestos (ver gastoDeSemana)
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (e) {
        console.error(e);
        alert("No se pudo guardar el gasto de esa semana.");
    }
}

async function abrirInversion(forzar = false) {
    // Se pide de nuevo CADA VEZ que se entra a la pestaña (no solo la primera):
    // wabot no avisa en vivo cuando entra un contacto nuevo, así que si el
    // admin queda abierto todo el día, la lista se quedaba pegada en la foto
    // del momento en que se abrió por primera vez y un contacto de último
    // momento no aparecía (Pablo, 26-sep). Si ya había datos, se los deja a
    // la vista mientras se refresca, y si el refresco falla no se pisan.
    const cont = document.getElementById("inversionContent");
    const habiaAlgo = inversionContactos !== null;
    if (!habiaAlgo && cont) cont.innerHTML = '<p class="muted">Cargando…</p>';
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* sigue igual: el fetch de abajo va a fallar con un 401/403 claro */ }
        cargarGastoMeta(forzar);   // en paralelo: si Meta tarda, la semana se redibuja cuando llega
        const res = await fetch("../wabot/admin.php?accion=cohortes_json", { credentials: "same-origin" });
        if (!res.ok) throw new Error("El panel del bot devolvió " + res.status);
        inversionContactos = await res.json();
    } catch (e) {
        console.error(e);
        if (!habiaAlgo && cont) cont.innerHTML = '<p class="muted">No se pudo cargar: ' + escapeHtml(e.message) + '</p>';
        return;
    }
    renderInversion();
}
document.getElementById("inversionDolar")?.addEventListener("change", async e => {
    const valor = Number(String(e.target.value).replace(",", "."));
    if (!(valor > 0)) { e.target.value = cotizacionDolar; return; }
    cotizacionDolar = valor;
    renderInversion();
    try {
        await setDoc(doc(db, "gastoPublicidad", COTIZACION_DOLAR_DOC), { valor, updatedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        alert("No se pudo guardar el valor del dólar.");
    }
});
document.getElementById("inversionRecargarBtn")?.addEventListener("click", () => {
    abrirInversion(true);
    if (inversionVista === "anuncios") cargarAnuncios(true);
    if (inversionVista === "ab") cargarAb(true);
});

/* ── Errores de las webs (pestaña Errores) ──
   Cada web manda sus errores con err/err.js → err/log.php → Firestore `errores_web`.
   La lista de webs sale de err/sitios.php (una línea por web nueva). Acá se
   agrupan por error, se cuentan solo los CRÍTICOS (erroresEsCritico) y se arma el
   mensaje para el cliente. "Resueltos" = `errores_sitios/{web}.resueltoHasta`:
   lo anterior a esa fecha ya no cuenta como pendiente. */
let erroresDatos = null;     // { sitios: [...], docs: [...], resueltos: Map(id -> Date) }
let erroresMes = null;       // "YYYY-MM" elegido
const erroresAbiertos = new Set();
const erroresMenoresAbiertos = new Set();   // webs con los avisos menores desplegados
let erroresIrA = null;       // web a mostrar al llegar desde Mantenimiento

function erroresMesActual() {
    const h = new Date();
    return h.getFullYear() + "-" + String(h.getMonth() + 1).padStart(2, "0");
}
function erroresMesNombre(clave) {
    const [y, m] = clave.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}
function erroresLlenarMeses() {
    const sel = document.getElementById("erroresMes");
    if (!sel || sel.options.length) return;
    const h = new Date();
    for (let i = 0; i < 6; i++) {
        const d = new Date(h.getFullYear(), h.getMonth() - i, 1);
        const clave = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
        sel.add(new Option(erroresMesNombre(clave), clave));
    }
    sel.value = erroresMes || erroresMesActual();
}

async function cargarErrores({ silencioso = false } = {}) {
    if (!currentUser) return;
    erroresLlenarMeses();
    const sel = document.getElementById("erroresMes");
    // En la carga inicial (solo para el globito del tab) siempre es el mes actual.
    erroresMes = silencioso ? erroresMesActual() : (sel?.value || erroresMesActual());
    const cont = document.getElementById("erroresLista");
    if (!silencioso && cont && !erroresDatos) cont.innerHTML = '<p class="muted">Cargando…</p>';
    try {
        const [y, m] = erroresMes.split("-").map(Number);
        const desde = Timestamp.fromDate(new Date(y, m - 1, 1));
        const hasta = Timestamp.fromDate(new Date(y, m, 1));
        const [snapErr, snapRes, snapPings] = await Promise.all([
            getDocs(query(collection(db, "errores_web"), where("at", ">=", desde), where("at", "<", hasta))),
            getDocs(collection(db, "errores_sitios")),
            getDocs(collection(db, "errores_pings")),
        ]);
        const resueltos = new Map();
        const ocultos = new Set();
        snapRes.forEach(d => {
            const x = d.data();
            if (x.resueltoHasta?.toDate) resueltos.set(d.id, x.resueltoHasta.toDate());
            if (x.oculto) ocultos.add(d.id);
        });
        const pings = new Map();
        snapPings.forEach(d => { const t = d.data().at; if (t?.toDate) pings.set(d.id, t.toDate()); });
        erroresDatos = { docs: snapErr.docs.map(d => d.data()), resueltos, ocultos, pings };
    } catch (e) {
        console.error(e);
        if (!silencioso && cont && !erroresDatos) cont.innerHTML = '<p class="muted">No se pudo cargar: ' + escapeHtml(e.message) + '</p>';
        return;
    }
    if (!silencioso || activeTab === "errores") renderErrores();
    else actualizarBadgeErrores();
    // Mantenimiento muestra el estado de cada web en Errores (_mantErroresHTML).
    if (activeTab === "mantenimiento") renderMantenimiento();
}

// "https://www.Foo.com/algo" -> "foo.com"
function erroresDominio(raw) {
    const d = String(raw || "").trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[\/?#:\s]/)[0];
    return d.includes(".") ? d : "";
}

// "Clínica de Mar" -> "clinicademar"
function erroresNorm(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/* Qué es CRÍTICO (Pablo, 11-oct-2026: "quiero que lleguen los errores críticos que hay
   que solucionar sí o sí"). Antes contaba como importante cualquier cosa "alta" y la
   mayoría era ruido: bots (AhrefsBot, bingbot, el indexador de Meta), celulares con
   navegadores viejos, scripts que no cargaron porque se cortó la conexión. Ahora solo
   cuenta, se pinta de rojo y pide "Marcar resueltos" lo que rompe la web para una
   persona de verdad:
   - fetch/XHR: el servidor de la propia web respondió 5xx (err.js lo manda "alto").
   - recurso: un script o CSS propio que err.js confirmó que no está en el servidor
     (detalle "HTTP 404"). Sin confirmar es la conexión del visitante o un bloqueador.
   - En los dos, el hosting que no atendió un momento (429/502/503/504 sin motivo) es
     aviso menor hasta que se repite 3 veces en el mes (erroresMomentaneo). Lo mismo un
     403 a un recurso propio: Hostinger bloqueó a ese visitante (erroresBloqueado).
   - error/promesa: salió de un archivo de la propia web, en un navegador actual; o
     Firestore sin cuota o sin permisos, que deja la web sin datos.
   El resto es aviso menor: plegado y sin contar. Los bots ni aparecen (log.php ya no
   los guarda; esto es por los que entraron antes). Se calcula acá, al leer, así vale
   también para lo que ya había llegado y para las copias viejas de err.js. */
function erroresEsBot(ua) {
    // Misma lista que err/err.js y err/log.php. Cubot es una marca de celulares.
    ua = String(ua || "");
    return /bot\b|crawl|spider|slurp|facebookexternalhit|meta-externalagent|meta-webindexer|headless|lighthouse|pagespeed|inspectiontool|curl\/|wget/i.test(ua) && !/cubot/i.test(ua);
}

// Un motor que no entiende ?. ni ?? (Chrome < 80, Firefox < 74, Safari < 13.1, iOS < 13.4):
// cualquier script actual le da "Unexpected token ?" o "." (sin comillas: así lo dicen los
// motores viejos, aunque el navegador diga ser un Chrome nuevo).
function erroresNavegadorViejo(ua, msg) {
    if (/SyntaxError: Unexpected token [?.]$/.test(String(msg || ""))) return true;
    ua = String(ua || "");
    const chrome = ua.match(/Chrom(?:e|ium)\/(\d+)/);
    if (chrome) return +chrome[1] < 80;
    const firefox = ua.match(/Firefox\/(\d+)/);
    if (firefox) return +firefox[1] < 74;
    const ios = ua.match(/OS (\d+)_(\d+)\S* like Mac OS X/);
    if (ios) return +ios[1] < 13 || (+ios[1] === 13 && +ios[2] < 4);
    const safari = ua.match(/Version\/(\d+)\.(\d+)\S* (?:Mobile\/\S+ )?Safari\//);
    if (safari) return +safari[1] < 13 || (+safari[1] === 13 && +safari[2] < 1);
    return false;
}

// ¿Salió de un archivo de la propia web? Por el archivo del error o, si no hay (las
// promesas), por el stack.
function erroresDeLaWeb(d) {
    const site = String(d.site || "").toLowerCase();
    if (!site) return false;
    if (/^https?:/i.test(d.src || "")) {
        const dom = erroresDominio(d.src);
        return dom === site || dom.endsWith("." + site);
    }
    const stack = String(d.stack || "").toLowerCase();
    return stack.includes("//" + site + "/") || stack.includes("." + site + "/");
}

const ERRORES_FIRESTORE = /missing or insufficient permissions|quota exceeded|resource[-_ ]exhausted/i;

// Scripts que el navegador interno de una app mete en la página (28-oct: Instagram/Facebook
// en iPhone, "window._META.IABInnerFrame" en micoloridomundo). El archivo figura como la
// propia web, pero el código no es nuestro.
// 17-nov: Firefox en iPhone ("window.__firefox__.reader", "Can't find variable: __firefox__") y las
// billeteras cripto / navegadores con billetera ("window.ethereum.selectedAddress = undefined").
// 2-dic: el puente que esperan apps y navegadores de algunos celulares (HiBrowser de Infinix en
// Todo Pernil: "WebViewJavascriptBridge is not defined" desde un script inyectado, "at <anonymous>").
const ERRORES_INYECTADOS = /_META\b|IABInnerFrame|__gCrWeb|webkit\.messageHandlers|__firefox__|\bethereum\b|WebViewJavascriptBridge/;
const ERRORES_INYECTADOS_EXTENSION = /__firefox__|\bethereum\b/;
const ERRORES_INYECTADOS_CELULAR = /WebViewJavascriptBridge/;

// El hosting que no atiende un momento (31-oct: Hostinger dio 429 a tienda.js en Hizterik y
// Tienda de Botines, y 503 a integraciones.php en Reina Momo; al rato todo daba 200): 429 es que
// frenó muchas cargas seguidas, 502/503/504 que no respondió. En un fetch cuenta solo si la
// respuesta no trajo motivo: un 503 de nuestro PHP (Firestore sin cuota) sí lo trae y es crítico.
// Una vez es aviso menor; si se repite (ERRORES_MOMENTANEO_VECES en el mes) pasa a crítico.
const ERRORES_MOMENTANEO_VECES = 3;
// 403 a un script propio (10-nov: Armonía y Florería): el archivo está y da 200; es la protección
// de Hostinger que rechazó a ese visitante (un navegador viejo tipo Chrome 74, que suele ser un robot,
// o el navegador de Instagram en iPhone), y le cae a todos los scripts de esa carga. Va como el 429:
// menor, y crítico si se repite. Con un navegador viejo ni cuenta para repetirse.
function erroresBloqueado(d) {
    return d.tipo === "recurso" && String(d.detalle || "") === "HTTP 403";
}
function erroresMomentaneo(d) {
    if (erroresBloqueado(d)) return !erroresNavegadorViejo(d.ua, d.msg);
    if (d.tipo === "recurso") return /^HTTP (429|50[234])$/.test(String(d.detalle || ""));
    if (d.tipo === "fetch") return /^HTTP (429|50[234]) en /.test(String(d.msg || "")) && !d.detalle;
    return false;
}

function erroresEsCritico(d) {
    if (d.nivel !== "alto" || erroresEsBot(d.ua)) return false;
    if (erroresMomentaneo(d) || erroresBloqueado(d)) return false;
    if (d.tipo === "fetch") return true;
    if (d.tipo === "recurso") return /^HTTP \d{3}$/.test(String(d.detalle || ""));
    if (erroresNavegadorViejo(d.ua, d.msg)) return false;
    if (ERRORES_INYECTADOS.test(String(d.msg || "") + " " + String(d.stack || ""))) return false;
    return erroresDeLaWeb(d) || ERRORES_FIRESTORE.test(String(d.msg || ""));
}

// Qué es, en criollo, para la lista (un crítico) o por qué no cuenta (un aviso menor).
function erroresQueEs(d) {
    if (erroresBloqueado(d)) return "el hosting bloquea el archivo seguido (revisar permisos)";
    if (erroresMomentaneo(d)) return "el hosting no responde seguido";
    if (d.tipo === "fetch") return "falla el servidor de la web";
    if (d.tipo === "recurso") return /^HTTP 4/.test(String(d.detalle || "")) ? "falta el archivo en el servidor" : "falla el servidor de la web";
    return ERRORES_FIRESTORE.test(String(d.msg || "")) ? "Firestore sin cuota o sin permisos" : "error en el código de la web";
}
function erroresPorQueMenor(d) {
    if ((d.tipo === "error" || d.tipo === "promesa") && erroresNavegadorViejo(d.ua, d.msg)) return "navegador viejo";
    if (erroresBloqueado(d)) {
        return erroresNavegadorViejo(d.ua, d.msg) ? "el hosting bloqueó un navegador viejo (suele ser un robot)" : "el hosting bloqueó a ese visitante";
    }
    if (d.nivel === "alto" && erroresMomentaneo(d)) {
        return /429/.test(String(d.detalle || d.msg || "")) ? "el hosting frenó muchas cargas seguidas" : "el hosting no respondió en ese momento";
    }
    if (d.tipo === "recurso") {
        const propio = /^https?:/i.test(d.src || "") && erroresDeLaWeb(d);
        if (!propio) return "de un servicio externo";
        return /^No cargó img/.test(d.msg || "") ? "imagen que no cargó en ese momento" : "no cargó en ese momento (conexión o bloqueador)";
    }
    if (d.tipo === "fetch") return "falló un servicio externo";
    if (ERRORES_INYECTADOS_EXTENSION.test(String(d.msg || "") + " " + String(d.stack || ""))) return "lo mete el navegador del visitante (Firefox de iPhone o billetera cripto)";
    if (ERRORES_INYECTADOS_CELULAR.test(String(d.msg || "") + " " + String(d.stack || ""))) return "lo mete el navegador o la app del celular del visitante";
    if (ERRORES_INYECTADOS.test(String(d.msg || "") + " " + String(d.stack || ""))) return "lo mete el navegador de Instagram/Facebook";
    return "no viene del código de la web";
}

function erroresNombreCliente(c) {
    const empresa = String(c.proyecto || "").trim();
    const persona = String(c.nombre || "").trim();
    return {
        nombre: empresa || persona,
        persona: empresa && persona && erroresNorm(empresa) !== erroresNorm(persona) ? persona : "",
        tieneEmpresa: !!empresa,
    };
}

// Resumen por web: errores agrupados, cuántos críticos quedan sin resolver.
// Las webs esperadas salen de los dominios cargados en clientes, completados y mantenimiento.
// Si una web que avisa no coincide con ningún dominio, se busca el cliente por nombre
// (autoserviciohudson.com.ar -> "Autoservicio Hudson"), porque muchas fichas no tienen el dominio cargado.
function erroresResumen(datos = erroresDatos) {
    const { docs, resueltos, ocultos, pings } = datos;
    const porWeb = new Map();
    const sinDominio = [];
    // Esta misma web (1-oct): no es de un cliente pero se monitorea igual, y figura desde el
    // primer día aunque todavía nadie la haya abierto. Sus páginas llevan la misma línea de err.js.
    porWeb.set("gokywebs.com", { id: "gokywebs.com", nombre: "Gokywebs", persona: "", tieneEmpresa: true, dominio: "gokywebs.com", esCliente: false, propia: true, senal: null, grupos: new Map() });
    // Los que están en Mantenimiento (suscriptores y clientes de los planes): su web lo dice (5-oct).
    const { anual: mantAnual, mensual: mantMensual } = _clientesEnMantenimiento();
    const enMant = new Set([...mantenimiento.filter(m => avisoMantDe(m)?.tipoEvento !== "baja"), ...mantAnual, ...mantMensual]);
    for (const c of [...clients, ...completados, ...mantenimiento]) {
        const { nombre, persona, tieneEmpresa } = erroresNombreCliente(c);
        const dom = erroresDominio(c.dominio || c.web || c.url);
        const mant = enMant.has(c);
        if (!dom) {
            const claves = [...new Set([erroresNorm(c.nombre), erroresNorm(c.proyecto)])].filter(k => k.length >= 4);
            // Dentro del dominio solo se busca el negocio: el nombre de la persona, si hay negocio, tiene que
            // ser el dominio entero (29-oct: «Emmanuel» de TIENDADEBOTINES_ARG se quedó con institutoemmanuel.com.ar).
            const parciales = tieneEmpresa ? [erroresNorm(c.proyecto)] : claves;
            if (claves.length) sinDominio.push({ nombre, persona, tieneEmpresa, claves, parciales, mant, doc: c });
            continue;
        }
        if (porWeb.has(dom)) {
            const actual = porWeb.get(dom);
            if (tieneEmpresa && !actual.tieneEmpresa) Object.assign(actual, { nombre, persona, tieneEmpresa });
            if (mant) actual.mant = true;
            actual.fichas.add(c);
            continue;
        }
        porWeb.set(dom, { id: dom, nombre: nombre || dom, persona, tieneEmpresa, dominio: dom, esCliente: true, mant, fichas: new Set([c]), senal: null, grupos: new Map() });
    }
    // Todas las fichas que coinciden (el cliente y su suscriptor de Mantenimiento suelen ser dos):
    // el nombre sale de la que tiene empresa; la web queda unida a todas (fichas, para Mantenimiento).
    // "cooperativamanoscalidas.com.ar" también es de "Cooperativa Manos Cálidas Limitada" (5-oct).
    const clientePorNombre = (host) => {
        const label = erroresNorm(host.replace(/^www\./, "").split(".")[0]);
        if (!label) return null;
        const coincidencias = sinDominio.filter(x => x.claves.includes(label)
            || x.parciales.some(k => (k.length >= 6 && label.includes(k)) || (label.length >= 10 && k.startsWith(label))));
        if (!coincidencias.length) return null;
        const elegida = coincidencias.find(x => x.tieneEmpresa) || coincidencias[0];
        return { ...elegida, mant: coincidencias.some(x => x.mant), fichas: new Set(coincidencias.map(x => x.doc)) };
    };
    // A qué web pertenece un host que avisó: el dominio de un cliente (o un subdominio), un cliente
    // que coincide por nombre, o él mismo.
    const claveDe = (host) => {
        for (const dom of porWeb.keys()) if (host === dom || host.endsWith("." + dom)) return dom;
        if (!porWeb.has(host)) {
            const c = clientePorNombre(host);
            porWeb.set(host, { id: host, nombre: c ? c.nombre : host, persona: c?.persona || "", dominio: host, esCliente: !!c, mant: !!c?.mant, fichas: c?.fichas || new Set(), senal: null, grupos: new Map() });
        }
        return host;
    };
    for (const [host, t] of pings) {
        const w = porWeb.get(claveDe(host));
        if (!w.senal || t > w.senal) w.senal = t;
    }
    for (const id of ocultos) if (!porWeb.has(id)) porWeb.set(id, { id, nombre: id, dominio: id, esCliente: false, senal: null, grupos: new Map() });
    for (const d of docs) {
        const w = porWeb.get(claveDe(d.site));
        const at = d.at?.toDate ? d.at.toDate() : new Date(0);
        if (!w.senal || at > w.senal) w.senal = at;
        // Lo de un bot dice que la web está viva, pero no le pasó a ninguna persona.
        if (erroresEsBot(d.ua)) continue;
        const pendiente = !resueltos.has(w.id) || at > resueltos.get(w.id);
        const critico = erroresEsCritico(d);
        let g = w.grupos.get(d.hash);
        if (!g) { g = { msg: d.msg, tipo: d.tipo, url: d.url, src: d.src, line: d.line, count: 0, criticos: 0, critPend: 0, momentaneos: 0, momPend: 0, queMom: "", que: "", porQue: "", last: at, detalle: "", detalleAt: null }; w.grupos.set(d.hash, g); }
        g.count++;
        // Un mismo error puede venir de un navegador viejo y de uno actual: es crítico si lo es una vez.
        if (critico) { g.criticos++; if (pendiente) g.critPend++; g.que = g.que || erroresQueEs(d); }
        else g.porQue = g.porQue || erroresPorQueMenor(d);
        if (d.nivel === "alto" && erroresMomentaneo(d)) { g.momentaneos++; if (pendiente) g.momPend++; g.queMom = g.queMom || erroresQueEs(d); }
        if (at > g.last) g.last = at;
        // El motivo de un 5xx (lo que respondió la web en "error"): se muestra el último.
        if (d.detalle && (!g.detalleAt || at > g.detalleAt)) { g.detalle = d.detalle; g.detalleAt = at; }
    }
    return [...porWeb.values()].map(w => {
        // El hosting que no atiende una vez es aviso menor; si se repite en el mes, crítico.
        for (const g of w.grupos.values()) {
            if (g.momentaneos < ERRORES_MOMENTANEO_VECES) continue;
            g.criticos += g.momentaneos;
            g.critPend += g.momPend;
            g.que = g.que || g.queMom;
        }
        const grupos = [...w.grupos.values()].sort((a, b) => b.last - a.last);
        const criticos = grupos.filter(g => g.criticos > 0);
        return {
            ...w, grupos,
            oculto: ocultos.has(w.id),
            criticos: criticos.length,
            criticosPend: criticos.filter(g => g.critPend > 0).length,
            menores: grupos.length - criticos.length,
        };
    }).sort((a, b) => b.criticosPend - a.criticosPend || String(a.nombre).localeCompare(String(b.nombre), "es"));
}

// Los dominios de los clientes llegan por snapshots aparte: cuando cambian, se reagrupa lo de Errores.
function refrescarErroresPorClientes() {
    if (!erroresDatos && !erroresVivo) return;
    if (activeTab === "errores" && erroresDatos) renderErrores(); else actualizarBadgeErrores();
}

/* El globito cuenta siempre el mes actual, en vivo (erroresVivo), aunque en la
   pestaña se esté mirando otro mes. */
function actualizarBadgeErrores() {
    const el = document.getElementById("countErrores");
    const datos = erroresVivo || (erroresMes === erroresMesActual() ? erroresDatos : null);
    if (!el || !datos) return;
    const n = erroresResumen(datos).filter(w => !w.oculto).reduce((t, w) => t + w.criticosPend, 0);
    el.textContent = n;
    el.hidden = n === 0;
}

/* Pablo, 9-oct: "la pestaña de errores solo me dice los errores si entro a la
   pestaña". El globito se calculaba una sola vez, al abrir el admin, y no se
   enteraba de los errores que llegaban después (el admin queda abierto todo el
   día). Ahora escucha en vivo los errores del mes y las marcas de resuelto u
   oculto; si la pestaña está mirando el mes actual, se redibuja sola. Las
   señales (errores_pings) siguen siendo las de la última carga: no cambian
   el globito y se escriben con cada visita a las webs. */
let erroresVivo = null;          // { docs, resueltos, ocultos, pings } del mes actual
let erroresVivoMes = null;
let erroresVivoCortes = [];
function escucharErrores() {
    const mes = erroresMesActual();
    if (erroresVivoMes === mes) return;
    erroresVivoCortes.forEach(cortar => cortar());
    erroresVivoMes = mes;
    erroresVivo = null;
    const [y, m] = mes.split("-").map(Number);
    let docs = null, resueltos = null, ocultos = null;
    const aplicar = () => {
        if (!docs || !resueltos) return;
        erroresVivo = { docs, resueltos, ocultos, pings: erroresDatos?.pings || new Map() };
        if (erroresDatos && erroresMes === mes) {
            erroresDatos = { ...erroresVivo, pings: erroresDatos.pings };
            if (activeTab === "errores") renderErrores(); else actualizarBadgeErrores();
            if (activeTab === "mantenimiento") renderMantenimiento();
            return;
        }
        actualizarBadgeErrores();
    };
    const qMes = query(collection(db, "errores_web"),
        where("at", ">=", Timestamp.fromDate(new Date(y, m - 1, 1))),
        where("at", "<", Timestamp.fromDate(new Date(y, m, 1))));
    erroresVivoCortes = [
        onSnapshot(qMes, snap => { docs = snap.docs.map(d => d.data()); aplicar(); },
            e => console.warn("No se pudieron escuchar los errores:", e)),
        onSnapshot(collection(db, "errores_sitios"), snap => {
            resueltos = new Map();
            ocultos = new Set();
            snap.forEach(d => {
                const x = d.data();
                if (x.resueltoHasta?.toDate) resueltos.set(d.id, x.resueltoHasta.toDate());
                if (x.oculto) ocultos.add(d.id);
            });
            aplicar();
        }, e => console.warn("No se pudieron escuchar los errores:", e)),
    ];
}
// Al cambiar de mes, la escucha pasa al mes nuevo.
setInterval(() => { if (currentUser) escucharErrores(); }, 60 * 60 * 1000);

// Mensaje para mandarle al cliente. Solo existe si no queda nada crítico sin resolver:
// no se puede copiar un "ya fue solucionado" mientras haya algo pendiente.
function erroresMensajeCliente(w) {
    const mes = erroresMesNombre(erroresMes);
    const donde = w.dominio ? " (" + w.dominio + ")" : "";
    if (w.criticos === 0) {
        return "Hola! Te cuento que durante " + mes + " no se registraron errores en tu web" + donde + ". Todo funcionó con normalidad y seguimos monitoreándola para que siga así. Cualquier cosa que notes o quieras cambiar, escribime.";
    }
    const uno = w.criticos === 1;
    return "Hola! Te cuento que durante " + mes + " detectamos " + (uno ? "un inconveniente puntual" : w.criticos + " inconvenientes puntuales") + " en tu web" + donde + ", pero " + (uno ? "ya fue solucionado" : "ya fueron solucionados") + " a tiempo. Seguimos monitoreándola para que todo siga en orden. Cualquier duda, escribime.";
}

function erroresHtmlWeb(w) {
    const fechaHora = (d) => d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }) + " " + d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });
    const sinSenal = !w.senal;   // ni un ping ni un error: el script todavía no llegó a esta web
    const estado = w.criticosPend > 0 ? "alerta" : (sinSenal ? "sinsenal" : "ok");
    const titulo = w.criticosPend > 0
        ? w.criticosPend + (w.criticosPend === 1 ? " error crítico sin resolver" : " errores críticos sin resolver")
        : (sinSenal ? "Sin señal todavía" : (w.criticos > 0 ? "Todo resuelto" : (w.menores ? "Sin errores críticos" : "Sin errores")));
    const nota = w.criticosPend === 0 && w.criticos > 0 ? w.criticos + (w.criticos === 1 ? " solucionado" : " solucionados") : "";
    const abierto = erroresAbiertos.has(w.id);
    // El archivo y la línea donde saltó un error de código: por dónde empezar a arreglarlo.
    const dondeSalto = (g) => {
        if ((g.tipo !== "error" && g.tipo !== "promesa") || !/^https?:/i.test(g.src || "")) return "";
        const archivo = String(g.src).split(/[?#]/)[0].split("/").pop();
        return archivo ? " · " + escapeHtml(archivo) + (g.line ? ":" + g.line : "") : "";
    };
    const veces = (g) => g.count + (g.count === 1 ? " vez" : " veces") + " · última " + fechaHora(g.last) + (g.url ? " · " + escapeHtml(g.url) : "");
    const criticos = w.grupos.filter(g => g.criticos > 0);
    const menores = w.grupos.filter(g => g.criticos === 0);
    const filas = criticos.map(g => (
        '<li class="err-item err-item--alto' + (g.critPend === 0 ? " err-item--resuelto" : "") + '">' +
          '<div class="err-item-msg">' + escapeHtml(g.msg) + '</div>' +
          (g.detalle ? '<div class="err-item-motivo">Respondió: ' + escapeHtml(g.detalle) + '</div>' : "") +
          '<div class="err-item-meta">Crítico · ' + escapeHtml(g.que) + ' · ' + veces(g) + dondeSalto(g) + (g.critPend === 0 ? " · resuelto" : "") + '</div>' +
        '</li>'
    )).join("");
    const filasMenores = menores.map(g => (
        '<li class="err-item err-item--bajo">' +
          '<div class="err-item-msg">' + escapeHtml(g.msg) + '</div>' +
          '<div class="err-item-meta">Menor · ' + escapeHtml(g.porQue) + ' · ' + veces(g) + '</div>' +
        '</li>'
    )).join("");
    const listaMenores = filasMenores
        ? '<details class="err-menores"' + (erroresMenoresAbiertos.has(w.id) ? " open" : "") + '><summary>' + menores.length + (menores.length === 1 ? " aviso menor" : " avisos menores") +
          ' <small>· no cuentan: navegadores viejos, conexiones que se cortan, imágenes, servicios externos</small></summary>' +
          '<ul class="err-lista">' + filasMenores + '</ul></details>'
        : "";
    const cuerpo = filas
        ? '<ul class="err-lista">' + filas + '</ul>' + listaMenores
        : (filasMenores ? '<p class="err-ninguno">Ningún error crítico en ' + escapeHtml(erroresMesNombre(erroresMes)) + '.</p>' + listaMenores : "");
    const vacio = sinSenal && w.propia
        ? '<p class="muted">Todavía nadie abrió las páginas de gokywebs.com con el monitoreo puesto (inicio, formulario, presupuestos, pagos y planes). Aparece apenas entre alguien.</p>'
        : sinSenal
        ? '<p class="muted">Esta web todavía no avisó nunca. Pegá <code>&lt;script src="https://gokywebs.com/err/err.js" defer&gt;&lt;/script&gt;</code> en su &lt;head&gt; y entrá una vez a la web; los sitios de prueba (vercel.app, localhost) no cuentan, tiene que estar en su dominio.</p>'
        : '<p class="muted">Ningún error registrado en ' + escapeHtml(erroresMesNombre(erroresMes)) + '.</p>';
    const copiarOff = w.criticosPend > 0 || sinSenal;
    const copiarMotivo = w.criticosPend > 0 ? "Marcá los errores como resueltos antes de avisarle al cliente" : "Todavía no hay señal de esta web";
    return '<div class="err-site err-site--' + estado + '" data-web="' + escapeHtml(w.id) + '">' +
      '<div class="err-head">' +
        '<button type="button" class="err-toggle" data-err-toggle aria-expanded="' + abierto + '">' +
          '<span class="err-dot" aria-hidden="true"></span>' +
          '<span class="err-nombre">' + escapeHtml(w.nombre) + (w.mant ? ' <span class="err-mant" title="Está en Mantenimiento">Mantenimiento</span>' : "") + (w.persona ? ' <small>· ' + escapeHtml(w.persona) + '</small>' : "") + (w.dominio && w.dominio !== w.nombre ? ' <small>· ' + escapeHtml(w.dominio) + '</small>' : "") + '</span>' +
          '<span class="err-estado">' + escapeHtml(titulo) + (nota ? ' <small>· ' + nota + '</small>' : "") +
            (w.menores ? ' <small>· ' + w.menores + (w.menores === 1 ? " aviso menor" : " avisos menores") + '</small>' : "") + '</span>' +
        '</button>' +
        '<div class="err-acciones">' +
          (w.oculto ? '<button type="button" class="btn-ghost" data-err-mostrar>Volver a mostrar</button>' : "") +
          (!w.oculto && w.criticosPend > 0 ? '<button type="button" class="btn-ghost" data-err-resolver>Marcar resueltos</button>' : "") +
          (!w.oculto && !w.propia ? '<button type="button" class="btn-ghost" data-err-copiar' + (copiarOff ? ' disabled title="' + copiarMotivo + '"' : "") + '>Copiar mensaje</button>' : "") +
          (!w.oculto ? '<button type="button" class="btn-ghost" data-err-ocultar title="Sacarla de la lista">Ocultar</button>' : "") +
        '</div>' +
      '</div>' +
      '<div class="err-detalle"' + (abierto ? "" : " hidden") + '>' +
        (w.senal ? '<p class="err-senal">Última señal: ' + fechaHora(w.senal) + '</p>' : "") +
        (cuerpo || vacio) +
      '</div></div>';
}

function renderErrores() {
    const cont = document.getElementById("erroresLista");
    if (!cont || !erroresDatos) return;
    actualizarBadgeErrores();
    const todas = erroresResumen();
    const webs = todas.filter(w => !w.oculto);
    const ocultas = todas.filter(w => w.oculto);
    if (!todas.length) {
        cont.innerHTML = '<p class="muted">Todavía no hay webs. Cargá el dominio de cada cliente (campo Dominio) y pegá en el &lt;head&gt; de su web: <code>&lt;script src="https://gokywebs.com/err/err.js" defer&gt;&lt;/script&gt;</code>. Aparecen solas.</p>';
        return;
    }
    const ocultasAbiertas = !!cont.querySelector(".err-ocultas")?.open;
    // Los avisos menores que estaban desplegados siguen así (la lista se redibuja sola en vivo).
    cont.querySelectorAll(".err-site").forEach(b => {
        const menores = b.querySelector(".err-menores");
        if (menores?.open) erroresMenoresAbiertos.add(b.dataset.web);
        else if (menores) erroresMenoresAbiertos.delete(b.dataset.web);
    });
    cont.innerHTML =
        (webs.length ? webs.map(erroresHtmlWeb).join("") : '<p class="muted">Todas las webs están ocultas.</p>') +
        (ocultas.length
            ? '<details class="err-otras err-ocultas"' + (ocultasAbiertas ? " open" : "") + '>' +
              '<summary>Webs ocultas <span class="pill-count">' + ocultas.length + '</span><small class="muted"> · no suman al contador; abrí una y tocá «Volver a mostrar»</small></summary>' +
              ocultas.map(erroresHtmlWeb).join("") + '</details>'
            : "");
    // Llegó desde Mantenimiento (_mantErroresHTML): esa web, desplegada y a la vista.
    if (erroresIrA && erroresMes === erroresMesActual()) {
        const box = [...cont.querySelectorAll(".err-site")].find(b => b.dataset.web === erroresIrA);
        erroresIrA = null;
        if (box) {
            box.scrollIntoView({ block: "center" });
            box.classList.add("err-site--destacada");
            setTimeout(() => box.classList.remove("err-site--destacada"), 1800);
        }
    }
}

/* Aviso flotante abajo (4-nov), con un botón opcional «Deshacer». Lo lee el lector de
   pantalla (role="status") y se va solo a los `ms` milisegundos. */
function mostrarAviso(texto, { deshacer = null, ms = 6000 } = {}) {
    let caja = document.getElementById("avisoFlotante");
    if (!caja) {
        caja = document.createElement("div");
        caja.id = "avisoFlotante";
        caja.className = "aviso-flotante";
        caja.setAttribute("role", "status");
        caja.setAttribute("aria-live", "polite");
        document.body.appendChild(caja);
    }
    clearTimeout(caja._timer);
    caja.innerHTML = `<span>${escapeHtml(texto)}</span>${deshacer ? `<button type="button" class="btn-ghost btn-xs">Deshacer</button>` : ""}`;
    caja.hidden = false;
    const cerrar = () => { caja.hidden = true; };
    caja.querySelector("button")?.addEventListener("click", async () => { cerrar(); await deshacer(); });
    caja._timer = setTimeout(cerrar, ms);
}

document.getElementById("erroresRecargarBtn")?.addEventListener("click", () => cargarErrores());
document.getElementById("erroresMes")?.addEventListener("change", () => cargarErrores());
document.getElementById("erroresLista")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    const box = btn?.closest(".err-site");
    if (!btn || !box || !erroresDatos) return;
    const id = box.dataset.web;
    if (btn.hasAttribute("data-err-toggle")) {
        if (erroresAbiertos.has(id)) erroresAbiertos.delete(id); else erroresAbiertos.add(id);
        const abierto = erroresAbiertos.has(id);
        btn.setAttribute("aria-expanded", String(abierto));
        box.querySelector(".err-detalle").hidden = !abierto;
    } else if (btn.hasAttribute("data-err-resolver")) {
        btn.disabled = true;
        try {
            const ahora = Timestamp.now();
            const antes = erroresDatos.resueltos.get(id) || null;   // para «Deshacer» (4-nov)
            await setDoc(doc(db, "errores_sitios", id), { resueltoHasta: ahora, updatedAt: serverTimestamp() }, { merge: true });
            erroresDatos.resueltos.set(id, ahora.toDate());
            renderErrores();
            const nombre = erroresResumen().find(x => x.id === id)?.nombre || id;
            mostrarAviso(`${nombre}: errores marcados como resueltos.`, {
                deshacer: async () => {
                    try {
                        // Sin fecha anterior, el 1-1-1970: cuenta todo como pendiente, igual que nunca resuelto.
                        await setDoc(doc(db, "errores_sitios", id), { resueltoHasta: antes ? Timestamp.fromDate(antes) : Timestamp.fromMillis(0), updatedAt: serverTimestamp() }, { merge: true });
                        if (antes) erroresDatos.resueltos.set(id, antes); else erroresDatos.resueltos.delete(id);
                        renderErrores();
                    } catch (err) {
                        console.error(err);
                        alert("No se pudo deshacer.");
                    }
                },
            });
        } catch (err) {
            console.error(err);
            btn.disabled = false;
            alert("No se pudo marcar como resuelto.");
        }
    } else if (btn.hasAttribute("data-err-ocultar")) {
        const nombre = erroresResumen().find(x => x.id === id)?.nombre || id;
        if (!confirm(`¿Ocultar "${nombre}" de Errores?

Deja de aparecer en la lista y no suma al contador. Podés volver a mostrarla desde «Webs ocultas», al final de la lista.`)) return;
        btn.disabled = true;
        try {
            await setDoc(doc(db, "errores_sitios", id), { oculto: true, updatedAt: serverTimestamp() }, { merge: true });
            erroresDatos.ocultos.add(id);
            renderErrores();
        } catch (err) {
            console.error(err);
            btn.disabled = false;
            alert("No se pudo ocultar.");
        }
    } else if (btn.hasAttribute("data-err-mostrar")) {
        btn.disabled = true;
        try {
            await setDoc(doc(db, "errores_sitios", id), { oculto: false, updatedAt: serverTimestamp() }, { merge: true });
            erroresDatos.ocultos.delete(id);
            renderErrores();
        } catch (err) {
            console.error(err);
            btn.disabled = false;
            alert("No se pudo volver a mostrar.");
        }
    } else if (btn.hasAttribute("data-err-copiar")) {
        const w = erroresResumen().find(x => x.id === id);
        if (!w) return;
        const original = btn.textContent;
        try {
            await writeTextToClipboard(erroresMensajeCliente(w));
            btn.textContent = "¡Copiado!";
        } catch (err) {
            console.error(err);
            btn.textContent = "No se pudo copiar";
        }
        setTimeout(() => { btn.textContent = original; }, 1600);
    }
});

/* La ficha de Clientes de un contacto de wabot, o null. La comparten
   Contactos y clientes y Por anuncio, así "pasaron a Cliente" da lo mismo en
   las dos. Clientes reales (no prospectos en seguimiento), por teléfono
   normalizado contra el tel crudo de wabot.
   En Instagram, tel es el ID de la cuenta (podía tener 16 dígitos), no un
   teléfono: cruzar eso nunca matcheaba. tel_whatsapp es el WhatsApp real si lo
   dejó (o el mismo tel, en whatsapp). Pablo, 9-oct: "Suan Baby no aparece en
   Inversión". El WhatsApp que dejó en el form no era el del chat, y solo se
   probaba ese. Ahora va primero la ficha a la que se le presentó la demo
   (cliente_id) y después los dos teléfonos.
   Pablo, 28-oct: "Fresa store figura en esta semana porque pagó esta semana pero
   es un cliente viejo". Un cliente que ya lo era antes de la semana en que escribió
   por primera vez (seña del 2-sep, charla del 26-oct) no es conversión de ese
   contacto: no cuenta en ninguna semana ni anuncio. */
function buscadorClienteDeContacto() {
    const clientePorTel = new Map();
    const clientePorId = new Map();
    const fichasPorTel = new Map();
    for (const c of (clients || [])) {
        if (getEstado(c) !== "cliente") continue;
        /* 1-dic, Pablo: «thetravel edit … no entra en inversión». La casilla «No cuenta en
           Inversión» de la ficha (fueraDeInversion) la saca del cruce con los contactos:
           ni Contactos y clientes ni Por anuncio la cuentan como venta. */
        if (c.fueraDeInversion) continue;
        clientePorId.set(c.id, c);
        const t = cleanArgPhone(c.telefono);
        if (t.length >= 8 && !clientePorTel.has(t)) clientePorTel.set(t, c);
        if (t.length >= 8) fichasPorTel.set(t, [...(fichasPorTel.get(t) || []), c]);
    }
    const buscar = (k) => {
        const tels = [k.tel_whatsapp, k.canal === "instagram" ? "" : k.tel]
            .map(cleanArgPhone).filter(t => t.length >= 8);
        const c = (k.cliente_id && clientePorId.get(k.cliente_id))
            || tels.map(t => clientePorTel.get(t)).find(Boolean) || null;
        const ts = Number(k.inicio_ts ?? k.ts) || 0;   // Por anuncio lo manda como ts
        const desde = c && ts ? fechaPasoACliente(c) : null;
        if (desde && _diaDe(desde) < semanaClave(ts)) return null;
        return c;
    };
    /* Pablo, 27-nov: «fecopach y acpu es misma persona que ahorramismo, poner en misma fecha
       para inversión». Una persona puede tener varias fichas con el mismo teléfono (Jorge: NSTN /
       Ahorra Mismo, ACPU y FEDCOPACH), pero el chat es uno solo. Las otras fichas cuentan como
       ventas de la misma semana en que escribió por primera vez: devuelve [la del contacto, ...otras]. */
    buscar.todas = (k) => {
        const c = buscar(k);
        if (!c) return [];
        const t = cleanArgPhone(c.telefono);
        return [c, ...(fichasPorTel.get(t) || []).filter(x => x.id !== c.id)];
    };
    return buscar;
}

/* 30-nov: Pablo «las webs que dimos y que daremos de baja, que no hayan llegado al tercer pago, que se
   borren de Inversión como suscriptor adquirido. Pero que la plata ingresada cuente como ingreso en el
   cálculo. Considerá también el costo de la obtención».
   Una web del plan mensual dada de baja (Mantenimiento → Bajas, o la ficha con la suscripción en "baja")
   que pagó menos de PAGOS_PARA_SER_SUSCRIPTOR meses no suma ingreso mensual: lo que llegó a pagar se
   resta del costo, como un pago único, y su semana sigue cargando el gasto y los $10.000 de su página.
   Devuelve { pagos, cobrado } si es una de esas, o null si cuenta como suscriptor. */
const PAGOS_PARA_SER_SUSCRIPTOR = 3;
function _bajaSinTercerPago(doc) {
    if (!doc || modalidadDe(doc) !== "mensual") return null;
    const mant = mantenimientoDeCliente(doc);
    if (doc.estadoSuscripcion !== "baja" && !_esWebDeBaja(doc, mant, [doc.proyecto, doc.nombre])) return null;
    const p = _pagosHechosMensual(doc, mant);
    if (!p) return null;   // todavía no se leyó Mercado Pago: sigue como estaba hasta saberlo
    return p.pagos < PAGOS_PARA_SER_SUSCRIPTOR ? p : null;
}
/* Cuántos meses pagó un cliente del plan mensual y cuánta plata entró ({ pagos, cobrado }; null si
   depende de Mercado Pago y todavía no se leyó).
   - Con su suscripción de Mercado Pago (el ID): los meses distintos con un cobro aprobado, neto de devoluciones.
   - Paga por afuera: el cobro del alta y, de ahí en adelante, cada mes marcado como pagado («💵 Pagó» →
     `pagadoHasta`, o de antes de PF_PAGADOS_HASTA), lo mismo que Mantenimiento → Este mes.
   - Sin ninguna de las dos: no se sabe, cero. */
function _pagosHechosMensual(doc, mant) {
    const porFuera = doc.pagaPorFuera === true || mant?.pagaPorFuera === true;
    const pre = String(doc.preapprovalId || mant?.preapprovalId || "").trim();
    if (pre && !porFuera) {
        if (!ingresosMp) return null;
        const meses = new Set();
        let cobrado = 0;
        for (const c of (ingresosMp.cobros || [])) {
            const neto = (Number(c.monto) || 0) - (Number(c.devuelto) || 0);
            if (!(neto > 0) || !c.dia || String(c.suscripcion || "") !== pre) continue;
            meses.add(String(c.dia).slice(0, 7));
            cobrado += neto;
        }
        return { pagos: meses.size, cobrado };
    }
    if (!porFuera) return { pagos: 0, cobrado: 0 };
    const desde = mantToDate(doc.suscripcionDesde) || mantToDate(mant?.createdAt);
    if (!desde) return { pagos: 0, cobrado: 0 };
    const alta = _diaAlta(desde), hoy = _diaDe(new Date());
    const hasta = [String(doc.pagadoHasta || ""), String(mant?.pagadoHasta || ""), PF_PAGADOS_HASTA].sort().pop();
    const dia = Number(doc.diaCobro) || Number(mant?.diaCobro) || Number(alta.slice(8)) || 1;
    const [y, m] = alta.split("-").map(Number);
    let pagos = 0;
    for (let i = 0; i < 60; i++) {
        const ymd = i === 0 ? alta : _ymdDelMes(y, m - 1 + i, dia);
        if (ymd > hoy || (i > 0 && ymd > hasta)) break;
        pagos++;
    }
    return { pagos, cobrado: pagos * (_num(doc.montoMensual) || _num(mant?.monto)) };
}

/* 3-dic, Pablo: «tendría que sumar a inversión también» (Piscione: pago único + mantenimiento de
   $15.000 por suscripción). Un cliente de pago único o anual que además paga mantenimiento mensual
   (su suscriptor en Mantenimiento, activo y sin baja ni pausa) suma ese monto al ingreso mensual,
   igual que un suscriptor; la venta se sigue restando del costo como pago único. 0 si no paga.
   Solo el suscriptor atado a esta web (el ID de la suscripción o el mismo completado), no el que
   comparte teléfono: NAT Training y D.Sur son de la misma persona y el mantenimiento es de D.Sur. */
function _mantMensualDePagoUnico(doc) {
    if (!doc || modalidadDe(doc) === "mensual") return 0;
    const pre = String(doc.preapprovalId || "").trim();
    const comp = String(doc.completadoId || "").trim();
    const m = mantenimiento.find(x => (pre && (x.id === pre || String(x.preapprovalId || "").trim() === pre))
        || (comp && String(x.completadoId || "").trim() === comp));
    if (!m || (m.estado && m.estado !== "activo") || avisoMantDe(m)) return 0;
    return _num(m.monto);
}

/* Los números de costo de una semana (o de varias sumadas: ver calcRangoInversion). */
function calcSemanaInversion(s, key) {
    // Cada ficha de la persona es una venta (y una página hecha), aunque el contacto sea uno.
    const convertidos = s.contactos.filter(c => c._esCliente)
        .flatMap(c => [c, ...(c._fichasExtra || []).map(f => ({ ...c, nombre: f.proyecto || f.nombre || c.nombre, _clienteDoc: f, _clienteDesde: fechaPasoACliente(f), _fichaExtra: true }))])
        .sort((a, b) => (b._clienteDesde?.getTime() || 0) - (a._clienteDesde?.getTime() || 0));

    // El costo por suscriptor solo se reparte entre los de plan mensual: un
    // pago único o anual ya se pagó solo, así que su plata se resta del
    // gasto antes de repartir el resto entre los que quedan suscriptos
    // (Pablo, 26-sep: "si hay clientes que hicieron pago único o anual,
    // que ese precio se descuente").
    // 30-nov: los mensuales dados de baja antes del tercer pago no son suscriptores; lo que pagaron se resta igual.
    for (const c of convertidos) c._bajaInv = _bajaSinTercerPago(c._clienteDoc);
    const bajas = convertidos.filter(c => c._bajaInv);
    const suscriptores = convertidos.filter(c => modalidadDe(c._clienteDoc) === "mensual" && !c._bajaInv);
    const pagoUnico = convertidos.filter(c => modalidadDe(c._clienteDoc) !== "mensual");
    const sumaBajas = bajas.reduce((acc, c) => acc + c._bajaInv.cobrado, 0);
    const sumaPagoUnico = pagoUnico.reduce((acc, c) => acc + pagoUnicoDe(c._clienteDoc).cobrado, 0) + sumaBajas;
    const gastoSemana = gastoSemanaInversion(key);
    const gastoIngresado = gastoSemana.ingresado;
    const gasto = gastoSemana.total;   // el que cuenta en todas las cuentas
    // Los $10.000 por cada cliente de la semana (la página hecha) son un hecho:
    // van siempre sumados al gasto, y el costo se reparte sobre ese total
    // (Pablo, 10-oct).
    const extraPaginas = COSTO_POR_PAGINA * convertidos.length;
    const gastoTotal = gasto + extraPaginas;
    const costoNeto = Math.max(0, gastoTotal - sumaPagoUnico);
    // El costo ya no se reparte por suscriptor sino por cada $27.100 de ingreso
    // mensual: costo neto ÷ (ingreso mensual de los suscriptos ÷ 27.100) (Pablo, 12-oct).
    const ingresoMensual = suscriptores.reduce((acc, c) => acc + _num(c._clienteDoc.montoMensual), 0)
        + pagoUnico.reduce((acc, c) => acc + _mantMensualDePagoUnico(c._clienteDoc), 0);
    const tramos = ingresoMensual / INGRESO_MENSUAL_BASE;
    const costoPorSuscriptor = tramos > 0 ? costoNeto / tramos : null;
    // Lo mismo, pero restando el total de cada venta anual/única y no solo lo
    // cobrado hasta ahora (la seña); va al lado del cálculo de arriba (Pablo, 10-oct).
    const sumaVentaTotal = pagoUnico.reduce((acc, c) => { const p = pagoUnicoDe(c._clienteDoc); return acc + Math.max(p.precio, p.cobrado); }, 0) + sumaBajas;
    const costoNetoTotal = Math.max(0, gastoTotal - sumaVentaTotal);
    const costoPorSuscriptorTotal = tramos > 0 ? costoNetoTotal / tramos : null;
    return { convertidos, suscriptores, pagoUnico, bajas, sumaBajas, sumaPagoUnico, gastoSemana, gastoIngresado, gasto, extraPaginas, gastoTotal, costoNeto, ingresoMensual, tramos, costoPorSuscriptor, sumaVentaTotal, costoNetoTotal, costoPorSuscriptorTotal };
}

/* Promedio de un rango (Pablo, 22-oct): suma lo de cada semana entera que toca el
   rango (gasto + $10.000 por página, menos lo ya cobrado en pago único/anual) y lo
   reparte entre los tramos de $27.100 de ingreso mensual de todos los suscriptos. */
let inversionRango = { desde: "2026-10-04", hasta: "" };
let inversionRangoAbierto = false;
function calcRangoInversion(semanas, desde, hasta) {
    const k0 = semanaClave(new Date(desde + "T12:00:00").getTime() / 1000), k1 = semanaClave(new Date(hasta + "T12:00:00").getTime() / 1000);
    const r = { semanas: 0, contactos: 0, clientes: 0, suscripciones: 0, bajas: 0, sumaBajas: 0, anuales: 0, unicos: 0, gastoTotal: 0, sumaPagoUnico: 0, sumaVentaTotal: 0, costoNeto: 0, costoNetoTotal: 0, ingresoMensual: 0 };
    for (const key of Array.from(semanas.keys()).sort()) {
        if (key < k0 || key > k1) continue;
        const s = semanas.get(key), c = calcSemanaInversion(s, key);
        r.semanas++; r.contactos += s.contactos.length; r.clientes += c.convertidos.length;
        for (const cv of c.convertidos) {
            const mod = modalidadDe(cv._clienteDoc);
            if (cv._bajaInv) { r.bajas++; r.sumaBajas += cv._bajaInv.cobrado; }
            else if (mod === "mensual") r.suscripciones++; else if (mod === "unico") r.anuales++; else if (mod === "propia") r.unicos++;
        }
        r.gastoTotal += c.gastoTotal; r.sumaPagoUnico += c.sumaPagoUnico; r.sumaVentaTotal += c.sumaVentaTotal;
        r.costoNeto += c.costoNeto; r.costoNetoTotal += c.costoNetoTotal; r.ingresoMensual += c.ingresoMensual;
    }
    r.tramos = r.ingresoMensual / INGRESO_MENSUAL_BASE;
    r.porTramo = r.tramos > 0 ? r.costoNeto / r.tramos : null;
    r.porTramoTotal = r.tramos > 0 ? r.costoNetoTotal / r.tramos : null;
    return r;
}
function rangoInversionHtml(semanas) {
    const hoy = _diaDe(new Date());
    const rg = inversionRango;
    if (!rg.hasta) rg.hasta = hoy;
    const r = calcRangoInversion(semanas, rg.desde, rg.hasta);
    const n = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
    const verde = "var(--accent-green,#4ade80)";
    const tarjeta = (titulo, valor, detalle, color = verde) => `<div class="inv-card"><span class="inv-card-titulo">${titulo}</span><span class="inv-card-valor"${color ? ` style="color:${color}"` : ""}>${valor}</span><span class="inv-card-detalle">${detalle}</span></div>`;
    // Cuántos de los que pasaron a Cliente en el rango eligió cada forma de pago (Pablo, 24-oct).
    const cantidades = tarjeta("Suscripciones", r.suscripciones, "plan mensual", "")
        + tarjeta("Pago anual", r.anuales, "plan anual", "")
        + tarjeta("Pago único", r.unicos, "web propia", "")
        + (r.bajas ? tarjeta("De baja", r.bajas, `antes del ${PAGOS_PARA_SER_SUSCRIPTOR}.er pago · pagaron ${fmtMoney(r.sumaBajas)}, se restan del costo`, "") : "");
    const divisor = r.tramos > 0 ? ` ÷ ${n(r.tramos)} (${fmtMoney(r.ingresoMensual)} de ingreso mensual ÷ ${fmtMoney(INGRESO_MENSUAL_BASE)})` : " · sin ingreso mensual todavía";
    const por = `Por cada ${fmtMoney(INGRESO_MENSUAL_BASE)} de ingreso mensual`;
    const tarjetas = r.gastoTotal > 0 ? tarjeta(`${por} · según lo cobrado (seña)`, r.tramos > 0 ? fmtMoney(r.porTramo) + enDolares(r.porTramo) : "—",
        `Gasto + páginas ${fmtMoney(r.gastoTotal)}, se restan ${fmtMoney(r.sumaPagoUnico)} → costo neto ${fmtMoney(r.costoNeto)}` + divisor)
        + (r.sumaVentaTotal > r.sumaPagoUnico ? tarjeta(`${por} · según el total de la venta`, r.tramos > 0 ? fmtMoney(r.porTramoTotal) + enDolares(r.porTramoTotal) : "—",
        `Se restan ${fmtMoney(r.sumaVentaTotal)} → costo neto ${fmtMoney(r.costoNetoTotal)}` + divisor) : "") : "";
    const rapidos = [["Desde el 04-oct", "2026-10-04"], ["Últimos 30 días", ymdAgregarDias(hoy, -29)]];
    // Arranca minimizado y se expande con un clic; queda como lo dejó al redibujar (Pablo, 24-oct).
    return `<details class="card2 inv-rango" data-inv-rango-panel${inversionRangoAbierto ? " open" : ""}>
        <summary><strong>Promedio de un rango</strong> <span class="muted">· ${r.clientes} cliente${r.clientes === 1 ? "" : "s"}: ${r.suscripciones} suscripci${r.suscripciones === 1 ? "ón" : "ones"}, ${r.anuales} anual${r.anuales === 1 ? "" : "es"}, ${r.unicos} pago${r.unicos === 1 ? "" : "s"} único${r.unicos === 1 ? "" : "s"}${r.bajas ? `, ${r.bajas} de baja` : ""}</span></summary>
        <p class="muted" style="margin:4px 0 10px">Suma todas las semanas (enteras, de domingo a sábado) que toca el rango: ${r.semanas} semana${r.semanas === 1 ? "" : "s"} · ${r.contactos} contactos · ${r.clientes} pasaron a Cliente.</p>
        <div class="anu-rango">
            <label class="muted">Desde <input type="date" data-inv-rango-desde value="${rg.desde}" max="${rg.hasta}"></label>
            <label class="muted">Hasta <input type="date" data-inv-rango-hasta value="${rg.hasta}" min="${rg.desde}" max="${hoy}"></label>
            ${rapidos.map(([l, d]) => `<button type="button" class="seg-chip${d === rg.desde && rg.hasta === hoy ? " active" : ""}" data-inv-rango-rapido="${d}">${l}</button>`).join("")}
        </div>
        <div class="inv-cards">${cantidades}</div>
        <div class="inv-cards">${tarjetas || '<p class="muted">Sin gasto cargado en ese rango.</p>'}</div>
    </details>`;
}
function renderInversion() {
    const chips = document.getElementById("inversionSemanas");
    const cont = document.getElementById("inversionContent");
    if (!chips || !cont) return;
    if (!inversionContactos) { cont.innerHTML = '<p class="muted">Cargando…</p>'; return; }

    const clienteDe = buscadorClienteDeContacto();
    const semanas = new Map();
    for (const c of inversionContactos) {
        const key = semanaClave(c.inicio_ts);
        if (!semanas.has(key)) semanas.set(key, { desde: key, hasta: ymdAgregarDias(key, 6), contactos: [], clientesN: 0 });
        const s = semanas.get(key);
        const [clienteMatch, ...fichasExtra] = clienteDe.todas(c);
        c._esCliente = !!clienteMatch;
        c._clienteDoc = clienteMatch || null;
        c._clienteDesde = clienteMatch ? fechaPasoACliente(clienteMatch) : null;
        c._fichasExtra = fichasExtra;
        if (c._esCliente) s.clientesN++;
        s.contactos.push(c);
    }

    const claves = Array.from(semanas.keys()).sort().reverse();   // más reciente primero
    if (!claves.length) { chips.innerHTML = ""; cont.innerHTML = '<p class="muted">Todavía no hay contactos registrados.</p>'; return; }
    if (inversionSemanaSel === null) inversionSemanaSel = claves[0];

    /* 4-nov (rediseño): en vez de un chip por semana (crecía sin fin), un gráfico de las últimas
       semanas —contactos, y cuántos pasaron a Cliente— donde se toca la semana; las más viejas, en el
       desplegable. Las cuentas son las mismas (calcSemanaInversion). */
    const visibles = claves.slice(0, 12).reverse();   // de la más vieja a la más nueva
    const maxC = Math.max(1, ...visibles.map(k => semanas.get(k).contactos.length));
    chips.innerHTML = `
        <div class="card2 inv-grafico">
            <div class="card2-head">
                <h2>Semana a semana <small>contactos y cuántos pasaron a Cliente</small></h2>
                <div class="inv-grafico-acc">
                    <span class="meter-leyenda"><span><i class="meter-ok"></i>Pasaron a Cliente</span><span><i style="background:rgba(96,165,250,.45)"></i>Resto de los contactos</span></span>
                    <select id="invSemanaSel" class="inv-semana-sel" aria-label="Elegir semana">
                        <option value="todas"${inversionSemanaSel === "todas" ? " selected" : ""}>Todas las semanas</option>
                        ${claves.map(k => `<option value="${k}"${inversionSemanaSel === k ? " selected" : ""}>${fechaCorta(k)} a ${fechaCorta(ymdAgregarDias(k, 6))} · ${semanas.get(k).contactos.length} contactos</option>`).join("")}
                    </select>
                </div>
            </div>
            <div class="ig-barras">
                ${visibles.map(k => {
                    const sm = semanas.get(k);
                    const n = sm.contactos.length, cl = sm.clientesN;
                    const g = gastoSemanaInversion(k).total;
                    const tip = `${fechaCorta(k)} a ${fechaCorta(ymdAgregarDias(k, 6))}: ${n} contacto${n === 1 ? "" : "s"} · ${cl} pasaron a Cliente${g ? ` · gasto ${fmtMoney(g)}` : ""}`;
                    return `<button type="button" class="ig-col${inversionSemanaSel === k ? " sel" : ""}" data-inv-semana="${k}" aria-label="${escapeHtml(tip)}" data-tip="${escapeHtml(tip)}">
                        <span class="ig-valor">${inversionSemanaSel === k ? n : ""}</span>
                        <span class="ig-zona"><span class="ig-pila" style="height:${Math.max(3, Math.round(n / maxC * 100))}%">
                            ${n - cl > 0 ? `<span class="ig-resto" style="flex:${n - cl}"></span>` : ""}${cl > 0 ? `<span class="ig-cli" style="flex:${cl}"></span>` : ""}
                        </span></span>
                        <span class="ig-fecha">${fechaCorta(k)}</span>
                    </button>`;
                }).join("")}
            </div>
        </div>`;
    chips.querySelectorAll("[data-inv-semana]").forEach(b => b.addEventListener("click", () => { inversionSemanaSel = b.dataset.invSemana; renderInversion(); }));
    chips.querySelector("#invSemanaSel").addEventListener("change", e => { inversionSemanaSel = e.target.value; renderInversion(); });

    const aMostrar = inversionSemanaSel === "todas" ? claves : claves.filter(k => k === inversionSemanaSel);
    cont.innerHTML = gastoMetaEstadoHtml();
    for (const key of aMostrar) {
        const s = semanas.get(key);
        const { convertidos, suscriptores, pagoUnico, bajas, sumaBajas, sumaPagoUnico, gastoSemana, gastoIngresado, gasto, extraPaginas, gastoTotal, costoNeto, ingresoMensual, tramos, costoPorSuscriptor, sumaVentaTotal, costoNetoTotal, costoPorSuscriptorTotal } = calcSemanaInversion(s, key);

        // La columna Costo de cada cliente se sacó (Pablo, 11-oct): el costo queda en los cuadritos.
        const filas = convertidos.map(c => {
            const mod = modalidadDe(c._clienteDoc);
            // El plan anual y el pago único muestran el total de la venta, no la seña (Pablo, 11-oct).
            const pu = pagoUnicoDe(c._clienteDoc);
            const ventaTotal = mod === "unico" || mod === "propia" ? Math.max(pu.precio, pu.cobrado) : 0;
            const bj = c._bajaInv;
            const paga = bj ? bj.cobrado : mod === "mensual" ? _num(c._clienteDoc.montoMensual) : ventaTotal || pu.cobrado;
            const mantMes = bj ? 0 : _mantMensualDePagoUnico(c._clienteDoc);
            const pagaDetalle = (bj
                ? `<div class="muted" style="font-size:11.5px">de baja · ${bj.pagos ? `pagó ${bj.pagos} mes${bj.pagos === 1 ? "" : "es"}, ${fmtMoney(bj.cobrado)}` : "no llegó a pagar"}; no suma ingreso mensual</div>`
                : ventaTotal && pu.cobrado < ventaTotal
                ? `<div class="muted" style="font-size:11.5px">${pu.cobrado ? `cobrado ${fmtMoney(pu.cobrado)}` : "sin cobrar todavía"}</div>` : "")
                + (mantMes ? `<div class="muted" style="font-size:11.5px">+ ${fmtMoney(mantMes)}/mes de mantenimiento (suma al ingreso mensual)</div>` : "");
            const modLabel = bj ? "Mensual · baja" : mod === "mensual" ? "Mensual" : mod === "propia" ? "Pago único" : mod === "unico" ? "Anual" : "—";
            return `
            <tr>
                <td><strong>${escapeHtml(c.nombre || c.tel)}</strong></td>
                <td><span class="canal-pill canal-pill--${c.canal === "instagram" ? "ig" : "wa"}">${c.canal === "instagram" ? "Instagram" : "WhatsApp"}</span></td>
                <td>${escapeHtml(fechaHoraContacto(c.inicio_ts))}</td>
                <td>${escapeHtml(fechaCortaJs(c._clienteDesde))}</td>
                <td><span class="mod-pill mod-pill--${mod || "x"}">${escapeHtml(modLabel)}</span></td>
                <td class="num">${paga ? fmtMoney(paga) : "—"}${pagaDetalle}</td>
            </tr>`;
        }).join("");

        const n = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
        const divisor = tramos > 0
            ? `÷ ${n(tramos)} (${fmtMoney(ingresoMensual)} de ingreso mensual ÷ ${fmtMoney(INGRESO_MENSUAL_BASE)})`
            : `sin ingreso mensual todavía`;
        const nContactos = s.contactos.length;
        const pctConv = nContactos ? Math.round(s.clientesN / nContactos * 100) : 0;
        const costoContacto = nContactos && gasto ? gasto / nContactos : 0;
        const nAnual = pagoUnico.filter(c => modalidadDe(c._clienteDoc) === "unico").length;
        const nUnico = pagoUnico.length - nAnual;

        // De dónde sale el gasto: Meta (solo) o a mano, con lo de Meta al lado para comparar.
        const esSemanaActual = gastoMeta?.hoy && key === ymdAgregarDias(gastoMeta.hoy, -ymdDiaSemana(gastoMeta.hoy));
        let origenGasto = "";
        if (gastoSemana.origen === "meta") {
            origenGasto = `<span class="inv-meta-tag" title="Leído de Meta Ads, sin impuestos. Si escribís otro número, queda el tuyo.">de Meta${esSemanaActual ? " · va hasta hoy" : ""}</span>`;
        } else if (gastoSemana.origen === "manual" && gastoSemana.meta !== null && Math.abs(gastoSemana.meta - gastoIngresado) >= 1) {
            origenGasto = `<span class="inv-meta-tag inv-meta-tag--manual" title="Meta dice ${escapeHtml(fmtMoney(gastoSemana.meta))} sin impuestos (${escapeHtml(fmtMoney(gastoSemana.meta * RECARGO_PUBLICIDAD))} con impuestos)">a mano · Meta ${fmtMoney(gastoSemana.meta)}</span>
                <button type="button" class="btn-ghost btn-xs inv-usar-meta" data-semana="${key}" title="Borra el número cargado a mano y usa el de Meta">Usar el de Meta</button>`;
        } else if (gastoSemana.origen === "manual") {
            origenGasto = `<span class="inv-meta-tag inv-meta-tag--manual">a mano</span>`;
        }
        const detalleGasto = !gastoIngresado ? "Sin gasto cargado" : [
            gastoSemana.recargo ? `× ${String(gastoSemana.recargo).replace(".", ",")} imp. = <strong>${fmtMoney(gasto)}</strong>` : "ya incluye impuestos",
            convertidos.length ? `+ ${fmtMoney(extraPaginas)} de páginas = <strong>${fmtMoney(gastoTotal)}</strong>` : "",
        ].filter(Boolean).join(" ");

        const div = document.createElement("div");
        div.className = "card2 inv-semana";
        div.innerHTML = `
            <div class="card2-head">
                <h2>${fechaCorta(s.desde)} a ${fechaCorta(s.hasta)}</h2>
                <span class="inv-origen">${origenGasto}</span>
            </div>
            <div class="kpis inv-kpis">
                <div class="kpi">
                    <span class="kpi-label">Gasto en publicidad</span>
                    <label class="inv-gasto-edit"><span>$</span><input type="number" min="0" step="1" inputmode="numeric" class="gasto-input"
                        data-semana="${key}" value="${gastoIngresado ? Math.round(gastoIngresado) : ""}" placeholder="0" aria-label="Gasto en publicidad de la semana, sin impuestos"></label>
                    <span class="kpi-sub">${detalleGasto}</span>
                </div>
                <div class="kpi">
                    <span class="kpi-label">Contactos</span>
                    <span class="kpi-valor">${nContactos}</span>
                    <span class="kpi-sub">${costoContacto ? `${fmtMoney(costoContacto)} cada uno` : "—"}</span>
                </div>
                <div class="kpi">
                    <span class="kpi-label"><span class="kpi-dot meter-ok"></span>Pasaron a Cliente</span>
                    <span class="kpi-valor">${s.clientesN} <small>${nContactos ? `${pctConv} %` : ""}</small></span>
                    <span class="kpi-sub">${convertidos.length ? `${suscriptores.length} mensual${suscriptores.length === 1 ? "" : "es"} · ${nAnual} anual${nAnual === 1 ? "" : "es"} · ${nUnico} único${nUnico === 1 ? "" : "s"}${bajas.length ? ` · ${bajas.length} de baja` : ""}` : "Ninguno todavía"}</span>
                </div>
                <div class="kpi inv-kpi-costo">
                    <span class="kpi-label">Costo por cada ${fmtMoney(INGRESO_MENSUAL_BASE)} de ingreso mensual</span>
                    <span class="kpi-valor">${gastoTotal > 0 && tramos > 0 ? fmtMoney(costoPorSuscriptor) + enDolares(costoPorSuscriptor) : "—"}</span>
                    <span class="kpi-sub">${gastoTotal > 0
                        ? `Según lo cobrado: ${sumaPagoUnico > 0 ? `se restan ${fmtMoney(sumaPagoUnico)}${sumaBajas > 0 ? ` (${fmtMoney(sumaBajas)} de las de baja)` : ""} → ` : ""}costo neto ${fmtMoney(costoNeto)} ${divisor}${sumaVentaTotal > sumaPagoUnico && tramos > 0 ? `<br>Según el total de la venta: <strong>${fmtMoney(costoPorSuscriptorTotal)}</strong>` : ""}`
                        : "Sin gasto cargado"}</span>
                </div>
            </div>
            ${convertidos.length ? `
            <div class="table-wrapper inv-tabla">
                <table class="clients-table">
                    <thead><tr><th>Cliente</th><th>Canal</th><th>Primer contacto</th><th>Cliente desde</th><th>Modalidad</th><th class="num">Paga</th></tr></thead>
                    <tbody>${filas}</tbody>
                </table>
            </div>` : `<p class="fx-vacio">Todavía ninguno de esta semana pasó a Cliente.</p>`}`;
        cont.appendChild(div);

        const inputGasto = div.querySelector(".gasto-input");
        inputGasto.addEventListener("change", () => {
            // Tocar el campo de una semana de Meta sin cambiar el número no la pasa a mano.
            if (gastoSemana.origen === "meta" && Number(inputGasto.value) === Math.round(gastoIngresado)) return;
            guardarGastoSemana(key, inputGasto.value);
        });
        div.querySelector(".inv-usar-meta")?.addEventListener("click", () => guardarGastoSemana(key, ""));
    }
    // El promedio de un rango, plegado, abajo de todo.
    {
        const pr = document.createElement("div");
        pr.innerHTML = rangoInversionHtml(semanas);
        cont.appendChild(pr);
        const redibujar = () => renderInversion();
        pr.querySelector("[data-inv-rango-panel]").addEventListener("toggle", e => { inversionRangoAbierto = e.target.open; });
        pr.querySelector("[data-inv-rango-desde]").addEventListener("change", e => { if (e.target.value) { inversionRango.desde = e.target.value; redibujar(); } });
        pr.querySelector("[data-inv-rango-hasta]").addEventListener("change", e => { if (e.target.value) { inversionRango.hasta = e.target.value; redibujar(); } });
        pr.querySelectorAll("[data-inv-rango-rapido]").forEach(b => b.addEventListener("click", () => { inversionRango = { desde: b.dataset.invRangoRapido, hasta: _diaDe(new Date()) }; redibujar(); }));
    }
}

/* ══════════════════════════════════════════════════════════════════════
   Inversión → Por anuncio (Pablo, 9/10-oct: "¿es posible llevar estadísticas
   separadas según el anuncio del que viene la persona?", y la buscó acá). El
   embudo de cada anuncio lo arma el bot (wabot/anuncios-stats.php, por id de
   anuncio y fecha del clic, con lo del log del 24-ago al 25-sep); "Pasaron a
   Cliente" se cruza acá con `clientes`, igual que en Contactos y clientes.
   ══════════════════════════════════════════════════════════════════════ */
let anunciosDatos = null;        // respuesta de anuncios_json (null = no se pidió)
let anunciosError = "";
let anunciosCargando = false;
let anunciosRango = null;        // { desde, hasta } "YYYY-MM-DD"
const anunciosAbiertos = new Set();
function anunciosUltimosDias(dias) {
    const hoy = _diaDe(new Date());
    return { desde: ymdAgregarDias(hoy, -(dias - 1)), hasta: hoy };
}

async function cargarAnuncios(forzar = false) {
    if (!currentUser || anunciosCargando) return;
    if (!anunciosRango) anunciosRango = anunciosUltimosDias(30);
    const r = anunciosRango;
    if (!forzar && anunciosDatos && anunciosDatos.desde === r.desde && anunciosDatos.hasta === r.hasta) { renderAnuncios(); return; }
    anunciosCargando = true;
    anunciosError = "";
    renderAnuncios();
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* el fetch de abajo falla con un error claro */ }
        const q = new URLSearchParams({ accion: "anuncios_json", desde: r.desde, hasta: r.hasta });
        if (forzar) q.set("forzar", "1");   // el gasto de Meta también, aunque sea de hace menos de media hora
        const res = await fetch("../wabot/admin.php?" + q, { credentials: "same-origin" });
        if (!res.ok) throw new Error("El panel del bot devolvió " + res.status);
        anunciosDatos = await res.json();
    } catch (e) {
        console.error(e);
        anunciosError = e.message || "error";
    } finally {
        anunciosCargando = false;
    }
    renderAnuncios();
}

function renderAnuncios() {
    const cont = document.getElementById("invVistaAnuncios");
    if (!cont) return;
    if (!anunciosRango) anunciosRango = anunciosUltimosDias(30);
    const r = anunciosRango;
    const rapidos = [["7 días", anunciosUltimosDias(7)], ["30 días", anunciosUltimosDias(30)], ["90 días", anunciosUltimosDias(90)],
                     ["Desde el 24-ago", { desde: "2026-08-24", hasta: _diaDe(new Date()) }]];
    let html = `
        <p class="muted">De qué anuncio vino cada persona (Meta manda el id del anuncio con el primer mensaje después del clic) y hasta dónde llegó. Cada una cuenta en la fecha del clic, y los porcentajes son sobre las que escribieron desde ahí. "Hicieron boceto" son las que completaron el formulario de la demo (o llegaron más lejos). "Pasaron a Cliente" es el mismo cruce que en Contactos y clientes. Tocá un anuncio para ver sus contactos. Los anuncios que se eliminaron en Meta no se muestran.</p>
        <div class="anu-rango">
            <label class="muted">Desde <input type="date" data-anu-desde value="${r.desde}" max="${r.hasta}"></label>
            <label class="muted">Hasta <input type="date" data-anu-hasta value="${r.hasta}" min="${r.desde}"></label>
            ${rapidos.map(([l, x]) => `<button type="button" class="seg-chip${x.desde === r.desde && x.hasta === r.hasta ? " active" : ""}" data-anu-rapido="${x.desde}|${x.hasta}">${l}</button>`).join("")}
            ${anunciosCargando ? '<span class="muted">Cargando…</span>' : ""}
        </div>`;
    if (anunciosError) html += `<p class="muted">No se pudo cargar: ${escapeHtml(anunciosError)}</p>`;

    const d = anunciosDatos;
    if (d && d.desde === r.desde && d.hasta === r.hasta) {
        const clienteDe = buscadorClienteDeContacto();
        // La última etapa del bot ("Pagaron / clientes") se reemplaza por el cruce con Clientes.
        const etapas = Object.entries(d.etapas || {}).filter(([k]) => k !== "clientes");
        // Lo que gastó cada anuncio, leído de Meta (wabot/meta-gasto.php, 13-oct), con el × 1,23.
        const meta = d.meta || {};
        const metaAnuncios = meta.anuncios && typeof meta.anuncios === "object" && !Array.isArray(meta.anuncios) ? meta.anuncios : {};
        const hayGasto = !!meta.configurado && (Object.keys(metaAnuncios).length > 0 || Number(meta.total) > 0);
        // Los eliminados en Meta (meta.borrados) no se muestran, ni con contactos ni con gasto.
        const borrados = new Set((Array.isArray(meta.borrados) ? meta.borrados : []).map(String));
        const filas = d.anuncios.filter(a => !borrados.has(String(a.id))).map(a => ({ ...a, _tipo: "anuncio" }));
        // Los anuncios que gastaron y no trajeron a nadie en esas fechas también van: es lo que más importa ver.
        const conContactos = new Set(d.anuncios.map(a => String(a.id)));
        Object.entries(metaAnuncios)
            .filter(([id]) => !conContactos.has(id) && !borrados.has(id))
            .sort((a, b) => b[1].gasto - a[1].gasto)
            .forEach(([id, m]) => filas.push({ id, titular: m.nombre || "Sin nombre", texto: "", imagen: "", etapas: {}, contactos: [], _tipo: "anuncio" }));
        if (d.organico?.etapas?.contactos) filas.push({ ...d.organico, _tipo: "organico" });
        let clientesTotal = 0, clientesAnuncios = 0, contactosAnuncios = 0, bocetosAnuncios = 0;
        for (const f of filas) {
            f._clientes = (f.contactos || []).filter(k => (k._cliente = clienteDe(k)));
            clientesTotal += f._clientes.length;
            if (f._tipo === "anuncio") { clientesAnuncios += f._clientes.length; contactosAnuncios += f.etapas.contactos || 0; bocetosAnuncios += f.etapas.completaron || 0; }
        }
        const pct = (n, base) => base ? `<span class="anu-pct">${Math.round(100 * n / base)}%</span>` : "";
        const celdas = (f, clientesN) => {
            const base = f.etapas.contactos || 0;
            return etapas.map(([k], i) => `<td class="num${k === "completaron" ? " anu-boceto" : ""}">${f.etapas[k] || 0}${i ? pct(f.etapas[k] || 0, base) : ""}</td>`).join("")
                + `<td class="num anu-clientes">${clientesN}${pct(clientesN, base)}</td>`;
        };
        const celdaGasto = (gastoSinImp, contactosN, bocetosN, clientesN) => {
            if (!hayGasto) return "";
            if (gastoSinImp === null) return `<td class="num"><span class="muted">—</span></td>`;
            const g = gastoSinImp * RECARGO_PUBLICIDAD;
            if (!g) return `<td class="num"><span class="muted">$ 0</span></td>`;
            return `<td class="num">${fmtMoney(g)}<span class="anu-pct">${contactosN ? fmtMoney(g / contactosN) + " c/contacto" : "nadie escribió"}</span>`
                + `${contactosN ? `<span class="anu-pct anu-pct--boceto">${bocetosN ? fmtMoney(g / bocetosN) + " c/boceto" : "ningún boceto"}</span>` : ""}`
                + `${clientesN ? `<span class="anu-pct">${fmtMoney(g / clientesN)} c/cliente</span>` : ""}</td>`;
        };
        const gastoDeFila = (f) => f._tipo !== "anuncio" || f.id === "sin_id" ? null : Number(metaAnuncios[f.id]?.gasto) || 0;
        const filasVista = filas;
        const imagenAnuncio = (src, clase = "anu-img") => src ? `<img class="${clase}" src="../wabot/${escapeHtml(src)}" alt="" loading="lazy">` : `<span class="${clase} anu-img--vacia" aria-hidden="true"></span>`;
        const cabecera = `<tr><th>Anuncio</th>${hayGasto ? '<th class="num" title="Lo que cobró Meta en esas fechas, con impuestos (× 1,23)">Gasto</th>' : ""}${etapas.map(([k, l]) => k === "completaron"
            ? `<th class="num anu-boceto" title="Completaron el formulario de la demo, o llegaron más lejos (demo entregada, pagaron)">${escapeHtml(l)}</th>`
            : `<th class="num">${escapeHtml(l)}</th>`).join("")}<th class="num">Pasaron a Cliente</th></tr>`;
        const cuerpo = filasVista.map(f => {
            const id = f._tipo === "organico" ? "organico" : f.id;
            const abierto = anunciosAbiertos.has(id);
            const anuncio = f._tipo === "organico"
                ? `<div class="anu-ad"><span class="anu-img anu-img--vacia" aria-hidden="true"></span><div><strong>Sin anuncio</strong><div class="anu-sub">Escribieron directo: el número, Instagram, la web</div></div></div>`
                : `<div class="anu-ad">
                        ${imagenAnuncio(f.imagen)}
                        <div><strong>${escapeHtml(f.titular || "Sin título")}</strong>${f.variante ? ` <span class="anu-variante">${escapeHtml(f.variante)}</span>` : ""}
                            <div class="anu-sub">${f.id === "sin_id" ? "Meta no mandó el id del anuncio" : "id " + escapeHtml(f.id)}${metaAnuncios[f.id]?.nombre && metaAnuncios[f.id].nombre !== f.titular ? " · en Meta: " + escapeHtml(metaAnuncios[f.id].nombre) : ""}</div>
                            ${f.texto ? `<div class="anu-sub" title="${escapeHtml(f.texto)}">${escapeHtml(f.texto.length > 110 ? f.texto.slice(0, 108) + "…" : f.texto)}</div>` : ""}
                        </div></div>`;
            const contactos = (f.contactos || []).map(k => {
                const cli = k._cliente;
                const mod = cli ? modalidadDe(cli) : "";
                const paga = cli ? (mod === "mensual" ? _num(cli.montoMensual) : pagoUnicoDe(cli).cobrado) : 0;
                const mantMes = cli ? _mantMensualDePagoUnico(cli) : 0;
                const modLabel = (mod === "mensual" ? "Mensual" : mod === "propia" ? "Pago único" : mod === "unico" ? "Anual" : "") + (mantMes ? ` + mant. ${fmtMoney(mantMes)}/mes` : "");
                return `<li>
                    <span>${escapeHtml(k.nombre || k.tel || k.clave)}</span>
                    <span class="muted">${escapeHtml(fechaHoraContacto(k.ts))}${k.canal === "instagram" ? " · Instagram" : ""} · llegó hasta: ${escapeHtml(k.llego)}</span>
                    ${cli ? `<span class="anu-cliente">✓ Cliente${modLabel ? " · " + modLabel : ""}${paga ? " · " + fmtMoney(paga) : ""}</span>` : ""}
                    <button type="button" class="btn-ghost anu-chat" data-chat-tel="${escapeHtml(k.clave)}" data-chat-titulo="${escapeHtml(k.nombre || k.tel || k.clave)}">Ver chat</button>
                </li>`;
            }).join("");
            return `<tr class="anu-fila${abierto ? " abierta" : ""}" data-anu-id="${escapeHtml(id)}" tabindex="0" aria-expanded="${abierto}"><td>${anuncio}</td>${celdaGasto(gastoDeFila(f), f.etapas.contactos || 0, f.etapas.completaron || 0, f._clientes.length)}${celdas(f, f._clientes.length)}</tr>
                <tr class="anu-detalle"${abierto ? "" : " hidden"}><td colspan="${etapas.length + 2 + (hayGasto ? 1 : 0)}"><ul class="anu-contactos">${contactos || '<li class="muted">Sin contactos.</li>'}</ul></td></tr>`;
        }).join("");
        // En el total, el gasto se reparte solo entre los que vinieron de un anuncio.
        const total = d.total?.etapas ? `<tr class="anu-total"><td><strong>Total</strong></td>${celdaGasto(Number(meta.total) || 0, contactosAnuncios, bocetosAnuncios, clientesAnuncios)}${celdas(d.total, clientesTotal)}</tr>` : "";
        if (meta.error) html += `<p class="muted">⚠ Gasto de Meta: ${escapeHtml(meta.error)}</p>`;
        html += filasVista.length
            ? `<div class="table-wrapper"><table class="clients-table anu-tabla"><thead>${cabecera}</thead><tbody>${cuerpo}${total}</tbody></table></div>`
            : `<p class="muted">Nadie escribió en esas fechas.</p>`;
        html += `<p class="muted anu-nota">Hay datos desde el 24-ago. Hasta el 25-sep el anuncio sale del registro del servidor: solo el id, sin título ni imagen (si el anuncio siguió activo después, toma el título de esas charlas). La imagen y el texto, desde el 9-oct. Los que escriben por Instagram cuentan como sin anuncio.</p>`;
        html += hayGasto
            ? `<p class="muted anu-nota">El gasto es lo que cobró Meta en esas fechas, con impuestos (× 1,23). El del total incluye anuncios que Meta ya no lista (borrados o archivados), y en el total el costo por contacto y por cliente es sobre los que vinieron de un anuncio. Los que llegan por Instagram no traen el anuncio: en un anuncio que también lleva a Instagram, el costo por contacto sale más alto de lo que es.</p>`
            : meta.configurado === false ? `<p class="muted anu-nota">Para ver cuánto gastó cada anuncio, cargá un token con ads_read en el panel del bot → Ajustes → Gasto en publicidad.</p>` : "";
    } else if (!anunciosError) {
        html += '<p class="muted">Cargando…</p>';
    }
    cont.innerHTML = html;

    const desdeIn = cont.querySelector("[data-anu-desde]");
    const hastaIn = cont.querySelector("[data-anu-hasta]");
    const cambiarRango = () => {
        if (!desdeIn.value || !hastaIn.value || desdeIn.value > hastaIn.value) return;
        anunciosRango = { desde: desdeIn.value, hasta: hastaIn.value };
        cargarAnuncios();
    };
    desdeIn?.addEventListener("change", cambiarRango);
    hastaIn?.addEventListener("change", cambiarRango);
    cont.querySelectorAll("[data-anu-rapido]").forEach(b => b.addEventListener("click", () => {
        const [desde, hasta] = b.dataset.anuRapido.split("|");
        anunciosRango = { desde, hasta };
        cargarAnuncios();
    }));
    cont.querySelectorAll(".anu-fila").forEach(tr => {
        const alternar = () => {
            const id = tr.dataset.anuId;
            if (anunciosAbiertos.has(id)) anunciosAbiertos.delete(id); else anunciosAbiertos.add(id);
            const abierto = anunciosAbiertos.has(id);
            tr.classList.toggle("abierta", abierto);
            tr.setAttribute("aria-expanded", String(abierto));
            tr.nextElementSibling.hidden = !abierto;
        };
        tr.addEventListener("click", alternar);
        tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } });
    });
    cont.querySelectorAll(".anu-chat[data-chat-tel]").forEach(b => b.addEventListener("click", (e) => {
        e.stopPropagation();
        abrirChatModal(b.dataset.chatTel, b.dataset.chatTitulo);
    }));
}

/* ══════════════════════════════════════════════════════════════════════
   Inversión → Ingresos por semana y Planificador (Pablo, 4-oct-2026):
   "llevar un registro de las ganancias semana a semana, tanto suscriptores
   como pagos anuales/únicos, por separado" y "en base a los mantenimientos,
   un planificador de cuánta plata ingresará".
   - Suscripciones: los cobros reales de Mercado Pago (admin/api/ingresos.php).
   - Anual y pago único: lo cobrado de cada cliente (cobrosDeCliente). Desde
     el 4-oct cada seña, saldo o ajuste queda en `cobros` con su fecha; lo
     cobrado antes sin fecha va a la seña y, lo que pasa de la seña, a la
     semana de entrega (marcado como aproximado). Las renovaciones anuales ya
     tenían fecha (`renovaciones`).
   5-oct: las dos vistas (por semana y planificador) pasaron a ser un
   calendario mensual ("me confunde, no entiendo cuánto voy a cobrar"): cada
   día con lo que entró y las suscripciones que faltan cobrar, y arriba los
   números del mes. Los otros pagos se cuentan solo cuando ya entraron.
   ══════════════════════════════════════════════════════════════════════ */
let inversionVista = "contactos";
let ingresosMp = null;            // respuesta de ingresos.php (null = no se pidió)
let ingresosMpError = "";
let ingresosMpCargando = false;
const INGRESOS_DESDE = "2026-07-01";
const UNICOS_DESDE = "2026-09-13";   // la tarjeta de pagos únicos del Calendario: charlas y cobros desde acá (Pablo, 16-oct)
const TIPO_COBRO_LABEL = { sena: "Seña", saldo: "Saldo", anual: "Cobro anual", ajuste: "Ajuste", primerPago: "Primer pago", cobro: "Cobro" };

function _cobrosRegistrados(c, nuevo) {
    return [...(Array.isArray(c?.cobros) ? c.cobros : []), nuevo];
}

/* Lo cobrado de un cliente de plan anual o pago único, con fecha: [{fecha, monto, tipo, aprox}]. */
function cobrosDeCliente(c) {
    const out = [];
    let registrado = 0;
    for (const r of (Array.isArray(c.cobros) ? c.cobros : [])) {
        const fecha = mantToDate(r?.at);
        const monto = Number(r?.monto) || 0;
        if (!fecha || !monto) continue;
        out.push({ fecha, monto, tipo: r.tipo || "cobro", aprox: false });
        registrado += monto;
    }
    const mod = modalidadDe(c);
    if (_conSena(mod)) {
        // Lo cobrado antes del registro con fecha (abono sin cobros que lo expliquen).
        let resto = _num(c.abono) - registrado;
        const sena = mantToDate(c.senaAt);
        const entrega = mantToDate(c.entregadoAt) || mantToDate(c.completadoAt);
        if (resto > 0) {
            const senaPlan = planDe(c, propuestaDeCliente(c)).sena || 60000;
            // Con la seña ya anotada en `cobros`, lo que falta es saldo de la entrega
            // (saldos cargados solo en abono, sin cobro con fecha: 23-nov).
            const senaAnotada = out.some(r => r.tipo === "sena");
            if (senaAnotada && entrega) {
                out.push({ fecha: entrega, monto: resto, tipo: "saldo", aprox: true });
            } else if (sena && entrega) {
                const s = Math.min(resto, senaPlan);
                out.push({ fecha: sena, monto: s, tipo: "sena", aprox: false });
                resto -= s;
                if (resto > 0) out.push({ fecha: entrega, monto: resto, tipo: "saldo", aprox: true });
            } else if (sena) {
                out.push({ fecha: sena, monto: resto, tipo: "sena", aprox: resto > senaPlan });
            } else if (entrega) {
                out.push({ fecha: entrega, monto: resto, tipo: "cobro", aprox: true });
            }
        }
    }
    for (const r of (Array.isArray(c.renovaciones) ? c.renovaciones : [])) {
        const fecha = mantToDate(r?.at);
        const monto = Number(r?.monto) || 0;
        if (fecha && monto) out.push({ fecha, monto, tipo: "anual", aprox: false });
    }
    // Modelo del 10 al 14-sep-2026: el primer pago de un cliente mensual.
    const primerPagoAt = mantToDate(c.primerPagoAt);
    if (_num(c.primerPago) && primerPagoAt) out.push({ fecha: primerPagoAt, monto: _num(c.primerPago), tipo: "primerPago", aprox: false });
    return out;
}

/* Plan anual de hoy (modalidad 'unico' desde el 19-sep): sus señas, saldos y renovaciones
   van en la tarjeta "Pagos anuales" de Ingresos; el pago único anterior y la web propia, en "Otros pagos". */
function _esPlanAnual(c) {
    return modalidadDe(c) === "unico" && !_pagoUnicoAnterior(c);
}

/* Todos los cobros de anual y pago único, de clientes y de completados viejos sin cliente. */
function cobrosAnualesYUnicos() {
    const lista = [];
    const ids = new Set();
    // El negocio primero (9-oct): Pablo busca "Suan Baby", no a la persona.
    for (const c of (clients || [])) {
        ids.add(c.id);
        const anual = _esPlanAnual(c);
        for (const k of cobrosDeCliente(c)) lista.push({ ...k, nombre: c.proyecto || c.nombre || "Cliente", planAnual: anual || k.tipo === "anual" });
    }
    for (const c of (completados || [])) {
        if (c.clienteId && ids.has(c.clienteId)) continue;
        const completo = { ...c, entregadoAt: c.entregadoAt || c.completadoAt };
        const anual = _esPlanAnual(completo);
        for (const k of cobrosDeCliente(completo)) {
            lista.push({ ...k, nombre: c.proyecto || c.nombre || "Cliente", planAnual: anual || k.tipo === "anual" });
        }
    }
    return lista;
}

function _fechaMp(ymd) {
    const [y, m, d] = String(ymd).split("-").map(Number);
    return new Date(y, m - 1, d, 12);
}

async function cargarIngresosMp(forzar = false) {
    if (ingresosMpCargando || (ingresosMp && !forzar)) return;
    ingresosMpCargando = true;
    ingresosMpError = "";
    if (activeTab === "calendario") renderCal();
    if (activeTab === "finanzas") renderFinanzas();
    try {
        ingresosMp = await llamarFacturacion("lista", null, { desde: INGRESOS_DESDE }, "ingresos.php");
    } catch (err) {
        console.error(err);
        ingresosMpError = err.message;
    } finally {
        ingresosMpCargando = false;
        if (activeTab === "calendario") renderCal();
        if (activeTab === "finanzas") renderFinanzas();
        if (activeTab === "mantenimiento") renderMantenimiento();
        if (activeTab === "inversion" && inversionContactos !== null) renderInversion();
    }
}

function _avisoMp() {
    if (ingresosMpCargando) return `<p class="muted">Consultando Mercado Pago…</p>`;
    if (ingresosMpError) return `<div class="factura-error">No se pudieron traer las suscripciones de Mercado Pago: ${escapeHtml(ingresosMpError)}. El resto de los números sí está.</div>`;
    return "";
}

const MESES_AR = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS_AR = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function _diaDe(fecha) {
    return argYmd(Math.floor(fecha.getTime() / 1000));
}

/* "YYYY-MM-DD" del alta de una suscripción (23-nov). `suscripcionDe(c).desde` es la medianoche LOCAL de ese
   día: con _diaDe, en una compu con otra zona horaria (Pablo en Europe/Paris) la medianoche de París es
   las 20 h del día anterior en Argentina, el alta caía un día antes y en Cobros fallidos → Pagan por afuera
   salían como «Sin pagar» todos los que habían pagado el alta ese mismo mes. Una medianoche local se lee
   con la fecha local; un instante cualquiera (createdAt del suscriptor), en hora argentina. */
function _diaAlta(fecha) {
    if (!fecha) return "";
    return fecha.getHours() === 0 && fecha.getMinutes() === 0 && fecha.getSeconds() === 0 && fecha.getMilliseconds() === 0
        ? ymdLocal(fecha) : _diaDe(fecha);
}

/* "YYYY-MM-DD" del día `dia` del mes `m0` (0-11, puede pasarse de 11): un 31 en un mes de 30 cae el 30. */
function _ymdDelMes(y, m0, dia) {
    const d = new Date(y, m0, 1);
    const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
}

function _mesMas(ym, n) {
    const [y, m] = ym.split("-").map(Number);
    return _ymdDelMes(y, m - 1 + n, 1).slice(0, 7);
}

/* $20.000 → "$20k", $1.250.000 → "$1,25M": entra en la celda del calendario. */
function _montoCorto(n) {
    const v = Math.round(Number(n) || 0);
    if (v >= 1e6) return `$${(Math.round(v / 1e4) / 100).toLocaleString("es-AR")}M`;
    if (v >= 1000) return `$${(Math.round(v / 100) / 10).toLocaleString("es-AR")}k`;
    return `$${v}`;
}

/* Todo lo que entró y lo que falta cobrar de suscripciones, día por día, hasta `hastaYmd`:
   Map("YYYY-MM-DD" → [{monto, clase: "subs" | "otros", tipo, nombre, cobrado, aprox}]).
   Las suscripciones llevan además `negocio`, `persona` y `nombreMp` (el que paga en Mercado Pago). */
function ingresosPorDia(hastaYmd) {
    const hoy = _diaDe(new Date());
    const dias = new Map();
    const agregar = (ymd, it) => {
        if (!dias.has(ymd)) dias.set(ymd, []);
        dias.get(ymd).push(it);
    };
    // De quién es cada suscripción de Mercado Pago: el mensual que le tocó en el cruce.
    const cruce = _cruceMercadoPago();
    // `destino` ("coleccion:id"): el doc del mensual, para «Paga por afuera» / «Pagó» desde el Calendario (13-nov).
    const destinoDe = k => `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}`;
    const quienDeSub = new Map(cruce.filter(k => k.sub).map(k => [k.sub.id, { negocio: k.negocio, persona: k.persona, aConfirmar: k.aConfirmar, destino: destinoDe(k) }]));
    // Los cobros llegan sin el nombre del que paga (19-oct, los 43): va el de su suscripción.
    const nombreDeSub = new Map((ingresosMp?.suscripciones || []).map(s => [String(s.id), s.nombre || ""]));
    const deMp = (idSub, nombreMp) => {
        const q = quienDeSub.get(String(idSub || "")) || { negocio: "", persona: "", destino: "" };
        const mp = String(nombreMp || nombreDeSub.get(String(idSub || "")) || "").replace(/\s+/g, " ").trim();
        return { ...q, nombreMp: mp, nombre: q.negocio || q.persona || mp || "Suscriptor" };
    };

    // Ya entró: suscripciones (cobros reales de Mercado Pago, netos de devoluciones).
    for (const c of (ingresosMp?.cobros || [])) {
        const neto = (Number(c.monto) || 0) - (Number(c.devuelto) || 0);
        if (neto > 0 && c.dia) agregar(c.dia, { monto: neto, clase: "subs", tipo: "Suscripción", origen: "mp", cobrado: true, ...deMp(c.suscripcion, c.nombre) });
    }
    // Ya entró: otros pagos (señas, saldos, cobros anuales, ajustes).
    for (const k of cobrosAnualesYUnicos()) {
        agregar(_diaDe(k.fecha), { monto: k.monto, clase: "otros", tipo: TIPO_COBRO_LABEL[k.tipo] || "Cobro", nombre: k.nombre, cobrado: true, aprox: k.aprox, anual: !!k.planAnual });
    }

    // Falta cobrar: suscripciones de Mercado Pago, el próximo cobro y uno por mes después.
    // Si el próximo cobro ya pasó (Mercado Pago lo está reintentando), va hoy.
    for (const s of (ingresosMp?.suscripciones || [])) {
        if (s.estado !== "authorized" || !s.proximoCobro || !(Number(s.monto) > 0)) continue;
        // El cobro rebotó y MP lo reintenta (semáforo amarillo o rojo; en MP, "Atrasado"): el próximo cobro ya
        // pasó al mes que viene, así que el de este mes no figuraba en ningún lado (Yanzón y Gianaria, 24-oct).
        const prox = new Date(s.proximoCobro);
        const proxYmd = Number.isNaN(prox.getTime()) ? "" : _diaDe(prox);
        if (s.semaforo === "yellow" || s.semaforo === "red") {
            // El que rebotó es el de un mes antes del próximo cobro (`cobroDe`: la tarjeta del mes no cuenta
            // los atrasados de otro mes, 5-dic).
            const [py, pm, pd] = (proxYmd || hoy).split("-").map(Number);
            agregar(hoy, { monto: Number(s.monto), clase: "subs", tipo: "Suscripción atrasada", origen: "mp", cobrado: false, atrasada: true,
                cobroDe: proxYmd ? _ymdDelMes(py, pm - 2, pd) : "", ...deMp(s.id, s.nombre) });
        }
        if (!proxYmd) continue;
        const [y, m, d] = proxYmd.split("-").map(Number);
        for (let i = 0; i < 36; i++) {
            let ymd = _ymdDelMes(y, m - 1 + i, d);
            if (ymd > hastaYmd) break;
            const cobroDe = ymd;
            if (ymd < hoy) {
                if (i > 0) continue;
                ymd = hoy;
            }
            agregar(ymd, { monto: Number(s.monto), clase: "subs", tipo: "Suscripción", origen: "mp", cobrado: false, cobroDe, ...deMp(s.id, s.nombre) });
        }
    }
    // Los mensuales que no cobra Mercado Pago (no están arriba), el día del mes del alta (o el que se cargó
    // en el suscriptor, `diaCobro`):
    // - "Paga por afuera" (Pablo, 16-oct): cobra por su cuenta todos los meses. Desde el alta, lo que
    //   ya pasó cuenta como entrado y lo que viene, como falta cobrar.
    // - Sin suscripción encontrada y sin la marca: no se sabe si pagó. El cobro de este mes que ya pasó va
    //   hoy, como falta cobrar (antes desaparecía del mes: Electro lift, 16-oct); los meses anteriores no cuentan.
    // - Desde el 13-nov el que paga por afuera cuenta como entrado solo si está marcado («💵 Pagó»,
    //   `pagadoHasta`), si es el cobro del alta o si es de antes de PF_PAGADOS_HASTA (lo mismo que
    //   Mantenimiento → Pagan por afuera). El que ya pasó sin marcar va hoy, como falta cobrar.
    const [hy, hm] = hoy.split("-").map(Number);
    const mesesDesdeHoy = ymd => { const [y, m] = ymd.split("-").map(Number); return (y - hy) * 12 + (m - hm); };
    for (const k of cruce) {
        if (k.porId || k.sub) continue;
        const inicio = _diaAlta(k.desde);
        const pagado = String(k.ref.pagadoHasta || "");
        const primero = k.porFuera ? Math.max(mesesDesdeHoy(inicio), mesesDesdeHoy(INGRESOS_DESDE)) : Math.max(0, mesesDesdeHoy(inicio));
        for (let i = primero; i < primero + 60; i++) {
            let ymd = _ymdDelMes(hy, hm - 1 + i, k.dia || k.desde.getDate());
            if (ymd > hastaYmd) break;
            if (ymd < inicio) continue;
            const cobroDe = ymd;
            const pagadoYa = k.porFuera && (ymd <= pagado || ymd <= PF_PAGADOS_HASTA || ymd === inicio);
            if (ymd < hoy && !pagadoYa) ymd = hoy;
            agregar(ymd, { monto: k.monto, clase: "subs", tipo: k.porFuera ? (ymd !== cobroDe ? "Paga por afuera, vencido" : "Paga por afuera") : "Mensualidad sin Mercado Pago",
                origen: k.porFuera ? "fuera" : "sinmp", destino: destinoDe(k), cobroDe, vencido: ymd !== cobroDe,
                nombre: k.negocio || k.persona || k.nombre, negocio: k.negocio, persona: k.persona, nombreMp: "", cobrado: pagadoYa });
        }
    }
    return dias;
}

/* Los mensuales activos que suma "Mensualidad activa" de Mantenimiento (los
   suscriptores de Mantenimiento y los clientes del plan mensual sin suscriptor),
   cada uno con su suscripción de Mercado Pago. Muchos clientes figuran activos
   sin el ID de su suscripción, y el 5-oct el calendario los contaba dos veces:
   una por Mercado Pago y otra a mano ($645.000 en vez de $360.000). Sin ID, se
   toma como suya la suscripción de Mercado Pago del mismo monto dada de alta
   hasta 3 días antes o después. Los marcados "Paga por afuera" (`pagaPorFuera`,
   16-oct) no se cruzan: no tienen suscripción y no le sacan la suya a otro.
   Si hay varias que podrían ser (19-oct: seis de $20.000 entre el 14 y el 16, y
   el Calendario mostraba a Peluso Carina con la de Yanina Vazquez), primero la
   que comparte el nombre con el cliente y después la de la fecha más cercana.
   [{ ref (el suscriptor o el cliente), esCliente, nombre, negocio, persona, monto,
   desde, porFuera, porId (tiene el ID de su suscripción), sub (la suscripción que
   le tocó, o null), baja / pausada / atrasada (estado de esa suscripción en MP),
   otroMonto (lo que cobra MP si no es lo cargado; 0 si coincide) }]. */
function _cruceMercadoPago() {
    const subs = (ingresosMp?.suscripciones || []).map(s => ({ id: String(s.id), nombre: s.nombre || "", monto: Number(s.monto) || 0, alta: new Date(s.alta), usada: false,
        estado: s.estado || "authorized", baja: s.baja ? new Date(s.baja) : null, atrasada: s.estado === "authorized" && (s.semaforo === "yellow" || s.semaforo === "red") }));
    const clientePorMant = _clientePorSuscripcion();
    const candidatos = [];
    for (const m of (mantenimiento || [])) {
        if (avisoMantDe(m) || (m.estado || "activo") !== "activo") continue;
        const monto = Number(m.monto ?? MANT_PLAN_MONTO[m.plan] ?? 0);
        const desde = mantToDate(m.createdAt);
        if (!(monto > 0 && desde)) continue;
        // El negocio y la persona, de su cliente (o del completado del que salió); si no, lo cargado en el suscriptor.
        const c = clientePorMant.get(m.id) || (m.completadoId && (completados || []).find(x => x.id === m.completadoId)) || null;
        candidatos.push({ ref: m, esCliente: false, pre: String(m.preapprovalId || "").trim(), monto, desde, dia: Number(m.diaCobro) || 0, nombre: m.nombre || "Suscriptor", porFuera: m.pagaPorFuera === true,
            ..._negocioYPersona(c?.proyecto, c?.nombre || m.nombre), palabras: _palabrasNombre(m.nombre, c?.nombre, c?.proyecto, c?.nombreMp, String(m.email || "").split("@")[0]) });
    }
    for (const c of (clients || [])) {
        if (getEstado(c) !== "cliente" || _conSena(modalidadDe(c)) || mantenimientoDeCliente(c)) continue;
        const sus = suscripcionDe(c);
        // La cancelada en MP (bajaMp) sigue en el cruce: así sale en Cobros fallidos aunque la web no esté entregada.
        if ((sus.estado !== "activa" && !sus.bajaMp) || !sus.desde || !sus.mensual) continue;
        candidatos.push({ ref: c, esCliente: true, pre: sus.preapprovalId, monto: sus.mensual, desde: sus.desde, dia: Number(c.diaCobro) || 0, nombre: c.proyecto || c.nombre || "Cliente", porFuera: c.pagaPorFuera === true,
            ..._negocioYPersona(c.proyecto, c.nombre), palabras: _palabrasNombre(c.nombre, c.proyecto, c.contactoNombre, c.nombreMp, String(c.email || "").split("@")[0]) });
    }
    candidatos.sort((a, b) => a.desde - b.desde);
    for (const k of candidatos) {
        k.porId = !!k.pre && !k.porFuera;
        k.sub = null;
    }
    // Con ID (vinculado a mano en Mantenimiento → Vincular, 24-oct) es esa, en el estado que esté.
    for (const k of candidatos.filter(k => k.porId)) {
        const sub = subs.find(s => s.id === k.pre);
        if (sub) { sub.usada = true; k.sub = sub; }
    }
    // Sin ID: primero contra las vigentes; a los que quedan sin ninguna, contra las canceladas que llegaron
    // a durar (24-oct: Reina Momo seguía activa y la de Yanina Vazquez se había cancelado; el Calendario la
    // ponía como mensualidad sin Mercado Pago a cobrar hoy). Las que se dan de alta y de baja el mismo día
    // son reintentos del que se suscribe (19 en octubre), no cuentan.
    const vigente = s => s.estado !== "cancelled";
    const duro = s => !vigente(s) && s.baja && s.baja - s.alta > 86400000;
    for (const usable of [vigente, duro]) {
        const pares = [];
        for (const k of candidatos) {
            if (k.porId || k.porFuera || k.sub) continue;
            for (const s of subs) {
                const dif = Math.abs(s.alta - k.desde);
                if (!s.usada && usable(s) && s.monto === k.monto && dif <= 3 * 86400000) {
                    const dias = Math.abs(Math.round((_fechaMp(_diaDe(s.alta)) - _fechaMp(_diaAlta(k.desde))) / 86400000));
                    pares.push({ k, s, dif, dias, enComun: _nombresEnComun(k.palabras, s.nombre) });
                }
            }
        }
        pares.sort((a, b) => b.enComun - a.enComun || a.dif - b.dif);
        for (const { k, s, enComun } of pares) {
            if (k.sub || s.usada) continue;
            s.usada = true;
            k.sub = s;
            k.porNombre = s.porNombre = enComun > 0;
            k.pares = pares;
        }
    }
    for (const k of candidatos) {
        k.baja = k.sub?.estado === "cancelled";
        k.pausada = k.sub?.estado === "paused";
        k.atrasada = !!k.sub?.atrasada;
        // El monto que cobra Mercado Pago no es el cargado en el admin (Julieta Ledesma: $35.000 acá, $20.000 en MP).
        k.otroMonto = k.sub && k.sub.monto !== k.monto ? k.sub.monto : 0;
    }
    // Elegida solo por la fecha cuando otra sin nombre en común, igual de cercana, también podía ser:
    // "a confirmar" (LxF Parquet, alta el 16: la del 14 y la del 18 están a dos días).
    for (const k of candidatos) {
        const pares = k.pares || [];
        const elegido = !k.porId && !k.porNombre && pares.find(p => p.k === k && p.s === k.sub);
        k.aConfirmar = !!elegido && pares.some(p => !p.k.porNombre && !p.s.porNombre && (p.k === k) !== (p.s === k.sub) && p.dias <= elegido.dias);
        delete k.pares;
    }
    return candidatos;
}

function _negocioYPersona(negocio, persona) {
    const n = String(negocio || "").trim();
    const p = String(persona || "").trim();
    return { negocio: n, persona: p === n ? "" : p };
}

/* Las palabras de un nombre para compararlo con el de Mercado Pago: sin tildes ni símbolos, en
   minúscula y de 3 letras o más ("Yani~" → yani, "diegodani134" → diegodani, "Agustín" → agustin). */
const _PALABRAS_VACIAS = new Set(["del", "las", "los"]);
function _palabrasNombre(...textos) {
    const out = new Set();
    for (const t of textos) {
        for (const p of String(t || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z]+/)) {
            if (p.length >= 3 && !_PALABRAS_VACIAS.has(p)) out.add(p);
        }
    }
    return out;
}

/* Cuántas palabras del nombre de Mercado Pago están entre las del cliente. Vale que una empiece con la
   otra (Yani / Yanina, Agus / Agustín) si la más corta tiene 4 letras o más. */
function _nombresEnComun(palabras, nombreMp) {
    let n = 0;
    for (const b of _palabrasNombre(nombreMp)) {
        for (const a of palabras) {
            const [corta, larga] = a.length <= b.length ? [a, b] : [b, a];
            if (a === b || (corta.length >= 4 && larga.startsWith(corta))) { n++; break; }
        }
    }
    return n;
}

/* Cobros del mes que se mira en la pestaña Calendario (Pablo, 11-oct-2026: "los
   cobros por días mejor los ponemos en el Calendario, el original"; antes eran
   la vista "Calendario de ingresos" de Inversión). renderCal los pinta: los
   números del mes arriba, un renglón por tipo de cobro en cada día y el detalle
   en el modal del día. */
function _ymCal() {
    return `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
}

/* Las tarjetas de arriba: lo que entró y lo que falta cobrar del mes `calMes` ("YYYY-MM"). */
function _cobrosResumenHTML(calMes, dias) {
    const hoy = _diaDe(new Date());
    const mesHoy = hoy.slice(0, 7);

    // Números del mes.
    let subsCobrado = 0, subsFalta = 0, otros = 0, nOtros = 0, anuales = 0, nAnuales = 0;
    for (const [ymd, items] of dias) {
        if (ymd.slice(0, 7) !== calMes) continue;
        for (const it of items) {
            if (it.clase === "otros") {
                if (it.anual) { anuales += it.monto; nAnuales++; }
                else { otros += it.monto; nOtros++; }
            }
            // 5-dic (Pablo): «todas las suscripciones del mes, sin incluir cobros atrasados». Lo atrasado
            // de otro mes va al día de hoy (`cobroDe` dice el mes que le tocaba): se ve en el día, no suma acá.
            else if (it.cobroDe && it.cobroDe.slice(0, 7) !== calMes) continue;
            else if (it.cobrado) subsCobrado += it.monto;
            else subsFalta += it.monto;
        }
    }
    const subsTotal = subsCobrado + subsFalta;
    const esPasado = calMes < mesHoy;
    const esFuturo = calMes > mesHoy;

    // Falta cobrar (Pablo, 10-oct). Saldos: lo que resta de las webs con seña, que se
    // cobra al entregar (sin fecha, así que solo cuenta en el mes actual); los del plan
    // anual van en "Pagos anuales" y el resto en "Otros pagos". Anuales también: las
    // renovaciones que vencen en el mes; en el mes actual entran además las vencidas.
    // 14-oct (Pablo): el saldo cuenta mientras no se cobre, aunque la web ya figure entregada
    // (marcarla terminada con saldo pendiente hacía desaparecer plata que todavía falta).
    /* Pagos anuales (Pablo, 19-oct: "quiero que me muestre los pagos anuales totales"): como los
       pagos únicos, en total y sin depender del mes. Entró = todo lo cobrado del plan anual hasta hoy;
       falta = los saldos que todavía deben y las renovaciones ya vencidas. */
    let anualFalta = 0, nAnualSaldo = 0, nAnualRenov = 0;
    for (const c of (clients || [])) {
        if (getEstado(c) !== "cliente") continue;
        if (_esPlanAnual(c) && !c.sinPrecio) {
            const saldo = pagoUnicoDe(c).saldo;
            if (saldo > 0) { anualFalta += saldo; nAnualSaldo++; }
        }
        const ren = renovacionAnualDe(c);
        if (ren && !ren.legado && ren.monto > 0 && ren.proximo && _diaDe(ren.proximo) < hoy) { anualFalta += ren.monto; nAnualRenov++; }
    }
    anuales = 0; nAnuales = 0;
    for (const k of cobrosAnualesYUnicos()) {
        if (k.planAnual && _diaDe(k.fecha) <= hoy) { anuales += k.monto; nAnuales++; }
    }
    /* Pagos únicos (Pablo, 16-oct): en total, sin depender del mes que se mira. Solo la modalidad
       pago único y solo las charlas que empezaron desde UNICOS_DESDE: "los otros entraron como
       clientes y se cobraron en ese plazo, pero la conversación viene de antes. Solo queda Suan
       Baby". El inicio de la charla es la fecha del boceto (_clientSketchDate); los cargados a mano,
       sin boceto, no cuentan. Lo cobrado desde esa fecha y el saldo que todavía deben.
       El "Total" suma las tres tarjetas. */
    let unicosEntro = 0, nUnicos = 0, unicosFalta = 0, nUnicosSaldo = 0, nUnicosWebs = 0;
    const unicosIds = new Set();
    const desdeUnicos = _fechaMp(UNICOS_DESDE);
    for (const c of [...(clients || []), ...(completados || [])]) {
        const esCompletado = !clients.includes(c);
        if (esCompletado && c.clienteId && unicosIds.has(c.clienteId)) continue;
        if (!esCompletado && getEstado(c) !== "cliente") continue;
        if (modalidadDe(c) !== "propia") continue;
        const inicio = _clientSketchDate(c);
        if (!inicio || inicio < desdeUnicos) continue;
        unicosIds.add(c.id);
        nUnicosWebs++;
        const ficha = esCompletado ? { ...c, entregadoAt: c.entregadoAt || c.completadoAt } : c;
        for (const k of cobrosDeCliente(ficha)) {
            const ymd = _diaDe(k.fecha);
            if (ymd >= UNICOS_DESDE && ymd <= hoy) { unicosEntro += k.monto; nUnicos++; }
        }
        const saldo = !esCompletado && !c.sinPrecio ? pagoUnicoDe(c).saldo : 0;
        if (saldo > 0) { unicosFalta += saldo; nUnicosSaldo++; }
    }
    const lineasSub = (entro, falta, nota = "") =>
        `<span class="ingcal-stat-linea">${fmtMoney(entro)} ya entró</span><span class="ingcal-stat-linea">${fmtMoney(falta)} falta cobrar</span>${nota ? `<span class="muted ingcal-stat-nota">${nota}</span>` : ""}`;
    const subSubs = esPasado ? "todo cobrado"
        : esFuturo ? "a cobrar (estimado)"
        : lineasSub(subsCobrado, subsFalta);
    const notaAnuales = `${nAnuales ? `${nAnuales} pago${nAnuales === 1 ? "" : "s"}: señas, saldos y renovaciones` : "ningún pago anual todavía"}`;
    const subAnuales = lineasSub(anuales, anualFalta, `${notaAnuales}${nAnualSaldo ? ` · saldo de ${nAnualSaldo} web${nAnualSaldo === 1 ? "" : "s"} por cobrar` : ""}${nAnualRenov ? ` · ${nAnualRenov} renovación${nAnualRenov === 1 ? "" : "es"} vencida${nAnualRenov === 1 ? "" : "s"}` : ""} · no cambia con el mes`);
    // 16-oct (Pablo: "total del mes está mal también"): la suma de las tres tarjetas, tal como se ven.
    const entroTotal = subsCobrado + unicosEntro + anuales;
    const faltaTotal = subsFalta + unicosFalta + anualFalta;
    const subTotal = lineasSub(entroTotal, faltaTotal, "suscripciones del mes + pagos únicos desde el 13/09 + pagos anuales en total");

    /* 4-nov (rediseño): los mismos cuatro números, como tiles con la barra de lo que entró y lo que
       falta; las aclaraciones largas, detrás del ⓘ de abajo. */
    const tile = (titulo, total, entro, falta, nota, conBarra = true) => {
        const pct = total > 0 ? Math.round(entro / total * 100) : 0;
        return `<div class="kpi">
            <span class="kpi-label">${titulo}</span>
            <span class="kpi-valor">${fmtMoney(total)}</span>
            ${conBarra && total > 0 ? `<div class="meter" role="img" aria-label="Entró el ${pct} %"><span class="meter-ok" style="width:${pct}%"></span></div>` : ""}
            <span class="kpi-sub">${conBarra ? `Entró <strong>${fmtMoney(entro)}</strong> · falta <strong>${fmtMoney(falta)}</strong>` : ""}${nota ? `${conBarra ? "<br>" : ""}${nota}` : ""}</span>
        </div>`;
    };
    const subsNota = esPasado ? "Todo cobrado" : esFuturo ? "A cobrar (estimado)" : "";
    return `
        ${_avisoMp()}
        <div class="kpis cal-kpis">
            ${tile(`Suscripciones de ${MESES_AR[parseInt(calMes.slice(5), 10) - 1]}`, subsTotal, subsCobrado, subsFalta, subsNota, !esPasado && !esFuturo)}
            ${tile("Pagos anuales", anuales + anualFalta, anuales, anualFalta, `${notaAnuales}${nAnualSaldo ? ` · ${nAnualSaldo} saldo${nAnualSaldo === 1 ? "" : "s"} por cobrar` : ""}${nAnualRenov ? ` · ${nAnualRenov} renovación${nAnualRenov === 1 ? "" : "es"} vencida${nAnualRenov === 1 ? "" : "s"}` : ""}`)}
            ${tile("Pagos únicos", unicosEntro + unicosFalta, unicosEntro, unicosFalta, `${nUnicosWebs} web${nUnicosWebs === 1 ? "" : "s"} desde el 13/09`)}
            ${tile("Total", entroTotal + faltaTotal, entroTotal, faltaTotal, "")}
        </div>
        <div class="panel-sub cal-kpis-nota"><span class="muted">Suscripciones: las del mes que mirás. Anuales y únicos: el total, no cambian con el mes.</span><details class="info-mas"><summary aria-label="Más información" title="Más información">ⓘ</summary><p class="muted">"Falta cobrar" sale de las suscripciones activas de Mercado Pago (y de los mensuales cargados a mano): una tarjeta rechazada o una baja lo cambian. Los que pagan por afuera (marcados en Mantenimiento) se cuentan como cobrados cada mes, el día del alta. Los otros pagos se cuentan solo cuando ya entraron. Total: ${escapeHtml("suscripciones del mes + pagos únicos desde el 13/09 + pagos anuales en total")}.</p></details></div>`;
}

/* Quién paga una suscripción, en una línea: "Negocio · Persona · MP: Nombre en Mercado Pago". */
function _quienCobroTexto(it) {
    const sinCliente = !it.negocio && !it.persona;
    const partes = [it.negocio, it.persona].filter(Boolean);
    if (it.nombreMp) partes.push(`MP: ${it.nombreMp}${sinCliente ? " (sin cliente asignado)" : it.aConfirmar ? " (a confirmar)" : ""}`);
    if (!partes.length) partes.push(it.nombre);
    return partes.join(" · ");
}

/* Lo mismo para el detalle del día: el negocio arriba y, debajo, la persona y el nombre en Mercado Pago. */
function _quienCobroCelda(it) {
    const lineas = [];
    if (it.negocio && it.persona) lineas.push(escapeHtml(it.persona));
    if (it.nombreMp) {
        lineas.push(!it.negocio && !it.persona ? "En Mercado Pago, sin cliente asignado"
            : `Mercado Pago: ${escapeHtml(it.nombreMp)}${it.aConfirmar ? ` <span class="ingcal-a-confirmar" title="No comparte el nombre con el cliente y hay otra suscripción del mismo monto dada de alta esos días: se asignó por la fecha más cercana">· a confirmar</span>` : ""}`);
    }
    return `<span class="ingcal-quien">${escapeHtml(it.negocio || it.persona || it.nombre)}</span>${lineas.map(l => `<span class="muted ingcal-quien-sub">${l}</span>`).join("")}`;
}

const CAL_NOMBRES_MAX = 4;

/* Calendario (Pablo, 13-nov: "que se pueda diferenciar cuál es por suscripción y cuál paga por afuera. En
   los que pagan por afuera, marcar como pagado, y en los de suscripción, marcar que paga por afuera").
   La etiqueta de cada mensualidad y su botón: «💵 Pagó» (el mismo de Mantenimiento → Pagan por afuera, con
   este cobro) o «Paga por afuera» (la misma marca de Mantenimiento). */
const COBRO_ORIGEN = {
    mp:    { texto: "Suscripción MP", clase: "mp",    titulo: "La cobra Mercado Pago (suscripción)" },
    fuera: { texto: "Paga por afuera", clase: "fuera", titulo: "Paga por su cuenta, sin Mercado Pago: se marca con «Pagó»" },
    sinmp: { texto: "Sin MP", clase: "sinmp", titulo: "Mensual sin suscripción encontrada en Mercado Pago y sin la marca de que paga por afuera" }
};
function _cobroOrigenChip(it) {
    const o = COBRO_ORIGEN[it.origen];
    return o ? `<span class="cobro-origen cobro-origen--${o.clase}" title="${escapeHtml(o.titulo)}">${o.texto}</span>` : "";
}
function _cobroVencioTexto(it) {
    return it.vencido ? `venció el ${escapeHtml(String(it.cobroDe).slice(8, 10))}/${escapeHtml(String(it.cobroDe).slice(5, 7))}` : "";
}
function _cobroAccionHTML(it) {
    if (it.clase !== "subs" || !it.destino || it.cobrado) return "";
    const d = escapeHtml(it.destino);
    if (it.origen === "fuera") {
        const [, m, dd] = String(it.cobroDe || "").split("-");
        return `<button type="button" class="mp-vinculo-btn cobro-accion cobro-accion--pago" data-pf-pago="${d}" data-pf-cobro="${escapeHtml(it.cobroDe || "")}" title="Marca como pagado el cobro${dd ? ` del ${dd}/${m}` : ""} y abre la factura">💵 Pagó</button>`;
    }
    return `<button type="button" class="mp-vinculo-btn cobro-accion" data-por-fuera="${d}" data-por-fuera-valor="1" title="No paga por Mercado Pago: pasa a «Pagan por afuera» y sus cobros se marcan con «Pagó»">Paga por afuera</button>`;
}

/* Los renglones de plata de la celda de un día (montos cortos, uno por tipo) y, debajo, quién paga
   cada suscripción ese día (19-oct): el negocio, o la persona / el nombre de Mercado Pago si no hay. */
function _cobrosCeldaHTML(items) {
    if (!items?.length) return "";
    const subsOk = items.filter(it => it.clase === "subs" && it.cobrado).reduce((a, it) => a + it.monto, 0);
    const subsPend = items.filter(it => it.clase === "subs" && !it.cobrado).reduce((a, it) => a + it.monto, 0);
    const otr = items.filter(it => it.clase === "otros").reduce((a, it) => a + it.monto, 0);
    if (!(subsOk + subsPend + otr)) return "";
    const subs = items.filter(it => it.clase === "subs")
        .sort((a, b) => (a.cobrado === b.cobrado ? b.monto - a.monto : a.cobrado ? -1 : 1));
    const visibles = subs.length > CAL_NOMBRES_MAX ? subs.slice(0, CAL_NOMBRES_MAX - 1) : subs;
    const nombres = subs.length ? `<ul class="cal-cell-nombres">${visibles.map(it => `
            <li class="cal-cell-nombre${it.cobrado ? "" : " cal-cell-nombre--falta"}${it.origen === "fuera" ? " cal-cell-nombre--fuera" : ""}" title="${escapeHtml(`${_quienCobroTexto(it)} · ${COBRO_ORIGEN[it.origen]?.texto || it.tipo} · ${fmtMoney(it.monto)} · ${it.cobrado ? "ya entró" : "falta cobrar"}`)}">${escapeHtml(it.negocio || it.persona || it.nombre)}</li>`).join("")}
            ${subs.length > visibles.length ? `<li class="cal-cell-nombre cal-cell-nombre--mas">+${subs.length - visibles.length} más</li>` : ""}
        </ul>` : "";
    return `<div class="cal-cell-cobros">
        ${subsOk ? `<span class="ingcal-mov ingcal-mov--subs">${_montoCorto(subsOk)}</span>` : ""}
        ${subsPend ? `<span class="ingcal-mov ingcal-mov--falta">${_montoCorto(subsPend)}</span>` : ""}
        ${otr ? `<span class="ingcal-mov ingcal-mov--otros">${_montoCorto(otr)}</span>` : ""}
        ${nombres}
    </div>`;
}

/* La sección "Cobros" del modal de un día: de quién es cada ingreso. */
function _cobrosDetalleHTML(items) {
    if (!items?.length) return "";
    const orden = [...items].sort((a, b) => (a.clase === b.clase ? b.monto - a.monto : a.clase === "subs" ? -1 : 1));
    const total = orden.reduce((a, it) => a + it.monto, 0);
    return `
        <div class="day-section ingcal-detalle">
            <div class="day-section-header">
                <span class="day-section-title">💰 Cobros · ${fmtMoney(total)}</span>
            </div>
            <div class="table-wrapper"><table class="clients-table ing-detalle-tabla"><tbody>${orden.map(it => `
                <tr>
                    <td><span class="ingcal-punto ingcal-punto--${it.clase === "otros" ? "otros" : it.cobrado ? "subs" : "falta"}"></span>${it.clase === "subs" ? _quienCobroCelda(it) : escapeHtml(it.nombre)}</td>
                    <td>${it.origen ? `${_cobroOrigenChip(it)}${it.atrasada ? ` <span class="muted">atrasada</span>` : ""}${it.vencido ? ` <span class="cobro-vencido">${_cobroVencioTexto(it)}</span>` : ""}` : escapeHtml(it.tipo)}${it.aprox ? ` <span class="muted" title="Cobrado antes de que se registrara la fecha: se ubica en el día de entrega">(fecha aprox.)</span>` : ""}</td>
                    <td>${it.cobrado ? "Ya entró" : `<span class="muted">Falta cobrar</span>`}${_cobroAccionHTML(it) ? `<div class="cobro-accion-wrap">${_cobroAccionHTML(it)}</div>` : ""}</td>
                    <td class="num">${fmtMoney(it.monto)}</td>
                </tr>`).join("")}</tbody></table></div>
        </div>`;
}

/* ── Finanzas (Pablo, 12-oct-2026) ──
   Ganancia del mes en dos cuadros: lo ya cobrado y lo que se espera cobrar, menos los gastos.
   Gastos en `finanzasGastos`: { tipo: "fijo", nombre, monto, desde: "YYYY-MM" } (cuenta todos los meses
   desde el que se cargó) o { tipo: "adicional", nombre, monto, fecha: "YYYY-MM-DD" } (cuenta en su mes).
   Lo esperado se calcula por atrás, sin listarlo: las suscripciones que faltan del mes, las
   renovaciones anuales y el saldo de las webs con seña, que se supone cobrado a los
   DIAS_COBRO_SALDO de la seña (si ya pasó, hoy): si cae este mes cuenta acá, si no, en el siguiente. */
const DIAS_COBRO_SALDO = 10;
let finGastos = [];
let finGastosError = "";
let finMes = "";

function _finMesesDisponibles() {
    const hoy = _diaDe(new Date()).slice(0, 7);
    const lista = [];
    for (let ym = _mesMas(hoy, 1); ym >= INGRESOS_DESDE.slice(0, 7); ym = _mesMas(ym, -1)) lista.push(ym);
    return lista;
}

function _finNombreMes(ym) {
    const [y, m] = ym.split("-").map(Number);
    return `${MESES_AR[m - 1][0].toUpperCase()}${MESES_AR[m - 1].slice(1)} ${y}`;
}

/* Lo cobrado y lo que falta cobrar del mes `ym` ("YYYY-MM"). */
function finanzasMes(ym) {
    const hoy = _diaDe(new Date());
    const mesHoy = hoy.slice(0, 7);
    const dias = ingresosPorDia(_ymdDelMes(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 31));
    let cobrado = 0, esperado = 0;
    for (const [ymd, items] of dias) {
        if (ymd.slice(0, 7) !== ym) continue;
        for (const it of items) {
            if (it.cobrado) cobrado += it.monto;
            else if (ym >= mesHoy) esperado += it.monto;
        }
    }
    if (ym >= mesHoy) {
        for (const c of (clients || [])) {
            if (getEstado(c) !== "cliente") continue;
            // Saldo de una web con seña: se espera cobrado DIAS_COBRO_SALDO después de la seña (o ya, si pasó).
            if (_conSena(modalidadDe(c)) && !c.sinPrecio) {   // también si ya figura entregada y falta cobrar
                const saldo = pagoUnicoDe(c).saldo;
                const base =mantToDate(c.senaAt) || mantToDate(c.clienteDesdeAt) || fechaPasoACliente(c);
                if (saldo > 0 && base) {
                    let ymd = _diaDe(new Date(base.getTime() + DIAS_COBRO_SALDO * 86400000));
                    if (ymd < hoy) ymd = hoy;
                    if (ymd.slice(0, 7) === ym) esperado += saldo;
                }
            }
            // Renovación anual: la del mes y, en el mes actual, las vencidas.
            const ren = renovacionAnualDe(c);
            if (ren && !ren.legado && ren.monto > 0 && ren.proximo) {
                const ymd = _diaDe(ren.proximo);
                if (ymd.slice(0, 7) === ym || (ym === mesHoy && ymd < hoy)) esperado += ren.monto;
            }
        }
    }
    return { cobrado, esperado };
}

function finanzasGastosMes(ym) {
    const fijos = finGastos.filter(g => g.tipo === "fijo" && (g.desde || "0000-00") <= ym);
    const adicionales = finGastos.filter(g => g.tipo === "adicional" && String(g.fecha || "").slice(0, 7) === ym)
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    const suma = l => l.reduce((a, g) => a + (Number(g.monto) || 0), 0);
    return { fijos, adicionales, totalFijos: suma(fijos), totalAdicionales: suma(adicionales) };
}

function renderFinanzas() {
    const cards = document.getElementById("finCards");
    if (!cards) return;
    const sel = document.getElementById("finMes");
    const meses = _finMesesDisponibles();
    const mesHoy = _diaDe(new Date()).slice(0, 7);
    if (!finMes || !meses.includes(finMes)) finMes = mesHoy;
    if (sel.options.length !== meses.length) {
        sel.innerHTML = meses.map(ym => `<option value="${ym}">${_finNombreMes(ym)}${ym === mesHoy ? " (este mes)" : ""}</option>`).join("");
    }
    sel.value = finMes;

    const { cobrado, esperado } = finanzasMes(finMes);
    const g = finanzasGastosMes(finMes);
    const gastos = g.totalFijos + g.totalAdicionales;
    const gananciaCobrada = cobrado - gastos;
    const gananciaEstimada = cobrado + esperado - gastos;
    const rojo = n => n < 0 ? ' style="color:var(--danger,#f87171)"' : "";
    const esPasado = finMes < mesHoy;

    document.getElementById("finAviso").innerHTML = (finGastosError
        ? `<div class="factura-error">No se pueden leer ni guardar los gastos: ${escapeHtml(finGastosError)}. Falta publicar firestore.rules (colección finanzasGastos).</div>` : "") + _avisoMp();

    /* 4-nov (rediseño): un solo número grande —la ganancia del mes (la estimada si el mes sigue
       abierto, la real si ya cerró)— y al lado lo que entró, lo que falta y los gastos. Las cuentas
       son las mismas de siempre (finanzasMes / finanzasGastosMes). */
    const ingresos = cobrado + (esPasado ? 0 : esperado);
    const pctEntro = ingresos > 0 ? Math.round(cobrado / ingresos * 100) : 0;
    const neg = n => n < 0 ? " es-neg" : "";
    const nombreMes = _finNombreMes(finMes).split(" ")[0].toLowerCase();
    cards.innerHTML = `
        <div class="kpi kpi--hero">
            <span class="kpi-label">${esPasado ? `Ganancia de ${nombreMes}` : "Ganancia estimada del mes"}</span>
            <span class="kpi-valor${neg(esPasado ? gananciaCobrada : gananciaEstimada)}">${fmtMoney(esPasado ? gananciaCobrada : gananciaEstimada)}</span>
            <span class="kpi-sub">${esPasado
                ? `Entró ${fmtMoney(cobrado)} y se gastaron ${fmtMoney(gastos)}.`
                : `Si entra todo lo que falta. Hasta hoy: <strong class="${gananciaCobrada < 0 ? "es-neg" : ""}">${fmtMoney(gananciaCobrada)}</strong>.`}</span>
            ${ingresos > 0 ? `<div class="meter" role="img" aria-label="Entró el ${pctEntro} % de lo que se espera cobrar en el mes">
                <span class="meter-ok" style="width:${pctEntro}%"></span></div>
            <div class="meter-leyenda"><span><i class="meter-ok"></i>Entró ${pctEntro} %</span>${esPasado ? "" : `<span><i class="meter-info"></i>Falta ${100 - pctEntro} %</span>`}</div>` : ""}
        </div>
        <div class="kpi">
            <span class="kpi-label"><span class="kpi-dot meter-ok"></span>Entró</span>
            <span class="kpi-valor">${fmtMoney(cobrado)}</span>
            <span class="kpi-sub">Cobrado en ${nombreMes}</span>
        </div>
        <div class="kpi">
            <span class="kpi-label"><span class="kpi-dot meter-info"></span>Falta entrar</span>
            <span class="kpi-valor">${esPasado ? "—" : fmtMoney(esperado)}</span>
            <span class="kpi-sub">${esPasado ? "Mes cerrado" : "Suscripciones, saldos y anuales por cobrar"}</span>
        </div>
        <div class="kpi">
            <span class="kpi-label"><span class="kpi-dot" style="background:var(--bad-soft)"></span>Gastos</span>
            <span class="kpi-valor">${fmtMoney(gastos)}</span>
            <span class="kpi-sub">Fijos ${fmtMoney(g.totalFijos)} · adicionales ${fmtMoney(g.totalAdicionales)}</span>
        </div>`;

    document.getElementById("finGastosTotal").textContent = fmtMoney(gastos);
    document.getElementById("finFijosTotal").textContent = fmtMoney(g.totalFijos);
    document.getElementById("finAdicTotal").textContent = fmtMoney(g.totalAdicionales);
    const fila = (x, detalle) => `<li class="fx-row">
            <span class="fx-row-nombre">${escapeHtml(x.nombre || "Gasto")}${detalle ? `<small>${detalle}</small>` : ""}</span>
            <button type="button" class="fx-row-monto fin-item-monto" data-fin-editar="${escapeHtml(x.id)}" title="Cambiar el monto">${fmtMoney(Number(x.monto) || 0)}</button>
            <button type="button" class="icon-btn fx-quitar" data-fin-borrar="${escapeHtml(x.id)}" title="Borrar este gasto" aria-label="Borrar ${escapeHtml(x.nombre || "gasto")}">×</button>
        </li>`;
    document.getElementById("finFijosLista").innerHTML = g.fijos.length
        ? g.fijos.map(x => fila(x, "")).join("") : `<li class="fx-vacio">Todavía no cargaste gastos fijos.</li>`;
    document.getElementById("finAdicLista").innerHTML = g.adicionales.length
        ? g.adicionales.map(x => fila(x, mantShortDate(new Date(`${x.fecha}T12:00:00`)))).join("") : `<li class="fx-vacio">Sin gastos adicionales en ${nombreMes}.</li>`;
    renderFinanzasHistoria(meses, mesHoy);
    const idx = meses.indexOf(finMes);   // la lista va del más nuevo al más viejo
    document.getElementById("finMesPrev").disabled = idx < 0 || idx >= meses.length - 1;
    document.getElementById("finMesNext").disabled = idx <= 0;
    renderFinanzasUsd();
}

/* Ganancia de los últimos 6 meses (4-nov): una barra por mes, con las mismas cuentas que las
   tarjetas (lo cobrado menos los gastos; el mes en curso, estimada y más clara). Tocar una barra
   lleva a ese mes. */
function renderFinanzasHistoria(meses, mesHoy) {
    const cont = document.getElementById("finHist");
    if (!cont) return;
    const lista = meses.filter(ym => ym <= mesHoy).slice(0, 6).reverse();
    const datos = lista.map(ym => {
        const { cobrado, esperado } = finanzasMes(ym);
        const g = finanzasGastosMes(ym);
        const gastos = g.totalFijos + g.totalAdicionales;
        const abierto = ym === mesHoy;
        return { ym, cobrado, gastos, valor: cobrado + (abierto ? esperado : 0) - gastos, abierto };
    });
    const max = Math.max(1, ...datos.map(d => Math.abs(d.valor)));
    const hayNeg = datos.some(d => d.valor < 0);
    const corto = ym => _finNombreMes(ym).slice(0, 3);
    cont.innerHTML = `
        <div class="card2-head"><h2>Ganancia por mes <small>últimos ${datos.length} meses · el actual, estimado</small></h2></div>
        <div class="fh-barras${hayNeg ? " fh-con-neg" : ""}" role="list">
            ${datos.map(d => {
                const h = Math.max(2, Math.round(Math.abs(d.valor) / max * 100));
                const tip = `${_finNombreMes(d.ym)}: ${fmtMoney(d.valor)}${d.abierto ? " (estimada)" : ""} · entró ${fmtMoney(d.cobrado)} · gastos ${fmtMoney(d.gastos)}`;
                return `<button type="button" class="fh-col${d.ym === finMes ? " sel" : ""}" data-fin-ir="${d.ym}" role="listitem" aria-label="${escapeHtml(tip)}" data-tip="${escapeHtml(tip)}">
                    <span class="fh-valor">${d.ym === finMes ? fmtMoney(d.valor) : ""}</span>
                    <span class="fh-zona fh-zona--pos">${d.valor >= 0 ? `<span class="fh-barra${d.abierto ? " fh-barra--est" : ""}" style="height:${h}%"></span>` : ""}</span>
                    ${hayNeg ? `<span class="fh-zona fh-zona--neg">${d.valor < 0 ? `<span class="fh-barra fh-barra--neg" style="height:${h}%"></span>` : ""}</span>` : ""}
                    <span class="fh-mes">${corto(d.ym)}</span>
                </button>`;
            }).join("")}
        </div>`;
    cont.querySelectorAll("[data-fin-ir]").forEach(b => b.addEventListener("click", () => { finMes = b.dataset.finIr; renderFinanzas(); }));
}

/* ── Publicidad en dólares (Pablo, 16-oct-2026) ──
   Gastos de publicidad en US$, para llevar la cuenta de cuánto se va invirtiendo; cada uno se
   reparte entre personas. (A la mañana eran "ingresos en dólares"; Pablo aclaró que son gastos.)
   Va en la misma colección que los gastos (finanzasGastos, que las reglas ya permiten) con tipo "dolar":
   { tipo: "dolar", nombre, usd: total, fecha: "YYYY-MM-DD", reparto: [{ persona, usd }] }.
   Los gastos fijos y adicionales filtran por tipo y la ganancia es en pesos, así que estos no la
   tocan. Todo se suma en centavos enteros para que los repartos cierren exactos. */
const _centavos = n => Math.round((Number(n) || 0) * 100);
const fmtUsd = c => `US$ ${new Intl.NumberFormat("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format((Number(c) || 0) / 100)}`;
const _personaKey = p => String(p || "").trim().toLowerCase();
// "Ingreso en dólares" era el nombre por defecto cuando el bloque era de ingresos.
const _usdNombre = g => (g.nombre && g.nombre !== "Ingreso en dólares") ? g.nombre : "Publicidad";
let finUsdEditId = "";

/* En total, sin dividir por mes (Pablo, 16-oct): no depende del mes elegido arriba. */
function renderFinanzasUsd() {
    const lista = document.getElementById("finUsdLista");
    if (!lista) return;
    const todos = finGastos.filter(g => g.tipo === "dolar")
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    const porPersona = new Map();   // clave en minúsculas → { nombre, c }
    for (const g of todos) for (const r of (g.reparto || [])) {
        const k = _personaKey(r.persona);
        if (!k) continue;
        const x = porPersona.get(k) || { nombre: String(r.persona).trim(), c: 0 };
        x.c += _centavos(r.usd);
        porPersona.set(k, x);
    }
    const total = todos.reduce((a, g) => a + _centavos(g.usd), 0);
    document.getElementById("finUsdTotal").textContent = fmtUsd(total);

    document.getElementById("finUsdSugeridas").innerHTML = [...porPersona.values()]
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map(x => `<option value="${escapeHtml(x.nombre)}"></option>`).join("");

    // 4-nov: lo de cada persona en fichas con su parte del total (antes una tabla).
    document.getElementById("finUsdResumen").innerHTML = porPersona.size ? `<div class="usd-personas">${[...porPersona.values()]
        .sort((a, b) => b.c - a.c).map(x => `<div class="usd-persona">
            <span class="usd-persona-nombre">${escapeHtml(x.nombre)}</span>
            <strong>${fmtUsd(x.c)}</strong>
            <span class="usd-persona-barra"><span style="width:${total ? Math.round(x.c / total * 100) : 0}%"></span></span>
        </div>`).join("")}</div>` : "";

    const anioHoy = _diaDe(new Date()).slice(0, 4);
    const fecha = ymd => mantShortDate(new Date(`${ymd}T12:00:00`)) + (String(ymd).slice(0, 4) !== anioHoy ? `/${String(ymd).slice(0, 4)}` : "");
    lista.innerHTML = todos.length ? todos.map(g => `<li class="fx-row fx-row--usd">
            <span class="fx-row-nombre">${escapeHtml(_usdNombre(g))}<small>${fecha(g.fecha)}</small>
                <span class="fx-row-det">${(g.reparto || []).map(r => `${escapeHtml(r.persona)} ${fmtUsd(_centavos(r.usd))}`).join(" · ")}</span>
            </span>
            <strong class="fx-row-monto">${fmtUsd(_centavos(g.usd))}</strong>
            <span class="fx-row-acc">
                <button type="button" class="icon-btn" data-usd-editar="${escapeHtml(g.id)}" title="Editar este gasto" aria-label="Editar ${escapeHtml(_usdNombre(g))}">✎</button>
                <button type="button" class="icon-btn fx-quitar" data-usd-borrar="${escapeHtml(g.id)}" title="Borrar este gasto" aria-label="Borrar ${escapeHtml(_usdNombre(g))}">×</button>
            </span>
        </li>`).join("") : `<li class="fx-vacio">Todavía no cargaste gastos de publicidad en dólares.</li>`;
}

function finUsdFila(persona = "", usd = "") {
    const d = document.createElement("div");
    d.className = "fin-usd-fila";
    d.innerHTML = `<input type="text" name="persona" list="finUsdSugeridas" placeholder="Persona" maxlength="60" value="${escapeHtml(persona)}">
        <input type="number" name="usdp" placeholder="US$" min="0.01" step="0.01" inputmode="decimal" value="${escapeHtml(String(usd))}">
        <button type="button" class="icon-btn" data-usd-quitar title="Sacar a esta persona" aria-label="Sacar a esta persona">×</button>`;
    document.getElementById("finUsdFilas").append(d);
}

/* Lo que se ve en la línea de abajo del reparto: cuánto falta o sobra. */
function finUsdChequeo() {
    const f = document.getElementById("finUsdForm");
    const el = document.getElementById("finUsdChequeo");
    if (!f || !el) return;
    const total = _centavos(f.usd.value);
    const filas = [...f.querySelectorAll(".fin-usd-fila")];
    const asignado = filas.reduce((a, r) => a + _centavos(r.querySelector('[name="usdp"]').value), 0);
    const unaSola = filas.length === 1 && r0Vacia(filas[0]);
    if (!(total > 0)) { el.textContent = ""; return; }
    if (unaSola) { el.textContent = "Va entero a esa persona."; el.classList.remove("fin-usd-mal"); return; }
    const dif = total - asignado;
    el.textContent = dif === 0 ? "Repartido: cierra justo." : dif > 0 ? `Falta repartir ${fmtUsd(dif)}.` : `Te pasaste por ${fmtUsd(-dif)}.`;
    el.classList.toggle("fin-usd-mal", dif !== 0);
}
const r0Vacia = fila => fila.querySelector('[name="usdp"]').value === "";

function finUsdReset() {
    finUsdEditId = "";
    const f = document.getElementById("finUsdForm");
    if (!f) return;
    f.reset();
    f.fecha.value = _diaDe(new Date());
    document.getElementById("finUsdFilas").replaceChildren();
    finUsdFila();
    document.getElementById("finUsdGuardar").textContent = "Agregar gasto";
    document.getElementById("finUsdCancelar").hidden = true;
    const det = document.getElementById("finUsdDet");
    if (det) { det.open = false; document.getElementById("finUsdDetTxt").textContent = "Agregar gasto en US$"; }
    finUsdChequeo();
}

if (document.getElementById("finUsdForm")) {
    finUsdReset();
    const f = document.getElementById("finUsdForm");
    f.addEventListener("input", finUsdChequeo);
    document.getElementById("finUsdMasPersona").addEventListener("click", () => { finUsdFila(); finUsdChequeo(); });
    document.getElementById("finUsdCancelar").addEventListener("click", finUsdReset);
    f.addEventListener("click", e => {
        const quitar = e.target.closest("[data-usd-quitar]");
        if (!quitar) return;
        quitar.closest(".fin-usd-fila").remove();
        if (!f.querySelector(".fin-usd-fila")) finUsdFila();
        finUsdChequeo();
    });
    // Parte iguales: reparte en centavos y los que sobran van de a uno a las primeras personas.
    document.getElementById("finUsdIgual").addEventListener("click", () => {
        const total = _centavos(f.usd.value);
        const filas = [...f.querySelectorAll(".fin-usd-fila")];
        if (!(total > 0)) { alert("Primero poné el total en dólares."); return; }
        const base = Math.floor(total / filas.length), resto = total - base * filas.length;
        filas.forEach((r, i) => { r.querySelector('[name="usdp"]').value = ((base + (i < resto ? 1 : 0)) / 100).toFixed(2); });
        finUsdChequeo();
    });
    f.addEventListener("submit", async e => {
        e.preventDefault();
        const total = _centavos(f.usd.value);
        if (!(total > 0) || !f.fecha.value) return;
        const filas = [...f.querySelectorAll(".fin-usd-fila")].map(r => ({
            persona: r.querySelector('[name="persona"]').value.trim(),
            c: r0Vacia(r) ? null : _centavos(r.querySelector('[name="usdp"]').value),
        })).filter(x => x.persona);
        if (!filas.length) { alert("Poné al menos una persona."); return; }
        if (filas.length === 1 && filas[0].c === null) filas[0].c = total;
        if (filas.some(x => !(x.c > 0))) { alert("Falta el monto de alguna persona. Podés usar «Dividir en partes iguales»."); return; }
        const claves = filas.map(x => _personaKey(x.persona));
        if (new Set(claves).size !== claves.length) { alert("Hay una persona repetida en el reparto."); return; }
        const suma = filas.reduce((a, x) => a + x.c, 0);
        if (suma !== total) { alert(`Los montos de las personas suman ${fmtUsd(suma)} y el gasto es de ${fmtUsd(total)}: ${suma < total ? "faltan" : "sobran"} ${fmtUsd(Math.abs(total - suma))}.`); return; }
        const datos = {
            tipo: "dolar", nombre: f.nombre.value.trim() || "Publicidad",
            usd: total / 100, fecha: f.fecha.value,
            reparto: filas.map(x => ({ persona: x.persona, usd: x.c / 100 })),
        };
        try {
            if (finUsdEditId) await updateDoc(doc(db, "finanzasGastos", finUsdEditId), datos);
            else await addDoc(collection(db, "finanzasGastos"), { ...datos, createdAt: serverTimestamp() });
        } catch (err) {
            console.error(err);
            alert("No se pudo guardar el gasto: " + err.message);
            return;
        }
        finUsdReset();
        renderFinanzas();
    });
    document.getElementById("finUsdBloque").addEventListener("click", async e => {
        const borrar = e.target.closest("[data-usd-borrar]");
        const editar = e.target.closest("[data-usd-editar]");
        if (!borrar && !editar) return;
        const g = finGastos.find(x => x.id === (borrar || editar).dataset[borrar ? "usdBorrar" : "usdEditar"]);
        if (!g) return;
        if (borrar) {
            if (!confirm(`¿Borrar el gasto "${_usdNombre(g)}" de ${fmtUsd(_centavos(g.usd))}?`)) return;
            try { await deleteDoc(doc(db, "finanzasGastos", g.id)); }
            catch (err) { console.error(err); alert("No se pudo borrar: " + err.message); }
            return;
        }
        finUsdEditId = g.id;
        f.nombre.value = _usdNombre(g);
        f.usd.value = (_centavos(g.usd) / 100).toFixed(2);
        f.fecha.value = g.fecha;
        document.getElementById("finUsdFilas").replaceChildren();
        (g.reparto || []).forEach(r => finUsdFila(r.persona, (_centavos(r.usd) / 100).toFixed(2)));
        if (!f.querySelector(".fin-usd-fila")) finUsdFila();
        document.getElementById("finUsdGuardar").textContent = "Guardar cambios";
        document.getElementById("finUsdCancelar").hidden = false;
        document.getElementById("finUsdDet").open = true;
        document.getElementById("finUsdDetTxt").textContent = `Editando «${_usdNombre(g)}»`;
        finUsdChequeo();
        f.scrollIntoView({ block: "center", behavior: "smooth" });
    });
}

document.getElementById("finMes")?.addEventListener("change", e => { finMes = e.target.value; renderFinanzas(); });
for (const [id, paso] of [["finMesPrev", -1], ["finMesNext", 1]]) {
    document.getElementById(id)?.addEventListener("click", () => {
        const sig = _mesMas(finMes || _diaDe(new Date()).slice(0, 7), paso);
        if (_finMesesDisponibles().includes(sig)) { finMes = sig; renderFinanzas(); }
    });
}

async function finGuardarGasto(datos) {
    try {
        await addDoc(collection(db, "finanzasGastos"), { ...datos, createdAt: serverTimestamp() });
        return true;
    } catch (err) {
        console.error(err);
        alert("No se pudo guardar el gasto: " + err.message);
        return false;
    }
}

document.getElementById("finFijoForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const monto = Math.round(Number(f.monto.value));
    if (!(monto > 0)) return;
    // Cuenta desde el mes que se está mirando (hasta el actual: un gasto fijo no empieza en el futuro por error).
    const desde = finMes && finMes <= _diaDe(new Date()).slice(0, 7) ? finMes : _diaDe(new Date()).slice(0, 7);
    if (await finGuardarGasto({ tipo: "fijo", nombre: f.nombre.value.trim(), monto, desde })) { f.reset(); document.getElementById("finFijoDet").open = false; }
});

document.getElementById("finAdicForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const monto = Math.round(Number(f.monto.value));
    if (!(monto > 0) || !f.fecha.value) return;
    if (await finGuardarGasto({ tipo: "adicional", nombre: f.nombre.value.trim(), monto, fecha: f.fecha.value })) {
        finMes = f.fecha.value.slice(0, 7);   // salta al mes del gasto para verlo
        f.reset();
        document.getElementById("finAdicDet").open = false;
        renderFinanzas();
    }
});

document.getElementById("tabFinanzas")?.addEventListener("click", async e => {
    const borrar = e.target.closest("[data-fin-borrar]");
    const editar = e.target.closest("[data-fin-editar]");
    const g = finGastos.find(x => x.id === (borrar || editar)?.dataset[borrar ? "finBorrar" : "finEditar"]);
    if (!g) return;
    try {
        if (borrar) {
            if (!confirm(`¿Borrar el gasto "${g.nombre}"?${g.tipo === "fijo" ? "\n\nDeja de contar en todos los meses." : ""}`)) return;
            await deleteDoc(doc(db, "finanzasGastos", g.id));
        } else {
            // 4-nov: se edita en el lugar (antes un prompt()). Enter guarda, Escape o salir sin cambios vuelve.
            const btn = editar;
            const inp = document.createElement("input");
            inp.type = "number"; inp.min = "1"; inp.step = "1"; inp.inputMode = "numeric";
            inp.className = "fx-monto-input"; inp.value = String(g.monto || "");
            inp.setAttribute("aria-label", `Nuevo monto de ${g.nombre || "el gasto"}`);
            btn.replaceWith(inp);
            inp.focus(); inp.select();
            let listo = false;
            const terminar = async (guardar) => {
                if (listo) return;
                listo = true;
                const monto = Math.round(Number(inp.value));
                if (guardar && monto > 0 && monto !== g.monto) {
                    try { await updateDoc(doc(db, "finanzasGastos", g.id), { monto }); }
                    catch (err) { console.error(err); alert("No se pudo guardar el cambio: " + err.message); }
                }
                renderFinanzas();
            };
            inp.addEventListener("keydown", ev => {
                if (ev.key === "Enter") { ev.preventDefault(); terminar(true); }
                if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); terminar(false); }
            });
            inp.addEventListener("blur", () => terminar(true));
        }
    } catch (err) {
        console.error(err);
        alert("No se pudo guardar el cambio: " + err.message);
    }
});

/* Inversión: Contactos y clientes · Por anuncio (los cobros por día pasaron a Calendario). */
function renderInversionVista() {
    document.querySelectorAll("#inversionNav .subtab-btn").forEach(b => b.classList.toggle("active", b.dataset.inv === inversionVista));
    const vistas = { contactos: "invVistaContactos", anuncios: "invVistaAnuncios", autores: "invVistaAutores", ab: "invVistaAb" };
    for (const [clave, id] of Object.entries(vistas)) {
        const el = document.getElementById(id);
        if (el) el.hidden = clave !== inversionVista;
    }
    if (inversionVista === "anuncios") cargarAnuncios();
    if (inversionVista === "autores") renderAutores();
    if (inversionVista === "ab") cargarAb();
}

/* ── Quién hizo cada demo: Claude o ChatGPT (Pablo, 13-oct-2026, desde el 4-oct) ──
   De fábrica sale del historial de git (admin/demos-autor.mjs → demos-autor.json: el commit que
   creó la carpeta demo/<slug>/ con "Co-Authored-By: Claude" es de Claude, el resto de ChatGPT).
   Se corrige a mano: en Bocetos y prospectos (campo `demoPor` del boceto, que pasa al cliente en su
   snapshot) y en esta misma vista (campo `demoPor` del cliente). La demo y el cliente se cruzan
   por el nombre del negocio (slugNegocio), igual que el link "Ver demo". */
const AUTOR_LABEL = { claude: "Claude", chatgpt: "ChatGPT" };
const DEMOS_AUTOR_DESDE = "2026-10-04";
let demosAutor = {};
fetch("demos-autor.json?v=" + Math.floor(Date.now() / 600000))
    .then(r => (r.ok ? r.json() : {}))
    .then(j => { demosAutor = j && typeof j === "object" ? j : {}; if (inversionVista === "autores" && activeTab === "inversion") renderAutores(); if (activeTab === "propuestas") renderPropuestas(); })
    .catch(() => {});

/* Del boceto: { por: "claude" | "chatgpt" | "", manual }. */
/* El desplegable de "Demo hecha por" de la fila de un boceto (desde el 4-oct). El valor vacío deja el automático. */
function _selectorAutorDemo(p) {
    const creado = _parseSketchDate(p.createdAt);
    if (!creado || creado < new Date(`${DEMOS_AUTOR_DESDE}T00:00:00-03:00`)) return "";
    const a = demoAutorDeBoceto(p);
    const auto = a.manual ? "" : a.por;
    return `<div style="margin-top:5px"><select class="prop-type-input prop-por-select" data-prop-por="${p.id}" aria-label="Quién hizo la demo de ${escapeHtml(getPropuestaNegocioFields(p).nombreNegocio || "este prospecto")}" title="Quién hizo la demo: sale del historial de git y se puede corregir">
        <option value="">${AUTOR_LABEL[auto] ? `Demo: ${AUTOR_LABEL[auto]} (auto)` : "Demo: sin identificar"}</option>
        ${Object.entries(AUTOR_LABEL).map(([k, v]) => `<option value="${k}"${p.demoPor === k ? " selected" : ""}>Demo: ${v}</option>`).join("")}
    </select></div>`;
}

function demoAutorDeBoceto(p) {
    if (AUTOR_LABEL[p?.demoPor]) return { por: p.demoPor, manual: true };
    const slug = p.demoSlug || slugNegocio(getPropuestaNegocioFields(p).nombreNegocio);
    return { por: demosAutor[slug]?.por || "", manual: false };
}

/* Del cliente (o de un completado): lo marcado a mano en el cliente o en su boceto, y si no, la demo de su negocio. */
function demoAutorDeCliente(c) {
    const snap = c.propuestaSnapshot || {};
    const manual = [c.demoPor, snap.demoPor].find(v => AUTOR_LABEL[v]);
    if (manual) return { por: manual, manual: true };
    const slugs = [c.proyecto, snap.nombre_negocio, getPropuestaNegocioFields(snap).nombreNegocio].map(slugNegocio).filter(Boolean);
    const hit = slugs.find(s => demosAutor[s]);
    return { por: hit ? demosAutor[hit].por : "", manual: false, demo: hit ? demosAutor[hit] : null };
}

function renderAutores() {
    const cont = document.getElementById("invVistaAutores");
    if (!cont) return;
    const desde = new Date(`${DEMOS_AUTOR_DESDE}T00:00:00-03:00`);

    // Los clientes (y las entregas que ya salieron de Clientes) que vienen de una demo hecha desde el 4-oct.
    const ids = new Set((clients || []).map(c => c.id));
    const filas = [];
    for (const c of (clients || [])) {
        if (getEstado(c) !== "cliente") continue;
        const a = demoAutorDeCliente(c);
        const paso = fechaPasoACliente(c);
        // Sin demo identificada, solo si pasó a Cliente desde el 4-oct (lo anterior no se registraba).
        if (!a.por && !(paso && paso >= desde)) continue;
        filas.push({ c, a, paso, tipo: "cliente" });
    }
    for (const c of (completados || [])) {
        if (c.clienteId && ids.has(c.clienteId)) continue;
        const a = demoAutorDeCliente(c);
        if (!a.por) continue;
        filas.push({ c, a, paso: mantToDate(c.completadoAt), tipo: "entregado" });
    }
    filas.sort((x, y) => (y.paso?.getTime() || 0) - (x.paso?.getTime() || 0));

    const demosPorAutor = { claude: 0, chatgpt: 0 };
    for (const d of Object.values(demosAutor)) if (d.por in demosPorAutor && d.fecha >= DEMOS_AUTOR_DESDE) demosPorAutor[d.por]++;
    const nClientes = por => filas.filter(f => f.a.por === por).length;

    const tarjeta = (titulo, por, color) => {
        const n = nClientes(por);
        const demos = demosPorAutor[por] || 0;
        const pct = demos ? ` · ${Math.round(n / demos * 100)}% de las demos` : "";
        return `<div class="inv-card"><span class="inv-card-titulo">${titulo}</span><span class="inv-card-valor" style="color:${color}">${n} cliente${n === 1 ? "" : "s"}</span><span class="inv-card-detalle">${demos ? `de ${demos} demo${demos === 1 ? "" : "s"} hechas${pct}` : ""}</span></div>`;
    };
    const sinId = nClientes("");

    const opciones = actual => `<option value=""${!actual ? " selected" : ""}>Sin identificar</option>`
        + Object.entries(AUTOR_LABEL).map(([k, v]) => `<option value="${k}"${actual === k ? " selected" : ""}>${v}</option>`).join("");
    const modLabel = c => ({ mensual: "Mensual", unico: "Anual", propia: "Pago único" })[modalidadDe(c)] || "—";

    cont.innerHTML = `
        <p class="muted">Desde el ${DEMOS_AUTOR_DESDE.split("-").reverse().join("/")}. Quién hizo cada demo sale del historial de git (la carpeta que creó cada commit: con firma de Claude es de Claude, sin ella se toma como ChatGPT); si alguna está mal, se corrige acá o en Prospectos. Se asigna solo: cada 20 min la PC marca las demos nuevas (Boceto hecho y quién la hizo).</p>
        <div class="inv-cards">
            ${tarjeta("🟠 Hechas por Claude", "claude", "#fb923c")}
            ${tarjeta("🟢 Hechas por ChatGPT", "chatgpt", "#4ade80")}
            ${sinId ? `<div class="inv-card"><span class="inv-card-titulo">Sin identificar</span><span class="inv-card-valor">${sinId} cliente${sinId === 1 ? "" : "s"}</span><span class="inv-card-detalle">No se encontró la carpeta de su demo: elegí quién la hizo en la lista de abajo.</span></div>` : ""}
        </div>
        ${filas.length ? `<div class="table-wrapper"><table class="clients-table">
            <thead><tr><th>Cliente</th><th>Plan</th><th>Pasó a Cliente</th><th>Demo hecha por</th></tr></thead>
            <tbody>${filas.map(f => `<tr>
                <td>${escapeHtml(f.c.proyecto || f.c.nombre || "—")}${f.c.proyecto && f.c.nombre ? `<div class="muted" style="font-size:12px">${escapeHtml(f.c.nombre)}</div>` : ""}${f.tipo === "entregado" ? `<div class="muted" style="font-size:11px">entregado (en Completados)</div>` : ""}</td>
                <td>${escapeHtml(modLabel(f.c))}</td>
                <td>${escapeHtml(fechaCortaJs(f.paso))}</td>
                <td><select class="prop-type-input" data-autor-cliente="${escapeHtml(f.c.id)}" data-autor-tipo="${f.tipo}" aria-label="Quién hizo la demo de ${escapeHtml(f.c.proyecto || f.c.nombre || "este cliente")}">${opciones(f.a.por)}</select>${f.a.manual ? ` <small class="muted" title="Marcado a mano">✎</small>` : ""}</td>
            </tr>`).join("")}</tbody></table></div>` : `<p class="muted">Todavía no hay clientes de demos hechas desde esa fecha.</p>`}`;

    cont.querySelectorAll("[data-autor-cliente]").forEach(sel => sel.addEventListener("change", async () => {
        const coleccion = sel.dataset.autorTipo === "entregado" ? "completados" : "clientes";
        try {
            await updateDoc(doc(db, coleccion, sel.dataset.autorCliente), { demoPor: sel.value });
        } catch (err) {
            console.error(err);
            alert("No se pudo guardar: " + err.message);
        }
    }));
}

/* ── Prueba de precios A/B (Pablo, 31-oct-2026; wabot/ab-precios.php) ──
   El embudo de cada grupo sale de wabot/admin.php?accion=ab_json: las charlas que
   recibieron el precio de la prueba, con el formulario contado dentro de las 72 h
   y solo sobre las que ya las cumplieron. La plata sale de los clientes de acá: el
   grupo lo deja el bot en el boceto (grupoPrecios) y, si falta, se busca la charla
   por teléfono. Lo que decide cuál gana es la plata por charla, no los formularios. */
// A2 (2-nov) reemplazó al A para los teléfonos pares; el A queda con las charlas que ya lo recibieron.
const AB_GRUPOS = { a2: "A2 · anual o mensual (+ pago único desde el 14-nov)", b: "B · pago inicial + mensualidad", a: "A · pago único o mensual (cerrado)" };
const AB_PLANES = { sitio: "Sitio profesional", con_panel: "Tienda y con panel" };
let abDatos = null;
let abCargando = false;
let abError = "";

async function cargarAb(forzar = false) {
    if (!currentUser || abCargando) return;
    if (abDatos && !forzar) { renderAb(); return; }
    abCargando = true;
    abError = "";
    renderAb();
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* el fetch de abajo falla con un error claro */ }
        const res = await fetch("../wabot/admin.php?accion=ab_json", { credentials: "same-origin" });
        if (!res.ok) throw new Error("El panel del bot devolvió " + res.status);
        abDatos = await res.json();
    } catch (e) {
        console.error(e);
        abError = e.message || "error";
    } finally {
        abCargando = false;
    }
    renderAb();
}

/* Los clientes (y entregas en Completados) de cada grupo, con lo cobrado y la mensualidad activa. */
function abClientes(charlas) {
    const charlaPorTel = new Map();
    for (const k of charlas) {
        const t = cleanArgPhone(k.tel);
        if (t.length >= 8 && !charlaPorTel.has(t)) charlaPorTel.set(t, k);
    }
    const out = [];
    const ids = new Set((clients || []).map(c => c.id));
    const docs = [...(clients || []).map(c => ({ c, tipo: "cliente" })),
                  ...(completados || []).filter(c => !(c.clienteId && ids.has(c.clienteId))).map(c => ({ c, tipo: "entregado" }))];
    for (const { c, tipo } of docs) {
        const charla = charlaPorTel.get(cleanArgPhone(c.telefono)) || null;
        const grupo = grupoPreciosDe(c) || charla?.grupo || "";
        if (!AB_GRUPOS[grupo]) continue;
        const cobrado = cobrosDeCliente(c).reduce((s, k) => s + k.monto, 0);
        const sus = tipo === "cliente" && modalidadDe(c) === "mensual" ? suscripcionDe(c) : null;
        const mensual = sus?.estado === "activa" ? sus.mensual : 0;
        out.push({ c, tipo, grupo, cobrado, mensual, esCliente: tipo === "entregado" || getEstado(c) === "cliente" });
    }
    return out;
}

function renderAb() {
    const cont = document.getElementById("invVistaAb");
    if (!cont) return;
    if (abError) { cont.innerHTML = `<p class="muted">No se pudo cargar: ${escapeHtml(abError)}</p>`; return; }
    if (!abDatos) { cont.innerHTML = '<p class="muted">Cargando…</p>'; return; }

    const filas = Array.isArray(abDatos.filas) ? abDatos.filas : [];
    const clientesAb = abClientes(Array.isArray(abDatos.charlas) ? abDatos.charlas : []);
    const suma = (lista, campo) => lista.reduce((s, f) => s + (Number(f[campo]) || 0), 0);
    const pct = (n, d) => (d ? String(Math.round(n / d * 1000) / 10).replace(".", ",") + " %" : "—");

    const tarjeta = g => {
        const fs = filas.filter(f => f.grupo === g);
        const cs = clientesAb.filter(f => f.grupo === g);
        const charlas = suma(fs, "precio");
        const cobrado = suma(cs, "cobrado");
        const mensual = suma(cs, "mensual");
        // A doce meses: lo cobrado más la mensualidad activa de cada mes (en B la primera arranca al mes).
        const valor12 = cobrado + mensual * (g === "b" ? 11 : 12);
        const nClientes = cs.filter(f => f.esCliente).length;
        return `<div class="inv-card">
            <span class="inv-card-titulo">${escapeHtml(AB_GRUPOS[g])}</span>
            <span class="inv-card-valor">${charlas ? fmtMoney(valor12 / charlas) : "—"} <small class="muted" style="font-size:12px;font-weight:500">por charla a 12 meses</small></span>
            <span class="inv-card-detalle">${charlas} charla${charlas === 1 ? "" : "s"} con precio · formulario en 72 h: ${pct(suma(fs, "form_72h"), suma(fs, "maduras_72h"))} (${suma(fs, "form_72h")} de ${suma(fs, "maduras_72h")})</span>
            <span class="inv-card-detalle">${nClientes} cliente${nClientes === 1 ? "" : "s"} · cobrado ${fmtMoney(cobrado)} · mensualidades activas ${fmtMoney(mensual)}/mes</span>
        </div>`;
    };

    const filaTabla = f => `<tr><td>${escapeHtml(AB_GRUPOS[f.grupo] || f.grupo)}</td><td>${escapeHtml(AB_PLANES[f.plan] || f.plan)}</td>
        <td>${f.precio}</td><td>${f.demo_ofrecida}</td><td>${f.link_form}</td><td>${f.form}</td>
        <td>${f.form_72h} de ${f.maduras_72h}</td><td>${pct(f.form_72h, f.maduras_72h)}</td><td>${f.eligio_pago_unico}</td></tr>`;
    const modLabel = c => ({ mensual: "Mensual", unico: "Anual", propia: "Pago único" })[modalidadDe(c)] || "—";

    cont.innerHTML = `
        <p class="muted">Desde el 31/10, cada charla que recibe el precio queda en un grupo según el último dígito del teléfono (impar B; par A hasta el 2/11 y A2 desde ahí). "Por charla a 12 meses" es lo cobrado a sus clientes (pago único, seña, pago inicial) más 12 meses de las mensualidades activas (11 en B, que arranca al mes), dividido por las charlas que recibieron ese precio: es el número que decide. El formulario cuenta dentro de las 72 h del precio, solo sobre las charlas que ya las cumplieron.${abDatos.activa === false ? " <strong>La prueba está apagada.</strong>" : ""}</p>
        <div class="inv-cards">${tarjeta("a2")}${tarjeta("b")}${tarjeta("a")}</div>
        ${filas.length ? `<div class="table-wrapper"><table class="clients-table">
            <thead><tr><th>Grupo</th><th>Plan</th><th>Precio</th><th>Demo ofrecida</th><th>Link del form</th><th>Form</th><th>Form en 72 h</th><th>Conversión 72 h</th><th>Pidió pago único</th></tr></thead>
            <tbody>${filas.map(filaTabla).join("")}</tbody></table></div>` : `<p class="muted">Todavía no hay charlas que hayan recibido el precio de la prueba.</p>`}
        ${clientesAb.length ? `<h3 style="margin:18px 0 8px;font-size:15px">Clientes de la prueba</h3>
        <div class="table-wrapper"><table class="clients-table">
            <thead><tr><th>Cliente</th><th>Grupo</th><th>Plan</th><th>Cobrado</th><th>Mensualidad activa</th></tr></thead>
            <tbody>${clientesAb.map(f => `<tr>
                <td>${escapeHtml(f.c.proyecto || f.c.nombre || "—")}${f.tipo === "entregado" ? `<div class="muted" style="font-size:11px">entregado (en Completados)</div>` : f.esCliente ? "" : `<div class="muted" style="font-size:11px">todavía no es Cliente</div>`}</td>
                <td>${f.grupo.toUpperCase()}</td>
                <td>${f.grupo === "b" && modalidadDe(f.c) === "mensual" ? "Inicial + mensual" : escapeHtml(modLabel(f.c))}</td>
                <td>${fmtMoney(f.cobrado)}</td>
                <td>${f.mensual ? fmtMoney(f.mensual) + "/mes" : "—"}</td>
            </tr>`).join("")}</tbody></table></div>` : ""}`;
}

document.querySelectorAll("#inversionNav .subtab-btn").forEach(b => b.addEventListener("click", () => {
    inversionVista = b.dataset.inv;
    renderInversionVista();
}));


/* ── Modal "Ver chat" desde Bocetos: el chat del bot en un modal, sin salir
   de la pestaña. Mismo panel embebido que la pestaña WhatsApp (mismo iframe,
   mismo handshake de sesión), pero apuntado directo a esa conversación y
   sobre un modal en vez de navegar a otra pestaña o abrir otra ventana. */
const chatModal = document.getElementById("chatModal");
const chatModalFrame = document.getElementById("chatModalFrame");

async function abrirChatModal(tel, titulo) {
    if (!tel) return;
    document.getElementById("chatModalTitle").textContent = titulo || tel;
    document.getElementById("chatModalAparte").href = "../wabot/admin.php?tab=conversaciones&ver=" + encodeURIComponent(tel);
    chatModal.hidden = false;
    chatModalFrame.src = "about:blank";

    try { await wabotAuthHandshake(); } catch (e) {
        console.warn("No se pudo abrir sesión automática en el panel del bot:", e);
    }
    // Si mientras esperaba el handshake Pablo ya cerró el modal, no cargar nada.
    if (chatModal.hidden) return;
    chatModalFrame.src = "../wabot/admin.php?tab=conversaciones&ver=" + encodeURIComponent(tel) + "&embed=1";
}

function cerrarChatModal() {
    chatModal.hidden = true;
    // Corta el polling/refresco propio del panel embebido apenas se cierra.
    chatModalFrame.src = "about:blank";
    // Si desde el chat se mandó el template de 72 h, la fila de Seguimientos lo muestra ya.
    if (activeTab === "seguimientos") sincronizarPresentados();
}
document.getElementById("closeChatModalBtn").addEventListener("click", cerrarChatModal);
chatModal.addEventListener("click", (e) => { if (e.target === chatModal) cerrarChatModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !chatModal.hidden) cerrarChatModal(); });

/* ── Sincronización con "Presentados" del bot ──
   El bot corre por cron: manda el recordatorio a las 48h sin confirmar y
   archiva el chat a la semana. Esto refleja esos dos hechos en Firestore
   (Seguimiento → Último mensaje / borrado) apenas el admin está abierto.
   La misma lista pinta el botón del template de 72 h de cada fila. */
let wabotPresentados = [];
let wabotPresentadosFirma = "";
async function sincronizarPresentados() {
    if (!currentUser) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "presentados_estado" }),
            credentials: "same-origin"
        });
        const data = await res.json();
        wabotPresentados = data.items || [];
        // Repinta solo si cambió algo que el botón muestra: renderSeg rehace la
        // tabla y se llevaría puesta una nota que Pablo esté escribiendo.
        const firma = JSON.stringify(wabotPresentados.map(it => [it.clave, it.cliente_id, it.canal, it.template_72h_ts, it.favorito, it.template_interesado_ts, it.slug]));
        if (firma !== wabotPresentadosFirma) {
            wabotPresentadosFirma = firma;
            if (activeTab === "seguimientos") renderSeg();
        }
        for (const item of (data.items || [])) {
            if (!item.presentado_ts) continue;
            if (!item.cliente_id) continue;
            if (item.archivado) {
                // Desde el 10-sep-2026 el cliente con la web entregada se queda en
                // Clientes con su plan mensual: un chat archivado nunca lo borra.
                // Si todavía no está en la lista cargada, se deja para la próxima vuelta.
                const archivado = clients.find(x => x.id === item.cliente_id);
                if (!archivado || getEstado(archivado) === "cliente") continue;
                try { await deleteDoc(doc(db, "clientes", item.cliente_id)); } catch (_) {}
                continue;
            }
            if (item.recordatorio_enviado && !item.confirmado) {
                const c = clients.find(x => x.id === item.cliente_id);
                if (c && getEstado(c) !== "ultimo-mensaje") await setStatus(item.cliente_id, "ultimo-mensaje");
            }
        }
    } catch (e) {
        console.warn("No se pudo sincronizar Presentados con el bot:", e);
    }
}
setInterval(sincronizarPresentados, 10 * 60 * 1000);

/* ── Contador de "sin leer" en la pestaña WhatsApp ──
   Mismo criterio que la pestaña "No leídos" del panel embebido: el ÚLTIMO
   mensaje de la charla lo mandó el cliente (nadie —ni el bot, ni vos— le
   contestó todavía). Si el bot ya respondió, no cuenta como pendiente aunque
   nunca hayas abierto esa respuesta. Los archivados no cuentan. Se consulta
   aparte (no depende de que el iframe esté cargado) para verlo sin entrar. */
async function sincronizarNoLeidosWabot() {
    if (!currentUser) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "lista" }),
            credentials: "same-origin"
        });
        const data = await res.json();
        const items = data.items || [];
        // Mismo criterio que el filtro "Sin leer" de los chats (esNoLeido y
        // visibleEn en wabot/admin.php): el cliente escribió después de la
        // última respuesta, no abriste el chat, no lo lleva el bot, y no es uno
        // que solo recibió la bienvenida ni uno vencido (24 h sin escribir).
        const ahora = Date.now() / 1000;
        const noLeidos = items.filter(it => {
            const ultimoCliente = Number(it.ultimo_cliente_ts || 0);
            return it.grupo !== "archivado"
                && !(it.estado === "bot" && !it.handoff_pendiente)
                && ultimoCliente > Number(it.ultimo_salida_ts || 0)
                && !it.contestado && !!it.no_leido
                && !it.sin_respuesta_bienvenida
                && !(ultimoCliente > 0 && ahora - ultimoCliente > 24 * 3600);
        }).length;
        ponerSinLeer(noLeidos);
    } catch (e) {
        console.warn("No se pudo sincronizar los no leídos del bot:", e);
    }
}
setInterval(sincronizarNoLeidosWabot, 30 * 1000);

/* Pablo, 6-oct: "cuando tengo mensajes sin leer quiero que me aparezcan ahí
   arriba como WhatsApp": la pestaña del navegador dice "(3) Panel de
   Clientes…". Lo actualiza el sondeo de arriba y, al instante, el panel de
   chats embebido cuando abrís uno (postMessage wabotSinLeer). */
const TITULO_BASE = document.title;
function ponerSinLeer(n) {
    n = Math.max(0, Number(n) || 0);
    document.title = (n > 0 ? `(${n}) ` : "") + TITULO_BASE;
    const el = document.getElementById("countWabotNoLeidos");
    if (el) el.textContent = n;
}

/* ── Puntito del aviso de la mañana, en Bocetos ──
   Guarda por teléfono cuándo salió el aviso de la mañana (wabot) y cuándo
   escribió el cliente por última vez. Con eso, cada fila calcula si ya
   pasaron 24h sin contestar (puntito rojo) o cuánto falta para eso. */
let wabotAvisos = {};
async function sincronizarAvisosBoceto() {
    if (!currentUser) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "avisos_estado" }),
            credentials: "same-origin"
        });
        const data = await res.json();
        wabotAvisos = {};
        for (const item of (data.items || [])) {
            const clave = cleanArgPhone(item.tel);
            if (clave) wabotAvisos[clave] = item;
        }
        renderPropuestas();
    } catch (e) {
        console.warn("No se pudo sincronizar el aviso de la mañana con el bot:", e);
    }
}
setInterval(sincronizarAvisosBoceto, 10 * 60 * 1000);
// Sin fetch nuevo: solo repinta para que la cuenta regresiva no quede vieja.
setInterval(() => { if (Object.keys(wabotAvisos).length) renderPropuestas(); }, 60 * 1000);

/** Estado del puntito para un boceto: null si no aplica (sin aviso o ya contestó). */
function estadoAvisoBoceto(p) {
    const clave = cleanArgPhone(p.telefono || p.contacto_cel);
    const item = clave ? wabotAvisos[clave] : null;
    if (!item) return null;
    if (item.ultimo_cliente_ts > item.muestra_aviso_ts) return null; // ya contestó

    // La ventana de Meta la reabre el CLIENTE, no el aviso que mandó el bot:
    // contarla desde muestra_aviso_ts daba hasta 24 h de más y el boceto figuraba
    // con tiempo de sobra cuando en realidad ya no se le podía escribir.
    if (!item.ultimo_cliente_ts) return { vencido: true };
    const limite = (item.ultimo_cliente_ts + 24 * 3600) * 1000;
    const faltan = limite - Date.now();
    if (faltan <= 0) return { vencido: true };

    const h = Math.floor(faltan / 3600000);
    const m = Math.floor((faltan % 3600000) / 60000);
    return { vencido: false, texto: h > 0 ? `faltan ${h}h ${m}min` : `faltan ${m}min` };
}

/* El panel del bot nunca tiene scroll propio: o crece hasta su alto real y
   scrollea la página del admin (pestañas largas como Textos o Entrenamiento),
   o se ajusta a la ventana cuando el propio panel avisa que va a pantalla fija
   (Conversaciones, donde scrollea la lista y el chat). Un solo scroll siempre.
   El alto lo manda el iframe por postMessage; esto es solo el fallback inicial. */
function ajustarAltoWabot() {
    const f = document.getElementById("wabotFrame");
    if (!f || activeTab !== "wabot" || !wabotPantallaFija) return;
    const top = f.getBoundingClientRect().top;
    f.style.height = Math.max(360, window.innerHeight - top - 4) + "px";
}
window.addEventListener("resize", ajustarAltoWabot);

window.addEventListener("message", (ev) => {
    if (ev.origin !== location.origin) return;
    const d = ev.data;
    // El contador de "Sin leer" que manda el panel de chats (el de la pestaña
    // WhatsApp o el del chat abierto desde otra pestaña).
    if (d && typeof d.wabotSinLeer === "number") { ponerSinLeer(d.wabotSinLeer); return; }
    if (!d || d.wabot !== true) return;

    const f = document.getElementById("wabotFrame");
    if (!f || ev.source !== f.contentWindow) return;

    wabotPantallaFija = !!d.full;
    document.body.classList.toggle("wabot-full", activeTab === "wabot" && wabotPantallaFija);

    // Sin margen extra: cualquier suma acá se acumula vuelta a vuelta.
    if (wabotPantallaFija) ajustarAltoWabot();
    else if (d.alto > 0) f.style.height = d.alto + "px";
});

/* ── Rango de fechas: presets + rango a medida (compartido embudo/demos) ──
   Arma el query string para track.php: si hay fecha "Desde"/"Hasta" cargada,
   manda ?from&to (rango a medida); si no, cae al preset activo (?range). */
function rangeQuery(preset, fromId, toId) {
    const from = document.getElementById(fromId)?.value || "";
    const to   = document.getElementById(toId)?.value || "";
    if (from || to) {
        const p = new URLSearchParams();
        if (from) p.set("from", from);
        if (to)   p.set("to", to);
        return p.toString();
    }
    return "range=" + preset;
}

/* Cablea un bloque de rango de fechas a medida: al elegir una fecha se desactivan
   los presets; "Limpiar" vuelve al preset activo. `onChange` re-renderiza. */
function wireDateRange({ fromId, toId, clearId, rangesSel, getPreset, onChange }) {
    const fromEl  = document.getElementById(fromId);
    const toEl    = document.getElementById(toId);
    const clearEl = document.getElementById(clearId);
    if (!fromEl || !toEl || !clearEl) return;

    // Sin fechas futuras.
    const hoy = new Date().toLocaleDateString("en-CA");   // YYYY-MM-DD local
    fromEl.max = hoy;
    toEl.max   = hoy;

    const onDate = () => {
        const any = fromEl.value || toEl.value;
        document.querySelectorAll(rangesSel + " button").forEach(x => x.classList.remove("active"));
        clearEl.hidden = !any;
        onChange();
    };
    fromEl.addEventListener("change", onDate);
    toEl.addEventListener("change", onDate);

    clearEl.addEventListener("click", () => {
        fromEl.value = "";
        toEl.value   = "";
        clearEl.hidden = true;
        const preset = document.querySelector(`${rangesSel} button[data-range="${getPreset()}"]`);
        document.querySelectorAll(rangesSel + " button").forEach(x => x.classList.remove("active"));
        if (preset) preset.classList.add("active");
        onChange();
    });
}

// --- Embudo del formulario (datos desde /form/track.php) ---
let embudoRange = "7d";

document.querySelectorAll("#embudoRanges button").forEach(b => {
    b.addEventListener("click", () => {
        // Un preset descarta el rango a medida cargado en las fechas.
        const f = document.getElementById("embudoFrom"), t = document.getElementById("embudoTo");
        if (f) f.value = ""; if (t) t.value = "";
        document.getElementById("embudoDatesClear").hidden = true;
        document.querySelectorAll("#embudoRanges button").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        embudoRange = b.dataset.range;
        renderEmbudo();
        renderEmbudoPresupuesto();
    });
});

wireDateRange({
    fromId: "embudoFrom", toId: "embudoTo", clearId: "embudoDatesClear",
    rangesSel: "#embudoRanges", getPreset: () => embudoRange,
    onChange: () => { renderEmbudo(); renderEmbudoPresupuesto(); },
});

async function renderEmbudo() {
    // Reactivado 03-ago-2026 (había quedado comentado en dashboard.html el
    // 31-jul-2026). El guard queda igual por las dudas de que el contenedor
    // no esté en el DOM.
    const cont = document.getElementById("embudoContent");
    if (!cont) return;
    cont.innerHTML = '<p class="muted">Cargando…</p>';

    let data;
    try {
        const token = currentUser ? await currentUser.getIdToken() : "";
        const res = await fetch(`/form/track.php?${rangeQuery(embudoRange, "embudoFrom", "embudoTo")}`, {
            cache: "no-store",
            headers: { "Authorization": "Bearer " + token }
        });
        data = await res.json();
    } catch (e) {
        cont.innerHTML = '<p class="muted">No se pudieron cargar los datos del embudo.</p>';
        return;
    }

    const s      = data.stages || {};
    // El form ya no tiene paso de precio: enter → paso 2 → enviaron (24-jul-2026).
    // 'precio_visto' queda como evento legado en los leads viejos, ya no se grafica.
    const order  = ["enter", "step2", "success"];
    const labels = { enter: "Entraron", step2: "Llegaron al paso 2", success: "Enviaron sus datos" };
    const icons  = { enter: "👀", step2: "✍️", success: "✅" };
    const enter  = s.enter || 0;
    const pct    = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

    if (enter === 0) {
        cont.innerHTML = '<p class="muted">Todavía no hay datos en este rango. Apenas entre gente al formulario, se refleja acá.</p>';
        return;
    }

    const origenIcons = {
        whatsapp: '<svg viewBox="0 0 24 24" fill="#25D366" aria-hidden="true" style="width:1em;height:1em;vertical-align:-0.15em"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.119.553 4.113 1.522 5.85L.057 23.5l5.797-1.44A11.944 11.944 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.805 9.805 0 01-5.031-1.384l-.36-.214-3.44.855.876-3.36-.234-.375A9.818 9.818 0 012.182 12C2.182 6.579 6.579 2.182 12 2.182S21.818 6.579 21.818 12 17.421 21.818 12 21.818z"/></svg>',
        instagram: '<img src="InstagramPng.png" alt="" aria-hidden="true" style="width:1em;height:1em;vertical-align:-0.15em;object-fit:contain">',
        nativo: "🌐",
    };
    const origenLabels = { whatsapp: "WhatsApp", instagram: "Instagram", nativo: "Web" };
    const origenTotals = data.origenTotals || { whatsapp: 0, instagram: 0, nativo: 0 };

    let html = '<div style="display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap">';

    html += '<div style="display:flex;flex-direction:column;gap:10px;flex:1 1 380px;max-width:640px">';
    order.forEach((ev, i) => {
        const count = s[ev] || 0;
        const width = Math.max(pct(count, enter), 4);
        const so = (data.stageOrigenes || {})[ev];
        const soLine = so ? ["whatsapp", "instagram", "nativo"]
            .filter(k => (so[k] || 0) > 0)
            .map(k => `${origenIcons[k]} <b style="color:#e6ecf7">${so[k]}</b>`)
            .join(' &nbsp;·&nbsp; ') : "";
        html += `<div style="position:relative;background:#111d35;border:1px solid #1e2c49;border-radius:12px;padding:14px 16px;overflow:hidden">
            <div style="position:absolute;top:0;bottom:0;left:0;width:${width}%;background:linear-gradient(90deg,rgba(37,99,235,.30),rgba(96,165,250,.08))"></div>
            <div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px">
                <div style="display:flex;align-items:center;gap:10px">
                    <span style="font-size:1.3rem">${icons[ev]}</span>
                    <div>
                        <div style="font-weight:600;color:#e6ecf7">${labels[ev]}</div>
                        ${ev !== "enter" ? `<div style="font-size:.78rem;color:#8a9bb8">${pct(count, enter)}% de los que entraron</div>` : ""}
                        ${soLine ? `<div style="font-size:.8rem;color:#8a9bb8;margin-top:4px">${soLine}</div>` : ""}
                    </div>
                </div>
                <div style="font-size:1.7rem;font-weight:800;color:#fff">${count}</div>
            </div>
        </div>`;
        if (i < order.length - 1) {
            const next = order[i + 1];
            const lost = count - (s[next] || 0);
            html += `<div style="text-align:center;font-size:.76rem;color:#6e7f9e">▼ se pierden <b style="color:#f19a9a">${lost}</b> (${pct(lost, count)}%)</div>`;
        }
    });
    html += "</div>";

    html += '<div style="display:flex;flex-direction:column;gap:10px;min-width:140px">';
    ["whatsapp", "instagram", "nativo"].forEach(o => {
        html += `<div style="background:#111d35;border:1px solid #1e2c49;border-radius:12px;padding:12px 14px;text-align:center">
            <div style="font-size:1.3rem">${origenIcons[o]}</div>
            <div style="font-size:1.3rem;font-weight:800;color:#fff">${origenTotals[o] || 0}</div>
            <div style="font-size:.72rem;color:#8a9bb8">${origenLabels[o]}</div>
        </div>`;
    });
    // Sesiones que llegaron con el form pre-cargado por el bot (link con parámetros).
    const prefillCount = (data.fields || {}).prefill || 0;
    if (prefillCount > 0) {
        html += `<div style="background:#111d35;border:1px solid rgba(37,180,90,.4);border-radius:12px;padding:12px 14px;text-align:center">
            <div style="font-size:1.3rem">🔗</div>
            <div style="font-size:1.3rem;font-weight:800;color:#fff">${prefillCount}</div>
            <div style="font-size:.72rem;color:#8a9bb8">Pre-cargados<br>por el bot</div>
        </div>`;
    }
    html += "</div>";

    html += "</div>";

    // ── ¿Dónde se quedan? — micro-embudo de campos del paso 1 ──
    const f = data.fields || {};
    const fieldOrder = ["form_start", "field_negocio", "field_rubro", "field_productos", "field_telefono"];
    const fieldLabels = {
        form_start:      "✋ Tocaron el formulario",
        field_negocio:   "Completaron: Nombre del negocio",
        field_rubro:     "Completaron: ¿A qué se dedica?",
        field_productos: "Completaron: ¿Qué ofrecés?",
        field_telefono:  "Completaron: Teléfono / WhatsApp",
    };
    html += '<h3 style="margin:24px 0 4px;font-size:.95rem;color:#c7d3e8">🔍 ¿Dónde se quedan? · campos del paso 1</h3>';
    html += '<p style="margin:0 0 10px;font-size:.76rem;color:#6e7f9e">Embudo acumulativo: cada fila cuenta únicamente sesiones que también completaron todos los requisitos anteriores. La caída entre filas muestra dónde se frenó el avance. Ojo: el 18/07/2026 se reordenó el paso 1 (contacto al final) — los rangos que crucen esa fecha mezclan las dos mediciones.</p>';
    if (fieldOrder.some(k => (f[k] || 0) > 0)) {
        html += '<div style="display:flex;flex-direction:column;gap:6px;max-width:640px">';
        fieldOrder.forEach(k => {
            const c = f[k] || 0;
            const p = pct(c, enter);
            const width = Math.max(p, 3);
            html += `<div style="position:relative;background:#111d35;border:1px solid #1e2c49;border-radius:10px;padding:9px 14px;overflow:hidden">
                <div style="position:absolute;top:0;bottom:0;left:0;width:${width}%;background:linear-gradient(90deg,rgba(139,92,246,.30),rgba(167,139,250,.08))"></div>
                <div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px">
                    <div style="font-size:.86rem;color:#e6ecf7">${fieldLabels[k]}</div>
                    <div style="display:flex;align-items:baseline;gap:8px">
                        <span style="font-size:.74rem;color:#8a9bb8">${p}% de los que entraron</span>
                        <b style="font-size:1.05rem;color:#fff">${c}</b>
                    </div>
                </div>
            </div>`;
        });
        html += '</div>';
    } else {
        html += '<p class="muted" style="max-width:640px;background:#111d35;border:1px dashed #1e2c49;border-radius:10px;padding:12px 14px;font-size:.84rem">Todavía no hay datos de campos en este rango. Se registran desde que subiste esta mejora — apenas alguien toque el formulario, aparecen las barras acá. 💡 Podés probarlo vos: entrá a gokywebs.com/form, escribí algo en "Nombre del negocio", tocá afuera del campo y refrescá este panel.</p>';
    }

    const byDay = data.byDay || [];
    if (byDay.length) {
        const formatOrigenCell = (o) => {
            const parts = ["whatsapp", "instagram", "nativo"]
                .filter(k => (o?.[k] || 0) > 0)
                .map(k => `${origenIcons[k]} ${o[k]}`);
            return parts.length ? parts.join(" &nbsp; ") : "—";
        };
        html += '<h3 style="margin:24px 0 10px;font-size:.95rem;color:#c7d3e8">Por día</h3>';
        html += '<div class="table-wrapper"><table class="clients-table"><thead><tr>' +
                '<th>Fecha</th><th class="num">Entraron</th><th class="num">Paso 2</th>' +
                '<th class="num">Enviaron</th><th class="num">Conv.</th><th>Origen</th>' +
                '</tr></thead><tbody>';
        byDay.forEach(d => {
            html += `<tr>
                <td>${d.date.slice(8, 10)}/${d.date.slice(5, 7)}</td>
                <td class="num">${d.enter}</td>
                <td class="num">${d.step2}</td>
                <td class="num">${d.success}</td>
                <td class="num">${pct(d.success, d.enter)}%</td>
                <td style="white-space:nowrap;font-size:.85rem">${formatOrigenCell(d.origenes)}</td>
            </tr>`;
        });
        html += "</tbody></table></div>";
    }

    cont.innerHTML = html;
}

/* ── Embudo del presupuesto (datos desde Firestore, no track.php) ──
   Cada visita a gokywebs.com/presupuesto escribe UN doc por sesión en
   `presupuesto_funnel` (ver script.js de esa carpeta), que se va completando
   con merge a medida que avanza: step1At (entró) → step2At → step3At →
   precioAt (vio el resultado) → muestraAt (tocó "Quiero mi muestra") →
   confirmoAt (confirmó el boceto). Al ser un único doc por sesión el embudo
   es monótono por construcción — no hace falta cruzar `presupuestos`/
   `propuestas` a mano, y no distingue origen (WhatsApp/Instagram/web) porque
   no se pidió ese desglose acá. Reusa el MISMO selector de fechas de arriba
   (embudoRange/embudoFrom/embudoTo), acotando por step1At (el momento en que
   arrancó la sesión). Sin datos históricos: empieza a acumular desde que se
   subió esta mejora (31-jul-2026) — antes solo existían los hitos "calculó
   precio" y "confirmó boceto", visibles en las pestañas Presupuestos/Bocetos. */
function embudoDateBounds(preset, fromId, toId) {
    const from = document.getElementById(fromId)?.value || "";
    const to   = document.getElementById(toId)?.value || "";
    let since = 0, until = 0;
    if (from || to) {
        if (from) since = new Date(from + "T00:00:00").getTime();
        if (to)   until = new Date(to + "T23:59:59").getTime();
    } else {
        const days = { today: 1, "7d": 7, "30d": 30, all: 0 }[preset] ?? 7;
        if (days) {
            const startOfToday = new Date();
            startOfToday.setHours(0, 0, 0, 0);
            since = startOfToday.getTime() - (days - 1) * 86400000;
        }
    }
    return { since, until };
}

function renderEmbudoPresupuesto() {
    const cont = document.getElementById("embudoPresupuestoContent");
    if (!cont) return;

    const { since, until } = embudoDateBounds(embudoRange, "embudoFrom", "embudoTo");
    const toMs = (ts) => ts?.toDate ? ts.toDate().getTime() : null;
    const inRange = (f) => {
        const t = toMs(f);
        if (t === null) return false;
        if (since && t < since) return false;
        if (until && t > until) return false;
        return true;
    };

    // Se ancla en step1At (el arranque de la sesión): una sesión "pertenece"
    // al rango elegido por cuándo entró, no por cuándo tocó cada botón después.
    const sesiones = presupuestoFunnel.filter(f => inRange(f.step1At));

    if (sesiones.length === 0) {
        cont.innerHTML = '<p class="muted" style="max-width:640px;background:#111d35;border:1px dashed #1e2c49;border-radius:10px;padding:12px 14px;font-size:.84rem">Todavía no hay datos en este rango. Este embudo se registra desde el 31/07/2026 — apenas alguien entre a gokywebs.com/presupuesto, se refleja acá.</p>';
        return;
    }

    const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
    const entraron  = sesiones.length;
    const stages = [
        { step: 1, label: "Entraron a la calculadora",     detail: "Abrieron gokywebs.com/presupuesto.",                              icon: "👀", count: entraron },
        { step: 2, label: "Llegaron al paso 2",             detail: "Cargaron rubro y WhatsApp, y avanzaron.",                         icon: "🧭", count: sesiones.filter(s => s.step2At).length },
        { step: 3, label: "Llegaron al paso 3",             detail: "Eligieron el objetivo principal de la web.",                      icon: "🧩", count: sesiones.filter(s => s.step3At).length },
        { step: 4, label: "Vieron el precio calculado",     detail: "Tocaron \"Calcular precio\" y vieron el resultado.",              icon: "🧮", count: sesiones.filter(s => s.precioAt).length },
        { step: 5, label: "Tocaron \"Quiero mi muestra\"",  detail: "Abrieron el modal para pedir su boceto gratis.",                  icon: "🎁", count: sesiones.filter(s => s.muestraAt).length },
        { step: 6, label: "Confirmaron su boceto",          detail: "Eligieron colores, describieron la web y confirmaron.",           icon: "✅", count: sesiones.filter(s => s.confirmoAt).length },
    ];

    let html = '<div class="presupuesto-funnel" aria-label="Pasos del embudo del presupuesto">';
    stages.forEach((st, i) => {
        const width = Math.max(pct(st.count, entraron), 4);
        html += `<article class="presupuesto-funnel-step">
            <div class="presupuesto-funnel-progress" style="width:${width}%"></div>
            <div class="presupuesto-funnel-step-number">Paso ${st.step}</div>
            <div class="presupuesto-funnel-step-content">
                <span class="presupuesto-funnel-icon">${st.icon}</span>
                <div class="presupuesto-funnel-copy">
                    <div class="presupuesto-funnel-label">${st.label}</div>
                    <div class="presupuesto-funnel-detail">${st.detail}</div>
                    ${i > 0 ? `<div class="presupuesto-funnel-conversion">${pct(st.count, entraron)}% del total que entró</div>` : ""}
                </div>
                <div class="presupuesto-funnel-count">
                    <strong>${st.count}</strong>
                    <span>personas</span>
                </div>
            </div>
        </article>`;
        if (i < stages.length - 1) {
            const nextCount = stages[i + 1].count;
            const lost = Math.max(st.count - nextCount, 0);
            html += `<div class="presupuesto-funnel-drop">
                <span>↓</span>
                <span>No avanzaron: <b>${lost}</b> (${pct(lost, st.count)}%)</span>
            </div>`;
        }
    });
    html += "</div>";

    // Únicos por teléfono, quedándose con la sesión más reciente por esa fecha
    // (una misma persona puede haber entrado más de una vez en el rango).
    const dedupPorTelefono = (lista, fechaField) => {
        lista.sort((a, b) => (toMs(b[fechaField]) || 0) - (toMs(a[fechaField]) || 0));
        const vistos = new Set();
        return lista.filter(s => {
            const key = s.phone.replace(/\D/g, "");
            if (!key || vistos.has(key)) return false;
            vistos.add(key);
            return true;
        });
    };

    // ── Para llamar: vieron el precio pero nunca pidieron la muestra ──
    const vieronPrecioSinMuestra = dedupPorTelefono(
        sesiones.filter(s => s.precioAt && !s.muestraAt && s.phone),
        "precioAt"
    );

    // ── Para llamar: vieron el precio, pidieron la muestra, pero no confirmaron ──
    const faltanUnicos = dedupPorTelefono(
        sesiones.filter(s => s.precioAt && s.muestraAt && !s.confirmoAt && s.phone),
        "muestraAt"
    );

    const renderLeakList = (lista, fechaField, fechaTexto) => {
        if (lista.length === 0) return "";
        let out = '<div class="funnel-leak-list">';
        lista.forEach(s => {
            const fecha = toMs(s[fechaField])
                ? new Date(toMs(s[fechaField])).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
                : "—";
            const tipo = TYPE_LABELS[s.siteType] || s.siteType || "";
            /* `presupuesto_funnel` no guarda el flag `sinPrecio` (su allowlist de
               firestore.rules lo rechazaría): un total en 0 con precioAt ya
               registrado solo puede ser una sesión vieja del catálogo de +100
               productos. El total es el precio que se vio en pantalla: desde el
               15-sep-2026, el pago único; si la sesión guardó además la
               mensualidad, se muestran las dos modalidades. Las sesiones del 10 al
               14-sep (primerPago, o total igual a la mensualidad) quedan con su total. */
            const precio = fmtPrecioOACotizar(s.totalPrice, Number(s.totalPrice) === 0);
            const conMensual = _num(s.mensualidad) && !_num(s.primerPago) && _num(s.totalPrice) !== _num(s.mensualidad);
            out += `<a class="funnel-leak-item" href="https://wa.me/${s.phone.replace(/\D/g, "")}" target="_blank" rel="noopener" title="Abrir WhatsApp">
                <span class="funnel-leak-phone">${escapeHtml(s.phone)}</span>
                <span class="funnel-leak-meta">${tipo ? escapeHtml(tipo) + " · " : ""}${precio}${conMensual ? ` o ${fmtMoney(s.mensualidad)}/mes` : ""} · ${fechaTexto} el ${fecha}</span>
            </a>`;
        });
        out += "</div>";
        return out;
    };

    html += '<h3 style="margin:24px 0 4px;font-size:.95rem;color:#c7d3e8">💰 Para llamar — vieron el precio pero no pidieron la muestra</h3>';
    html += '<p style="margin:0 0 10px;font-size:.76rem;color:#6e7f9e">Llegaron a calcular el precio y no volvieron a tocar nada — nunca abrieron el modal de la muestra gratis. El precio de al lado es el que vieron en pantalla.</p>';
    html += vieronPrecioSinMuestra.length
        ? renderLeakList(vieronPrecioSinMuestra, "precioAt", "vio el precio")
        : '<p class="muted" style="max-width:640px;background:#111d35;border:1px dashed #1e2c49;border-radius:10px;padding:12px 14px;font-size:.84rem">Nadie se quedó solo en "vio el precio" en este rango — o pidieron la muestra, o no llegaron a calcular.</p>';

    html += '<h3 style="margin:24px 0 4px;font-size:.95rem;color:#c7d3e8">📞 Para llamar — vieron el precio, pidieron la muestra, pero no confirmaron</h3>';
    html += '<p style="margin:0 0 10px;font-size:.76rem;color:#6e7f9e">Números que ellos mismos cargaron en el paso 1. Quedaron en el medio: les interesó lo suficiente como para pedir la muestra gratis, pero no llegaron a mandar colores y descripción.</p>';
    html += faltanUnicos.length
        ? renderLeakList(faltanUnicos, "muestraAt", "pidió la muestra")
        : '<p class="muted" style="max-width:640px;background:#111d35;border:1px dashed #1e2c49;border-radius:10px;padding:12px 14px;font-size:.84rem">Nadie quedó en el medio en este rango — o confirmaron, o no llegaron a pedir la muestra.</p>';

    cont.innerHTML = html;
}

// --- Visitas por demo (datos desde /demo/track.php) ---
let demosRange = "7d";
let demosData  = null;   // último payload del server (para filtrar la búsqueda sin re-pedir)
// Estado del desplegable "Horarios de entrada" (persiste al re-renderizar/recargar).
let hourChartOpen = (() => {
    try { return localStorage.getItem("gky_hourchart_open") !== "0"; } catch (_) { return true; }
})();

document.querySelectorAll("#demosRanges button").forEach(b => {
    b.addEventListener("click", () => {
        const f = document.getElementById("demosFrom"), t = document.getElementById("demosTo");
        if (f) f.value = ""; if (t) t.value = "";
        document.getElementById("demosDatesClear").hidden = true;
        document.querySelectorAll("#demosRanges button").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        demosRange = b.dataset.range;
        renderDemos();
    });
});

wireDateRange({
    fromId: "demosFrom", toId: "demosTo", clearId: "demosDatesClear",
    rangesSel: "#demosRanges", getPreset: () => demosRange, onChange: renderDemos,
});

document.getElementById("demosSearch")?.addEventListener("input", () => {
    if (demosData) paintDemos(demosData);
});

function fmtDemoLast(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "recién";
    if (diff < 3600) return "hace " + Math.floor(diff / 60) + " min";
    if (diff < 86400) return "hace " + Math.floor(diff / 3600) + " h";
    if (diff < 172800) return "ayer";
    if (diff < 2592000) return "hace " + Math.floor(diff / 86400) + " días";
    return d.toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
}

async function renderDemos() {
    const cont = document.getElementById("demosContent");
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    try {
        const token = currentUser ? await currentUser.getIdToken() : "";
        const res = await fetch(`/demo/track.php?${rangeQuery(demosRange, "demosFrom", "demosTo")}`, {
            cache: "no-store",
            headers: { "Authorization": "Bearer " + token }
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        demosData = await res.json();
        paintDemos(demosData);
    } catch (e) {
        cont.innerHTML = '<p class="muted">No se pudieron cargar las visitas (' + escapeHtml(e.message || String(e)) + ').</p>';
    }
}

/* Límites de las franjas horarias [desde, hasta): 2 h en general, pero de 14 a 22
   va hora por hora (pedido de Pablo 24-jul — es la franja de más tráfico). */
const HOUR_BUCKET_BOUNDS = [
    [0, 2], [2, 4], [4, 6], [6, 8], [8, 10], [10, 12], [12, 14],
    [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22],
    [22, 24],
];

/* Franjas horarias de entrada a las demos: total de TODAS las demos sumadas.
   byHour = /demo/track.php: 24 enteros (una por hora, 0-23) en la versión nueva,
   o 12 (franjas de 2 h) en la vieja — soportamos ambas por si el deploy va parcial.
   No lo afecta el buscador (es el total global). Se renderiza como <details>
   plegable; el estado vive en hourChartOpen (persistido en localStorage). */
function hourChartHTML(byHour) {
    if (!Array.isArray(byHour)) return "";

    let buckets;   // [{ label, count }]
    if (byHour.length === 24) {
        const h = byHour.map(v => Number(v) || 0);
        buckets = HOUR_BUCKET_BOUNDS.map(([a, b]) => ({
            label: `${String(a).padStart(2, "0")} a ${String(b).padStart(2, "0")} h`,
            count: h.slice(a, b).reduce((s, x) => s + x, 0),
        }));
    } else if (byHour.length === 12) {   // backend viejo: franjas de 2 h
        buckets = byHour.map((v, i) => ({
            label: `${String(i * 2).padStart(2, "0")} a ${String(i * 2 + 2).padStart(2, "0")} h`,
            count: Number(v) || 0,
        }));
    } else {
        return "";
    }

    const total = buckets.reduce((s, b) => s + b.count, 0);
    if (total === 0) return "";
    const max = Math.max(1, ...buckets.map(b => b.count));
    const rows = buckets.map(b => {
        const width = b.count > 0 ? Math.max(Math.round((b.count / max) * 100), 3) : 0;
        return `<div class="sketch-stats-row">
            <span class="sketch-stats-label">${b.label}</span>
            <div class="sketch-stats-track"><div class="sketch-stats-fill" style="width:${width}%"></div></div>
            <span class="sketch-stats-count">${b.count}</span>
        </div>`;
    }).join("");

    const totalTxt = `${total.toLocaleString("es-AR")} ${total === 1 ? "visita" : "visitas"}`;
    return `<details class="hour-chart"${hourChartOpen ? " open" : ""} style="background:#111d35;border:1px solid #1e2c49;border-radius:12px;padding:14px 18px;margin-bottom:16px">
        <summary>
            <span style="font-size:.95rem;color:#c7d3e8;font-weight:600">🕐 Horarios de entrada a las demos</span>
            <span style="display:flex;align-items:center;gap:10px">
                <span style="font-size:.78rem;color:#8a9bb8;white-space:nowrap">${totalTxt}</span>
                <span class="hc-chevron" aria-hidden="true">▾</span>
            </span>
        </summary>
        <div class="hc-bars">
            <div style="font-size:.76rem;color:#6e7f9e;margin:2px 0 12px">Suma de todas las demos · franjas de 2 h (1 h entre las 14 y las 22)</div>
            ${rows}
        </div>
    </details>`;
}

/* Reengancha el toggle del desplegable tras cada render (innerHTML pisa listeners). */
function wireHourChartToggle() {
    const d = document.querySelector("#demosContent .hour-chart");
    if (!d) return;
    d.addEventListener("toggle", () => {
        hourChartOpen = d.open;
        try { localStorage.setItem("gky_hourchart_open", d.open ? "1" : "0"); } catch (_) {}
    });
}

function paintDemos(data) {
    const cont   = document.getElementById("demosContent");
    const totals = data.totals || {};
    let demos    = Array.isArray(data.demos) ? data.demos : [];
    const q      = (document.getElementById("demosSearch")?.value || "").trim().toLowerCase();
    if (q) demos = demos.filter(d => (d.demo || "").toLowerCase().includes(q));

    const card = (n, l) => `<div style="flex:1 1 140px;background:#111d35;border:1px solid #1e2c49;border-radius:12px;padding:14px 16px">
            <div style="font-size:1.7rem;font-weight:800;color:#fff">${Number(n || 0).toLocaleString("es-AR")}</div>
            <div style="font-size:.78rem;color:#8a9bb8">${l}</div>
        </div>`;
    const cards = `<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px">
            ${card(totals.visits, "Visitas totales")}
            ${card(totals.uniques, "Personas distintas")}
            ${card(totals.demos, "Demos con visitas")}
        </div>`;
    const hourChart = hourChartHTML(data.byHour);

    if (!demos.length) {
        cont.innerHTML = cards + hourChart + `<p class="muted">${q ? "Ningún demo coincide con la búsqueda." : "Todavía no hay visitas registradas en este período."}</p>`;
        wireHourChartToggle();
        return;
    }

    const maxVisits = demos.reduce((m, d) => Math.max(m, d.visits || 0), 0) || 1;
    const rows = demos.map(d => {
        const url = "https://gokywebs.com/demo/" + encodeURIComponent(d.demo) + "/";
        const pct = Math.round(((d.visits || 0) / maxVisits) * 100);
        return `<tr>
            <td>
                <a href="${escapeHtml(url)}" target="_blank" rel="noopener" style="color:#e6ecf7;text-decoration:none;font-weight:600">${escapeHtml(d.demo)}</a>
                <a href="${escapeHtml(url)}" target="_blank" rel="noopener" title="Abrir muestra" style="color:#60A5FA;font-size:.8rem;margin-left:6px;text-decoration:none">↗</a>
            </td>
            <td class="num">${(d.visits || 0).toLocaleString("es-AR")}</td>
            <td class="num">${(d.uniques || 0).toLocaleString("es-AR")}</td>
            <td style="color:#8a9bb8;font-size:.86rem;white-space:nowrap">${escapeHtml(fmtDemoLast(d.last))}</td>
            <td style="width:90px"><div style="height:8px;background:#243149;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#35e08b,#4a9eff);border-radius:4px"></div></div></td>
        </tr>`;
    }).join("");

    cont.innerHTML = cards + hourChart + `<div class="table-wrapper"><table class="clients-table"><thead><tr>
        <th>Demo</th><th class="num">Visitas</th><th class="num">Personas</th><th>Última</th><th>Relativo</th>
        </tr></thead><tbody>${rows}</tbody></table></div>`;
    wireHourChartToggle();
}

// --- Calendario DOM ---
const calGrid = document.getElementById("calGrid");
const calMonthLabel = document.getElementById("calMonthLabel");
const dayModal = document.getElementById("dayModal");
const dayModalTitle = document.getElementById("dayModalTitle");
const dayModalBody = document.getElementById("dayModalBody");
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();
/* Sumar días (Pablo, 16-oct): con "Elegir días" los clics marcan días en vez de abrir
   el día, la selección queda al pasar de mes y el recuadro de la izquierda suma las
   suscripciones de esos días (_renderCalSuma). Shift + clic marca el rango. */
let calEligiendo = false;
const calSeleccion = new Set();   // "YYYY-MM-DD"
let calUltimoElegido = "";
document.getElementById("calSuma")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cal-suma]");
    if (!b) return;
    if (b.dataset.calSuma === "elegir") calEligiendo = !calEligiendo;
    if (b.dataset.calSuma === "limpiar") { calSeleccion.clear(); calUltimoElegido = ""; }
    renderCal();
});

document.getElementById("calPrev").addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCal();
});
document.getElementById("calNext").addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCal();
});
document.getElementById("calHoy")?.addEventListener("click", () => {
    const hoy = new Date();
    calMonth = hoy.getMonth();
    calYear = hoy.getFullYear();
    renderCal();
});
document.getElementById("closeDayModalBtn").addEventListener("click", () => { dayModal.hidden = true; });
dayModal.addEventListener("click", (e) => { if (e.target === dayModal && !window.getSelection().toString().length) dayModal.hidden = true; });

// --- Estado ---
let clients = [];
let clientesCargados = false;   // hasta el primer snapshot, Clientes muestra "Cargando..."
let propuestas = [];
let propuestasCargadas = false;   // hasta el primer snapshot, Clientes muestra "Cargando..."
let propuestasListaVisible = [];  // lo que renderPropuestas() dejó filtrado; lo usa "Copiar carpetas"
let presupuestos = [];
let presupuestosCargados = false;
let leads = [];
let completados = [];
let tareas = [];
let mantenimiento = [];          // suscriptores (sin los avisos de baja / pausa)
let mantenimientoCargado = false; // llegó la primera foto de la colección (sincronizarRenovaciones no manda una lista a medias)
let mantenimientoAvisos = [];    // avisos de baja / pausa que deja el webhook de MP en la misma colección
let presupuestoFunnel = [];
let resenas = [];

// --- Botón nuevo cliente desde seguimientos ---
document.getElementById("openModalBtnSeg")?.addEventListener("click", () => openModal());

// --- Search seguimientos ---
document.getElementById("searchSegInput")?.addEventListener("input", renderSeg);

function getEstado(c) {
    const e = c.estadoCliente || "seguimiento1";
    if (e === "seguimiento" || e === "demo-presentada" || e === "quiere-demo") return "seguimiento2";
    if (e === "interesado") return "seguimiento1";
    return e;
}

/* ¿La web ya se entregó? (Pablo, 19-sep-2026) Clientes son las webs que se
   están armando; al entregarla (completarCliente) pasa a Mantenimiento, al plan
   mensual o al anual. completadoId cubre el momento en que entregadoAt todavía
   es un serverTimestamp sin resolver. */
function webEntregada(c) {
    return !!(c?.entregadoAt || c?.completadoId);
}

function formatDate(val) {
    if (!val) return "—";
    const [, m, d] = val.split("-");
    const months = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
    return `${parseInt(d)} de ${months[parseInt(m) - 1]}`;
}

function fmtMoney(n) {
    const v = Number(n) || 0;
    return v.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}

/* Catálogo de más de 100 productos en /presupuesto/ (ago-2026): el precio queda
   en 0 A PROPÓSITO — no es un dato faltante, es "a cotizar". `sinPrecio` es la
   fuente de verdad que manda /presupuesto/script.js; sin este chequeo, fmtMoney
   mostraría "$0" como si fuera un presupuesto real de precio cero. */
function fmtPrecioOACotizar(monto, sinPrecio) {
    return sinPrecio ? `<span style="color:#FCD34D">A cotizar</span>` : fmtMoney(monto);
}

/* ═══════════════════════════════════════════════════════════
   PLANES — plan mensual, plan anual o pago único (26-sep-2026 a la noche)
   La misma web se contrata con una de 3 modalidades, en el orden de las
   imágenes del bot (Pablo, 26-sep-2026):
   - PLAN MENSUAL por suscripción de Mercado Pago, sin pago inicial y sin
     permanencia.
   - PLAN ANUAL, sin suscripción: seña para arrancar, el resto al entregar
     (saldo = unico − sena) y después se cobra de nuevo cada año, a mano.
   - PAGO ÚNICO: seña y saldo como el anual, sin renovación del plan: incluye
     el primer año de hosting y dominio y el mantenimiento va aparte.
   Mismos montos que el bot (wabot/textos.php).
   En `clientes`, `modalidad` dice cuál eligió. El valor interno del plan anual
   sigue siendo 'unico' (el mismo que el formulario y el bot):
   - 'unico' (plan anual): valorTotal (precio por año), abono (lo cobrado),
     senaAt (la seña), renovacionAt (el próximo cobro anual; si no está, un año
     después de la seña) y renovaciones (los cobros anuales hechos).
   - 'propia' (pago único, web propia): valorTotal, abono y senaAt.
   - 'mensual': montoMensual, estadoSuscripcion, suscripcionDesde, preapprovalId.
   Los docs guardados antes no tienen el campo y se deducen (modalidadDe). Del
   modelo del 10 al 14-sep-2026 (primer pago + plan mensual) quedan primerPago /
   primerPagoAt: el panel los muestra, como "modelo anterior", solo en los docs
   que los traen cargados.
   ═══════════════════════════════════════════════════════════ */
// 3-nov-2026 (Pablo): un solo esquema, anual $140.000 / $190.000 y mensual $20.000 / $30.000 (del 24-oct al 3-nov el anual del resto fue $210.000).
// 6-oct-2026 (Pablo): mensual $20.000 / $30.000 (del 5 al 6-oct fue $22.000 / $32.000); anual $140.000 / $210.000 (24-oct: la tienda, cursos, inmobiliaria y noticias suben de $190.000; el sitio sigue igual. $140.000 / $190.000 desde el 9-oct a la noche; el 9-oct a la mañana subió a $160.000 / $240.000, del 7 al 9-oct fue $120.000 / $190.000, antes $140.000 / $220.000); pago único $240.000 / $330.000 (26-oct: el del sitio subió de $220.000).
// `sena` es la del plan anual, $60.000. Desde el 26-oct-2026 la seña del pago único es otra ($80.000 el sitio,
// $100.000 el resto) pero acá no es un dato aparte: el panel sigue usando `sena` también para el pago único.
// Desde el 26-oct el pago único vuelve a la oferta pública (pago único, anual y mensual). El mensual y el anual incluyen un cambio por mes;
// el plan con cambios ya no existe. Desde el 3-oct el pago único sale de la oferta pública (solo para
// quien pide la titularidad del código; lo maneja Pablo a mano): sigue acá para poder cotizarlo, pero
// los detalles sin modalidad elegida muestran solo el mensual y el anual.
// `unico` es el precio del plan anual; `propia`, el del pago único. A los
// clientes que ya tienen un plan, planDe les toma los montos guardados en el doc.
const PLANES = {
    profesional:  { label: "Sitio profesional",    unico: 140000, sena: 60000, mensual: 20000, propia: 240000 },
    ecommerce:    { label: "Ecommerce",            unico: 190000, sena: 60000, mensual: 30000, propia: 330000 },
    cursos:       { label: "Plataforma de cursos", unico: 190000, sena: 60000, mensual: 30000, propia: 330000 },
    inmobiliaria: { label: "Inmobiliaria",         unico: 190000, sena: 60000, mensual: 30000, propia: 330000 },
    // Desde el 19-sep-2026 el portal de noticias se cotiza como la tienda (Pablo): presupuestos/noticias.
    noticias:     { label: "Portal de noticias",   unico: 190000, sena: 60000, mensual: 30000, propia: 330000 },
};
// Tipo que no se reconoce: se cotiza como el resto (todo lo que no es sitio profesional).
const PLAN_RESTO = { unico: 190000, sena: 60000, mensual: 30000, propia: 330000 };
const PLAN_POR_LABEL = Object.fromEntries(Object.entries(PLANES).map(([key, p]) => [p.label, key]));
const MODALIDAD_LABELS = { unico: "Plan anual", mensual: "Plan mensual", propia: "Pago único" };
// Modalidades que se cobran con seña y saldo al entregar: el plan anual y la web propia.
function _conSena(modalidad) {
    return modalidad === "unico" || modalidad === "propia";
}
// Días antes del cobro anual en que el panel empieza a avisar.
const DIAS_AVISO_RENOVACION = 30;
// Modelo del 10-sep-2026: el plan arrancaba a los 7 días del primer pago. Solo
// cuenta para los clientes que tienen el primer pago registrado.
const DIAS_HASTA_EL_PLAN = 7;
/* Prueba de precios (31-oct-2026, wabot/ab-precios.php): el grupo B paga un
   pago inicial (primerPago, sin seña) y la mensualidad arranca al mes. El bot
   deja `grupoPrecios` en el boceto ('a2', 'b', 'a' o ''). */
function grupoPreciosDe(c) {
    return c?.grupoPrecios || c?.propuestaSnapshot?.grupoPrecios || "";
}
// Días entre el primer pago y el arranque del plan: un mes en el grupo B, 7 en el modelo del 10-sep.
function diasHastaElPlan(c) {
    return grupoPreciosDe(c) === "b" ? 30 : DIAS_HASTA_EL_PLAN;
}
// Los del cliente abierto en el modal (los deja abrirModalCliente en el campo del primer pago).
function diasHastaElPlanModal() {
    return Number(document.getElementById("primerPagoAt")?.dataset.dias) || DIAS_HASTA_EL_PLAN;
}

function _num(v) {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

/* Tipo de web → clave de PLANES. Acepta las claves del bot (landing, turnos,
   institucional, catalogo, lms…), las de la calculadora, las del alta manual
   (landing-reservas, ecommerce-elearning…) y las etiquetas tipeadas en el
   boceto ("Landing Page", "Plataforma LMS"). null si no se reconoce. */
function planKeyDeTipo(tipo) {
    const t = String(tipo || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    if (!t.trim()) return null;
    if (/noticia/.test(t)) return "noticias";
    if (/inmobil|propiedad|bienes raices/.test(t)) return "inmobiliaria";
    if (/e-?commerce|tienda|catalogo|shop|carrito/.test(t)) return "ecommerce";
    if (/e-?learning|\blms\b|curso|academia/.test(t)) return "cursos";
    if (/landing|sitio|profesional|institucional|turno|reserva|web.?completa|portfolio/.test(t)) return "profesional";
    return null;
}

/* Contrato del 15-sep-2026: la calculadora, los bocetos y los clientes nuevos
   traen `precioUnico` o `modalidad`. En esos docs `sena` es la seña del pago
   único; en los anteriores, `sena` y `primerPago` eran el primer pago del
   modelo que corría (compatibilidad). */
function _docConModalidad(d) {
    return !!d && (d.precioUnico != null || typeof d.modalidad === "string");
}

// La modalidad que el doc tiene elegida: 'unico' (plan anual), 'mensual', 'propia' o "" (sin elegir, o sin el campo).
function _modalidadElegida(d) {
    return d?.modalidad === "unico" || d?.modalidad === "mensual" || d?.modalidad === "propia" ? d.modalidad : "";
}

/* Modalidad de un doc de `clientes` o `completados` guardado antes del
   15-sep-2026, que no tiene el campo:
   - Un primer pago cobrado (primerPagoAt) es el modelo del 10 al 14-sep: mensual.
   - Un valorTotal de $100.000 o más solo lo tienen los proyectos de antes del
     10-sep (pago único): el primer pago nunca pasó de $90.000 y desde el 14-sep
     va en 0. El primerPago / montoMensual que pueda traer lo sugirió el modal
     del 10 al 14-sep al guardarlo.
   - Si no, primer pago o mensualidad → mensual; seña, senaAt o algo cobrado →
     pago único. Sin ningún dato, "". */
function _modalidadDeducida(c) {
    if (!c) return "";
    if (c.primerPagoAt) return "mensual";
    if (_num(c.valorTotal) >= 100000) return "unico";
    if (_num(c.primerPago) || _num(c.montoMensual)) return "mensual";
    if (_num(c.sena) || c.senaAt || _num(c.abono)) return "unico";
    return "";
}

// La modalidad elegida o, en los docs sin el campo, la deducida. "" = sin definir.
function modalidadDe(c) {
    return _modalidadElegida(c) || (typeof c?.modalidad === "string" ? "" : _modalidadDeducida(c));
}

// Precio acordado (valorTotal) si el doc se cobra con seña (plan anual o web propia); 0 en los demás.
function _precioUnicoGuardado(c) {
    return _conSena(modalidadDe(c)) ? _num(c.valorTotal) : 0;
}

/* Plan anual o web propia de un cliente: el precio acordado (valorTotal), lo
   cobrado (abono), la fecha de la seña (senaAt) y el saldo pendiente, que se
   cobra al entregar. */
function pagoUnicoDe(c) {
    const precio = _num(c.valorTotal);
    const cobrado = _num(c.abono);
    return { precio, cobrado, saldo: Math.max(0, precio - cobrado), senaAt: mantToDate(c.senaAt) };
}

function _sumarAnios(fecha, anios) {
    return new Date(fecha.getFullYear() + anios, fecha.getMonth(), fecha.getDate(), 12);
}

/* El plan anual arrancó el 19-sep-2026. Un cliente con el valor 'unico' de
   antes (la seña o la entrega son anteriores, o el doc ni siquiera tiene
   `modalidad`) contrató el pago único de entonces: incluía el primer año de
   mantenimiento y no se renueva como el plan anual. */
const INICIO_PLAN_ANUAL = new Date(2026, 8, 19);
function _pagoUnicoAnterior(c) {
    if (modalidadDe(c) !== "unico") return false;
    if (typeof c?.modalidad !== "string") return true;
    const inicio = mantToDate(c.senaAt) || mantToDate(c.entregadoAt);
    return !!inicio && inicio < INICIO_PLAN_ANUAL;
}

/* El cobro anual de un cliente del plan anual (19-sep-2026): se cobra de nuevo
   cada año, sin suscripción. La fecha es la guardada (renovacionAt) o, si no
   está, un año después de la seña (Pablo, 19-sep); sin seña registrada no corre.
   El monto es el precio del plan (valorTotal). estado: 'sin_fecha',
   'al_dia', 'por_vencer' (faltan DIAS_AVISO_RENOVACION días o menos) o
   'vencido'. En el pago único anterior (`legado`), la fecha es el fin del año
   de mantenimiento incluido (un año después de la entrega) y no hay cobro anual. null si el cliente no es
   del plan anual. */
function renovacionAnualDe(c) {
    if (modalidadDe(c) !== "unico") return null;
    const legado = _pagoUnicoAnterior(c);
    const guardada = mantToDate(c.renovacionAt);
    // El plan anual se cuenta desde la seña; el mantenimiento del pago único anterior, desde la entrega.
    const desde = legado ? mantToDate(c.entregadoAt) : mantToDate(c.senaAt);
    const proximo = guardada
        ? new Date(guardada.getFullYear(), guardada.getMonth(), guardada.getDate(), 12)
        : (desde ? _sumarAnios(desde, 1) : null);
    const cobros = Array.isArray(c.renovaciones) ? c.renovaciones : [];
    const ultimo = cobros.length ? cobros[cobros.length - 1] : null;
    const monto = legado ? 0 : _num(c.valorTotal);
    if (!proximo) return { proximo: null, monto, estado: "sin_fecha", dias: null, ultimo, legado };
    const hoy = new Date();
    const dias = Math.ceil((new Date(proximo.getFullYear(), proximo.getMonth(), proximo.getDate()) - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 86400000);
    const estado = dias < 0 ? "vencido" : dias <= DIAS_AVISO_RENOVACION ? "por_vencer" : "al_dia";
    return { proximo, monto, estado, dias, ultimo, legado };
}

// Precio único que solo estaba cotizado: no se cobró nada y no quedó en un cliente mensual.
function _cotizacionSinCobro(c) {
    return _precioUnicoGuardado(c) > 0 && !_num(c.abono) && !c.senaAt;
}

/* Plan y montos de un doc: cliente (planLabel, valorTotal si es de pago único,
   montoMensual), boceto o presupuesto de la calculadora (precioUnico, sena,
   mensualidad, modalidad) o snapshot de un boceto. `extra` es el boceto o el
   lead del que salió, por si el doc no trae los montos; lo que falte sale del
   tipo de web. Trae las dos modalidades (unico, sena, saldo, mensual) y
   `modalidad`, la elegida en el doc o en `extra` ("" si ninguno eligió).
   `primerPago` es solo del modelo del 10 al 14-sep-2026: el campo o, en los
   docs sin el contrato del 15-sep, `sena`. planLabel "" = plan sin definir, a
   propósito. */
function planDe(src, extra = null) {
    const s = src || {};
    const x = extra || {};
    const guardado = typeof s.planLabel === "string" ? s.planLabel.trim() : null;
    let key = guardado !== null ? (PLAN_POR_LABEL[guardado] || null) : null;
    if (guardado === null) {
        for (const f of [s, s.propuestaSnapshot, extra]) {
            if (!f) continue;
            // tipoWeb: lo que marca el bot al armar el prospecto (wabot_lead_tipo_web, 11-oct).
            key = [f.tipoWeb, f.tipoDetectado, f.tipoDetectadoLabel, f.tipo_web, f.siteType].map(planKeyDeTipo).find(Boolean) || null;
            if (key) break;
        }
    }
    const base = key ? PLANES[key] : PLAN_RESTO;
    // Montos que cotizó la calculadora o el boceto con las dos modalidades.
    const cotizado = [s, x].find(f => _num(f.precioUnico)) || {};
    const guardadoEnDoc = _precioUnicoGuardado(s);
    // El precio guardado vale para su modalidad: el de una web propia no es el del plan anual.
    const unico = (modalidadDe(s) === "unico" && guardadoEnDoc) || _num(cotizado.precioUnico) || base.unico;
    const propia = (modalidadDe(s) === "propia" && guardadoEnDoc) || base.propia;
    const sena = _num(cotizado.sena) || base.sena;
    const senaAnterior = f => _docConModalidad(f) ? 0 : _num(f.sena);
    return {
        key,
        label: guardado !== null ? guardado : (key ? PLANES[key].label : ""),
        modalidad:  _modalidadElegida(s) || _modalidadElegida(x),
        unico,
        propia,
        sena,
        saldo:      Math.max(0, unico - sena),
        mensual:    _num(s.montoMensual) || _num(s.mensualidad) || _num(x.montoMensual) || _num(x.mensualidad) || base.mensual,
        primerPago: _num(s.primerPago) || _num(x.primerPago) || senaAnterior(s) || senaAnterior(x),
        grupoB:     grupoPreciosDe(s) === "b" || grupoPreciosDe(x) === "b",
    };
}

/* Boceto del que salió un cliente: el vivo si todavía existe o la copia que
   se guardó al pasarlo a Seguimiento; si vino de la calculadora sin boceto, su
   presupuesto (trae los montos y la modalidad que eligió). */
function propuestaDeCliente(c) {
    return (c.propuestaId && propuestas.find(p => p.id === c.propuestaId)) || c.propuestaSnapshot
        || (c.presupuestoId && presupuestos.find(p => p.id === c.presupuestoId)) || null;
}

/* Suscriptor de Mantenimiento (lo escribe el webhook de Mercado Pago) que
   corresponde a un cliente: por ID de la suscripción, email o WhatsApp. Las
   colecciones no se fusionan; solo se cruzan al pintar. Por email o WhatsApp
   puede haber más de una suscripción (se dio de baja y se volvió a suscribir):
   manda la que no tiene baja. */
function mantenimientoDeCliente(c) {
    const pre = String(c.preapprovalId || "").trim();
    const email = String(c.email || "").trim().toLowerCase();
    const tel = cleanArgPhone(c.telefono);
    const vigente = lista => lista.find(m => avisoMantDe(m)?.tipoEvento !== "baja") || lista[0] || null;
    /* 12-dic: por mail o teléfono no se toma el suscriptor que salió de OTRA web (otro completado): NAT Training
       y D.Sur son de la misma persona, el mantenimiento es de D.Sur y el «recibimos tu pago» salió con NAT TRAINING. */
    const comp = String(c.completadoId || "").trim();
    const deEsta = m => !comp || !String(m.completadoId || "").trim() || String(m.completadoId).trim() === comp;
    return (pre && mantenimiento.find(m => m.id === pre || String(m.preapprovalId || "").trim() === pre))
        || (email && vigente(mantenimiento.filter(m => deEsta(m) && String(m.email || "").trim().toLowerCase() === email)))
        || (tel.length >= 8 && vigente(mantenimiento.filter(m => deEsta(m) && cleanArgPhone(m.whatsapp) === tel)))
        || null;
}

function _fechaDeInput(valor) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valor || ""));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : null;
}

function _sumarDias(fecha, dias) {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias, 12);
}

/* Cómo se ve la suscripción de un cliente en el tab Clientes. Una baja manda:
   la cargada a mano o el aviso de baja que deja el webhook cuando la suscripción
   se cancela en Mercado Pago. Si no, un suscriptor activo en Mantenimiento (sin
   aviso de pausa) la vuelve 'activa'; si no, vale lo guardado ('pendiente' por
   defecto). El inicio es el guardado, o el primer pago + 7 días (modelo
   anterior), o el alta en Mercado Pago. */
function suscripcionDe(c) {
    const plan = planDe(c, propuestaDeCliente(c));
    const mant = mantenimientoDeCliente(c);
    const aviso = avisoMantDe(mant || c);
    const primerPagoAt = mantToDate(c.primerPagoAt);
    const inicio = mantToDate(c.suscripcionDesde)
        || (primerPagoAt ? _sumarDias(primerPagoAt, diasHastaElPlan(c)) : null)
        || mantToDate(mant?.createdAt);
    // La medianoche local del día ARGENTINO del inicio (23-nov): con el día local, las 21 h de Argentina ya eran mañana en París.
    const diaInicio = inicio ? _diaDe(inicio).split("-").map(Number) : null;
    const desde = diaInicio ? new Date(diaInicio[0], diaInicio[1] - 1, diaInicio[2]) : null;
    const mantActivo = !!mant && !aviso && (mant.estado || "activo") === "activo";
    /* 12-nov (Pablo: «Marilu Casandra Fridel canceló la suscripción pero no me figura en el admin»):
       la suscripción vinculada por ID que se canceló en Mercado Pago es una baja, aunque la ficha diga
       activa (seguía en Suscripción como Activo y sumando a lo que entra por mes). El que paga por afuera no. */
    const preId = String(c.preapprovalId || mant?.preapprovalId || "").trim();
    // Solo la que la ficha todavía daba por activa: la baja ya cargada a mano sigue como estaba (Gianaria, oculta en Cobros fallidos).
    const subMp = preId && c.estadoSuscripcion !== "baja" && c.pagaPorFuera !== true && mant?.pagaPorFuera !== true
        ? (ingresosMp?.suscripciones || []).find(s => String(s.id) === preId) : null;
    const bajaMp = subMp?.estado === "cancelled" ? (mantToDate(subMp.baja) || new Date()) : null;
    const estado = (c.estadoSuscripcion === "baja" || aviso?.tipoEvento === "baja" || bajaMp) ? "baja"
        : (mantActivo || c.estadoSuscripcion === "activa") ? "activa"
        : "pendiente";
    return {
        plan,
        mensual: _num(c.montoMensual) || _num(mant?.monto) || plan.mensual,
        // Sin pago inicial desde el 14-sep-2026: solo el que el doc tiene cargado
        // (modelo anterior), nunca uno sugerido por el boceto.
        primerPago: _num(c.primerPago) || (primerPagoAt ? plan.primerPago : 0),
        primerPagoAt,
        desde,
        estado,
        mant,
        // Aviso de baja / pausa de Mercado Pago que dejó el webhook, o null.
        aviso,
        // Fecha de la baja en Mercado Pago de la suscripción vinculada, o null.
        bajaMp,
        porActivar: estado === "pendiente" && !!desde && desde <= new Date(),
        preapprovalId: String(c.preapprovalId || mant?.preapprovalId || "").trim(),
        // Lo abonado con el modelo anterior, para no perderlo de vista.
        abonoAnterior: !_num(c.primerPago) && !primerPagoAt ? _num(c.abono) : 0,
    };
}

/* Filas del plan para los detalles (brief, boceto, presupuesto): la modalidad
   elegida o, si el doc todavía no eligió, el mensual y el anual (desde el
   3-oct-2026 el pago único solo aparece si es la modalidad elegida). El primer pago solo aparece, como modelo anterior, en
   los docs que lo traen; nunca se suma a la mensualidad. */
function _planRowsHTML(plan) {
    const fila = (label, valor) => `<div class="prop-row"><span class="prop-label">${label}</span><span>${valor}</span></div>`;
    return `<div class="prop-row"><span class="prop-label">Plan</span><span style="font-weight:700;color:#4ade80">${escapeHtml(plan.label || "Sin definir")}</span></div>
        ${plan.modalidad ? fila("Modalidad", MODALIDAD_LABELS[plan.modalidad]) : ""}
        ${plan.primerPago ? fila(plan.grupoB ? "Pago inicial (grupo B)" : "Primer pago (modelo anterior)", fmtMoney(plan.primerPago)) : ""}
        ${!plan.modalidad || plan.modalidad === "mensual" ? fila("Plan mensual", `${fmtMoney(plan.mensual)}/mes${plan.primerPago ? (plan.grupoB ? ", arranca al mes del pago inicial" : `, arrancaba a los ${DIAS_HASTA_EL_PLAN} días del primer pago`) : ", sin pago inicial"}`) : ""}
        ${!plan.modalidad || plan.modalidad === "unico" ? fila("Plan anual", `${fmtMoney(plan.unico)} por año: seña de ${fmtMoney(plan.sena)} para arrancar, el resto (${fmtMoney(plan.saldo)}) al entregar y después se cobra cada año, sin suscripción`) : ""}
        ${plan.modalidad === "propia" ? fila("Pago único", `${fmtMoney(plan.propia)}: seña de ${fmtMoney(plan.sena)} para arrancar y el resto al entregar; incluye el primer año de hosting y dominio, el mantenimiento va aparte`) : ""}`;
}

// Montos del plan en una línea, para las tablas: los de la modalidad elegida o, sin elegir, el mensual y el anual
// (el pago único ya no se ofrece de entrada, 3-oct-2026).
function _planMontosTexto(plan, modalidad = plan.modalidad) {
    if (modalidad === "unico") return `plan anual ${fmtMoney(plan.unico)}`;
    if (modalidad === "mensual") return `${fmtMoney(plan.mensual)}/mes`;
    if (modalidad === "propia") return `pago único ${fmtMoney(plan.propia)}`;
    return `${fmtMoney(plan.mensual)}/mes o plan anual ${fmtMoney(plan.unico)}`;
}

// Los adicionales de /presupuesto/ se guardan como slug (`calendario`, `login`…).
// Sin esto, el modal de un lead mostraba "calendario, login, dominio-com" crudo.
const FUNCIONALIDAD_LABELS = {
    "calendario":  "Agenda de turnos",
    "login":       "Login de usuarios",
    "dominio-com": "Dominio .com",
};

const PRESUPUESTO_CATALOGO_QTY_LABELS = {
    "q0-20":   "hasta 20 productos",
    "q20-50":  "entre 20 y 50 productos",
    "q50-100": "entre 50 y 100 productos",
    "q100+":   "más de 100 productos",
};

function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

const OBJETIVO_LABELS = {
    "vender-online": "Productos y venta online",
    "catalogo-whatsapp": "Productos y venta por WhatsApp",
    "mostrar-servicios": "Mostrar servicios",
    "mostrar-productos-wp": "Mostrar productos (WhatsApp)",
    "cursos-digitales": "Vender cursos / productos digitales",
    "mostrar-negocio": "Mostrar servicios o prestaciones",
    "portfolio": "Mostrar portafolio",
    "inmobiliaria": "Bienes raíces / Inmobiliaria",
    "reservas-turnos": "Sistema de reserva de turnos, citas o alojamientos",
};

/* Instagram del cliente (28-sep): el formulario lo guarda como usuario, pero
   bocetos viejos o cargados a mano pueden traer "@usuario" o el link entero. */
function instagramUsuario(valor) {
    let t = String(valor ?? "").trim();
    const enLink = t.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
    if (enLink) t = enLink[1];
    t = t.replace(/^@+/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(t) && !["p", "reel", "reels", "stories", "explore"].includes(t.toLowerCase()) ? t : "";
}
function instagramUrl(valor) {
    const u = instagramUsuario(valor);
    return u ? `https://www.instagram.com/${u}/` : "";
}
function instagramLinkHTML(valor, extraStyle = "") {
    const u = instagramUsuario(valor);
    return u ? `<a href="${instagramUrl(u)}" target="_blank" rel="noopener noreferrer" class="prop-instagram" style="${extraStyle}" title="Abrir el Instagram en otra pestaña">instagram.com/${escapeHtml(u)} ↗</a>` : "";
}

const EMPTY_COPY_VALUES = new Set(["", "(no completó)", "(no seleccionó)", "No aplica", "—"]);

function cleanFieldValue(value) {
    const text = Array.isArray(value) ? value.filter(Boolean).join(", ") : String(value ?? "");
    const trimmed = text.trim();
    return EMPTY_COPY_VALUES.has(trimmed) ? "" : trimmed;
}

function formatObjetivosValue(value) {
    if (Array.isArray(value)) {
        return value.map(v => OBJETIVO_LABELS[v] || v).filter(Boolean).join(", ");
    }
    return cleanFieldValue(value);
}

function formatFuncionalidadesValue(value) {
    if (Array.isArray(value)) {
        return value.map(v => FUNCIONALIDAD_LABELS[v] || v).filter(Boolean).join(", ");
    }
    return cleanFieldValue(value);
}

function formatCopyRows(rows) {
    return rows
        .map(({ title, value, optional = true }) => ({ title, value: cleanFieldValue(value), optional }))
        .filter(row => row.value || !row.optional)
        .map(row => `${row.title}\n${row.value}`)
        .join("\n\n");
}

function formatAMPM(hora24) {
    const [hStr, mStr] = (hora24 || "").split(":");
    const h = parseInt(hStr, 10);
    if (isNaN(h)) return hora24;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${mStr || "00"} ${suffix}`;
}

function cleanArgPhone(raw) {
    let digits = String(raw ?? "").replace(/\D/g, "");
    if (digits.length > 10 && digits.startsWith("54")) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("9")) digits = digits.slice(1);
    return digits;
}

async function fetchProtectedFile(filePath, nombre) {
    const idToken = await currentUser.getIdToken();
    const params = new URLSearchParams({ file: filePath, nombre: nombre || 'logo' });
    const res = await fetch('/admin/download-logo.php?' + params.toString(), {
        headers: { 'Authorization': 'Bearer ' + idToken }
    });
    if (!res.ok) throw new Error('No se pudo descargar el archivo');
    guardarBlobComoArchivo(await res.blob(), nombre);
}

function guardarBlobComoArchivo(blob, nombre) {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = nombre || 'logo';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
}

/* El nombre del archivo lo decide el servidor (lleva el nombre del negocio y
   dice si es un zip o una imagen suelta): sale del Content-Disposition. */
function nombreDeLaRespuesta(res, fallback) {
    const cd = res.headers.get('Content-Disposition') || '';
    const m = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
    return m ? m[1].trim() : fallback;
}

/* Baja TODAS las imágenes que mandó el cliente, juntas. Antes bajaba una sola
   —la que el bot eligió como logo— y el resto había que ir a buscarlas de a una
   al chat. La URL sale de logoUrl, que ya trae la conversación en el query
   string, así que funciona igual con los bocetos viejos. */
async function downloadImagenesCliente(logoUrl, negocio) {
    try {
        const tel = new URL(logoUrl).searchParams.get('tel');
        if (!tel) throw new Error('El boceto no tiene la conversación del cliente');
        await wabotAuthHandshake();
        const res = await fetch('../wabot/admin.php?accion=imagenes&tel=' + encodeURIComponent(tel),
                                { credentials: 'same-origin' });
        if (!res.ok) throw new Error('El panel del bot no devolvió las imágenes');
        const fallback = 'imagenes-' + (negocio || tel).replace(/[^\w.-]+/g, '-').toLowerCase() + '.zip';
        guardarBlobComoArchivo(await res.blob(), nombreDeLaRespuesta(res, fallback));
    } catch (err) {
        console.error(err);
        alert('No se pudieron descargar las imágenes del cliente.');
    }
}
window.downloadImagenesCliente = downloadImagenesCliente;

/* El zip de imágenes que armó ChatGPT («Gokywebs Copiar 10») para el boceto
   (29-oct): lo sube la PC (tools/chatgpt-zips) y queda en el panel del bot. */
async function downloadImagenesIa(id, nombre) {
    try {
        await wabotAuthHandshake();
        const res = await fetch('../wabot/admin.php?accion=imagenes_ia&id=' + encodeURIComponent(id) + '&nombre=' + encodeURIComponent(nombre || ''),
                                { credentials: 'same-origin' });
        if (!res.ok) throw new Error('El panel del bot no devolvió el zip');
        guardarBlobComoArchivo(await res.blob(), nombreDeLaRespuesta(res, nombre || ('imagenes-ia-' + id + '.zip')));
    } catch (err) {
        console.error(err);
        alert('No se pudo descargar el zip de imágenes de ChatGPT.');
    }
}
window.downloadImagenesIa = downloadImagenesIa;

function initRealtime() {
    const q = query(collection(db, "clientes"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snap) => {
        clients = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        clientesCargados = true;
        refrescarErroresPorClientes();
        render();
        sembrarPendientes();
        // Mantenimiento lista las webs entregadas y cruza las suscripciones con los clientes.
        renderMantenimiento();
        if (activeTab === "seguimientos") renderSeg();
        if (activeTab === "calendario") renderCal();
        if (activeTab === "finanzas") renderFinanzas();
        if (enMetrica("stats")) renderStats();
        if (activeTab === "inversion" && inversionContactos !== null) renderInversion();
        // Por anuncio cruza los contactos con estos clientes: un cliente nuevo cambia "Pasaron a Cliente".
        if (activeTab === "inversion" && inversionVista === "anuncios" && anunciosDatos) renderAnuncios();
        if (activeTab === "inversion" && inversionVista === "autores") renderAutores();
    }, (err) => {
        console.error(err);
        tbody.innerHTML = `<tr class="empty-row"><td colspan="5">Error cargando clientes: ${escapeHtml(err.message)}</td></tr>`;
    });

    // ── Gasto en publicidad por semana (pestaña Inversión) ──
    onSnapshot(collection(db, "gastoPublicidad"), (snap) => {
        gastoAdsPorSemana = new Map(snap.docs.filter(d => d.id !== COTIZACION_DOLAR_DOC).map(d => [d.id, gastoDeSemana(d.data())]));
        const cot = Number(snap.docs.find(d => d.id === COTIZACION_DOLAR_DOC)?.data().valor);
        if (cot > 0) cotizacionDolar = cot;
        const inputCot = document.getElementById("inversionDolar");
        if (inputCot && document.activeElement !== inputCot) inputCot.value = cotizacionDolar;
        if (activeTab === "inversion" && inversionContactos !== null) renderInversion();
    }, (err) => {
        console.error("Gasto publicidad error:", err);
    });

    // ── Gastos fijos y adicionales (pestaña Finanzas) ──
    onSnapshot(collection(db, "finanzasGastos"), (snap) => {
        finGastos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        finGastosError = "";
        if (activeTab === "finanzas") renderFinanzas();
    }, (err) => {
        console.error("Gastos (Finanzas) error:", err);
        finGastosError = err.message;
        if (activeTab === "finanzas") renderFinanzas();
    });

    // ── Propuestas realtime (Bocetos) ──
    const qProp = query(collection(db, "propuestas"), orderBy("createdAt", "desc"));
    onSnapshot(qProp, (snap) => {
        propuestas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        propuestasCargadas = true;
        renderFechaChips();
        renderPropuestas();
        renderLeads(); // actualizar badges de bocetos en la tabla de presupuestos
        if (activeTab === "clientes") render();
        sembrarPendientes();
        if (activeTab === "completados") renderCompletados();
        if (enMetrica("stats")) renderStats();
        if (enMetrica("embudo")) renderEmbudoPresupuesto();
        const el = document.getElementById("countPropuestas");
        if (el) el.textContent = propuestas.length;
        // Los que el bot ya presentó solo (18 h / 14 h, wabot/presentar.php) pasan a Seguimiento.
        finalizarAutoPresentadas();
    }, (err) => {
        console.error("Propuestas error:", err);
    });

    // ── Completados ──
    const qComp = query(collection(db, "completados"), orderBy("completadoAt", "desc"));
    onSnapshot(qComp, (snap) => {
        completados = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        refrescarErroresPorClientes();
        renderCompletados();
        if (enMetrica("stats")) renderStats();
        const el = document.getElementById("countCompletados");
        if (el) el.textContent = completados.length;
    }, (err) => {
        console.error("Completados error:", err);
    });

    // ── Presupuestos + Leads en una sola colección ──
    // Los que pagaron desde /presupuesto/ (tab "Pagaron": la seña o la suscripción) no tienen estado:'lead'
    // Los leads (calcularon precio sin pagar) tienen estado:'lead'
    const qPres = query(collection(db, "presupuestos"), orderBy("createdAt", "desc"));
    onSnapshot(qPres, (snap) => {
        presupuestos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        presupuestosCargados = true;
        sembrarPendientes();

        // Separar los que pagaron y los leads del mismo array
        // Pagaron: clientes reales que pagaron via Mercado Pago → SIEMPRE tienen paymentStatus
        // Leads: calcularon precio sin pagar → tienen estado:'lead', NUNCA tienen paymentStatus
        leads = presupuestos.filter(p => p.estado === 'lead');
        const senados = presupuestos.filter(p => p.paymentStatus);

        renderPresupuestos();
        renderLeads();
        if (enMetrica("embudo")) renderEmbudoPresupuesto();

        const elSenados = document.getElementById("countPresupuestos");
        if (elSenados) elSenados.textContent = senados.length;
        const elLeads = document.getElementById("countLeads");
        if (elLeads) elLeads.textContent = leads.length;
    }, (err) => {
        console.error("Presupuestos error:", err);
    });

    // ── Tareas personales del calendario ──
    const qTareas = query(collection(db, "tareas"), orderBy("createdAt", "desc"));
    onSnapshot(qTareas, (snap) => {
        tareas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (activeTab === "calendario") renderCal();
    }, (err) => {
        console.error("Tareas error:", err);
    });

    // ── Embudo exhaustivo del presupuesto (un doc por sesión, ver script.js
    //    de /presupuesto/: step1At/step2At/step3At/precioAt/muestraAt/confirmoAt) ──
    const qFunnel = query(collection(db, "presupuesto_funnel"), orderBy("updatedAt", "desc"));
    onSnapshot(qFunnel, (snap) => {
        presupuestoFunnel = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (enMetrica("embudo")) renderEmbudoPresupuesto();
    }, (err) => {
        console.error("Embudo presupuesto error:", err);
    });

    // ── Mantenimiento (suscriptores + avisos de baja / pausa) ──
    const qMant = query(collection(db, "mantenimiento"), orderBy("createdAt", "desc"));
    onSnapshot(qMant, (snap) => {
        const docsMant = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // El webhook de MP deja en la misma colección los avisos de baja / pausa
        // (tipoEvento): no son suscriptores y se cruzan con ellos al pintar. Un
        // tipoEvento desconocido no se muestra ni como suscriptor ni como aviso.
        mantenimientoAvisos = docsMant.filter(d => d.tipoEvento === "baja" || d.tipoEvento === "pausa");
        // Los cobros fallidos que Pablo ocultó (6-nov): un doc aparte, con tipoEvento "ocultos".
        mantOcultos = docsMant.find(d => d.id === MANT_OCULTOS_ID) || null;
        mantenimiento = docsMant.filter(d => !d.tipoEvento);
        mantenimientoCargado = true;
        refrescarErroresPorClientes();
        // Pinta la tabla y el contador del tab (suscriptores activos, sin las bajas).
        renderMantenimiento();
        // Clientes cruza la suscripción con Mantenimiento (estado, ID de Mercado Pago, bajas).
        if (clientesCargados) render();
        // El Calendario cruza a los suscriptores con Mercado Pago: «Paga por afuera» / «Pagó» desde ahí (13-nov).
        if (activeTab === "calendario") renderCal();
    }, (err) => {
        console.error("Mantenimiento error:", err);
    });

    // ── Contraseñas de Mantenimiento ──
    onSnapshot(collection(db, "credenciales"), (snap) => {
        credenciales = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => String(a.cliente).localeCompare(String(b.cliente), "es", { sensitivity: "base" }));
        renderCredenciales();
    }, (err) => {
        console.error("Credenciales error:", err);
        const tbody = document.getElementById("credTbody");
        if (tbody) tbody.innerHTML = `<tr class="empty-row"><td colspan="5">No se pudieron leer: ${escapeHtml(err.message)}</td></tr>`;
    });

    // ── Reseñas de demos (botón flotante de snippets_canonicos_demos §9) ──
    const qResenas = query(collection(db, "resenas"), orderBy("createdAt", "desc"));
    onSnapshot(qResenas, (snap) => {
        resenas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Si el modal de un cliente está abierto, refrescarle la sección de
        // reseñas por si llegó una nueva mientras Pablo lo tenía a la vista.
        const openId = document.getElementById("clientId")?.value;
        if (openId && modal && !modal.hidden) renderResenasEnModal(openId);
    }, (err) => {
        console.error("Reseñas error:", err);
    });
}

/* El botón de la demo (snippets_canonicos_demos §9) guarda `slug` ya pasado
   por la MISMA slugify que slugNegocio() de acá abajo, calculado desde la
   URL /demo/<slug>/ — así no hace falta configurar nada por proyecto: alcanza
   con recalcular el slug del nombre del negocio del cliente y comparar. */
function resenasParaCliente(c) {
    const slugCliente = slugNegocio(c.proyecto || c.nombre || "");
    if (!slugCliente) return [];
    return resenas.filter(r => slugNegocio(r.slug || "") === slugCliente);
}

/* Pinta la sección "Reseñas de esta demo" dentro del modal de cliente/seguimiento
   y marca como vistas las que todavía no lo estaban — Pablo ya las tiene
   delante, no hace falta un botón "marcar como leído" aparte. */
async function renderResenasEnModal(clientId) {
    const section = document.getElementById("resenasInfoSection");
    const body    = document.getElementById("resenasInfoBody");
    const summary = document.getElementById("resenasInfoSummary");
    const c = clients.find(x => x.id === clientId);
    if (!section || !body || !c) return;

    const lista = resenasParaCliente(c);
    if (!lista.length) {
        section.style.display = "none";
        body.innerHTML = "";
        return;
    }

    const sinVer = lista.filter(r => !r.visto).length;
    section.style.display = "";
    if (summary) summary.textContent = `⭐ Devoluciones de esta demo (${lista.length}${sinVer ? `, ${sinVer} nueva${sinVer > 1 ? "s" : ""}` : ""})`;
    section.querySelector("details")?.toggleAttribute("open", sinVer > 0);

    body.innerHTML = lista.map(r => {
        const estrellas = r.rating ? "★".repeat(r.rating) + "☆".repeat(5 - r.rating) : "";
        const fecha = r.createdAt?.toDate
            ? r.createdAt.toDate().toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
            : "";
        const campos = [
            r.colores   ? { label: "Colores",   texto: r.colores } : null,
            r.contenido ? { label: "Contenido", texto: r.contenido } : null,
            r.otros     ? { label: "Otros",     texto: r.otros } : null,
        ].filter(Boolean);
        const camposHTML = campos.length
            ? campos.map(f => `<p class="resena-mensaje"><strong>${f.label}:</strong> ${escapeHtml(f.texto)}</p>`).join("")
            : `<p class="resena-mensaje muted">Solo calificación, sin comentario.</p>`;
        return `
            <div class="resena-card${r.visto ? "" : " resena-card--nueva"}">
                ${estrellas ? `<div class="resena-stars">${estrellas}</div>` : ""}
                ${camposHTML}
                <div class="resena-meta">${escapeHtml(fecha)}${!r.visto ? ' <span class="resena-nueva-tag">Nueva</span>' : ""}</div>
            </div>`;
    }).join("");

    const sinVerIds = lista.filter(r => !r.visto).map(r => r.id);
    if (sinVerIds.length) {
        try {
            const batch = writeBatch(db);
            sinVerIds.forEach(id => batch.update(doc(db, "resenas", id), { visto: true }));
            await batch.commit();
        } catch (err) {
            console.error("No se pudo marcar la reseña como vista:", err);
        }
    }
}

function _updateClientCounters() {
    // El tab Clientes cuenta las webs en desarrollo; las entregadas, Mantenimiento.
    const nClientes = clients.filter(c => getEstado(c) === "cliente" && !webEntregada(c)).length;
    const nSeg = clients.filter(c => getEstado(c) === "seguimiento1").length;
    const nUM = clients.filter(c => getEstado(c) === "ultimo-mensaje").length;
    const nSB = clients.filter(c => getEstado(c) === "standby").length;

    document.getElementById("countClientesTab").textContent = nClientes;
    const porCobrarLista = clients.filter(c => getEstado(c) === "cliente" && !webEntregada(c) && esPorCobrar(c));
    const cp1 = document.getElementById("cliCountProceso"); if (cp1) cp1.textContent = nClientes - porCobrarLista.length;
    const cp2 = document.getElementById("cliCountCobrar"); if (cp2) cp2.textContent = porCobrarLista.length;
    const resumenCobrar = document.getElementById("clientesCobrarResumen");
    if (resumenCobrar) {
        // Pago único y plan anual: el saldo que falta; modalidad sin definir: la mensualidad de los que todavía no se suscribieron.
        const saldos = porCobrarLista.filter(c => _conSena(modalidadDe(c)) && !c.sinPrecio).reduce((a, c) => a + pagoUnicoDe(c).saldo, 0);
        const mensuales = porCobrarLista.filter(c => !_conSena(modalidadDe(c)) && suscripcionDe(c).estado !== "activa").reduce((a, c) => a + suscripcionDe(c).mensual, 0);
        resumenCobrar.hidden = clientesVista !== "cobrar" || !porCobrarLista.length;
        resumenCobrar.textContent = `Falta cobrar ${fmtMoney(saldos)} de saldos de pago único y plan anual${mensuales ? ` y ${fmtMoney(mensuales)} por mes de planes sin definir sin suscripción activa` : ""}.`;
    }
    const seg1El = document.getElementById("countSeg1");
    if (seg1El) seg1El.textContent = nSeg;
    const totalSegEl = document.getElementById("totalSeguimientos");
    if (totalSegEl) totalSegEl.textContent = nSeg + nUM + nSB;
    const interesados = clients.filter(c => getEstado(c) === "seguimiento1" && _tipoSeguimiento(c) === "interesados").length;
    const nPresentadas = nSeg - interesados;
    const ci = document.getElementById("segCountInteresados"); if (ci) ci.textContent = interesados;
    const cp = document.getElementById("segCountPresentadas"); if (cp) cp.textContent = nPresentadas;
    const um = document.getElementById("segCountUM"); if (um) um.textContent = nUM;
    const sb = document.getElementById("segCountSB"); if (sb) sb.textContent = nSB;

    /* Plan anual y web propia: el saldo que falta cobrar de las webs en
       desarrollo (precio menos lo cobrado); los clientes "a cotizar" no suman.
       La mensualidad activa, las suscripciones por activar y los cobros anuales
       están en Mantenimiento (_updateMantCounters, 19-sep-2026). */
    const saldoPendiente = clients
        .filter(c => getEstado(c) === "cliente" && !webEntregada(c) && _conSena(modalidadDe(c)) && !c.sinPrecio)
        .reduce((sum, c) => sum + pagoUnicoDe(c).saldo, 0);
    const saldoEl = document.getElementById("saldoPendiente");
    if (saldoEl) saldoEl.textContent = fmtMoney(saldoPendiente);
}

function _bindTableListeners(tbodyEl) {
    tbodyEl.querySelectorAll(".client-row[data-row-id]").forEach(row => {
        row.addEventListener("click", (e) => {
            if (e.target.closest("a, button, input, select, label, .date-cell, .actions-col, .notes-col, .phone-copy")) return;
            if (window.getSelection().toString().length > 0) return;
            openModal(row.dataset.rowId);
        });
    });
    tbodyEl.querySelectorAll("[data-agenda-nombre]").forEach(b =>
        b.addEventListener("click", () => openAddTareaModal(null, `${b.dataset.agendaNombre}${b.dataset.agendaProyecto ? ' · ' + b.dataset.agendaProyecto : ''}`)));
    tbodyEl.querySelectorAll(".icon-btn.edit").forEach(b =>
        b.addEventListener("click", () => openModal(b.dataset.id)));
    tbodyEl.querySelectorAll(".icon-btn.delete").forEach(b =>
        b.addEventListener("click", () => removeClient(b.dataset.id)));
    tbodyEl.querySelectorAll("[data-entregar-id]").forEach(b =>
        b.addEventListener("click", () => {
            const c = clients.find(x => x.id === b.dataset.entregarId);
            if (c) abrirFacturaModal(c);
        }));
    tbodyEl.querySelectorAll("[data-facturar-id]").forEach(b =>
        b.addEventListener("click", () => {
            const c = clients.find(x => x.id === b.dataset.facturarId);
            // La suscripción de MP del cliente (propia o la del suscriptor que cruza) viaja con la
            // factura: la facturación automática no vuelve a facturar ese cobro.
            if (c) abrirFacturaModal({ ...c, preapprovalId: suscripcionDe(c).preapprovalId }, { adhoc: true });
        }));
    tbodyEl.querySelectorAll("[data-status-id]").forEach(sel => {
        sel.addEventListener("change", () => setStatus(sel.dataset.statusId, sel.value));
    });
    tbodyEl.querySelectorAll("[data-cli-cambio]").forEach(chk => {
        chk.addEventListener("change", () => toggleCambiosCliente(chk.dataset.cliCambio, chk.checked));
    });
    tbodyEl.querySelectorAll("[data-renovar-id]").forEach(btn => {
        btn.addEventListener("click", () => registrarCobroAnual(btn.dataset.renovarId));
    });
    tbodyEl.querySelectorAll("[data-terminada-id]").forEach(btn => {
        btn.addEventListener("click", () => marcarWebTerminada(btn.dataset.terminadaId));
    });
    tbodyEl.querySelectorAll("[data-completada-id]").forEach(btn => {
        btn.addEventListener("click", () => marcarWebCompletada(btn.dataset.completadaId));
    });
    tbodyEl.querySelectorAll("[data-reabrir-id]").forEach(btn => {
        btn.addEventListener("click", () => reabrirWebCompletada(btn.dataset.reabrirId));
    });
    tbodyEl.querySelectorAll("[data-pago-todo-id]").forEach(btn => {
        btn.addEventListener("click", () => marcarPagoTodo(btn.dataset.pagoTodoId));
    });
    tbodyEl.querySelectorAll("[data-pend-id]").forEach(btn => {
        btn.addEventListener("click", () => togglePendiente(btn.dataset.pendCli, btn.dataset.pendId));
    });
    tbodyEl.querySelectorAll("[data-pend-add]").forEach(btn => {
        btn.addEventListener("click", () => agregarPendiente(btn.dataset.pendAdd));
    });
    tbodyEl.querySelectorAll("[data-pend-del]").forEach(btn => {
        btn.addEventListener("click", () => quitarPendiente(btn.dataset.pendDelCli, btn.dataset.pendDel));
    });
    tbodyEl.querySelectorAll("[data-iniciar-plan]").forEach(btn => {
        btn.addEventListener("click", () => iniciarPlanAnual(btn.dataset.iniciarPlan));
    });
    tbodyEl.querySelectorAll("[data-suscripto-id]").forEach(btn => {
        btn.addEventListener("click", () => marcarSuscripcionActiva(btn.dataset.suscriptoId));
    });
    tbodyEl.querySelectorAll(".notes-cell").forEach(cell => {
        const label = cell.querySelector(".notes-label");
        const textarea = cell.querySelector(".notes-input");
        label.addEventListener("click", () => { cell.classList.add("editing"); textarea.focus(); });
        textarea.addEventListener("keydown", (e) => {
            if (e.key === "Escape") { textarea.value = textarea.dataset.original; cell.classList.remove("editing"); }
        });
        textarea.addEventListener("blur", async () => {
            const val = textarea.value.trim();
            cell.classList.remove("editing");
            label.textContent = val || "Agregar nota…";
            label.className = "notes-label" + (val ? " has-note" : "");
            textarea.dataset.original = val;
            await updateField(cell.dataset.noteId, "notas", val);
        });
    });
    tbodyEl.querySelectorAll(".date-cell").forEach(cell => {
        const lbl = cell.querySelector(".date-label");
        const inp = cell.querySelector(".inline-date");
        lbl.addEventListener("click", () => inp.showPicker?.() || inp.click());
        inp.addEventListener("change", async () => {
            const val = inp.value;
            lbl.textContent = formatDate(val);
            lbl.className = "date-label" + (val ? " has-date" : "");
            await updateField(cell.dataset.dateId, "hablarleElDia", val);
        });
    });
    const lastPhone = localStorage.getItem("gkyLastPhone") || "";
    tbodyEl.querySelectorAll("[data-phone-copy]").forEach(el => {
        if (lastPhone && cleanArgPhone(el.dataset.phoneCopy) === lastPhone) el.classList.add("last-copied");
        el.addEventListener("click", async () => {
            const phone = cleanArgPhone(el.dataset.phoneCopy);
            try {
                await navigator.clipboard.writeText(phone);
            } catch {
                const tmp = document.createElement("textarea");
                tmp.value = phone;
                document.body.appendChild(tmp);
                tmp.select();
                document.execCommand("copy");
                document.body.removeChild(tmp);
            }
            localStorage.setItem("gkyLastPhone", phone);
            document.querySelectorAll(".phone-copy.last-copied").forEach(x => x.classList.remove("last-copied"));
            el.classList.add("last-copied");
            const original = el.textContent;
            el.textContent = "Copiado ✓";
            setTimeout(() => { el.textContent = original; }, 1200);
        });
    });
    tbodyEl.querySelectorAll("[data-um-id]").forEach(btn => {
        btn.addEventListener("click", () => setStatus(btn.dataset.umId, "ultimo-mensaje"));
    });
    tbodyEl.querySelectorAll("[data-back-id]").forEach(btn => {
        btn.addEventListener("click", () => setStatus(btn.dataset.backId, "seguimiento1"));
    });
    tbodyEl.querySelectorAll("[data-template72-id]").forEach(btn => {
        btn.addEventListener("click", () => enviarTemplate72h(btn.dataset.template72Id, btn));
    });
    tbodyEl.querySelectorAll("[data-template-interesado-id]").forEach(btn => {
        btn.addEventListener("click", () => enviarTemplateInteresado(btn.dataset.templateInteresadoId, btn));
    });
    tbodyEl.querySelectorAll("[data-chat-tel]").forEach(btn => {
        btn.addEventListener("click", () => abrirChatModal(btn.dataset.chatTel, btn.dataset.chatTitulo));
    });
}

/* Fila de Clientes con la misma forma que Mantenimiento: plan, cobro y el cambio
   del mes. Desde el 19-sep-2026:
   - Plan anual: el precio por año abajo del plan y, en Cobro, la seña cobrada
     (con su fecha), el saldo pendiente y el próximo cobro anual, con el botón
     para registrarlo. No lleva cambio del mes.
   - Pago único de la web propia: lo mismo, sin cobro anual.
   - Plan mensual: cuánto paga por mes y, en Cobro, la suscripción (con las
     bajas y pausas de Mercado Pago). El primer pago solo se ve, abajo del plan,
     en los clientes que lo tienen cargado (modelo anterior).
   Las notas se editan desde el modal; acá solo se ve la primera línea. */
const ESTADO_SUSCRIPCION_HTML = {
    activa:    `<span style="color:#4ade80;font-weight:700">● Activa</span>`,
    pendiente: `<span style="color:#F59E0B;font-weight:700">○ Pendiente</span>`,
    baja:      `<span style="color:var(--danger);font-weight:700">✕ Dio de baja</span>`,
};

/* Fila de un cliente: en Clientes (webs en desarrollo) y en Mantenimiento
   (entregadas). `sinCambios` saca la columna "Cambios del mes", que el plan
   anual de Mantenimiento no lleva. */
function _clientRow(c, { sinCambios = false, marcarDesarrollo = false, conPendientes = false } = {}) {
    // "" (sin definir) se ve como el plan mensual, igual que antes del 15-sep-2026.
    const modalidad = modalidadDe(c);
    const s = suscripcionDe(c);
    const proyecto = String(c.proyecto || "").trim();
    const mostrarProyecto = proyecto && proyecto.toLowerCase() !== String(c.nombre || "").trim().toLowerCase();
    const entregada = mantToDate(c.entregadoAt);
    const phoneDisplay = c.telefono
        ? `<span class="phone-copy" data-phone-copy="${escapeHtml(c.telefono)}" title="Copiar número" style="cursor:pointer;font-size:12px">${escapeHtml(c.telefono)}</span>`
        : '';

    // Modelo anterior: el primer pago (10 al 14-sep-2026) o lo abonado antes del
    // 10-sep-2026. Los clientes sin pago inicial no muestran nada.
    const modeloAnterior = (s.primerPago || s.primerPagoAt)
        ? `<div class="muted" style="font-size:11px;white-space:nowrap">primer pago${s.primerPago ? ` ${fmtMoney(s.primerPago)}` : ""} ${s.primerPagoAt ? `cobrado el ${mantLongDate(s.primerPagoAt)}` : "sin registrar"} (modelo anterior)</div>`
        : s.abonoAnterior ? `<div class="muted" style="font-size:11px">abonó ${fmtMoney(s.abonoAnterior)} con el modelo anterior</div>` : "";

    // Aviso del webhook cuando la suscripción se cancela o se pausa en Mercado Pago.
    const fechaAviso = s.aviso ? (mantToDate(s.aviso.fechaBaja) || mantToDate(s.aviso.createdAt)) : null;
    const avisoMp = s.aviso
        ? `<div style="font-size:12px;font-weight:600;white-space:nowrap;color:${s.aviso.tipoEvento === "baja" ? "var(--danger)" : "#9CA3AF"}">${s.aviso.tipoEvento === "baja" ? "canceló" : "pausó"} en Mercado Pago${fechaAviso ? ` el ${mantLongDate(fechaAviso)}` : ""}</div>`
        : "";

    const suscripcion = `
        <div>${ESTADO_SUSCRIPCION_HTML[s.estado]}</div>
        ${avisoMp}
        <div class="muted" style="font-size:12px;white-space:nowrap">${s.desde ? `desde ${mantLongDate(s.desde)}` : "sin fecha de inicio"}</div>
        ${s.porActivar ? `<div style="font-size:12px;font-weight:600;color:#F59E0B">por activar en Mercado Pago</div>` : ""}
        ${s.estado === "pendiente" ? `<button type="button" class="btn-ghost btn-xs" data-suscripto-id="${c.id}" style="margin-top:4px" title="El cliente ya está pagando la mensualidad: la deja activa y lo suma a Mantenimiento">Ya se suscribió</button>` : ""}
        ${s.mant ? `<div class="muted" style="font-size:11px">vía Mercado Pago</div>` : ""}
        ${s.preapprovalId ? `<div class="muted" style="font-size:11px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(s.preapprovalId)}">ID ${escapeHtml(s.preapprovalId)}</div>` : ""}`;

    // Plan anual y web propia: la seña (o todo lo cobrado) con su fecha y el saldo que se cobra al entregar.
    const u = pagoUnicoDe(c);
    const pagoUnico = `
        ${u.cobrado
            ? `<div style="color:#4ade80;font-weight:700">✓ ${u.precio && !u.saldo ? "Pagado" : "Seña cobrada"}</div>
               <div class="muted" style="font-size:12px;white-space:nowrap">${fmtMoney(u.cobrado)}${u.senaAt ? ` · ${mantLongDate(u.senaAt)}` : ""}</div>`
            : `<div style="color:#F59E0B;font-weight:600">Seña sin registrar</div>`}
        ${!u.precio
            ? `<div class="muted" style="font-size:12px">${c.sinPrecio ? "precio a cotizar" : "sin precio cargado"}</div>`
            : u.saldo ? `<div class="saldo-val" style="font-size:12px;white-space:nowrap">saldo pendiente ${fmtMoney(u.saldo)}</div>` : ""}`;

    // Plan anual (19-sep-2026): el próximo cobro anual, con aviso cuando se acerca o ya venció.
    const r = renovacionAnualDe(c);
    const colorRenovacion = { vencido: "var(--danger)", por_vencer: "#F59E0B" }[r?.estado] || "";
    const renovacion = !r ? "" : r.legado
        // Pago único anterior al plan anual: el aviso de cuándo termina el año de mantenimiento incluido.
        ? (r.proximo ? `<div style="font-size:12px;font-weight:600;white-space:nowrap;margin-top:4px;color:${colorRenovacion || "var(--text-muted)"}">${r.estado === "vencido" ? "terminó el mantenimiento incluido el" : "mantenimiento incluido hasta el"} ${mantLongDate(r.proximo)}</div>` : "")
        : !r.proximo
        ? `<div class="muted" style="font-size:11px;white-space:nowrap">el cobro anual se cuenta desde la seña</div>`
        : `<div style="font-size:12px;font-weight:600;white-space:nowrap;margin-top:4px;color:${colorRenovacion || "var(--text-muted)"}">${r.estado === "vencido" ? "cobro anual vencido el" : "próximo cobro anual:"} ${mantLongDate(r.proximo)}${r.monto ? ` · ${fmtMoney(r.monto)}` : ""}</div>
           ${r.ultimo ? `<div class="muted" style="font-size:11px;white-space:nowrap">último cobro: ${fmtMoney(_num(r.ultimo.monto))}${mantToDate(r.ultimo.at) ? ` · ${mantLongDate(mantToDate(r.ultimo.at))}` : ""}</div>` : ""}
           <button type="button" class="btn-ghost btn-xs" data-renovar-id="${c.id}" style="margin-top:4px" title="Anota el cobro del año y pasa el próximo al año siguiente">Registrar cobro anual</button>`;

    // Un cambio por mes incluido desde que arranca el plan mensual. El ciclo se reinicia el
    // mismo día del mes en que arrancó (mismo motor que Mantenimiento). El plan anual y la web propia no lo llevan.
    let cambios;
    if (_conSena(modalidad) || s.estado === "baja" || !s.desde) {
        cambios = `<span class="muted">—</span>`;
    } else if (s.desde > new Date()) {
        cambios = `<span class="muted" style="font-size:12px;white-space:nowrap">arranca el ${mantShortDate(s.desde)}</span>`;
    } else {
        const period = mantCurrentPeriod(null, new Date(), s.desde);
        const pidio = mantUsedCurrentPeriod(c, period);
        const diasRestantes = Math.max(0, Math.ceil((period.next - new Date()) / 86400000));
        cambios = `
            <label title="Se habilita nuevamente el ${escapeHtml(mantLongDate(period.next))}" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;justify-content:center">
                <input type="checkbox" data-cli-cambio="${c.id}" ${pidio ? "checked" : ""} style="width:18px;height:18px;cursor:pointer;accent-color:#2563eb">
            </label>
            <div style="font-size:12px;font-weight:600;color:#93b4e8;margin-top:4px;white-space:nowrap">${mantShortDate(period.start)} al ${mantShortDate(period.next)}</div>
            <div class="muted" style="font-size:11px;white-space:nowrap">se renueva ${diasRestantes === 0 ? "hoy" : `en ${diasRestantes} ${diasRestantes === 1 ? "día" : "días"}`}</div>`;
    }

    /* Los dos botones que pidió Pablo (20-sep): "terminada" pasa la web del
       plan mensual o anual a Mantenimiento —la web propia sigue saliendo por
       el tacho, que factura y la deja en Completados— y "iniciar plan" fija
       desde cuándo corre el año del plan anual, con su próximo cobro. */
    // 11-oct-2026: el pago único pasa primero por Por cobrar (✓ "completada") y sale con el tacho (factura).
    // 12-oct: el plan mensual no pasa por Por cobrar: su ✓ lo manda directo a Mantenimiento.
    // 16-oct: el plan anual sí pasa por Por cobrar y sale con "Pagó todo".
    const porCobrar = !entregada && esPorCobrar(c);
    const completada = (!entregada && !porCobrar && modalidad !== 'mensual')
        ? `<button class="icon-btn btn-terminada" data-completada-id="${c.id}" title="${modalidad === 'unico' ? "Marcar la web como terminada: pasa a Por cobrar hasta que pague todo" : "Marcar la web como completada: pasa a Por cobrar"}">✓</button>`
        : '';
    const reabrir = porCobrar
        ? `<button class="icon-btn" data-reabrir-id="${c.id}" title="Volver a En proceso">↩</button>`
        : '';
    const terminada = (!entregada && (modalidad === 'mensual' || (porCobrar && modalidad === '')))
        ? `<button class="icon-btn btn-terminada" data-terminada-id="${c.id}" title="Marcar la web como terminada: pasa a Mantenimiento con su plan">✓</button>`
        : '';
    const pagoTodo = porCobrar && modalidad === 'unico'
        ? `<button type="button" class="btn-ghost btn-pago-todo" data-pago-todo-id="${c.id}" title="${u.saldo ? `Registra el saldo de ${fmtMoney(u.saldo)} como cobrado y` : "La web"} pasa a Mantenimiento con el plan anual">Pagó todo</button>`
        : '';
    const webCompletada = porCobrar ? mantToDate(c.webCompletadaAt) : null;
    const iniciarPlan = modalidad === 'unico' && !r?.legado
        ? `<button class="icon-btn btn-iniciar-plan" data-iniciar-plan="${c.id}" title="${r?.proximo ? `Cambiar desde cuándo corre el plan anual (próximo cobro: ${mantLongDate(r.proximo)})` : 'Marcar desde cuándo corre el plan anual: el próximo cobro queda un año después'}">▶</button>`
        : '';

    return `
        <tr class="client-row" data-row-id="${c.id}">
            <td>
                <div class="client-name-cell">
                    <span style="font-weight:600">${escapeHtml(c.nombre)}</span>
                    ${mostrarProyecto ? `<small class="muted" style="font-size:12px">${escapeHtml(proyecto)}</small>` : ""}
                    ${phoneDisplay}
                    ${/* Pablo, 9-oct: también desde Clientes (y el plan anual de Mantenimiento, que usa esta fila). */ _botonVerChat(c)}
                    ${entregada ? `<small class="muted" style="font-size:11px">Web entregada el ${mantLongDate(entregada)}</small>` : ""}
                    ${!entregada && marcarDesarrollo ? `<small style="font-size:11px;color:#93b4e8">web en desarrollo</small>` : ""}
                    ${porCobrar ? `<small style="font-size:11px;color:#4ade80">✓ Web ${modalidad === "unico" ? "terminada" : "completada"}${webCompletada ? ` el ${mantLongDate(webCompletada)}` : ""}</small>` : ""}
                    ${c.notas ? `<small class="muted" style="font-size:12px;font-style:italic;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(c.notas)}">${escapeHtml(c.notas)}</small>` : ""}
                    ${/* En Mantenimiento (marcarDesarrollo) no van los pendientes: son de Clientes. */ !conPendientes && !marcarDesarrollo && !entregada && getEstado(c) === "cliente" ? _pendientesHTML(c) : ""}
                </div>
            </td>
            ${/* 13-oct: en Clientes los pendientes van en su propia columna. */ conPendientes
                ? `<td class="pend-col">${!entregada && getEstado(c) === "cliente" ? _pendientesHTML(c) : ""}</td>` : ""}
            <td>
                <div>${escapeHtml(s.plan.label || "Plan sin definir")}</div>
                ${modalidad === "unico" && r?.legado
                    ? `<div class="muted" style="font-size:12px;white-space:nowrap">pago único${u.precio ? ` ${fmtMoney(u.precio)}` : ""}</div>
                       <div class="muted" style="font-size:11px">anterior al plan anual</div>`
                    : modalidad === "unico"
                    ? `<div class="muted" style="font-size:12px;white-space:nowrap">plan anual${u.precio ? ` ${fmtMoney(u.precio)}/año` : ""}</div>`
                    : modalidad === "propia"
                    ? `<div class="muted" style="font-size:12px;white-space:nowrap">pago único${u.precio ? ` ${fmtMoney(u.precio)}` : ""}</div>`
                    : `<div class="muted" style="font-size:12px;white-space:nowrap">${fmtMoney(s.mensual)}/mes</div>
                ${modalidad ? "" : `<div class="muted" style="font-size:11px">modalidad sin definir</div>`}
                ${modeloAnterior}`}
            </td>
            <td>${_conSena(modalidad) ? pagoUnico + renovacion : suscripcion}</td>
            ${sinCambios ? "" : `<td class="center">${cambios}</td>`}
            <td class="actions-col">
                ${pagoTodo}${completada}${terminada}${reabrir}${iniciarPlan}
                <button class="icon-btn" data-agenda-nombre="${escapeHtml(c.nombre)}" data-agenda-proyecto="${escapeHtml(c.proyecto)}" title="Agregar al calendario">📅</button>
                <button class="icon-btn" data-facturar-id="${c.id}" title="Facturar un monto puntual, por ejemplo el saldo o una mensualidad (no marca la web como entregada)">🧾</button>
                <button class="icon-btn edit" data-id="${c.id}" title="Editar" aria-label="Editar a ${escapeHtml(c.nombre)}">✎</button>
                ${/* 4-nov: el tacho de una web sin entregar no borraba: abría «Facturar y marcar entregada».
                     Ahora es un botón con texto; borrar de verdad está en el modal del cliente. */
                  getEstado(c) === "cliente" && !webEntregada(c)
                    ? `<button type="button" class="btn-ghost btn-entregar" data-entregar-id="${c.id}" title="${modalidad === 'propia'
                        ? "Facturar y cerrar el pago único: sale de Clientes y queda en Completados"
                        : `Facturar y marcar la web como entregada. Si no hace falta factura, usá ${pagoTodo ? "«Pagó todo»" : "el ✓ de Terminada"}`}">Entregar</button>`
                    : `<button class="icon-btn delete" data-id="${c.id}" title="Eliminar el cliente (el registro de la entrega queda en Completados)" aria-label="Eliminar a ${escapeHtml(c.nombre)}">🗑</button>`}
            </td>
        </tr>`;
}

/* ── Template de 72 h desde Seguimientos ──
   El bot le manda al cliente la plantilla de seguimiento de la demo
   (seguimiento_demo_72h en Meta). Es el mismo envío que el botón del chat: una
   sola vez por cliente, solo por WhatsApp y con la demo ya presentada. */

/* El chat del bot con la demo presentada de este cliente, según la última
   sincronización: por el id que viaja al presentar la demo o, si la demo se
   marcó a mano desde el chat, por el teléfono (solo WhatsApp: en Instagram la
   clave del chat no es un número). Con dos chats para el mismo número no elige
   ninguno: el clic manda el teléfono y el bot avisa que es ambiguo. */
function presentadoDeCliente(c) {
    const porId = wabotPresentados.find(it => it.cliente_id === c.id);
    if (porId) return porId;
    const tel = cleanArgPhone(c.telefono);
    if (tel.length < 8) return null;
    const porTel = wabotPresentados.filter(it => it.canal !== "instagram" && cleanArgPhone(it.tel) === tel);
    return porTel.length === 1 ? porTel[0] : null;
}

function _tipoSeguimiento(c) {
    return presentadoDeCliente(c)?.favorito ? "interesados" : "presentadas";
}

// Envíos hechos desde esta pestaña: la fila los muestra sin esperar la próxima sincronización.
const template72hEnviados = {};
const templateInteresadoEnviados = {};

function fechaTemplate72h(ts) {
    return new Date(ts * 1000).toLocaleString("es-AR", {
        day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
        timeZone: "America/Argentina/Buenos_Aires"
    });
}

function _botonTemplate72h(c) {
    const it = presentadoDeCliente(c);
    if (!it && cleanArgPhone(c.telefono).length < 8) return "";
    if (it && !it.presentado_ts) return "";
    const enviadoTs = template72hEnviados[c.id] || it?.template_72h_ts || 0;
    if (enviadoTs) {
        return `<button class="icon-btn btn-template72 enviado" disabled title="Template de 72 h enviado el ${escapeHtml(fechaTemplate72h(enviadoTs))}">✓ 72h</button>`;
    }
    if (it?.canal === "instagram") {
        return `<button class="icon-btn btn-template72" disabled title="Su chat es de Instagram: el template de 72 h sale solo por WhatsApp">72h</button>`;
    }
    return `<button class="icon-btn btn-template72" data-template72-id="${c.id}" title="Mandarle por el bot el template de seguimiento de 72 h">72h</button>`;
}

function _botonTemplateInteresado(c) {
    const it = presentadoDeCliente(c);
    if (!it && cleanArgPhone(c.telefono).length < 8) return "";
    const enviadoTs = templateInteresadoEnviados[c.id] || it?.template_interesado_ts || 0;
    if (enviadoTs) return `<button class="icon-btn btn-template-interesado enviado" disabled title="Plantilla enviada el ${escapeHtml(fechaTemplate72h(enviadoTs))}">✓ Seguimiento</button>`;
    if (it?.canal === "instagram") return `<button class="icon-btn btn-template-interesado" disabled title="Las plantillas de Meta solo salen por WhatsApp">Seguimiento</button>`;
    return `<button class="icon-btn btn-template-interesado" data-template-interesado-id="${c.id}" title="Enviar manualmente la plantilla seguimiento_interesado">Enviar seguimiento</button>`;
}

/* "Ver chat" como en Bocetos: el chat del bot en el modal, sin salir de la
   pestaña (Seguimientos, Clientes y el plan anual de Mantenimiento). Va la
   clave exacta si la sincronización ya encontró el chat; si no, el teléfono,
   y el panel lo busca como al presentar la demo. */
function _botonVerChat(c) {
    const destino = presentadoDeCliente(c)?.clave || (cleanArgPhone(c.telefono).length >= 8 ? c.telefono : "");
    if (!destino) { const demo = _botonVerDemo(c); return demo ? `<div class="ver-chat-demo">${demo}</div>` : ""; }
    const titulo = [c.nombre, c.proyecto, c.telefono].filter(Boolean).join(" · ");
    return `<div class="ver-chat-demo"><button type="button" class="btn-ghost btn-xs" data-chat-tel="${escapeHtml(destino)}" data-chat-titulo="${escapeHtml(titulo)}" style="margin-top:4px" title="Abrir la conversación de WhatsApp/Instagram de este cliente sin salir de la pestaña">Ver chat</button>${_botonVerDemo(c)}</div>`;
}

/* «Ver demo» al lado de «Ver chat» (Pablo, 4-nov). La demo vive en
   gokywebs.com/demo/<slug>/: el slug con el que el bot la presentó o, si no,
   el del negocio del boceto / proyecto del cliente (mismo slugNegocio que Bocetos). */
function slugDemoDeCliente(c) {
    const p = propuestaDeCliente(c);
    return presentadoDeCliente(c)?.slug
        || p?.demoSlug
        || slugNegocio(p ? getPropuestaNegocioFields(p).nombreNegocio : "")
        || slugNegocio(c.proyecto);
}
function _botonVerDemo(c) {
    const slug = slugDemoDeCliente(c);
    if (!slug) return "";
    return `<a href="https://gokywebs.com/demo/${encodeURIComponent(slug)}/" target="_blank" rel="noopener noreferrer" class="btn-ghost btn-xs btn-link js-demo-fondo" style="margin-top:4px;margin-left:4px" title="Abrir gokywebs.com/demo/${escapeHtml(slug)}/ en otra pestaña">Ver demo ↗</a>`;
}

const TEMPLATE_72H_MOTIVOS = {
    sin_demo: "Todavía no tiene la demo presentada por el bot, y el template le pregunta si pudo verla.",
    canal:    "Su chat es de Instagram, y el template de 72 h sale solo por WhatsApp.",
    sin_chat: "No hay una conversación del bot con ese teléfono.",
    ambiguo:  "Hay más de una conversación del bot con ese teléfono: mandalo desde el chat que corresponde, en la pestaña WhatsApp.",
    ocupado:  "El chat estaba ocupado (entraba un mensaje en ese momento). Probá de nuevo en unos segundos.",
    error:    "Meta rechazó el template, o está apagado en Ajustes del bot.",
};

async function enviarTemplate72h(id, btn) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const nombre = c.nombre || c.proyecto || "este cliente";
    if (!confirm(`¿Mandarle a ${nombre} el template de seguimiento de 72 h por el bot?`)) return;

    // Si la sincronización ya encontró su chat, va la clave exacta; si no, el
    // teléfono y el bot lo busca como al presentar la demo.
    const it = presentadoDeCliente(c);
    btn.disabled = true;
    btn.textContent = "…";
    let data;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "seguimiento_template_72h", tel: it ? it.clave : c.telefono }),
            credentials: "same-origin"
        });
        data = await res.json();
    } catch (e) {
        console.error(e);
        alert("No se pudo contactar al panel del bot: " + e.message);
        renderSeg();
        return;
    }

    if (data.ok || data.resultado === "ya") {
        template72hEnviados[c.id] = data.enviado_ts || Math.floor(Date.now() / 1000);
    }
    renderSeg();
    if (data.resultado === "ya") {
        alert(`A ${nombre} ya le salió el template de 72 h el ${fechaTemplate72h(template72hEnviados[c.id])}. No se manda dos veces al mismo cliente.`);
    } else if (!data.ok) {
        alert(`No se envió. ${TEMPLATE_72H_MOTIVOS[data.resultado] || TEMPLATE_72H_MOTIVOS.error}`);
    }
}

async function enviarTemplateInteresado(id, btn) {
    const c = clients.find(x => x.id === id);
    const it = c && presentadoDeCliente(c);
    if (!c) return;
    const nombre = c.nombre || c.proyecto || "este cliente";
    if (!confirm(`¿Mandarle a ${nombre} la plantilla seguimiento_interesado por WhatsApp? Es un envío manual y se hace una sola vez por chat.`)) return;
    btn.disabled = true;
    btn.textContent = "…";
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "seguimiento_template_interesado", tel: it?.clave || c.telefono }),
            credentials: "same-origin"
        });
        const data = await res.json();
        if (data.ok || data.resultado === "ya") templateInteresadoEnviados[c.id] = data.enviado_ts || Math.floor(Date.now() / 1000);
        if (!data.ok) alert(TEMPLATE_INTERESADO_MOTIVOS[data.resultado] || TEMPLATE_INTERESADO_MOTIVOS.error);
    } catch (e) {
        alert("No se pudo contactar al panel del bot: " + e.message);
    }
    renderSeg();
}

const TEMPLATE_INTERESADO_MOTIVOS = {
    ya: "Esta plantilla ya fue enviada en este chat.",
    no_interesado: "Este chat no permite el envío desde esa acción.",
    canal: "Esta plantilla solo sale por WhatsApp.",
    sin_chat: "No se encontró el chat de este cliente.",
    ambiguo: "Hay más de un chat con ese teléfono. Abrí el chat correcto y revisá el número antes de enviar.",
    ocupado: "El chat se está procesando. Revisá si la plantilla salió antes de intentarlo de nuevo.",
    error: "Meta rechazó la plantilla o no está activa en Ajustes del bot."
};

/* Envío masivo (Pablo, 9-oct: "sí, quiero un botón de envío masivo"). Manda
   seguimiento_interesado a todos los de la vista de Seguimientos que se está
   mirando (con la búsqueda aplicada), de a uno y con el mismo endpoint que el
   botón de cada fila. Saltea a los que ya lo recibieron, a los de Instagram y
   a los que no tienen chat ni teléfono. Se puede detener a mitad. Cada envío
   es de Marketing: Meta lo cobra. El servidor igual no lo repite en un chat
   que ya lo tiene. */
let segListaVisible = [];
let segEnvioMasivo = null;   // { detener: bool, hechos, total } mientras manda

function _segPendientesSeguimiento(list) {
    return list.filter(c => {
        const it = presentadoDeCliente(c);
        if (!it && cleanArgPhone(c.telefono).length < 8) return false;
        if (templateInteresadoEnviados[c.id] || it?.template_interesado_ts) return false;
        return it?.canal !== "instagram";
    });
}

function _pintarBotonSegTodos() {
    const btn = document.getElementById("segEnviarTodos");
    if (!btn) return;
    if (segEnvioMasivo) {
        btn.disabled = segEnvioMasivo.detener;
        btn.textContent = segEnvioMasivo.detener
            ? `Deteniendo… (${segEnvioMasivo.hechos}/${segEnvioMasivo.total})`
            : `Detener envío (${segEnvioMasivo.hechos}/${segEnvioMasivo.total})`;
        return;
    }
    const n = _segPendientesSeguimiento(segListaVisible).length;
    btn.disabled = n === 0;
    btn.textContent = `Enviar seguimiento a todos (${n})`;
    btn.title = n ? "Manda la plantilla seguimiento_interesado a todos los de esta vista que todavía no la recibieron"
                  : "En esta vista no queda nadie a quien mandarle el seguimiento";
}

async function enviarSeguimientoATodos() {
    if (segEnvioMasivo) { segEnvioMasivo.detener = true; _pintarBotonSegTodos(); return; }
    // Lo que el bot ya mandó (también el cron) antes de contar a quién falta.
    await sincronizarPresentados();
    const pendientes = _segPendientesSeguimiento(segListaVisible);
    if (!pendientes.length) { _pintarBotonSegTodos(); return; }
    const vista = document.querySelector("#segViews .seg-chip.active")?.childNodes[0]?.textContent.trim() || "esta vista";
    if (!confirm(`¿Mandar la plantilla seguimiento_interesado por WhatsApp a ${pendientes.length} ${pendientes.length === 1 ? "cliente" : "clientes"} de «${vista}»?\n\nEs una plantilla de Marketing: Meta cobra cada envío. Sale una sola vez por chat. Podés detenerlo a mitad.`)) return;

    segEnvioMasivo = { detener: false, hechos: 0, total: pendientes.length };
    const avisoSalida = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", avisoSalida);
    let enviadas = 0, yaTenian = 0;
    const fallas = [];
    try {
        await wabotAuthHandshake();
        for (const c of pendientes) {
            if (segEnvioMasivo.detener) break;
            _pintarBotonSegTodos();
            const it = presentadoDeCliente(c);
            const nombre = c.nombre || c.proyecto || c.telefono || "sin nombre";
            try {
                const res = await fetch("../wabot/admin.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                    body: new URLSearchParams({ accion: "seguimiento_template_interesado", tel: it?.clave || c.telefono }),
                    credentials: "same-origin"
                });
                const data = await res.json();
                if (data.ok || data.resultado === "ya") templateInteresadoEnviados[c.id] = data.enviado_ts || Math.floor(Date.now() / 1000);
                if (data.ok) enviadas++;
                else if (data.resultado === "ya") yaTenian++;
                else fallas.push(`${nombre}: ${TEMPLATE_INTERESADO_MOTIVOS[data.resultado] || TEMPLATE_INTERESADO_MOTIVOS.error}`);
            } catch (e) {
                fallas.push(`${nombre}: no se pudo contactar al panel del bot (${e.message})`);
            }
            segEnvioMasivo.hechos++;
            // Un respiro entre envíos: no se le tiran todos juntos a Meta.
            await new Promise(r => setTimeout(r, 400));
        }
    } finally {
        const detenido = segEnvioMasivo.detener && segEnvioMasivo.hechos < segEnvioMasivo.total;
        const faltaron = segEnvioMasivo.total - segEnvioMasivo.hechos;
        segEnvioMasivo = null;
        window.removeEventListener("beforeunload", avisoSalida);
        renderSeg();
        sincronizarPresentados();
        alert(`Enviadas: ${enviadas}.` + (yaTenian ? ` Ya la tenían: ${yaTenian}.` : "")
            + (detenido ? ` Detenido: quedaron ${faltaron} sin mandar.` : "")
            + (fallas.length ? `\n\nNo salieron (${fallas.length}):\n` + fallas.join("\n") : ""));
    }
}
document.getElementById("segEnviarTodos")?.addEventListener("click", enviarSeguimientoATodos);

/* La misma plantilla a una lista pegada (Pablo, 2-nov: "armá el envío en
   tanda" para los que recibieron el link de pago y no pagaron). No hace falta
   que estén en Seguimientos: el servidor busca la charla por el teléfono. Se
   saca un teléfono por renglón (lo de antes queda como nombre para el
   resumen); los que se repiten van una vez. Instagram no recibe plantillas. */
function _segListaParsear(texto) {
    const vistos = new Set();
    const items = [];
    for (const renglon of String(texto || "").split(/\r?\n/)) {
        const m = renglon.match(/\+?\d[\d \-()]{7,}\d/);
        if (!m) continue;
        const tel = cleanArgPhone(m[0]);
        if (tel.length !== 10 || vistos.has(tel)) continue;
        vistos.add(tel);
        const nombre = renglon.slice(0, m.index).replace(/[\t|;,]+/g, " ").trim();
        items.push({ tel, nombre: nombre || tel });
    }
    return items;
}

const segListaModal = document.getElementById("segListaModal");
const segListaTexto = document.getElementById("segListaTexto");
function _segListaPintar() {
    const items = _segListaParsear(segListaTexto.value);
    const btn = document.getElementById("segListaEnviarBtn");
    btn.disabled = !items.length || !!segEnvioMasivo;
    btn.textContent = items.length ? `Enviar a ${items.length}` : "Enviar";
    document.getElementById("segListaResumen").textContent = items.length
        ? `${items.length} ${items.length === 1 ? "teléfono" : "teléfonos"}: ` + items.map(x => x.nombre).join(", ")
        : "Ningún teléfono todavía.";
}
function _segListaCerrar() { if (!segEnvioMasivo) segListaModal.hidden = true; }
document.getElementById("segEnviarLista")?.addEventListener("click", () => {
    segListaModal.hidden = false;
    _segListaPintar();
    segListaTexto.focus();
});
segListaTexto?.addEventListener("input", _segListaPintar);
document.getElementById("closeSegListaBtn")?.addEventListener("click", _segListaCerrar);
document.getElementById("cancelSegListaBtn")?.addEventListener("click", _segListaCerrar);

document.getElementById("segListaEnviarBtn")?.addEventListener("click", async () => {
    if (segEnvioMasivo) return;
    const items = _segListaParsear(segListaTexto.value);
    if (!items.length) return;
    if (!confirm(`¿Mandar la plantilla seguimiento_interesado por WhatsApp a ${items.length} ${items.length === 1 ? "teléfono" : "teléfonos"}?\n\nEs una plantilla de Marketing: Meta cobra cada envío. Sale una sola vez por chat.`)) return;

    segEnvioMasivo = { detener: false, hechos: 0, total: items.length };
    const btn = document.getElementById("segListaEnviarBtn");
    const avisoSalida = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", avisoSalida);
    const enviadas = [], yaTenian = [], fallas = [];
    try {
        await wabotAuthHandshake();
        for (const x of items) {
            btn.disabled = true;
            btn.textContent = `Enviando… (${segEnvioMasivo.hechos}/${segEnvioMasivo.total})`;
            try {
                const res = await fetch("../wabot/admin.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                    body: new URLSearchParams({ accion: "seguimiento_template_interesado", tel: x.tel }),
                    credentials: "same-origin"
                });
                const data = await res.json();
                if (data.ok) enviadas.push(x.nombre);
                else if (data.resultado === "ya") yaTenian.push(x.nombre);
                else fallas.push(`${x.nombre} (${x.tel}): ${TEMPLATE_INTERESADO_MOTIVOS[data.resultado] || TEMPLATE_INTERESADO_MOTIVOS.error}`);
            } catch (e) {
                fallas.push(`${x.nombre} (${x.tel}): no se pudo contactar al panel del bot (${e.message})`);
            }
            segEnvioMasivo.hechos++;
            await new Promise(r => setTimeout(r, 400));
        }
    } finally {
        segEnvioMasivo = null;
        window.removeEventListener("beforeunload", avisoSalida);
        _segListaPintar();
        renderSeg();
        sincronizarPresentados();
        alert(`Enviadas: ${enviadas.length}.`
            + (yaTenian.length ? `\nYa la tenían (no se repite): ${yaTenian.join(", ")}.` : "")
            + (fallas.length ? `\n\nNo salieron (${fallas.length}):\n` + fallas.join("\n") : ""));
    }
});

function _segRow(c) {
    const estado = getEstado(c);
    const plan = planDe(c, propuestaDeCliente(c));
    const phoneDisplay = c.telefono
        ? `<span class="phone-copy" data-phone-copy="${escapeHtml(c.telefono)}" title="Copiar número" style="cursor:pointer">${escapeHtml(c.telefono)}</span>`
        : '';
    return `
        <tr class="client-row" data-row-id="${c.id}">
            <td>${escapeHtml(c.nombre)}<span class="seg-tipo ${_tipoSeguimiento(c)}">${_tipoSeguimiento(c) === "interesados" ? "Interesado" : "Demo presentada"}</span></td>
            <td class="col-proyecto" title="${escapeHtml(c.proyecto)}">${escapeHtml(c.proyecto)}</td>
            <td class="col-telefono">${phoneDisplay}${_botonVerChat(c)}</td>
            <td class="seg-plan-col" title="${escapeHtml(_planMontosTexto(plan))}">
                <div>${escapeHtml(plan.label || "Sin definir")}</div>
                ${plan.modalidad ? `<div class="seg-plan-precio muted">${escapeHtml(_planMontosTexto(plan))}</div>` : ""}
            </td>
            <td class="center">
                <select class="inline-status-select ${estado}" data-status-id="${c.id}">
                    <option value="seguimiento1"${estado === 'seguimiento1' ? ' selected' : ''}>Seguimiento</option>
                    <option value="ultimo-mensaje"${estado === 'ultimo-mensaje' ? ' selected' : ''}>Último mensaje</option>
                    <option value="standby"${estado === 'standby' ? ' selected' : ''}>Stand by</option>
                    <option value="cliente"${estado === 'cliente' ? ' selected' : ''}>Cliente</option>
                </select>
            </td>
            <td class="center">
                <div class="date-cell" data-date-id="${c.id}">
                    <span class="date-label${c.hablarleElDia ? ' has-date' : ''}">${formatDate(c.hablarleElDia)}</span>
                    <input type="date" class="inline-date" value="${escapeHtml(c.hablarleElDia || '')}">
                </div>
            </td>
            <td class="notes-col">
                <div class="notes-cell" data-note-id="${c.id}">
                    <span class="notes-label${c.notas ? ' has-note' : ''}">${escapeHtml(c.notas || 'Agregar nota…')}</span>
                    <textarea class="notes-input" maxlength="500" rows="2" data-original="${escapeHtml(c.notas || '')}">${escapeHtml(c.notas || '')}</textarea>
                </div>
            </td>
            <td class="actions-col">
                ${_botonTemplate72h(c)}
                ${_botonTemplateInteresado(c)}
                ${estado === 'ultimo-mensaje'
                    ? `<button class="icon-btn btn-volver-seg" data-back-id="${c.id}" title="Volver a Seguimiento">↩</button>`
                    : `<button class="icon-btn btn-ultimo-msj" data-um-id="${c.id}" title="Pasar a Último mensaje">✉</button>`}
                <button class="icon-btn" data-agenda-nombre="${escapeHtml(c.nombre)}" data-agenda-proyecto="${escapeHtml(c.proyecto)}" title="Agregar al calendario">📅</button>
                <button class="icon-btn edit" data-id="${c.id}" title="Editar">✎</button>
                <button class="icon-btn delete" data-id="${c.id}" title="Eliminar">🗑</button>
            </td>
        </tr>`;
}

function _parseSketchDate(value) {
    if (!value) return null;
    if (typeof value.toDate === "function") {
        const date = value.toDate();
        return Number.isNaN(date.getTime()) ? null : date;
    }
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value === "string") {
        const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
        if (match) {
            const date = new Date(
                Number(match[3]), Number(match[2]) - 1, Number(match[1]),
                Number(match[4] || 12), Number(match[5] || 0), Number(match[6] || 0)
            );
            return Number.isNaN(date.getTime()) ? null : date;
        }
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }
    return null;
}

function _clientSketchDate(c) {
    const linkedProposal = propuestas.find(p =>
        (c.propuestaId && p.id === c.propuestaId) ||
        (c.presupuestoId && p.presupuestoId === c.presupuestoId)
    );
    return _parseSketchDate(linkedProposal?.createdAt) || _parseSketchDate(c.propuestaFecha);
}

const WEEKDAY_NAMES = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const SKETCH_DAY_STATS_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Lunes..Domingo, valores de Date#getDay()
const WEEKDAY_NAMES_MON_FIRST = SKETCH_DAY_STATS_ORDER.map(i => WEEKDAY_NAMES[i]);

function _sketchTimeSlot(hour) {
    if (hour === 0) return "00–01";
    if (hour < 7) return "01–07";
    if (hour === 7) return "07–08";
    const desde = String(hour).padStart(2, "0");
    const hasta = String(hour + 1).padStart(2, "0");
    return `${desde}–${hasta}`;
}

function _clientSketchSlotLabel(c) {
    const date = aAR(_clientSketchDate(c));
    if (!date) return "";
    return `${WEEKDAY_NAMES[date.getDay()]} · ${_sketchTimeSlot(date.getHours())}h`;
}

function _weekForDate(date, undatedLabel) {
    if (!date) return { key: "undated", label: undatedLabel, sort: -Infinity };

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const key = [start.getFullYear(), String(start.getMonth() + 1).padStart(2, "0"), String(start.getDate()).padStart(2, "0")].join("-");
    const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    const endLabel = end.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
    const label = sameMonth
        ? `Semana del ${start.getDate()} al ${endLabel}`
        : `Semana del ${start.toLocaleDateString("es-AR", { day: "numeric", month: "long" })} al ${endLabel}`;

    return { key, label, sort: start.getTime() };
}

function _clientWeek(c) {
    return _weekForDate(_clientSketchDate(c), "Sin fecha de boceto");
}

// --- Estadísticas de boceto: por día de semana y por horario (Clientes / Completados) ---
const SKETCH_SLOT_STATS_ORDER = [
    "00–01",
    "01–07",
    "07–08",
    ...Array.from({ length: 16 }, (_, i) => {
        const hour = i + 8;
        return `${String(hour).padStart(2, "0")}–${String(hour + 1).padStart(2, "0")}`;
    })
];

function _sketchStatsBarsHTML(labels, counts) {
    const max = Math.max(1, ...counts);
    return labels.map((label, i) => {
        const count = counts[i];
        const width = count > 0 ? Math.max(Math.round((count / max) * 100), 4) : 0;
        return `
            <div class="sketch-stats-row">
                <span class="sketch-stats-label">${escapeHtml(label)}</span>
                <div class="sketch-stats-track"><div class="sketch-stats-fill" style="width:${width}%"></div></div>
                <span class="sketch-stats-count">${count}</span>
            </div>`;
    }).join("");
}

function _sketchHourColumnsHTML(counts) {
    const max = Math.max(1, ...counts);
    return SKETCH_SLOT_STATS_ORDER.map((label, i) => {
        const count = counts[i];
        const height = count > 0 ? Math.max(Math.round((count / max) * 100), 8) : 0;
        return `
            <div class="sketch-hour-column" title="${escapeHtml(label)}h: ${count} boceto${count === 1 ? "" : "s"}">
                <span class="sketch-hour-count">${count}</span>
                <span class="sketch-hour-bar" aria-hidden="true"><i style="height:${height}%"></i></span>
                <span class="sketch-hour-label">${escapeHtml(label)}</span>
            </div>`;
    }).join("");
}

function _renderSketchStats(containerId, list) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const dates = list.map(_clientSketchDate).filter(Boolean);
    if (dates.length === 0) {
        el.innerHTML = `<p class="sketch-stats-empty">Todavía no hay bocetos con fecha para calcular estadísticas.</p>`;
        return;
    }

    const dayCounts = SKETCH_DAY_STATS_ORDER.map(() => 0);
    const slotCounts = Object.fromEntries(SKETCH_SLOT_STATS_ORDER.map(slot => [slot, 0]));
    dates.forEach(date => {
        date = aAR(date);
        dayCounts[SKETCH_DAY_STATS_ORDER.indexOf(date.getDay())]++;
        slotCounts[_sketchTimeSlot(date.getHours())]++;
    });

    el.innerHTML = `
        <div class="sketch-stats-col">
            <div class="sketch-stats-title">Boceto por día (${dates.length})</div>
            ${_sketchStatsBarsHTML(WEEKDAY_NAMES_MON_FIRST, dayCounts)}
        </div>
        <div class="sketch-stats-col sketch-stats-col--hours">
            <div class="sketch-stats-title">Boceto por horario</div>
            <div class="sketch-hour-grid">
                ${_sketchHourColumnsHTML(SKETCH_SLOT_STATS_ORDER.map(s => slotCounts[s]))}
            </div>
        </div>`;
}

function _compareClientsInWeek(a, b) {
    const da = _clientSketchDate(a)?.getTime() || 0;
    const db = _clientSketchDate(b)?.getTime() || 0;
    if (da !== db) return db - da;
    return (a.nombre || "").localeCompare(b.nombre || "", "es");
}

/* Cuándo pasó a Cliente: `clienteDesdeAt` (se guarda al pasar a Cliente desde el 12-oct) o,
   en los anteriores, la misma fecha que usa Inversión (seña, primer pago, suscripción o alta). */
function _fechaClienteDesde(c) {
    return mantToDate(c.clienteDesdeAt) || fechaPasoACliente(c);
}
function _compareClientesPorPaso(a, b) {
    const da = _fechaClienteDesde(a)?.getTime() || 0;
    const db = _fechaClienteDesde(b)?.getTime() || 0;
    if (da !== db) return db - da;
    return (a.nombre || "").localeCompare(b.nombre || "", "es");
}

function _weekSeparatorRow(group, colspan = 7) {
    const count = group.items.length;
    const weekTotal = group.items.reduce((sum, client) => sum + (Number(client.valorTotal) || 0), 0);
    return `
        <tr class="week-separator-row">
            <td colspan="${colspan}">
                <div class="week-separator-label">
                    <span>${escapeHtml(group.week.label)}</span>
                    <small>${count} ${count === 1 ? "cliente" : "clientes"} | Total semanal: ${fmtMoney(weekTotal)}</small>
                </div>
            </td>
        </tr>`;
}

function render() {
    const term = searchInput.value.trim().toLowerCase();
    const termPhone = cleanArgPhone(term);
    // Solo las webs en desarrollo: las entregadas están en Mantenimiento (19-sep-2026).
    // En proceso (se están armando) o Por cobrar (completadas del pago único, del plan anual y sin modalidad definida).
    const clientesBase = clients.filter(c => getEstado(c) === "cliente" && !webEntregada(c) && esPorCobrar(c) === (clientesVista === "cobrar"));
    let list = clientesBase;
    if (term) list = list.filter(c =>
        (c.nombre || "").toLowerCase().includes(term) ||
        (c.proyecto || "").toLowerCase().includes(term) ||
        (c.telefono || "").toLowerCase().includes(term) ||
        (termPhone && cleanArgPhone(c.telefono).includes(termPhone)));

    // Lista plana, el último en pasar a Cliente primero (12-oct, Pablo).
    const ordered = [...list].sort(_compareClientesPorPaso);

    tbody.innerHTML = ordered.length
        ? ordered.map(c => _clientRow(c, { sinCambios: true, conPendientes: true })).join("")   // 12-oct: sin "Cambios del mes"; 13-oct: pendientes en su columna
        : `<tr class="empty-row"><td colspan="5">${clientesVista === "cobrar" ? "No hay webs por cobrar" : "No hay webs en desarrollo"}${term ? " para esa búsqueda" : ""}.</td></tr>`;

    _updateClientCounters();
    _bindTableListeners(tbody);
}

/* En proceso / Por cobrar (Pablo, 11-oct-2026). Por cobrar son las webs ya
   completadas (`webCompletadaAt`, el ✓ de En proceso) del pago único, que esperan
   el cobro del saldo. El plan mensual no pasa por acá: su ✓ lo manda directo a
   Mantenimiento (Pablo, 12-oct). El plan anual sí (16-oct): su ✓ Terminada lo deja
   en Por cobrar y sale a Mantenimiento con "Pagó todo" (marcarPagoTodo). */
let clientesVista = "proceso";
function esPorCobrar(c) {
    if (!c?.webCompletadaAt || webEntregada(c)) return false;
    const m = modalidadDe(c);
    return m === "propia" || m === "unico" || m === "";
}
document.querySelectorAll("#clientesViews .seg-chip").forEach(b => {
    b.addEventListener("click", () => {
        clientesVista = b.dataset.clientesview;
        document.querySelectorAll("#clientesViews .seg-chip").forEach(x => x.classList.toggle("active", x === b));
        render();
    });
});

/* Un pendiente de la web: { id, texto, hecho, por: 'pablo' | 'claude', at }. Los
   que no tienen lista todavía muestran la de arranque, y los que no pasaron a la del
   23-oct se muestran ya pasados (sembrarPendientes guarda las dos cosas). */
function pendientesDe(c) {
    if (!Array.isArray(c.pendientes)) return pendientesIniciales(c.tareas);
    return normalizarPendientes(c.pendientes, c.pendientesVersion !== PENDIENTES_VERSION);
}

/* 23-oct: todas las webs llevan Completar web, Google Search y Mandar acc., sin
   importar el tipo. Se guarda la lista en las que no tienen y se pasan una sola vez
   las que traen la de antes (dominio, email, host…); `pendientesVersion` lo marca. */
const _sembrando = new Set();
function sembrarPendientes() {
    if (!clientesCargados) return;
    for (const c of clients) {
        if (getEstado(c) !== "cliente" || webEntregada(c)) continue;
        if (c.pendientesVersion === PENDIENTES_VERSION || _sembrando.has(c.id)) continue;
        _sembrando.add(c.id);
        updateDoc(doc(db, "clientes", c.id), { pendientes: pendientesDe(c), pendientesVersion: PENDIENTES_VERSION })
            .catch(err => { _sembrando.delete(c.id); console.error("No se pudieron guardar los pendientes:", err); });
    }
}

async function guardarPendientes(id, lista) {
    try {
        await updateDoc(doc(db, "clientes", id), { pendientes: lista });
    } catch (err) {
        console.error(err);
        alert("Error al guardar el pendiente: " + err.message);
    }
}

function togglePendiente(id, pid) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const lista = pendientesDe(c).map(p => p.id !== pid ? p
        : p.hecho ? { ...p, hecho: false, por: "", at: "" } : { ...p, hecho: true, por: "pablo", at: new Date().toISOString() });
    guardarPendientes(id, lista);
}

function agregarPendiente(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const texto = (prompt(`Nuevo pendiente para "${c.proyecto || c.nombre || "este cliente"}":`) || "").trim();
    if (!texto) return;
    guardarPendientes(id, [...pendientesDe(c), { id: "p" + Date.now().toString(36), texto, hecho: false, por: "", at: "" }]);
}

function quitarPendiente(id, pid) {
    const c = clients.find(x => x.id === id);
    const p = c && pendientesDe(c).find(x => x.id === pid);
    if (!p || !confirm(`¿Quitar "${p.texto}" de los pendientes de ${c.proyecto || c.nombre || "este cliente"}?`)) return;
    guardarPendientes(id, pendientesDe(c).filter(x => x.id !== pid));
}

/* Los botoncitos de pendientes debajo del nombre del cliente. */
function _pendientesHTML(c) {
    const lista = pendientesDe(c);
    const hechos = lista.filter(p => p.hecho).length;
    const chips = lista.map(p => {
        const ayuda = ayudaDePendiente(p.id);
        const cuando = p.at ? new Date(p.at).toLocaleDateString("es-AR", { day: "numeric", month: "numeric" }) : "";
        const titulo = p.hecho
            ? `Hecho${p.por === "claude" ? " por Claude" : ""}${cuando ? ` el ${cuando}` : ""}. Clic para desmarcar`
            : `${ayuda ? ayuda + ". " : ""}Clic para marcar como hecho`;
        return `<span class="pend-chip-wrap">
            <button type="button" class="pend-chip${p.hecho ? " pend-chip--hecho" : ""}" data-pend-cli="${c.id}" data-pend-id="${escapeHtml(p.id)}" title="${escapeHtml(titulo)}">${p.hecho ? "✓" : "○"} ${escapeHtml(p.texto)}${p.hecho && p.por === "claude" ? " 🤖" : ""}</button><button type="button" class="pend-del" data-pend-del-cli="${c.id}" data-pend-del="${escapeHtml(p.id)}" title="Quitar este pendiente" aria-label="Quitar ${escapeHtml(p.texto)}">×</button>
        </span>`;
    }).join("");
    return `<div class="pend-lista" aria-label="Pendientes de la web">
        <span class="pend-cuenta" title="Pendientes hechos">${hechos}/${lista.length}</span>${chips}<button type="button" class="pend-add" data-pend-add="${c.id}" title="Agregar un pendiente">+</button>
    </div>`;
}

async function marcarWebCompletada(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const faltan = pendientesDe(c).filter(p => !p.hecho);
    const nombre = c.proyecto || c.nombre || "este cliente";
    const anual = modalidadDe(c) === "unico";
    if (!confirm(`¿Marcar la web de "${nombre}" como ${anual ? "terminada" : "completada"}?\n\nPasa a Por cobrar${anual ? "; cuando pague todo, el botón \"Pagó todo\" la pasa a Mantenimiento con el plan anual" : ""}.${faltan.length ? `\n\nTodavía quedan ${faltan.length} pendiente${faltan.length === 1 ? "" : "s"} sin marcar: ${faltan.map(p => p.texto).join(", ")}.` : ""}`)) return;
    try {
        await updateDoc(doc(db, "clientes", id), { webCompletadaAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        alert("Error al marcarla como completada: " + err.message);
    }
}

/* "Pagó todo" (Pablo, 16-oct): el plan anual terminado espera en Por cobrar el
   saldo; al cobrarlo, lo anota (abono y `cobros`, que lo muestra el Calendario) y
   la web pasa a Mantenimiento con el plan anual, como el ✓ Terminada de antes. */
async function marcarPagoTodo(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const { precio, saldo } = pagoUnicoDe(c);
    const nombre = c.proyecto || c.nombre || "este cliente";
    const detalle = saldo
        ? `Se registra el saldo de ${fmtMoney(saldo)} como cobrado hoy y la web pasa a Mantenimiento con el plan anual.`
        : `${precio ? "Ya no debe saldo: la" : "No tiene precio cargado, así que no se registra ningún monto. La"} web pasa a Mantenimiento con el plan anual.`;
    if (!confirm(`¿"${nombre}" pagó todo?\n\n${detalle}\n\nEl registro de la entrega queda en Completados.`)) return;
    const cobro = saldo
        ? { abono: _num(c.abono) + saldo, cobros: _cobrosRegistrados(c, { at: new Date(), monto: saldo, tipo: "saldo" }) }
        : null;
    try {
        await completarCliente(id, null, cobro);
    } catch (err) {
        console.error(err);
        alert("Error al marcar que pagó todo: " + err.message);
    }
}

async function reabrirWebCompletada(id) {
    const c = clients.find(x => x.id === id);
    if (!c || !confirm(`¿Volver "${c.proyecto || c.nombre || "este cliente"}" a En proceso?`)) return;
    try {
        await updateDoc(doc(db, "clientes", id), { webCompletadaAt: null, updatedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        alert("Error al volverla a En proceso: " + err.message);
    }
}

// --- Viñetas de Seguimientos ---
let segView = "interesados";
document.querySelectorAll("#segViews .seg-chip").forEach(b => {
    b.addEventListener("click", () => {
        document.querySelectorAll("#segViews .seg-chip").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        segView = b.dataset.segview;
        renderSeg();
    });
});

function renderSeg() {
    const segTbody = document.getElementById("segTbody");
    if (!segTbody) return;
    const term = (document.getElementById("searchSegInput")?.value || "").trim().toLowerCase();
    const termPhone = cleanArgPhone(term);
    let list = clients.filter(c =>
        segView === "interesados" || segView === "presentadas"
            ? getEstado(c) === "seguimiento1" && _tipoSeguimiento(c) === segView
            : getEstado(c) === segView);
    if (term) list = list.filter(c =>
        (c.nombre || "").toLowerCase().includes(term) ||
        (c.proyecto || "").toLowerCase().includes(term) ||
        (c.telefono || "").toLowerCase().includes(term) ||
        (termPhone && cleanArgPhone(c.telefono).includes(termPhone)));

    list.sort((a, b) => {
        const da = a.hablarleElDia || "", db2 = b.hablarleElDia || "";
        if (da && db2) return da < db2 ? -1 : da > db2 ? 1 : 0;
        return da ? -1 : db2 ? 1 : 0;
    });

    const emptyLabels = { "interesados": "interesados", "presentadas": "demos presentadas", "ultimo-mensaje": "clientes en Último mensaje", "standby": "clientes en Stand by" };
    segTbody.innerHTML = list.length
        ? list.map(_segRow).join("")
        : `<tr class="empty-row"><td colspan="8">No hay ${emptyLabels[segView] || "seguimientos"}${term ? " para esa búsqueda" : ""}.</td></tr>`;

    // El envío masivo manda a esta misma lista (vista + búsqueda).
    segListaVisible = list;
    _pintarBotonSegTodos();
    _updateClientCounters();
    _bindTableListeners(segTbody);
}

async function updateField(id, field, value, col = "clientes") {
    try {
        await updateDoc(doc(db, col, id), {
            [field]: value,
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al actualizar: " + err.message);
    }
}

async function toggleField(id, field) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    try {
        await updateDoc(doc(db, "clientes", id), {
            [field]: !c[field],
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al actualizar: " + err.message);
    }
}

/* "Pidió el cambio del mes" en Clientes: mismo criterio que Mantenimiento
   (`cambiosPeriodo` = inicio del ciclo vigente), con el ciclo anclado al día
   en que arranca el plan mensual. */
async function toggleCambiosCliente(id, checked) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const { desde } = suscripcionDe(c);
    if (!desde) return;
    try {
        await updateDoc(doc(db, "clientes", id), {
            cambiosPeriodo: checked ? mantCurrentPeriod(null, new Date(), desde).key : "",
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al guardar el cambio: " + err.message);
        render(); // revertir el checkbox visual
    }
}

/* Cobro anual del plan anual (19-sep-2026): se anota en `renovaciones` (cuándo,
   cuánto y qué vencimiento pagó) y el próximo pasa al año siguiente. No hay
   suscripción: el cobro se hace a mano y se registra acá. */
/* "Terminada" (Pablo, 20-sep): la web del plan mensual o anual se entrega y
   pasa de Clientes a Mantenimiento. Es el mismo completarCliente() del tacho
   pero sin el paso de la factura: el cliente sigue con su plan y en
   Completados queda el registro de la entrega. La web propia no usa este
   botón: esa se factura y queda solo en Completados. */
async function marcarWebTerminada(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const plan = modalidadDe(c) === "unico" ? "el plan anual" : "el plan mensual";
    if (!confirm(`¿Marcar la web de "${c.nombre || c.proyecto || "este cliente"}" como terminada?\n\nPasa a Mantenimiento con ${plan} y queda el registro de la entrega en Completados.`)) return;
    try {
        await completarCliente(id, null);
    } catch (err) {
        console.error(err);
        alert("Error al marcarla como terminada: " + err.message);
    }
}

/* "Iniciar plan" (Pablo, 20-sep): el plan anual no tiene suscripción, así que
   el año corre desde la fecha que diga Pablo (por defecto, la de la seña o
   hoy). Deja el próximo cobro un año después; el botón "Registrar cobro
   anual" sigue moviéndolo cada vez que cobra. */
/* "Ya se suscribió" (Pablo, 21-sep): el cliente pagó la mensualidad y el panel
   todavía lo muestra pendiente, porque la suscripción no llegó por el webhook
   de Mercado Pago. La deja activa —con eso entra a Mantenimiento y empieza a
   contar el cambio del mes— y pregunta desde cuándo corre si no tiene fecha. */
async function marcarSuscripcionActiva(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const s = suscripcionDe(c);
    const cambios = { estadoSuscripcion: "activa", updatedAt: serverTimestamp() };
    if (!s.desde) {
        const hoy = new Date();
        const sugerida = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
        const respuesta = prompt(
            `"${c.nombre || c.proyecto || "Cliente"}": ¿desde cuándo corre la mensualidad?\n\n` +
            `Desde esa fecha se cuenta el cambio por mes incluido.\nFormato: aaaa-mm-dd.`,
            sugerida
        );
        if (respuesta === null) return;
        const inicio = _fechaDeInput(respuesta);
        if (!inicio) { alert("La fecha va en formato aaaa-mm-dd, por ejemplo 2026-09-21."); return; }
        cambios.suscripcionDesde = inicio;
    }
    try {
        await updateDoc(doc(db, "clientes", id), cambios);
    } catch (err) {
        console.error(err);
        alert("Error al marcar la suscripción: " + err.message);
    }
}

async function iniciarPlanAnual(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const r = renovacionAnualDe(c);
    const desde = mantToDate(c.planDesdeAt) || mantToDate(c.senaAt) || new Date();
    const sugerida = `${desde.getFullYear()}-${String(desde.getMonth() + 1).padStart(2, "0")}-${String(desde.getDate()).padStart(2, "0")}`;
    const respuesta = prompt(
        `"${c.nombre || c.proyecto || "Cliente"}": ¿desde cuándo corre el plan anual?\n\n` +
        `El próximo cobro queda un año después de esa fecha${r?.proximo ? ` (ahora está en ${mantLongDate(r.proximo)})` : ""}.\n` +
        `Formato: aaaa-mm-dd.`,
        sugerida
    );
    if (respuesta === null) return;
    const inicio = _fechaDeInput(respuesta);
    if (!inicio) { alert("La fecha va en formato aaaa-mm-dd, por ejemplo 2026-09-20."); return; }
    try {
        await updateDoc(doc(db, "clientes", id), {
            planDesdeAt: inicio,
            renovacionAt: _sumarAnios(inicio, 1),
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al iniciar el plan: " + err.message);
    }
}

async function registrarCobroAnual(id) {
    const c = clients.find(x => x.id === id);
    const r = c ? renovacionAnualDe(c) : null;
    if (!r || !r.proximo || r.legado) return;
    /* Con saldo pendiente, el primer año todavía no se terminó de pagar: lo que
       se cobra ahora es ese saldo, no la renovación. Contarlo como renovación
       corría el próximo cobro un año de más y dejaba el saldo debiendo (2-oct,
       Sancor salud: $120.000 de una vez con la seña en $40.000 → 2028). */
    const { saldo } = pagoUnicoDe(c);
    if (saldo > 0) {
        const nombre = c.nombre || c.proyecto || "Cliente";
        if (confirm(
            `"${nombre}" todavía debe el saldo de ${fmtMoney(saldo)} del primer año.\n\n` +
            `Aceptar: registrar el saldo como cobrado (el próximo cobro sigue el ${mantLongDate(r.proximo)}).\n` +
            `Cancelar: seguir y registrarlo como cobro anual.`
        )) {
            const montoSaldo = prompt(`¿Cuánto cobraste del saldo? Debe ${fmtMoney(saldo)}.`, String(saldo));
            if (montoSaldo === null) return;
            const cobradoAhora = Number(String(montoSaldo).replace(/\D/g, "")) || 0;
            if (!cobradoAhora) { alert("Escribí el monto que cobraste."); return; }
            try {
                await updateDoc(doc(db, "clientes", id), {
                    abono: _num(c.abono) + cobradoAhora,
                    cobros: _cobrosRegistrados(c, { at: new Date(), monto: cobradoAhora, tipo: "saldo" }),
                    updatedAt: serverTimestamp()
                });
            } catch (err) {
                console.error(err);
                alert("Error al registrar el saldo: " + err.message);
            }
            return;
        }
    }
    const siguiente = _sumarAnios(r.proximo, 1);
    const montoInput = prompt(
        `Cobro anual de "${c.nombre || c.proyecto || "Cliente"}", que vence el ${mantLongDate(r.proximo)}.\n\n` +
        `¿Cuánto cobraste? El próximo cobro queda para el ${mantLongDate(siguiente)}.`,
        r.monto ? String(r.monto) : ""
    );
    if (montoInput === null) return;
    const monto = Number(String(montoInput).replace(/\D/g, "")) || 0;
    if (!monto) {
        alert("Escribí el monto que cobraste.");
        return;
    }
    const renovaciones = [...(Array.isArray(c.renovaciones) ? c.renovaciones : []), { at: new Date(), monto, vencia: r.proximo }];
    try {
        await updateDoc(doc(db, "clientes", id), {
            renovaciones,
            renovacionAt: siguiente,
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al registrar el cobro: " + err.message);
    }
}

/* Respuesta al prompt de la modalidad (26-sep-2026, el orden de las imágenes
   del bot): 1 o "mensual" → 'mensual'; 2 o "anual" → 'unico' (el plan anual);
   3, "único", "pago" o "propia" → 'propia' (el pago único); si no, "". */
function _modalidadDeRespuesta(texto) {
    const t = String(texto || "").trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    if (t === "1" || t.startsWith("m") || t.includes("mensual")) return "mensual";
    if (t === "2" || t.startsWith("a") || t.includes("anual")) return "unico";
    if (t === "3" || t.includes("unico") || t.includes("propia") || t.startsWith("pago")) return "propia";
    return "";
}

/* Lo que pagó al pasar a Cliente, para el evento de compra de Meta: la seña del
   plan anual o del pago único (o la del plan si no se registró), o el primer mes
   del mensual. `d` es el doc como queda guardado. */
function _valorCompraMeta(d) {
    const modalidad = modalidadDe(d);
    if (modalidad === "mensual") return _num(d.montoMensual) || planDe(d).mensual;
    if (_conSena(modalidad)) return _num(d.abono) || planDe(d, propuestaDeCliente(d)).sena;
    return 0;
}

/* Pasó a Cliente: el bot le avisa a Meta la compra si el chat vino de un anuncio
   (17-oct). Así la campaña aprende qué clics terminan en clientes. No frena nada:
   si el bot no responde, el cambio de estado ya quedó guardado. */
async function avisarCompraAMeta(d) {
    const it = d.id ? presentadoDeCliente(d) : null;
    const tel = it?.clave || d.telefono;
    if (!tel) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "meta_compra", tel, valor: String(_valorCompraMeta(d)), cliente_id: d.id || "" }),
            credentials: "same-origin"
        });
        const data = await res.json();
        console.info(`Compra para Meta (${d.nombre || d.proyecto || tel}):`, data.resultado);
    } catch (e) {
        console.warn("No se pudo avisar la compra a Meta:", e);
    }
}

/* Pasar a Cliente con el plan mensual (Pablo, 25-oct: "que me pregunte el nombre así lo puede vincular
   con mercadopago"): se pide el nombre del titular de la cuenta que paga (suele no ser el del negocio) y
   se busca su suscripción entre las de Mercado Pago que no tiene nadie. Una sola que coincide se confirma;
   varias, se elige el número. Devuelve { nombreMp, preapprovalId, porFuera } (vacíos si no hay ninguna).
   El nombre queda en el doc: el cruce lo usa para adivinar mientras no haya ID.
   Cancelar (o escribir "cancelar") = paga por afuera (Pablo, 6-nov): vuelve con porFuera y el que llama
   lo marca, con el día de hoy como día de cobro.
   23-nov: si la charla del bot señala con claridad cuál es su suscripción (_suscripcionSegunCharla), se
   propone esa antes que las que coinciden por el nombre. */
async function _preguntarSuscripcionMp(c, monto) {
    const respuesta = prompt(
        `¿A nombre de quién está la suscripción en Mercado Pago?\n\n` +
        `Nombre y apellido del titular de la cuenta que paga (puede no ser el del negocio). Con eso se vincula su suscripción.\n\n` +
        `Si paga por afuera (transferencia), tocá Cancelar: pasa a Mantenimiento → Por afuera.`,
        c.nombreMp || c.nombre || ""
    );
    const nombreMp = String(respuesta ?? "").replace(/\s+/g, " ").trim();
    if (respuesta === null || /^cancelar?$/i.test(nombreMp)) return { nombreMp: "", preapprovalId: "", porFuera: true };
    if (!nombreMp) return { nombreMp: "", preapprovalId: "" };

    // Recién suscripto: se vuelve a pedir la lista a Mercado Pago (si ya se está pidiendo, se espera).
    for (let i = 0; ingresosMpCargando && i < 60; i++) await new Promise(r => setTimeout(r, 250));
    await cargarIngresosMp(true);
    if (!ingresosMp) {
        alert(`No se pudo leer Mercado Pago${ingresosMpError ? ` (${ingresosMpError})` : ""}. Queda guardado "${nombreMp}": vinculala después en Mantenimiento → Suscripción → Vincular con Mercado Pago.`);
        return { nombreMp, preapprovalId: "" };
    }
    const tomadas = new Set([...(clients || []), ...(mantenimiento || [])].map(x => String(x.preapprovalId || "").trim()).filter(Boolean));
    const etiqueta = ({ s }) => `${s.nombre || "Sin nombre"} · ${fmtMoney(Number(s.monto) || 0)}/mes · alta ${fechaCortaJs(new Date(s.alta)).slice(0, 5)}${s.estado === "paused" ? " · pausada" : ""}`;
    /* Primero lo que dice su charla del bot (23-nov: tres del mismo monto, elegidas a ojo por el nombre y la
       fecha, quedaron cruzadas): el link mensual de ese monto antes del alta y el comprobante al toque. */
    const deCharla = await _suscripcionSegunCharla(c, tomadas);
    if (deCharla && confirm(`Por la charla de WhatsApp, la suscripción de "${c.nombre || c.proyecto || "este cliente"}" es esta:\n\n${etiqueta(deCharla)}\n\nEn su charla: ${deCharla.ev.texto}.\n\n¿La vinculo?`)) {
        return { nombreMp, preapprovalId: String(deCharla.s.id) };
    }
    const palabras = _palabrasNombre(nombreMp);
    const candidatas = (ingresosMp.suscripciones || [])
        .filter(s => (s.estado === "authorized" || s.estado === "paused") && !tomadas.has(String(s.id)) && s !== deCharla?.s)
        .map(s => ({ s, enComun: _nombresEnComun(palabras, s.nombre), mismoMonto: Number(s.monto) === Number(monto) }))
        .filter(x => x.enComun > 0)
        .sort((a, b) => b.enComun - a.enComun || b.mismoMonto - a.mismoMonto || new Date(b.s.alta) - new Date(a.s.alta));
    if (!candidatas.length) {
        alert(`No encontré en Mercado Pago una suscripción sin cliente a nombre de "${nombreMp}". Queda guardado el nombre: si se suscribe después, vinculala en Mantenimiento → Suscripción → Vincular con Mercado Pago.`);
        return { nombreMp, preapprovalId: "" };
    }
    // Una sola, o una que coincide en más palabras que el resto: se confirma.
    const mejor = candidatas[0];
    if (candidatas.length === 1 || (mejor.enComun > candidatas[1].enComun && mejor.mismoMonto)) {
        return { nombreMp, preapprovalId: confirm(`Encontré esta suscripción en Mercado Pago:\n\n${etiqueta(mejor)}\n\n¿Es la de "${c.nombre || c.proyecto || "este cliente"}"?`) ? String(mejor.s.id) : "" };
    }
    const lista = candidatas.slice(0, 6);
    const elegida = prompt(
        `Hay ${candidatas.length} suscripciones en Mercado Pago que coinciden con "${nombreMp}":\n\n` +
        lista.map((x, i) => `${i + 1}. ${etiqueta(x)}`).join("\n") +
        `\n\nEscribí el número de la suya. Si cancelás o ninguna es, queda sin vincular.`,
        "1"
    );
    const n = Number(String(elegida || "").trim());
    return { nombreMp, preapprovalId: n >= 1 && n <= lista.length ? String(lista[n - 1].s.id) : "" };
}

/* «Pasar a Cliente» (4-nov): elegir la modalidad y, en el anual o el pago único, la seña
   cobrada. Devuelve { modalidad, sena } o null si cancela (sigue en Seguimiento). */
function elegirModalidadCliente(c, plan, sugerida, senaYaCobrada) {
    return new Promise(resolve => {
        const nombre = c.nombre || c.proyecto || "Cliente";
        const opciones = [
            ["mensual", "Plan mensual", `${fmtMoney(plan.mensual)} por mes por Mercado Pago, sin pago inicial.`],
            ["unico", "Plan anual", `${fmtMoney(plan.unico)} por año. Seña de ${fmtMoney(plan.sena)}, el resto (${fmtMoney(plan.saldo)}) al entregar y después se cobra cada año.`],
            ["propia", "Pago único", `${fmtMoney(plan.propia)}, con seña de ${fmtMoney(plan.sena)} y el resto al entregar. Incluye el primer año de hosting y dominio; el mantenimiento va aparte.`],
        ];
        const fondo = document.createElement("div");
        fondo.className = "modal-backdrop";
        fondo.innerHTML = `
            <div class="modal modal--chico" role="dialog" aria-modal="true" aria-labelledby="pcTitulo">
                <div class="modal-header">
                    <h2 id="pcTitulo">Pasar a Cliente</h2>
                    <button type="button" class="modal-close" data-pc-cancelar aria-label="Cerrar">&times;</button>
                </div>
                <form class="pc-form">
                    <p class="muted" style="margin:0 0 12px">${escapeHtml(nombre)} · plan ${escapeHtml(plan.label || "sin definir")}. ¿Con qué modalidad contrató?</p>
                    <fieldset class="pc-opciones">
                        <legend class="sr-only">Modalidad</legend>
                        ${opciones.map(([v, t, d]) => `
                            <label class="pc-opcion">
                                <input type="radio" name="pcModalidad" value="${v}"${sugerida === v ? " checked" : ""} required>
                                <span><strong>${t}</strong><small>${escapeHtml(d)}</small></span>
                            </label>`).join("")}
                    </fieldset>
                    <div class="pc-sena" hidden>
                        <label for="pcSena">Seña cobrada</label>
                        <input type="text" id="pcSena" inputmode="numeric" autocomplete="off" value="${escapeHtml(String(plan.sena || ""))}">
                        <small class="muted">El resto se cobra al entregar. Dejalo vacío si todavía no la cobraste.</small>
                    </div>
                    <div class="modal-actions">
                        <button type="button" class="btn-ghost" data-pc-cancelar>Cancelar</button>
                        <button type="submit" class="btn-primary">Pasar a Cliente</button>
                    </div>
                </form>
            </div>`;
        document.body.appendChild(fondo);
        const form = fondo.querySelector("form");
        const caja = fondo.querySelector(".pc-sena");
        const sync = () => {
            const v = form.querySelector("input[name=pcModalidad]:checked")?.value;
            caja.hidden = senaYaCobrada || !(v === "unico" || v === "propia");
        };
        sync();
        form.addEventListener("change", sync);
        const tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); cerrar(null); } };
        const cerrar = (valor) => { fondo.remove(); document.removeEventListener("keydown", tecla, true); resolve(valor); };
        document.addEventListener("keydown", tecla, true);
        fondo.addEventListener("click", e => { if (e.target === fondo || e.target.closest("[data-pc-cancelar]")) cerrar(null); });
        form.addEventListener("submit", e => {
            e.preventDefault();
            const modalidad = form.querySelector("input[name=pcModalidad]:checked")?.value;
            if (!modalidad) return;
            const sena = caja.hidden ? 0 : Number(String(document.getElementById("pcSena").value).replace(/\D/g, "")) || 0;
            cerrar({ modalidad, sena });
        });
        (form.querySelector("input[name=pcModalidad]:checked") || form.querySelector("input[name=pcModalidad]")).focus();
    });
}

async function setStatus(id, value) {
    try {
        const c = clients.find(x => x.id === id);
        const prevEstado = c ? getEstado(c) : null;

        const updateData = {
            estadoCliente: value,
            updatedAt: serverTimestamp()
        };

        /* Pasar a Cliente: se pregunta con qué plan contrató y se sugiere el elegido en
           el doc, en el boceto o en la calculadora (o el deducido de un doc anterior).
           Si cancela, sigue en Seguimiento.
           - Plan anual (19-sep-2026) y pago único de la web propia: queda el precio (el
             acordado o el del plan) y se pregunta cuánto cobró de seña; la seña se
             registra una sola vez, con la fecha de hoy. El cobro anual se cuenta desde
             la seña.
           - Plan mensual: se fija la mensualidad (del boceto o del tipo de web) y la
             suscripción queda activa desde hoy (Pablo, 16-oct: "si lo paso a cliente es
             porque ya está dado de alta"; antes quedaba pendiente hasta "Ya se suscribió").
             Un precio que solo estaba cotizado, sin nada cobrado, vuelve a 0.
           Lo que el doc ya tenga del modelo anterior (primerPago, primerPagoAt y lo
           cobrado) no se toca. */
        if (value === "cliente" && prevEstado !== "cliente" && c) {
            const plan = planDe(c, propuestaDeCliente(c));
            const sugerida = modalidadDe(c) || plan.modalidad;
            // 4-nov: un modal con las tres opciones y la seña, en vez de dos prompt() seguidos.
            const senaYaCobrada = !!(_conSena(modalidadDe(c)) && (_num(c.abono) || c.senaAt));
            const eleccion = await elegirModalidadCliente(c, plan, sugerida, senaYaCobrada);
            if (!eleccion) {
                renderSeg();   // el select de la fila vuelve al estado guardado
                return;
            }
            const modalidad = eleccion.modalidad;
            updateData.modalidad = modalidad;
            updateData.clienteDesdeAt = serverTimestamp();
            if (typeof c.planLabel !== "string") updateData.planLabel = plan.label;
            if (_conSena(modalidad)) {
                const precio = modalidad === "propia" ? plan.propia : plan.unico;
                updateData.valorTotal = precio;
                // Si vuelve a Seguimiento y regresa, conserva la seña que ya tenía registrada.
                if (!senaYaCobrada) {
                    const monto = eleccion.sena || 0;
                    if (monto) {
                        updateData.abono = monto;
                        updateData.senaAt = serverTimestamp();
                        updateData.cobros = _cobrosRegistrados(c, { at: new Date(), monto, tipo: "sena" });
                    }
                }
            } else {
                if (!_num(c.montoMensual)) updateData.montoMensual = plan.mensual;
                if (modalidad === "mensual") {
                    updateData.estadoSuscripcion = "activa";
                    if (!mantToDate(c.suscripcionDesde)) updateData.suscripcionDesde = _fechaDeInput(mantDateKey(new Date()));
                } else if (!c.estadoSuscripcion) updateData.estadoSuscripcion = "pendiente";
                if (typeof c.preapprovalId !== "string") updateData.preapprovalId = "";
                if (_cotizacionSinCobro(c)) updateData.valorTotal = 0;
                if (modalidad === "mensual" && !String(c.preapprovalId || "").trim()) {
                    const mp = await _preguntarSuscripcionMp(c, updateData.montoMensual || _num(c.montoMensual));
                    if (mp.nombreMp) updateData.nombreMp = mp.nombreMp;
                    if (mp.preapprovalId) { updateData.preapprovalId = mp.preapprovalId; updateData.pagaPorFuera = false; }
                    if (mp.porFuera) { updateData.pagaPorFuera = true; if (!Number(c.diaCobro)) updateData.diaCobro = new Date().getDate(); }
                }
            }
        }

        // (sin auto-avance de fecha entre seguimientos)
        if (false) {
        }

        await updateDoc(doc(db, "clientes", id), updateData);
        if (value === "cliente" && prevEstado !== "cliente" && c) avisarCompraAMeta({ ...c, ...updateData, id });
    } catch (err) {
        console.error(err);
        alert("Error al actualizar: " + err.message);
    }
}

/* Detalle del brief original, en el mismo formato que el boceto.
   `src` son las claves de la propuesta: el snapshot completo guardado al convertir
   (claves crudas: nombre_negocio, color_fondos…) o, para clientes convertidos antes
   del snapshot, el propio doc del cliente (claves camelCase: colorFondos, ciudadZona…).
   La función acepta ambas y devuelve las filas .prop-row, o "" si no hay nada. */
function briefDetailHTML(src) {
    if (!src || typeof src !== "object") return "";

    const { rubro } = getPropuestaNegocioFields(src);
    const objetivos = getPropuestaObjetivosTexto(src);
    const contacto  = cleanFieldValue(src.nombre || src.contacto_nombre || src.contactoNombre || "");
    const tipoWeb   = getPropuestaTipoWeb(src);
    const tipoPagina= cleanFieldValue(src.tipo_pagina || src.tipoPagina || "");
    const prodServ  = cleanFieldValue(src.productos_servicios || src.productosServicios || "");
    const objetivoWeb = cleanFieldValue(src.objetivo_web || src.objetivoWeb || "");
    const adicionales = cleanFieldValue(src.adicionales_texto || src.adicionalesTexto || "");
    const ciudad    = cleanFieldValue(src.ciudad_zona || src.ciudadZona || "");
    const cantCursos= cleanFieldValue(src.cant_cursos || src.cantCursos || "");
    const imagenes  = Number(src.imagenes_recibidas || src.imagenesRecibidas || 0);
    const colores   = cleanFieldValue(src.colores || src.colores_extra || "");
    const fondos    = cleanFieldValue(src.color_fondos || src.colorFondos || "");
    const principal = cleanFieldValue(src.color_principal || src.colorPrincipal || "");
    const secundario= cleanFieldValue(src.color_secundario || src.colorSecundario || "");
    const tipograf  = cleanFieldValue(src.tipografias || "");
    const instagram = cleanFieldValue(src.instagram || "");
    const referencias = cleanFieldValue(src.referencias || "");
    const extra     = cleanFieldValue(src.extra || "");
    // Pasos 2 y 3 del formulario: estilo, "incluir sí o sí" y los 2 modelos elegidos (16-sep).
    const estiloPagina = cleanFieldValue(src.estilo_pagina || "");
    const incluir   = cleanFieldValue(src.incluir_si_o_si || "");
    // Dos modalidades (15-sep-2026): la elegida en el boceto o, si no eligió, las dos.
    const plan = planDe(src);
    const fecha = src.fecha || src.propuestaFecha || "";
    const logoUrl = src.logoUrl || "";
    const logoNombre = src.logoNombre || "";

    const row = (label, value, block) => value
        ? `<div class="prop-row${block ? " prop-row-block" : ""}"><span class="prop-label">${label}</span>${block ? `<p class="prop-text">${escapeHtml(value)}</p>` : `<span>${escapeHtml(value)}</span>`}</div>`
        : "";

    const rows = [
        row("Contacto", contacto),
        row("Rubro / actividad", rubro, true),
        row("Tipo de web", tipoWeb),
        row("Objetivos de la web", objetivos, true),
        row("Estilo de página", estiloPagina),
        row("Incluir sí o sí", incluir, true),
        row("Tipo de sitio", tipoPagina),
        row("Productos / servicios", prodServ, true),
        row("Qué quiere lograr", objetivoWeb, true),
        row("Adicionales elegidos", adicionales, true),
        row("Ciudad / zona", ciudad),
        row("Cantidad de cursos", cantCursos),
        row("Colores", colores, true),
        row("Fondos", fondos),
        row("Color principal", principal),
        row("Color secundario", secundario),
        row("Tipografías", tipograf),
        row("Instagram", instagram),
        row("Referencias web", referencias, true),
        row("Algo más", extra, true),
        // La charla entera, plegada: se abre solo si hace falta ir al detalle.
        (() => {
            const chat = cleanFieldValue(src.chat_completo || "");
            if (!chat) return "";
            return `<div class="prop-row" style="display:block">
                <details style="margin-top:4px">
                    <summary style="cursor:pointer;color:var(--accent-green);font-weight:600;font-size:12px">Ver el chat con el cliente</summary>
                    <pre style="white-space:pre-wrap;word-break:break-word;font-size:11.5px;line-height:1.5;margin:8px 0 0;padding:9px 11px;background:rgba(255,255,255,.04);border-radius:8px;max-height:340px;overflow:auto">${escapeHtml(chat)}</pre>
                </details>
            </div>`;
        })(),
    ].join("");

    const logoRow = logoUrl
        ? `<div class="prop-row"><span class="prop-label">Imágenes</span><span><button type="button" onclick="downloadImagenesCliente('${escapeHtml(logoUrl)}','')" style="background:none;border:none;cursor:pointer;color:var(--accent-green);font-weight:600;padding:0">⬇ Descargar ${imagenes > 1 ? `las ${imagenes} imágenes` : "la imagen"}</button> <span class="muted" style="font-size:11px">(${imagenes > 1 ? "en un zip, el logo primero" : escapeHtml(logoNombre || "")})</span></span></div>`
        : "";

    const precioBlock = `<hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
           ${_planRowsHTML(plan)}
           ${row("Cotizado por el bot", cleanFieldValue(src.presupuesto_cotizado || ""))}
           ${src.catalogQty ? `<div class="prop-row"><span class="prop-label">Catálogo</span><span>${escapeHtml(PRESUPUESTO_CATALOGO_QTY_LABELS[src.catalogQty] || src.catalogQty)}</span></div>` : ""}`;

    if (!rows && !logoRow) return "";

    return rows + precioBlock + logoRow
        + (fecha ? `<div class="prop-row muted" style="font-size:12px"><span class="prop-label">Fecha propuesta</span><span>${escapeHtml(fecha)}</span></div>` : "");
}

function openModal(id = null, estadoNuevo = "seguimiento1") {
    form.reset();
    formDirty = false;
    document.getElementById("clientId").value = "";
    if (id) {
        const c = clients.find(x => x.id === id);
        if (!c) return;
        modalTitle.textContent = "Editar cliente";
        document.getElementById("clientId").value = c.id;
        document.getElementById("nombre").value = c.nombre || "";
        document.getElementById("proyecto").value = c.proyecto || "";
        document.getElementById("telefono").value = c.telefono || "";
        document.getElementById("dominioCliente").value = c.dominio || "";
        document.getElementById("emailCliente").value = c.email || "";
        document.getElementById("notasCliente").value = c.notas || "";
        document.getElementById("fueraDeInversion").checked = !!c.fueraDeInversion;
        document.getElementById("estadoCliente").value = getEstado(c);
        document.getElementById("hablarleElDia").value = c.hablarleElDia || "";
        cargarPlanEnModal(c);

        modalTareas = { ...(c.tareas || {}) };

        // Mostrar datos de propuesta original si existen.
        // Fuente preferida: el snapshot completo del boceto (guardado al convertir).
        // Fallback: el propio doc del cliente, para los convertidos antes del snapshot.
        const propSection = document.getElementById("propuestaInfoSection");
        const propBody    = document.getElementById("propuestaInfoBody");
        const briefHTML   = briefDetailHTML(c.propuestaSnapshot || c);
        if (briefHTML) {
            propBody.innerHTML = briefHTML;
            propSection.style.display = "";
        } else {
            propSection.style.display = "none";
            propBody.innerHTML = "";
        }

        // Mostrar datos del presupuesto vinculado si existen
        const presSection = document.getElementById("presupuestoInfoSection");
        const presBody    = document.getElementById("presupuestoInfoBody");
        const hasPresData = c.siteType || (Array.isArray(c.functionalities) && c.functionalities.length) || c.presupuestoId;
        if (hasPresData) {
            presBody.innerHTML = `
                ${c.siteType ? `<div class="prop-row"><span class="prop-label">Tipo de sitio</span><span>${escapeHtml(TYPE_LABELS[c.siteType] || c.siteType || "—")}</span></div>` : ""}
                ${c.businessType ? `<div class="prop-row"><span class="prop-label">Rubro</span><span>${escapeHtml(c.businessType)}</span></div>` : ""}
                ${_planRowsHTML(planDe({ siteType: c.siteType }, presupuestos.find(l => l.id === c.presupuestoId)))}
                ${c.catalogQty ? `<div class="prop-row"><span class="prop-label">Catálogo</span><span>${escapeHtml(PRESUPUESTO_CATALOGO_QTY_LABELS[c.catalogQty] || c.catalogQty)}</span></div>` : ""}
                ${Array.isArray(c.functionalities) && c.functionalities.length ? `<div class="prop-row prop-row-block"><span class="prop-label">Funcionalidades</span><p class="prop-text">${escapeHtml(formatFuncionalidadesValue(c.functionalities))}</p></div>` : ""}
                ${Array.isArray(c.objectives) && c.objectives.length ? `<div class="prop-row prop-row-block"><span class="prop-label">Objetivos</span><p class="prop-text">${escapeHtml(formatObjetivosValue(c.objectives))}</p></div>` : (c.objectives && typeof c.objectives === "string" ? `<div class="prop-row"><span class="prop-label">Objetivos</span><span>${escapeHtml(c.objectives)}</span></div>` : "")}
                ${c.pages ? `<div class="prop-row"><span class="prop-label">Páginas</span><span>${escapeHtml(c.pages)}</span></div>` : ""}
                ${Array.isArray(c.extras) && c.extras.length ? `<div class="prop-row prop-row-block"><span class="prop-label">Adicionales</span><p class="prop-text">${c.extras.map(e => escapeHtml(e.name + " — $" + Number(e.price).toLocaleString("es-AR"))).join("<br>")}</p></div>` : ""}
            `;
            presSection.style.display = "";
        } else {
            presSection.style.display = "none";
            presBody.innerHTML = "";
        }

        renderResenasEnModal(c.id);
        renderCredencialesEnModal(c);
    } else {
        const credSec = document.getElementById("credInfoSection");
        if (credSec) credSec.hidden = true;
        modalTitle.textContent = "Nuevo cliente";
        cargarPlanEnModal(null);
        document.getElementById("estadoCliente").value = estadoNuevo;
        document.getElementById("propuestaInfoSection").style.display = "none";
        document.getElementById("propuestaInfoBody").innerHTML = "";
        document.getElementById("presupuestoInfoSection").style.display = "none";
        document.getElementById("presupuestoInfoBody").innerHTML = "";
        document.getElementById("resenasInfoSection").style.display = "none";
        document.getElementById("resenasInfoBody").innerHTML = "";
        modalTareas = {};
    }
    renderTareasChecklist();
    toggleTareasSection();
    syncEstadoSelect();
    const delBtn = document.getElementById("deleteClientBtn");
    if (delBtn) delBtn.hidden = !id;
    modal.hidden = false;
    // Marcar dirty a partir del primer cambio del usuario
    setTimeout(() => {
        form.querySelectorAll("input, select, textarea").forEach(el => {
            el.addEventListener("input", markDirty, { once: false });
            el.addEventListener("change", markDirty, { once: false });
        });
    }, 0);
}

let formDirty = false;
function markDirty() { formDirty = true; }

document.getElementById("deleteClientBtn")?.addEventListener("click", async () => {
    const id = document.getElementById("clientId").value;
    if (id && await removeClient(id)) closeModal();
});

function tryCloseModal() {
    if (formDirty && !confirm("Tenés cambios sin guardar. ¿Salir de todos modos?")) return;
    closeModal();
}

function closeModal() {
    modal.hidden = true;
}

function syncEstadoSelect() {
    const sel = document.getElementById("estadoCliente");
    sel.dataset.estado = sel.value;
}

// --- Checklist de entrega ---
let modalTareas = {};

function toggleTareasSection() {
    const sel = document.getElementById("estadoCliente");
    const isClient = sel.value === "cliente";
    // 11-oct-2026: el checklist de entrega pasó a los pendientes de cada fila de Clientes
    // (clientes.pendientes, pendientes-catalogo.js). `tareas` se sigue guardando tal cual
    // y sembrarPendientes lo toma para no perder lo que ya estaba tildado.
    document.getElementById("tareasSection").style.display = "none";
    document.getElementById("hablarleElDiaField").style.display = isClient ? "none" : "";
    // La suscripción y la fecha de la seña dependen además de la modalidad.
    sincronizarModalidadModal();
}

function renderTareasChecklist() {
    const container = document.getElementById("tareasChecklist");
    container.innerHTML = TAREAS_CLIENTE.map(t => `
        <label class="checkbox-row${modalTareas[t.key] ? ' done' : ''}" data-tarea-key="${t.key}">
            <input type="checkbox" ${modalTareas[t.key] ? 'checked' : ''}>
            <span>${escapeHtml(t.label)}</span>
        </label>
    `).join("");

    container.querySelectorAll(".checkbox-row").forEach(row => {
        const input = row.querySelector("input");
        input.addEventListener("change", async () => {
            const key = row.dataset.tareaKey;
            modalTareas[key] = input.checked;
            row.classList.toggle("done", input.checked);

            const id = document.getElementById("clientId").value;
            if (id) {
                try {
                    await updateDoc(doc(db, "clientes", id), {
                        tareas: { ...modalTareas },
                        updatedAt: serverTimestamp()
                    });
                    const c = clients.find(x => x.id === id);
                    if (c) c.tareas = { ...modalTareas };
                } catch (err) {
                    console.error(err);
                    alert("Error al actualizar: " + err.message);
                }
            }
        });
    });
}

document.getElementById("estadoCliente").addEventListener("change", () => {
    syncEstadoSelect();
    toggleTareasSection();
    // Pasar a Cliente con el plan mensual = ya se suscribió (Pablo, 16-oct): la suscripción se propone activa.
    const susc = document.getElementById("estadoSuscripcion");
    if (document.getElementById("estadoCliente").value === "cliente" && susc.value === "pendiente") susc.value = "activa";
});

// ── Plan y modalidad en el modal de cliente (plan mensual, plan anual o pago único, 26-sep-2026) ──
// Las opciones salen de PLANES: una sola fuente para los montos.
document.getElementById("planCliente").innerHTML = `<option value="">Sin definir</option>` + Object.values(PLANES)
    .map(p => `<option value="${escapeHtml(p.label)}">${escapeHtml(p.label)} · ${fmtMoney(p.mensual)}/mes, ${fmtMoney(p.unico)}/año o ${fmtMoney(p.propia)} único</option>`)
    .join("");

// El precio que propone cada modalidad: el del plan anual o el pago único de la web propia.
function _precioSugerido(plan, modalidad) {
    return modalidad === "propia" ? plan.propia : plan.unico;
}

// Cambiar el plan propone el precio y la mensualidad: lo cobrado y un primer pago del modelo anterior no se tocan.
document.getElementById("planCliente").addEventListener("change", (e) => {
    const plan = PLANES[PLAN_POR_LABEL[e.target.value]];
    if (!plan) return;
    document.getElementById("valorTotal").value = _precioSugerido(plan, document.getElementById("modalidadCliente").value);
    document.getElementById("montoMensual").value = plan.mensual;
    sincronizarModalidadModal();
});
/* Pasar del plan anual a la web propia (o al revés) cambia el precio propuesto,
   salvo que ya se haya escrito otro a mano. */
document.getElementById("modalidadCliente").addEventListener("change", (e) => {
    const plan = PLANES[PLAN_POR_LABEL[document.getElementById("planCliente").value]];
    const precioEl = document.getElementById("valorTotal");
    const anterior = e.target.dataset.anterior || "";
    if (plan && _conSena(e.target.value) && (!precioEl.value || (_conSena(anterior) && Number(precioEl.value) === _precioSugerido(plan, anterior)))) {
        precioEl.value = _precioSugerido(plan, e.target.value);
    }
    e.target.dataset.anterior = e.target.value;
    sincronizarModalidadModal();
});
document.getElementById("valorTotal").addEventListener("input", sincronizarModalidadModal);
document.getElementById("abono").addEventListener("input", sincronizarModalidadModal);
document.getElementById("primerPagoAt").addEventListener("change", sincronizarDesdeAuto);

/* Muestra solo los campos de la modalidad elegida: plan anual o web propia
   (precio, cobrado y, en los clientes, la fecha de la seña; el plan anual suma
   el próximo cobro anual) o plan mensual (mensualidad y, en los clientes, la
   suscripción). "Sin definir" no muestra montos. */
function sincronizarModalidadModal() {
    const $ = id => document.getElementById(id);
    const modalidad = $("modalidadCliente").value;
    const esCliente = $("estadoCliente").value === "cliente";
    // El pago único anterior al plan anual (lo marca cargarPlanEnModal): sin cobro anual.
    const legado = modalidad === "unico" && $("renovacionField").dataset.legado === "1";
    $("pagoUnicoCampos").hidden = !_conSena(modalidad);
    $("valorTotalLabel").textContent = modalidad === "propia" || legado ? "Pago único" : "Precio por año";
    $("mensualCampos").hidden = modalidad !== "mensual";
    $("montoMensual").required = modalidad === "mensual";
    $("pagoUnicoSection").style.display = esCliente && _conSena(modalidad) ? "" : "none";
    $("renovacionField").hidden = modalidad !== "unico";
    $("suscripcionSection").style.display = esCliente && modalidad === "mensual" ? "" : "none";
    // Importes del modelo anterior (solo lectura): con seña se editan arriba.
    $("modeloAnteriorNota").hidden = _conSena(modalidad) || !$("modeloAnteriorNota").textContent;
    const precio = Number($("valorTotal").value) || 0;
    const cobrado = Number($("abono").value) || 0;
    const nota = $("pagoUnicoNota");
    const saldo = Math.max(0, precio - cobrado);
    nota.textContent = !precio ? ""
        : (saldo ? `Saldo pendiente: ${fmtMoney(saldo)}, se cobra al entregar.` : "Pagado.")
            + (modalidad === "unico" && !legado ? ` Después se cobran ${fmtMoney(precio)} cada año, sin suscripción.` : "");
    nota.hidden = !_conSena(modalidad) || !precio;
}

/* "El plan arranca el" sigue a la fecha del primer pago (+7 días) mientras no
   se la haya tocado a mano. Solo aplica a los clientes con primer pago del
   modelo anterior. */
function sincronizarDesdeAuto() {
    const pago = _fechaDeInput(document.getElementById("primerPagoAt").value);
    const desdeEl = document.getElementById("suscripcionDesde");
    const auto = pago ? mantDateKey(_sumarDias(pago, diasHastaElPlanModal())) : "";
    if (!desdeEl.value || desdeEl.value === desdeEl.dataset.auto) desdeEl.value = auto;
    desdeEl.dataset.auto = auto;
}

/* Carga el plan, la modalidad y sus campos en el modal. Muestra lo efectivo (lo
   guardado o, en los docs anteriores, lo que sale del boceto y del tipo de web):
   al guardar queda escrito en los campos de la modalidad elegida. En los clientes
   la modalidad es la elegida o la deducida de un doc anterior; en los prospectos,
   solo la elegida (en el doc o en su boceto). El primer pago y su fecha solo se
   muestran si el doc los trae (modelo anterior); si no, quedan ocultos y se
   guardan en 0 / null. */
function cargarPlanEnModal(c) {
    const $ = id => document.getElementById(id);
    const s = c ? suscripcionDe(c) : null;

    $("planCliente").value = s ? s.plan.label : "";
    if ($("planCliente").selectedIndex < 0) $("planCliente").value = "";

    $("modalidadCliente").value = !c ? "" : getEstado(c) === "cliente" ? modalidadDe(c) : (_modalidadElegida(c) || s.plan.modalidad);
    $("modalidadCliente").dataset.anterior = $("modalidadCliente").value;
    // Plan anual o web propia: lo guardado si el doc se cobra con seña; si no, el precio del plan
    // como sugerencia (un cliente "a cotizar" sin precio cargado queda vacío).
    const esUnico = !!c && _conSena(modalidadDe(c));
    $("valorTotal").value = !c || (esUnico && c.sinPrecio && !_num(c.valorTotal)) ? ""
        : (esUnico && _num(c.valorTotal)) || _precioSugerido(s.plan, $("modalidadCliente").value);
    $("abono").value = esUnico ? (_num(c.abono) || "") : "";
    const senaAt = esUnico ? mantToDate(c.senaAt) : null;
    const senaKey = senaAt ? mantDateKey(senaAt) : "";
    $("senaAt").value = senaKey;
    $("senaAt").dataset.original = senaKey;
    // Plan anual: el próximo cobro guardado o, si no, el que sale de la entrega (sugerido, no se guarda si no se toca).
    const r = c ? renovacionAnualDe(c) : null;
    const renovacionKey = r?.proximo ? mantDateKey(r.proximo) : "";
    $("renovacionAt").value = renovacionKey;
    $("renovacionAt").dataset.original = renovacionKey;
    $("renovacionField").dataset.legado = r?.legado ? "1" : "";
    $("renovacionLabel").textContent = r?.legado ? "Fin del mantenimiento incluido" : "Próximo cobro anual";
    const notaRenovacion = $("renovacionNota");
    notaRenovacion.textContent = r?.legado
        ? "Pago único anterior al plan anual (19-sep-2026): el primer año de mantenimiento va incluido y no tiene cobro anual. Si pasa al plan anual, poné la fecha de la seña del plan nuevo."
        : r?.ultimo
        ? `Último cobro anual: ${fmtMoney(_num(r.ultimo.monto))}${mantToDate(r.ultimo.at) ? ` el ${mantLongDate(mantToDate(r.ultimo.at))}` : ""}.`
        : (r && !r.proximo ? "Sin fecha: se cuenta un año desde la seña. Registrá la fecha de la seña." : "");
    notaRenovacion.hidden = !notaRenovacion.textContent;

    const conPrimerPago = !!(s && (s.primerPago || s.primerPagoAt));
    $("primerPagoField").hidden = !conPrimerPago;
    $("primerPagoAtField").hidden = !conPrimerPago;
    $("primerPago").value = conPrimerPago ? (s.primerPago || "") : "";
    $("montoMensual").value = s ? s.mensual : "";

    const pagoAt = s?.primerPagoAt ? mantDateKey(s.primerPagoAt) : "";
    $("primerPagoAt").value = pagoAt;
    $("primerPagoAt").dataset.original = pagoAt;
    $("primerPagoAt").dataset.dias = String(diasHastaElPlan(c || s));

    const desdeGuardado = c ? mantToDate(c.suscripcionDesde) : null;
    const desdeKey = desdeGuardado ? mantDateKey(desdeGuardado) : "";
    const auto = s?.primerPagoAt ? mantDateKey(_sumarDias(s.primerPagoAt, diasHastaElPlanModal())) : "";
    $("suscripcionDesde").value = desdeKey || auto;
    $("suscripcionDesde").dataset.original = desdeKey;
    $("suscripcionDesde").dataset.auto = auto;

    $("estadoSuscripcion").value = s ? s.estado : "pendiente";
    $("preapprovalId").value = s ? s.preapprovalId : "";
    $("nombreMp").value = c?.nombreMp || "";

    const notaMp = $("suscripcionNota");
    const notas = [];
    if (s?.mant) {
        const alta = mantToDate(s.mant.createdAt);
        const estadoMant = s.mant.estado || "activo";
        notas.push(`Figura en Mantenimiento (${s.mant.email || s.mant.whatsapp || s.mant.nombre || "Mercado Pago"})`
            + (alta ? `, suscripto desde el ${mantLongDate(alta)}` : "")
            + (estadoMant === "activo" ? "." : `, con estado "${estadoMant}".`));
    }
    // Aviso del webhook: la suscripción se canceló o se pausó en Mercado Pago.
    if (s?.aviso) {
        const fechaAviso = mantToDate(s.aviso.fechaBaja) || mantToDate(s.aviso.createdAt);
        notas.push(`${s.aviso.tipoEvento === "baja" ? "Canceló" : "Pausó"} la suscripción en Mercado Pago${fechaAviso ? ` el ${mantLongDate(fechaAviso)}` : ""}.`);
    }
    notaMp.textContent = notas.join(" ");
    notaMp.hidden = notas.length === 0;

    // Importes de un proyecto del modelo anterior: no se pisan y quedan a la vista como referencia.
    const notaAnterior = $("modeloAnteriorNota");
    const valorAnterior = c ? _num(c.valorTotal) : 0;
    if (valorAnterior && _num(c.abono) && valorAnterior !== _num(c.primerPago)) {
        notaAnterior.textContent = `Modelo anterior (solo lectura): valor total ${fmtMoney(valorAnterior)} · abonado ${fmtMoney(c.abono)}.`;
        notaAnterior.hidden = false;
    } else {
        notaAnterior.textContent = "";
        notaAnterior.hidden = true;
    }
}

document.getElementById("hablarleElDia").addEventListener("click", function () {
    try { this.showPicker(); } catch (e) {}
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("clientId").value;
    const actual = id ? clients.find(x => x.id === id) : null;
    const estadoCliente = document.getElementById("estadoCliente").value;
    const modalidad = document.getElementById("modalidadCliente").value;
    if (estadoCliente === "cliente" && !modalidad) {
        alert("Elegí la modalidad del cliente: plan anual, plan mensual o pago único de la web propia.");
        document.getElementById("modalidadCliente").focus();
        return;
    }
    const data = {
        nombre: document.getElementById("nombre").value.trim(),
        proyecto: document.getElementById("proyecto").value.trim(),
        telefono: document.getElementById("telefono").value.trim(),
        dominio: document.getElementById("dominioCliente").value.trim(),
        email: document.getElementById("emailCliente").value.trim(),
        notas: document.getElementById("notasCliente").value.trim(),
        fueraDeInversion: document.getElementById("fueraDeInversion").checked,
        estadoCliente,
        hablarleElDia: document.getElementById("hablarleElDia").value || "",
        // ── Plan y modalidad (15-sep-2026): se escriben solo los campos de la modalidad elegida ──
        planLabel: document.getElementById("planCliente").value,
        modalidad,
        tareas: { ...modalTareas },
        updatedAt: serverTimestamp()
    };
    // Cuándo pasó a Cliente: ordena la lista de Clientes (12-oct).
    if (estadoCliente === "cliente" && (!actual || getEstado(actual) !== "cliente")) data.clienteDesdeAt = serverTimestamp();
    if (_conSena(modalidad)) {
        /* Plan anual o web propia: el precio, lo cobrado y la fecha de la seña. La
           fecha se escribe solo si cambió; una seña recién cargada y sin fecha queda
           con la de hoy. El próximo cobro anual, solo si se tocó: si no, sigue
           saliendo de la entrega. */
        data.valorTotal = Number(document.getElementById("valorTotal").value) || 0;
        data.abono = Number(document.getElementById("abono").value) || 0;
        // Lo que cambió lo cobrado queda con fecha, para Inversión → Ingresos (4-oct).
        const antes = actual && _conSena(modalidadDe(actual)) ? _num(actual.abono) : 0;
        const diferencia = data.abono - antes;
        if (diferencia) {
            data.cobros = _cobrosRegistrados(actual, {
                at: new Date(), monto: diferencia,
                tipo: diferencia < 0 ? "ajuste" : antes ? "saldo" : "sena",
            });
        }
        const senaEl = document.getElementById("senaAt");
        const senaRegistrada = !!actual && _conSena(modalidadDe(actual)) && !!actual.senaAt;
        if (senaEl.value !== senaEl.dataset.original) data.senaAt = _fechaDeInput(senaEl.value);
        else if (data.abono && !senaEl.value && !senaRegistrada) data.senaAt = serverTimestamp();
        const renovacionEl = document.getElementById("renovacionAt");
        if (modalidad === "unico" && renovacionEl.value !== renovacionEl.dataset.original) data.renovacionAt = _fechaDeInput(renovacionEl.value);
    } else if (modalidad === "mensual") {
        // Servicio mensual. El primer pago solo está visible en los docs del modelo anterior.
        const primerPago = document.getElementById("primerPagoField").hidden
            ? 0
            : Number(document.getElementById("primerPago").value) || 0;
        data.primerPago = primerPago;
        data.montoMensual = Number(document.getElementById("montoMensual").value) || 0;
        data.estadoSuscripcion = document.getElementById("estadoSuscripcion").value || "pendiente";
        data.preapprovalId = document.getElementById("preapprovalId").value.trim();
        data.nombreMp = document.getElementById("nombreMp").value.replace(/\s+/g, " ").trim();
        // Las fechas se escriben solo si cambiaron: así no se pisa la hora exacta con
        // que se registró el primer pago al pasar a Cliente.
        const pagoEl = document.getElementById("primerPagoAt");
        const desdeEl = document.getElementById("suscripcionDesde");
        const primerPagoAt = _fechaDeInput(pagoEl.value);
        if (!id || pagoEl.value !== pagoEl.dataset.original) data.primerPagoAt = primerPagoAt;
        if (!id || desdeEl.value !== desdeEl.dataset.original) {
            data.suscripcionDesde = _fechaDeInput(desdeEl.value)
                || (primerPagoAt ? _sumarDias(primerPagoAt, diasHastaElPlanModal()) : null);
        }
        /* Campos viejos, por compatibilidad: en un cliente mensual `valorTotal` = primer
           pago y `abono` = lo cobrado de ese primer pago. Se siguen escribiendo mientras
           reflejen el primer pago, o cuando el doc pasa a Cliente ahora. Lo de un pago
           único no se pisa, salvo un precio que solo estaba cotizado (nada cobrado). */
        const pasaACliente = estadoCliente === "cliente" && (!actual || getEstado(actual) !== "cliente");
        const eraPagoUnico = !!actual && _conSena(modalidadDe(actual));
        const reflejaPrimerPago = campo => !actual || (eraPagoUnico
            ? _cotizacionSinCobro(actual)
            : pasaACliente || !_num(actual[campo]) || _num(actual[campo]) === _num(actual.primerPago));
        if (reflejaPrimerPago("valorTotal")) data.valorTotal = primerPago;
        if (reflejaPrimerPago("abono")) data.abono = primerPagoAt ? primerPago : 0;
        // Pasar a Cliente con el plan mensual = ya se suscribió (Pablo, 16-oct): el select se pone en activa al
        // elegir Cliente (listener de estadoCliente) y, si no se cargó la fecha, corre desde hoy.
        if (pasaACliente && data.estadoSuscripcion === "activa" && !_fechaDeInput(desdeEl.value) && !mantToDate(actual?.suscripcionDesde)) {
            data.suscripcionDesde = primerPagoAt ? _sumarDias(primerPagoAt, diasHastaElPlanModal()) : _fechaDeInput(mantDateKey(new Date()));
        }
        // Mismo pedido que en el selector de estado: el nombre en Mercado Pago para vincular la suscripción.
        if (pasaACliente && !data.preapprovalId) {
            const mp = await _preguntarSuscripcionMp({ ...(actual || {}), ...data }, data.montoMensual);
            if (mp.nombreMp) data.nombreMp = mp.nombreMp;
            if (mp.preapprovalId) { data.preapprovalId = mp.preapprovalId; data.pagaPorFuera = false; }
            if (mp.porFuera) { data.pagaPorFuera = true; if (!Number(actual?.diaCobro)) data.diaCobro = new Date().getDate(); }
        }
    }

    const saveBtn = document.getElementById("saveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Guardando...";

    try {
        let nuevoId = id;
        if (id) {
            await updateDoc(doc(db, "clientes", id), data);
        } else {
            const ref = await addDoc(collection(db, "clientes"), {
                ...data,
                createdAt: serverTimestamp(),
                createdBy: currentUser?.uid || null
            });
            nuevoId = ref.id;
        }
        if (estadoCliente === "cliente" && (!actual || getEstado(actual) !== "cliente")) {
            avisarCompraAMeta({ ...(actual || {}), ...data, id: nuevoId });
        }
        formDirty = false;
        closeModal();
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Guardar";
    }
});

// --- Propuestas ---
const propuestaModal     = document.getElementById("propuestaModal");
const propuestaModalBody = document.getElementById("propuestaModalBody");
const propuestaForm      = document.getElementById("propuestaForm");
const propuestaModalTitle = document.getElementById("propuestaModalTitle");
const searchPropuestasInput = document.getElementById("searchPropuestas");

let propuestaDirty = false;
function tryClosePropuestaModal() {
    if (propuestaDirty && !confirm("Tenés cambios sin guardar. ¿Salir de todos modos?")) return;
    propuestaDirty = false;
    propuestaModal.hidden = true;
}

document.getElementById("closePropuestaModalBtn").addEventListener("click", tryClosePropuestaModal);

// --- Modal de imágenes ---
const imagesModal = document.getElementById("imagesModal");
document.getElementById("closeImagesModalBtn").addEventListener("click", () => { imagesModal.hidden = true; });
imagesModal.addEventListener("click", (e) => { if (e.target === imagesModal) imagesModal.hidden = true; });

function openImagesModal(images) {
    const title = document.getElementById("imagesModalTitle");
    const body  = document.getElementById("imagesModalBody");
    title.textContent = `Imágenes del boceto (${images.length})`;
    body.innerHTML = `
        <p class="muted" style="font-size:12px;margin-bottom:16px">Hacé clic en una imagen para descargarla.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px">
            ${images.map((url, i) => `
                <div style="cursor:pointer;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03)" onclick="downloadImageFromUrl('${escapeHtml(url)}','imagen-${i+1}')">
                    <img src="${escapeHtml(url)}" alt="Imagen ${i+1}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">
                    <p style="font-size:11px;color:#60A5FA;text-align:center;margin:6px 0;font-weight:600">⬇ Descargar</p>
                </div>
            `).join('')}
        </div>
    `;
    imagesModal.hidden = false;
}
window.openImagesModal = openImagesModal;

async function downloadImageFromUrl(url, nombre) {
    try {
        const u = new URL(url);
        const filePath = u.pathname.replace(/^\//, '');
        const ext = filePath.includes('.') ? filePath.split('.').pop() : '';
        const nombreConExt = ext ? `${nombre}.${ext}` : nombre;
        await fetchProtectedFile(filePath, nombreConExt);
    } catch (err) {
        console.error(err);
        alert('No se pudo descargar la imagen.');
    }
}
window.downloadImageFromUrl = downloadImageFromUrl;
propuestaModal.addEventListener("click", (e) => { if (e.target === propuestaModal && !window.getSelection().toString().length) tryClosePropuestaModal(); });
searchPropuestasInput.addEventListener("input", renderPropuestas);

/* ── "Copiar carpetas": arma el prompt para crear, a mano o con un agente,
   una carpeta de imágenes por cada boceto que está visible en la lista
   (respeta la búsqueda y las fechas marcadas). Los nombres van slugificados
   con slugNegocio(), el mismo criterio que ya usa el link "Ver demo". */
document.getElementById("copyCarpetasBtn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    // Solo el nombre de carpeta: sin el modelo elegido pegado ni aparte, Pablo
    // no lo quiere en este texto (17-sep).
    const nombres = [...new Set(propuestasListaVisible
        .map(p => slugNegocio(getPropuestaNegocioFields(p).nombreNegocio))
        .filter(Boolean))];
    if (!nombres.length) {
        alert("Ningún boceto de la lista actual tiene nombre de negocio cargado.");
        return;
    }
    const texto = `Crea carpetas dentro de 'C:\\Users\\pablo\\OneDrive\\Escritorio\\Gokywebs\\Gokywebsweb\\demo', una por cada nombre de la lista, y agregale a cada una una subcarpeta 'images' adentro. En descargas hay zips con imagenes para cada una, cargalas y elimina los zips:\n\n${nombres.join("\n")}`;
    try {
        await writeTextToClipboard(texto);
        const prev = btn.textContent;
        btn.textContent = "✓ Copiado";
        setTimeout(() => { btn.textContent = prev; }, 1500);
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar el prompt.");
    }
});

function getPropuestaTipoWeb(p) {
    if (!p) return "";
    if (Object.prototype.hasOwnProperty.call(p, "tipo_web")) {
        return cleanFieldValue(p.tipo_web);
    }
    return cleanFieldValue(p.tipoDetectadoLabel || p.tipoDetectado || "");
}

/* Pablo, 5-oct: el tipo de web del prospecto se elige de un desplegable en vez
   de tipearlo. Son las etiquetas que manda el bot (wabot/textos.php) más
   noticias, que también tiene plan. Un tipo viejo escrito a mano que no está
   en la lista se muestra igual, como una opción más, para no perderlo. */
const TIPOS_WEB_PROSPECTO = ["Sitio profesional", "Ecommerce", "Plataforma de cursos", "Web inmobiliaria", "Web de noticias"];

function tipoWebOpcionesHTML(actual) {
    const valor = cleanFieldValue(actual || "");
    const opciones = [...TIPOS_WEB_PROSPECTO];
    if (valor && !opciones.includes(valor)) opciones.unshift(valor);
    return `<option value=""${valor ? "" : " selected"}>Elegí el tipo</option>`
        + opciones.map(o => `<option value="${escapeHtml(o)}"${o === valor ? " selected" : ""}>${escapeHtml(o)}</option>`).join("");
}

async function savePropuestaTipoWeb(input) {
    const id = input.dataset.propTypeId;
    const p = propuestas.find(x => x.id === id);
    if (!p) return;

    const original = input.dataset.original || "";
    const value = input.value.trim();
    input.value = value;
    if (value === original) return;

    const previousTipoWeb = p.tipo_web;
    const previousLabel = p.tipoDetectadoLabel;
    p.tipo_web = value;
    p.tipoDetectadoLabel = value;
    input.classList.add("saving");

    try {
        await updateDoc(doc(db, "propuestas", id), {
            tipo_web: value,
            tipoDetectadoLabel: value,
            updatedAt: serverTimestamp()
        });
        input.dataset.original = value;
        input.classList.remove("saving");
        input.classList.add("saved");
        setTimeout(() => input.classList.remove("saved"), 1000);
    } catch (err) {
        p.tipo_web = previousTipoWeb;
        p.tipoDetectadoLabel = previousLabel;
        input.value = original;
        input.classList.remove("saving");
        console.error(err);
        alert("No se pudo guardar el tipo de web.");
    }
}

/* Misma fuente de verdad que usa la columna "Fecha" de la tabla: si cambia acá,
   cambia en los dos lugares a la vez. Sin Timestamp (bocetos viejos, de antes
   de que existiera createdAt) se agrupa por el texto crudo de `fecha`, y sin
   ningún dato de fecha van todos juntos bajo "Sin fecha". */
// Los bocetos viejos que llegaron sin createdAt como Timestamp de Firestore
// igual guardan la hora adentro del string `fecha` ("18/8/2026, 09:05:00"),
// que es lo que ya se ve en el modal. Se rescata de ahí en vez de mostrarlos
// sin hora cuando el dato está ahí nomás, escrito distinto.
function horaDeFechaTexto(fecha) {
    const m = /,\s*(\d{1,2}):(\d{2})/.exec(fecha || "");
    return m ? m[1].padStart(2, "0") + ":" + m[2] : "";
}

function getPropuestaFechaInfo(p) {
    if (p.createdAt?.toDate) {
        const real = p.createdAt.toDate();
        const d = aAR(real);   // fecha y hora argentinas
        // Hora a mano, no toLocaleTimeString con hour12:false: algunos
        // motores devuelven "24:00" en vez de "00:00" a medianoche.
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        return {
            key: d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }),
            hora: hh + ":" + mm,
            sortMs: real.getTime(),
        };
    }
    if (p.fecha) return { key: p.fecha, hora: horaDeFechaTexto(p.fecha), sortMs: -Infinity };
    return { key: "Sin fecha", hora: "", sortMs: -Infinity };
}

/* La hora que eligió en el formulario para recibir la demo (29-oct, demoProgramadaAt;
   Pablo, 2-nov: verla en la lista). "Cualquier horario" no la deja: no se muestra nada.
   En ámbar si ya pasó y el boceto sigue acá (todavía no se presentó). */
function entregaPedidaHTML(p) {
    /* 4-nov: también la hora del turno automático (sin hora elegida), la misma que
       cuenta «Entregas por hora»; en gris para que se distinga de la que pidió él. */
    const e = horaEntregaDemo(p);
    const d = e?.d;
    if (!d) return "";
    if (!e.eligio) {
        const hoyA = aAR(new Date());
        const dd = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(hoyA.getFullYear(), hoyA.getMonth(), hoyA.getDate())) / 86400000);
        if (dd < -1) return "";
        const diaA = dd === 0 ? "hoy" : dd === 1 ? "mañana" : dd === -1 ? "ayer" : d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });
        return `<div style="margin-top:5px"><span class="prop-entrega-auto" title="No eligió hora en el formulario: sale con el turno automático (antes de las 11 → 14 h, de 11 a 15 → 18 h, desde las 15 → 14 h del día siguiente)">🕐 Sale ${escapeHtml(diaA)} ${String(d.getHours()).padStart(2, "0")}:00</span></div>`;
    }
    const hh = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const hoy = aAR(new Date());
    const dias = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 86400000);
    const dia = dias === 0 ? "hoy" : dias === 1 ? "mañana" : dias === -1 ? "ayer"
        : d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });
    const paso = d < aAR(new Date());
    const color = paso ? "#F59E0B" : "#60A5FA";
    return `<div style="margin-top:5px"><span style="background:${paso ? "rgba(245,158,11,.13)" : "rgba(96,165,250,.13)"};color:${color};border:1px solid ${color}66;border-radius:99px;padding:1px 8px;font-size:10px;font-weight:700;white-space:nowrap" title="Hora que eligió en el formulario para recibir la demo${paso ? " (ya pasó)" : ""}">🕐 Entrega ${escapeHtml(dia)} ${escapeHtml(hh)}</span></div>`;
}

/* ── Entregas por hora (4-nov): columna derecha de Bocetos ──
   La hora en que sale cada demo: la que eligió en el formulario
   (demoProgramadaAt) o, si no eligió, el turno de wabot/presentar.php
   (wabot_presentar_turno: antes de las 11 → 14 h, de 11 a 15 → 18 h, desde
   las 15 → 14 h del día siguiente). Las ya presentadas solas no cuentan. */
function horaEntregaDemo(p) {
    if (p.autoPresentada?.demo_ok) return null;
    // En hora argentina (aAR): el turno se cuenta como en presentar.php.
    const elegida = mantToDate(p.demoProgramadaAt);
    if (elegida) return { d: aAR(elegida), eligio: true };
    const creado = p.createdAt?.toDate ? aAR(p.createdAt.toDate()) : null;
    if (!creado) return null;
    const h = creado.getHours();
    const d = new Date(creado.getFullYear(), creado.getMonth(), creado.getDate() + (h >= 15 ? 1 : 0), h < 11 || h >= 15 ? 14 : 18, 0, 0, 0);
    return { d, eligio: false };
}
function _diaClave(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function claveHoraEntrega(p) {
    const e = horaEntregaDemo(p);
    return e ? _diaClave(e.d) + " " + String(e.d.getHours()).padStart(2, "0") : "";
}
let entregaHoraSel = "";   // "AAAA-MM-DD HH" marcada en la columna; filtra la lista

function renderEntregasPorHora() {
    const cont = document.getElementById("propEntregas");
    if (!cont) return;
    const ahora = aAR(new Date());
    const hoy0 = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const porClave = new Map();
    let atrasadas = 0;
    for (const p of propuestas) {
        const e = horaEntregaDemo(p);
        if (!e) continue;
        const clave = claveHoraEntrega(p);
        // Lo de días anteriores que sigue acá = atrasado (una semana para atrás, como presentar.php).
        if (e.d < hoy0) {
            if (ahora - e.d < 7 * 86400000) atrasadas++;
            continue;
        }
        const it = porClave.get(clave) || { n: 0, eligio: 0, nombres: [] };
        it.n++;
        if (e.eligio) it.eligio++;
        it.nombres.push(getPropuestaNegocioFields(p).nombreNegocio || p.rubro || "—");
        porClave.set(clave, it);
    }
    if (entregaHoraSel && !porClave.has(entregaHoraSel)) entregaHoraSel = "";

    // Hoy y mañana siempre, de 9 a 1 (el form deja elegir hasta la 1); más días solo si hay algo.
    // 0 y 1 h son de la noche de ese día: caen en la fecha siguiente.
    const HORAS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1];
    const fechaDeHora = (f, h) => h <= 1 ? new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1) : f;
    const claveDe = (f, h) => _diaClave(fechaDeHora(f, h)) + " " + String(h).padStart(2, "0");
    const dias = [0, 1];
    for (const clave of porClave.keys()) {
        const [a, m, d] = clave.slice(0, 10).split("-").map(Number);
        let dd = Math.round((new Date(a, m - 1, d) - hoy0) / 86400000);
        if (Number(clave.slice(11)) <= 1) dd--;   // la 1 de la mañana es de la noche anterior
        if (dd >= 0 && !dias.includes(dd)) dias.push(dd);
    }
    dias.sort((a, b) => a - b);
    const nombreDia = (dd, f) => dd === 0 ? "Hoy" : dd === 1 ? "Mañana"
        : f.toLocaleDateString("es-AR", { weekday: "long", day: "2-digit", month: "2-digit" });

    let html = `<div class="pe-cab"><strong>Entregas por hora</strong>${entregaHoraSel ? `<button type="button" class="btn-ghost pe-limpiar" data-pe-limpiar>Ver todas</button>` : ""}</div>`;
    if (atrasadas) html += `<div class="pe-atrasadas" title="Su hora de entrega ya pasó en días anteriores y siguen sin presentar">⚠ ${atrasadas} atrasada${atrasadas === 1 ? "" : "s"} de días anteriores</div>`;
    for (const dd of dias) {
        const f = new Date(hoy0.getFullYear(), hoy0.getMonth(), hoy0.getDate() + dd);
        const total = HORAS.reduce((s, h) => s + (porClave.get(claveDe(f, h))?.n || 0), 0);
        if (dd > 1 && !total) continue;
        html += `<div class="pe-dia"><div class="pe-dia-cab">${escapeHtml(nombreDia(dd, f))}<span>${total} demo${total === 1 ? "" : "s"}</span></div>`;
        for (const h of HORAS) {
            const fh = fechaDeHora(f, h);
            const clave = claveDe(f, h);
            const it = porClave.get(clave);
            const paso = new Date(fh.getFullYear(), fh.getMonth(), fh.getDate(), h + 1) <= ahora;
            const cls = ["pe-hora", it ? "con" : "", paso ? "paso" : "", entregaHoraSel === clave ? "sel" : ""].filter(Boolean).join(" ");
            const tit = it ? `${it.nombres.join(", ")}${it.eligio ? ` · ${it.eligio} eligió${it.eligio === 1 ? "" : "eron"} esta hora` : ""}` : "";
            html += `<button type="button" class="${cls}"${it ? ` data-pe-hora="${clave}"` : " disabled"} title="${escapeHtml(tit)}">
                <span class="pe-h">${String(h).padStart(2, "0")}:00</span>
                <span class="pe-n">${it ? `${it.n} demo${it.n === 1 ? "" : "s"}` : "—"}</span>
            </button>`;
        }
        html += `</div>`;
    }
    cont.innerHTML = html;
    cont.querySelectorAll("[data-pe-hora]").forEach(btn => btn.addEventListener("click", () => {
        entregaHoraSel = entregaHoraSel === btn.dataset.peHora ? "" : btn.dataset.peHora;
        renderPropuestas();
    }));
    cont.querySelector("[data-pe-limpiar]")?.addEventListener("click", () => { entregaHoraSel = ""; renderPropuestas(); });
}
// Que lo que ya pasó y Hoy/Mañana se acomoden solos con la pestaña abierta.
setInterval(() => { if (!document.getElementById("tabPropuestas")?.hidden) renderEntregasPorHora(); }, 5 * 60000);

// Fechas marcadas para filtrar Bocetos. Vive fuera de renderPropuestas() para
// no perderse en cada re-render (búsqueda, llegada de datos nuevos).
const fechasSeleccionadas = new Set();

// Bocetos marcados con la casilla para presentarlos todos juntos (28-oct).
// Igual que las fechas, sobrevive a los re-renders; los que ya no existen
// (presentados, borrados) se sueltan solos.
const propuestasSeleccionadas = new Set();

function actualizarSeleccionPropuestas() {
    for (const id of [...propuestasSeleccionadas]) {
        if (!propuestas.some(p => p.id === id)) propuestasSeleccionadas.delete(id);
    }
    const n = propuestasSeleccionadas.size;
    const btn = document.getElementById("presentarSeleccionadosBtn");
    if (btn && !btn.disabled) {
        btn.hidden = n === 0;
        btn.textContent = `Presentar seleccionados (${n})`;
    }
    const todos = document.getElementById("propSelTodos");
    if (todos) {
        const visibles = propuestasListaVisible;
        const marcados = visibles.filter(p => propuestasSeleccionadas.has(p.id)).length;
        todos.checked = visibles.length > 0 && marcados === visibles.length;
        todos.indeterminate = marcados > 0 && marcados < visibles.length;
    }
}

document.getElementById("propSelTodos")?.addEventListener("change", e => {
    // Marca o desmarca solo los que se ven (búsqueda + fechas marcadas).
    for (const p of propuestasListaVisible) {
        if (e.target.checked) propuestasSeleccionadas.add(p.id);
        else propuestasSeleccionadas.delete(p.id);
    }
    renderPropuestas();
});

function renderFechaChips() {
    const cont = document.getElementById("propFechaChips");
    if (!cont) return;

    const porFecha = new Map();
    for (const p of propuestas) {
        const { key, sortMs } = getPropuestaFechaInfo(p);
        const actual = porFecha.get(key);
        if (actual) actual.cuenta++;
        else porFecha.set(key, { cuenta: 1, sortMs });
    }

    // Una fecha marcada que ya no tiene ningún boceto (se borró el último, o
    // llegaron datos nuevos) deja de filtrar sola: no puede quedar un chip
    // fantasma activo escondiendo la lista entera.
    for (const key of [...fechasSeleccionadas]) {
        if (!porFecha.has(key)) fechasSeleccionadas.delete(key);
    }

    const fechas = [...porFecha.entries()].sort((a, b) => b[1].sortMs - a[1].sortMs);

    cont.innerHTML = fechas.map(([key, info]) => `
        <button type="button" class="fecha-chip${fechasSeleccionadas.has(key) ? ' active' : ''}" data-fecha-chip="${escapeHtml(key)}">
            ${escapeHtml(key)} <span class="seg-chip-count">${info.cuenta}</span>
        </button>
    `).join("");

    cont.querySelectorAll("[data-fecha-chip]").forEach(btn => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.fechaChip;
            if (fechasSeleccionadas.has(key)) fechasSeleccionadas.delete(key);
            else fechasSeleccionadas.add(key);
            renderFechaChips();
            renderPropuestas();
        });
    });
}

function renderPropuestas() {
    const tbody = document.getElementById("propuestasTbody");
    const term  = searchPropuestasInput.value.trim().toLowerCase();
    const termPhone = cleanArgPhone(term);
    let baseList = fechasSeleccionadas.size
        ? propuestas.filter(p => fechasSeleccionadas.has(getPropuestaFechaInfo(p).key))
        : propuestas;
    if (entregaHoraSel) baseList = baseList.filter(p => claveHoraEntrega(p) === entregaHoraSel);
    const list  = term
        ? baseList.filter(p =>
            (p.nombre_negocio      || "").toLowerCase().includes(term) ||
            (p.negocio_rubro       || "").toLowerCase().includes(term) ||
            (p.rubro               || "").toLowerCase().includes(term) ||
            (p.email               || "").toLowerCase().includes(term) ||
            (p.tipo_web            || "").toLowerCase().includes(term) ||
            (p.tipoDetectado       || "").toLowerCase().includes(term) ||
            (p.tipoDetectadoLabel  || "").toLowerCase().includes(term) ||
            (p.objetivo_web        || "").toLowerCase().includes(term) ||
            // Lo del formulario ya no se repite en objetivo_web (27-sep): se busca en su campo.
            getPropuestaObjetivosTexto(p).toLowerCase().includes(term) ||
            (p.estilo_pagina       || "").toLowerCase().includes(term) ||
            (p.incluir_si_o_si     || "").toLowerCase().includes(term) ||
            (p.adicionales_texto   || "").toLowerCase().includes(term) ||
            (p.productos_servicios || "").toLowerCase().includes(term) ||
            (p.secciones_web       || "").toLowerCase().includes(term) ||
            (p.seccion_otra        || "").toLowerCase().includes(term) ||
            (p.referencias         || "").toLowerCase().includes(term) ||
            (p.contacto_nombre     || "").toLowerCase().includes(term) ||
            (p.contacto_cel        || "").toLowerCase().includes(term) ||
            (p.telefono            || "").toLowerCase().includes(term) ||
            (termPhone && cleanArgPhone(p.telefono || p.contacto_cel).includes(termPhone)))
        : baseList;

    // La usa el botón "Copiar carpetas": arma la lista sobre lo que está
    // filtrado ahora mismo (búsqueda + fechas marcadas), no sobre todos los
    // bocetos que existen.
    propuestasListaVisible = list;

    if (list.length === 0) {
        const motivo = fechasSeleccionadas.size && term ? " para esa búsqueda en las fechas marcadas"
            : entregaHoraSel ? " para esa hora de entrega"
            : fechasSeleccionadas.size ? " en las fechas marcadas"
            : term ? " para esa búsqueda"
            : " recibidas aún";
        tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No hay prospectos${motivo}.</td></tr>`;
        actualizarSeleccionPropuestas();
        renderEntregasPorHora();
        return;
    }

    tbody.innerHTML = list.map(p => {
        // Solo la hora en que completó el formulario (createdAt). La del primer
        // mensaje de la charla (💬) se sacó el 9-oct a pedido de Pablo.
        const { key: fecha, hora } = getPropuestaFechaInfo(p);
        const coloresTexto = p.colores || p.colores_extra || "";
        const nombreNegocio = getPropuestaNegocioFields(p).nombreNegocio;
        const aviso = estadoAvisoBoceto(p);
        return `
            <tr class="client-row${propuestasSeleccionadas.has(p.id) ? " prop-seleccionado" : ""}" data-row-prop-id="${p.id}" style="cursor:pointer">
                <td class="prop-col-sel"><input type="checkbox" data-prop-sel="${p.id}"${propuestasSeleccionadas.has(p.id) ? " checked" : ""} aria-label="Marcar ${escapeHtml(nombreNegocio || "este prospecto")} para presentar"></td>
                <td>
                    ${aviso?.vencido ? `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-right:6px" title="No contestó el aviso de la mañana: pasaron más de 24hs"></span>` : ""}
                    ${escapeHtml(fecha)}
                    ${hora ? `<div class="muted" style="font-size:11px;margin-top:2px">${escapeHtml(hora)}</div>` : ""}
                    ${entregaPedidaHTML(p)}
                </td>
                <td class="prop-col-marca">
                    ${nombreNegocio
                        ? `<button type="button" class="business-name-copy line-clamp-2" data-business-copy="${escapeHtml(nombreNegocio)}" title="Copiar en minúsculas y sin espacios">${escapeHtml(nombreNegocio)}</button>`
                        : `<strong>—</strong>`}
                    ${instagramUsuario(p.instagram)
                        ? `<div style="margin-top:5px">${instagramLinkHTML(p.instagram)}</div>`
                        : ""}
                    ${/* 4-nov: «Demo / boceto» (salía solo sin Instagram) y después «Eligió avanzar» se sacaron
                         de la fila a pedido de Pablo. */ ""}
                    ${(p.demoSlug || slugNegocio(nombreNegocio))
                        ? `<a href="https://gokywebs.com/demo/${encodeURIComponent((p.demoSlug || slugNegocio(nombreNegocio)))}/" target="_blank" rel="noopener noreferrer" class="btn-ghost btn-xs btn-link js-demo-fondo" style="margin-top:4px" title="Abrir gokywebs.com/demo/${escapeHtml((p.demoSlug || slugNegocio(nombreNegocio)))}/ en otra pestaña">Ver demo ↗</a>`
                        : ""}
                    ${_selectorAutorDemo(p)}
                    ${p.confirmoMuestra === false
                        ? `<div style="margin-top:5px"><span style="background:rgba(245,158,11,.13);color:#F59E0B;border:1px solid rgba(245,158,11,.4);border-radius:99px;padding:1px 8px;font-size:10px;font-weight:700;white-space:nowrap" title="Vio el precio pero no confirmó — priorizá los verdes">Solo vio precio</span></div>`
                        : ""}
                    ${Number(p.imagenes_recibidas || 0) > 0
                        ? `<div style="margin-top:5px"><span class="muted" style="font-size:11px" title="Cantidad de imágenes que mandó por WhatsApp/Instagram">📷 ${Number(p.imagenes_recibidas)}</span></div>`
                        : ""}
                </td>
                <td class="prop-col-contacto">
                    <div>${escapeHtml(p.nombre || p.contacto_nombre || "—")}</div>
                    ${(p.telefono || p.contacto_cel) ? `<span class="phone-copy" data-phone-copy="${escapeHtml(p.telefono || p.contacto_cel)}" title="Copiar número" style="cursor:pointer;font-size:12px;display:block">${escapeHtml(p.telefono || p.contacto_cel)}</span>` : ""}
                    ${(p.telefono || p.contacto_cel) ? `<button type="button" class="btn-ghost btn-xs" data-chat-tel="${escapeHtml(p.telefono || p.contacto_cel)}" style="margin-top:4px" title="Abrir la conversación de WhatsApp/Instagram de este número sin salir de Prospectos">Ver chat</button>` : ""}
                    ${p.email ? `<div class="muted prop-contact-email" title="${escapeHtml(p.email)}">${escapeHtml(p.email)}</div>` : ""}
                </td>
                <td class="prop-col-colores">${escapeHtml(coloresTexto || "—")}</td>
                <td class="center">
                    ${p.logoUrl
                        ? `<button type="button" onclick="downloadImagenesCliente('${escapeHtml(p.logoUrl)}','${escapeHtml(slugNegocio(nombreNegocio) || '')}')" class="btn-ghost" style="font-size:12px;padding:4px 8px" title="Descargar todas las imágenes que mandó el cliente${Number(p.imagenes_recibidas || 0) > 1 ? ` (${Number(p.imagenes_recibidas)})` : ''}">Imágenes${Number(p.imagenes_recibidas || 0) > 1 ? ` (${Number(p.imagenes_recibidas)})` : ''}</button>`
                        : (p.imagenesIa ? "" : `<span class="muted" style="font-size:12px">—</span>`)}
                    ${p.imagenesIa
                        ? `<button type="button" onclick="downloadImagenesIa('${escapeHtml(p.id)}','${escapeHtml(p.imagenesIa.nombre || '')}')" class="btn-ghost" style="font-size:12px;padding:4px 8px;margin-top:4px" title="Las imágenes y el mock up que armó ChatGPT (Copiar 10)">Zip IA</button>`
                        : ""}
                </td>
                <td class="notes-col">
                    <div class="notes-cell" data-note-id="${p.id}">
                        <span class="notes-label${p.notas ? ' has-note' : ''}">${escapeHtml(p.notas || 'Agregar nota…')}</span>
                        <textarea class="notes-input" maxlength="2000" rows="2" data-original="${escapeHtml(p.notas || '')}">${escapeHtml(p.notas || '')}</textarea>
                    </div>
                </td>
                <td class="actions-col">
                    <button class="btn-ghost" data-prop-copy="${p.id}" style="font-size:13px">Copiar</button>
                    <button class="btn-ghost btn-image-prompt${p.imgLanCopiado ? ' active' : ''}" data-prop-img="${p.id}" style="font-size:13px" title="Copiar el pedido de 10 imágenes: 9 de contenido (1 en 9:16, 1 en 16:9 y 7 en 1:1) y un mock up de la web de 720 x 480 con esas imágenes, con la info de este boceto">Copiar 10</button>
                    <button class="btn-toggle-prop${p.bocetoHecho ? ' active' : ''}" data-prop-boceto="${p.id}" style="font-size:13px">Boceto hecho</button>
                    <button class="btn-presentada-prop" data-prop-presentada="${p.id}" style="font-size:13px">Presentar</button>
                    ${p.autoPresentada && !p.autoPresentada.demo_ok ? `<span class="prop-auto-falla" title="${escapeHtml(motivoAutoPresentada(p.autoPresentada))}">No salió sola</span>` : ""}
                    <button class="icon-btn" data-agenda-nombre="${escapeHtml(p.nombre || p.contacto_nombre || '')}" data-agenda-proyecto="${escapeHtml(p.nombre_negocio || p.rubro || '')}" title="Agregar al calendario">📅</button>
                    <button class="icon-btn delete" data-prop-del="${p.id}" title="Eliminar">🗑</button>
                </td>
            </tr>
        `;
    }).join("");

    renderEntregasPorHora();

    tbody.querySelectorAll("[data-row-prop-id]").forEach(row => {
        row.addEventListener("click", (e) => {
            if (e.target.closest("a, button, input, textarea, .actions-col, .notes-col, .phone-copy, .prop-col-sel")) return;
            if (window.getSelection().toString().length > 0) return;
            openPropuestaModal(row.dataset.rowPropId);
        });
    });
    tbody.querySelectorAll("[data-prop-copy]").forEach(btn => {
        btn.addEventListener("click", () => copyPropuesta(btn.dataset.propCopy, btn));
    });
    tbody.querySelectorAll("[data-prop-img]").forEach(btn => {
        btn.addEventListener("click", () => copyPropuestaImagePrompt(btn.dataset.propImg, btn));
    });
    tbody.querySelectorAll("[data-prop-por]").forEach(sel => {
        sel.addEventListener("pointerdown", (e) => e.stopPropagation());
        sel.addEventListener("click", (e) => e.stopPropagation());
        sel.addEventListener("change", async () => {
            try {
                await updateDoc(doc(db, "propuestas", sel.dataset.propPor), { demoPor: sel.value, updatedAt: serverTimestamp() });
            } catch (err) {
                console.error(err);
                alert("No se pudo guardar quién hizo la demo: " + err.message);
            }
        });
    });
    tbody.querySelectorAll("[data-prop-type-id]").forEach(input => {
        input.addEventListener("pointerdown", (e) => e.stopPropagation());
        input.addEventListener("click", (e) => e.stopPropagation());
        // Desplegable: se guarda apenas se elige otro tipo.
        input.addEventListener("change", () => savePropuestaTipoWeb(input));
    });
    const lastBocetoPhone = localStorage.getItem("gkyLastBocetoPhone") || "";
    tbody.querySelectorAll("[data-phone-copy]").forEach(el => {
        if (lastBocetoPhone && cleanArgPhone(el.dataset.phoneCopy) === lastBocetoPhone) {
            el.classList.add("last-copied");
        }
        el.addEventListener("click", async () => {
            const phone = cleanArgPhone(el.dataset.phoneCopy);
            try {
                await writeTextToClipboard(phone);
                localStorage.setItem("gkyLastBocetoPhone", phone);
                tbody.querySelectorAll(".phone-copy.last-copied").forEach(item => item.classList.remove("last-copied"));
                el.classList.add("last-copied");
                const prev = el.textContent;
                el.textContent = "✓ Copiado";
                setTimeout(() => { el.textContent = prev; }, 1500);
            } catch (err) {
                console.error(err);
                alert("No se pudo copiar el número.");
            }
        });
    });
    tbody.querySelectorAll("[data-chat-tel]").forEach(btn => {
        btn.addEventListener("click", () => abrirChatModal(btn.dataset.chatTel));
    });
    tbody.querySelectorAll("[data-business-copy]").forEach(el => {
        el.addEventListener("click", async () => {
            const value = (el.dataset.businessCopy || "").toLocaleLowerCase("es-AR").replace(/\s+/g, "");
            if (!value) return;
            try {
                await writeTextToClipboard(value);
                const previous = el.textContent;
                el.textContent = "✓ Copiado";
                setTimeout(() => { el.textContent = previous; }, 1400);
            } catch (err) {
                console.error(err);
                alert("No se pudo copiar el nombre del negocio.");
            }
        });
    });
    tbody.querySelectorAll("[data-prop-boceto]").forEach(btn => {
        btn.addEventListener("click", () => togglePropuestaFlag(btn.dataset.propBoceto, "bocetoHecho", btn));
    });
    tbody.querySelectorAll("[data-prop-presentada]").forEach(btn => {
        btn.addEventListener("click", () => presentarPropuesta(btn.dataset.propPresentada));
    });
    tbody.querySelectorAll("[data-prop-sel]").forEach(box => {
        box.addEventListener("change", () => {
            if (box.checked) propuestasSeleccionadas.add(box.dataset.propSel);
            else propuestasSeleccionadas.delete(box.dataset.propSel);
            box.closest("tr").classList.toggle("prop-seleccionado", box.checked);
            actualizarSeleccionPropuestas();
        });
    });
    actualizarSeleccionPropuestas();
    tbody.querySelectorAll("[data-prop-del]").forEach(btn => {
        btn.addEventListener("click", () => removePropuesta(btn.dataset.propDel));
    });
    tbody.querySelectorAll("[data-agenda-nombre]").forEach(b =>
        b.addEventListener("click", () => openAddTareaModal(null, `${b.dataset.agendaNombre}${b.dataset.agendaProyecto ? ' · ' + b.dataset.agendaProyecto : ''}`)));
    tbody.querySelectorAll(".notes-cell").forEach(cell => {
        const label = cell.querySelector(".notes-label");
        const textarea = cell.querySelector(".notes-input");
        label.addEventListener("click", () => {
            cell.classList.add("editing");
            textarea.focus();
        });
        textarea.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                textarea.value = textarea.dataset.original;
                cell.classList.remove("editing");
            }
        });
        textarea.addEventListener("blur", async () => {
            const val = textarea.value.trim();
            cell.classList.remove("editing");
            label.textContent = val || "Agregar nota…";
            label.className = "notes-label" + (val ? " has-note" : "");
            textarea.dataset.original = val;
            const p = propuestas.find(x => x.id === cell.dataset.noteId);
            if (p) p.notas = val;
            await updateField(cell.dataset.noteId, "notas", val, "propuestas");
        });
    });
}

function getPropuestaNegocioFields(p = {}) {
    let nombreNegocio = cleanFieldValue(p.nombre_negocio || "");
    let rubro = cleanFieldValue(p.rubro || "");
    const combinado = cleanFieldValue(p.negocio_rubro || "");

    // Los registros viejos podían guardar "Marca — rubro" en los tres campos.
    const fuenteLegacy = combinado || (nombreNegocio === rubro ? nombreNegocio : "");
    const partes = fuenteLegacy.split(/\s+[—–|]\s+/).map(v => v.trim()).filter(Boolean);
    if (partes.length >= 2) {
        if (!nombreNegocio || nombreNegocio === rubro || nombreNegocio === combinado) {
            nombreNegocio = partes.shift();
        }
        if (!rubro || rubro === nombreNegocio || rubro === combinado || rubro === fuenteLegacy) {
            rubro = partes.join(" — ");
        }
    } else {
        if (!nombreNegocio && combinado) nombreNegocio = combinado;
        if (nombreNegocio && rubro === nombreNegocio) rubro = "";
    }

    return { nombreNegocio, rubro };
}

// Desde el 29-jul-2026 el form ya no pregunta "rubro", "productos" y
// "objetivo de la web" por separado: es un único campo de texto libre que se
// sigue guardando en `rubro`. Para bocetos viejos (o creados a mano desde
// "Nuevo boceto", que reutiliza productos_servicios con otro sentido —
// cantidad de productos, no descripción) esta función junta todo lo que haya
// en los tres campos para no perder información al mostrarlo.
function getPropuestaSobreNegocio(p = {}) {
    const { rubro } = getPropuestaNegocioFields(p);
    const partes = [
        rubro,
        cleanFieldValue(p.productos_servicios || p.productosServicios || ""),
        cleanFieldValue(p.objetivo_web || p.objetivoWeb || ""),
    ].filter(Boolean);
    // Evita repetir el mismo texto si algún registro viejo lo duplicó en más de un campo.
    return [...new Set(partes)].join(" · ");
}

function openPropuestaModal(id) {
    const p = propuestas.find(x => x.id === id);
    if (!p) return;
    const negocioFields = getPropuestaNegocioFields(p);
    propuestaModalTitle.textContent = negocioFields.nombreNegocio || "Propuesta";

    const cuantasImgs = Number(p.imagenes_recibidas || 0);
    const logoRow = p.logoUrl
        ? `<div class="prop-row"><span class="prop-label">Imágenes</span><span><button onclick="downloadImagenesCliente('${escapeHtml(p.logoUrl)}','${escapeHtml(slugNegocio(negocioFields.nombreNegocio) || '')}')" style="background:none;border:none;cursor:pointer;color:var(--accent-green);font-weight:600;padding:0">⬇ Descargar ${cuantasImgs > 1 ? `las ${cuantasImgs} imágenes` : 'la imagen'}</button> <span class="muted" style="font-size:11px">(${cuantasImgs > 1 ? 'en un zip, el logo primero' : escapeHtml(p.logoNombre || '')})</span></span></div>`
        : `<div class="prop-row"><span class="prop-label">Imágenes</span><span class="muted">No mandó ninguna</span></div>`;
    // El zip que armó ChatGPT con «Copiar 10» (29-oct), si la PC ya lo subió.
    const iaRow = p.imagenesIa
        ? `<div class="prop-row"><span class="prop-label">Imágenes IA</span><span><button onclick="downloadImagenesIa('${escapeHtml(p.id)}','${escapeHtml(p.imagenesIa.nombre || '')}')" style="background:none;border:none;cursor:pointer;color:var(--accent-green);font-weight:600;padding:0">⬇ Descargar el zip de ChatGPT</button> <span class="muted" style="font-size:11px">(${escapeHtml(p.imagenesIa.nombre || '')})</span></span></div>`
        : "";

    const objetivosTexto = getPropuestaObjetivosTexto(p);
    const adicionalesTexto = cleanFieldValue(p.adicionales_texto);

    // Dos modalidades (15-sep-2026): la calculadora, el alta manual y el bot escriben
    // precioUnico / sena / mensualidad / modalidad; los bocetos viejos del bot, solo el tipo.
    const linkedLead = p.presupuestoId ? leads.find(l => l.id === p.presupuestoId) : null;
    const plan = planDe(p, linkedLead);

    /* La calculadora de /presupuesto/ (origen:'presupuesto-modal') nunca pregunta
       ciudad, cantidad de cursos, fondos ni tipografías — a diferencia de /form/
       y del alta manual "+ Nuevo boceto", que sí los usan. Para no mostrar 4
       campos vacíos en cada boceto nuevo del calculador, se ocultan SOLO cuando
       el origen es la calculadora Y encima están vacíos (si alguna vez llegan a
       tener un valor cargado, igual se muestran — nunca se pisa un dato real). */
    const esPresupuestoModal = p.origen === "presupuesto-modal";
    const ciudadZona   = cleanFieldValue(p.ciudad_zona);
    const cantCursos   = cleanFieldValue(p.cant_cursos);
    const colorFondos  = cleanFieldValue(p.color_fondos);
    const tipografias  = cleanFieldValue(p.tipografias);
    // Paso 2 del formulario: solo los trae el que lo completó (incluir es opcional).
    const estiloPagina = cleanFieldValue(p.estilo_pagina);
    const incluirSiOSi = cleanFieldValue(p.incluir_si_o_si);
    const showCiudad    = !esPresupuestoModal || ciudadZona;
    const showCantCursos = !esPresupuestoModal || cantCursos;
    const showFondos      = !esPresupuestoModal || colorFondos;
    const showTipografias = !esPresupuestoModal || tipografias;

    propuestaModalBody.innerHTML = `
        <label for="propNombreNegocio">Nombre del negocio / marca</label>
        <input type="text" id="propNombreNegocio" maxlength="160" value="${escapeHtml(negocioFields.nombreNegocio)}">

        <label for="propRubro">Sobre el negocio y qué quiere lograr con la web</label>
        <textarea id="propRubro" rows="4" maxlength="2000" style="resize:vertical">${escapeHtml(getPropuestaSobreNegocio(p))}</textarea>

        <label for="propAdicionales">Adicionales elegidos</label>
        <textarea id="propAdicionales" rows="2" maxlength="2000">${escapeHtml(adicionalesTexto)}</textarea>

        <label for="propTelefono">Teléfono / WhatsApp</label>
        <input type="text" id="propTelefono" maxlength="40" value="${escapeHtml(p.telefono || p.contacto_cel || "")}">

        ${showCiudad ? `
        <label for="propCiudadZona">Ciudad / zona</label>
        <input type="text" id="propCiudadZona" maxlength="120" value="${escapeHtml(ciudadZona)}">
        ` : ""}

        <label for="propTipoDetectado">Tipo de web detectado</label>
        <select id="propTipoDetectado">${tipoWebOpcionesHTML(getPropuestaTipoWeb(p))}</select>

        ${instagramUsuario(p.instagram) ? `<div class="prop-row"><span class="prop-label">Instagram</span><span>${instagramLinkHTML(p.instagram)}</span></div>` : ""}

        <label for="propObjetivos">Objetivos de la web</label>
        <textarea id="propObjetivos" rows="2" maxlength="2000">${escapeHtml(objetivosTexto)}</textarea>

        ${estiloPagina ? `
        <label for="propEstiloPagina">Estilo de página</label>
        <input type="text" id="propEstiloPagina" maxlength="60" value="${escapeHtml(estiloPagina)}">
        ` : ""}

        ${incluirSiOSi ? `
        <label for="propIncluirSiOSi">Incluir sí o sí</label>
        <textarea id="propIncluirSiOSi" rows="2" maxlength="2000">${escapeHtml(incluirSiOSi)}</textarea>
        ` : ""}

        ${showCantCursos ? `
        <label for="propCantCursos">Cantidad de cursos (e-learning)</label>
        <input type="text" id="propCantCursos" maxlength="40" value="${escapeHtml(cantCursos)}">
        ` : ""}

        ${showFondos ? `
        <label for="propColorFondos">Fondos</label>
        <input type="text" id="propColorFondos" maxlength="120" value="${escapeHtml(colorFondos)}">
        ` : ""}

        <label for="propColorPrincipal">Color principal</label>
        <input type="text" id="propColorPrincipal" maxlength="120" value="${escapeHtml(cleanFieldValue(p.color_principal))}">

        <label for="propColorSecundario">Color secundario</label>
        <input type="text" id="propColorSecundario" maxlength="120" value="${escapeHtml(cleanFieldValue(p.color_secundario))}">

        ${showTipografias ? `
        <label for="propTipografias">Tipografías</label>
        <input type="text" id="propTipografias" maxlength="120" value="${escapeHtml(tipografias)}">
        ` : ""}

        <label for="propNotas">Notas internas</label>
        <textarea id="propNotas" rows="3" maxlength="2000" placeholder="Notas internas (no visibles para el cliente)">${escapeHtml(p.notas || "")}</textarea>

        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#60A5FA;margin-bottom:8px">💰 Presupuesto</div>
        ${_planRowsHTML(plan)}
        ${cleanFieldValue(p.presupuesto_cotizado) ? `<div class="prop-row"><span class="prop-label">Cotizado por el bot</span><span>${escapeHtml(cleanFieldValue(p.presupuesto_cotizado))}</span></div>` : ""}
        ${p.catalogQty ? `<div class="prop-row"><span class="prop-label">Catálogo</span><span>${escapeHtml(PRESUPUESTO_CATALOGO_QTY_LABELS[p.catalogQty] || p.catalogQty)}</span></div>` : ""}
        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        ${logoRow}
        ${iaRow}
        <div class="prop-row muted" style="font-size:12px"><span class="prop-label">Fecha</span><span>${escapeHtml(p.fecha || "—")}</span></div>
    `;
    propuestaForm.dataset.propId = p.id;
    propuestaForm.dataset.copyObjectives = getPropuestaObjetivosTexto(p);
    propuestaDirty = false;
    propuestaModal.hidden = false;
    setTimeout(() => {
        propuestaForm.querySelectorAll("input, select, textarea").forEach(el => {
            el.addEventListener("input", () => { propuestaDirty = true; }, { once: false });
        });
    }, 0);
}

document.getElementById("cancelPropuestaBtn").addEventListener("click", tryClosePropuestaModal);

propuestaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = propuestaForm.dataset.propId;
    if (!id) return;

    const nombreNegocio = getInputValue("propNombreNegocio");
    const rubro = getInputValue("propRubro");
    const colorFondos = getInputValue("propColorFondos");
    const colorPrincipal = getInputValue("propColorPrincipal");
    const colorSecundario = getInputValue("propColorSecundario");
    const tipoWeb = getInputValue("propTipoDetectado");
    const colores = [
        colorFondos ? `Fondos: ${colorFondos}` : "",
        colorPrincipal ? `Color principal: ${colorPrincipal}` : "",
        colorSecundario ? `Color secundario: ${colorSecundario}` : "",
    ].filter(Boolean).join(" · ");

    const data = {
        telefono:            document.getElementById("propTelefono").value.trim(),
        nombre_negocio:      nombreNegocio,
        rubro,
        negocio_rubro:       [nombreNegocio, rubro].filter(Boolean).join(" — "),
        adicionales_texto:   getInputValue("propAdicionales"),
        tipo_web:            tipoWeb,
        tipoDetectadoLabel:  tipoWeb,
        tipoDetectado:       tipoWeb,
        objetivos:           document.getElementById("propObjetivos").value.trim(),
        colores,
        color_fondos:        colorFondos,
        color_principal:     colorPrincipal,
        color_secundario:    colorSecundario,
        notas:               document.getElementById("propNotas").value.trim(),
        updatedAt:           serverTimestamp()
    };
    // Ciudad/zona, cantidad de cursos y tipografías se ocultan en el modal para
    // los bocetos de la calculadora cuando están vacíos (ver openPropuestaModal)
    // — si el input no está en el DOM, no se toca ese campo al guardar (nunca
    // se lo pisa con "").
    if (document.getElementById("propCiudadZona"))  data.ciudad_zona = getInputValue("propCiudadZona");
    if (document.getElementById("propCantCursos"))  data.cant_cursos = getInputValue("propCantCursos");
    if (document.getElementById("propTipografias")) data.tipografias = getInputValue("propTipografias");
    // Estilo e "incluir sí o sí" solo se muestran si el formulario los trajo: igual criterio.
    if (document.getElementById("propEstiloPagina")) data.estilo_pagina = getInputValue("propEstiloPagina");
    if (document.getElementById("propIncluirSiOSi")) data.incluir_si_o_si = getInputValue("propIncluirSiOSi");

    /* El textarea "Sobre el negocio" se llena con getPropuestaSobreNegocio(), que
       FUSIONA rubro + productos_servicios + objetivo_web. Al guardar, ese texto
       combinado vuelve entero a `rubro`; si las otras dos fuentes quedan con su
       copia, la próxima apertura las vuelve a concatenar y el texto se duplica
       en CADA guardado (el Set solo deduplica strings idénticos, no fragmentos).
       Se vacían solo cuando su contenido ya quedó dentro de lo que se guarda,
       así nunca se pierde texto. */
    const original = propuestas.find(x => x.id === id) || {};
    const yaFusionado = (valor) => {
        const v = cleanFieldValue(valor || "");
        return v && rubro.includes(v);
    };
    if (yaFusionado(original.objetivo_web || original.objetivoWeb)) data.objetivo_web = "";
    if (yaFusionado(original.productos_servicios || original.productosServicios)) data.productos_servicios = "";

    const saveBtn = document.getElementById("savePropuestaBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Guardando...";

    try {
        await updateDoc(doc(db, "propuestas", id), data);
        propuestaDirty = false;
        propuestaModal.hidden = true;
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Guardar cambios";
    }
});

function getPropuestaObjetivosTexto(p) {
    if (!p) return "";
    if (p.objetivos_texto) return cleanFieldValue(p.objetivos_texto);
    if (Array.isArray(p.objetivos) && p.objetivos.length) return formatObjetivosValue(p.objetivos);
    if (p.objetivos && typeof p.objetivos === "string") return cleanFieldValue(p.objetivos);
    if (Array.isArray(p.objectives) && p.objectives.length) return formatObjetivosValue(p.objectives);
    if (p.objectives && typeof p.objectives === "string") return cleanFieldValue(p.objectives);
    const linkedLead = p.presupuestoId ? leads.find(l => l.id === p.presupuestoId) : null;
    if (Array.isArray(linkedLead?.objectives) && linkedLead.objectives.length) return formatObjetivosValue(linkedLead.objectives);
    if (linkedLead?.objectives && typeof linkedLead.objectives === "string") return cleanFieldValue(linkedLead.objectives);
    return "";
}

function getInputValue(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : "";
}

const SLUG_ACENTOS = { "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ñ": "n", "ü": "u" };
function slugNegocio(nombre) {
    return String(nombre || "")
        .toLowerCase()
        .replace(/[áéíóúñü]/g, c => SLUG_ACENTOS[c] || c)
        .replace(/[^a-z0-9]/g, "");
}

/* Limpia solamente el texto que arma "Copiar"; chat_completo en Firestore no se
   toca. Se sacan dos bloques automáticos que no aportan al brief de diseño:
   - la invitación repetida a completar /form/;
   - la bajada comercial con los planes (plan anual y mensual; antes, pago único
     y suscripción).
   Si la cotización venía después de una descripción útil ("Lo mejor para..."), se
   conserva esa primera parte y se elimina desde el comienzo de los planes. */
function limpiarChatBoilerplate(chat) {
    if (!chat) return chat;
    const mensajes = chat.split(/(?=^\d{2}\/\d{2} \d{2}:\d{2} (?:Cliente|Bot|Vos): )/m);
    return mensajes
        .map(m => {
            const botMatch = m.match(/^(\d{2}\/\d{2} \d{2}:\d{2} Bot: )([\s\S]*)$/);
            if (!botMatch) return m;

            const [, encabezado, cuerpoOriginal] = botMatch;
            if (/gokywebs\.com\/form/i.test(cuerpoOriginal)) return "";

            const inicioPlanes = cuerpoOriginal.search(
                /(?:Ten[eé]s dos opciones para contratar el servicio|Lo pod[eé]s contratar de dos formas|Pod[eé]s contratarla de dos maneras|Pod[eé]s elegir entre dos planes|Tenemos distintas modalidades de pago)\s*[:,]?/i
            );
            if (inicioPlanes >= 0) {
                const descripcion = cuerpoOriginal.slice(0, inicioPlanes).trim();
                return descripcion ? `${encabezado}${descripcion}\n` : "";
            }

            const esCotizacion = /pago\s+[uú]nico|plan\s+anual/i.test(cuerpoOriginal)
                && /(?:suscripci[oó]n\s+mensual|plan\s+mensual|mensualidad|por\s+mes)/i.test(cuerpoOriginal);
            if (esCotizacion || /gokywebs\.com\/presupuestos\//i.test(cuerpoOriginal)) return "";

            return m;
        })
        .join("")
        .trim();
}

function getPropuestaCopyText(p, { conInstruccionesDemo = false } = {}) {
    const objetivosTexto = getPropuestaObjetivosTexto(p);
    const { nombreNegocio } = getPropuestaNegocioFields(p);
    const tipoWeb = getPropuestaTipoWeb(p);
    const esEcommerce = /e-?commerce|tienda|cat[aá]logo|shop|carrito/i.test(tipoWeb);
    const fondos = cleanFieldValue(p.color_fondos);
    const principal = cleanFieldValue(p.color_principal);
    const secundario = cleanFieldValue(p.color_secundario);
    const coloresLegacy = !fondos && !principal && !secundario
        ? cleanFieldValue(p.colores || p.colores_extra || "")
        : "";

    let prefijo = "";
    if (conInstruccionesDemo) {
        const slug = slugNegocio(nombreNegocio) || "[definir-nombre-del-negocio]";
        prefijo = [
            "Pedido de demo: armá la web completa para este negocio, siguiendo los prompts base de Gokywebs según el tipo de web.",
            `Tenés que crear la carpeta del proyecto en Gokywebsweb/demo/${slug}/, con su subcarpeta images/.`,
            "Las imágenes de la demo están en un zip en la carpeta Descargas (puede ser que estén dentro de otro zip): buscá el zip, descomprimilo y copiá las imágenes a esa carpeta images/ para armar la demo. Una vez copiadas las imágenes, eliminá el zip (y cualquier zip interno que hayas descomprimido) de Descargas.",
            "Entre las imágenes hay un mock up que armó ChatGPT: usalo solo como referencia de colores, tono de las fotos y estilo de la marca, no de la estructura. Ninguno de los dos modelos copia su layout (portada partida con la foto al costado, fila de tarjetas, franja de contacto al pie): la estructura, el hero y el formato los decidís según el rubro y este cliente, y distintos de las últimas demos del registro de ADN.",
            ...(esEcommerce ? [
                "Regla obligatoria para el panel de administración del ecommerce: no cargues todos los productos al abrir. La primera consulta debe traer como máximo 100 productos.",
                "Implementá paginación con cursor: el botón «Ver más» debe pedir la siguiente página de hasta 100 productos y la búsqueda debe traer páginas adicionales solo cuando necesita encontrar coincidencias.",
                "Aplicá el límite en el endpoint/consulta del servidor y evitá leer la colección completa con getDocs(collection(...)) o guardarla completa en el navegador. La portada y el catálogo público también deben devolver sólo sus productos visibles o una página acotada, con una defensa de 100 productos como máximo.",
            ] : []),
        ].join("\n") + "\n\n";
    }

    // La charla completa va al final, después de los campos: primero lo
    // resumido (que es lo que se usa siempre) y abajo el respaldo textual.
    const chat = limpiarChatBoilerplate(cleanFieldValue(p.chat_completo || ""));
    const bloqueChat = chat
        ? `\n\nAcá está el chat con el cliente, por si algún dato del brief quedó corto:\n\n${chat}\n`
        : "";

    return prefijo + formatCopyRows([
        { title: "Nombre del negocio / marca", value: nombreNegocio },
        { title: "Sobre el negocio y qué quiere lograr con la web", value: getPropuestaSobreNegocio(p) },
        // Lo que marcó en el formulario (27-sep), cada cosa en su fila.
        { title: "Objetivos de la web", value: objetivosTexto },
        { title: "Estilo de página", value: cleanFieldValue(p.estilo_pagina) },
        { title: "Incluir sí o sí", value: cleanFieldValue(p.incluir_si_o_si) },
        { title: "Adicionales elegidos", value: cleanFieldValue(p.adicionales_texto) },
        { title: "Teléfono / WhatsApp (número real para los wa.me del demo)", value: p.telefono || p.contacto_cel || "" },
        { title: "Instagram", value: instagramUrl(p.instagram) },
        { title: "Tipo de web", value: getPropuestaTipoWeb(p) },
        { title: "Ciudad / zona", value: p.ciudad_zona || "" },
        { title: "Cantidad de cursos", value: p.cant_cursos || "" },
        { title: "Imágenes que mandó por WhatsApp/Instagram", value: Number(p.imagenes_recibidas || 0) > 0 ? String(p.imagenes_recibidas) : "" },
        { title: "Color de fondos", value: fondos },
        { title: "Color principal", value: principal },
        { title: "Color secundario", value: secundario },
        { title: "Colores de marca", value: coloresLegacy },
        { title: "Tipografías", value: p.tipografias || "" },
    ]) + bloqueChat;
}

async function writeTextToClipboard(texto) {
    const value = String(texto ?? "");
    if (!value.trim()) throw new Error("No hay contenido para copiar.");

    if (navigator.clipboard?.writeText && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(value);
            return;
        } catch (err) {
            console.warn("Clipboard API no disponible; se usa el método alternativo.", err);
        }
    }

    const temp = document.createElement("textarea");
    temp.value = value;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.top = "0";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.select();
    temp.setSelectionRange(0, temp.value.length);
    try {
        if (!document.execCommand("copy")) throw new Error("El navegador rechazó la copia.");
    } finally {
        temp.remove();
    }
}

// Links de suscripción de la pestaña Mantenimiento: "Copiar" deja el link listo para pegar.
document.getElementById("mantLinks")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-mant-link]");
    if (!btn) return;
    try {
        await writeTextToClipboard(btn.dataset.mantLink);
        const monto = btn.dataset.monto || (btn.dataset.monto = btn.textContent);
        btn.textContent = "Copiado";
        btn.classList.add("copiado");
        setTimeout(() => { btn.textContent = monto; btn.classList.remove("copiado"); }, 1400);
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar el link.");
    }
});

async function copyPropuesta(id, btn) {
    const p = propuestas.find(x => x.id === id);
    if (!p) return;

    try {
        await writeTextToClipboard(getPropuestaCopyText(p, { conInstruccionesDemo: true }));
        if (btn) {
            const original = btn.textContent;
            btn.textContent = "Copiado";
            setTimeout(() => { btn.textContent = original; }, 1400);
        }
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar el contenido.");
    }
}

// Un solo pedido de imágenes por boceto (Pablo, 20-sep): 6 imágenes, 1 en 9:16,
// 1 en 16:9 y 4 en 1:1, con la info del boceto al final.
// 13-oct: arranca con "crea un mock up de la web 720 x 480 usando estas imágenes" (Pablo).
// 16-oct: "Copiar 10" = 9 de contenido + el mock up; las 3 nuevas van en 1:1 (Pablo).
// 17-nov: el mock up salía siempre con la misma plantilla y las demos lo copiaban: se pide pensado para el rubro.
const PROPUESTA_IMAGE_PROMPT = `Crea 9 imágenes y crea un mock up de la web 720 x 480 usando estas imágenes.

El mock up tiene que estar pensado para este negocio y su rubro, no una plantilla: no repitas el esquema de siempre (fondo blanco, título a la izquierda con la foto a la derecha, fila de tarjetas abajo y franja de contacto al pie). Elegí una composición, un fondo y una tipografía que vayan con lo que vende y con su público.

Las 9 imágenes, todas juntas y sin textos: 1 tamaño 9:16 y otra tamaño 16:9. 7 imágenes 1:1. Que todas las imágenes sean diferentes entre sí, para secciones diferentes. Si es ecommerce, que sean simplemente imágenes de distintos productos. Que parezcan fotos reales, tomadas de la realidad: nada de ilustraciones, dibujos ni renders.

La web es para:
{{DATOS_PROYECTO}}`;

async function copyPropuestaImagePrompt(id, btn) {
    const p = propuestas.find(x => x.id === id);
    if (!p) return;

    try {
        const texto = PROPUESTA_IMAGE_PROMPT.replace("{{DATOS_PROYECTO}}", getPropuestaCopyText(p));
        await writeTextToClipboard(texto);
        if (btn) {
            const original = btn.textContent;
            btn.textContent = "Copiado";
            setTimeout(() => { btn.textContent = original; }, 1400);
            btn.classList.add("active");
        }
        p.imgLanCopiado = true;
        await updateField(id, "imgLanCopiado", true, "propuestas");
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar el pedido de imágenes.");
    }
}

async function copyPropuestaActual() {
    const texto = formatCopyRows([
        { title: "Nombre del negocio / marca", value: getInputValue("propNombreNegocio") },
        { title: "Sobre el negocio y qué quiere lograr con la web", value: getInputValue("propRubro") },
        { title: "Adicionales elegidos", value: getInputValue("propAdicionales") },
        { title: "Teléfono / WhatsApp (número real para los wa.me del demo)", value: getInputValue("propTelefono") },
        { title: "Tipo de web", value: getInputValue("propTipoDetectado") },
        { title: "Ciudad / zona", value: getInputValue("propCiudadZona") },
        { title: "Objetivos seleccionados", value: getInputValue("propObjetivos") },
        { title: "Cantidad de cursos", value: getInputValue("propCantCursos") },
        { title: "Color de fondos", value: getInputValue("propColorFondos") },
        { title: "Color principal", value: getInputValue("propColorPrincipal") },
        { title: "Color secundario", value: getInputValue("propColorSecundario") },
        { title: "Tipografías", value: getInputValue("propTipografias") },
    ]);

    try {
        await writeTextToClipboard(texto);
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar el contenido.");
    }
}

async function removePropuesta(id) {
    const p = propuestas.find(x => x.id === id);
    if (!p) return;
    if (!confirm(`¿Eliminar la propuesta de "${p.nombre_negocio || "este negocio"}"? No se puede deshacer.`)) return;
    try {
        await deleteDoc(doc(db, "propuestas", id));
    } catch (err) {
        console.error(err);
        alert("Error al eliminar: " + err.message);
    }
}

async function removeClient(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return false;
    // 4-nov: el tacho solo borra (entregar es el botón «Entregar» de la fila).
    const sinEntregar = getEstado(c) === "cliente" && !webEntregada(c);
    if (sinEntregar) {
        if (!confirm(`¿Eliminar a "${c.nombre}"? Su web todavía no se entregó y no queda ningún registro.

Para entregarla usá «Entregar» en la fila. Esto no se puede deshacer.`)) return false;
        try { await deleteDoc(doc(db, "clientes", id)); return true; }
        catch (err) { console.error(err); alert("Error: " + err.message); return false; }
    }

    const conRegistro = c.completadoId && completados.some(x => x.id === c.completadoId);
    const mensaje = getEstado(c) === "cliente"
        ? `¿Eliminar a "${c.nombre}"? Sale de Mantenimiento.${conRegistro ? " El registro de la entrega queda en Completados." : ""}${_conSena(modalidadDe(c)) ? "" : `\n\nSi solo se dio de baja del plan, mejor editalo y poné la suscripción en "Baja".`}`
        : `¿Eliminar a "${c.nombre}"? Esta acción no se puede deshacer.`;
    if (!confirm(mensaje)) return false;
    try {
        await deleteDoc(doc(db, "clientes", id));
        return true;
    } catch (err) {
        console.error(err);
        alert("Error: " + err.message);
        return false;
    }
}

/* Marcar la web como entregada. Con el plan mensual (10-sep-2026) entregar es
   cuando empieza a correr el plan, no el final de la relación: el cliente ya no
   se borra de `clientes`, se marca `entregadoAt` y sigue con su suscripción.
   Desde el 19-sep-2026 eso lo pasa del tab Clientes (webs en desarrollo) a
   Mantenimiento, al plan mensual o al anual. En `completados` queda una copia
   como registro de la entrega (y de la factura). `extra` son campos que se guardan
   en el mismo paso, en el cliente y en la copia (el saldo de "Pagó todo"). */
async function completarCliente(id, factura, extra = null) {
    const c = clients.find(x => x.id === id);
    if (!c) throw new Error("El cliente ya no está en la lista.");

    const { id: _id, ...clientData } = c;
    const completadoRef = doc(collection(db, "completados"));
    const clienteRef = doc(db, "clientes", id);
    const batch = writeBatch(db);

    batch.set(completadoRef, {
        ...clientData,
        ...(extra || {}),
        clienteId: id,
        completadoAt: serverTimestamp(),
        ...(factura ? { factura } : {})
    });
    batch.update(clienteRef, {
        ...(extra || {}),
        entregadoAt: serverTimestamp(),
        completadoId: completadoRef.id,
        updatedAt: serverTimestamp()
    });
    await batch.commit();
}

const facturaModal = document.getElementById("facturaModal");
let clienteAFacturar = null;
let facturaEsAdhoc = false;
let facturaRequestId = null;
// «Pagó» en Pagan por afuera (10-nov): qué hacer después de emitir y el botón de pagado sin factura.
let facturaAlEmitir = null;
let facturaSinFacturar = null;
// Facturas que el cron ya emitió solas a este cliente hace poco (pagos-clientes.php, 12-nov): se avisan antes de emitir otra.
let facturaAutoRecientes = [];

const SIN_IDENTIFICAR = 99;
// Condicion frente al IVA que se propone segun el documento. Es solo el valor
// inicial del select: el admin siempre puede corregirlo.
const CONDICION_IVA_SUGERIDA = { 96: 5, 80: 1, 86: 5 };

// La mayoria de las facturas salen a consumidor final, asi que ese es el modo
// que abre por defecto; la otra pestaña pide los datos fiscales del receptor.
let facturaModo = "final";

function campoFactura(id) {
    return document.getElementById("factura" + id);
}

function fechaInput(desplazamientoDias = 0) {
    const d = new Date();
    d.setDate(d.getDate() + desplazamientoDias);
    return ymdLocal(d);
}

function llenarSelect(select, opciones, seleccionado) {
    select.replaceChildren(...opciones.map(o => {
        const option = document.createElement("option");
        option.value = String(o.valor);
        option.textContent = o.texto;
        return option;
    }));
    if (seleccionado !== undefined && seleccionado !== null) select.value = String(seleccionado);
}

function elegirModoFactura(modo) {
    facturaModo = modo;
    const identificado = modo === "identificado";
    campoFactura("ModoFinal").classList.toggle("active", !identificado);
    campoFactura("ModoFinal").setAttribute("aria-selected", String(!identificado));
    campoFactura("ModoIdentificado").classList.toggle("active", identificado);
    campoFactura("ModoIdentificado").setAttribute("aria-selected", String(identificado));
    campoFactura("PanelFinal").hidden = identificado;
    campoFactura("PanelIdentificado").hidden = !identificado;
}

function sincronizarCamposReceptor() {
    // El DNI son 8 digitos; CUIT y CUIL, 11 (mas los guiones que se pegan).
    campoFactura("Documento").maxLength = campoFactura("TipoDoc").value === "96" ? 10 : 13;
}

function sincronizarCamposPeriodo() {
    // Concepto 1 (productos) va sin periodo facturado ni vencimiento de pago.
    campoFactura("PeriodoCampos").hidden = campoFactura("Concepto").value === "1";
}

function generarRequestId() {
    return (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
}

function etiquetaCliente(cliente) {
    const partes = [cliente.nombre, cliente.proyecto].filter(Boolean);
    if (partes.length === 2 && partes[0].trim().toLowerCase() === partes[1].trim().toLowerCase()) partes.pop();
    return partes.join(" · ");
}

function numeroComprobante(puntoVenta, numero) {
    return `Factura C ${String(puntoVenta).padStart(4, "0")}-${String(numero).padStart(8, "0")}`;
}

function mostrarErrorFactura(mensaje) {
    const el = document.getElementById("facturaError");
    el.textContent = mensaje;
    el.hidden = !mensaje;
}

function cerrarFacturaModal() {
    facturaModal.hidden = true;
    clienteAFacturar = null;
    facturaEsAdhoc = false;
    facturaRequestId = null;
    facturaAlEmitir = null;
    facturaSinFacturar = null;
}

async function llamarFacturacion(accion, cuerpo, extra = {}, endpoint = "facturar.php") {
    const token = currentUser ? await currentUser.getIdToken() : "";
    const opciones = { headers: { "Authorization": "Bearer " + token } };
    if (cuerpo) {
        opciones.method = "POST";
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(cuerpo);
    }
    const params = new URLSearchParams({ accion, ...extra });
    const res = await fetch(`/admin/api/${endpoint}?` + params, opciones);
    const datos = await res.json().catch(() => null);
    if (!datos) throw new Error(`El servidor no respondió JSON (HTTP ${res.status})`);
    if (!datos.ok) throw Object.assign(new Error(datos.error || `HTTP ${res.status}`), { datos });
    return datos;
}

async function abrirComprobante(factura) {
    try {
        const token = currentUser ? await currentUser.getIdToken() : "";
        const res = await fetch("/admin/api/comprobante.php", {
            method: "POST",
            headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ factura })
        });
        if (!res.ok) {
            const cuerpo = await res.text();
            let detalle = cuerpo;
            try { detalle = JSON.parse(cuerpo).error || cuerpo; } catch (e) {}
            throw new Error(detalle);
        }

        const nombre = res.headers.get("X-Nombre-Archivo")
            || `Factura C ${numeroComprobante(factura.puntoVenta, factura.numero).replace("Factura C ", "")}.pdf`;
        const url = URL.createObjectURL(await res.blob());
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
        console.error(err);
        alert("No se pudo generar el comprobante: " + err.message);
    }
}

async function abrirFacturaModal(cliente, opts = {}) {
    clienteAFacturar = cliente;
    facturaEsAdhoc = !!opts.adhoc;
    facturaRequestId = generarRequestId();
    facturaAlEmitir = opts.alEmitir || null;
    facturaSinFacturar = opts.sinFacturar || null;

    document.getElementById("facturaModalTitulo").textContent =
        opts.titulo || (facturaEsAdhoc ? "Emitir factura" : "Emitir factura y marcar entregada");
    document.getElementById("facturaCliente").textContent = etiquetaCliente(cliente);
    /* Al entregar se propone lo cobrado al arrancar (15-sep-2026). Plan anual o web
       propia: lo cobrado o, si no se registró, la seña del plan. Plan mensual: vacío
       para cargar el importe, salvo el primer pago de un cliente del modelo del 10 al
       14-sep-2026. */
    const modalidadFactura = modalidadDe(cliente);
    // Ad hoc en Mantenimiento (22-sep) es, en la enorme mayoría de los casos,
    // la mensualidad del plan mensual: al cliente ya se le cobra siempre lo
    // mismo, así que no tiene sentido tipearlo de nuevo cada vez. Si no es
    // plan mensual o no tiene montoMensual cargado, queda vacío como antes.
    campoFactura("Total").value = facturaEsAdhoc ? (modalidadFactura === "mensual" ? (_num(cliente.montoMensual) || "") : "")
        : _conSena(modalidadFactura) ? (_num(cliente.abono) || planDe(cliente, propuestaDeCliente(cliente)).sena)
        : (_num(cliente.primerPago) || "");
    campoFactura("Comprobante").textContent = "Consultando a ARCA…";
    campoFactura("EntornoAviso").hidden = true;
    campoFactura("EmitirBtn").disabled = true;
    campoFactura("SinFacturarBtn").hidden = facturaEsAdhoc && !facturaSinFacturar;
    campoFactura("SinFacturarBtn").textContent = facturaSinFacturar?.texto || "Marcar entregada sin facturar";

    campoFactura("Concepto").value = "2";
    campoFactura("Desde").value = opts.periodo?.desde || fechaInput(-30);
    campoFactura("Hasta").value = opts.periodo?.hasta || fechaInput();
    campoFactura("Vencimiento").value = fechaInput();
    campoFactura("Descripcion").value = "";
    campoFactura("Documento").value = "";
    campoFactura("Nombre").value = "";
    llenarSelect(campoFactura("TipoDoc"), [{ valor: 80, texto: "CUIT" }]);
    llenarSelect(campoFactura("CondicionVenta"), [{ valor: "Mercado Pago", texto: "Mercado Pago" }]);
    llenarSelect(campoFactura("CondicionIva"), []);
    elegirModoFactura("final");
    sincronizarCamposPeriodo();
    sincronizarCamposReceptor();

    mostrarErrorFactura("");
    facturaModal.hidden = false;
    if (facturaEsAdhoc) campoFactura("Total").select();

    try {
        facturaAutoRecientes = [];
        const datos = await llamarFacturacion("proximo", null, { clienteId: cliente.id });
        if (!clienteAFacturar || clienteAFacturar.id !== cliente.id) return;
        facturaAutoRecientes = Array.isArray(datos.automaticasRecientes) ? datos.automaticasRecientes : [];

        campoFactura("Comprobante").textContent = numeroComprobante(datos.puntoVenta, datos.proximoNumero);
        campoFactura("EmitirBtn").disabled = false;

        // "Sin identificar" es la otra pestaña, no una opcion del select.
        llenarSelect(
            campoFactura("TipoDoc"),
            Object.entries(datos.tiposDocumento || {})
                .filter(([valor]) => Number(valor) !== SIN_IDENTIFICAR)
                .map(([valor, texto]) => ({ valor, texto })),
            80
        );
        llenarSelect(
            campoFactura("CondicionVenta"),
            (datos.condicionesVenta || ["Mercado Pago"]).map(c => ({ valor: c, texto: c })),
            "Mercado Pago"
        );
        llenarSelect(
            campoFactura("CondicionIva"),
            (datos.condicionesIva || []).map(c => ({ valor: c.id, texto: c.descripcion }))
        );

        campoFactura("Descripcion").value = datos.descripcionSugerida || "";

        // Si a este cliente ya se le facturo con datos fiscales, se reabre en esa
        // pestaña con todo cargado; si no, queda en consumidor final.
        const previo = datos.ultimoReceptor;
        if (previo && previo.tipoDocumento !== SIN_IDENTIFICAR) {
            campoFactura("TipoDoc").value = String(previo.tipoDocumento);
            campoFactura("Documento").value = previo.numeroDocumento;
            campoFactura("CondicionIva").value = String(previo.condicionIvaId);
            campoFactura("Nombre").value = previo.nombre || "";
            elegirModoFactura("identificado");
        } else {
            campoFactura("Nombre").value = cliente.nombre || "";
        }
        sincronizarCamposReceptor();

        if (datos.entorno !== "produccion") {
            const aviso = campoFactura("EntornoAviso");
            aviso.textContent = "Entorno de prueba (homologación): la factura NO tiene validez fiscal.";
            aviso.hidden = false;
        }
    } catch (err) {
        if (!clienteAFacturar || clienteAFacturar.id !== cliente.id) return;
        campoFactura("Comprobante").textContent = "—";
        mostrarErrorFactura("No se pudo consultar el próximo número: " + err.message);
    }
}

campoFactura("ModoFinal")?.addEventListener("click", () => elegirModoFactura("final"));
campoFactura("ModoIdentificado")?.addEventListener("click", () => elegirModoFactura("identificado"));
campoFactura("Concepto")?.addEventListener("change", sincronizarCamposPeriodo);
campoFactura("TipoDoc")?.addEventListener("change", () => {
    sincronizarCamposReceptor();
    const sugerida = CONDICION_IVA_SUGERIDA[campoFactura("TipoDoc").value];
    const select = campoFactura("CondicionIva");
    if (sugerida && [...select.options].some(o => o.value === String(sugerida))) {
        select.value = String(sugerida);
    }
});

document.getElementById("facturaEmitirBtn")?.addEventListener("click", async () => {
    if (!clienteAFacturar) return;
    const cliente = clienteAFacturar;
    const boton = document.getElementById("facturaEmitirBtn");
    const total = parseFloat(document.getElementById("facturaTotal").value);

    if (!(total > 0)) {
        mostrarErrorFactura("El importe tiene que ser mayor a cero.");
        return;
    }
    if (facturaAutoRecientes.length) {
        const lista = facturaAutoRecientes.map(f => `• ${numeroComprobante(f.puntoVenta, f.numero)} del ${String(f.fecha).replace(/^(\d{4})(\d{2})(\d{2})$/, "$3/$2/$1")} por ${fmtMoney(f.total)} (${f.descripcion})`).join("\n");
        if (!confirm(`Este cliente ya tiene ${facturaAutoRecientes.length === 1 ? "una factura que salió sola" : "facturas que salieron solas"} de lo que pagó:\n\n${lista}\n\nSi es de este mismo pago, no emitas otra. ¿Emitir igual?`)) return;
    }

    mostrarErrorFactura("");
    boton.disabled = true;
    boton.textContent = "Emitiendo…";

    try {
        const datos = await llamarFacturacion("emitir", {
            requestId: facturaRequestId,
            clienteId: cliente.id,
            cliente: etiquetaCliente(cliente),
            total,
            concepto: Number(campoFactura("Concepto").value),
            descripcion: campoFactura("Descripcion").value,
            condicionVenta: campoFactura("CondicionVenta").value,
            servicioDesde: campoFactura("Desde").value,
            servicioHasta: campoFactura("Hasta").value,
            vencimientoPago: campoFactura("Vencimiento").value,
            // Solo las facturas sueltas (una mensualidad, por ejemplo): la de la entrega no es de la suscripción.
            preapprovalId: facturaEsAdhoc ? String(cliente.preapprovalId || "").trim() : "",
            ...(facturaModo === "identificado"
                ? {
                    tipoDocumento: Number(campoFactura("TipoDoc").value),
                    documento: campoFactura("Documento").value,
                    condicionIva: Number(campoFactura("CondicionIva").value),
                    nombre: campoFactura("Nombre").value
                }
                : { tipoDocumento: SIN_IDENTIFICAR, documento: "" })
        });
        const f = datos.factura;
        const alEmitir = facturaAlEmitir;
        if (!facturaEsAdhoc) await completarCliente(cliente.id, f);
        cerrarFacturaModal();
        if (alEmitir) {
            try { await alEmitir(f); }
            catch (err) { console.error(err); alert("La factura salió, pero no se pudo marcar como pagado: " + err.message); }
        }
        if (datos.recuperada) {
            alert(
                `${numeroComprobante(f.puntoVenta, f.numero)} (${fmtMoney(f.total)}) ya se había emitido en un intento anterior ` +
                "que quedó sin respuesta de ARCA: quedó registrada y no se emitió otra."
            );
        } else if (f.observaciones) {
            alert(
                `${numeroComprobante(f.puntoVenta, f.numero)} emitida, pero ARCA devolvió observaciones:\n\n` +
                f.observaciones
            );
        }
        await abrirComprobante(f);
    } catch (err) {
        console.error(err);
        mostrarErrorFactura(err.message);
    } finally {
        boton.disabled = false;
        boton.textContent = "Emitir factura";
    }
});

document.getElementById("facturaSinFacturarBtn")?.addEventListener("click", async () => {
    if (!clienteAFacturar) return;
    const cliente = clienteAFacturar;
    if (facturaSinFacturar) {
        try {
            await facturaSinFacturar.accion();
            cerrarFacturaModal();
        } catch (err) {
            console.error(err);
            mostrarErrorFactura(err.message);
        }
        return;
    }
    if (!confirm(`Marcar la web de "${cliente.nombre}" como entregada sin emitir factura? Sigue en Clientes (con su plan) y queda el registro en Completados.`)) return;
    try {
        await completarCliente(cliente.id, null);
        cerrarFacturaModal();
    } catch (err) {
        console.error(err);
        mostrarErrorFactura(err.message);
    }
});

document.getElementById("facturaCancelarBtn")?.addEventListener("click", cerrarFacturaModal);
document.getElementById("closeFacturaModalBtn")?.addEventListener("click", cerrarFacturaModal);
facturaModal?.addEventListener("click", (e) => {
    if (e.target === facturaModal && !window.getSelection().toString().length) cerrarFacturaModal();
});

// --- Marcar Boceto hecho (solo visual) ---
async function togglePropuestaFlag(id, field, btn) {
    const p = propuestas.find(x => x.id === id);
    if (!p) return;
    const newVal = !p[field];
    p[field] = newVal;
    btn.classList.toggle("active", newVal);
    await updateField(id, field, newVal, "propuestas");
}

// --- Presentar (propuesta → cliente en Seguimiento 1) ---
// Al presentar, wabot manda por WhatsApp los dos mensajes de la demo (link +
// pedido de feedback) y registra el estado (fase, timestamps, CRM). Si el
// envío falla (p. ej. la ventana de 24h de Meta ya cerró), la respuesta trae
// enviado:false y hay que mandarla vos a mano por tu número personal.
// Ver wabot/admin.php (presentar_muestra). clienteId viaja para que wabot
// pueda avisarle después al admin (chat archivado) sobre este mismo cliente:
// ver sincronizarPresentados().
const presentacionManualModal = document.getElementById("presentacionManualModal");

// Los dos mensajes de la presentación (Pablo, 3-nov): el link y, aparte, los modelos.
function textoPresentacionRespaldo(p, slug) {
    const negocio = p.nombre_negocio || p.rubro || "tu negocio";
    const link = slug ? `https://gokywebs.com/demo/${slug}` : "[falta el enlace de la demo]";
    return [
        `Ya está lista la primera propuesta para la web de ${negocio}\nPodés verla acá:\n${link}`,
        "Hay dos modelos, que se cambian en la parte inferior de la web\nAvisame cual de los dos modelos te gustó más",
    ];
}

function mostrarPresentacionManual(p, envio, enSeguimiento = null) {
    const telefono = String(p.telefono || p.contacto_cel || "").trim();
    const slug = envio?.slug || p.demoSlug || slugNegocio(p.nombre_negocio || p.rubro || "");
    const textos = Array.isArray(envio?.textos) && envio.textos.length
        ? envio.textos.filter(texto => typeof texto === "string" && texto.trim())
        : textoPresentacionRespaldo(p, slug);
    const enviados = Array.isArray(envio?.textos_enviados) ? envio.textos_enviados : [];
    const pendientes = textos.filter((_, i) => !enviados[i] && !(i === 0 && envio?.demo_ok));
    const mensajes = pendientes.length ? pendientes : textoPresentacionRespaldo(p, slug);
    const estado = document.getElementById("presentacionManualEstado");
    const nota = document.getElementById("presentacionManualNota");
    const campoTelefono = document.getElementById("presentacionManualTelefono");
    const copiarTelefono = document.getElementById("copiarPresentacionTelefono");
    const contenedor = document.getElementById("presentacionManualMensajes");

    let motivo;
    if (envio?.error) motivo = `El bot no pudo enviar la demo: ${envio.error}`;
    else if (envio?.sin_chat) motivo = "No se encontró una conversación con el bot. Enviá la presentación manualmente.";
    else if (envio?.fuera_ventana) motivo = envio.nunca_escribio
        ? "El cliente todavía no escribió por WhatsApp. El bot no pudo enviarle la demo."
        : "Pasaron más de 24 horas desde el último mensaje. El bot no pudo enviarle la demo.";
    else if (envio?.demo_ok) motivo = "El primer mensaje con la demo sí salió. Solo falta enviar el mensaje siguiente.";
    else motivo = "El bot no pudo confirmar el envío. Tenés el texto y el número para enviarlo manualmente.";
    const prefijo = enSeguimiento === true ? "Quedó en Seguimiento. " : enSeguimiento === false ? "Sigue en Prospectos. " : "";
    estado.textContent = prefijo + motivo;

    campoTelefono.value = telefono || "Sin número cargado";
    copiarTelefono.disabled = !telefono;
    contenedor.replaceChildren();
    mensajes.forEach((texto, i) => {
        const bloque = document.createElement("div");
        bloque.className = "presentacion-manual-mensaje";
        const label = document.createElement("label");
        const textarea = document.createElement("textarea");
        textarea.id = `presentacionManualTexto${i}`;
        textarea.readOnly = true;
        textarea.value = texto;
        label.htmlFor = textarea.id;
        label.textContent = mensajes.length > 1 ? `Mensaje ${i + 1} para copiar` : "Mensaje para copiar";
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn-ghost";
        boton.textContent = "Copiar mensaje";
        boton.addEventListener("click", async () => {
            try {
                await writeTextToClipboard(textarea.value);
                boton.textContent = "Copiado";
                setTimeout(() => { boton.textContent = "Copiar mensaje"; }, 1500);
            } catch (err) { alert("No se pudo copiar el mensaje: " + err.message); }
        });
        bloque.append(label, textarea, boton);
        contenedor.append(bloque);
    });
    const respuestaExacta = Array.isArray(envio?.textos) && envio.textos.length > 0;
    const entregaIncierta = !envio?.sin_chat && !envio?.fuera_ventana && !envio?.demo_ok;
    nota.hidden = respuestaExacta && !entregaIncierta;
    nota.textContent = !respuestaExacta
        ? "El bot no devolvió su texto exacto; este es un mensaje de respaldo. Revisá el enlace antes de enviarlo."
        : "Si hubo un problema de conexión o tiempo de espera, revisá primero el chat del bot: el mensaje podría haber llegado aunque no se haya confirmado.";
    presentacionManualModal.hidden = false;
    document.getElementById("closePresentacionManualBtn").focus();
}

// Al presentar varios juntos, los que hay que mandar a mano se muestran de a
// uno: al cerrar el modal aparece el siguiente.
const presentacionesManualesPendientes = [];
function cerrarPresentacionManual() {
    presentacionManualModal.hidden = true;
    const sig = presentacionesManualesPendientes.shift();
    if (sig) mostrarPresentacionManual(sig.p, sig.envio, sig.enSeguimiento);
}
document.getElementById("closePresentacionManualBtn").addEventListener("click", cerrarPresentacionManual);
document.getElementById("cerrarPresentacionManualBtn").addEventListener("click", cerrarPresentacionManual);
presentacionManualModal.addEventListener("click", e => { if (e.target === presentacionManualModal) cerrarPresentacionManual(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !presentacionManualModal.hidden) cerrarPresentacionManual(); });
document.getElementById("copiarPresentacionTelefono").addEventListener("click", async e => {
    // e.currentTarget queda null apenas termina el evento: si se lee recién
    // después del await (como pasaba acá), el "Copiado" revienta con
    // "Cannot set properties of null" aunque el copiado haya salido bien.
    const btn = e.currentTarget;
    try {
        await writeTextToClipboard(document.getElementById("presentacionManualTelefono").value);
        btn.textContent = "Copiado";
        setTimeout(() => { btn.textContent = "Copiar número"; }, 1500);
    } catch (err) { alert("No se pudo copiar el número: " + err.message); }
});

async function enviarMuestraWhatsapp(p, clienteId) {
    const telefono = p.telefono || p.contacto_cel || "";
    const negocio  = p.nombre_negocio || p.rubro || "";
    if (!telefono || !negocio) return { error: "Falta teléfono o nombre del negocio: avisale la muestra a mano." };

    try {
        await wabotAuthHandshake();
        const tipoPlan = planKeyDeTipo(p.tipoDetectado || p.tipo_web || getPropuestaTipoWeb(p));
        const tipoBot = { profesional: "landing", ecommerce: "ecommerce", cursos: "elearning", inmobiliaria: "inmobiliaria" }[tipoPlan] || "";
        const cuerpo = { accion: "presentar_muestra", tel: telefono, negocio,
                         nombre: p.nombre || p.contacto_nombre || "", tipo: tipoBot,
                         cliente_id: clienteId || "",
                         // La carpeta de la demo si no es la del nombre (demo/<slug>2/, 4-dic).
                         slug: p.demoSlug || "" };
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams(cuerpo),
            credentials: "same-origin"
        });
        if (!res.ok) throw new Error(`Respuesta ${res.status} del panel del bot.`);
        const data = await res.json();
        if (!data || typeof data !== "object") throw new Error("Respuesta vacía del panel del bot.");
        return data;
    } catch (e) {
        return { error: "No se pudo contactar al panel del bot: " + e.message };
    }
}

/* El cliente en Seguimiento 1 que sale de un boceto presentado, y el boceto
   que se borra. Lo usan el botón Presentar y la presentación automática
   (wabot/presentar.php, 18-oct: el bot manda la demo sola a las 18 h o a las
   14 h y deja `autoPresentada` en el boceto; finalizarAutoPresentadas lo pasa
   acá al abrir el admin, con el id de cliente que ya le dio al bot). */
async function pasarPropuestaASeguimiento(p, clienteId, extra = {}) {
    const propId = p.id;
    const linkedLead = p.presupuestoId ? leads.find(l => l.id === p.presupuestoId) : null;
    // Plan cotizado (dos modalidades, 15-sep-2026): el del boceto o, si no lo trae, el del tipo de web.
    const plan = planDe(p, linkedLead);

    const en72Horas = new Date();
    en72Horas.setDate(en72Horas.getDate() + 3);
    const hablarleElDia = ymdLocal(en72Horas);

    // Snapshot completo del boceto: como acto seguido borramos la propuesta original,
    // esta es la única copia que queda. Guardar TODO evita perder campos (rubro,
    // instagram, ciudad, cant_cursos…) que antes no se copiaban de a uno.
    const { id: _omitId, autoPresentada: _omitAuto, ...propuestaSnapshot } = p;

    await setDoc(doc(db, "clientes", clienteId), {
        nombre:          p.nombre || p.contacto_nombre || p.nombre_negocio || "",
        proyecto:        p.nombre_negocio || p.rubro || getPropuestaTipoWeb(p) || "",
        telefono:        p.telefono || p.contacto_cel || "",
        estadoCliente:   "seguimiento1",
        hablarleElDia,
        // ── Plan y modalidad (15-sep-2026): la que eligió en el boceto o "" si todavía no eligió ──
        planLabel:         plan.label,
        modalidad:         plan.modalidad,
        // Plan mensual: sin pago inicial, arranca cuando se suscribe en Mercado Pago.
        primerPago:        0,
        primerPagoAt:      null,
        montoMensual:      plan.mensual,
        estadoSuscripcion: "pendiente",
        suscripcionDesde:  null,
        preapprovalId:     "",
        // Plan anual o web propia: el precio se fija y la seña se registra al pasar a Cliente
        // (hasta entonces el precio cotizado sale del boceto guardado en propuestaSnapshot).
        valorTotal:      0,
        abono:           0,
        notas:           "",
        // ── Brief original completo (fuente de verdad para la vista de detalle) ──
        propuestaSnapshot,
        // ── Campos sueltos: los siguen usando las tablas y quedan por compatibilidad ──
        propuestaId:     propId,
        propuestaFecha:  p.fecha || "",
        contactoNombre:  p.nombre || p.contacto_nombre || "",
        email:           p.email || "",
        tipoDetectado:   p.tipoDetectado || "",
        tipoDetectadoLabel: p.tipoDetectadoLabel || "",
        objetivos:       getPropuestaObjetivosTexto(p),
        tipoPagina:      p.tipo_pagina || "",
        rubro:           getPropuestaNegocioFields(p).rubro || "",
        instagram:       p.instagram || "",
        ciudadZona:      p.ciudad_zona || "",
        cantCursos:      p.cant_cursos || "",
        precioTotal:     p.precioTotal || 0,
        sena:            p.sena || 0,
        saldo:           p.saldo || 0,
        sinPrecio:       !!p.sinPrecio,
        catalogQty:      p.catalogQty || "",
        colores:         p.colores || p.colores_extra || "",
        colorFondos:     p.color_fondos || "",
        colorPrincipal:  p.color_principal || "",
        colorSecundario: p.color_secundario || "",
        tipografias:     p.tipografias || "",
        referencias:     p.referencias || "",
        productosServicios: p.productos_servicios || "",
        objetivoWeb:     p.objetivo_web || "",
        logoUrl:         p.logoUrl || "",
        logoNombre:      p.logoNombre || "",
        extra:           p.extra || "",
        // ── Datos del presupuesto vinculado ──
        presupuestoId:   p.presupuestoId || null,
        siteType:        linkedLead?.siteType || "",
        businessType:    linkedLead?.businessType || "",
        functionalities: linkedLead?.functionalities || [],
        objectives:      linkedLead?.objectives || [],
        pages:           linkedLead?.pages || "",
        extras:          linkedLead?.extras || [],
        extrasPrice:     linkedLead?.extrasPrice || 0,
        basePrice:       linkedLead?.basePrice || 0,
        createdAt:      serverTimestamp(),
        createdBy:      currentUser?.uid || null,
        ...extra,
    });
    await deleteDoc(doc(db, "propuestas", propId));
}

/* Bocetos que el bot ya presentó solo y siguen en Bocetos: pasan a Seguimiento
   al abrir el admin (una vez por boceto en esta pestaña). Los que no salieron
   (ventana de 24 h cerrada, sin chat…) se quedan con el aviso para mandarlos a mano. */
const autoPresentadasEnCurso = new Set();

// Por qué la presentación automática no le mandó la demo (el aviso «No salió sola» de Bocetos).
function motivoAutoPresentada(a) {
    const cuando = a.ts ? new Date(a.ts).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }) + ": " : "";
    if (a.error) return cuando + a.error;
    if (a.fuera_ventana) return cuando + (a.nunca_escribio ? "nunca escribió por WhatsApp" : "pasaron más de 24 h desde su último mensaje") + ". Tocá Presentar para ver el texto y mandarlo a mano.";
    if (a.sin_chat) return cuando + "no hay chat con el bot. Tocá Presentar para ver el texto y mandarlo a mano.";
    return cuando + "el bot no pudo confirmar el envío: mirá el chat antes de mandarla de nuevo.";
}
async function finalizarAutoPresentadas() {
    for (const p of propuestas) {
        const a = p.autoPresentada;
        if (!a?.demo_ok || !a.clienteId || autoPresentadasEnCurso.has(p.id)) continue;
        autoPresentadasEnCurso.add(p.id);
        try {
            await pasarPropuestaASeguimiento(p, a.clienteId, { presentadaAuto: a.ts || "" });
        } catch (err) {
            console.error("No se pudo pasar a Seguimiento el boceto presentado solo:", p.id, err);
            autoPresentadasEnCurso.delete(p.id);
        }
    }
}

async function presentarPropuesta(propId) {
    const p = propuestas.find(x => x.id === propId);
    if (!p) return;
    // Ya se la mandó el bot solo (presentación automática, 18-oct): no se la manda de nuevo.
    if (p.autoPresentada?.demo_ok && p.autoPresentada.clienteId) {
        if (!confirm(`A "${p.nombre_negocio || "este boceto"}" ya le llegó la demo sola. ¿Pasarlo a Seguimiento?`)) return;
        try { await pasarPropuestaASeguimiento(p, p.autoPresentada.clienteId, { presentadaAuto: p.autoPresentada.ts || "" }); }
        catch (err) { console.error(err); alert("Error: " + err.message); }
        return;
    }
    if (!confirm(`Pasar "${p.nombre_negocio || "este boceto"}" a Seguimiento?`)) return;

    // El id se genera antes de escribir para poder pasárselo a wabot: así la
    // confirmación a las 48h y el archivo por inactividad saben a qué cliente avisarle.
    const clienteRef = doc(collection(db, "clientes"));

    // No bloquear el pase a Seguimiento por un fallo del bot (sin teléfono,
    // sin nombre de negocio, wabot caído, Meta rechazó el envío...): hasta el
    // 25-ago-2026 había una opción "pasarla igual" y se sacó al simplificar el
    // flujo de presentar — desde entonces CUALQUIER error acá dejaba el boceto
    // trabado para siempre, sin forma de avanzarlo ("no pasa a Seguimiento").
    // Se pregunta en vez de asumir, y si Pablo confirma, el cliente se crea
    // igual: el link se lo manda él a mano.
    const envio = await enviarMuestraWhatsapp(p, clienteRef.id);
    let mostrarCopiaManual = false;
    let avisoPresentado = "";
    if (envio?.error) {
        const seguirIgual = confirm(
            "No se le pudo avisar al bot / mandar el link por WhatsApp:\n\n" + envio.error +
            "\n\n¿Pasarla a Seguimiento igual? Después vas a ver el número y el mensaje para copiarlos."
        );
        if (!seguirIgual) { mostrarPresentacionManual(p, envio, false); return; }
        mostrarCopiaManual = true;
    } else if (envio) {
        if (envio.sin_chat) {
            mostrarCopiaManual = true;
        } else if (envio.enviado) {
            // Los leads de Instagram reciben la demo por DM, no por WhatsApp:
            // decir siempre "por WhatsApp" mandaba a Pablo a mirar el chat
            // equivocado (28-ago).
            const porDonde = envio.canal === "instagram" ? "por Instagram" : "por WhatsApp";
            avisoPresentado = "Quedó en Seguimiento. El bot ya le mandó la demo " + porDonde + ", no hace falta que le escribas vos.";
        } else if (envio.fuera_ventana) {
            /* Meta no deja mandar texto libre fuera de las 24 h desde el último
               mensaje del cliente. El que llegó por el formulario y nunca
               escribió por WhatsApp está siempre fuera (21-sep, Pescadería Las
               Grutas: la demo salió al vacío y en el panel figuraba enviada). */
            mostrarCopiaManual = true;
        } else if (envio.demo_ok) {
            // El mensaje con el link SÍ salió; falló el segundo, que solo pide
            // el feedback. Mandar la demo de nuevo sería duplicarla.
            mostrarCopiaManual = true;
        } else {
            // Ojo: el envío corta a los 20 s, así que un timeout con Meta lenta
            // se ve igual que un fallo real aunque el mensaje haya salido. Por
            // eso primero se mira el chat y recién después se reenvía.
            mostrarCopiaManual = true;
        }
    } else {
        mostrarCopiaManual = true;
    }

    try {
        await pasarPropuestaASeguimiento(p, clienteRef.id);
        if (mostrarCopiaManual) mostrarPresentacionManual(p, envio, true);
        else if (avisoPresentado) alert(avisoPresentado);
    } catch (err) {
        console.error(err);
        alert("Error: " + err.message);
        if (mostrarCopiaManual) mostrarPresentacionManual(p, envio);
    }
}

/* Presentar varios a la vez (28-oct): los bocetos marcados con la casilla, de a
   uno y con el mismo envío que el botón Presentar, pero con una sola
   confirmación. Si el bot no pudo mandar alguno, pasa igual a Seguimiento (como
   "pasarla igual" en el individual) y al final se muestran, de a uno, el número
   y el texto para mandarlos a mano. */
async function presentarSeleccionados() {
    const lista = propuestas.filter(p => propuestasSeleccionadas.has(p.id));
    if (!lista.length) return;
    const nombres = lista.map(p => "• " + (p.nombre_negocio || p.rubro || "(sin nombre)")).join("\n");
    if (!confirm(`Presentar ${lista.length} boceto${lista.length === 1 ? "" : "s"} y pasarlos a Seguimiento?\n\n${nombres}`)) return;

    const btn = document.getElementById("presentarSeleccionadosBtn");
    btn.disabled = true;
    const enviados = [], manuales = [], errores = [];
    try {
        for (const [i, p] of lista.entries()) {
            const nombre = p.nombre_negocio || p.rubro || "(sin nombre)";
            btn.textContent = `Presentando ${i + 1} de ${lista.length}…`;
            try {
                if (p.autoPresentada?.demo_ok && p.autoPresentada.clienteId) {
                    // Ya le llegó la demo sola: solo pasa a Seguimiento, sin mandarla de nuevo.
                    await pasarPropuestaASeguimiento(p, p.autoPresentada.clienteId, { presentadaAuto: p.autoPresentada.ts || "" });
                    enviados.push(nombre);
                } else {
                    const clienteRef = doc(collection(db, "clientes"));
                    const envio = await enviarMuestraWhatsapp(p, clienteRef.id);
                    await pasarPropuestaASeguimiento(p, clienteRef.id);
                    if (envio?.enviado && !envio.error) enviados.push(nombre);
                    else {
                        manuales.push(nombre);
                        presentacionesManualesPendientes.push({ p, envio, enSeguimiento: true });
                    }
                }
                propuestasSeleccionadas.delete(p.id);
            } catch (err) {
                console.error("No se pudo presentar", p.id, err);
                errores.push(`${nombre}: ${err.message}`);
            }
        }
    } finally {
        btn.disabled = false;
        actualizarSeleccionPropuestas();
    }

    let resumen = "";
    if (enviados.length) resumen += `Quedaron en Seguimiento con la demo enviada por el bot (${enviados.length}):\n${enviados.map(n => "• " + n).join("\n")}\n\n`;
    if (manuales.length) resumen += `Quedaron en Seguimiento pero hay que mandarles la demo a mano (${manuales.length}):\n${manuales.map(n => "• " + n).join("\n")}\nAl cerrar este aviso vas a ver el número y el texto de cada uno.\n\n`;
    if (errores.length) resumen += `No se pudieron pasar, siguen en Prospectos y marcados (${errores.length}):\n${errores.map(n => "• " + n).join("\n")}`;
    alert(resumen.trim());
    const primero = presentacionesManualesPendientes.shift();
    if (primero) mostrarPresentacionManual(primero.p, primero.envio, primero.enSeguimiento);
}
document.getElementById("presentarSeleccionadosBtn").addEventListener("click", presentarSeleccionados);

// --- Presupuestos ---
const presupuestoModal      = document.getElementById("presupuestoModal");
const presupuestoModalBody  = document.getElementById("presupuestoModalBody");
const presupuestoModalTitle = document.getElementById("presupuestoModalTitle");
const searchPresupuestosInput = document.getElementById("searchPresupuestos");

document.getElementById("closePresupuestoModalBtn").addEventListener("click", () => { presupuestoModal.hidden = true; });
presupuestoModal.addEventListener("click", (e) => { if (e.target === presupuestoModal && !window.getSelection().toString().length) presupuestoModal.hidden = true; });
searchPresupuestosInput.addEventListener("input", renderPresupuestos);

/* Qué pagó un doc de `presupuestos` con paymentStatus (15-sep-2026): la seña del pago
   único, salvo que haya elegido el servicio mensual (la vuelta de la suscripción también
   pasa por /presupuesto/exito.html). Los docs anteriores al contrato con primerPago o
   mensualidad son del servicio mensual: el primer pago del 10 al 14-sep-2026 o la
   suscripción del 14-sep. Los de antes del 10-sep (solo `sena`) pagaron una seña. */
function _pagoDePresupuesto(p, plan = planDe(p)) {
    const mensualAnterior = !_docConModalidad(p) && (_num(p.primerPago) > 0 || _num(p.mensualidad) > 0);
    const modalidad = _modalidadElegida(p) || (mensualAnterior ? "mensual" : "unico");
    const primerPago = modalidad === "mensual" ? _num(p.primerPago) : 0;
    const sena = modalidad === "unico" ? (_num(p.sena) || plan.sena) : 0;
    return { modalidad, primerPago, sena, mensual: plan.mensual };
}

function renderPresupuestos() {
    const tbody = document.getElementById("presupuestosTbody");
    const term  = searchPresupuestosInput.value.trim().toLowerCase();
    // Solo los que pagaron por Mercado Pago (la seña o la suscripción) → SIEMPRE tienen paymentStatus
    // Leads y docs basura nunca tienen paymentStatus → quedan automáticamente excluidos
    const senados = presupuestos.filter(p => p.paymentStatus);
    const list  = term
        ? senados.filter(p =>
            (p.nombre       || "").toLowerCase().includes(term) ||
            (p.negocio      || "").toLowerCase().includes(term) ||
            (p.businessType || "").toLowerCase().includes(term) ||
            (p.siteType     || "").toLowerCase().includes(term) ||
            (p.email        || "").toLowerCase().includes(term))
        : senados;

    if (list.length === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No hay presupuestos${term ? " para esa búsqueda" : " registrados aún"}.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(p => {
        const fecha = p.createdAt?.toDate
            ? p.createdAt.toDate().toLocaleDateString("es-AR", { day:"2-digit", month:"2-digit", year:"numeric" })
            : "—";
        const typeLabel = TYPE_LABELS[p.siteType] || p.siteType || "—";
        const plan = planDe(p);
        const aprobado = p.paymentStatus === "approved";
        const pago = aprobado ? _pagoDePresupuesto(p, plan) : null;
        const pagoBadge = !aprobado
            ? `<span style="color:#F59E0B;font-weight:600">⏳ Pendiente</span>`
            : `<span style="color:#4ade80;font-weight:700">✓ ${pago.sena ? `seña ${fmtMoney(pago.sena)}` : pago.primerPago ? fmtMoney(pago.primerPago) : `${fmtMoney(pago.mensual)}/mes`}</span>`;
        const briefBadge = p.briefCompleted
            ? `<span style="color:#4ade80;font-weight:700">✓ Recibido</span>`
            : `<span style="color:#9CA3AF">—</span>`;

        return `
            <tr class="client-row" data-row-pres-id="${p.id}" style="cursor:pointer">
                <td>${escapeHtml(fecha)}</td>
                <td>
                    <div style="font-weight:600">${escapeHtml(p.nombre || "—")}</div>
                    <div class="muted" style="font-size:12px">${escapeHtml(p.email || "")}</div>
                </td>
                <td>
                    <div>${escapeHtml(p.negocio || "—")}</div>
                    <div class="muted" style="font-size:12px">${escapeHtml(p.businessType || "")}</div>
                </td>
                <td>${escapeHtml(typeLabel)}</td>
                <td>
                    <div>${escapeHtml(plan.label || "Sin definir")}</div>
                    <div class="muted" style="font-size:12px;white-space:nowrap">${_planMontosTexto(plan, pago?.modalidad || plan.modalidad)}</div>
                </td>
                <td class="center">${pagoBadge}</td>
                <td class="center">${briefBadge}</td>
                <td class="actions-col">
                    <button class="btn-ghost" data-pres-id="${p.id}" style="font-size:13px">Ver →</button>
                    <button class="btn-presentada-prop" data-pres-to-client="${p.id}" style="font-size:13px">→ Cliente</button>
                    <button class="icon-btn delete" data-pres-del="${p.id}" title="Eliminar">🗑</button>
                </td>
            </tr>`;
    }).join("");

    tbody.querySelectorAll("[data-row-pres-id]").forEach(row => {
        row.addEventListener("click", (e) => {
            if (e.target.closest("button, .actions-col")) return;
            if (window.getSelection().toString().length > 0) return;
            openPresupuestoModal(row.dataset.rowPresId);
        });
    });
    tbody.querySelectorAll("[data-pres-id]").forEach(btn => {
        btn.addEventListener("click", () => openPresupuestoModal(btn.dataset.presId));
    });
    tbody.querySelectorAll("[data-pres-to-client]").forEach(btn => {
        btn.addEventListener("click", () => presupuestoToCliente(btn.dataset.presToClient));
    });
    tbody.querySelectorAll("[data-pres-del]").forEach(btn => {
        btn.addEventListener("click", () => removePresupuesto(btn.dataset.presDel));
    });
}

function openPresupuestoModal(id) {
    const p = presupuestos.find(x => x.id === id);
    if (!p) return;
    presupuestoModalTitle.textContent = (p.negocio || p.nombre || "Presupuesto") + " — " + (TYPE_LABELS[p.siteType] || p.siteType || "");

    const yorn = (v) => v ? escapeHtml(Array.isArray(v) ? v.join(", ") : String(v)) : `<span class="muted">—</span>`;
    // Plan cotizado y, si pagó, qué pagó: la seña del pago único o la suscripción mensual.
    const planPres = planDe(p);
    const pagoPres = p.paymentStatus === "approved" ? _pagoDePresupuesto(p, planPres) : null;

    const socialRows = p.socialMedia
        ? Object.entries(p.socialMedia).filter(([,v]) => v).map(([k,v]) => `<div class="prop-row"><span class="prop-label">${k}</span><span>${escapeHtml(v)}</span></div>`).join("")
        : "";

    presupuestoModalBody.innerHTML = `
        <div class="prop-row"><span class="prop-label">Nombre</span><span>${escapeHtml(p.nombre || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Email</span><span>${escapeHtml(p.email || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Teléfono</span><span>${escapeHtml(p.telefono || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">CUIT / DNI</span><span>${escapeHtml(p.cuit || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Negocio</span><span>${escapeHtml(p.negocio || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Rubro</span><span>${escapeHtml(p.businessType || "—")}</span></div>
        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        <div class="prop-row"><span class="prop-label">Tipo de sitio</span><span>${escapeHtml(TYPE_LABELS[p.siteType] || p.siteType || "—")}</span></div>
        ${_planRowsHTML(pagoPres ? { ...planPres, modalidad: pagoPres.modalidad } : planPres)}
        <div class="prop-row"><span class="prop-label">Estado del pago</span><span>${!pagoPres
            ? "⏳ " + escapeHtml(p.paymentStatus || "pendiente")
            : pagoPres.sena ? `✅ Seña de ${fmtMoney(pagoPres.sena)} pagada`
            : pagoPres.primerPago ? `✅ Primer pago de ${fmtMoney(pagoPres.primerPago)} pagado (modelo anterior)`
            : `✅ Suscripto al servicio de ${fmtMoney(pagoPres.mensual)}/mes`}</span></div>
        <div class="prop-row"><span class="prop-label">Payment ID</span><span class="muted" style="font-size:12px">${escapeHtml(p.paymentId || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Objetivos</span><span>${yorn(formatObjetivosValue(p.objectives))}</span></div>
        <div class="prop-row"><span class="prop-label">Funcionalidades</span><span>${yorn(formatFuncionalidadesValue(p.functionalities))}</span></div>
        <div class="prop-row"><span class="prop-label">Páginas</span><span>${escapeHtml(p.pages || "—")}</span></div>
        ${Array.isArray(p.extras) && p.extras.length ? `<div class="prop-row prop-row-block"><span class="prop-label">Adicionales pagos</span><p class="prop-text">${p.extras.map(e => escapeHtml(e.name + " — $" + Number(e.price).toLocaleString("es-AR"))).join("<br>")}</p></div>` : ""}
        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        <div class="prop-row"><span class="prop-label">Brief recibido</span><span>${p.briefCompleted ? "✅ Sí" : "❌ No"}</span></div>
        ${p.briefCompleted ? `
        <div class="prop-row"><span class="prop-label">Logo</span><span>${p.logoUrl && p.logoUrl.startsWith('http') ? `<a href="${escapeHtml(p.logoUrl)}" target="_blank" style="color:#60A5FA">Ver logo ↗</a>` : (p.logoNombre || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Colores</span><span>${escapeHtml(p.colores || "—")}</span></div>
        ${p.coloresDesc ? `<div class="prop-row prop-row-block"><span class="prop-label">Estilo de colores</span><p class="prop-text">${escapeHtml(p.coloresDesc)}</p></div>` : ""}
        <div class="prop-row"><span class="prop-label">Tipografía</span><span>${escapeHtml(p.tipografia || "—")}</span></div>
        ${p.paginas ? `<div class="prop-row prop-row-block"><span class="prop-label">Páginas / secciones</span><p class="prop-text">${escapeHtml(p.paginas)}</p></div>` : ""}
        ${p.textos ? `<div class="prop-row prop-row-block"><span class="prop-label">Textos</span><p class="prop-text">${escapeHtml(p.textos)}</p></div>` : ""}
        ${p.referencias ? `<div class="prop-row prop-row-block"><span class="prop-label">Referencias</span><p class="prop-text">${escapeHtml(p.referencias)}</p></div>` : ""}
        ${socialRows}
        ${p.observaciones ? `<div class="prop-row prop-row-block"><span class="prop-label">Observaciones</span><p class="prop-text">${escapeHtml(p.observaciones)}</p></div>` : ""}
        ` : ""}
    `;
    presupuestoModal.hidden = false;
}

async function presupuestoToCliente(id) {
    const p = presupuestos.find(x => x.id === id);
    if (!p) return;
    if (!confirm(`Pasar "${p.nombre || p.negocio || "este presupuesto"}" a Seguimiento?`)) return;
    /* Pagó desde /presupuesto/ por Mercado Pago (dos modalidades, 15-sep-2026): lo que
       pagó lo dice _pagoDePresupuesto. La seña del pago único queda cobrada, con la
       fecha del pago; la suscripción mensual queda pendiente hasta que figure en
       Mantenimiento; el primer pago del 10 al 14-sep-2026 queda como en ese modelo. Sin
       pago, queda la modalidad que eligió en la calculadora ("" si no eligió). */
    const plan = planDe(p);
    const pagadoAt = p.paymentStatus === "approved" ? (mantToDate(p.createdAt) || new Date()) : null;
    const pago = pagadoAt ? _pagoDePresupuesto(p, plan) : null;
    const primerPago = pago ? pago.primerPago : 0;
    const senaCobrada = pago ? pago.sena : 0;
    const precioUnico = senaCobrada && !p.sinPrecio ? (_num(p.precioUnico) || _num(p.totalPrice) || plan.unico) : 0;
    try {
        await addDoc(collection(db, "clientes"), {
            nombre:         p.nombre || p.negocio || "",
            proyecto:       (TYPE_LABELS[p.siteType] || p.siteType || "") + (p.businessType ? " · " + p.businessType : ""),
            telefono:       p.telefono || "",
            email:          /@/.test(p.email || "") ? p.email.trim() : "",
            estadoCliente:  "seguimiento1",
            hablarleElDia:  "",
            planLabel:         plan.label,
            modalidad:         pago ? pago.modalidad : plan.modalidad,
            // ── Servicio mensual (el primer pago solo en un pago del 10 al 14-sep-2026) ──
            primerPago,
            primerPagoAt:      primerPago ? pagadoAt : null,
            montoMensual:      plan.mensual,
            estadoSuscripcion: "pendiente",
            suscripcionDesde:  primerPago ? _sumarDias(pagadoAt, DIAS_HASTA_EL_PLAN) : null,
            preapprovalId:     "",
            // ── Pago único: el precio y la seña cobrada. En un cliente mensual, valorTotal = primer pago (compatibilidad) ──
            valorTotal:     senaCobrada ? precioUnico : primerPago,
            abono:          senaCobrada || primerPago,
            ...(senaCobrada ? { senaAt: pagadoAt, cobros: [{ at: pagadoAt, monto: senaCobrada, tipo: "sena" }] } : {}),
            notas:          "",
            presupuestoId:  id,
            siteType:        p.siteType || "",
            businessType:    p.businessType || "",
            functionalities: p.functionalities || [],
            contactoNombre: p.nombre || "",
            colores:        p.colores || "",
            tipografias:    p.tipografia || "",
            referencias:    p.referencias || "",
            logoUrl:        p.logoUrl || "",
            logoNombre:     p.logoNombre || "",
            extra:          p.observaciones || "",
            createdAt:      serverTimestamp(),
            createdBy:      currentUser?.uid || null
        });
        alert(`✅ "${p.nombre || p.negocio}" quedó en Seguimiento con el plan ${plan.label || "sin definir"}` +
            (senaCobrada ? `: plan anual${precioUnico ? ` de ${fmtMoney(precioUnico)}` : ""}, con la seña de ${fmtMoney(senaCobrada)} registrada.`
                : primerPago ? ` y el primer pago de ${fmtMoney(primerPago)} registrado. El plan mensual arranca el ${mantLongDate(_sumarDias(pagadoAt, DIAS_HASTA_EL_PLAN))}.`
                : pago ? `: plan mensual de ${fmtMoney(plan.mensual)}. La suscripción queda pendiente hasta que figure en Mantenimiento.`
                : "."));
    } catch (err) {
        console.error(err);
        alert("Error: " + err.message);
    }
}

async function removePresupuesto(id) {
    const p = presupuestos.find(x => x.id === id);
    if (!p) return;
    if (!confirm(`¿Eliminar el presupuesto de "${p.nombre || p.negocio || "este cliente"}"?`)) return;
    try {
        await deleteDoc(doc(db, "presupuestos", id));
    } catch (err) {
        console.error(err);
        alert("Error al eliminar: " + err.message);
    }
}

// --- Leads (Presupuestos sin pago) ---
const leadModal      = document.getElementById("leadModal");
const leadModalBody  = document.getElementById("leadModalBody");
const leadModalTitle = document.getElementById("leadModalTitle");
const searchLeadsInput = document.getElementById("searchLeads");

document.getElementById("closeLeadModalBtn").addEventListener("click", () => { leadModal.hidden = true; });
leadModal.addEventListener("click", (e) => { if (e.target === leadModal && !window.getSelection().toString().length) leadModal.hidden = true; });
searchLeadsInput.addEventListener("input", renderLeads);

function renderLeads() {
    const tbody = document.getElementById("leadsTbody");
    const term  = searchLeadsInput.value.trim().toLowerCase();
    const list  = term
        ? leads.filter(l =>
            (l.businessType || "").toLowerCase().includes(term) ||
            (l.siteType     || "").toLowerCase().includes(term) ||
            (l.phone        || "").toLowerCase().includes(term))
        : leads;

    if (list.length === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No hay presupuestos${term ? " para esa búsqueda" : " calculados aún"}.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(l => {
        const fecha = l.createdAt?.toDate
            ? l.createdAt.toDate().toLocaleDateString("es-AR", { day:"2-digit", month:"2-digit", year:"numeric" })
            : "—";
        const typeLabel  = TYPE_LABELS[l.siteType] || l.siteType || "—";
        const plan       = planDe(l);
        const linkedBoceto = propuestas.find(p => p.presupuestoId === l.id);
        const bocetoBadge  = linkedBoceto
            ? `<span style="color:#4ade80;font-weight:700">✓ Recibido</span>`
            : `<span style="color:#9CA3AF">—</span>`;
        const phoneDisplay = l.phone
            ? `<a href="https://wa.me/${l.phone.replace(/\D/g,'')}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none" title="Abrir WhatsApp">${escapeHtml(l.phone)}</a>`
            : `<span style="color:#9CA3AF">—</span>`;

        return `
            <tr class="client-row" data-row-lead-id="${l.id}" style="cursor:pointer">
                <td>${escapeHtml(fecha)}</td>
                <td>${escapeHtml(l.businessType || "—")}</td>
                <td class="col-telefono">${phoneDisplay}</td>
                <td>${escapeHtml(typeLabel)}</td>
                <td>
                    <div>${escapeHtml(plan.label || "Sin definir")}</div>
                    <div class="muted" style="font-size:12px;white-space:nowrap">${_planMontosTexto(plan)}</div>
                </td>
                <td class="center">${bocetoBadge}</td>
                <td class="actions-col">
                    <button class="btn-ghost" data-lead-id="${l.id}" style="font-size:13px">Ver →</button>
                    <button class="icon-btn delete" data-lead-del="${l.id}" title="Eliminar">🗑</button>
                </td>
            </tr>`;
    }).join("");

    tbody.querySelectorAll("[data-row-lead-id]").forEach(row => {
        row.addEventListener("click", (e) => {
            if (e.target.closest("button, .actions-col")) return;
            if (window.getSelection().toString().length > 0) return;
            openLeadModal(row.dataset.rowLeadId);
        });
    });
    tbody.querySelectorAll("[data-lead-id]").forEach(btn => {
        btn.addEventListener("click", () => openLeadModal(btn.dataset.leadId));
    });
    tbody.querySelectorAll("[data-lead-del]").forEach(btn => {
        btn.addEventListener("click", () => removeLead(btn.dataset.leadDel));
    });
}

function openLeadModal(id) {
    const l = leads.find(x => x.id === id);
    if (!l) return;
    leadModalTitle.textContent = (l.businessType || "Presupuesto") + " — " + (TYPE_LABELS[l.siteType] || l.siteType || "");

    const yorn = v => v ? escapeHtml(Array.isArray(v) ? v.join(", ") : String(v)) : `<span class="muted">—</span>`;
    const linkedBoceto = propuestas.find(p => p.presupuestoId === id);

    const boCetoSection = linkedBoceto ? `
        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--accent-green,#4ade80);margin-bottom:8px">Boceto vinculado</div>
        <div class="prop-row"><span class="prop-label">Negocio</span><span>${escapeHtml(linkedBoceto.nombre_negocio || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Contacto</span><span>${escapeHtml(linkedBoceto.nombre || linkedBoceto.contacto_nombre || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Teléfono</span><span>${escapeHtml(linkedBoceto.telefono || linkedBoceto.contacto_cel || "—")}</span></div>
        <div class="prop-row"><span class="prop-label">Fecha boceto</span><span>${escapeHtml(linkedBoceto.fecha || "—")}</span></div>
    ` : `
        <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0">
        <div class="muted" style="font-size:13px">Sin boceto vinculado aún.</div>
    `;

    leadModalBody.innerHTML = `
        <div class="prop-row"><span class="prop-label">Rubro</span><span>${escapeHtml(l.businessType || "—")}</span></div>
        ${l.phone ? `<div class="prop-row"><span class="prop-label">Teléfono / WhatsApp</span><span><a href="https://wa.me/${l.phone.replace(/\D/g,'')}" target="_blank" rel="noopener" style="color:#4ade80">${escapeHtml(l.phone)}</a></span></div>` : ""}
        <div class="prop-row"><span class="prop-label">Tipo de sitio</span><span>${escapeHtml(TYPE_LABELS[l.siteType] || l.siteType || "—")}</span></div>
        ${_planRowsHTML(planDe(l))}
        ${l.catalogQty ? `<div class="prop-row"><span class="prop-label">Catálogo</span><span>${escapeHtml(PRESUPUESTO_CATALOGO_QTY_LABELS[l.catalogQty] || l.catalogQty)}</span></div>` : ""}
        <div class="prop-row"><span class="prop-label">Objetivos</span><span>${yorn(formatObjetivosValue(l.objectives))}</span></div>
        <div class="prop-row"><span class="prop-label">Funcionalidades</span><span>${yorn(formatFuncionalidadesValue(l.functionalities))}</span></div>
        ${Array.isArray(l.extras) && l.extras.length ? `<div class="prop-row prop-row-block"><span class="prop-label">Adicionales</span><p class="prop-text">${l.extras.map(e => escapeHtml(e.name + " — $" + Number(e.price).toLocaleString("es-AR"))).join("<br>")}</p></div>` : ""}
        ${boCetoSection}
    `;
    leadModal.hidden = false;
}

async function removeLead(id) {
    const l = leads.find(x => x.id === id);
    if (!l) return;
    if (!confirm(`¿Eliminar este presupuesto de "${l.businessType || "rubro desconocido"}"?`)) return;
    try {
        await deleteDoc(doc(db, "presupuestos", id));
    } catch (err) {
        console.error(err);
        alert("Error al eliminar: " + err.message);
    }
}

// --- Calendario ---
const MONTHS_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function getDemosForDate(dateStr) {
    return clients.filter(c => {
        const e = getEstado(c);
        return (e === "seguimiento1" || e === "seguimiento2" || e === "seguimiento3") && c.hablarleElDia === dateStr;
    });
}

function getDemosByStatus(dateStr, status) {
    return clients.filter(c => getEstado(c) === status && c.hablarleElDia === dateStr);
}

/* A quién hablarle ese día (4-nov): los de Seguimientos con «Hablarle el día» en esa fecha.
   Stand by no cuenta (está en pausa a propósito). */
const ESTADOS_HABLAR = ["seguimiento1", "seguimiento2", "seguimiento3", "ultimo-mensaje"];
/* 6-nov (Pablo): "en calendario sacá todo lo que sea «hablarle el día», solo molesta". El Calendario ya no
   lo muestra (ni el número del día, ni Próximos 7 días, ni los atrasados, ni el detalle); la fecha sigue
   en Seguimientos. Para volver, sacar el corte. */
const CAL_MUESTRA_HABLAR = false;
function aQuienHablar(dateStr) {
    if (!CAL_MUESTRA_HABLAR) return [];
    return clients.filter(c => ESTADOS_HABLAR.includes(getEstado(c)) && c.hablarleElDia === dateStr);
}

/* Calendario → Intentos de cobro (Pablo, 24-oct: "una pestaña que detalle los cobros e intentos de cobro de
   suscripciones"). Cada cobro mensual de cada suscripción de Mercado Pago (admin/api/intentos-cobro.php) con
   su estado: cobrado, rechazado y reintentando ("Intento 1 de 4" en MP, con el próximo reintento), rechazado
   sin más reintentos, programado o devuelto. Se pide una vez al abrir el Calendario (tarda unos 10 s: una
   consulta por suscripción) y con "Actualizar". */
let calVista = "calendario";
let intentosCobro = null;
let intentosCobroError = "";
let intentosCobroCargando = false;
let intentosFiltro = "todos";
let intentosBusqueda = "";
const MP_RECHAZO_TEXTO = {
    insufficient_amount: "fondos insuficientes", cc_rejected_insufficient_amount: "fondos insuficientes",
    cc_rejected_card_disabled: "tarjeta deshabilitada", card_disabled: "tarjeta deshabilitada",
    cc_rejected_high_risk: "rechazado por riesgo", rejected_high_risk: "rechazado por riesgo", high_risk: "rechazado por riesgo",
    cc_rejected_other_reason: "rechazado por el banco", other_reason: "rechazado por el banco",
    cc_rejected_call_for_authorize: "el banco pide autorizarlo", call_for_authorize: "el banco pide autorizarlo",
    cc_rejected_bad_filled_security_code: "código de seguridad mal cargado", cc_rejected_bad_filled_date: "vencimiento mal cargado",
    cc_rejected_bad_filled_other: "datos de la tarjeta mal cargados", cc_rejected_max_attempts: "demasiados intentos",
    cc_rejected_duplicated_payment: "pago duplicado", cc_rejected_blacklist: "tarjeta bloqueada", cc_rejected_card_error: "error de la tarjeta",
};
const MP_REINTENTOS = 4;   // MP muestra "Intento 1 de 4"

/* Las charlas del bot en las que se mandó un link de suscripción, con cuándo y de qué monto
   (wabot/admin.php?accion=links_pago_json): para sugerir de qué chat es cada primer pago rechazado. Si
   falla, los intentos se ven igual, sin la sugerencia. */
let linksPago = null;
async function cargarLinksPago() {
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* el fetch de abajo falla con 401/403 */ }
        const res = await fetch("../wabot/admin.php?accion=links_pago_json", { credentials: "same-origin" });
        if (res.ok) linksPago = await res.json();
    } catch (err) {
        console.warn("No se pudieron traer los links de pago del bot:", err);
    }
}

/* El chat de quien intentó suscribirse (Pablo, 24-oct: "vincular los rechazados con el chat de la persona, o
   al menos sugerir por nombre y tiempo de cuando se le dio el enlace y cuando se rechazó"). Entre las charlas
   con un link mandado hasta 7 días antes del intento: primero la que comparte el nombre con el de Mercado
   Pago, después la que recibió el link de ese monto, y la más cercana en el tiempo.
   → { chat, porNombre, mismoMonto, horas } | null */
function _chatDeIntento(nombreMp, monto, cuando) {
    if (!linksPago?.length) return null;
    const t = cuando.getTime() / 1000;
    let mejor = null;
    for (const chat of linksPago) {
        const antes = (chat.links || []).filter(l => l.ts <= t + 600 && l.ts >= t - 7 * 86400);
        if (!antes.length) continue;
        const ultimo = Math.max(...antes.map(l => l.ts));
        const c = {
            chat,
            enComun: _nombresEnComun(_palabrasNombre(chat.nombre, chat.negocio), nombreMp),
            mismoMonto: antes.some(l => l.monto === monto),
            horas: Math.max(0, (t - ultimo) / 3600),
        };
        // Sin el nombre, solo por monto y hora: hasta 2 días entre el link y el intento.
        if (!c.enComun && (!c.mismoMonto || c.horas > 48)) continue;
        const gana = !mejor || c.enComun - mejor.enComun || c.mismoMonto - mejor.mismoMonto || mejor.horas - c.horas;
        if (gana === true || gana > 0) mejor = c;
    }
    return mejor && { chat: mejor.chat, porNombre: mejor.enComun > 0, mismoMonto: mejor.mismoMonto, horas: mejor.horas };
}

async function cargarIntentosCobro() {
    if (intentosCobroCargando) return;
    intentosCobroCargando = true;
    intentosCobroError = "";
    if (activeTab === "mantenimiento" && mantPlan === "lista") renderIntentosCobro();
    try {
        const [datos] = await Promise.all([llamarFacturacion("lista", null, {}, "intentos-cobro.php"), cargarLinksPago()]);
        intentosCobro = datos.cobros || [];
    } catch (err) {
        console.error(err);
        intentosCobroError = err.message;
    } finally {
        intentosCobroCargando = false;
        _contarIntentos();
        if (activeTab === "mantenimiento") renderMantenimiento();
    }
}

// En qué quedó cada cobro: clase para filtrar y texto.
function _intentoEstado(c) {
    const motivo = MP_RECHAZO_TEXTO[c.motivo || c.pagoDetalle] || (c.motivo || c.pagoDetalle || "").replace(/_/g, " ");
    if (c.pagoEstado === "approved") return { clase: "cobrado", texto: "✓ Cobrado" };
    if (c.pagoEstado === "refunded" || c.pagoEstado === "charged_back") return { clase: "devuelto", texto: c.pagoEstado === "refunded" ? "↩ Devuelto" : "↩ Contracargo" };
    const sigue = c.estado === "scheduled" && c.estadoSuscripcion !== "cancelled";
    if (c.pagoEstado === "rejected" && sigue) {
        return { clase: "reintentando", texto: `⏳ Rechazado · intento ${c.intento || 1} de ${MP_REINTENTOS}`, motivo,
            proximo: c.proximoReintento, vence: c.vence };
    }
    if (c.pagoEstado === "rejected") return { clase: "rechazado", texto: "✕ Rechazado", motivo,
        nota: c.estadoSuscripcion === "cancelled" ? "la suscripción se canceló" : "sin más reintentos" };
    if (sigue) return { clase: "programado", texto: "Programado" };
    return { clase: "rechazado", texto: "✕ No se cobró", nota: c.estadoSuscripcion === "cancelled" ? "la suscripción se canceló" : c.estado };
}

/* Con qué pagó ese cobro (25-oct): "💳 Crédito Visa ···· 4321", "Dinero en cuenta"… "" si MP no lo dio
   (un reintento rechazado sin pago, o todavía no consultado). */
const MP_TIPO_PAGO = { credit_card: "Crédito", debit_card: "Débito", prepaid_card: "Prepaga", account_money: "Dinero en cuenta", ticket: "Efectivo", bank_transfer: "Transferencia" };
const MP_MARCA = { visa: "Visa", master: "Mastercard", amex: "Amex", naranja: "Naranja", cabal: "Cabal", maestro: "Maestro", debvisa: "Visa", debmaster: "Mastercard", debcabal: "Cabal", argencard: "Argencard", tarshop: "Tarjeta Shopping", cencosud: "Cencosud", cmr: "CMR", diners: "Diners" };
function _medioPagoTexto(c) {
    if (!c) return "";
    if (c.tipoPago === "account_money" || c.marca === "account_money") return "💰 Dinero en cuenta";
    if (!c.tipoPago && !c.marca) return "";
    const tipo = MP_TIPO_PAGO[c.tipoPago] || "";
    const marca = MP_MARCA[c.marca] || (c.marca ? c.marca.charAt(0).toUpperCase() + c.marca.slice(1) : "");
    const tarjeta = /card/.test(c.tipoPago) || c.ultimos4;
    return [tarjeta ? "💳" : "", tipo, marca, c.ultimos4 ? `···· ${c.ultimos4}` : ""].filter(Boolean).join(" ");
}
function _medioPagoHTML(c) {
    const t = _medioPagoTexto(c);
    if (!t) return "";
    return `<div class="muted" style="font-size:12px">${escapeHtml(t)}${c.titular ? ` · titular: ${escapeHtml(c.titular)}` : ""}</div>`;
}

function _contarIntentos() {
    const el = document.getElementById("calCountIntentos");
    if (!el) return;
    const n = (intentosCobro || []).filter(c => _intentoEstado(c).clase === "reintentando").length;
    el.textContent = n;
    el.hidden = !n;
}

/* Qué número de cobro es cada uno dentro de su suscripción (1 = el alta). MP no los numera: van por fecha. */
function _intentosNumerados() {
    const nro = new Map();
    const porSub = new Map();
    for (const c of (intentosCobro || [])) {
        if (!porSub.has(c.suscripcion)) porSub.set(c.suscripcion, []);
        porSub.get(c.suscripcion).push(c);
    }
    for (const lista of porSub.values()) {
        lista.slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))).forEach((c, i) => nro.set(c, i + 1));
    }
    return nro;
}

/* Los que intentaron suscribirse y les rebotó el primer pago (Pablo, 24-oct: "de los rechazados primer pago,
   vincularlos con los que pagan por afuera, para saber quiénes quedaron sin suscribir"). Se agrupan por el
   nombre en Mercado Pago (suelen probar varias veces seguidas); si esa persona tiene después algún cobro
   aprobado, se terminó suscribiendo. A los que no, se les busca el cliente entre los mensuales sin
   suscripción en MP (pagan por afuera o no aparecen): primero por nombre, después por monto y fecha.
   [{ clave, nombre, monto, primero, ultimo, intentos, motivo, seSuscribio, k (el mensual del cruce) | null }]. */
function _altasRechazadas() {
    if (!intentosCobro) return [];
    const nro = _intentosNumerados();
    const clave = n => String(n || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const aprobados = new Set(intentosCobro.filter(c => c.pagoEstado === "approved").map(c => clave(c.nombre)));
    // A veces MP manda el nombre tapado ("n****** v******" = natalia ventura, 18-sep): vale la inicial y el largo de cada palabra.
    const tapado = (t, n) => { const a = t.split(" "), b = n.split(" "); return a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p.length === b[i].length); };
    const seSuscribio = k => aprobados.has(k) || (k.includes("*") && [...aprobados].some(n => tapado(k, n)));
    const grupos = new Map();
    for (const c of intentosCobro) {
        // También el alta que se cobró y se devolvió con la suscripción cancelada (Brenda, Walter, 22-oct): tampoco quedó suscripto.
        const devuelto = c.pagoEstado === "refunded" && c.estadoSuscripcion === "cancelled";
        if (nro.get(c) !== 1 || !(devuelto || (_intentoEstado(c).clase === "rechazado" && c.pagoEstado === "rejected"))) continue;
        const k = clave(c.nombre) || c.suscripcion;
        const fecha = new Date(c.fecha);
        const g = grupos.get(k) || { clave: k, nombre: c.nombre, monto: Number(c.monto) || 0, primero: fecha, ultimo: fecha, intentos: 0, motivo: "", seSuscribio: seSuscribio(k), k: null };
        g.intentos++;
        if (fecha < g.primero) g.primero = fecha;
        if (fecha >= g.ultimo) { g.ultimo = fecha; g.monto = Number(c.monto) || g.monto; g.motivo = devuelto ? "se cobró y se devolvió" : _intentoEstado(c).motivo || g.motivo; }
        grupos.set(k, g);
    }
    const lista = [...grupos.values()];
    // El chat en el que se le mandó el link (24-oct).
    for (const g of lista) g.chat = _chatDeIntento(g.nombre, g.monto, g.ultimo);
    if (ingresosMp) {
        const libres = _cruceMercadoPago().filter(k => k.porFuera || !k.sub);
        // Ese chat es el de este cliente: la ficha que se le presentó o el mismo WhatsApp.
        const esSuChat = (chat, k) => !!chat && ((k.esCliente && chat.cliente_id === k.ref.id)
            || [k.ref.telefono, k.ref.whatsapp].some(t => { const a = cleanArgPhone(t); return a.length >= 8 && a === cleanArgPhone(chat.tel_whatsapp); }));
        const pares = [];
        for (const g of lista.filter(g => !g.seSuscribio)) {
            for (const k of libres) {
                const porChat = esSuChat(g.chat?.chat, k);
                const enComun = _nombresEnComun(k.palabras, g.nombre);
                const dias = Math.abs(g.ultimo - k.desde) / 86400000;
                if (porChat || (enComun > 0 ? dias <= 45 : k.monto === g.monto && dias <= 5)) pares.push({ g, k, porChat, enComun, dias, mismoMonto: k.monto === g.monto });
            }
        }
        pares.sort((a, b) => b.porChat - a.porChat || b.enComun - a.enComun || b.mismoMonto - a.mismoMonto || a.dias - b.dias);
        const usados = new Set();
        for (const p of pares) {
            if (p.g.k || usados.has(p.k)) continue;
            p.g.k = p.k;
            p.g.porNombre = p.enComun > 0 || (p.porChat && p.g.chat.porNombre);
            p.g.porChat = p.porChat;
            usados.add(p.k);
        }
    }
    return lista.sort((a, b) => b.ultimo - a.ultimo);
}

function renderIntentosCobro() {
    const cont = document.getElementById("calVistaIntentos");
    if (!cont) return;
    if (!intentosCobro) {
        cont.innerHTML = intentosCobroError
            ? `<div class="factura-error">No se pudieron traer los cobros de Mercado Pago: ${escapeHtml(intentosCobroError)}. <button type="button" class="btn-ghost" data-intentos-actualizar>Reintentar</button></div>`
            : `<p class="muted">Trayendo de Mercado Pago los cobros de cada suscripción… (tarda unos segundos)</p>`;
        return;
    }
    // Quién es cada suscripción: el cliente que le tocó en el cruce (vinculado o sugerido).
    const quien = new Map((ingresosMp ? _cruceMercadoPago() : []).filter(k => k.sub).map(k => [k.sub.id, k]));
    // Alta o renovación (Pablo, 24-oct): el primer cobro de cada suscripción es el alta; los demás, de una que
    // ya estaba dada de alta.
    const nroCobro = _intentosNumerados();
    const rebotes = _altasRechazadas();
    const sinSuscribir = rebotes.filter(g => !g.seSuscribio);
    const reboteDe = new Map(rebotes.map(g => [g.clave, g]));
    const claveNombre = n => String(n || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const filas = intentosCobro.map(c => {
        const k = quien.get(String(c.suscripcion));
        const nro = nroCobro.get(c) || 1;
        const rebote = nro === 1 && (c.pagoEstado === "rejected" || c.pagoEstado === "refunded") ? reboteDe.get(claveNombre(c.nombre) || c.suscripcion) : null;
        // El que rebotó y quedó sin suscribir toma el nombre del cliente que se le encontró.
        const kr = rebote && !rebote.seSuscribio ? rebote.k : null;
        return { c, e: _intentoEstado(c), negocio: k?.negocio || kr?.negocio || "", persona: k?.persona || kr?.persona || "", nro, rebote };
    });
    const cuenta = clase => filas.filter(f => f.e.clase === clase);
    const suma = l => l.reduce((a, f) => a + (Number(f.c.monto) || 0), 0);
    const mes = _diaDe(new Date()).slice(0, 7);
    const delMes = filas.filter(f => String(f.c.fecha).slice(0, 7) === mes);
    const nMes = clase => delMes.filter(f => f.e.clase === clase);
    const fh = iso => { if (!iso) return ""; const d = aAR(new Date(iso)); return `${fechaCortaJs(d).slice(0, 5)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
    const chips = [["todos", "Todos", filas.length], ["reintentando", "Reintentando", cuenta("reintentando").length], ["rechazado", "Rechazados", cuenta("rechazado").length],
        ["cobrado", "Cobrados", cuenta("cobrado").length], ["devuelto", "Devueltos", cuenta("devuelto").length], ["programado", "Programados", cuenta("programado").length]]
        .filter(([v, , n]) => n || v === "todos" || v === intentosFiltro);
    const quedoSin = f => f.rebote && !f.rebote.seSuscribio;
    const nSin = filas.filter(quedoSin).length;
    if (nSin || intentosFiltro === "sinsuscribir") chips.splice(3, 0, ["sinsuscribir", "Quedaron sin suscribir", nSin]);

    let lista = intentosFiltro === "todos" ? filas : intentosFiltro === "sinsuscribir" ? filas.filter(quedoSin) : filas.filter(f => f.e.clase === intentosFiltro);
    const comoPaga = k => k.porFuera ? "💵 paga por afuera" : "no aparece en Mercado Pago";
    const hace = h => h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`;
    const chatHtml = s => !s ? `<span class="muted">${linksPago ? "Sin chat con link de pago esos días" : "No se pudo leer el bot"}</span>` : `
        <div>${escapeHtml(s.chat.negocio || s.chat.nombre || s.chat.tel)}${s.chat.negocio && s.chat.nombre ? ` <span class="muted">· ${escapeHtml(s.chat.nombre)}</span>` : ""}</div>
        <div class="muted" style="font-size:12px">link${s.mismoMonto ? " de ese monto" : ""} mandado ${hace(s.horas)} antes · ${s.porNombre ? "mismo nombre" : "por monto y hora, a confirmar"}</div>
        <button type="button" class="mp-vinculo-btn" data-ver-chat="${escapeHtml(s.chat.tel)}" data-ver-chat-titulo="${escapeHtml(s.chat.negocio || s.chat.nombre || s.chat.tel)}">Ver chat</button>`;
    const bloqueSin = sinSuscribir.length ? `
        <details class="panel intentos-sin" open>
            <summary><strong>Quedaron sin suscribir (${sinSuscribir.length})</strong> <span class="muted">· les rebotó el primer pago (o se les devolvió) y no se volvieron a suscribir. Al lado, el cliente que les corresponde entre los que pagan por afuera o no aparecen en Mercado Pago</span></summary>
            <div class="table-wrapper"><table class="clients-table">
                <thead><tr><th>En Mercado Pago</th><th>Monto</th><th>Intentó</th><th>Motivo</th><th>Chat</th><th>Cliente</th></tr></thead>
                <tbody>${sinSuscribir.map(g => `<tr>
                    <td>${escapeHtml(g.nombre || "Sin nombre")}</td>
                    <td>${fmtMoney(g.monto)}</td>
                    <td>${escapeHtml(fh(g.ultimo.toISOString()))}${g.intentos > 1 ? `<div class="muted" style="font-size:12px">${g.intentos} intentos desde el ${escapeHtml(fechaCortaJs(g.primero).slice(0, 5))}</div>` : ""}</td>
                    <td class="intento-detalle">${escapeHtml(g.motivo || "—")}</td>
                    <td>${chatHtml(g.chat)}</td>
                    <td>${g.k ? `<div>${escapeHtml(g.k.negocio || g.k.persona || g.k.nombre)}</div><div class="muted" style="font-size:12px">${escapeHtml(comoPaga(g.k))} · ${g.porChat ? (g.chat.porNombre ? "por el chat" : "por el chat, a confirmar") : g.porNombre ? "por el nombre" : "por monto y fecha, a confirmar"}</div>` : `<span class="muted">No se encontró el cliente</span>`}</td>
                </tr>`).join("")}</tbody>
            </table></div>
        </details>` : "";
    const q = intentosBusqueda.trim().toLowerCase();
    if (q) lista = lista.filter(f => [f.negocio, f.persona, f.c.nombre].join(" ").toLowerCase().includes(q));

    cont.innerHTML = `
        <div class="stats-box stats-box--periods ingcal-stats">
            <div class="stat-item"><span class="stat-label">✓ Cobrado este mes</span><span class="stat-value">${fmtMoney(suma(nMes("cobrado")))}</span><span class="muted ingcal-stat-sub">${nMes("cobrado").length} cobro${nMes("cobrado").length === 1 ? "" : "s"}: ${nMes("cobrado").filter(f => f.nro === 1).length} de altas (${fmtMoney(suma(nMes("cobrado").filter(f => f.nro === 1)))}) y ${nMes("cobrado").filter(f => f.nro > 1).length} de los que ya estaban (${fmtMoney(suma(nMes("cobrado").filter(f => f.nro > 1)))})</span></div>
            <div class="stat-item"><span class="stat-label">⏳ Reintentando</span><span class="stat-value" style="${cuenta("reintentando").length ? "color:var(--warning)" : ""}">${fmtMoney(suma(cuenta("reintentando")))}</span><span class="muted ingcal-stat-sub">${cuenta("reintentando").length} cobro${cuenta("reintentando").length === 1 ? "" : "s"} rechazado${cuenta("reintentando").length === 1 ? "" : "s"} que MP vuelve a intentar</span></div>
            <div class="stat-item"><span class="stat-label">✕ Rechazados este mes</span><span class="stat-value" style="${nMes("rechazado").length ? "color:var(--danger)" : ""}">${nMes("rechazado").length}</span><span class="muted ingcal-stat-sub">sin más reintentos o con la suscripción cancelada · ${fmtMoney(suma(nMes("rechazado")))}</span></div>
            <div class="stat-item"><span class="stat-label">↩ Devuelto este mes</span><span class="stat-value">${fmtMoney(suma(nMes("devuelto")))}</span><span class="muted ingcal-stat-sub">${nMes("devuelto").length} ${nMes("devuelto").length === 1 ? "devolución" : "devoluciones"}</span></div>
        </div>
        ${bloqueSin}
        <div class="intentos-barra">
            ${chips.map(([v, l, n]) => `<button type="button" class="seg-chip${intentosFiltro === v ? " active" : ""}" data-intentos-filtro="${v}">${l} <span class="seg-chip-count">${n}</span></button>`).join("")}
            <input type="search" class="intentos-buscar" data-intentos-buscar placeholder="Buscar cliente o nombre en Mercado Pago…" value="${escapeHtml(intentosBusqueda)}" autocomplete="off">
            <button type="button" class="btn-ghost intentos-actualizar" data-intentos-actualizar${intentosCobroCargando ? " disabled" : ""}>${intentosCobroCargando ? "Actualizando…" : "Actualizar"}</button>
        </div>
        <div class="table-wrapper">
            <table class="clients-table intentos-tabla">
                <thead><tr><th>Fecha</th><th>Quién</th><th>Monto</th><th>Tipo</th><th>Estado</th><th>Detalle</th></tr></thead>
                <tbody>${lista.length ? lista.map(({ c, e, negocio, persona, nro, rebote }) => `
                    <tr>
                        <td>${escapeHtml(fh(c.fecha))}</td>
                        <td><div>${escapeHtml(negocio || persona || c.nombre || "Sin nombre")}</div><div class="muted" style="font-size:12px">${escapeHtml([negocio && persona ? persona : "", negocio || persona ? `MP: ${c.nombre}` : "sin cliente asignado"].filter(Boolean).join(" · "))}</div></td>
                        <td>${fmtMoney(Number(c.monto) || 0)}${_medioPagoHTML(c)}</td>
                        <td>${nro === 1
                            ? `<span class="intento-tipo intento-tipo--alta" title="El primer cobro de la suscripción">Alta · 1er pago</span>`
                            : `<span class="intento-tipo" title="Una suscripción que ya estaba dada de alta">Ya suscripto · ${nro}º pago</span>`}</td>
                        <td><span class="intento-estado intento-estado--${e.clase}">${escapeHtml(e.texto)}</span></td>
                        <td class="intento-detalle">${[
                            e.motivo ? `Motivo: ${escapeHtml(e.motivo)}` : "",
                            e.proximo ? `Próximo reintento: ${escapeHtml(fh(e.proximo))}` : "",
                            e.vence ? `Último día para cobrarlo: ${escapeHtml(fechaCortaJs(new Date(e.vence)).slice(0, 5))}` : "",
                            e.nota ? escapeHtml(e.nota.charAt(0).toUpperCase() + e.nota.slice(1)) : "",
                            rebote ? (rebote.seSuscribio ? `<span class="intento-ok">Después se suscribió</span>`
                                : `<span class="intento-sin">Quedó sin suscribir${rebote.k ? ` · ${escapeHtml(comoPaga(rebote.k))}` : ""}</span>`) : "",
                            rebote?.chat ? `Chat: ${chatHtml(rebote.chat)}` : "",
                        ].filter(Boolean).map(t => `<div>${t}</div>`).join("") || `<span class="muted">—</span>`}</td>
                    </tr>`).join("") : `<tr class="empty-row"><td colspan="6">${q ? "Nada con esa búsqueda." : "No hay cobros en este filtro."}</td></tr>`}
                </tbody>
            </table>
        </div>`;
}

/* «Ver demo» sin cambiar de pestaña (Pablo, 11-nov): con la extensión de Gokywebs
   en Chrome (tools/chatgpt-zips/extension, admin-fondo.js) la demo se abre en una
   pestaña de fondo y uno se queda en el admin. Sin la extensión, o con Ctrl/rueda,
   el link hace lo de siempre. */
document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a.js-demo-fondo");
    if (!a || document.documentElement.dataset.gokyFondo !== "1") return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.postMessage({ gokyAbrirFondo: a.href }, location.origin);
});

document.addEventListener("click", (e) => {
    const vista = e.target.closest("[data-cal-vista]");
    if (vista) { calVista = vista.dataset.calVista; renderCal(); return; }   // (sin botones desde el 4-nov)
    const filtro = e.target.closest("[data-intentos-filtro]");
    if (filtro) { intentosFiltro = filtro.dataset.intentosFiltro; renderIntentosCobro(); return; }
    if (e.target.closest("[data-intentos-actualizar]")) cargarIntentosCobro();
    const verChat = e.target.closest("[data-ver-chat]");
    if (verChat) abrirChatModal(verChat.dataset.verChat, verChat.dataset.verChatTitulo);
});
document.addEventListener("input", (e) => {
    const b = e.target.closest("[data-intentos-buscar]");
    if (!b) return;
    intentosBusqueda = b.value;
    const pos = b.selectionStart;
    renderIntentosCobro();
    const nuevo = document.querySelector("[data-intentos-buscar]");
    nuevo?.focus();
    nuevo?.setSelectionRange(pos, pos);
});

function renderCal() {
    calMonthLabel.textContent = `${MONTHS_ES[calMonth]} ${calYear}`;
    const firstDow = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = (firstDow + 6) % 7;

    const today = new Date();
    const todayY = today.getFullYear();
    const todayM = today.getMonth();
    const todayD = today.getDate();

    // Cobros del mes (11-oct-2026): suscripciones, señas, saldos y cobros anuales por día.
    const calMes = _ymCal();
    const dias = ingresosPorDia(`${calMes}-31`);
    const resumen = document.getElementById("calResumen");
    if (resumen) resumen.innerHTML = _cobrosResumenHTML(calMes, dias);

    let html = `<div class="cal-day-names">
        <div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
    </div><div class="cal-days">`;

    for (let i = 0; i < startOffset; i++) {
        html += `<div class="cal-cell empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const hablar = aQuienHablar(dateStr);
        const tareasDelDia = tareas.filter(t => t.fecha === dateStr);
        const imp1 = tareasDelDia.filter(t => t.importancia == 1);
        const imp2 = tareasDelDia.filter(t => t.importancia == 2);
        const hasAny = tareasDelDia.length > 0;
        const isToday = todayY === calYear && todayM === calMonth && todayD === d;
        const cls = ["cal-cell", isToday ? "today" : "", hasAny ? "has-demos" : "", calSeleccion.has(dateStr) ? "cal-cell--sel" : ""].filter(Boolean).join(" ");
        let badges = "";
        if (imp2.length > 0) badges += `<span class="cal-badge badge-imp2">${imp2.length}</span>`;
        if (imp1.length > 0) badges += `<span class="cal-badge badge-imp1">${imp1.length}</span>`;
        if (hablar.length > 0) badges += `<span class="cal-badge badge-hablar" title="${hablar.length === 1 ? "1 persona a la que hablarle" : `${hablar.length} personas a las que hablarles`}: ${escapeHtml(hablar.map(c => c.nombre || c.proyecto).join(", "))}">${hablar.length}</span>`;
        html += `<div class="${cls}" data-date="${dateStr}" role="button" tabindex="0" aria-label="${d} de ${MONTHS_ES[calMonth]}${tareasDelDia.length ? `, ${tareasDelDia.length} tarea${tareasDelDia.length === 1 ? "" : "s"}` : ""}${hablar.length ? `, ${hablar.length} a quien hablarle` : ""}">
            <span class="cal-day-num">${d}</span>
            <div class="cal-cell-badges">${badges}</div>
            ${_cobrosCeldaHTML(dias.get(dateStr))}
        </div>`;
    }

    html += `</div>`;
    calGrid.innerHTML = html;
    calGrid.classList.toggle("cal-grid--eligiendo", calEligiendo);

    calGrid.querySelectorAll(".cal-cell[data-date]").forEach(cell => {
        cell.addEventListener("click", (e) => {
            if (calEligiendo) _elegirDiaCal(cell.dataset.date, e.shiftKey);
            else openDayModal(cell.dataset.date);
        });
        // Teclado (4-nov): Enter o espacio abren el día como el clic.
        cell.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            cell.click();
        });
    });
    _renderCalSuma();
    renderCalProximos();
}

/* Próximos 7 días (4-nov): lo que viene, sin tener que abrir cada día — tareas, a quién hablarle
   y lo que falta cobrar —, más los seguimientos que quedaron atrasados. Tocar un día abre su detalle. */
function renderCalProximos() {
    const cont = document.getElementById("calProximos");
    if (!cont) return;
    const base = new Date();
    const dias = [];
    for (let i = 0; i < 7; i++) dias.push(ymdLocal(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)));
    const cobros = ingresosPorDia(dias[6]);
    const atrasados = !CAL_MUESTRA_HABLAR ? [] : clients.filter(c => ESTADOS_HABLAR.includes(getEstado(c)) && c.hablarleElDia && c.hablarleElDia < dias[0]);
    const nombreDia = (ymd, i) => i === 0 ? "Hoy" : i === 1 ? "Mañana"
        : new Date(`${ymd}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric" });
    const grupos = dias.map((ymd, i) => {
        const t = tareas.filter(x => x.fecha === ymd).sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99"));
        const h = aQuienHablar(ymd);
        const c = (cobros.get(ymd) || []).filter(it => !it.cobrado);
        if (!t.length && !h.length && !c.length) return "";
        const totalCobros = c.reduce((a, it) => a + it.monto, 0);
        return `<div class="prox-dia">
            <button type="button" class="prox-dia-cab" data-prox-dia="${ymd}"><span>${escapeHtml(nombreDia(ymd, i))}</span>${totalCobros ? `<span class="prox-dia-plata">${fmtMoney(totalCobros)} a cobrar</span>` : ""}</button>
            <ul class="prox-lista">
                ${t.map(x => `<li><span class="prox-ico ${x.importancia == 2 ? "badge-imp2" : "badge-imp1"}"></span><span>${x.hora ? `<b>${escapeHtml(x.hora)}</b> ` : ""}${escapeHtml(x.texto)}</span></li>`).join("")}
                ${h.map(x => `<li><span class="prox-ico badge-hablar"></span><span>Hablarle a ${escapeHtml(x.nombre || x.proyecto || "—")}${x.proyecto && x.nombre ? ` <small>${escapeHtml(x.proyecto)}</small>` : ""}</span></li>`).join("")}
                ${c.map(it => `<li class="prox-cobro"><span class="prox-ico prox-ico--plata"></span><span class="prox-cobro-txt">${escapeHtml(it.negocio || it.persona || it.nombre || it.tipo)} <small>${fmtMoney(it.monto)}${it.atrasada ? " · atrasada" : ""}${it.vencido ? ` · ${_cobroVencioTexto(it)}` : ""}</small> ${_cobroOrigenChip(it)}</span>${_cobroAccionHTML(it)}</li>`).join("")}
            </ul>
        </div>`;
    }).join("");
    cont.innerHTML = `
        <div class="card2-head"><h2>Próximos 7 días</h2></div>
        ${atrasados.length ? `<button type="button" class="prox-atrasados" data-prox-atrasados>
            <strong>${atrasados.length}</strong> seguimiento${atrasados.length === 1 ? "" : "s"} atrasado${atrasados.length === 1 ? "" : "s"}
            <small>${escapeHtml(atrasados.slice(0, 3).map(c => c.nombre || c.proyecto).join(", "))}${atrasados.length > 3 ? "…" : ""}</small></button>` : ""}
        ${grupos || `<p class="fx-vacio">Nada agendado para esta semana.</p>`}`;
    cont.querySelectorAll("[data-prox-dia]").forEach(b => b.addEventListener("click", () => openDayModal(b.dataset.proxDia)));
    cont.querySelector("[data-prox-atrasados]")?.addEventListener("click", () => document.querySelector('.tab-btn[data-tab="seguimientos"]')?.click());
}

function _elegirDiaCal(ymd, rango) {
    if (rango && calUltimoElegido && calUltimoElegido !== ymd) {
        const [desde, hasta] = [calUltimoElegido, ymd].sort();
        for (let f = _fechaMp(desde), dia = desde; dia <= hasta; f.setDate(f.getDate() + 1), dia = _ymdDelMes(f.getFullYear(), f.getMonth(), f.getDate())) {
            calSeleccion.add(dia);
        }
    } else if (calSeleccion.has(ymd)) calSeleccion.delete(ymd);
    else calSeleccion.add(ymd);
    calUltimoElegido = ymd;
    // Solo cambian las marcas y el recuadro: la grilla queda como está.
    calGrid.querySelectorAll(".cal-cell[data-date]").forEach(c => c.classList.toggle("cal-cell--sel", calSeleccion.has(c.dataset.date)));
    _renderCalSuma();
}

/* El recuadro de la izquierda: las suscripciones (Mercado Pago y mensuales a mano, lo
   mismo que la celda pinta en azul) de los días elegidos, lo que ya entró y lo que falta. */
function _renderCalSuma() {
    const box = document.getElementById("calSuma");
    if (!box) return;
    const elegidos = [...calSeleccion].sort();
    let entro = 0, falta = 0, nCobros = 0;
    const porMes = new Map();
    if (elegidos.length) {
        const dias = ingresosPorDia(elegidos[elegidos.length - 1]);
        for (const ymd of elegidos) {
            const mes = ymd.slice(0, 7);
            if (!porMes.has(mes)) porMes.set(mes, { dias: 0, monto: 0 });
            const m = porMes.get(mes);
            m.dias++;
            for (const it of (dias.get(ymd) || [])) {
                if (it.clase !== "subs") continue;
                if (it.cobrado) entro += it.monto; else falta += it.monto;
                m.monto += it.monto;
                nCobros++;
            }
        }
    }
    const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    const mesLabel = ym => `${MONTHS_ES[parseInt(ym.slice(5), 10) - 1]} ${ym.slice(0, 4)}`;
    const avisoMp = ingresosMpCargando ? `<p class="muted cal-suma-nota">Consultando Mercado Pago…</p>`
        : ingresosMpError ? `<p class="cal-suma-nota cal-suma-error">Sin datos de Mercado Pago: solo suma los mensuales cargados a mano.</p>` : "";
    box.innerHTML = `
        <span class="cal-suma-titulo">💳 Sumar suscripciones</span>
        <button type="button" class="${calEligiendo ? "btn-primary" : "btn-ghost"} cal-suma-btn" data-cal-suma="elegir" aria-pressed="${calEligiendo}">${calEligiendo ? "Listo" : elegidos.length ? "Elegir más días" : "Elegir días"}</button>
        ${elegidos.length ? `
            <div class="cal-suma-total">${fmtMoney(entro + falta)}</div>
            <div class="cal-suma-linea"><span class="ingcal-punto ingcal-punto--subs"></span>${fmtMoney(entro)} ya entró</div>
            <div class="cal-suma-linea"><span class="ingcal-punto ingcal-punto--falta"></span>${fmtMoney(falta)} falta cobrar</div>
            <p class="muted cal-suma-nota">${plural(elegidos.length, "día", "días")} · ${plural(nCobros, "cobro", "cobros")}</p>
            ${porMes.size > 1 ? `<ul class="cal-suma-meses">${[...porMes].map(([ym, m]) => `<li><span>${mesLabel(ym)} · ${plural(m.dias, "día", "días")}</span><span>${fmtMoney(m.monto)}</span></li>`).join("")}</ul>` : ""}
            ${calEligiendo ? `<p class="muted cal-suma-nota">Shift + clic marca un rango. Con las flechas pasás de mes y los días marcados quedan.</p>` : ""}
            <button type="button" class="btn-ghost cal-suma-limpiar" data-cal-suma="limpiar">Limpiar</button>`
        : `<p class="muted cal-suma-nota">${calEligiendo
            ? "Tocá los días que querés sumar. Con las flechas pasás de mes y los días marcados quedan. Shift + clic marca un rango."
            : "Elegí uno o varios días, de uno o más meses, y acá se suman los pagos por suscripción de esos días."}</p>`}
        ${avisoMp}`;
}

function openDayModal(dateStr) {
    const tareasDelDia = tareas.filter(t => t.fecha === dateStr)
        .sort((a, b) => (a.hora || "99:99").localeCompare(b.hora || "99:99"));
    const [y, m, d] = dateStr.split("-");
    dayModalTitle.textContent = `${parseInt(d)} de ${MONTHS_ES[parseInt(m) - 1]} ${y}`;
    dayModal.dataset.fecha = dateStr;

    // ── Sección tareas personales ──
    const tareasHtml = `
        <div class="day-section">
            <div class="day-section-header">
                <span class="day-section-title">📋 Tareas</span>
                <button class="btn-add-tarea-day" data-date="${dateStr}">+ Agregar tarea</button>
            </div>
            ${tareasDelDia.length === 0
                ? `<p class="muted day-empty">No hay tareas para este día.</p>`
                : `<div class="tarea-list">${tareasDelDia.map(t => `
                    <div class="tarea-item tarea-imp${t.importancia}" data-tarea-id="${t.id}">
                        <div class="tarea-item-left">
                            <span class="tarea-imp-badge imp${t.importancia}">${t.importancia == 2 ? '🔴' : '🟡'}</span>
                            <div class="tarea-item-info">
                                ${t.hora ? `<span class="tarea-hora">${formatAMPM(t.hora)}</span>` : ''}
                                <span class="tarea-texto">${escapeHtml(t.texto)}</span>
                                ${t.contexto ? `<span class="tarea-contexto">👤 ${escapeHtml(t.contexto)}</span>` : ''}
                            </div>
                        </div>
                        <div class="tarea-item-actions">
                            <button class="icon-btn edit btn-edit-tarea" data-tarea-edit="${t.id}" title="Editar tarea">✎</button>
                            <button class="icon-btn delete btn-del-tarea" data-tarea-del="${t.id}" title="Eliminar tarea">🗑</button>
                        </div>
                    </div>`).join("")}
                </div>`
            }
        </div>`;

    // ── A quién hablarle ese día (4-nov) ──
    const hablar = aQuienHablar(dateStr);
    const hablarHtml = !hablar.length ? "" : `
        <div class="day-section">
            <div class="day-section-header"><span class="day-section-title">💬 Hablarle</span></div>
            <div class="tarea-list">${hablar.map(c => `
                <div class="tarea-item hablar-item">
                    <div class="tarea-item-info">
                        <span class="tarea-texto">${escapeHtml(c.nombre || "—")}</span>
                        ${c.proyecto ? `<span class="tarea-contexto">${escapeHtml(c.proyecto)}</span>` : ""}
                    </div>
                    <div class="tarea-item-actions">${_botonVerChat(c)}
                        <button type="button" class="btn-ghost btn-xs" data-hablar-abrir="${c.id}">Abrir ficha</button>
                    </div>
                </div>`).join("")}
            </div>
        </div>`;

    dayModalBody.innerHTML = tareasHtml + hablarHtml + _cobrosDetalleHTML(ingresosPorDia(dateStr).get(dateStr));
    dayModalBody.querySelectorAll("[data-chat-tel]").forEach(b => b.addEventListener("click", () => abrirChatModal(b.dataset.chatTel, b.dataset.chatTitulo)));
    dayModalBody.querySelectorAll("[data-hablar-abrir]").forEach(b => b.addEventListener("click", () => {
        dayModal.hidden = true;
        openModal(b.dataset.hablarAbrir);
    }));

    dayModalBody.querySelector(".btn-add-tarea-day")?.addEventListener("click", () => {
        dayModal.hidden = true;
        openAddTareaModal(dateStr);
    });

    dayModalBody.querySelectorAll(".btn-del-tarea").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (!confirm("¿Eliminar esta tarea?")) return;
            await deleteDoc(doc(db, "tareas", btn.dataset.tareaDel));
            openDayModal(dateStr);
        });
    });

    dayModalBody.querySelectorAll(".btn-edit-tarea").forEach(btn => {
        btn.addEventListener("click", () => {
            const t = tareas.find(x => x.id === btn.dataset.tareaEdit);
            if (!t) return;
            dayModal.hidden = true;
            openAddTareaModal(dateStr, "", t);
        });
    });

    dayModal.hidden = false;
}

// ══════════════════════════════════════════════════════════
//   COMPLETADOS
// ══════════════════════════════════════════════════════════
const MONTH_NAMES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function _ymDeFecha(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function _ymActual() {
    return _ymDeFecha(new Date());
}

function _ymLabel(ym) {
    const [y, m] = ym.split("-");
    return `${MONTH_NAMES[parseInt(m, 10) - 1]} ${y}`;
}

function _ymSumarMeses(ym, delta) {
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return _ymDeFecha(d);
}

// El mes de cada completado sale de la fecha en que se creó el boceto, no de cuándo se cerró.
function getCompletadoYM(c) {
    const d = _clientSketchDate(c);
    return d ? _ymDeFecha(d) : null;
}

const completadosFiltro = { modo: "mes", mes: _ymActual(), desde: "", hasta: "" };

function _completadosFiltrados() {
    const f = completadosFiltro;
    if (f.modo === "todo") return completados;
    if (f.modo === "sin-fecha") return completados.filter(c => !getCompletadoYM(c));
    if (f.modo === "rango") {
        let { desde, hasta } = f;
        if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
        return completados.filter(c => {
            const ym = getCompletadoYM(c);
            if (!ym) return false;
            return (!desde || ym >= desde) && (!hasta || ym <= hasta);
        });
    }
    return completados.filter(c => getCompletadoYM(c) === f.mes);
}

function _completadosLabel() {
    const f = completadosFiltro;
    if (f.modo === "todo") return "Cobrado — histórico completo";
    if (f.modo === "sin-fecha") return "Cobrado sin fecha de boceto";
    if (f.modo === "rango") {
        let { desde, hasta } = f;
        if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
        if (!desde && !hasta) return "Cobrado — histórico completo";
        if (desde && hasta) return desde === hasta ? `Cobrado en ${_ymLabel(desde)}` : `Cobrado de ${_ymLabel(desde)} a ${_ymLabel(hasta)}`;
        return desde ? `Cobrado desde ${_ymLabel(desde)}` : `Cobrado hasta ${_ymLabel(hasta)}`;
    }
    return `Cobrado en ${_ymLabel(f.mes)}`;
}

function _completadosVacioMsg() {
    const f = completadosFiltro;
    if (f.modo === "todo") return "Todavía no hay clientes completados.";
    if (f.modo === "sin-fecha") return "No hay completados sin fecha de boceto.";
    if (f.modo === "rango") return "No hay completados con boceto en ese rango.";
    return `No hay completados con boceto en ${_ymLabel(f.mes)}.`;
}

function _syncCompletadosControles(sinFechaCount) {
    const f = completadosFiltro;
    document.querySelectorAll(".filtro-modo-btn").forEach(btn => {
        const activo = btn.dataset.modo === "mes"
            ? (f.modo === "mes" || f.modo === "sin-fecha")
            : btn.dataset.modo === f.modo;
        btn.setAttribute("aria-pressed", String(activo));
        btn.classList.toggle("is-active", activo);
    });

    const sel = document.getElementById("completadosMesSelect");
    const rango = document.getElementById("completadosRango");
    if (sel) sel.hidden = !(f.modo === "mes" || f.modo === "sin-fecha");
    if (rango) rango.hidden = f.modo !== "rango";

    if (sel) {
        // El mes actual siempre está disponible, aunque todavía no tenga completados.
        const meses = [...new Set([...completados.map(getCompletadoYM).filter(Boolean), _ymActual(), f.mes])]
            .sort().reverse();
        const valor = f.modo === "sin-fecha" ? "sin-fecha" : f.mes;
        sel.innerHTML =
            meses.map(ym => `<option value="${ym}"${ym === valor ? " selected" : ""}>${_ymLabel(ym)}</option>`).join("") +
            (sinFechaCount > 0
                ? `<option value="sin-fecha"${valor === "sin-fecha" ? " selected" : ""}>Sin fecha de boceto (${sinFechaCount})</option>`
                : "");
    }

    const desdeEl = document.getElementById("completadosDesde");
    const hastaEl = document.getElementById("completadosHasta");
    if (desdeEl) desdeEl.value = f.desde;
    if (hastaEl) hastaEl.value = f.hasta;
}

function renderCompletados() {
    const sinFechaCount = completados.filter(c => !getCompletadoYM(c)).length;
    _syncCompletadosControles(sinFechaCount);

    const list = _completadosFiltrados();

    const total = list.reduce((sum, c) => sum + (Number(c.valorTotal) || 0), 0);
    const totalEl = document.getElementById("completadosTotal");
    if (totalEl) totalEl.textContent = fmtMoney(total);
    const labelEl = document.getElementById("completadosTotalLabel");
    if (labelEl) labelEl.textContent = _completadosLabel();

    const mesActual = _ymActual();
    const mesAnterior = _ymSumarMeses(mesActual, -1);
    const totalMesActual = completados
        .filter(c => getCompletadoYM(c) === mesActual)
        .reduce((sum, c) => sum + (Number(c.valorTotal) || 0), 0);
    const totalMesAnterior = completados
        .filter(c => getCompletadoYM(c) === mesAnterior)
        .reduce((sum, c) => sum + (Number(c.valorTotal) || 0), 0);
    const esteMesEl = document.getElementById("completadosEsteMes");
    if (esteMesEl) esteMesEl.textContent = fmtMoney(totalMesActual);
    const mesAnteriorEl = document.getElementById("completadosMesAnterior");
    if (mesAnteriorEl) mesAnteriorEl.textContent = fmtMoney(totalMesAnterior);

    _renderSketchStats("completadosSketchStats", list);

    const tbody = document.getElementById("completadosTbody");
    if (!tbody) return;

    if (list.length === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="7">${escapeHtml(_completadosVacioMsg())}</td></tr>`;
        return;
    }

    const groupedCompletados = list
        .map(client => ({
            client,
            week: _clientWeek(client)
        }))
        .sort((a, b) => b.week.sort - a.week.sort || _compareClientsInWeek(a.client, b.client))
        .reduce((groups, entry) => {
            let group = groups[groups.length - 1];
            if (!group || group.week.key !== entry.week.key) {
                group = { week: entry.week, items: [] };
                groups.push(group);
            }
            group.items.push(entry.client);
            return groups;
        }, []);

    const completedRow = c => {
        const d = c.completadoAt?.toDate?.();
        const fechaStr = d
            ? d.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
            : "—";
        const sketchSlot = _clientSketchSlotLabel(c);
        return `<tr>
            <td>
                <div class="client-name-cell">
                    <span>${escapeHtml(c.nombre)}</span>
                    ${sketchSlot ? `<small class="sketch-slot">${escapeHtml(sketchSlot)}</small>` : ''}
                </div>
            </td>
            <td class="col-proyecto" title="${escapeHtml(c.proyecto)}">${escapeHtml(c.proyecto)}</td>
            <td class="col-telefono">${escapeHtml(c.telefono)}</td>
            <td class="num">${fmtPrecioOACotizar(c.valorTotal, c.sinPrecio)}</td>
            <td class="num">${fmtMoney(c.abono)}</td>
            <td class="center">${escapeHtml(fechaStr)}</td>
            <td class="actions-col">
                ${c.factura?.cae ? `<button class="icon-btn" data-comp-factura="${c.id}" title="Descargar factura ${numeroComprobante(c.factura.puntoVenta, c.factura.numero)} para imprimir">🧾</button>` : ''}
                <button class="icon-btn" data-comp-edit="${c.id}" title="Editar">✎</button>
                <button class="icon-btn delete" data-comp-del="${c.id}" title="Eliminar permanentemente">🗑</button>
            </td>
        </tr>`;
    };

    tbody.innerHTML = groupedCompletados
        .map(group => _weekSeparatorRow(group) + group.items.map(completedRow).join(""))
        .join("");

    tbody.querySelectorAll("[data-comp-factura]").forEach(btn => {
        btn.addEventListener("click", () => {
            const completado = completados.find(x => x.id === btn.dataset.compFactura);
            if (completado?.factura) abrirComprobante(completado.factura);
        });
    });

    // Editar un completado (4-nov-2026): nombre, proyecto, teléfono, valor y abono.
    tbody.querySelectorAll("[data-comp-edit]").forEach(btn => {
        btn.addEventListener("click", () => {
            const c = completados.find(x => x.id === btn.dataset.compEdit);
            if (c) editarCompletado(c);
        });
    });

    tbody.querySelectorAll("[data-comp-del]").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (!confirm("¿Eliminar permanentemente este registro?")) return;
            try {
                await deleteDoc(doc(db, "completados", btn.dataset.compDel));
            } catch (err) {
                alert("Error: " + err.message);
            }
        });
    });
}

document.getElementById("completadosMesSelect")?.addEventListener("change", (e) => {
    if (e.target.value === "sin-fecha") {
        completadosFiltro.modo = "sin-fecha";
    } else {
        completadosFiltro.modo = "mes";
        completadosFiltro.mes = e.target.value;
    }
    renderCompletados();
});

document.querySelectorAll(".filtro-modo-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const modo = btn.dataset.modo;
        if (modo === "mes" && completadosFiltro.modo === "sin-fecha") {
            completadosFiltro.modo = "mes";
        } else {
            completadosFiltro.modo = modo;
        }
        // Primera vez en Rango: arranca con los últimos 6 meses.
        if (modo === "rango" && !completadosFiltro.desde && !completadosFiltro.hasta) {
            completadosFiltro.hasta = _ymActual();
            completadosFiltro.desde = _ymSumarMeses(completadosFiltro.hasta, -5);
        }
        renderCompletados();
    });
});

document.getElementById("completadosDesde")?.addEventListener("change", (e) => {
    completadosFiltro.desde = e.target.value;
    renderCompletados();
});

document.getElementById("completadosHasta")?.addEventListener("change", (e) => {
    completadosFiltro.hasta = e.target.value;
    renderCompletados();
});

// ══════════════════════════════════════════════════════════
//   CALENDARIO — TAREAS PERSONALES
// ══════════════════════════════════════════════════════════

const taskModal      = document.getElementById("taskModal");
const taskForm       = document.getElementById("taskForm");
const taskModalTitle = document.getElementById("taskModalTitle");

// Poblar selector de horas una sola vez
(function initHoraSelect() {
    const sel = document.getElementById("taskHoraH");
    if (!sel || sel.options.length > 1) return;
    for (let h = 0; h <= 23; h++) {
        const opt = document.createElement("option");
        opt.value = String(h).padStart(2, "0");
        const suffix = h >= 12 ? "PM" : "AM";
        const h12 = h % 12 || 12;
        opt.textContent = `${h12}:00 ${suffix}`;
        sel.appendChild(opt);
    }
    sel.addEventListener("change", () => {
        const minSel = document.getElementById("taskHoraM");
        minSel.disabled = !sel.value;
        if (!sel.value) minSel.value = "00";
    });
})();

// Abrir picker de fecha con click en cualquier parte del campo
document.querySelector(".date-click-wrap")?.addEventListener("click", (e) => {
    const inp = document.getElementById("taskFecha");
    if (e.target !== inp) inp.showPicker?.() || inp.click();
});

let editingTareaId = null;

function openAddTareaModal(dateStr, contexto = "", taskToEdit = null) {
    const today = ymdLocal();
    editingTareaId = taskToEdit ? taskToEdit.id : null;

    const fecha    = taskToEdit ? taskToEdit.fecha : (dateStr || today);
    const ctxValue = taskToEdit ? (taskToEdit.contexto || "") : contexto;
    const [horaH, horaM] = taskToEdit && taskToEdit.hora ? taskToEdit.hora.split(":") : ["", "00"];

    document.getElementById("taskFecha").value    = fecha;
    document.getElementById("taskTexto").value    = taskToEdit ? taskToEdit.texto : "";
    document.getElementById("taskHoraH").value    = horaH;
    const minSel = document.getElementById("taskHoraM");
    minSel.value    = horaM || "00";
    minSel.disabled = !horaH;
    document.getElementById("taskContexto").value = ctxValue;
    document.querySelector(`input[name="taskImp"][value="${taskToEdit ? taskToEdit.importancia : 1}"]`).checked = true;
    const ctxRow = document.getElementById("taskContextoRow");
    ctxRow.style.display = ctxValue ? "flex" : "none";
    taskModalTitle.textContent = taskToEdit
        ? "Editar tarea"
        : (dateStr
            ? `Agregar tarea — ${parseInt(dateStr.split("-")[2])} de ${MONTHS_ES[parseInt(dateStr.split("-")[1]) - 1]}`
            : "Agregar tarea");
    taskModal.hidden = false;
    setTimeout(() => document.getElementById("taskTexto").focus(), 50);
}

function closeTaskModal() {
    taskModal.hidden = true;
    editingTareaId = null;
}

document.getElementById("closeTaskModalBtn").addEventListener("click", closeTaskModal);
document.getElementById("cancelTaskBtn").addEventListener("click", closeTaskModal);
taskModal.addEventListener("click", (e) => { if (e.target === taskModal) closeTaskModal(); });

taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fecha       = document.getElementById("taskFecha").value;
    const texto       = document.getElementById("taskTexto").value.trim();
    const horaH       = document.getElementById("taskHoraH").value;
    const horaM       = document.getElementById("taskHoraM").value || "00";
    const hora        = horaH ? `${horaH}:${horaM}` : "";
    const importancia = parseInt(document.querySelector('input[name="taskImp"]:checked').value);
    const contexto    = document.getElementById("taskContexto").value.trim();
    if (!fecha || !texto) return;
    try {
        if (editingTareaId) {
            await updateDoc(doc(db, "tareas", editingTareaId), {
                fecha, texto, hora, importancia,
                contexto: contexto || ""
            });
        } else {
            await addDoc(collection(db, "tareas"), {
                fecha, texto, hora, importancia,
                contexto: contexto || "",
                createdAt: serverTimestamp()
            });
        }
        editingTareaId = null;
        closeTaskModal();
        if (activeTab === "calendario") {
            renderCal();
            openDayModal(fecha);
            dayModal.hidden = false;
        }
    } catch (err) {
        alert("Error al guardar tarea: " + err.message);
    }
});

// Botón "Agregar tarea hoy" desde el header del calendario
document.getElementById("addTareaHoyBtn")?.addEventListener("click", () => {
    const today = ymdLocal();
    openAddTareaModal(today);
});

// Lock scroll del body cuando cualquier modal está abierto
(function initScrollLock() {
    const backdrops = document.querySelectorAll(".modal-backdrop");
    const sync = () => {
        const anyOpen = [...backdrops].some(m => !m.hidden);
        document.body.classList.toggle("modal-open", anyOpen);
    };
    const observer = new MutationObserver(sync);
    backdrops.forEach(m => observer.observe(m, { attributes: true, attributeFilter: ["hidden"] }));
})();

/* ═══════════════════════════════════════════════════════════════════
   NUEVO BOCETO — carga manual desde el chat de WhatsApp
   Reemplaza al formulario público (gokywebs.com/form, dado de baja).
   Pegás lo que te pasó el cliente → autocompleta → elegís tipo → guarda
   el doc en la colección `propuestas` con el MISMO esquema que usaba el
   form, así el boceto se ve y se convierte igual que los de antes.
   Los montos de las dos modalidades (pago único con seña y servicio mensual,
   15-sep-2026) salen de PLANES según el tipo: el tamaño y las reservas no
   cambian el precio.
   ═══════════════════════════════════════════════════════════════════ */

// Etiqueta comercial por tipo (idéntica a PRICING de form/script.js)
const NB_LABEL = {
    landing: '🚀 Landing Page', 'landing-reservas': '🚀 Landing Page + 📅 Reservas',
    catalogo: '🏬 Catálogo administrable', 'catalogo-reservas': '🏬 Catálogo administrable + 📅 Reservas',
    inmobiliaria: '🏠 Web Inmobiliaria', 'inmobiliaria-reservas': '🏠 Web Inmobiliaria + 📅 Reservas',
    ecommerce: '🛒 E-commerce', 'ecommerce-reservas': '🛒 E-commerce + 📅 Reservas',
    elearning: '🎓 Plataforma LMS', 'elearning-reservas': '🎓 Plataforma LMS + 📅 Reservas',
    'ecommerce-elearning': '🛒🎓 E-commerce + Plataforma LMS', 'ecommerce-elearning-reservas': '🛒🎓 E-commerce + Plataforma LMS + 📅 Reservas',
};

// "Qué incluye" por tipo (idéntico a INCLUYE de form/script.js)
const NB_INCLUYE = {
    landing: '✓ Diseño personalizado de landing page\n✓ Secciones: inicio, servicios, contacto\n✓ Formulario de contacto por email\n✓ Optimización SEO básica\n✓ Diseño responsive (celular y PC)',
    'landing-reservas': '✓ Diseño personalizado de landing page\n✓ Secciones: inicio, servicios, contacto\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Calendario de disponibilidad\n✓ Diseño responsive',
    catalogo: '✓ Catálogo de productos con categorías y buscador\n✓ Foto, descripción y precio por producto\n✓ Botón "Pedir por WhatsApp" en cada producto\n✓ Panel para cargar y editar tus productos vos mismo\n✓ Diseño responsive',
    'catalogo-reservas': '✓ Catálogo de productos con categorías y buscador\n✓ Botón "Pedir por WhatsApp" en cada producto\n✓ Panel para cargar y editar tus productos\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Diseño responsive',
    inmobiliaria: '✓ Listado de propiedades en venta/alquiler\n✓ Filtros por tipo, zona y precio\n✓ Galería de fotos por propiedad\n✓ Formulario de consulta\n✓ Diseño responsive',
    'inmobiliaria-reservas': '✓ Listado de propiedades en venta/alquiler\n✓ Filtros por tipo, zona y precio\n✓ Galería de fotos por propiedad\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Diseño responsive',
    ecommerce: '✓ Catálogo de productos con filtros\n✓ Carrito de compras\n✓ Integración con Mercado Pago\n✓ Panel de administración de productos\n✓ Diseño responsive',
    'ecommerce-reservas': '✓ Catálogo de productos con filtros\n✓ Carrito de compras\n✓ Integración con Mercado Pago\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Diseño responsive',
    elearning: '✓ Módulos de cursos y lecciones\n✓ Sistema de acceso para alumnos\n✓ Evaluaciones y seguimiento de progreso por alumno\n✓ Acceso docente para cargar contenido y gestionar sus cursos\n✓ Chat entre alumnos y docentes\n✓ Diseño responsive',
    'elearning-reservas': '✓ Módulos de cursos y lecciones\n✓ Sistema de acceso para alumnos\n✓ Evaluaciones y seguimiento de progreso por alumno\n✓ Acceso docente y chat con los alumnos\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Diseño responsive',
    'ecommerce-elearning': '✓ Tienda online con catálogo, carrito y cobro por la web\n✓ Plataforma de cursos con módulos y lecciones\n✓ Evaluaciones y seguimiento de progreso por alumno\n✓ Acceso docente para cargar contenido y gestionar sus cursos\n✓ Chat entre alumnos y docentes\n✓ Panel unificado para administrar productos, cursos y alumnos\n✓ Diseño responsive',
    'ecommerce-elearning-reservas': '✓ Tienda online con catálogo, carrito y cobro por la web\n✓ Plataforma de cursos con módulos y lecciones\n✓ Evaluaciones y acceso docente propio\n✓ Sistema de reservas de turnos, citas o alojamientos\n✓ Panel unificado para administrar productos, cursos, alumnos y reservas\n✓ Diseño responsive',
};

// Objetivos (pills del form) por tipo base — para dejar el boceto igual que los del form
const NB_BASE_OBJETIVOS = {
    landing: ['mostrar-negocio'],
    catalogo: ['catalogo-whatsapp'],
    inmobiliaria: ['inmobiliaria'],
    ecommerce: ['vender-online'],
    elearning: ['cursos-digitales'],
    'ecommerce-elearning': ['vender-online', 'cursos-digitales'],
};

function nbTipoKey(base, reservas) {
    return reservas ? base + '-reservas' : base;
}

(function initNuevoBoceto() {
    const modal      = document.getElementById("nuevoBocetoModal");
    const openBtn    = document.getElementById("openNuevoBocetoBtn");
    const closeBtn   = document.getElementById("closeNuevoBocetoBtn");
    const cancelBtn  = document.getElementById("cancelNuevoBocetoBtn");
    const formEl     = document.getElementById("nuevoBocetoForm");
    if (!modal || !openBtn || !formEl) return;

    const $ = id => document.getElementById(id);
    const tipoSel    = $("nbTipo");
    const reservasCb = $("nbReservas");
    const tipoPagRow = $("nbTipoPaginaRow");

    const CAMPOS = ["nbNombreNegocio","nbRubro","nbContacto","nbTelefono","nbInstagram",
                    "nbCiudadZona","nbCantProductos","nbCantCursos","nbColores","nbTipografias","nbNotas"];

    function tipoPaginaValue() {
        return document.querySelector('input[name="nbTipoPagina"]:checked')?.value || 'Una página';
    }

    function recalcPrecio() {
        const base = tipoSel.value;
        const esLanding = base === 'landing';
        tipoPagRow.style.display = esLanding ? '' : 'none';
        const tipoPagina = esLanding ? tipoPaginaValue() : '';
        const tipoKey = nbTipoKey(base, reservasCb.checked);
        const plan = planDe({ tipoDetectado: tipoKey });
        $("nbPriceType").textContent       = `${NB_LABEL[tipoKey] || '—'} · plan ${plan.label}`;
        // Las dos modalidades (15-sep-2026): el cliente elige después cómo la contrata.
        $("nbPriceUnico").textContent      = `${fmtMoney(plan.unico)} · seña ${fmtMoney(plan.sena)}`;
        $("nbPriceMensual").textContent    = `${fmtMoney(plan.mensual)}/mes`;
        return { tipoKey, tipoPagina, plan };
    }

    tipoSel.addEventListener("change", recalcPrecio);
    reservasCb.addEventListener("change", recalcPrecio);
    document.querySelectorAll('input[name="nbTipoPagina"]').forEach(r => r.addEventListener("change", recalcPrecio));

    function abrir() {
        formEl.reset();
        CAMPOS.forEach(id => { const el = $(id); if (el) el.value = ""; });
        $("nbPaste").value = "";
        $("nbAutofillMsg").hidden = true;
        tipoSel.value = "landing";
        reservasCb.checked = false;
        recalcPrecio();
        modal.hidden = false;
        setTimeout(() => $("nbPaste").focus(), 30);
    }
    function cerrar() { modal.hidden = true; }

    openBtn.addEventListener("click", abrir);
    closeBtn.addEventListener("click", cerrar);
    cancelBtn.addEventListener("click", cerrar);
    modal.addEventListener("click", (e) => {
        if (e.target === modal && !window.getSelection().toString().length) cerrar();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.hidden) cerrar();
    });

    // ── Autocompletar desde el texto pegado ──
    $("nbAutofillBtn").addEventListener("click", () => {
        const parsed = parseChatBoceto($("nbPaste").value || "");
        const setIf = (id, val) => { if (val) { const el = $(id); if (el && !el.value.trim()) el.value = val; } };
        setIf("nbNombreNegocio", parsed.nombre_negocio);
        setIf("nbRubro",         parsed.rubro);
        setIf("nbContacto",      parsed.contacto);
        setIf("nbTelefono",      parsed.telefono);
        setIf("nbInstagram",     parsed.instagram);
        setIf("nbCiudadZona",    parsed.ciudad_zona);
        setIf("nbCantProductos", parsed.cant_productos);
        setIf("nbCantCursos",    parsed.cant_cursos);
        setIf("nbColores",       parsed.colores);
        setIf("nbTipografias",   parsed.tipografias);

        let cambioTipo = false;
        if (parsed.tipoBase) { tipoSel.value = parsed.tipoBase; cambioTipo = true; }
        if (parsed.reservas) { reservasCb.checked = true; cambioTipo = true; }
        if (cambioTipo) recalcPrecio();

        const detectados = Object.entries({
            negocio: parsed.nombre_negocio, rubro: parsed.rubro, contacto: parsed.contacto,
            teléfono: parsed.telefono, instagram: parsed.instagram, zona: parsed.ciudad_zona,
            productos: parsed.cant_productos, cursos: parsed.cant_cursos,
            colores: parsed.colores, tipografía: parsed.tipografias,
            tipo: parsed.tipoBase,
        }).filter(([, v]) => v).map(([k]) => k);

        const msg = $("nbAutofillMsg");
        msg.hidden = false;
        if (detectados.length) {
            msg.className = "nb-hint ok";
            msg.textContent = `✓ Detecté: ${detectados.join(", ")}. Revisá y completá lo que falte.`;
        } else {
            msg.className = "nb-hint";
            msg.textContent = "No pude detectar campos automáticamente — cargalos a mano abajo.";
        }
    });

    // ── Guardar el boceto ──
    formEl.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nombreNegocio = $("nbNombreNegocio").value.trim();
        if (!nombreNegocio) {
            alert("Poné al menos el nombre del negocio.");
            $("nbNombreNegocio").focus();
            return;
        }

        const { tipoKey, tipoPagina, plan } = recalcPrecio();
        const objetivos = [...(NB_BASE_OBJETIVOS[tipoSel.value] || []), ...(reservasCb.checked ? ['reservas-turnos'] : [])];
        const objetivosTexto = objetivos.map(o => OBJETIVO_LABELS[o] || o).join(", ");

        const rubro = $("nbRubro").value.trim();
        const data = {
            nombre:              $("nbContacto").value.trim(),
            telefono:            $("nbTelefono").value.trim(),
            instagram:           $("nbInstagram").value.trim(),
            nombre_negocio:      nombreNegocio,
            rubro,
            negocio_rubro:       [nombreNegocio, rubro].filter(Boolean).join(" — "),
            ciudad_zona:         $("nbCiudadZona").value.trim(),
            productos_servicios: $("nbCantProductos").value.trim(),
            cant_cursos:         $("nbCantCursos").value.trim(),
            colores:             $("nbColores").value.trim(),
            tipografias:         $("nbTipografias").value.trim(),
            objetivos,
            objetivos_texto:     objetivosTexto,
            tipo_pagina:         tipoPagina,
            tipo_web:            NB_LABEL[tipoKey] || "",
            tipoDetectado:       tipoKey,
            tipoDetectadoLabel:  NB_LABEL[tipoKey] || "",
            que_incluye:         NB_INCLUYE[tipoKey] || NB_INCLUYE.landing,
            // Mismos campos que escribe la calculadora (/presupuesto/script.js): los montos
            // de las dos modalidades, sin modalidad elegida todavía y primerPago siempre en 0.
            precioUnico:         plan.unico,
            sena:                plan.sena,
            saldo:               plan.saldo,
            precioTotal:         plan.unico,
            mensualidad:         plan.mensual,
            modalidad:           "",
            primerPago:          0,
            notas:               $("nbNotas").value.trim(),
            confirmoMuestra:     true,   // vino por WhatsApp y aceptó la muestra → ya calificado
            origen:              "whatsapp-admin",
            fecha:               new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
            createdAt:           serverTimestamp(),
            updatedAt:           serverTimestamp(),
        };

        const saveBtn = $("saveNuevoBocetoBtn");
        saveBtn.disabled = true;
        saveBtn.textContent = "Creando…";
        try {
            await addDoc(collection(db, "propuestas"), data);
            cerrar();
        } catch (err) {
            console.error(err);
            alert("No se pudo crear el boceto: " + err.message);
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "Crear boceto";
        }
    });
})();

/* Parser tolerante del texto del chat → campos del boceto.
   Soporta formato etiquetado ("Zona: Quilmes", "IG: @x") y texto libre. */
function parseChatBoceto(texto) {
    const out = {
        nombre_negocio: "", rubro: "", contacto: "", telefono: "", instagram: "",
        ciudad_zona: "", cant_productos: "", cant_cursos: "", colores: "", tipografias: "",
        tipoBase: "", reservas: false,
    };
    if (!texto || !texto.trim()) return out;

    const sinTildes = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const norm = s => sinTildes(String(s || "").toLowerCase()).trim();

    // 1) Líneas etiquetadas "clave: valor"
    const ETIQUETAS = [
        [/^(nombre del negocio|nombre negocio|negocio|marca|empresa|comercio|local)$/, "nombre_negocio"],
        [/^(rubro|actividad|giro|a que se dedica|se dedica|dedica|que vende|que vendes)$/, "rubro"],
        [/^(contacto|mi nombre|nombre de contacto|responsable|titular)$/, "contacto"],
        [/^(telefono|tel|celular|cel|whatsapp|wsp|wpp|wapp|numero|nro)$/, "telefono"],
        [/^(instagram|ig|insta|arroba)$/, "instagram"],
        [/^(zona|ciudad|localidad|barrio|ubicacion|donde|provincia|partido)$/, "ciudad_zona"],
        [/^(colores|color|paleta|colores de marca)$/, "colores"],
        [/^(tipografia|tipografias|fuente|fuentes|letra|tipo de letra|tipo de fuente)$/, "tipografias"],
        [/^(productos|cantidad de productos|cant productos|cant de productos|nro de productos|numero de productos)$/, "cant_productos"],
        [/^(cursos|cantidad de cursos|cant cursos|cant de cursos|nro de cursos|numero de cursos)$/, "cant_cursos"],
    ];
    const restante = [];
    String(texto).split(/\r?\n/).forEach(linea => {
        const m = linea.match(/^\s*([^:]{2,40}):\s*(.+?)\s*$/);
        if (m) {
            const clave = norm(m[1]).replace(/\s+/g, " ");
            const valor = m[2].trim();
            const hit = ETIQUETAS.find(([re]) => re.test(clave));
            if (hit && !out[hit[1]]) { out[hit[1]] = valor; return; }
        }
        restante.push(linea);
    });
    const libre = restante.join("\n");
    const libreN = norm(libre);

    // 2) Heurísticas sobre lo no etiquetado
    if (!out.instagram) {
        const ig = libre.match(/(?:instagram\.com\/|@)\s*([A-Za-z0-9._]{2,40})/i);
        if (ig) out.instagram = "@" + ig[1].replace(/^@/, "");
    }
    if (!out.telefono) {
        // Run de 10-15 dígitos admitiendo +, espacios, guiones y paréntesis
        const tel = libre.match(/(\+?\s*(?:\d[\s\-()]*){10,15})/);
        if (tel) {
            const digits = tel[1].replace(/\D/g, "");
            if (digits.length >= 10 && digits.length <= 15) out.telefono = tel[1].trim();
        }
    }
    if (!out.cant_productos) {
        const p = libreN.match(/(\d{1,4})\s*(?:productos|articulos|items|prendas|modelos)/);
        if (p) out.cant_productos = p[1] + " productos";
    }
    if (!out.cant_cursos) {
        const c = libreN.match(/(\d{1,3})\s*cursos?/);
        if (c) out.cant_cursos = c[1] + " cursos";
    }
    if (!out.colores) {
        const NOMBRES = ["negro","blanco","gris","rojo","bordo","bordó","naranja","amarillo","dorado","ocre",
            "verde","celeste","azul","turquesa","cyan","violeta","lila","purpura","fucsia","rosa","rosado",
            "marron","beige","crema","nude","pastel","plateado","plata","cobre"];
        const encontrados = NOMBRES.filter(c => new RegExp("\\b" + sinTildes(c) + "\\b").test(libreN));
        const hex = libre.match(/#[0-9a-fA-F]{3,6}/g) || [];
        const todos = [...new Set([...encontrados, ...hex])];
        if (todos.length) out.colores = todos.join(", ");
    }
    if (!out.tipografias) {
        const t = libreN.match(/(?:tipografia|fuente|letra)\s*(?:preferida|de preferencia|tipo)?\s*[:\-]?\s*([a-z0-9 ]{3,40})/);
        if (t) out.tipografias = t[1].trim();
    }

    // 3) Tipo de web y reservas (best-effort para pre-seleccionar el dropdown)
    const has = re => re.test(libreN) || re.test(norm(texto));
    if (has(/\b(reservas?|turnos?|citas?|alojamiento|agenda|calendario)\b/)) out.reservas = true;
    // "pedidos por whatsapp" / "sin cobro" son señales inequívocas de catálogo (no ecommerce),
    // y ganan aunque el texto mencione "cobro" en una negación ("sin cobro online").
    const catalogoSignal = has(/\b(catalogo|pedidos? por whatsapp|mostrar productos|sin cobro|sin cobrar|sin carrito|sin tienda online|sin pago online)\b/);
    const tieneCursos    = has(/\b(cursos?|e-?learning|clases? online|capacitacion|alumnos?)\b/);
    const quiereCobrar   = !catalogoSignal && has(/\b(cobrar|cobro online|carrito|tienda online|vender online|pago online|mercado ?pago|checkout)\b/);
    if (quiereCobrar && tieneCursos) out.tipoBase = "ecommerce-elearning";
    else if (tieneCursos)            out.tipoBase = "elearning";
    else if (quiereCobrar)           out.tipoBase = "ecommerce";
    else if (has(/\b(propiedad|propiedades|inmobiliaria|alquiler|venta de casas?|departamentos?|inmueble)/)) out.tipoBase = "inmobiliaria";
    else if (catalogoSignal)         out.tipoBase = "catalogo";
    // landing queda como default del dropdown (no forzamos tipoBase)

    return out;
}

/* ═══════════════════════════════════════════════════════════
   MANTENIMIENTO — suscriptores de los planes mensuales
   Se cargan solos por el webhook de MP (colección "mantenimiento")
   o a mano desde el modal. El check "pidió cambios" guarda el inicio
   del ciclo vigente en `cambiosPeriodo`. Cada ciclo empieza el mismo
   número de día en que se dio de alta el suscriptor.
   ═══════════════════════════════════════════════════════════ */
/* Claves del campo `plan` que escribe el webhook (mantenimiento/api/webhook-mp.php):
   se conservaron 'landing' / 'mensual' para los planes del 14-sep-2026 (sin pago
   inicial: $20.000 y $30.000 por mes). Solo son el respaldo de los docs que no
   traen planLabel / monto propios. */
const MANT_PLAN_LABELS = { landing: "Plan mensual sitio profesional", mensual: "Plan mensual tienda online, cursos e inmobiliaria" };
const MANT_PLAN_MONTO  = { landing: 20000, mensual: 30000 };

function mantToDate(value) {
    if (value?.toDate) return value.toDate();
    if (value instanceof Date) return value;
    if (typeof value === "string" || typeof value === "number") {
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
}

function mantDateKey(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

function mantAnchoredDate(year, month, anchorDay) {
    const lastDay = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(anchorDay, lastDay));
}

/* `ancla` = día en que arranca el ciclo: el alta del suscriptor en Mantenimiento;
   en Clientes, el día en que arranca el plan mensual. */
function mantCurrentPeriod(m, now = new Date(), ancla = m?.createdAt) {
    const alta = mantToDate(ancla);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (!alta) {
        const start = new Date(today.getFullYear(), today.getMonth(), 1);
        const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
        return { key: mantDateKey(start), start, next };
    }

    const altaDay = new Date(alta.getFullYear(), alta.getMonth(), alta.getDate());
    const anchorDay = alta.getDate();
    let start = mantAnchoredDate(today.getFullYear(), today.getMonth(), anchorDay);

    if (today < start) {
        start = mantAnchoredDate(today.getFullYear(), today.getMonth() - 1, anchorDay);
    }
    if (start < altaDay) {
        start = altaDay;
    }

    const next = mantAnchoredDate(start.getFullYear(), start.getMonth() + 1, anchorDay);
    return { key: mantDateKey(start), start, next };
}

function mantUsedCurrentPeriod(m, period = mantCurrentPeriod(m)) {
    if (typeof m.cambiosPeriodo === "string") {
        return m.cambiosPeriodo === period.key;
    }
    if (!m.cambiosMes) return false;

    // Compatibilidad temporal con checks guardados antes del cambio de ciclos.
    const lastUpdate = mantToDate(m.updatedAt);
    return Boolean(lastUpdate && mantCurrentPeriod(m, lastUpdate).key === period.key);
}

function mantShortDate(date) {
    return String(date.getDate()).padStart(2, "0") + "/" + String(date.getMonth() + 1).padStart(2, "0");
}

function mantLongDate(date) {
    return mantShortDate(date) + "/" + date.getFullYear();
}

// Días que dura el ciclo vigente (28 a 31 según el mes que toque).
function mantPeriodDays(period) {
    return Math.round((period.next - period.start) / 86400000);
}

function mantWaLink(raw) {
    let digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    if (!digits.startsWith("54")) digits = "54" + digits;
    return "https://wa.me/" + digits;
}

function mantDomainLink(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    return /^https?:\/\//i.test(clean) ? clean : "https://" + clean;
}

const searchMantInput = document.getElementById("searchMant");
if (searchMantInput) searchMantInput.addEventListener("input", renderMantenimiento);

// Viñetas de Mantenimiento (Todos / Activos / Pausados / Bajas), mismo patrón que Seguimientos.
let mantVista = "todas";
document.querySelectorAll("#mantViews .seg-chip").forEach(b => {
    b.addEventListener("click", () => {
        document.querySelectorAll("#mantViews .seg-chip").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        mantVista = b.dataset.mantview;
        renderMantenimiento();
    });
});

// Plan mensual / plan anual (Pablo, 19-sep-2026): Mantenimiento divide las webs entregadas por plan.
// "facturacion" (26-sep) es la vista de la facturación automática de las suscripciones.
let mantPlan = "lista";   // 25-nov: la lista única (con filtros arriba) o facturacion / bajas / contrasenas; 28-nov: mes (Este mes)
let factAuto = null;             // la última respuesta de facturacion-automatica.php?accion=estado
let factAutoCargando = false;
let factAutoError = "";
let factAutoReceptorDe = null;   // la suscripción abierta en el modal "A quién se le factura"
let factAutoReceptorModo = "final";
document.querySelectorAll("#mantPlanes [data-mantplan]").forEach(b => {
    b.addEventListener("click", () => {
        mantPlan = b.dataset.mantplan;
        renderMantenimiento();
    });
});

/* ── Avisos de baja / pausa de Mercado Pago ──
   Cuando una suscripción se cancela o se pausa en MP, el webhook no puede tocar
   el doc del suscriptor (las reglas públicas de "mantenimiento" solo dejan crear):
   deja un aviso aparte en la misma colección, con tipoEvento "baja" / "pausa" e
   ID "baja_<preapprovalId>" / "pausa_<preapprovalId>". Acá se cruzan. */

/* ¿El aviso `a` es de `ref` (un suscriptor de Mantenimiento o un cliente)? Por
   preapprovalId; si `ref` no tiene ID (alta manual), por email, siempre que el
   aviso no sea de otro suscriptor con ID y no sea anterior al alta de `ref`. */
function _avisoEsDe(a, ref) {
    const preAviso = String(a.preapprovalId || "").trim();
    const pre = String(ref?.preapprovalId || "").trim();
    if (pre) return preAviso === pre;
    const email = String(ref?.email || "").trim().toLowerCase();
    if (!email || String(a.email || "").trim().toLowerCase() !== email) return false;
    if (preAviso && mantenimiento.some(m => String(m.preapprovalId || "").trim() === preAviso)) return false;
    const alta = mantToDate(ref.createdAt);
    const fecha = mantToDate(a.fechaBaja) || mantToDate(a.createdAt);
    return !alta || !fecha || fecha >= alta;
}

// Aviso que le corresponde a un suscriptor o a un cliente: la baja manda sobre la pausa.
function avisoMantDe(ref) {
    if (!ref) return null;
    const avisos = mantenimientoAvisos.filter(a => _avisoEsDe(a, ref));
    return avisos.find(a => a.tipoEvento === "baja") || avisos.find(a => a.tipoEvento === "pausa") || null;
}

/* Filas de la tabla: cada suscriptor con su estado efectivo (un aviso manda sobre
   el estado guardado) y, además, los avisos que no cruzan con ningún suscriptor
   (el alta nunca llegó o se borró), uno por suscripción. `clave`: activo /
   pausado / baja, la misma que usan las viñetas. */
function _mantFilas() {
    const filas = mantenimiento.map(m => {
        const aviso = avisoMantDe(m);
        const clave = aviso?.tipoEvento === "baja" ? "baja"
            : (aviso || (m.estado || "activo") !== "activo") ? "pausado"
            : "activo";
        return { m, aviso, clave, alta: mantToDate(m.createdAt) };
    });
    const sueltos = new Map();
    mantenimientoAvisos
        .filter(a => !mantenimiento.some(m => _avisoEsDe(a, m)))
        .forEach(a => {
            const key = String(a.preapprovalId || a.id);
            const previo = sueltos.get(key);
            if (!previo || (previo.tipoEvento !== "baja" && a.tipoEvento === "baja")) sueltos.set(key, a);
        });
    sueltos.forEach(a => filas.push({
        m: null,
        aviso: a,
        clave: a.tipoEvento === "baja" ? "baja" : "pausado",
        alta: mantToDate(a.fechaAlta),
    }));
    return filas;
}

// Celda Estado: el estado efectivo y, si vino de Mercado Pago, la fecha del aviso.
function _mantEstadoHTML(fila) {
    const { m, aviso, clave } = fila;
    const badge = clave === "baja"
        ? `<span style="color:var(--danger);font-weight:700">✕ Dio de baja</span>`
        : clave === "pausado"
            ? `<span style="color:#9CA3AF;font-weight:600">⏸ Pausado</span>`
            : `<span style="color:#4ade80;font-weight:700">● Activo</span>`;
    if (!aviso) return badge;
    const fecha = mantToDate(aviso.fechaBaja) || mantToDate(aviso.createdAt);
    return `${badge}
                    <div class="muted" style="font-size:12px;white-space:nowrap">${fecha ? `el ${mantLongDate(fecha)} · ` : ""}en Mercado Pago</div>
                    ${m ? `<button class="btn-ghost btn-sm" data-mant-aviso-del="${escapeHtml(aviso.id)}" title="Borra el aviso de ${aviso.tipoEvento === "baja" ? "baja" : "pausa"}, por ejemplo si reactivaste la suscripción. El suscriptor queda como estaba.">Quitar aviso</button>` : ""}`;
}

async function removeAvisoMant(id) {
    const a = mantenimientoAvisos.find(x => x.id === id);
    if (!a) return;
    const que = a.tipoEvento === "baja" ? "baja" : "pausa";
    if (!confirm(`¿Quitar el aviso de ${que} de "${a.email || a.preapprovalId || "esta suscripción"}"? Hacelo solo si la suscripción sigue vigente en Mercado Pago (por ejemplo, si la reactivaste).`)) return;
    try {
        await deleteDoc(doc(db, "mantenimiento", id));
    } catch (err) {
        console.error(err);
        alert("Error al quitar el aviso: " + err.message);
    }
}

/* Las webs entregadas, por plan (Pablo, 19-sep-2026). El plan anual lleva
   también los pagos únicos anteriores al 19-sep, con su año de mantenimiento
   incluido; la web propia no lleva mantenimiento (queda en Completados). ""
   (modalidad sin definir) cuenta como mensual, igual que en Clientes.
   Desde el 16-oct (Pablo: "quiero que ya figuren desde que los paso a cliente") el
   plan anual entra desde que pasa a Cliente, con la web todavía en desarrollo, como el
   mensual: ese queda con la suscripción activa al pasar a Cliente (setStatus). */
function _clientesEnMantenimiento() {
    const activos = clients.filter(c => getEstado(c) === "cliente");
    const entregados = activos.filter(c => webEntregada(c));
    const anualEnDesarrollo = activos.filter(c => !webEntregada(c) && modalidadDe(c) === "unico" && !_pagoUnicoAnterior(c));
    /* El que ya está pagando entra a Mantenimiento aunque la web siga en
       desarrollo (Pablo, 21-sep: "ya se suscribieron pero no figuran en
       mantenimiento"). Las suscripciones de Mercado Pago ya aparecían así en la
       tabla de abajo; esto alcanza a las cargadas a mano en el cliente. */
    const pagando = activos.filter(c => !webEntregada(c) && !_conSena(modalidadDe(c))
        && suscripcionDe(c).estado === "activa");
    return {
        anual: [...entregados.filter(c => modalidadDe(c) === "unico"), ...anualEnDesarrollo],
        mensual: [...entregados.filter(c => !_conSena(modalidadDe(c))), ...pagando],
    };
}

// El cliente de cada suscripción, con el mismo cruce de Clientes (ID, email o WhatsApp).
function _clientePorSuscripcion() {
    const mapa = new Map();
    clients.filter(c => getEstado(c) === "cliente").forEach(c => {
        const m = mantenimientoDeCliente(c);
        if (m && !mapa.has(m.id)) mapa.set(m.id, c);
    });
    return mapa;
}

function _clienteCoincide(c, term) {
    const termPhone = cleanArgPhone(term);
    return [c.nombre, c.proyecto, c.telefono, c.email, _dominioMantenimiento(c)].some(v => String(v || "").toLowerCase().includes(term))
        || (!!termPhone && cleanArgPhone(c.telefono).includes(termPhone));
}

function _completadoDeMantenimiento(c, m) {
    return completados.find(x => (m?.completadoId && x.id === m.completadoId)
        || (c && ((c.completadoId && x.id === c.completadoId) || x.clienteId === c.id))) || null;
}

function _dominioMantenimiento(c, m) {
    const comp = _completadoDeMantenimiento(c, m);
    return m?.dominio || c?.dominio || c?.web || c?.url || comp?.dominio || comp?.web || comp?.url || "";
}

function _telefonoMantenimiento(c, m) {
    const comp = _completadoDeMantenimiento(c, m);
    return m?.whatsapp || c?.telefono || comp?.whatsapp || comp?.telefono || "";
}

/* El dominio se carga y se cambia desde la lista (Pablo, 29-sep-2026): sin dominio,
   un botón "+ Agregar dominio"; con dominio, el link y un lápiz. Se guarda en el
   suscriptor si la fila es de una suscripción y, si no, en el cliente. */
/* Sin dominio cargado, el de la web que Errores ya le asignó a esta ficha por el
   nombre (Pablo, 10-oct: "si mantenimiento y errores está vinculado, ¿por qué en
   mantenimiento no se vincula directamente el dominio? debería"). Se muestra y
   se guarda en la ficha, una vez por sesión (el snapshot que vuelve ya lo trae);
   el lápiz lo cambia si no era. */
const mantDominiosGuardados = new Set();

function _dominioDeErrores(c, m) {
    const w = _erroresWebDe(c, m, "");
    return w && w.esCliente && !w.propia && !w.oculto && erroresDominio(w.dominio) ? erroresDominio(w.dominio) : "";
}

function _guardarDominioDeErrores(c, m, dominio) {
    const destino = m ? ["mantenimiento", m.id] : c ? ["clientes", c.id] : null;
    if (!destino || mantDominiosGuardados.has(destino.join("/"))) return;
    mantDominiosGuardados.add(destino.join("/"));
    updateDoc(doc(db, destino[0], destino[1]), { dominio, dominioOrigen: "errores", updatedAt: serverTimestamp() })
        .catch(err => console.error("No se pudo guardar el dominio que detectó Errores:", err));
}

function _mantContactoHTML(c, m) {
    const telefono = _telefonoMantenimiento(c, m);
    let dominio = _dominioMantenimiento(c, m);
    let deErrores = false;
    if (!dominio) {
        dominio = _dominioDeErrores(c, m);
        if (dominio) { deErrores = true; _guardarDominioDeErrores(c, m, dominio); }
    }
    const destino = m ? `data-dom-mant="${escapeHtml(m.id)}"` : c ? `data-dom-cliente="${escapeHtml(c.id)}"` : "";
    return {
        telefono: telefono
            ? `<a href="${escapeHtml(mantWaLink(telefono))}" target="_blank" rel="noopener noreferrer">${escapeHtml(telefono)}</a>`
            : `<span class="muted">—</span>`,
        dominio: (dominio
            ? `<a href="${escapeHtml(mantDomainLink(dominio))}" target="_blank" rel="noopener noreferrer">${escapeHtml(dominio)}</a>${destino ? ` <button type="button" class="icon-btn" ${destino} data-dom-valor="${escapeHtml(dominio)}" title="Cambiar el dominio">✎</button>` : ""}`
              + (deErrores ? `<div class="muted" style="font-size:11px" title="Es la web que avisa en Errores con el nombre de esta ficha. Si no es, cambialo con el lápiz.">tomado de Errores</div>` : "")
            : destino
                ? `<button type="button" class="btn-ghost btn-sm" ${destino} data-dom-valor="">+ Agregar dominio</button>`
                : `<span class="muted">—</span>`) + _mantErroresHTML(c, m, dominio)
              + _mantWebBotHTML(dominio, m ? `mantenimiento:${m.id}` : c ? `clientes:${c.id}` : "")
    };
}

/* Mantenimiento ↔ Errores (Pablo, 5-oct-2026: "los que están en mantenimiento
   deberían estar vinculados con los que están en Errores"). Debajo del dominio,
   cómo está su web en Errores este mes; un clic la abre allá. La web se busca
   igual que en Errores: por el dominio o, sin dominio, por el nombre. */
let mantErroresWebs = null;   // erroresResumen() del mes actual, una vez por render

function _erroresWebDe(c, m, dominio) {
    if (!mantErroresWebs) return null;
    const dom = erroresDominio(dominio);
    if (dom) return mantErroresWebs.find(w => w.id === dom || dom.endsWith("." + w.id) || w.id.endsWith("." + dom)) || null;
    // Sin dominio: la web que Errores le asignó a esta ficha (por el nombre).
    return mantErroresWebs.find(w => w.fichas && ((c && w.fichas.has(c)) || (m && w.fichas.has(m)))) || null;
}

function _mantErroresHTML(c, m, dominio) {
    const w = _erroresWebDe(c, m, dominio);
    if (!w || w.oculto) return "";
    const [texto, clase] = w.criticosPend > 0
        ? [`⚠ ${w.criticosPend} error${w.criticosPend === 1 ? "" : "es"} crítico${w.criticosPend === 1 ? "" : "s"}`, "mant-err--alerta"]
        : !w.senal ? ["Sin monitoreo (falta err.js)", "mant-err--sinsenal"]
        : ["✓ Sin errores críticos", "mant-err--ok"];
    return `<div><button type="button" class="mant-err ${clase}" data-ir-errores="${escapeHtml(w.id)}" title="Ver esta web en Errores">${texto}</button></div>`;
}

// Desde Mantenimiento: abre la pestaña Errores con esa web desplegada (erroresIrA).
document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ir-errores]");
    if (!btn) return;
    erroresIrA = btn.dataset.irErrores;
    erroresAbiertos.add(erroresIrA);
    const sel = document.getElementById("erroresMes");
    if (sel) sel.value = erroresMesActual();
    document.querySelector('.tab-btn[data-tab="errores"]')?.click();
});

// Convierte la celda en un campo para escribir el dominio; Enter guarda, Esc cancela.
function _bindDominioMant(tbody) {
    tbody.querySelectorAll("[data-dom-mant], [data-dom-cliente]").forEach(btn => {
        btn.addEventListener("click", () => {
            const td = btn.closest("td");
            const esMant = !!btn.dataset.domMant;
            const id = btn.dataset.domMant || btn.dataset.domCliente;
            const previo = btn.dataset.domValor || "";
            td.innerHTML = `<input type="text" placeholder="ejemplo.com.ar" value="${escapeHtml(previo)}" style="width:100%;min-width:150px;font-size:13px">`;
            const input = td.querySelector("input");
            input.focus();
            input.select();
            let listo = false;
            const cerrar = async (guardar) => {
                if (listo) return;
                listo = true;
                const valor = input.value.trim();
                if (!guardar || valor === previo) { renderMantenimiento(); return; }
                try {
                    await updateDoc(doc(db, esMant ? "mantenimiento" : "clientes", id), { dominio: valor, updatedAt: serverTimestamp() });
                } catch (err) {
                    console.error(err);
                    alert("Error al guardar el dominio: " + err.message);
                    renderMantenimiento();
                }
            };
            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") { e.preventDefault(); cerrar(true); }
                else if (e.key === "Escape") cerrar(false);
            });
            input.addEventListener("blur", () => cerrar(true));
        });
    });
}

/* Cuándo se cumple el año del mantenimiento (Pablo, 11-oct-2026): el aniversario
   del alta (la suscripción, o la fecha desde la que corre el plan). Si ya pasó el
   primer año, el del año que viene, con los años que cumple. En ámbar cuando
   faltan DIAS_AVISO_RENOVACION días o menos. */
function _anioMantHTML(desde) {
    if (!desde) return "";
    const hoy = new Date();
    const hoy12 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12);
    let anios = 1;
    let fecha = _sumarAnios(desde, anios);
    while (fecha < hoy12) fecha = _sumarAnios(desde, ++anios);
    const dias = Math.round((fecha - hoy12) / 86400000);
    const color = dias <= DIAS_AVISO_RENOVACION ? "#F59E0B" : "";
    return `<div class="mant-anio${color ? " mant-anio--cerca" : ""}" style="font-size:11px;white-space:nowrap" title="El aniversario del alta del ${mantLongDate(desde)}">🗓 Cumple ${anios === 1 ? "el año" : `${anios} años`} el ${mantLongDate(fecha)} · ${dias === 0 ? "hoy" : `en ${dias} ${dias === 1 ? "día" : "días"}`}</div>`;
}

/* Debajo del plan, en Mantenimiento → Plan mensual: cómo se cobra esa mensualidad (Pablo, 16-oct:
   "hay personas que di de alta en mantenimiento pero no están en suscripción de Mercado Pago, pagan
   por afuera"). La suscripción que le tocó en el cruce (_cruceMercadoPago, por ID o por monto y fecha
   de alta) o el aviso de que no aparece, con el botón para marcar que paga por afuera. La marca
   (`pagaPorFuera`) va en el suscriptor o en el cliente, y la usan el Calendario y Finanzas. */
let mantCruce = null;   // Map(suscriptor o cliente → resultado del cruce), una vez por render; null sin datos de MP

function _mpVinculoHTML(ref, esCliente, conBoton = true) {
    const destino = `data-por-fuera="${esCliente ? "clientes" : "mantenimiento"}:${escapeHtml(ref.id)}"`;
    if (ref.pagaPorFuera === true) {
        return `<div class="mp-vinculo mp-vinculo--fuera">💵 Paga por afuera${Number(ref.diaCobro) ? ` · el día ${Number(ref.diaCobro)}` : ""} <button type="button" class="mp-vinculo-btn" ${destino} data-por-fuera-valor="0" title="Sacar la marca: se vuelve a buscar su suscripción en Mercado Pago">×</button></div>`;
    }
    const k = mantCruce?.get(ref);
    if (!k) return "";
    // Con qué pagó el último cobro aprobado de esa suscripción (Intentos de cobro, 25-oct).
    const ultimoMedio = k.sub ? _medioPagoTexto((intentosCobro || []).filter(c => c.suscripcion === String(k.sub.id) && c.pagoEstado === "approved" && (c.tipoPago || c.marca))
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))[0]) : "";
    const avisos = _mpAvisosTexto(k).map(t => ` <span class="mp-vinculo-aviso">· ${t}</span>`).join("")
        + (ultimoMedio ? ` <span class="mp-vinculo-aviso">· ${escapeHtml(ultimoMedio)}</span>` : "");
    if (k.porId) return k.sub
        ? `<div class="mp-vinculo${k.baja ? " mp-vinculo--falta" : ""}" title="Vinculada a mano">✓ Mercado Pago: ${escapeHtml(k.sub.nombre || "suscripción")}${avisos}</div>`
        : `<div class="mp-vinculo mp-vinculo--falta">⚠ La suscripción vinculada no está en Mercado Pago</div>`;
    // En la lista de Mantenimiento (25-nov) el «💵 Paga por afuera» va en Acciones: acá, sin botón.
    const boton = !conBoton ? "" : `<button type="button" class="mp-vinculo-btn" ${destino} data-por-fuera-valor="1" title="No tiene suscripción en Mercado Pago y paga por su cuenta: el Calendario y Finanzas lo cuentan como cobrado cada mes, el día del alta">Paga por afuera</button>`;
    return k.sub
        ? `<div class="mp-vinculo${k.baja ? " mp-vinculo--falta" : ""}" title="La suscripción de Mercado Pago que se le asignó por monto y fecha de alta: confirmala o cambiala en Mantenimiento → Vincular con Mercado Pago (debajo de la lista)">Mercado Pago: ${escapeHtml(k.sub.nombre || "suscripción")} <span class="muted">(sugerida)</span>${avisos} ${boton}</div>`
        : `<div class="mp-vinculo mp-vinculo--falta" title="No hay una suscripción de Mercado Pago de ese monto dada de alta cerca de esa fecha">⚠ No aparece en Mercado Pago ${boton}</div>`;
}

/* Lo que no cierra de la suscripción que le tocó: baja, pausa, cobro atrasado, otro monto. */
function _mpAvisosTexto(k) {
    const out = [];
    if (k.baja) out.push(`se dio de baja${k.sub.baja ? ` el ${fechaCortaJs(k.sub.baja).slice(0, 5)}` : ""}`);
    if (k.pausada) out.push("pausada");
    if (k.atrasada) out.push("cobro atrasado, MP lo reintenta");
    if (k.otroMonto) out.push(`MP cobra ${fmtMoney(k.otroMonto)}`);
    return out;
}

document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-por-fuera]");
    if (!b) return;
    const [coleccion, id] = b.dataset.porFuera.split(":");
    const marcar = b.dataset.porFueraValor === "1";
    const ref = (coleccion === "clientes" ? clients : mantenimiento).find(x => x.id === id);
    const nombre = ref?.proyecto || ref?.nombre || "este cliente";
    // Si la suscripción que le tocó sigue activa en MP, MP la sigue cobrando: queda como «sin cliente asignado» (13-nov).
    const subActiva = marcar && ref ? _cruceMercadoPago().find(k => k.ref === ref)?.sub : null;
    const avisoSub = subActiva && subActiva.estado === "authorized"
        ? `\n\nOjo: su suscripción de Mercado Pago (${subActiva.nombre || "sin nombre"}, ${fmtMoney(subActiva.monto)}) sigue activa. Hasta que se dé de baja en Mercado Pago, figura como suscripción sin cliente asignado.` : "";
    if (!confirm(marcar
        ? `¿"${nombre}" paga por afuera, sin suscripción de Mercado Pago?\n\nPasa a «Por afuera» en Mantenimiento, y en el Calendario cada cobro se marca con «💵 Pagó».${avisoSub}`
        : `¿Sacarle a "${nombre}" la marca de que paga por afuera?\n\nSe vuelve a buscar su suscripción en Mercado Pago.`)) return;
    try {
        await updateDoc(doc(db, coleccion, id), { pagaPorFuera: marcar, updatedAt: serverTimestamp() });
        // Desde el detalle de un día (13-nov): se vuelve a abrir con el cambio.
        if (!dayModal.hidden && b.closest("#dayModal") && dayModal.dataset.fecha) openDayModal(dayModal.dataset.fecha);
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    }
});

/* Mantenimiento → Pagan por afuera (Pablo, 19-oct: "una pestaña para cargar las fechas donde tengo que
   cobrarlos a los que están pagando por afuera"). Los mensuales activos con la marca `pagaPorFuera`, con
   el día del mes del cobro (`diaCobro`, en el suscriptor o en el cliente; sin día, el del alta) y el
   próximo cobro. Debajo, los que no aparecen en Mercado Pago, para marcarlos desde acá. */
// Pablo, 10-nov: «si es la primera vez, se asume que ya pagaron». Los cobros hasta el día que se estrenó
// «Pagó» cuentan como pagados; desde el siguiente hay que marcarlos.
const PF_PAGADOS_HASTA = "2026-11-10";
function _mantPorFueraLista() {
    const out = [];
    const clientePorMant = _clientePorSuscripcion();
    for (const m of (mantenimiento || [])) {
        if (m.pagaPorFuera !== true || avisoMantDe(m) || (m.estado || "activo") !== "activo") continue;
        const c = clientePorMant.get(m.id);
        out.push({ ref: m, coleccion: "mantenimiento", nombre: c?.proyecto || m.nombre || "Suscriptor", persona: c?.proyecto ? (c.nombre || m.nombre || "") : "",
            monto: Number(m.monto ?? MANT_PLAN_MONTO[m.plan] ?? 0), desde: mantToDate(m.createdAt), texto: [m.nombre, m.email, c?.proyecto, c?.nombre].join(" ") });
    }
    for (const c of (clients || [])) {
        if (c.pagaPorFuera !== true || getEstado(c) !== "cliente" || _conSena(modalidadDe(c)) || mantenimientoDeCliente(c)) continue;
        const sus = suscripcionDe(c);
        if (sus.estado !== "activa") continue;
        out.push({ ref: c, coleccion: "clientes", nombre: c.proyecto || c.nombre || "Cliente", persona: c.proyecto ? (c.nombre || "") : "",
            monto: sus.mensual, desde: sus.desde, texto: [c.proyecto, c.nombre, c.email, c.telefono].join(" ") });
    }
    const hoy = _diaDe(new Date());
    const [hy, hm] = hoy.split("-").map(Number);
    /* «Pagó» (Pablo, 10-nov: "un botón que diga Pagó que emita la factura, y hasta no marcarlo como pagado
       no se vaya hasta abajo de la lista"). `pagadoHasta` (YYYY-MM-DD) es el último cobro que se marcó
       pagado. El cobro de este ciclo que ya llegó (hoy incluido) y no está marcado queda `pendiente` y
       arriba de todo; el del alta no cuenta (se cobra al pasar a Cliente). */
    for (const f of out) {
        f.dia = Number(f.ref.diaCobro) || 0;
        f.pendiente = "";
        const dia = f.dia || f.desde?.getDate() || 0;
        if (!dia) { f.proximo = ""; continue; }
        const alta = _diaAlta(f.desde);
        const pagado = String(f.ref.pagadoHasta || "");
        let ultimo = _ymdDelMes(hy, hm - 1, dia);
        if (ultimo > hoy) ultimo = _ymdDelMes(hy, hm - 2, dia);
        if (ultimo > alta && ultimo > pagado && ultimo > PF_PAGADOS_HASTA) f.pendiente = ultimo;
        let k = hm - 1, ymd = _ymdDelMes(hy, k, dia);
        while ((ymd <= hoy || ymd <= pagado) && k < hm + 24) ymd = _ymdDelMes(hy, ++k, dia);
        if (alta && ymd < alta) ymd = alta;
        f.proximo = ymd;
    }
    return out.sort((a, b) => (a.pendiente ? 0 : 1) - (b.pendiente ? 0 : 1)
        || (a.pendiente || a.proximo || "9999").localeCompare(b.pendiente || b.proximo || "9999"));
}

/* Aviso de renovación (Pablo, 25-oct: "quiero que el bot envíe esta plantilla cuando sea la fecha de
   renovar"). El bot no sabe quién paga por afuera: cada vez que cambia esta lista se la pasa
   (wabot/admin.php renovaciones_sync) y su cron manda la plantilla el día del cobro. La respuesta
   trae los avisos de este mes, que la tabla muestra debajo del nombre. */
let renovaciones = null;   // { plantilla_activa, enviados: { "coleccion:id": { mes, ts, ok, resultado } } }
let renovacionesFirma = "";
let renovacionesTimer = null;
function _renovacionesFilas() {
    if (!clientesCargados || !mantenimientoCargado) return null;
    const clientePorMant = _clientePorSuscripcion();
    return _mantPorFueraLista().map(f => {
        const c = f.coleccion === "clientes" ? f.ref : clientePorMant.get(f.ref.id);
        return {
            id: `${f.coleccion}:${f.ref.id}`,
            tel: String(c?.telefono || f.ref.whatsapp || f.ref.telefono || ""),
            // Con proyecto, `nombre` es el negocio y `persona` quién paga; sin proyecto, solo está la persona.
            persona: f.persona || f.ref.nombre || "",
            negocio: f.persona ? f.nombre : "",
            monto: f.monto || 0,
            dia: f.dia || 0,
            desde: _diaAlta(f.desde),
            // El último cobro marcado «💵 Pagó» (23-nov): el bot manda el «recibimos tu pago» y no le recuerda el cobro al que pagó por adelantado.
            pagado: String(f.ref.pagadoHasta || "")
        };
    });
}
function programarSyncRenovaciones() {
    clearTimeout(renovacionesTimer);
    renovacionesTimer = setTimeout(sincronizarRenovaciones, 2500);
}
async function sincronizarRenovaciones(forzar = false) {
    if (!currentUser) return;
    const filas = _renovacionesFilas();
    if (!filas) return;
    const firma = JSON.stringify(filas);
    if (!forzar && firma === renovacionesFirma && renovaciones) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "renovaciones_sync", lista: firma }),
            credentials: "same-origin"
        });
        const data = await res.json();
        if (!data?.ok) throw new Error("respuesta sin ok");
        renovacionesFirma = firma;
        renovaciones = { plantilla_activa: !!data.plantilla_activa, enviados: data.enviados || {} };
        if (activeTab === "mantenimiento" && mantPlan === "lista") renderMantenimiento();
    } catch (e) {
        console.warn("No se pudo pasarle al bot la lista de los que pagan por afuera:", e);
    }
}
// Los avisos que salieron hoy aparecen sin recargar; la lista va igual solo si cambió.
setInterval(() => sincronizarRenovaciones(true), 30 * 60 * 1000);

/* Aviso de cobro rechazado (Pablo, 12-nov: "cuando un pago de mercadopago de una suscripción está
   atrasado, se le envíe por wabot al cliente... al día siguiente del primer pago rechazado, no más que
   eso"). El bot ve los rechazos en Mercado Pago, pero no sabe de qué cliente es cada suscripción: se le
   pasa el mismo cruce de Mantenimiento (_cruceMercadoPago) con el teléfono de cada uno
   (wabot/admin.php cobros_rechazados_sync). `seguro` = vinculada por ID o por nombre; las elegidas
   solo por la fecha no se le avisan al cliente (el bot le avisa a Pablo). */
let cobrosRechazadosFirma = "";
let cobrosRechazadosTimer = null;
function _cobrosRechazadosFilas() {
    if (!clientesCargados || !mantenimientoCargado || !ingresosMp) return null;
    const clientePorMant = _clientePorSuscripcion();
    return _cruceMercadoPago()
        // Las dadas de baja también (16-nov): el bot avisa la cancelación y necesita saber de quién era.
        .filter(k => k.sub && !k.porFuera)
        .map(k => {
            const c = k.esCliente ? k.ref : clientePorMant.get(k.ref.id) || null;
            const m = k.esCliente ? null : k.ref;
            return {
                id: `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}`,
                pre: k.sub.id,
                tel: String(_telefonoMantenimiento(c, m) || ""),
                persona: k.persona || String(c?.nombre || m?.nombre || ""),
                negocio: k.negocio || "",
                seguro: !!(k.porId || k.porNombre)
            };
        })
        .sort((a, b) => a.id.localeCompare(b.id));
}
function programarSyncCobrosRechazados() {
    clearTimeout(cobrosRechazadosTimer);
    cobrosRechazadosTimer = setTimeout(sincronizarCobrosRechazados, 3500);
}
async function sincronizarCobrosRechazados(forzar = false) {
    if (!currentUser || !clientesCargados || !mantenimientoCargado) return;
    // Sin las suscripciones de MP no hay cruce: se piden una vez (sin abrir Mantenimiento el bot se quedaría sin lista).
    if (!ingresosMp && !ingresosMpCargando && !ingresosMpError) await cargarIngresosMp();
    const filas = _cobrosRechazadosFilas();
    if (!filas) return;
    const firma = JSON.stringify(filas);
    if (!forzar && firma === cobrosRechazadosFirma) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "cobros_rechazados_sync", lista: firma }),
            credentials: "same-origin"
        });
        const data = await res.json();
        if (!data?.ok) throw new Error("respuesta sin ok");
        cobrosRechazadosFirma = firma;
        // El bot ya tiene esta lista: que la revise contra las charlas (si se está mirando Vincular con MP).
        vincAuditoriaAlDia();
    } catch (e) {
        console.warn("No se pudo pasarle al bot la lista de suscriptores de Mercado Pago:", e);
    }
}
// Cada media hora igual (renueva la fecha de la lista en el bot); las suscripciones nuevas de MP llegan al recargar.
setInterval(() => sincronizarCobrosRechazados(true), 30 * 60 * 1000);

/* ── Webs en mantenimiento → el bot (Pablo, 29-oct: "hacer visible lo invisible, lo vamos a mandar por
   wabot a través de plantilla así se automatiza") ──
   wabot/webs.php pide la portada de cada dominio cada media hora, avisa por plantilla cuando una web
   que estuvo caída vuelve, y desde el día 1 manda a cada cliente el resumen del mes anterior de su web
   (disponibilidad, visitas, errores, certificado). Igual que la renovación, el bot no sabe quiénes son:
   cada vez que cambia la lista (los mensuales activos, con o sin suscripción, y los del plan anual) se
   le pasa (webs_sync), y la respuesta trae cómo está cada web, los números del mes en curso y qué
   reporte salió, que van debajo del dominio en la tabla. */
let websBot = null;   // { plantillas: {reporte, caida}, mes, webs: {dominio: {...}}, reportes: {"coleccion:id": {mes, ts, ok, resultado}} }
let websBotFirma = "";
let websBotTimer = null;
// El ciclo vigente del cambio incluido (el mismo que muestra _mantCambiosHTML) y si ya se usó; {} si no hay ciclo.
function _websCicloCambio(c, m) {
    let period;
    if (m) period = mantCurrentPeriod(m);
    else if (c) {
        const s = suscripcionDe(c);
        if (!s.desde || s.desde > new Date()) return {};
        period = mantCurrentPeriod(null, new Date(), s.desde);
    } else return {};
    return { ciclo: _diaAlta(period.start), ciclo_fin: _diaAlta(period.next), cambio: !!mantUsedCurrentPeriod(m || c, period) };
}
/* 10-dic (Pablo: «yo no marco esas casillas, marcalas vos con cada cambio que hacemos»): Claude anota cada
   cambio que le hace a una web (wabot/webs-cambios.php, por SSH) y acá se tilda solo «Cambio del mes» del
   cliente si la marca cae dentro de su ciclo actual. */
const _websCambiosTildados = new Set();
function _websTildarCambiosHechos(filas, marcas) {
    for (const f of filas) {
        if (!f.ciclo || f.cambio || !f.dominio || _websCambiosTildados.has(f.id)) continue;
        const ts = Number(marcas[f.dominio]) || 0;
        if (!ts || ts * 1000 < Date.parse(`${f.ciclo}T00:00:00-03:00`)) continue;
        _websCambiosTildados.add(f.id);
        const [col, id] = f.id.split(":");
        if (col === "mantenimiento") toggleCambiosPeriodo(id, true);
        else if (col === "clientes") toggleCambiosCliente(id, true);
    }
}
function _websFilas() {
    if (!clientesCargados || !mantenimientoCargado) return null;
    const clientePorMant = _clientePorSuscripcion();
    const filas = new Map();
    const agregar = (coleccion, ref, c, m, plan, desde) => {
        const id = `${coleccion}:${ref.id}`;
        if (filas.has(id)) return;
        filas.set(id, {
            id,
            tel: String(_telefonoMantenimiento(c, m) || ""),
            // Con proyecto, `negocio` es el negocio y `persona` quién lo tiene; sin proyecto, solo la persona.
            persona: String(c?.nombre || m?.nombre || ""),
            negocio: String(c?.proyecto || "").trim(),
            dominio: _dominioMantenimiento(c, m) || _dominioDeErrores(c, m) || "",
            plan,
            desde: _diaAlta(desde),
            // 10-dic: el ciclo del «Cambio del mes» y si ya lo usó: el bot avisa «¿necesitás algún cambio?» a los
            // 20 días del ciclo si no lo usó (wabot/webs.php, wabot_webs_cambios_correr). Solo el plan mensual.
            ...(plan === "mensual" ? _websCicloCambio(c, m) : {})
        });
    };
    _mantFilas().filter(f => f.m && f.clave === "activo")
        .forEach(f => agregar("mantenimiento", f.m, clientePorMant.get(f.m.id) || null, f.m, "mensual", f.alta));
    const { anual, mensual } = _clientesEnMantenimiento();
    mensual.filter(c => !mantenimientoDeCliente(c) && suscripcionDe(c).estado === "activa")
        .forEach(c => agregar("clientes", c, c, null, "mensual", suscripcionDe(c).desde));
    anual.forEach(c => agregar("clientes", c, c, null, "anual", suscripcionDe(c).desde || mantToDate(c.entregadoAt)));
    return [...filas.values()].sort((a, b) => a.id.localeCompare(b.id));
}
function programarSyncWebs() {
    clearTimeout(websBotTimer);
    websBotTimer = setTimeout(sincronizarWebs, 3000);
}
async function sincronizarWebs(forzar = false) {
    if (!currentUser) return;
    const filas = _websFilas();
    if (!filas) return;
    const firma = JSON.stringify(filas);
    if (!forzar && firma === websBotFirma && websBot) return;
    try {
        await wabotAuthHandshake();
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "webs_sync", lista: firma }),
            credentials: "same-origin"
        });
        const data = await res.json();
        if (!data?.ok) throw new Error("respuesta sin ok");
        websBotFirma = firma;
        websBot = { plantillas: data.plantillas || {}, mes: data.mes || "", webs: data.webs || {}, reportes: data.reportes || {} };
        _websTildarCambiosHechos(filas, data.cambios_marcas || {});
        if (activeTab === "mantenimiento") renderMantenimiento();
    } catch (e) {
        console.warn("No se pudo pasarle al bot la lista de las webs en mantenimiento:", e);
    }
}
// El estado de cada web se refresca solo (el bot chequea cada media hora); la lista va igual solo si cambió.
setInterval(() => sincronizarWebs(true), 30 * 60 * 1000);

const WEBS_MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function _websMesNombre(ym) {
    return WEBS_MESES[Number(String(ym || "").slice(5, 7)) - 1] || String(ym || "");
}
function _websFechaHora(ts) {
    const d = aAR(new Date(ts * 1000));
    return `${fechaCortaJs(d).slice(0, 5)} ${String(d.getHours())}:${String(d.getMinutes()).padStart(2, "0")}`;
}
// Debajo del dominio: cómo está la web ahora, lo que va a decir el resumen del mes y qué reporte salió.
function _mantWebBotHTML(dominio, id) {
    if (!websBot) return "";
    const partes = [];
    const w = dominio ? websBot.webs?.[erroresDominio(dominio)] : null;
    if (w && w.ultimo_ts) {
        const hace = Math.max(0, Math.round((Date.now() / 1000 - w.ultimo_ts) / 60));
        const haceTxt = hace < 60 ? `hace ${hace} min` : `hace ${Math.round(hace / 60)} h`;
        if (w.ok) {
            partes.push(`<div class="muted" style="font-size:11px" title="El bot pide la portada cada media hora${w.ssl_hasta_ts ? `. Certificado de seguridad hasta el ${fechaCortaJs(new Date(w.ssl_hasta_ts * 1000))}` : ""}">🟢 Online · chequeada ${escapeHtml(haceTxt)}</div>`);
        } else {
            partes.push(`<div class="mp-vinculo mp-vinculo--falta" title="El bot no pudo cargar la portada. Te avisó por push y le avisa al cliente cuando vuelva (si la plantilla está activa).">🔴 No responde desde el ${escapeHtml(_websFechaHora(w.desde_ts))}${w.motivo ? ` · ${escapeHtml(w.motivo)}` : ""}</div>`);
        }
        if (w.mes) partes.push(`<div class="muted" style="font-size:11px" title="Lo que va a decir el resumen mensual del bot (${w.mes.dias} ${w.mes.dias === 1 ? "día monitoreado" : "días monitoreados"})">📊 ${escapeHtml(_websMesNombre(websBot.mes))}: ${escapeHtml(w.mes.disponibilidad)} · ${escapeHtml(w.mes.visitas)} · errores: ${escapeHtml(w.mes.errores)}</div>`);
    }
    const r = id ? websBot.reportes?.[id] : null;
    if (r && r.mes) {
        const cuando = fechaCortaJs(new Date(r.ts * 1000)).slice(0, 5);
        const motivos = { sin_chat: "sin teléfono", telefono: "teléfono raro", ambiguo: "dos chats con ese número", error: "WhatsApp no lo aceptó",
            sin_dominio: "sin dominio cargado", sin_datos: "sin datos de ese mes", pocos_datos: "pocos días monitoreados" };
        partes.push(r.ok
            ? `<div class="muted" style="font-size:11px">📨 Resumen de ${escapeHtml(_websMesNombre(r.mes))} enviado el ${escapeHtml(cuando)}</div>`
            : `<div class="muted" style="font-size:11px" title="El bot lo intentó el ${escapeHtml(cuando)} y no salió">Resumen de ${escapeHtml(_websMesNombre(r.mes))} sin enviar: ${escapeHtml(motivos[r.resultado] || r.resultado || "error")}</div>`);
    }
    return partes.join("");
}

function _renovacionNota(id) {
    const e = renovaciones?.enviados?.[id];
    if (!e || e.mes !== _diaDe(new Date()).slice(0, 7)) return "";
    const cuando = fechaCortaJs(new Date(e.ts * 1000)).slice(0, 5);
    if (e.ok) return `<div class="muted" style="font-size:12px">📨 Aviso de renovación enviado el ${escapeHtml(cuando)}</div>`;
    const motivos = { sin_chat: "sin teléfono", telefono: "teléfono raro", ambiguo: "dos chats con ese número", error: "WhatsApp no lo aceptó" };
    return `<div class="mp-vinculo mp-vinculo--falta">Aviso de renovación sin enviar el ${escapeHtml(cuando)}: ${escapeHtml(motivos[e.resultado] || e.resultado || "error")}</div>`;
}

/* «💵 Pagó»: abre la factura de la mensualidad (importe y período del ciclo ya cargados) y, al emitirla
   —o con «Pagó, sin factura»—, guarda `pagadoHasta` con ese cobro: la fila deja de estar arriba y
   pasa a esperar el del mes que viene. */
document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pf-pago]");
    if (!b) return;
    const [coleccion, id] = b.dataset.pfPago.split(":");
    const f = _mantPorFueraLista().find(x => x.coleccion === coleccion && x.ref.id === id);
    if (!f) return;
    // Desde el Calendario (13-nov) llega el cobro de ese día; desde Mantenimiento, el pendiente o el próximo.
    const cobro = b.dataset.pfCobro || f.pendiente || f.proximo || _diaDe(new Date());
    if (!dayModal.hidden) dayModal.hidden = true;
    const [y, m, d] = cobro.split("-").map(Number);
    const hasta = _diaDe(new Date(_fechaMp(_ymdDelMes(y, m, f.dia || f.desde?.getDate() || d)).getTime() - 86400000));
    const ref = f.ref;
    const c = coleccion === "clientes" ? ref : _clientePorSuscripcion().get(ref.id);
    const guardar = async (factura) => {
        await updateDoc(doc(db, coleccion, id), {
            pagadoHasta: cobro,
            pagadoAnterior: ref.pagadoHasta || null,
            pagadoAt: serverTimestamp(),
            pagadoFactura: factura ? numeroComprobante(factura.puntoVenta, factura.numero) : "",
            updatedAt: serverTimestamp()
        });
    };
    const [, mm, dd] = cobro.split("-");
    abrirFacturaModal({
        ...(c || {}),
        id: c?.id || `mantenimiento:${ref.id}`,
        nombre: c?.nombre || ref.nombre || ref.email || "Suscriptor",
        proyecto: c?.proyecto || "",
        modalidad: "mensual",
        montoMensual: f.monto,
        // Paga por afuera: la factura no es de ninguna suscripción de Mercado Pago.
        preapprovalId: ""
    }, {
        adhoc: true,
        titulo: `Pagó el cobro del ${dd}/${mm}`,
        periodo: { desde: cobro, hasta: hasta >= cobro ? hasta : cobro },
        alEmitir: guardar,
        sinFacturar: { texto: "Pagó, sin factura", accion: () => guardar(null) }
    });
});

document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-pf-deshacer]");
    if (!b) return;
    const [coleccion, id] = b.dataset.pfDeshacer.split(":");
    const ref = (coleccion === "clientes" ? clients : mantenimiento).find(x => x.id === id);
    if (!ref) return;
    if (!confirm(`¿Deshacer el pago de "${ref.proyecto || ref.nombre || "este cliente"}"?\n\nEl cobro vuelve a quedar sin pagar.${ref.pagadoFactura ? ` La ${ref.pagadoFactura} NO se anula.` : ""}`)) return;
    try {
        await updateDoc(doc(db, coleccion, id), { pagadoHasta: ref.pagadoAnterior || null, pagadoAnterior: null, pagadoAt: null, pagadoFactura: "", updatedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    }
});

document.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-dia-cobro]");
    if (!input) return;
    const [coleccion, id] = input.dataset.diaCobro.split(":");
    const n = Number(input.value);
    const valido = Number.isInteger(n) && n >= 1 && n <= 31;
    if (input.value !== "" && !valido) { alert("El día va del 1 al 31 (vacío: el día del alta)."); renderMantenimiento(); return; }
    input.disabled = true;
    try {
        await updateDoc(doc(db, coleccion, id), { diaCobro: valido ? n : null, updatedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
        input.disabled = false;
    }
});

/* Mantenimiento → Cobros (Pablo, 24-oct: "me gustaría poder vincular bien cada suscriptor con la
   web/cliente de admin, porque hay muchas discrepancias"). Una fila por mensual activo con la suscripción que
   le tocó en el cruce y un selector para elegir otra. Guardar escribe `preapprovalId` en el suscriptor o en
   el cliente (y se lo saca al que lo tuviera): desde ahí el cruce usa esa y deja de adivinar. Abajo, las
   suscripciones de Mercado Pago que no son de nadie. */
const MANT_VINC_FUERA = "__fuera";
let mantVincFiltro = "revisar";

/* Los vínculos contra las charlas del bot (Pablo, 23-nov: «cómo hacemos para reverificarlas todas»; tres
   clientes del mismo monto estaban vinculados en ciclo y el aviso de cobro atrasado salía a nombre de otro).
   wabot/auditar-vinculos.php mira, por cada suscripción, a qué charla se le mandó el link mensual de ese
   monto antes del alta y quién mandó el comprobante en los minutos siguientes. Acá se marca cada fila cuyo
   vínculo contradice eso, con el cliente que la charla señala. Audita la lista que este admin le pasa al
   bot (cobros_rechazados_sync), así que se pide después de cada sincronización. Solo lee: el vínculo lo
   corrige Pablo con el selector. */
let vincAuditoria = null;        // { resumen, vinculos, subs, porId: Map("coleccion:id" → vínculo) } | null
let vincAuditoriaFirma = null;   // la lista (la firma del sync) que se auditó o se está auditando

async function pedirVincAuditoria() {
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* el fetch de abajo falla con 401/403 */ }
        const res = await fetch("../wabot/admin.php?accion=auditar_vinculos_json", { credentials: "same-origin" });
        const data = res.ok ? await res.json() : null;
        return data?.ok ? { ...data, porId: new Map((data.vinculos || []).map(v => [v.id, v])) } : null;
    } catch (err) {
        console.warn("No se pudo traer la auditoría de los vínculos con Mercado Pago:", err);
        return null;
    }
}

/* Con la vista abierta y la lista ya pasada al bot: una auditoría por cada lista distinta. */
function vincAuditoriaAlDia() {
    if (activeTab !== "mantenimiento" || mantPlan !== "lista") return;
    if (!cobrosRechazadosFirma || vincAuditoriaFirma === cobrosRechazadosFirma) return;
    const firma = vincAuditoriaFirma = cobrosRechazadosFirma;
    pedirVincAuditoria().then(data => {
        if (firma !== vincAuditoriaFirma || !data) return;   // la lista cambió mientras tanto (ya se pidió otra) o falló
        vincAuditoria = data;
        if (activeTab === "mantenimiento") renderMantenimiento();
    });
}

const _vincDestino = k => `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}`;

/* Lo que dice la auditoría del vínculo de esta fila, si es de la suscripción que tiene ahora (recién
   corregido, lo viejo no se muestra: la auditoría nueva llega con la próxima sincronización). */
function _vincAuditoriaDe(k) {
    if (!vincAuditoria || !k.sub || k.porFuera) return null;
    const v = vincAuditoria.porId.get(_vincDestino(k));
    return v && v.pre === k.sub.id ? v : null;
}

/* Las suscripciones que la charla de este cliente señala como suyas (evidencia clara). */
function _vincSuyas(k) {
    const out = new Set();
    const destino = _vincDestino(k);
    for (const [pre, ev] of Object.entries(vincAuditoria?.subs || {})) {
        if ((ev.fichas || []).includes(destino)) out.add(pre);
    }
    return out;
}

function _vincAvisoCruzadaHTML(aud) {
    const suya = (aud.suya || []).map(s => s.texto).join("; ");
    return `<div class="mant-vinc-aviso" role="note">${escapeHtml(aud.texto)} ${suya
        ? `<strong>La de este cliente, según su charla: ${escapeHtml(suya)}.</strong>`
        : "Ninguna charla señala con claridad cuál es la de este cliente."}</div>`;
}

/* Característica + número (10 dígitos), como wabot_audvinc_tel del bot: para comparar teléfonos. */
function _tel10(raw) {
    let d = String(raw ?? "").replace(/\D/g, "").replace(/^0+/, "");
    if (d.startsWith("54") && d.length >= 12) d = d.slice(2).replace(/^0+/, "");
    if (d.length === 11 && d.startsWith("9")) d = d.slice(1);
    if (d.length === 12) {
        for (const area of [2, 3, 4]) {
            if (d.substr(area, 2) === "15") { d = d.slice(0, area) + d.slice(area + 2); break; }
        }
    }
    return d.length >= 10 ? d.slice(-10) : "";
}

/* Al pasar a Cliente con el plan mensual: la suscripción sin dueño que la charla de este cliente señala
   (por la ficha atada al chat, por el chat de su demo o por el teléfono). Se pide de nuevo: recién pagó.
   → { s (la suscripción de ingresosMp), ev (la evidencia) } | null */
async function _suscripcionSegunCharla(c, tomadas) {
    const aud = await pedirVincAuditoria();
    if (!aud?.subs) return null;
    const chat = c.id ? presentadoDeCliente(c) : null;
    // En Instagram la clave del chat no es un teléfono.
    const tels = (chat?.canal === "instagram" ? [c.telefono] : [c.telefono, chat?.tel, chat?.clave]).map(_tel10).filter(Boolean);
    for (const s of (ingresosMp?.suscripciones || [])) {
        const ev = aud.subs[String(s.id)];
        if (!ev || tomadas.has(String(s.id)) || (s.estado !== "authorized" && s.estado !== "paused")) continue;
        const suya = (c.id && (ev.cliente_id === c.id || (ev.fichas || []).includes(`clientes:${c.id}`)))
            || (chat?.clave && chat.clave === ev.clave)
            || tels.some(t => (ev.tels || []).includes(t));
        if (suya) return { s, ev };
    }
    return null;
}

function _mantVincEstado(k) {
    if (k.porFuera) return { clase: "ok", texto: "💵 Paga por afuera", revisar: false };
    if (!k.sub) return { clase: "mal", texto: k.porId ? "⚠ La vinculada no está en Mercado Pago" : "⚠ No aparece en Mercado Pago", revisar: true };
    const avisos = _mpAvisosTexto(k);
    // La charla dice que esta suscripción es de otro (23-nov): a revisar, esté vinculada por ID o sugerida.
    const aud = _vincAuditoriaDe(k);
    if (aud?.estado === "mal") {
        return { clase: "mal", texto: [`⚠ Cruzada: la charla dice que es de ${aud.sugerido?.quien || "otro cliente"}`, ...avisos].join(" · "), revisar: true, cruzada: aud };
    }
    // Otro monto en MP es un dato, no un error (Julieta Ledesma, 24-oct: paga $35.000, todavía no se le aumentó).
    const grave = k.baja || k.pausada || k.atrasada;
    if (k.porId) return grave ? { clase: "mal", texto: "⚠ " + avisos.join(" · "), revisar: true }
        : { clase: "ok", texto: ["✓ Vinculada", ...avisos].join(" · "), revisar: false };
    const como = k.porNombre ? "Sugerida por nombre" : k.aConfirmar ? "Sugerida por fecha · a confirmar" : "Sugerida por fecha";
    return { clase: grave ? "mal" : "duda", texto: [como, ...avisos].join(" · "), revisar: true, sugerida: true };
}

function _renderMantVincular(term) {
    const tb = document.getElementById("mantVincularTbody");
    if (!tb) return;
    const barra = document.getElementById("mantVincularBarra");
    const libresEl = document.getElementById("mantVincularLibres");
    const countEl = document.getElementById("mantCountVincular");
    if (!mantCruce) {
        const msg = ingresosMpError ? "No se pudo leer Mercado Pago: " + escapeHtml(ingresosMpError) : "Buscando las suscripciones en Mercado Pago…";
        tb.innerHTML = `<tr class="empty-row"><td colspan="5">${msg}</td></tr>`;
        if (barra) barra.innerHTML = "";
        if (libresEl) libresEl.innerHTML = "";
        return;
    }
    const cruce = [...mantCruce.values()];
    const dueno = new Map(cruce.filter(k => k.sub).map(k => [k.sub.id, k.negocio || k.persona || k.nombre]));
    // Las que se pueden elegir: las vigentes y las canceladas que llegaron a cobrar algún mes (las de alta y
    // baja el mismo día son reintentos), más la que ya tiene cada uno.
    const subs = (ingresosMp?.suscripciones || [])
        .filter(s => s.estado !== "cancelled" || (s.baja && new Date(s.baja) - new Date(s.alta) > 86400000) || dueno.has(String(s.id)))
        .map(s => ({ ...s, id: String(s.id), monto: Number(s.monto) || 0 }))
        .sort((a, b) => a.monto - b.monto || String(a.alta).localeCompare(String(b.alta)));
    const dm = d => fechaCortaJs(d ? new Date(d) : null).slice(0, 5);
    const etiqueta = (s, k) => {
        const de = dueno.get(s.id);
        return [s.nombre || "Sin nombre", fmtMoney(s.monto), "alta " + dm(s.alta),
            s.estado === "cancelled" ? "cancelada " + dm(s.baja) : s.estado === "paused" ? "pausada" : "",
            de && k.sub?.id !== s.id ? "ya asignada a " + de : ""].filter(Boolean).join(" · ");
    };
    const opciones = k => {
        const valor = k.porFuera ? MANT_VINC_FUERA : k.sub?.id || "";
        // La que su charla señala (auditoría del bot, 23-nov) va marcada: es la que hay que elegir si está cruzado.
        const suyas = _vincSuyas(k);
        const op = s => `<option value="${escapeHtml(s.id)}"${s.id === valor ? " selected" : ""}>${escapeHtml(etiqueta(s, k) + (suyas.has(s.id) ? " · ★ la de su charla" : ""))}</option>`;
        const mismo = subs.filter(s => s.monto === k.monto), otras = subs.filter(s => s.monto !== k.monto);
        return `<option value=""${valor === "" ? " selected" : ""}>— Ninguna (se adivina por monto y fecha) —</option>
            <option value="${MANT_VINC_FUERA}"${valor === MANT_VINC_FUERA ? " selected" : ""}>💵 Paga por afuera</option>
            ${mismo.length ? `<optgroup label="De ${escapeHtml(fmtMoney(k.monto))}">${mismo.map(op).join("")}</optgroup>` : ""}
            ${otras.length ? `<optgroup label="Otros montos">${otras.map(op).join("")}</optgroup>` : ""}`;
    };

    const filas = cruce.map(k => ({ k, e: _mantVincEstado(k) }));
    const revisar = filas.filter(f => f.e.revisar);
    if (countEl) countEl.textContent = revisar.length;
    const porNombre = filas.filter(f => f.e.sugerida && f.k.porNombre && f.e.clase !== "mal");
    const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    // Los que contradicen la charla (auditoría del bot, 23-nov): arriba de la tabla y al lado del título, que está plegado.
    const cruzadas = filas.filter(f => f.e.cruzada).length;
    const cruzadasTxt = cruzadas ? `⚠ ${cuenta(cruzadas, "vínculo contradice", "vínculos contradicen")} la charla del cliente` : "";
    const cruzadasEl = document.getElementById("mantVincularCruzados");
    if (cruzadasEl) { cruzadasEl.textContent = cruzadasTxt; cruzadasEl.hidden = !cruzadas; }
    const aud = vincAuditoria?.resumen;
    if (barra) barra.innerHTML = `
        <button type="button" class="seg-chip${mantVincFiltro === "revisar" ? " active" : ""}" data-vinc-filtro="revisar">Para revisar <span class="seg-chip-count">${revisar.length}</span></button>
        <button type="button" class="seg-chip${mantVincFiltro === "todos" ? " active" : ""}" data-vinc-filtro="todos">Todos <span class="seg-chip-count">${filas.length}</span></button>
        <span class="muted mant-vinc-resumen">${cuenta(filas.filter(f => f.k.porId).length, "vinculado", "vinculados")} · ${cuenta(filas.filter(f => f.e.sugerida).length, "sugerido", "sugeridos")} · ${cuenta(filas.filter(f => !f.k.sub && !f.k.porFuera).length, "sin Mercado Pago", "sin Mercado Pago")} · ${cuenta(filas.filter(f => f.k.porFuera).length, "paga por afuera", "pagan por afuera")}</span>
        ${porNombre.length ? `<button type="button" class="btn-primary mant-vinc-todas" data-vinc-confirmar-nombre>Confirmar las ${porNombre.length} sugeridas por nombre</button>` : ""}
        ${cruzadas ? `<p class="mant-vinc-cruzadas">${cruzadasTxt}: la suscripción que tiene vinculada es de otro. Elegile la marcada con ★ y guardá.</p>` : ""}
        ${aud ? `<p class="muted mant-vinc-auditoria">Revisado contra las charlas del bot: ${cuenta(aud.ok_charla, "vínculo confirmado", "vínculos confirmados")} por la charla, ${aud.ok_nombre + aud.ok_webhook} por el nombre del titular o la ficha, ${aud.sin_prueba} sin prueba y ${cuenta(aud.mal, "cruzado", "cruzados")}.</p>` : ""}`;

    let lista = mantVincFiltro === "revisar" ? revisar : filas;
    if (term) lista = lista.filter(({ k }) => [k.negocio, k.persona, k.nombre, k.sub?.nombre].join(" ").toLowerCase().includes(term));
    tb.innerHTML = lista.length ? lista.map(({ k, e }) => {
        const destino = `${k.esCliente ? "clientes" : "mantenimiento"}:${escapeHtml(k.ref.id)}`;
        const actual = k.porFuera ? MANT_VINC_FUERA : k.sub?.id || "";
        return `<tr>
            <td><div>${escapeHtml(k.negocio || k.nombre)}</div>${k.persona ? `<div class="muted" style="font-size:12px">${escapeHtml(k.persona)}</div>` : ""}</td>
            <td>${fmtMoney(k.monto)}/mes<div class="muted" style="font-size:12px">alta ${escapeHtml(dm(k.desde))}</div></td>
            <td><select class="mant-vinc-select" data-vinc-select="${destino}" data-vinc-actual="${escapeHtml(actual)}" aria-label="Suscripción de Mercado Pago de ${escapeHtml(k.negocio || k.nombre)}">${opciones(k)}</select>${e.cruzada ? _vincAvisoCruzadaHTML(e.cruzada) : ""}</td>
            <td><span class="mant-vinc-estado mant-vinc-estado--${e.clase}">${escapeHtml(e.texto)}</span></td>
            <td class="actions-cell"><button type="button" class="btn-ghost btn-sm" data-vinc-guardar="${destino}"${e.sugerida || (!k.porId && !k.porFuera && actual && !e.cruzada) ? "" : " hidden"}>${e.sugerida ? "Confirmar" : "Guardar"}</button>
                ${(k.atrasada || k.baja || k.pausada) && !k.porFuera
                    ? `<button type="button" class="btn-ghost btn-sm" data-vinc-fuera="${destino}" data-vinc-dia="${_mantVincDiaCobro(k)}" title="La suscripción se cortó y te transfiere: pasa a «Pagan por afuera», con su día de cobro">💵 Paga por afuera</button>` : ""}</td>
        </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="5">${term ? "Nadie con esa búsqueda." : "Nada para revisar: cada mensual tiene su suscripción vinculada o paga por afuera."}</td></tr>`;

    if (libresEl) {
        const libres = subs.filter(s => (s.estado === "authorized" || s.estado === "paused") && !dueno.has(s.id));
        libresEl.innerHTML = libres.length ? `
            <p class="mant-pf-titulo">Suscripciones de Mercado Pago sin cliente (${libres.length})</p>
            <p class="muted mant-pf-nota">Elegilas arriba en el cliente que corresponda. Si es alguien que no está como Cliente, pasalo a Cliente con el plan mensual.</p>
            <div class="mant-pf-sinmp">${libres.map(s => `<div class="mp-vinculo mp-vinculo--falta">${escapeHtml(etiqueta(s, {}))}${s.semaforo === "yellow" || s.semaforo === "red" ? " · cobro atrasado" : ""}</div>`).join("")}</div>` : "";
    }
}

/* El día de cobro de un mensual que pasa a pagar por afuera (2-nov): el que ya tenía o, si no, el día del
   mes en que arrancó su suscripción de MP (o su plan). 0 si no hay de dónde sacarlo. */
function _mantVincDiaCobro(k) {
    const ya = Number(k.ref?.diaCobro) || 0;
    if (ya) return ya;
    const desde = k.sub?.alta ? new Date(k.sub.alta) : (k.desde ? new Date(k.desde) : null);
    return desde && !Number.isNaN(desde.getTime()) ? desde.getDate() : 0;
}

/* Guarda el vínculo de cada uno: [{ destino: "coleccion:id", valor: id de la suscripción | MANT_VINC_FUERA | "", dia? }]. */
async function _mantVincGuardar(cambios) {
    const batch = writeBatch(db);
    const tocados = new Set(cambios.map(c => c.destino));
    for (const { destino, valor, dia } of cambios) {
        const [coleccion, id] = destino.split(":");
        const fuera = valor === MANT_VINC_FUERA;
        batch.update(doc(db, coleccion, id), { preapprovalId: fuera ? "" : valor, pagaPorFuera: fuera, updatedAt: serverTimestamp(),
            ...(fuera && Number(dia) > 0 ? { diaCobro: Number(dia) } : {}) });
        if (!valor || fuera) continue;
        // Una suscripción es de uno solo: se le saca al que la tuviera.
        for (const [col, lista] of [["clientes", clients || []], ["mantenimiento", mantenimiento || []]]) {
            for (const x of lista) {
                if (String(x.preapprovalId || "").trim() !== valor || tocados.has(`${col}:${x.id}`)) continue;
                tocados.add(`${col}:${x.id}`);
                batch.update(doc(db, col, x.id), { preapprovalId: "", updatedAt: serverTimestamp() });
            }
        }
    }
    try {
        await batch.commit();
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    }
}

document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-vinc-select]");
    if (!sel) return;
    const btn = sel.closest("tr")?.querySelector("[data-vinc-guardar]");
    if (!btn) return;
    const cambio = sel.value !== sel.dataset.vincActual;
    btn.hidden = !cambio && btn.textContent !== "Confirmar";
    if (cambio) btn.textContent = "Guardar";
});

document.addEventListener("click", async (e) => {
    const filtro = e.target.closest("[data-vinc-filtro]");
    if (filtro) { mantVincFiltro = filtro.dataset.vincFiltro; renderMantenimiento(); return; }
    // Pablo, 2-nov: "la suscripción se rompe y me transfieren": a «Pagan por afuera» en un clic.
    const fuera = e.target.closest("[data-vinc-fuera]");
    if (fuera) {
        const nombre = fuera.closest("tr")?.querySelector("td")?.textContent.trim() || "este cliente";
        const dia = Number(fuera.dataset.vincDia) || 0;
        if (!confirm(`¿${nombre} pasa a pagar por afuera (transferencia)?\n\nSe le saca la suscripción de Mercado Pago${dia ? ` y queda con día de cobro el ${dia}` : ""}. Lo ves en Mantenimiento → Por afuera.`)) return;
        fuera.disabled = true;
        await _mantVincGuardar([{ destino: fuera.dataset.vincFuera, valor: MANT_VINC_FUERA, dia }]);
        fuera.disabled = false;
        return;
    }
    const guardar = e.target.closest("[data-vinc-guardar]");
    if (guardar) {
        const sel = guardar.closest("tr")?.querySelector("[data-vinc-select]");
        if (!sel) return;
        const otro = sel.value && sel.value !== MANT_VINC_FUERA && sel.selectedOptions[0]?.textContent.includes("ya asignada a ");
        if (otro && !confirm(`Esa suscripción está asignada a otro cliente.\n\n${sel.selectedOptions[0].textContent}\n\n¿Pasarla a este?`)) return;
        guardar.disabled = true;
        await _mantVincGuardar([{ destino: guardar.dataset.vincGuardar, valor: sel.value }]);
        guardar.disabled = false;
        return;
    }
    if (e.target.closest("[data-vinc-confirmar-nombre]")) {
        const cambios = [...(mantCruce?.values() || [])]
            .filter(k => { const est = _mantVincEstado(k); return est.sugerida && k.porNombre && est.clase !== "mal"; })
            .map(k => ({ destino: `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}`, valor: k.sub.id }));
        if (!cambios.length || !confirm(`¿Vincular ${cambios.length} cliente${cambios.length === 1 ? "" : "s"} con la suscripción que comparte su nombre?\n\nQuedan fijas; las podés cambiar después acá.`)) return;
        await _mantVincGuardar(cambios);
    }
});

/* ── Mantenimiento → Cobros fallidos (Pablo, 6-nov: "que solo me muestre qué pagos fallaron, cuáles están
   reintentando y cuáles se dieron de baja. Hay clientes que pasan de suscripción a pagar por afuera… no los
   puedo sacar ni nada"). Uno por suscripción, con dos salidas: «Pagó por afuera» (pasa a Por afuera y sale
   solo) y «Ocultar» (queda guardado en mantenimiento/cobros_ocultos, con la fecha del evento: si vuelve a
   fallar otro día, aparece de nuevo). Los que ya pagan por afuera no aparecen. */
const MANT_OCULTOS_ID = "cobros_ocultos";
let mantOcultos = null;   // el doc mantenimiento/cobros_ocultos ({ tipoEvento: "ocultos", claves: [...] }) o null

const FALLIDO_TIPO = {
    reintentando: { texto: "⏳ Reintentando", clase: "duda" },
    fallo: { texto: "✕ Falló el cobro", clase: "mal" },
    baja: { texto: "✕ Se dio de baja", clase: "mal" },
    pausada: { texto: "⏸ Pausada", clase: "duda" },
};

function _cobrosFallidos() {
    const out = [];
    const vistos = new Set();
    const cruce = mantCruce ? [...mantCruce.values()] : [];
    const kDeSub = new Map(cruce.filter(k => k.sub).map(k => [k.sub.id, k]));
    const claveN = n => String(n || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    // El último cobro de cada suscripción y el último aprobado de cada nombre de Mercado Pago.
    const ultimo = new Map();
    const aprobadoDe = new Map();
    for (const c of (intentosCobro || [])) {
        const sub = String(c.suscripcion);
        const p = ultimo.get(sub);
        if (!p || String(c.fecha) > String(p.fecha)) ultimo.set(sub, c);
        if (c.pagoEstado === "approved") {
            const n = claveN(c.nombre);
            if (n && String(c.fecha) > String(aprobadoDe.get(n) || "")) aprobadoDe.set(n, String(c.fecha));
        }
    }
    const destinoDe = k => k ? `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}` : "";
    const detalleDe = c => {
        const e = c ? _intentoEstado(c) : null;
        return { motivo: e?.motivo || "", proximo: e?.proximo || "", intento: e?.clase === "reintentando" ? e.texto.replace(/^⏳ Rechazado · /, "") : "",
            // Para los avisos al cliente (5-dic): el cobro de MP es la marca del bot (primero:/ultimo:{id}).
            cobroId: String(c?.id || ""), intentoN: Number(c?.intento) || 0, venceMp: c?.vence || "", fechaCobro: c?.fecha || "" };
    };
    const agregar = r => {
        if (vistos.has(r.clave)) return;
        vistos.add(r.clave);
        // 16-nov: los que pagan por afuera tienen su propia columna; su «Ocultar» es aparte (el «Pagó por afuera»
        // guarda la clave sin prefijo, así que el que se pasa a Por afuera sale de una columna y entra en la otra).
        r.porFuera = !!r.porFuera;
        r.oculto = `${r.porFuera ? "fuera|" : ""}${r.clave}|${r.fecha && !Number.isNaN(new Date(r.fecha).getTime()) ? _diaDe(new Date(r.fecha)) : ""}`;
        out.push(r);
    };

    // 1. Mensuales activos acá cuya suscripción de Mercado Pago se dio de baja, se pausó o tiene el cobro atrasado.
    for (const k of cruce) {
        if (!k.sub || !(k.baja || k.pausada || k.atrasada)) continue;
        const c = ultimo.get(k.sub.id);
        agregar({ clave: "sub:" + k.sub.id, tipo: k.baja ? "baja" : k.pausada ? "pausada" : "reintentando", destino: destinoDe(k), porFuera: k.porFuera,
            nombre: k.negocio || k.nombre, persona: k.persona, nombreMp: k.sub.nombre, monto: k.sub.monto || k.monto,
            fecha: k.baja ? k.sub.baja : k.pausada ? null : c ? new Date(c.fecha) : null, dia: _mantVincDiaCobro(k), ...detalleDe(c) });
    }
    // 2. Las bajas y pausas que avisó el webhook de Mercado Pago (suscriptores de Mantenimiento).
    const clientePorMant = _clientePorSuscripcion();
    for (const f of _mantFilas()) {
        if (f.clave === "activo") continue;
        const m = f.m, cli = m ? clientePorMant.get(m.id) : null;
        const pf = m?.pagaPorFuera === true || cli?.pagaPorFuera === true;
        const pre = String(m?.preapprovalId || f.aviso?.preapprovalId || "").trim();
        agregar({ clave: pre ? "sub:" + pre : "aviso:" + (f.aviso?.id || m?.id), tipo: f.clave === "baja" ? "baja" : "pausada", porFuera: pf,
            destino: m ? "mantenimiento:" + m.id : "", avisoId: f.aviso?.id || "",
            nombre: cli?.proyecto || m?.nombre || f.aviso?.email || "Suscriptor", persona: cli?.proyecto ? (cli.nombre || m?.nombre || "") : "",
            nombreMp: "", monto: Number(m?.monto ?? f.aviso?.monto ?? MANT_PLAN_MONTO[m?.plan || f.aviso?.plan] ?? 0),
            fecha: mantToDate(f.aviso?.fechaBaja) || mantToDate(f.aviso?.createdAt),
            dia: Number(m?.diaCobro) || mantToDate(m?.createdAt)?.getDate() || 0, ...detalleDe(pre ? ultimo.get(pre) : null) });
    }
    // 3. Clientes cargados en Clientes con la suscripción en baja o pausada.
    for (const c of _clientesEnMantenimiento().mensual) {
        if (mantenimientoDeCliente(c)) continue;
        const clave = _claveMantCliente(c);
        if (clave !== "baja" && clave !== "pausado") continue;
        const s = suscripcionDe(c);
        agregar({ clave: s.preapprovalId ? "sub:" + s.preapprovalId : "cliente:" + c.id, tipo: clave === "baja" ? "baja" : "pausada", porFuera: c.pagaPorFuera === true,
            destino: "clientes:" + c.id, avisoId: s.aviso?.id || "", nombre: c.proyecto || c.nombre || "Cliente", persona: c.proyecto ? (c.nombre || "") : "",
            nombreMp: c.nombreMp || "", monto: s.mensual, fecha: s.bajaMp || mantToDate(s.aviso?.fechaBaja) || mantToDate(s.aviso?.createdAt) || null,
            dia: Number(c.diaCobro) || s.desde?.getDate() || 0, ...detalleDe(s.preapprovalId ? ultimo.get(s.preapprovalId) : null) });
    }
    // 4. Los cobros de Mercado Pago cuyo último intento falló (últimos 45 días). No cuenta el de alguien que
    //    después pagó (otra suscripción a su nombre, o el primer pago que rebotó y se volvió a suscribir).
    const rebotes = _altasRechazadas();
    const reboteDe = new Map(rebotes.map(g => [g.clave, g]));
    const nro = _intentosNumerados();
    const limite = Date.now() - 45 * 86400000;
    const nombresPorFuera = new Set([...(clients || []), ...(mantenimiento || [])]
        .filter(x => x.pagaPorFuera === true)
        // El nombre de MP guardado o, igual completo, el de la persona (Bernal Fleet, 6-nov: MP «Andrés Bernal»).
        .flatMap(x => [x.nombreMp, x.nombre, x.contactoNombre].map(claveN).filter(n => n.includes(" "))));
    for (const [sub, c] of ultimo) {
        const e = _intentoEstado(c);
        if (e.clase !== "reintentando" && e.clase !== "rechazado") continue;
        if (new Date(c.fecha).getTime() < limite) continue;
        if (String(aprobadoDe.get(claveN(c.nombre)) || "") > String(c.fecha)) continue;
        const primerPago = nro.get(c) === 1;
        const rebote = primerPago ? reboteDe.get(claveN(c.nombre) || c.suscripcion) : null;
        if (rebote?.seSuscribio) continue;
        const propio = kDeSub.get(sub) || null;
        // El cliente del rebote solo cuenta si salió por el nombre o por el chat; por monto y fecha es una adivinanza.
        const seguro = rebote?.k && (rebote.porNombre || rebote.porChat) ? rebote.k : null;
        // A nombre de alguien que ya paga por afuera (su nombre de MP quedó en la ficha): va a la columna Por afuera.
        const pf = !!(claveN(c.nombre) && nombresPorFuera.has(claveN(c.nombre))) || !!(propio || seguro)?.porFuera;
        const k = propio || (rebote?.k && (!rebote.k.porFuera || pf) ? rebote.k : null);
        agregar({ clave: "sub:" + sub, tipo: e.clase === "reintentando" ? "reintentando" : c.estadoSuscripcion === "cancelled" ? "baja" : "fallo", primerPago, porFuera: pf,
            destino: destinoDe(k), nombre: k ? (k.negocio || k.nombre) : (c.nombre || "Sin nombre"), persona: k ? k.persona : "",
            nombreMp: c.nombre || "", monto: Number(c.monto) || 0, fecha: new Date(c.fecha),
            dia: k ? _mantVincDiaCobro(k) : new Date(c.fecha).getDate(), aConfirmar: !!k && !propio && !rebote?.porNombre, ...detalleDe(c) });
    }
    // Teléfono y hasta cuándo está pago (Pablo, 16-nov: "MR Construcciones no puedo saber cuándo se le vence,
    // ni el número de teléfono, faltan datos"). Pagado hasta = el último cobro aprobado de esa suscripción
    // (o, sin él, el último a nombre del titular de MP) + 1 mes.
    const aprobadoSub = new Map();
    for (const c of (intentosCobro || [])) {
        if (c.pagoEstado !== "approved") continue;
        const sub = String(c.suscripcion);
        if (String(c.fecha) > String(aprobadoSub.get(sub) || "")) aprobadoSub.set(sub, String(c.fecha));
    }
    for (const r of out) {
        const pre = r.clave.startsWith("sub:") ? r.clave.slice(4) : "";
        const ult = (pre && aprobadoSub.get(pre)) || (r.nombreMp && aprobadoDe.get(claveN(r.nombreMp))) || "";
        const d = ult ? new Date(ult) : null;
        r.ultimoPago = d && !Number.isNaN(d.getTime()) ? d : null;
        if (r.ultimoPago) { const v = new Date(r.ultimoPago); v.setMonth(v.getMonth() + 1); r.vence = v; } else r.vence = null;
        r.telefono = _fallidoTelefono(r.destino);
    }
    const ocultos = new Set(mantOcultos?.claves || []);
    return out.filter(r => !ocultos.has(r.oculto)).sort((a, b) => (b.fecha ? new Date(b.fecha) : 0) - (a.fecha ? new Date(a.fecha) : 0));
}

/* El teléfono de la ficha de un destino "clientes:id" / "mantenimiento:id"; "" si no hay. */
function _fallidoTelefono(destino) {
    const [col, id] = String(destino || "").split(":");
    if (!id) return "";
    let c = null, m = null;
    if (col === "clientes") {
        c = (clients || []).find(x => x.id === id) || null;
        m = c && typeof mantenimientoDeCliente === "function" ? mantenimientoDeCliente(c) || null : null;
    } else {
        m = (mantenimiento || []).find(x => x.id === id) || null;
        c = m ? _clientePorSuscripcion().get(m.id) || null : null;
    }
    return String(_telefonoMantenimiento(c, m) || "").trim();
}

async function _mantOcultosGuardar(claves) {
    const ref = doc(db, "mantenimiento", MANT_OCULTOS_ID);
    await setDoc(ref, { tipoEvento: "ocultos", claves, updatedAt: serverTimestamp(), ...(mantOcultos?.createdAt ? {} : { createdAt: serverTimestamp() }) }, { merge: true });
}

/* Pasa a pagar por afuera desde Cobros fallidos: el vínculo de siempre (_mantVincGuardar, con su día de cobro)
   y, como la suscripción se cortó, el estado vuelve a activo y se borra el aviso de baja o pausa: si no, seguiría
   contando como baja y no aparecería en Por afuera. */
async function _mantFallidoAPorFuera(destino, dia, avisoId, oculto, nombreMp = "", alDia = false) {
    const [coleccion, id] = destino.split(":");
    await _mantVincGuardar([{ destino, valor: MANT_VINC_FUERA, dia }]);
    const ref = (coleccion === "clientes" ? clients : mantenimiento).find(x => x.id === id);
    const extra = coleccion === "clientes"
        ? (ref?.estadoSuscripcion === "baja" ? { estadoSuscripcion: "activa" } : {})
        : ((ref?.estado || "activo") !== "activo" ? { estado: "activo" } : {});
    // El nombre de Mercado Pago queda en la ficha: si esa suscripción vieja vuelve a fallar, se reconoce sola.
    if (nombreMp && !String(ref?.nombreMp || "").trim()) extra.nombreMp = nombreMp;
    /* Desde la lista (25-nov), una suscripción al día que pasa a por afuera: el cobro de este ciclo ya lo hizo
       Mercado Pago, así que queda pagado y el primero a transferir es el del mes que viene. */
    if (alDia && Number(dia) > 0 && !ref?.pagadoHasta) {
        const hoy = _diaDe(new Date());
        const [hy, hm] = hoy.split("-").map(Number);
        let ultimo = _ymdDelMes(hy, hm - 1, Number(dia));
        if (ultimo > hoy) ultimo = _ymdDelMes(hy, hm - 2, Number(dia));
        extra.pagadoHasta = ultimo;
    }
    const avisos = new Set([avisoId, ...mantenimientoAvisos.filter(a => ref && _avisoEsDe(a, ref)).map(a => a.id)].filter(Boolean));
    try {
        if (Object.keys(extra).length) await updateDoc(doc(db, coleccion, id), { ...extra, updatedAt: serverTimestamp() });
        for (const a of avisos) await deleteDoc(doc(db, "mantenimiento", a));
        if (oculto) await _mantOcultosGuardar([...new Set([...(mantOcultos?.claves || []), oculto])]);
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    }
}

document.addEventListener("click", async (e) => {
    const fuera = e.target.closest("[data-fallido-fuera]");
    if (fuera) {
        const nombre = fuera.dataset.nombre || "este cliente";
        const dia = Number(fuera.dataset.dia) || 0;
        if (!confirm(`¿${nombre} paga por afuera (transferencia)?\n\nDeja de esperar la suscripción de Mercado Pago y pasa a «Por afuera»${dia ? `, con día de cobro el ${dia}` : ""}.`)) return;
        fuera.disabled = true;
        await _mantFallidoAPorFuera(fuera.dataset.fallidoFuera, dia, fuera.dataset.aviso, fuera.dataset.oculto, "", fuera.dataset.alDia === "1");
        return;
    }
    const ocultar = e.target.closest("[data-fallido-ocultar]");
    if (ocultar) {
        ocultar.disabled = true;
        try {
            await _mantOcultosGuardar([...new Set([...(mantOcultos?.claves || []), ocultar.dataset.fallidoOcultar])]);
        } catch (err) {
            console.error(err);
            alert("No se pudo ocultar: " + err.message);
            ocultar.disabled = false;
        }
        return;
    }
    if (e.target.closest("[data-fallido-mostrar]")) {
        if (!confirm("¿Volver a mostrar todos los cobros fallidos que ocultaste?")) return;
        try { await _mantOcultosGuardar([]); } catch (err) { console.error(err); alert("Error: " + err.message); }
    }
});

document.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-fallido-asignar]");
    if (!sel || !sel.value) return;
    const opt = sel.selectedOptions[0];
    const dia = Number(opt?.dataset.dia) || 0;
    if (!confirm(`¿Es de ${opt.textContent.trim()} y pagó por afuera?\n\nPasa a Por afuera${dia ? `, con día de cobro el ${dia}` : ""}, y este cobro sale de la lista.`)) { sel.value = ""; return; }
    sel.disabled = true;
    await _mantFallidoAPorFuera(sel.value, dia, "", sel.dataset.oculto, sel.dataset.nombreMp || "");
});

function _claveMantCliente(c) {
    const s = suscripcionDe(c);
    if (s.aviso?.tipoEvento === "pausa") return "pausado";
    if (s.estado === "baja") return "baja";
    return s.estado === "activa" ? "activo" : "sin_susc";
}

/* Los números de arriba de Mantenimiento (antes estaban en Clientes): lo que
   entra por mes (las suscripciones activas de Mercado Pago y las cargadas
   activas a mano en un cliente sin suscripción), las webs entregadas del plan
   mensual que todavía no tienen la suscripción y los cobros anuales vencidos o
   que vencen en los próximos DIAS_AVISO_RENOVACION días. */
function _updateMantCounters(filas, sinSusc) {
    const clientesActivos = clients.filter(c => getEstado(c) === "cliente");
    const deMercadoPago = filas
        .filter(f => f.m && f.clave === "activo")
        .reduce((sum, f) => sum + Number(f.m.monto ?? MANT_PLAN_MONTO[f.m.plan] ?? 0), 0);
    const aMano = clientesActivos
        .filter(c => !_conSena(modalidadDe(c)) && !mantenimientoDeCliente(c))
        .map(suscripcionDe)
        .filter(s => s.estado === "activa")
        .reduce((sum, s) => sum + s.mensual, 0);
    const mrrEl = document.getElementById("mrrActivo");
    if (mrrEl) mrrEl.textContent = fmtMoney(deMercadoPago + aMano);
    // 16-oct: de dónde sale, con el cruce contra Mercado Pago (las diferencias con el Calendario se ven acá).
    const detalleEl = document.getElementById("mrrDetalle");
    if (detalleEl) {
        const cruce = mantCruce ? [...mantCruce.values()] : [];
        const suma = l => l.reduce((a, k) => a + k.monto, 0);
        const conSub = cruce.filter(k => k.sub && !k.baja), porFuera = cruce.filter(k => k.porFuera), sinEncontrar = cruce.filter(k => !k.sub && !k.porFuera);
        const deBaja = cruce.filter(k => k.baja);
        const asignadas = new Set(cruce.filter(k => k.sub).map(k => k.sub.id));
        const libres = (ingresosMp?.suscripciones || []).filter(s => s.estado === "authorized" && !asignadas.has(String(s.id)));
        detalleEl.hidden = !mantCruce;
        detalleEl.textContent = !mantCruce ? "" : [
            `${fmtMoney(suma(conSub))} por Mercado Pago`,
            porFuera.length ? `${fmtMoney(suma(porFuera))} por afuera` : "",
            sinEncontrar.length ? `${fmtMoney(suma(sinEncontrar))} sin encontrar en Mercado Pago (${sinEncontrar.length})` : "",
            deBaja.length ? `${fmtMoney(suma(deBaja))} dados de baja en Mercado Pago y activos acá (${deBaja.length})` : "",
            libres.length ? `${libres.length} suscripción${libres.length === 1 ? "" : "es"} de Mercado Pago sin cliente (${fmtMoney(libres.reduce((a, s) => a + (Number(s.monto) || 0), 0))})` : "",
        ].filter(Boolean).join(" · ");
    }

    const porActivar = sinSusc.map(suscripcionDe)
        .filter(s => s.estado === "pendiente" && (!s.desde || s.desde <= new Date())).length;
    const porActivarEl = document.getElementById("porActivar");
    if (porActivarEl) {
        porActivarEl.textContent = porActivar;
        porActivarEl.style.color = porActivar ? "var(--warning)" : "";
    }

    const anualesACobrar = clientesActivos
        .map(renovacionAnualDe)
        .filter(r => r && !r.legado && (r.estado === "vencido" || r.estado === "por_vencer"));
    const anualesEl = document.getElementById("anualesACobrar");
    if (anualesEl) {
        const vencidos = anualesACobrar.filter(r => r.estado === "vencido").length;
        anualesEl.textContent = anualesACobrar.length
            ? `${anualesACobrar.length} · ${fmtMoney(anualesACobrar.reduce((sum, r) => sum + r.monto, 0))}`
            : "0";
        anualesEl.style.color = vencidos ? "var(--danger)" : anualesACobrar.length ? "var(--warning)" : "";
    }
}

/* ── Mantenimiento: una sola lista (Pablo, 25-nov: «quiero que esté todo centralizado, no me gusta que esté
   dividido en distintas categorías… que suscripción, paga por afuera, plan anual y pagos fallidos sean solo
   filtros… si hay una suscripción poder marcarla que paga por afuera, un cobro fallido también, y tener todo
   en una misma lista»). Una fila por cliente con cómo paga (suscripción de MP, por afuera o anual), cómo está
   su cobro (al día, próximo cobro, sin pagar, falló, reintentando, se dio de baja) y, en la misma fila, lo que
   se puede hacer. Los recuadros de arriba son los filtros (`mantFiltro`). Los cobros fallidos de Mercado Pago
   van en la fila de su cliente; los que no son de nadie, en una fila propia con «¿quién es?». */
let mantFiltro = "todos";

function _mantItems(filas, sinSusc, anual) {
    const clientePorMant = _clientePorSuscripcion();
    const items = new Map();
    const nuevo = (key, tipo, c, m, extra = {}) => {
        if (items.has(key)) return items.get(key);
        const it = { key, tipo, c: c || null, m: m || null, ...extra };
        items.set(key, it);
        return it;
    };
    const enSusc = _mantEnSuscripcion(filas, sinSusc);
    for (const f of enSusc.filas) nuevo("mantenimiento:" + f.m.id, "suscripcion", clientePorMant.get(f.m.id), f.m, { fila: f });
    for (const c of enSusc.clientes) nuevo("clientes:" + c.id, "suscripcion", c, null);
    for (const pf of _mantPorFueraLista()) {
        const esCli = pf.coleccion === "clientes";
        nuevo(`${pf.coleccion}:${pf.ref.id}`, "porfuera", esCli ? pf.ref : clientePorMant.get(pf.ref.id), esCli ? null : pf.ref, { pf });
    }
    for (const c of anual) nuevo("clientes:" + c.id, "anual", c, null, { anualR: renovacionAnualDe(c) });

    const fallidosListos = !!(mantCruce && intentosCobro);
    if (fallidosListos) {
        for (const r of _cobrosFallidos()) {
            // Los que ya pagan por afuera: su suscripción vieja de MP no es un cobro a revisar.
            if (r.porFuera) continue;
            let it = r.destino ? items.get(r.destino) : null;
            if (!it && r.destino) {
                const [col, id] = r.destino.split(":");
                const ref = (col === "clientes" ? clients : mantenimiento).find(x => x.id === id);
                if (ref) {
                    const m = col === "mantenimiento" ? ref : null;
                    it = nuevo(r.destino, "suscripcion", m ? clientePorMant.get(id) : ref, m, { fila: m ? filas.find(f => f.m === m) : null });
                }
            }
            if (!it) it = nuevo("fallido:" + r.clave, "suscripcion", null, null);
            if (it.tipo === "porfuera" || it.tipo === "anual") continue;
            if (!it.fallido) it.fallido = r;
        }
    }

    const out = [...items.values()];
    for (const it of out) {
        const { c, m, pf, fallido: r } = it;
        const proyecto = String(c?.proyecto || "").trim();
        it.nombre = pf?.nombre || proyecto || c?.nombre || m?.nombre || r?.nombre || m?.email || "Sin nombre";
        let persona = pf ? pf.persona : proyecto ? (c?.nombre || m?.nombre || "") : (!c && !m ? r?.persona || "" : "");
        if (String(persona || "").trim().toLowerCase() === it.nombre.trim().toLowerCase()) persona = "";
        it.persona = persona || "";
        it.monto = it.tipo === "anual" ? (it.anualR?.monto || _num(c?.valorTotal))
            : pf ? pf.monto
            : m ? Number(m.monto ?? MANT_PLAN_MONTO[m.plan] ?? 0)
            : c ? suscripcionDe(c).mensual
            : Number(r?.monto) || 0;
        it.fallidoFiltro = !!r || !!pf?.pendiente;
        it.urgente = it.fallidoFiltro || (!!it.anualR && !it.anualR.legado && it.anualR.estado === "vencido");
        const tel = _telefonoMantenimiento(c, m) || r?.telefono || "";
        it.tel = cleanArgPhone(tel);
        // 10-dic: también por el nombre con el que figura en Mercado Pago (el de la suscripción vinculada,
        // el que quedó guardado en la ficha y el del cobro fallido), sin importar tildes ni mayúsculas.
        const subMp = [m, c].map(x => x && mantCruce?.get(x)?.sub?.nombre).filter(Boolean);
        it.texto = _mantNorm([it.nombre, it.persona, c?.nombre, c?.proyecto, c?.email, m?.nombre, m?.email, r?.nombreMp,
            c?.nombreMp, m?.nombreMp, ...subMp, tel, _dominioMantenimiento(c, m)].join(" "));
    }
    // 30-nov: las webs dadas de baja no figuran (ni en Cobros fallidos ni como «sin pagar»): están en Bajas.
    return { items: out.filter(it => !_esWebDeBaja(it.c, it.m, [it.nombre, it.c?.proyecto], true)), fallidosListos };
}

const _mantNorm = s => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

function _mantPasaFiltro(it, filtro) {
    if (filtro === "fallidos") return it.fallidoFiltro;
    return filtro === "todos" || it.tipo === filtro;
}

// «Cambio del mes» (un cambio incluido por ciclo), en la celda del cliente.
function _mantCambiosHTML(c, m) {
    let period, attr;
    if (m) {
        period = mantCurrentPeriod(m);
        attr = `data-mant-check="${escapeHtml(m.id)}"`;
    } else if (c) {
        const s = suscripcionDe(c);
        if (!s.desde || s.desde > new Date()) return "";
        period = mantCurrentPeriod(null, new Date(), s.desde);
        attr = `data-cli-cambio="${escapeHtml(c.id)}"`;
    } else return "";
    const pidio = mantUsedCurrentPeriod(m || c, period);
    return `<label class="mant-cambio" title="Un cambio incluido por ciclo. Se habilita nuevamente el ${escapeHtml(mantLongDate(period.next))}">
        <input type="checkbox" ${attr} ${pidio ? "checked" : ""}> Cambio del mes <span class="muted">(${mantShortDate(period.start)} al ${mantShortDate(period.next)})</span></label>`;
}

/* ── Pagos fallidos → los avisos al cliente (Pablo, 5-dic: «agregar a pagos fallidos un listado de mensajes
   que ya se mandaron (las etapas, no los textos enteros) y que falta mandar y cuándo se van a mandar»).
   Lo que ya salió lo guarda el bot (wabot/pagos-seguimiento.php: cobros-rechazados.json y renovaciones.json);
   lo que falta se calcula acá con los mismos plazos que usan sus crons (vienen en la respuesta).
   Las secuencias (ver memoria plantillas-pagos-cliente-23nov):
     suscripción de MP: 1.er rechazo → último intento (pagar por transferencia) → a los 2 días, pago pendiente
                        → a la semana, a vos «dar de baja»;
     se dio de baja:    aviso de baja → el día que se le termina lo pago, pago pendiente → a la semana, a vos;
     paga por afuera:   recordatorio el día del cobro → a los 7 días, pago pendiente → a la semana, a vos. */
let pagosSeg = null;
let pagosSegCargando = false;
let pagosSegTs = 0;
async function cargarPagosSeguimiento(forzar = false) {
    if (pagosSegCargando || !currentUser) return;
    if (!forzar && pagosSeg && Date.now() - pagosSegTs < 10 * 60 * 1000) return;
    pagosSegCargando = true;
    try {
        try { await wabotAuthHandshake(); } catch (e) { /* el fetch de abajo falla con 401/403 */ }
        const res = await fetch("../wabot/admin.php?accion=pagos_seguimiento_json", { credentials: "same-origin", cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (data?.ok) { pagosSeg = data; pagosSegTs = Date.now(); }
    } catch (err) {
        console.warn("No se pudieron traer del bot los avisos de cobro:", err);
    } finally {
        pagosSegCargando = false;
        if (activeTab === "mantenimiento" && pagosSeg) renderMantenimiento();
    }
}

const SEG_RES = {
    ok: "enviado", ya: "ya lo tenía", antes: "no se mandó: es de antes del 24-nov", baja: "no se manda: la web está en Bajas",
    inactiva: "no salió: la plantilla está apagada", sin_chat: "no salió: sin teléfono en la ficha", telefono: "no salió: el teléfono no parece de WhatsApp",
    ambiguo: "no salió: el número coincide con dos chats", pago_mp: "no se mandó: ya pagó según Mercado Pago", pagado: "no se mandó: ya estaba marcado «Pagó»",
    tarde_baja: "no salió: el bot lo vio con menos de 6 h para la baja",
    cruzado: "frenado: el vínculo con MP está cruzado", dudoso:"frenado: entró un pago sin dueño de ese monto (se reintenta)",
    error_mp: "Mercado Pago no contestó (se reintenta)", error: "falló el envío (se reintenta)", ocupado: "se reintenta", frenado: "frenado",
};
const _segHecho = r => r === "ok" || r === "ya";
function _segDia(ts) { return fechaCortaJs(aAR(new Date(ts * 1000))).slice(0, 5); }
// "05/12 · en 3 días" para lo que falta (ymd en hora argentina).
function _segCuando(ymd) {
    const hoy = argYmd(Math.floor(Date.now() / 1000));
    const dias = Math.round((_fechaMp(ymd) - _fechaMp(hoy)) / 86400000);
    const rel = dias <= 0 ? "hoy" : dias === 1 ? "mañana" : `en ${dias} días`;
    return `${fechaCorta(ymd)} · ${rel}`;
}
// El día en que el cron lo manda: el primer momento entre las `desde` y las 20 h desde `ts` (hora argentina).
function _segYmdDesde(ts) {
    const P = pagosSeg?.plazos || {};
    const d = aAR(new Date(ts * 1000));
    let ymd = argYmd(ts);
    if (d.getHours() >= (P.hora_hasta || 20)) ymd = ymdAgregarDias(ymd, 1);
    return ymd;
}
const _segHoras = h => h % 24 === 0 ? (h / 24 === 7 ? "una semana" : `${h / 24} días`) : `${h} h`;

/* Etapas de una fila: [{ estado: "ok" | "no" | "espera" | "corta", texto, detalle }] o { nota } si no hay secuencia. */
function _segEtapas(it) {
    const S = pagosSeg, P = S.plazos;
    const r = it.fallido, pf = it.pf;
    const et = [];
    const hecho = (texto, e, ts) => et.push({ estado: _segHecho(e) ? "ok" : "no", ts: _segHecho(e) ? ts || 0 : 0, texto, detalle: [ts ? _segDia(ts) : "", _segHecho(e) && e === "ok" ? "" : (SEG_RES[e] || e)].filter(Boolean).join(" · ") });
    const espera = (texto, detalle, plantilla) => et.push({ estado: "espera", texto,
        detalle: detalle + (plantilla && S.plantillas?.[plantilla] === false ? " · ⚠ la plantilla está apagada" : "") });
    const corta = (texto, detalle) => et.push({ estado: "corta", texto, detalle });
    const aVos = "A vos: «no pagó, dar de baja»";
    // Pago pendiente + a vos, desde un registro con a48_ts / vencido_ts (el de MP o el de por afuera).
    const plazo = (e, ymdAviso, tituloAviso) => {
        const horas = e.plazo_h || P.aviso_horas;
        tituloAviso = tituloAviso || `Pago pendiente (${_segHoras(horas)} para pagar)`;
        if (e.cerrado) { corta("Se cortó: pagó", _segDia(e.cerrado)); return; }
        if (e.cruzado_ts) { corta("Plazo frenado: el vínculo con MP está cruzado", _segDia(e.cruzado_ts)); return; }
        if (e.a48_ts) hecho(tituloAviso, e.a48_res, e.a48_ts);
        else espera(tituloAviso, _segCuando(ymdAviso < argYmd(Math.floor(Date.now() / 1000)) ? argYmd(Math.floor(Date.now() / 1000)) : ymdAviso), "aviso_pago_48h");
        // 9-dic: el día antes del «dar de baja», al cliente «mañana se da de baja el servicio».
        const tManana = "Aviso al cliente: mañana se da de baja";
        const hManana = P.baja_manana_horas || 24;
        if (e.pb_ts) hecho(tManana, e.pb_res, e.pb_ts);
        else if (e.vencido_ts) { /* el plazo venció antes de que existiera este aviso */ }
        else if (e.a48_ts && _segHecho(e.a48_res)) espera(tManana, _segCuando(argYmd(e.a48_ts + (horas - hManana) * 3600)), "aviso_baja_manana");
        else if (!e.a48_ts) espera(tManana, "el día antes del «dar de baja»", "aviso_baja_manana");
        if (e.pb_res === "pago_mp") { corta(aVos, "no corre: el aviso de mañana encontró el pago en MP (marcale «💵 Pagó»)"); return; }
        if (e.vencido_ts) hecho(aVos, "ok", e.vencido_ts);
        else if (e.a48_ts && !_segHecho(e.a48_res)) corta(aVos, "no corre: el aviso de pago pendiente no le llegó");
        else if (e.a48_ts) espera(aVos, _segCuando(_segYmdDesde(e.a48_ts + horas * 3600)));
        else espera(aVos, `${_segHoras(horas)} después del pago pendiente`);
    };

    if (pf?.pendiente && !r) {
        // Paga por afuera, con un cobro sin pagar.
        const cobro = pf.pendiente;
        const R = S.renov?.[it.key] || {};
        const pl = R.plazo?.cobro === cobro ? R.plazo : null;
        const env = R.envio?.mes === cobro.slice(0, 7) ? R.envio : null;
        et.notas = pl?.nota ? [pl.nota] : [];
        const titulo = `Recordatorio del cobro del ${fechaCorta(cobro)}`;
        if (pl) hecho(titulo, "ok", pl.aviso_ts);
        else if (env) hecho(titulo, env.res, env.ts);
        else if (cobro >= argYmd(Math.floor(Date.now() / 1000))) espera(titulo, `${_segCuando(cobro)}, desde las ${P.hora_renovacion || 10} h`, "renovacion_por_fuera");
        else corta(titulo, "no salió: el bot no lo tenía en su lista ese día");
        if (pl) plazo(pl, _segYmdDesde(pl.aviso_ts + P.dias_por_fuera * 86400));
        else {
            corta("Pago pendiente", `${P.dias_por_fuera} días después del recordatorio, si el recordatorio le llegó`);
            corta(aVos, "una semana después");
        }
        return _segConRespuestas(et, it.key);
    }
    if (!r) return null;
    if (r.tipo === "pausada") return { nota: "Pausada: el bot no le manda avisos de cobro." };
    if (r.primerPago) return { nota: "Es el primer pago de la suscripción: el bot no le escribe (lo atendés vos)." };
    const pre = r.clave.startsWith("sub:") ? r.clave.slice(4) : "";
    const vinc = pre ? S.lista?.[pre] : null;
    const bloqueo = !vinc ? "El bot no sabe de quién es esta suscripción: al cliente no le escribe (a vos sí te avisa)."
        : !vinc.seguro ? "El vínculo con MP está elegido solo por la fecha: al cliente no le escribe hasta que lo confirmes en Vincular con MP."
        : !vinc.tel ? "Sin teléfono en la ficha: al cliente no le puede escribir." : "";
    // El registro de esa marca; si hay varios (uno mandado a mano, «ultimo:{cobro}:30nov»), el último.
    const reg = marca => {
        let mejor = null;
        for (const [k, v] of Object.entries(S.mp || {})) {
            if ((k === marca || k.startsWith(marca + ":")) && (!mejor || (v.ts || 0) >= (mejor.ts || 0))) mejor = v;
        }
        return mejor;
    };
    const prim = r.cobroId ? reg("primero:" + r.cobroId) : null;
    const ult = r.cobroId ? reg("ultimo:" + r.cobroId) : null;
    const baja = pre ? reg("baja:" + pre) : null;
    et.notas = [prim, ult, baja].map(x => x?.nota).filter(Boolean);

    if (r.tipo === "baja" && baja && !ult) {
        hecho("Aviso de baja: ¿seguir por otro medio?", baja.res, baja.ts);
        if (!_segHecho(baja.res)) { corta("Pago pendiente", "no corre: el aviso de baja no le llegó"); return et; }
        if (baja.hasta) plazo(baja, baja.hasta, `Pago pendiente (el ${fechaCorta(baja.hasta)} se le termina lo pago)`);
        return _segConRespuestas(et, vinc?.id || (it.key.startsWith("fallido:") ? "" : it.key));
    }
    if (r.tipo === "baja" && !ult && !prim) {
        return { nota: bloqueo || "No le salió ningún aviso: la baja se vio tarde (más de 3 días) o no era una renovación." };
    }

    // Rechazo de la cuota (reintentando, o MP ya no reintenta / la canceló tras el último intento).
    const hoy = argYmd(Math.floor(Date.now() / 1000));
    const primerDia = r.fechaCobro ? argYmd(Math.floor(new Date(r.fechaCobro).getTime() / 1000)) : "";
    if (prim) hecho("Cobro rechazado (1.er intento)", prim.res, prim.ts);
    else if (ult || r.intentoN >= 4 || !primerDia || Math.round((_fechaMp(hoy) - _fechaMp(primerDia)) / 86400000) > 2) corta("Cobro rechazado (1.er intento)", "no salió: se vio tarde");
    else espera("Cobro rechazado (1.er intento)", `${_segCuando(hoy)}, de ${P.hora_desde} a ${P.hora_hasta} h`, "cobro_rechazado");

    const tUlt = "Último intento de MP: pagar por transferencia";
    if (ult) hecho(tUlt, ult.res, ult.ts);
    else if (r.tipo === "reintentando") {
        const hasta = r.venceMp ? argYmd(Math.floor(new Date(r.venceMp).getTime() / 1000)) : "";
        espera(tUlt, `cuando MP haga el 4.º intento${r.intentoN ? ` (va ${r.intentoN} de 4)` : ""}${hasta ? `, a más tardar el ${fechaCorta(hasta)}` : ""}`, "cobro_rechazado_ultimo");
    } else corta(tUlt, "no salió: MP ya no reintenta");

    if (ult && ult.paso === "transferencia" && _segHecho(ult.res)) plazo(ult, _segYmdDesde(ult.ts + P.dias_ultimo * 86400));
    else if (ult && _segHecho(ult.res)) {
        // Los de antes del 30-nov: sin aviso de pago pendiente, a las 48 h a vos.
        if (ult.cerrado) corta("Se cortó: pagó", _segDia(ult.cerrado));
        else if (ult.vencido_ts) hecho(aVos, "ok", ult.vencido_ts);
        else espera(aVos, _segCuando(_segYmdDesde(ult.ts + 48 * 3600)));
    } else if (ult) corta("Pago pendiente", "no corre: el aviso del último intento no le llegó");
    else if (r.tipo === "reintentando") {
        espera("Pago pendiente (una semana para pagar)", `${P.dias_ultimo} días después del último intento`, "aviso_pago_48h");
        espera("Aviso al cliente: mañana se da de baja", "el día antes del «dar de baja»", "aviso_baja_manana");
        espera(aVos, "una semana después del pago pendiente");
    }
    // Bloqueado y sin nada enviado: lo que falta tampoco va a salir.
    if (bloqueo && !et.some(e => e.estado === "ok")) return { nota: bloqueo };
    return _segConRespuestas(et, vinc?.id || (it.key.startsWith("fallido:") ? "" : it.key));
}

/* Lo que contestó el cliente desde el primer aviso de esta secuencia que le llegó (6-dic: «quiero que si
   el cliente contestó, figure ahí la respuesta»). El bot manda sus mensajes desde el primer aviso de cobro
   (pagos-seguimiento.php → respuestas); acá quedan los de este cobro. */
function _segConRespuestas(et, id) {
    const enviados = et.filter(e => e.estado === "ok" && e.ts).map(e => e.ts);
    et.respuestas = null;
    if (!enviados.length) return et;
    const desde = Math.min(...enviados);
    et.respuestas = (pagosSeg?.respuestas?.[id] || []).filter(m => m.ts >= desde);
    return et;
}

function _segRespuestasHTML(resp) {
    if (!resp) return "";
    if (!resp.length) return `<div class="seg-avisos-nota">💬 Sin respuesta del cliente todavía</div>`;
    const hora = ts => { const d = aAR(new Date(ts * 1000)); return `${_segDia(ts)} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
    return `<div class="seg-resp"><div class="seg-avisos-tit">💬 Lo que escribió después del aviso</div>${resp.map(m =>
        `<div class="seg-resp-msj"><span class="muted">${escapeHtml(hora(m.ts))}</span> ${escapeHtml(m.t)}</div>`).join("")}</div>`;
}

function _segHTML(it) {
    if (!pagosSeg) return pagosSegCargando ? `<div class="seg-avisos muted">Trayendo del bot los avisos…</div>` : "";
    const x = _segEtapas(it);
    if (!x) return "";
    const nota = Array.isArray(x) ? "" : x.nota;
    const et = Array.isArray(x) ? x : [];
    const notas = Array.isArray(x) ? (x.notas || []) : [];
    const icono = { ok: "✓", no: "✕", espera: "⏳", corta: "–" };
    return `<div class="seg-avisos" title="Los avisos de cobro que el bot le manda al cliente por WhatsApp">
        <div class="seg-avisos-tit">📨 Avisos al cliente</div>
        ${nota ? `<div class="seg-avisos-nota">${escapeHtml(nota)}</div>` : ""}
        ${et.length ? `<ol>${et.map(e => `<li class="seg-${e.estado}"><span class="seg-ico">${icono[e.estado]}</span><span><strong>${escapeHtml(e.texto)}</strong>${e.detalle ? ` <span class="muted">· ${escapeHtml(e.detalle)}</span>` : ""}</span></li>`).join("")}</ol>` : ""}
        ${notas.map(n => `<div class="seg-avisos-nota">✎ ${escapeHtml(n)}</div>`).join("")}
        ${_segRespuestasHTML(Array.isArray(x) ? x.respuestas : null)}
    </div>`;
}

function _mantItemHTML(it, ctx) {
    const { c, m, pf, fallido: r, tipo, anualR } = it;
    const destino = it.key.startsWith("fallido:") ? "" : it.key;
    const ref = m || c;
    const baja = r?.tipo === "baja";
    const fh = d => { if (!d) return ""; const x = new Date(d); return Number.isNaN(x.getTime()) ? "" : fechaCortaJs(x); };
    const s = c ? suscripcionDe(c) : null;
    const alta = m ? mantToDate(m.createdAt) : pf ? pf.desde : c ? (s.desde || mantToDate(c.entregadoAt)) : null;

    // Cliente
    const clienteTd = `<td>
        <div style="font-weight:700;font-size:15px">${escapeHtml(it.nombre)}</div>
        ${it.persona ? `<div class="muted" style="font-size:12px">${escapeHtml(it.persona)}</div>` : ""}
        ${m?.email ? `<div class="muted" style="font-size:11px">${escapeHtml(m.email)}</div>` : ""}
        ${c ? `<div class="muted" style="font-size:11px">${webEntregada(c) ? "Web entregada" : "Web en desarrollo"}${alta ? ` · desde ${mantLongDate(alta)}` : ""}</div>`
            : alta ? `<div class="muted" style="font-size:11px">Alta ${mantLongDate(alta)}</div>` : ""}
        ${tipo !== "anual" && !baja && ref ? _anioMantHTML(alta) + _mantCambiosHTML(c, m) : ""}
        ${c ? _botonVerChat(c) : ""}
    </td>`;

    // Cómo paga
    const modo = tipo === "anual" ? `<span class="mant-modo mant-modo--anual">Pago anual</span>`
        : tipo === "porfuera" ? `<span class="mant-modo mant-modo--fuera">💵 Por afuera</span>`
        : `<span class="mant-modo mant-modo--mp">Suscripción MP</span>`;
    const planLabel = m ? (m.planLabel || MANT_PLAN_LABELS[m.plan] || m.plan || "") : c ? (s.plan?.label || "") : "";
    const pagaTd = `<td>
        ${modo}
        <div style="margin-top:4px">${fmtMoney(it.monto)}/${tipo === "anual" ? "año" : "mes"}${planLabel ? ` <span class="muted" style="font-size:12px">· ${escapeHtml(planLabel)}</span>` : ""}</div>
        ${tipo === "suscripcion" && ref && !baja ? _mpVinculoHTML(ref, !m, false) : ""}
        ${!ref && r?.nombreMp ? `<div class="muted" style="font-size:12px">MP: ${escapeHtml(r.nombreMp)}</div>` : ""}
        ${ref && r?.nombreMp && r.nombreMp !== it.nombre && baja ? `<div class="muted" style="font-size:12px">MP: ${escapeHtml(r.nombreMp)}${r.aConfirmar ? " · a confirmar" : ""}</div>` : ""}
        ${pf ? `<label class="mant-dia-cobro">Cobra el día <input type="number" class="mant-pf-dia" min="1" max="31" step="1" inputmode="numeric" value="${pf.dia || ""}" placeholder="${pf.desde ? pf.desde.getDate() : ""}" data-dia-cobro="${escapeHtml(destino)}" aria-label="Día del mes en que se le cobra a ${escapeHtml(it.nombre)}" title="Día del mes (1 a 31). Vacío: el día del alta"></label>` : ""}
    </td>`;

    // Cobro
    let cobro = "";
    if (r) {
        const t = FALLIDO_TIPO[r.tipo];
        const vencido = r.vence && r.vence.getTime() < Date.now();
        cobro = `<span class="mant-vinc-estado mant-vinc-estado--${t.clase}">${t.texto}</span>${r.primerPago ? ` <span class="muted" style="font-size:12px">· el primer pago</span>` : ""}
            <div class="intento-detalle" style="font-size:12px;margin-top:4px">${[
                r.fecha ? `${r.tipo === "baja" ? "Baja" : r.tipo === "pausada" ? "Pausada" : "Último intento"} el ${escapeHtml(fh(r.fecha).slice(0, 5))}` : "",
                r.intento ? escapeHtml(r.intento.charAt(0).toUpperCase() + r.intento.slice(1)) : "",
                r.motivo ? `Motivo: ${escapeHtml(r.motivo)}` : "",
                r.proximo ? `Próximo reintento: ${escapeHtml(fh(r.proximo).slice(0, 5))}` : "",
                r.vence ? `<strong>${vencido ? "Venció" : "Pagado hasta"} el ${escapeHtml(fh(r.vence))}</strong>` : `<strong>Sin pagos aprobados en MP</strong>`,
                r.ultimoPago ? `Último pago: ${escapeHtml(fh(r.ultimoPago))}` : "",
            ].filter(Boolean).map(x => `<div>${x}</div>`).join("")}</div>`;
    } else if (pf) {
        cobro = (pf.pendiente ? ctx.vencio(pf.pendiente) : ctx.cuando(pf.proximo) ? `<div>Próximo cobro: ${ctx.cuando(pf.proximo)}</div>` : `<span class="muted">sin fecha</span>`)
            + ctx.pagoNota(pf, destino) + _renovacionNota(destino)
            + (ctx.reboteDe.has(pf.ref) ? (g => `<div class="mp-vinculo mp-vinculo--falta" title="Intentó suscribirse en Mercado Pago como ${escapeHtml(g.nombre)} y no quedó suscripto${g.porNombre ? "" : " (encontrado por monto y fecha: a confirmar)"}">Intentó suscribirse el ${escapeHtml(fechaCortaJs(g.ultimo).slice(0, 5))}${g.motivo ? ` · ${escapeHtml(g.motivo)}` : ""}${g.intentos > 1 ? ` · ${g.intentos} intentos` : ""}</div>`)(ctx.reboteDe.get(pf.ref)) : "");
    } else if (tipo === "anual") {
        const color = { vencido: "var(--danger)", por_vencer: "#F59E0B" }[anualR?.estado] || "";
        cobro = !anualR ? `<span class="muted">—</span>`
            : anualR.legado
                ? (anualR.proximo ? `<div style="font-size:12px;font-weight:600;color:${color || "var(--text-muted)"}">${anualR.estado === "vencido" ? "Terminó el mantenimiento incluido el" : "Mantenimiento incluido hasta el"} ${mantLongDate(anualR.proximo)}</div>` : `<span class="muted">—</span>`)
            : !anualR.proximo
                ? `<div class="muted" style="font-size:12px">El cobro anual se cuenta desde la seña</div>`
                : `<div style="font-size:12px;font-weight:600;color:${color || "var(--text-muted)"}">${anualR.estado === "vencido" ? "Cobro anual vencido el" : "Próximo cobro anual:"} ${mantLongDate(anualR.proximo)}</div>
                   ${anualR.ultimo ? `<div class="muted" style="font-size:11px">Último cobro: ${fmtMoney(_num(anualR.ultimo.monto))}${mantToDate(anualR.ultimo.at) ? ` · ${mantLongDate(mantToDate(anualR.ultimo.at))}` : ""}</div>` : ""}
                   <button type="button" class="btn-ghost btn-xs" data-renovar-id="${escapeHtml(c.id)}" style="margin-top:4px" title="Anota el cobro del año y pasa el próximo al año siguiente">Registrar cobro anual</button>`;
    } else if (c && !m) {
        const clave = _claveMantCliente(c);
        cobro = clave === "activo" ? `<span style="color:#4ade80;font-weight:700">● Al día</span>`
            : `<span style="color:#F59E0B;font-weight:700">○ Sin suscripción todavía</span>${s.estado === "pendiente" ? `<div><button type="button" class="btn-ghost btn-xs" data-suscripto-id="${escapeHtml(c.id)}" style="margin-top:4px" title="El cliente ya está pagando la mensualidad: la deja activa">Ya se suscribió</button></div>` : ""}`;
    } else {
        cobro = `<span style="color:#4ade80;font-weight:700">● Al día</span>`;
    }
    const cobroTd = `<td>${cobro}${it.fallidoFiltro ? _segHTML(it) : ""}</td>`;

    // Contacto y web
    let contactoTd;
    if (ref) {
        const contacto = _mantContactoHTML(c, m);
        contactoTd = `<td class="mant-contacto">${contacto.telefono}<div class="mant-dom">${contacto.dominio}</div></td>`;
    } else {
        contactoTd = `<td class="mant-contacto"><span class="muted">—</span></td>`;
    }

    // Acciones
    const acc = [];
    if (tipo === "suscripcion") {
        if (ref) {
            const k = mantCruce?.get(ref);
            const dia = r?.dia || (k ? _mantVincDiaCobro(k) : 0) || Number(ref.diaCobro) || alta?.getDate() || 0;
            acc.push(`<button type="button" class="${r ? "btn-primary" : "btn-ghost"} btn-sm" data-fallido-fuera="${escapeHtml(destino)}" data-dia="${dia}" data-aviso="${escapeHtml(r?.avisoId || it.fila?.aviso?.id || "")}" data-oculto="${escapeHtml(r?.oculto || "")}" data-al-dia="${r ? "0" : "1"}" data-nombre="${escapeHtml(it.nombre)}" title="Te paga por transferencia: deja de esperar la suscripción de Mercado Pago y pasa a «Por afuera»${dia ? `, con día de cobro el ${dia}` : ""}">💵 Paga por afuera</button>`);
        } else if (r) {
            acc.push(`<select class="mant-vinc-select mant-fallido-select" data-fallido-asignar data-oculto="${escapeHtml(r.oculto)}" data-nombre-mp="${escapeHtml(r.nombreMp || "")}" aria-label="De qué cliente es">
                <option value="">💵 Pagó por afuera… ¿quién es?</option>
                ${ctx.candidatos.map(k => `<option value="${escapeHtml(k.destino)}" data-dia="${k.dia || 0}">${escapeHtml([k.nombre, k.persona, fmtMoney(k.monto), k.porFuera ? "ya paga por afuera" : ""].filter(Boolean).join(" · "))}</option>`).join("")}
              </select>`);
        }
        if (r) acc.push(`<button type="button" class="btn-ghost btn-sm" data-fallido-ocultar="${escapeHtml(r.oculto)}" title="Saca este cobro fallido de la lista. Si vuelve a fallar otro día, aparece de nuevo.">Ocultar</button>`);
        if (m && it.fila?.aviso && !r) acc.push(`<button type="button" class="btn-ghost btn-sm" data-mant-aviso-del="${escapeHtml(it.fila.aviso.id)}" title="Borra el aviso de baja o pausa de Mercado Pago (por ejemplo, si reactivó la suscripción)">Quitar aviso</button>`);
    } else if (pf) {
        acc.push(`<button type="button" class="${pf.pendiente ? "btn-primary" : "btn-ghost"} btn-sm" data-pf-pago="${escapeHtml(destino)}" title="${pf.pendiente ? "Marca este cobro como pagado y abre la factura" : "Pagó por adelantado: marca el próximo cobro como pagado y abre la factura"}">💵 Pagó</button>`);
        acc.push(`<button type="button" class="btn-ghost btn-sm" data-por-fuera="${escapeHtml(destino)}" data-por-fuera-valor="0" title="Sacar la marca: se vuelve a buscar su suscripción en Mercado Pago">Vuelve a suscripción</button>`);
    } else if (tipo === "anual" && c && anualR && !anualR.legado) {
        acc.push(`<button class="icon-btn btn-iniciar-plan" data-iniciar-plan="${escapeHtml(c.id)}" title="${anualR.proximo ? `Cambiar desde cuándo corre el plan anual (próximo cobro: ${mantLongDate(anualR.proximo)})` : "Marcar desde cuándo corre el plan anual: el próximo cobro queda un año después"}">▶</button>`);
    }
    if (c && !webEntregada(c) && tipo !== "anual") acc.push(`<button class="icon-btn btn-terminada" data-terminada-id="${escapeHtml(c.id)}" title="Marcar la web como terminada">✓</button>`);
    if (m) {
        if (tipo !== "porfuera") acc.push(`<button class="icon-btn" data-mant-facturar="${escapeHtml(m.id)}" title="Facturar la mensualidad">🧾</button>`);
        acc.push(`<button class="icon-btn" data-mant-edit="${escapeHtml(m.id)}" title="Editar">✎</button>`);
        acc.push(`<button class="icon-btn mant-delete" data-mant-del="${escapeHtml(m.id)}" title="Eliminar de Mantenimiento">🗑</button>`);
    } else if (c) {
        if (tipo === "suscripcion") acc.push(`<button class="icon-btn" data-facturar-id="${escapeHtml(c.id)}" title="Facturar la mensualidad">🧾</button>`);
        acc.push(`<button class="icon-btn edit" data-id="${escapeHtml(c.id)}" title="Editar cliente">✎</button>`);
    }
    const accionesTd = `<td class="actions-col"><div class="mant-acciones">${acc.join("")}</div></td>`;

    const clases = [c ? "client-row" : "", "mant-row", it.urgente ? "mant-pf-fila-pendiente" : ""].filter(Boolean).join(" ");
    return `<tr class="${clases}"${c ? ` data-row-id="${escapeHtml(c.id)}"` : ""}>${clienteTd}${pagaTd}${cobroTd}${contactoTd}${accionesTd}</tr>`;
}

function _renderMantLista(tbody, items, fallidosListos, term) {
    const barra = document.getElementById("mantListaBarra");
    let lista = items.filter(it => _mantPasaFiltro(it, mantFiltro));
    if (term) {
        const tp = cleanArgPhone(term);
        const tn = _mantNorm(term);
        lista = lista.filter(it => it.texto.includes(tn) || (tp.length >= 4 && it.tel.includes(tp)));
    }
    lista.sort((a, b) => (b.urgente - a.urgente) || a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));

    // Arriba de la tabla: lo que todavía se está leyendo, el resumen de los cobros fallidos y los ocultos.
    const notas = [];
    if (!fallidosListos) {
        const error = ingresosMpError || intentosCobroError;
        notas.push(error ? `No se pudo leer Mercado Pago: ${escapeHtml(error)}` : "Trayendo de Mercado Pago los cobros… los fallidos aparecen en unos segundos.");
    }
    if (mantFiltro === "fallidos" && fallidosListos) {
        const fall = items.filter(it => it.fallido);
        const cuenta = t => fall.filter(it => it.fallido.tipo === t).length;
        const partes = [[cuenta("reintentando"), "reintentando", "reintentando"], [cuenta("fallo"), "falló", "fallaron"],
            [cuenta("baja"), "se dio de baja", "se dieron de baja"], [cuenta("pausada"), "pausada", "pausadas"],
            [items.filter(it => it.pf?.pendiente).length, "por afuera sin pagar", "por afuera sin pagar"]]
            .filter(([n]) => n).map(([n, uno, varios]) => `${n} ${n === 1 ? uno : varios}`);
        notas.push(`${partes.join(" · ") || "Ningún cobro fallido"}. «💵 Paga por afuera» lo pasa a Por afuera; «Ocultar» lo saca de la lista.`);
    }
    if (mantFiltro === "porfuera" && renovaciones) {
        notas.push(renovaciones.plantilla_activa
            ? "📨 El día del cobro, desde las 10 h, el bot le manda la plantilla de renovación por WhatsApp."
            : "La plantilla de renovación está apagada: el bot no avisa. Se activa en WhatsApp → Ajustes → Plantillas cuando Meta la apruebe.");
    }
    const nOcultos = (mantOcultos?.claves || []).length;
    if (barra) barra.innerHTML = `${notas.map(n => `<span class="muted mant-vinc-resumen">${n}</span>`).join("")}
        ${nOcultos ? `<button type="button" class="btn-ghost btn-sm" data-fallido-mostrar title="Vuelve a mostrar los cobros fallidos que ocultaste">Mostrar ocultos (${nOcultos})</button>` : ""}`;

    if (!lista.length) {
        const vacio = { todos: "Todavía no hay nadie en mantenimiento.", suscripcion: "Nadie con suscripción de Mercado Pago.",
            porfuera: "Nadie marcado como que paga por afuera.", anual: "Todavía no hay clientes con el plan anual.",
            fallidos: fallidosListos ? "Ningún cobro fallido ni sin pagar." : "Leyendo Mercado Pago…" }[mantFiltro];
        tbody.innerHTML = `<tr class="empty-row"><td colspan="5">${term ? "Nadie con esa búsqueda." : vacio}</td></tr>`;
        return;
    }

    const hoy = _fechaMp(_diaDe(new Date()));
    const ctx = {
        reboteDe: new Map(_altasRechazadas().filter(g => g.k && !g.seSuscribio).map(g => [g.k.ref, g])),
        candidatos: [...(mantCruce?.values() || [])]
            .map(k => ({ destino: `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}`, nombre: k.negocio || k.nombre, persona: k.persona, monto: k.monto, dia: _mantVincDiaCobro(k), porFuera: k.porFuera }))
            .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
        cuando: ymd => {
            if (!ymd) return "";
            const [y, m, d] = ymd.split("-");
            const dias = Math.round((_fechaMp(ymd) - hoy) / 86400000);
            return `${d}/${m}/${y} <span class="muted">· ${dias === 0 ? "hoy" : dias === 1 ? "mañana" : `en ${dias} días`}</span>`;
        },
        vencio: ymd => {
            const [y, m, d] = ymd.split("-");
            const dias = Math.round((hoy - _fechaMp(ymd)) / 86400000);
            return `<span class="mant-vinc-estado mant-vinc-estado--mal">${dias === 0 ? "Hoy le toca pagar" : "✕ Sin pagar"}</span>
                <div style="font-size:12px;margin-top:4px"><strong>${dias === 0 ? "Vence hoy" : `Venció el ${d}/${m}/${y} · hace ${dias} ${dias === 1 ? "día" : "días"}`}</strong></div>`;
        },
        pagoNota: (f, destino) => {
            const r = f.ref;
            if (!r.pagadoHasta || !r.pagadoAt) return "";
            const at = mantToDate(r.pagadoAt);
            if (!at || hoy - at > 40 * 86400000) return "";
            const [, m, d] = String(r.pagadoHasta).split("-");
            return `<div class="muted" style="font-size:12px">✓ Cobro del ${d}/${m} pagado${r.pagadoFactura ? ` · ${escapeHtml(r.pagadoFactura)}` : " · sin factura"} <button type="button" class="mp-vinculo-btn" data-pf-deshacer="${escapeHtml(destino)}" title="Vuelve a quedar sin pagar (la factura, si salió, no se anula)">Deshacer</button></div>`;
        },
    };
    tbody.innerHTML = lista.map(it => _mantItemHTML(it, ctx)).join("");

    _bindTableListeners(tbody);
    _bindDominioMant(tbody);
    const clientePorMant = _clientePorSuscripcion();
    tbody.querySelectorAll("[data-mant-facturar]").forEach(btn => {
        btn.addEventListener("click", () => {
            const m = mantenimiento.find(x => x.id === btn.dataset.mantFacturar);
            if (!m) return;
            const cliente = clientePorMant.get(m.id);
            abrirFacturaModal({
                ...cliente,
                id: cliente?.id || `mantenimiento:${m.id}`,
                nombre: cliente?.nombre || m.nombre || m.email || "Suscriptor",
                proyecto: cliente?.proyecto || "",
                modalidad: "mensual",
                montoMensual: Number(m.monto ?? MANT_PLAN_MONTO[m.plan] ?? 0),
                preapprovalId: String(m.preapprovalId || cliente?.preapprovalId || "").trim()
            }, { adhoc: true });
        });
    });
    tbody.querySelectorAll("[data-mant-check]").forEach(chk => {
        chk.addEventListener("change", () => toggleCambiosPeriodo(chk.dataset.mantCheck, chk.checked));
    });
    tbody.querySelectorAll("[data-mant-edit]").forEach(btn => {
        btn.addEventListener("click", () => openMantModal(btn.dataset.mantEdit));
    });
    tbody.querySelectorAll("[data-mant-del]").forEach(btn => {
        btn.addEventListener("click", () => removeMant(btn.dataset.mantDel));
    });
    tbody.querySelectorAll("[data-mant-aviso-del]").forEach(btn => {
        btn.addEventListener("click", () => removeAvisoMant(btn.dataset.mantAvisoDel));
    });
}

/* Los recuadros de arriba son los filtros de la lista (25-nov). Con Facturación, Bajas o Contraseñas
   abiertas, tocar uno vuelve a la lista. */
function renderMantResumen(items, fallidosListos) {
    const cont = document.getElementById("mantKpis");
    if (!cont) return;
    const enLista = mantPlan === "lista";
    const tile = (filtro, label, valor, sub, tono = "") => `<button type="button" class="kpi kpi--link${tono ? ` kpi--${tono}` : ""}${enLista && mantFiltro === filtro ? " kpi--activo" : ""}" data-mant-filtro="${filtro}" aria-pressed="${enLista && mantFiltro === filtro}">
        <span class="kpi-label">${label}</span><span class="kpi-valor">${valor}</span><span class="kpi-sub">${sub}</span></button>`;
    const de = t => items.filter(it => it.tipo === t);
    const susc = de("suscripcion"), fuera = de("porfuera"), anual = de("anual");
    const suma = l => l.reduce((a, it) => a + (it.monto || 0), 0);
    const suscVivas = susc.filter(it => it.fallido?.tipo !== "baja" && (it.c || it.m));
    const suscProblemas = susc.filter(it => it.fallido).length;
    const fueraPend = fuera.filter(it => it.pf?.pendiente).length;
    const anualCobrar = anual.filter(it => it.anualR && !it.anualR.legado && (it.anualR.estado === "vencido" || it.anualR.estado === "por_vencer"));
    const anualVencidos = anualCobrar.filter(it => it.anualR.estado === "vencido").length;
    const fallidos = items.filter(it => it.fallidoFiltro).length;
    cont.innerHTML = [
        tile("todos", "Todos", String(items.length), `${fmtMoney(suma(suscVivas) + suma(fuera))}/mes · ${anual.length} anual${anual.length === 1 ? "" : "es"}`),
        tile("suscripcion", "Suscripción", String(susc.length), `${fmtMoney(suma(suscVivas))}/mes por Mercado Pago${suscProblemas ? ` · ${suscProblemas} con problemas` : ""}`, suscProblemas ? "aviso" : ""),
        tile("porfuera", "Por afuera", String(fuera.length), fueraPend
            ? `${fueraPend} sin pagar · ${fmtMoney(suma(fuera))}/mes`
            : `${fmtMoney(suma(fuera))}/mes · por transferencia`, fueraPend ? "aviso" : ""),
        tile("anual", "Pago anual", String(anual.length), anualCobrar.length
            ? `${anualCobrar.length} a cobrar${anualVencidos ? ` · ${anualVencidos} vencido${anualVencidos === 1 ? "" : "s"}` : ""}`
            : "Ningún cobro anual cerca", anualVencidos ? "mal" : anualCobrar.length ? "aviso" : ""),
        tile("fallidos", "Cobros fallidos", !fallidosListos && !fallidos ? "…" : String(fallidos),
            !fallidosListos ? "Leyendo Mercado Pago…" : fallidos ? "Fallaron, se reintentan, se dieron de baja o no pagaron" : "Ninguno", fallidos ? "mal" : ""),
    ].join("");
    cont.querySelectorAll("[data-mant-filtro]").forEach(b => b.addEventListener("click", () => {
        mantPlan = "lista";
        mantFiltro = b.dataset.mantFiltro;
        renderMantenimiento();
    }));
}

/* ── Webs dadas de baja (30-nov-2026) ──
   Pablo: «las webs que dimos y daremos de baja, que salgan de la pestaña de falta pagar en admin».
   Dada de baja = está en Mantenimiento → Bajas sin reactivar (por el dominio o por el nombre de la web).
   La lista vive en el bot y se lee con su sesión: si no se pudo leer (sesión vencida), vale la marca
   de la ficha (`estadoSuscripcion: "baja"`, que se pone al darla de baja), para que no vuelvan a aparecer.
   1-dic (Pablo: «bernal no es baja, solo es pausa»): las filas con tipo "pausa" son webs que el cliente
   pidió apagar un tiempo. No son bajas (no salen de Inversión como cliente perdido); con conPausas
   (las listas de «falta pagar») tampoco aparecen como deuda mientras están apagadas. */
const _normBaja = s => String(s || "").toLowerCase().normalize("NFD").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "").replace(/[^a-z0-9.]/g, "");
const _esPausa = b => String(b?.tipo || "").toLowerCase() === "pausa";
let _bajasIndiceDe = null, _bajasIndice = null;
function _esWebDeBaja(c, m, nombres = [], conPausas = false) {
    if (!Array.isArray(websBajas)) return String(c?.estadoSuscripcion || "") === "baja";
    if (_bajasIndiceDe !== websBajas) {
        const indice = filas => ({
            dom: new Set(filas.map(b => _normBaja(b.dominio)).filter(Boolean)),
            nom: new Set(filas.map(b => _normBaja(b.web).replace(/\./g, "")).filter(Boolean)),
        });
        const activas = websBajas.filter(b => !b.reactivada);
        _bajasIndice = { bajas: indice(activas.filter(b => !_esPausa(b))), todas: indice(activas) };
        _bajasIndiceDe = websBajas;
    }
    const idx = conPausas ? _bajasIndice.todas : _bajasIndice.bajas;
    const dom = _normBaja(_dominioMantenimiento(c, m));
    if (dom && idx.dom.has(dom)) return true;
    return nombres.some(n => { const x = _normBaja(n).replace(/\./g, ""); return x && idx.nom.has(x); });
}

/* ── Mantenimiento → Este mes (28-nov-2026) ──
   Pablo: «un listado de clientes suscriptores que figure cantidad de este mes que ya pagaron y cuántos
   quedan pagar. Cuántos fue el primer pago, cuántos fue el segundo o más».
   Los suscriptores son los mismos del cruce con Mercado Pago (_cruceMercadoPago: Suscripción y Por afuera).
   - Mercado Pago: pagó si hay un cobro aprobado (neto de devoluciones) de su suscripción en este mes; el
     número de pago es cuántos meses distintos le cobró MP hasta este (los cobros llegan desde INGRESOS_DESDE).
   - Por afuera: el cobro del mes es su día de cobro (`diaCobro`, o el del alta); pagó si está marcado
     («💵 Pagó» → `pagadoHasta`), si es el del alta o si es de antes de PF_PAGADOS_HASTA (igual que en la lista).
     El número de pago son los meses desde el alta.
   - Sin suscripción encontrada en MP ni la marca de por afuera: no se sabe si pagó, va como que falta.
   No entran los que arrancan después de este mes ni las suscripciones dadas de baja antes de este mes. */
let mantMesFiltro = "todos";
function _mantCobrosDelMes() {
    if (!ingresosMp) return null;
    const hoy = _diaDe(new Date());
    const [y, m] = hoy.split("-").map(Number);
    const mes = hoy.slice(0, 7);
    const inicioMes = mes + "-01";
    const finMes = _ymdDelMes(y, m - 1, 31);
    const mesesEntre = (a, b) => { const [ya, ma] = a.split("-").map(Number), [yb, mb] = b.split("-").map(Number); return (yb - ya) * 12 + (mb - ma); };

    const cobrosPorSub = new Map();
    for (const c of (ingresosMp.cobros || [])) {
        const neto = (Number(c.monto) || 0) - (Number(c.devuelto) || 0);
        if (!(neto > 0) || !c.dia || !c.suscripcion) continue;
        const id = String(c.suscripcion);
        if (!cobrosPorSub.has(id)) cobrosPorSub.set(id, []);
        cobrosPorSub.get(id).push({ dia: String(c.dia).slice(0, 10), monto: neto });
    }
    const subPorId = new Map((ingresosMp.suscripciones || []).map(s => [String(s.id), s]));
    // 28-nov: Pablo «las webs que ya dimos de baja sacalas de vencidas o con problemas, que ni figuren».
    // Las dadas de baja (_esWebDeBaja) no aparecen si no pagaron este mes; si pagaron, el cobro queda.
    const deBaja = k => _esWebDeBaja(k.esCliente ? k.ref : null, k.esCliente ? null : k.ref, [k.negocio, k.nombre], true);

    const filas = [];
    for (const k of _cruceMercadoPago()) {
        const alta = _diaAlta(k.desde);
        if (!alta || alta > finMes) continue;
        const f = { k, nombre: k.negocio || k.persona || k.nombre, persona: k.negocio ? k.persona : "", monto: k.monto,
            como: "", pagado: false, numero: 0, fecha: "", estado: "", destino: `${k.esCliente ? "clientes" : "mantenimiento"}:${k.ref.id}` };
        if (k.sub) {
            const cobros = (cobrosPorSub.get(k.sub.id) || []).sort((a, b) => a.dia.localeCompare(b.dia));
            const delMes = cobros.filter(c => c.dia.slice(0, 7) === mes);
            const mesesAntes = new Set(cobros.filter(c => c.dia < inicioMes).map(c => c.dia.slice(0, 7))).size;
            f.como = "Mercado Pago";
            f.numero = mesesAntes + 1;
            if (delMes.length) {
                f.pagado = true;
                f.fecha = delMes[0].dia;
                f.monto = delMes.reduce((a, c) => a + c.monto, 0);
            } else {
                const baja = k.sub.baja ? _diaDe(k.sub.baja) : "";
                if (k.baja && baja && baja < inicioMes) continue;
                const s = subPorId.get(k.sub.id);
                const prox = s?.proximoCobro ? _diaDe(new Date(s.proximoCobro)) : "";
                f.fecha = prox && prox.slice(0, 7) === mes ? prox : _ymdDelMes(y, m - 1, Number(_diaDe(k.sub.alta).slice(8)) || 1);
                f.estado = k.baja ? "baja" : k.pausada ? "pausada" : k.atrasada ? "reintentando" : f.fecha < hoy ? "vencido" : "vence";
            }
        } else if (k.porFuera) {
            const dia = Number(k.ref.diaCobro) || Number(alta.slice(8)) || 1;
            const cobroDe = alta.slice(0, 7) === mes ? alta : _ymdDelMes(y, m - 1, dia);
            const pagadoHasta = String(k.ref.pagadoHasta || "");
            f.como = "Por afuera";
            f.numero = mesesEntre(alta, cobroDe) + 1;
            f.fecha = cobroDe;
            f.pagado = cobroDe === alta || cobroDe <= pagadoHasta || cobroDe <= PF_PAGADOS_HASTA;
            if (!f.pagado) f.estado = cobroDe < hoy ? "vencido" : "vence";
        } else {
            const dia = Number(k.ref.diaCobro) || Number(alta.slice(8)) || 1;
            f.como = "Sin Mercado Pago";
            f.numero = mesesEntre(alta, mes + "-01") + 1;
            f.fecha = alta.slice(0, 7) === mes ? alta : _ymdDelMes(y, m - 1, dia);
            f.estado = "sinmp";
        }
        if (!f.pagado && deBaja(k)) continue;
        filas.push(f);
    }
    return { mes, hoy, filas };
}

function renderMantMes(term = "") {
    const cont = document.getElementById("mantMes");
    if (!cont) return;
    const cuenta = document.getElementById("mantCountMes");
    if (cuenta && ingresosMp) {
        const filasMes = _mantCobrosDelMes().filas;
        cuenta.textContent = `${filasMes.filter(f => f.pagado).length}/${filasMes.length}`;
        cuenta.hidden = false;
    }
    if (cont.hidden) return;
    if (!ingresosMp) {
        cont.innerHTML = ingresosMpError
            ? `<div class="factura-error">No se pudieron traer los cobros de Mercado Pago: ${escapeHtml(ingresosMpError)}</div>`
            : `<p class="muted">Consultando Mercado Pago…</p>`;
        return;
    }
    const datos = _mantCobrosDelMes();
    const todas = datos.filas;
    const pagaron = todas.filter(f => f.pagado), faltan = todas.filter(f => !f.pagado);
    const suma = l => l.reduce((a, f) => a + (f.monto || 0), 0);
    const [y, m] = datos.mes.split("-").map(Number);
    const nombreMes = `${MESES_AR[m - 1]} ${y}`;
    const tile = (filtro, label, valor, sub, tono = "") => `<button type="button" class="kpi kpi--link${tono ? ` kpi--${tono}` : ""}${mantMesFiltro === filtro ? " kpi--activo" : ""}" data-mes-filtro="${filtro}" aria-pressed="${mantMesFiltro === filtro}">
        <span class="kpi-label">${label}</span><span class="kpi-valor">${valor}</span><span class="kpi-sub">${sub}</span></button>`;
    // 28-nov: Pablo «que muestre también cuántos están pendientes de pagar, y en todos agregales precios».
    const vencidos = faltan.filter(f => f.estado !== "vence"), pendientes = faltan.filter(f => f.estado === "vence");
    const plata = l => `${l.length ? fmtMoney(suma(l)) : "$0"}`;
    const kpis = [
        tile("todos", `Suscriptores de ${MESES_AR[m - 1]}`, String(todas.length), `${fmtMoney(suma(todas))} en el mes`),
        tile("pagaron", "Ya pagaron", String(pagaron.length), `${fmtMoney(suma(pagaron))} cobrados`, "ok"),
        // 28-nov: Pablo «sacá lo de primer pago y segundo pago»: quedan pagaron y faltan (= vencidos + pendientes).
        tile("faltan", "Quedan pagar", String(faltan.length), `${plata(faltan)} por cobrar`, vencidos.length ? "mal" : faltan.length ? "aviso" : ""),
        tile("vencidos", "↳ Vencidos o con problema", String(vencidos.length), `${plata(vencidos)} · ya pasó la fecha`, vencidos.length ? "mal" : ""),
        tile("pendientes", "↳ Pendientes, no vencieron", String(pendientes.length), `${plata(pendientes)} · todavía no les toca`, pendientes.length ? "aviso" : ""),
    ].join("");

    const filtros = {
        todos: todas, pagaron, faltan, vencidos, pendientes,
    };
    let lista = filtros[mantMesFiltro] || todas;
    if (term) lista = lista.filter(f => [f.nombre, f.persona, f.k.sub?.nombre, f.como].join(" ").toLowerCase().includes(term));
    const orden = f => f.pagado ? 2 : f.estado === "vence" ? 1 : 0;
    lista = [...lista].sort((a, b) => orden(a) - orden(b) || a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre, "es"));
    const fecha = ymd => { const [, mm, dd] = String(ymd || "").split("-"); return dd ? `${dd}/${mm}` : "—"; };
    const ESTADO = {
        vence: f => `<span class="mes-pill mes-pill--espera">Vence el ${fecha(f.fecha)}</span>`,
        vencido: f => `<span class="mes-pill mes-pill--mal">Venció el ${fecha(f.fecha)}</span>`,
        reintentando: () => `<span class="mes-pill mes-pill--mal">Rechazado · MP reintenta</span>`,
        pausada: () => `<span class="mes-pill mes-pill--mal">Suscripción pausada</span>`,
        baja: () => `<span class="mes-pill mes-pill--mal">Se dio de baja en MP</span>`,
        sinmp: f => `<span class="mes-pill mes-pill--espera">No aparece en MP · cobro el ${fecha(f.fecha)}</span>`,
    };
    const filas = lista.map(f => `<tr>
            <td><strong>${escapeHtml(f.nombre)}</strong>${f.persona ? `<div class="muted" style="font-size:12px">${escapeHtml(f.persona)}</div>` : ""}${f.k.sub?.nombre && f.k.sub.nombre !== f.persona && f.k.sub.nombre !== f.nombre ? `<div class="muted" style="font-size:12px">MP: ${escapeHtml(f.k.sub.nombre)}</div>` : ""}</td>
            <td>${escapeHtml(f.como)}</td>
            <td>${f.pagado ? `<span class="mes-pill mes-pill--ok">✓ Pagó el ${fecha(f.fecha)}</span>` : (ESTADO[f.estado] || ESTADO.vence)(f)}</td>
            <td class="num">${fmtMoney(f.monto)}</td>
        </tr>`).join("");
    cont.innerHTML = `
        <p class="muted mant-pf-nota">Cobros de las suscripciones en ${escapeHtml(nombreMes)}: Mercado Pago (cobros aprobados) y los que pagan por afuera (marcados con «💵 Pagó»). Las webs dadas de baja no figuran, salvo que hayan pagado este mes.</p>
        <div class="kpis mant-kpis">${kpis}</div>
        <div class="table-wrapper">
            <table class="clients-table">
                <thead><tr><th>Cliente</th><th>Cómo paga</th><th>Este mes</th><th class="num">Monto</th></tr></thead>
                <tbody>${filas || `<tr class="empty-row"><td colspan="4">Nadie en este filtro.</td></tr>`}</tbody>
            </table>
        </div>`;
    cont.querySelectorAll("[data-mes-filtro]").forEach(b => b.addEventListener("click", () => {
        mantMesFiltro = b.dataset.mesFiltro;
        renderMantMes((searchMantInput?.value || "").trim().toLowerCase());
    }));
}

function renderMantenimiento() {
    const tbody = document.getElementById("mantTbody");
    if (!tbody) return;
    const term = (searchMantInput?.value || "").trim().toLowerCase();
    // Con cada cambio de Clientes o Mantenimiento: el bot avisa la renovación a los que pagan por afuera,
    // y monitorea y reporta las webs de todos los que están en mantenimiento (29-oct).
    programarSyncRenovaciones();
    programarSyncWebs();
    // Y el cruce de las suscripciones de MP, para el aviso de cobro rechazado (12-nov).
    programarSyncCobrosRechazados();
    // Con esa lista ya en el bot, la auditoría de los vínculos contra las charlas (23-nov).
    vincAuditoriaAlDia();
    // Los cobros de Mercado Pago: con qué pagó cada uno y los cobros fallidos (25-oct).
    if (activeTab === "mantenimiento" && !intentosCobro && !intentosCobroCargando && !intentosCobroError) cargarIntentosCobro();
    // Los avisos de cobro que el bot ya le mandó a cada uno, para Pagos fallidos (5-dic; cada 10 min como mucho).
    if (activeTab === "mantenimiento") cargarPagosSeguimiento();

    const { anual, mensual } = _clientesEnMantenimiento();
    const sinSusc = mensual.filter(c => !mantenimientoDeCliente(c));
    const filas = _mantFilas();
    mantErroresWebs = erroresDatos && erroresMes === erroresMesActual() ? erroresResumen() : null;
    mantCruce = ingresosMp ? new Map(_cruceMercadoPago().map(k => [k.ref, k])) : null;
    let activos = filas.filter(f => f.clave === "activo").length;
    sinSusc.forEach(c => { if (_claveMantCliente(c) === "activo") activos++; });
    // El número del tab: las suscripciones activas y las webs del plan anual.
    const tabCount = document.getElementById("countMantenimiento");
    if (tabCount) tabCount.textContent = activos + anual.length;
    _updateMantCounters(filas, sinSusc);

    // La lista (con sus filtros arriba) y, aparte, Facturación, Bajas y Contraseñas.
    document.querySelectorAll("#mantPlanes [data-mantplan]").forEach(b =>
        b.setAttribute("aria-pressed", String(b.dataset.mantplan === mantPlan)));
    const ver = (idEl, vista) => { const el = document.getElementById(idEl); if (el) el.hidden = mantPlan !== vista; };
    ver("mantLista", "lista");
    ver("mantFacturacion", "facturacion");
    ver("mantContrasenas", "contrasenas");
    ver("mantBajas", "bajas");
    ver("mantMes", "mes");
    const vinc = document.getElementById("mantVincular");
    if (vinc) vinc.hidden = mantPlan !== "lista" || !["todos", "suscripcion"].includes(mantFiltro);
    if (mantPlan === "lista") renderIntentosCobro();
    if (mantPlan === "bajas" && !websBajas && !websBajasCargando) cargarWebsBajas();
    else if (!websBajas && !websBajasCargando && !websBajasAuto) { websBajasAuto = true; cargarWebsBajas(); }   // «Este mes» las necesita para no listarlas
    renderWebsBajas(term);
    renderCredenciales();
    try { renderMantMes(term); } catch (err) { console.error("Este mes:", err); }
    const altaBtn = document.getElementById("openMantModalBtn");
    if (altaBtn) altaBtn.hidden = mantPlan !== "lista";

    _renderMantVincular(term);
    const { items, fallidosListos } = _mantItems(filas, sinSusc, anual);
    _renderMantLista(tbody, items, fallidosListos, term);
    renderMantResumen(items, fallidosListos);
    // Facturación consulta Mercado Pago: se carga al entrar la primera vez (o con "Actualizar"), no con cada cambio de Firestore.
    if (mantPlan === "facturacion" && !factAuto && !factAutoCargando && !factAutoError) cargarFactAuto();
    else {
        renderFactAuto();
        renderFactArchivo();
    }
}

/* ── Mantenimiento → Bajas (16-nov-2026) ──
   Pablo: «necesito llevar una lista de las webs que vamos dando de baja… la marcás vos cada vez que pasamos
   una web a "Web en mantenimiento"». La lista vive en el bot (wabot/data/webs-bajas.json) y la carga Claude
   por SSH con wabot/webs-bajas.php; acá solo se lee. */
let websBajas = null;
let websBajasCargando = false;
let websBajasError = "";
let websBajasAuto = false;
async function cargarWebsBajas() {
    websBajasCargando = true;
    try {
        const res = await fetch("../wabot/admin.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ accion: "webs_bajas" }),
            credentials: "same-origin"
        });
        const data = await res.json();
        if (!data?.ok) throw new Error("respuesta sin ok");
        websBajas = Array.isArray(data.bajas) ? data.bajas : [];
        websBajasError = "";
    } catch (e) {
        console.warn("No se pudo leer la lista de bajas:", e);
        websBajasError = "No se pudo leer la lista (¿sesión del bot vencida? Abrí WhatsApp y volvé).";
    } finally {
        websBajasCargando = false;
        // Con la lista ya leída, la de Mantenimiento se rehace sin las dadas de baja (30-nov). Si falló, no:
        // con la vista Bajas abierta, volver a dibujar la pediría otra vez sin fin.
        if (activeTab === "inversion") {
            if (inversionContactos !== null) try { renderInversion(); } catch (err) { console.error("Inversión:", err); }
        } else if (Array.isArray(websBajas) && activeTab === "mantenimiento") {
            try { renderMantenimiento(); } catch (err) { console.error("Mantenimiento:", err); }
        } else {
            renderWebsBajas((searchMantInput?.value || "").trim().toLowerCase());
            try { renderMantMes((searchMantInput?.value || "").trim().toLowerCase()); } catch (err) { console.error("Este mes:", err); }
        }
    }
}
function renderWebsBajas(term) {
    const tb = document.getElementById("mantBajasTbody");
    if (!tb) return;
    const todas = websBajas || [];
    const activas = todas.filter(b => !b.reactivada);
    ["mantCountBajas", "mantCountBajas2"].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = websBajas ? activas.length : "…"; });
    if (!websBajas) {
        tb.innerHTML = `<tr class="empty-row"><td colspan="6">${websBajasError ? escapeHtml(websBajasError) : "Cargando…"}</td></tr>`;
        return;
    }
    const lista = term ? todas.filter(b => [b.web, b.dominio, b.cliente, b.telefono, b.motivo].join(" ").toLowerCase().includes(term)) : todas;
    const fecha = ymd => { const [y, m, d] = String(ymd || "").split("-"); return d ? `${d}/${m}/${y}` : ""; };
    tb.innerHTML = lista.length ? lista.map(b => {
        const tel = String(b.telefono || "").replace(/\D/g, "");
        // 1-dic: la pausa (el cliente pidió apagarla un tiempo) se distingue de la baja.
        const etiqueta = _esPausa(b)
            ? `<span style="color:#9CA3AF;font-weight:600;font-size:12px;white-space:nowrap">⏸ En pausa</span>`
            : `<span style="color:var(--danger);font-weight:700;font-size:12px;white-space:nowrap">✕ Baja</span>`;
        return `<tr${b.reactivada ? ` style="opacity:.6"` : ""}>
            <td><strong>${escapeHtml(b.web || b.dominio)}</strong> ${b.reactivada ? "" : etiqueta}${b.dominio ? `<div style="font-size:12px"><a href="https://${escapeHtml(b.dominio)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">${escapeHtml(b.dominio)}</a></div>` : ""}${b.reactivada ? `<div class="muted" style="font-size:12px">✓ Reactivada el ${escapeHtml(fecha(b.reactivada))}</div>` : ""}</td>
            <td>${escapeHtml(b.cliente || "—")}${b.telefono ? `<div style="font-size:12px">📱 ${tel.length >= 10 ? `<a href="https://wa.me/${escapeHtml(tel.startsWith("54") ? tel : "549" + tel)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">${escapeHtml(b.telefono)}</a>` : escapeHtml(b.telefono)}</div>` : ""}</td>
            <td>${b.monto ? `${fmtMoney(b.monto)}/mes` : `<span class="muted">—</span>`}</td>
            <td>${escapeHtml(fecha(b.fecha))}</td>
            <td>${escapeHtml(b.motivo || "—")}</td>
            <td class="muted" style="font-size:12px">${escapeHtml(b.como || "")}${b.repo ? `<div>Repo: ${escapeHtml(b.repo)}</div>` : ""}</td>
        </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="6">${term ? "Ninguna baja ni pausa con esa búsqueda." : "Ninguna web dada de baja ni en pausa."}</td></tr>`;
}

/* ── Mantenimiento → Contraseñas (21-oct-2026) ──
   Mail + clave de cada cliente, a mano. Colección `credenciales` (reglas: solo el admin). */
let credenciales = [];
let credEditId = null;
const credVisibles = new Set();   // ids con la clave a la vista

function renderCredenciales() {
    const tbody = document.getElementById("credTbody");
    if (!tbody) return;
    const cont = document.getElementById("mantCountContrasenas");
    if (cont) cont.textContent = credenciales.length;
    if (mantPlan !== "contrasenas") return;
    const term = (searchMantInput?.value || "").trim().toLowerCase();
    const filas = credenciales.filter(c => !term || `${c.cliente} ${c.email} ${c.nota}`.toLowerCase().includes(term));
    tbody.innerHTML = filas.length ? filas.map(c => {
        const visible = credVisibles.has(c.id);
        return `<tr>
            <td><strong>${escapeHtml(c.cliente)}</strong></td>
            <td>${c.email ? `${escapeHtml(c.email)} <button type="button" class="fa-link" data-cred-copiar="${escapeHtml(c.id)}" data-campo="email">Copiar</button>` : `<span class="muted">—</span>`}</td>
            <td><code>${visible ? escapeHtml(c.clave) : "••••••••"}</code>
                <button type="button" class="fa-link" data-cred-ver="${escapeHtml(c.id)}">${visible ? "Ocultar" : "Ver"}</button>
                <button type="button" class="fa-link" data-cred-copiar="${escapeHtml(c.id)}" data-campo="clave">Copiar</button></td>
            <td>${c.nota ? escapeHtml(c.nota) : `<span class="muted">—</span>`}</td>
            <td class="actions-col">
                <button type="button" class="btn-ghost btn-sm" data-cred-editar="${escapeHtml(c.id)}">Editar</button>
                <button type="button" class="btn-ghost btn-sm" data-cred-borrar="${escapeHtml(c.id)}">Borrar</button></td>
        </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="5">${term ? "No hay contraseñas para esa búsqueda." : "Todavía no hay contraseñas cargadas."}</td></tr>`;
}

/* Contraseñas en la ficha del cliente (4-nov). Las de Mantenimiento → Contraseñas se cargan con
   el nombre del cliente a mano: se cruzan por nombre o negocio, sin tildes ni mayúsculas. La lista
   completa (para buscar y editar) sigue en Mantenimiento. */
function _credNorm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim(); }
function credencialesDeCliente(c) {
    const claves = [c.nombre, c.proyecto].map(_credNorm).filter(k => k.length >= 3);
    // 5-dic: una web puede tener varios usuarios; también se cruzan por el mail del cliente o su dominio.
    const mail = String(c.email || "").trim().toLowerCase();
    const dom = _credSinDominioWeb(c.dominio || c.web || c.url);
    return credenciales.filter(k => {
        const n = _credNorm(k.cliente);
        const km = String(k.email || "").toLowerCase();
        if (mail && km === mail) return true;
        if (dom && km.endsWith("@" + dom)) return true;
        return n && claves.some(cl => n.includes(cl) || cl.includes(n));
    });
}
function renderCredencialesEnModal(c) {
    const sec = document.getElementById("credInfoSection");
    const body = document.getElementById("credInfoBody");
    if (!sec || !body) return;
    const lista = credencialesDeCliente(c);
    sec.hidden = !lista.length;
    if (!lista.length) { body.innerHTML = ""; return; }
    document.getElementById("credInfoSummary").textContent = `🔑 Contraseñas (${lista.length})`;
    body.innerHTML = lista.map(k => `
        <div class="cred-ficha">
            <div><strong>${escapeHtml(k.cliente)}</strong>${k.nota ? ` <span class="muted">· ${escapeHtml(k.nota)}</span>` : ""}</div>
            <div class="cred-ficha-fila">${k.email ? `<span>${escapeHtml(k.email)}</span> <button type="button" class="btn-ghost btn-xs" data-cred-ficha-copiar="${escapeHtml(k.id)}" data-campo="email">Copiar mail</button>` : ""}
                <button type="button" class="btn-ghost btn-xs" data-cred-ficha-copiar="${escapeHtml(k.id)}" data-campo="clave">Copiar clave</button></div>
        </div>`).join("");
    body.querySelectorAll("[data-cred-ficha-copiar]").forEach(b => b.addEventListener("click", async () => {
        const k = credenciales.find(x => x.id === b.dataset.credFichaCopiar);
        if (!k) return;
        try {
            await writeTextToClipboard(String(k[b.dataset.campo] || ""));
            const antes = b.textContent;
            b.textContent = "✓ Copiado";
            setTimeout(() => { b.textContent = antes; }, 1400);
        } catch (err) { console.error(err); alert("No se pudo copiar."); }
    }));
}

function _credResetForm() {
    credEditId = null;
    const f = document.getElementById("credForm");
    f.reset();
    document.getElementById("credGuardarBtn").textContent = "Agregar";
    document.getElementById("credCancelarBtn").hidden = true;
}

document.getElementById("credForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const datos = {
        cliente: f.cliente.value.trim(),
        email: f.email.value.trim(),
        clave: f.clave.value.trim(),
        nota: f.nota.value.trim(),
        updatedAt: serverTimestamp()
    };
    if (!datos.cliente || !datos.clave) return;
    const btn = document.getElementById("credGuardarBtn");
    btn.disabled = true;
    try {
        if (credEditId) await updateDoc(doc(db, "credenciales", credEditId), datos);
        else await addDoc(collection(db, "credenciales"), { ...datos, createdAt: serverTimestamp() });
        _credResetForm();
    } catch (err) {
        alert("No se pudo guardar: " + err.message);
    } finally {
        btn.disabled = false;
    }
});
document.getElementById("credCancelarBtn")?.addEventListener("click", _credResetForm);

/* ── Contraseñas: pegar varias (5-dic) ──
   Bloques separados por línea en blanco. En cada bloque, los mails van arriba y las claves abajo;
   una clave vale para los mails que la esperan (varios mails + una clave = esa clave para todos).
   Si después de una clave viene otro mail, arranca otro usuario de la misma web (Giudicatti, Lessence).
   «admin: X», «mail: X», «pass admin: X» o «X (admin)» dejan la etiqueta como nota; un link queda
   como nota del bloque. El nombre de la web sale del cliente que tenga ese mail o ese dominio;
   si no hay, del dominio del mail o de la clave sin los números del final. Se ve antes de guardar. */
const _CRED_MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const _CRED_GENERICOS = /^(gmail|hotmail|outlook|yahoo|live|icloud|msn)\./i;
function _credLeerClave(linea) {
    let t = linea.trim(), nota = "";
    const m = t.match(/^(pass(?:word)?\s+admin|admin|e-?mail|mail|correo|pass)\s*:\s*(.+)$/i);
    if (m) { nota = /admin/i.test(m[1]) ? "admin" : /mail|correo/i.test(m[1]) ? "mail" : ""; t = m[2].trim(); }
    const p = t.match(/^(\S+)\s+\((.+)\)$/);
    if (p) { t = p[1]; nota = nota || p[2].trim(); }
    return { clave: t, nota };
}
function credParsearLote(texto) {
    const salida = [];
    const bloques = String(texto || "").replace(/\r/g, "").split(/\n\s*\n/);
    for (const b of bloques) {
        const lineas = b.split("\n").map(l => l.trim()).filter(Boolean);
        if (!lineas.length) continue;
        const links = [], filas = [];
        let esperando = [], grupo = [];   // mails sin clave todavía / mails de la última clave
        for (const l of lineas) {
            if (/^https?:\/\//i.test(l)) { links.push(l); continue; }
            if (_CRED_MAIL.test(l)) {
                const mail = l.toLowerCase();
                if (!esperando.includes(mail)) esperando.push(mail);
                continue;
            }
            const { clave, nota } = _credLeerClave(l);
            if (!clave) continue;
            if (esperando.length) { grupo = esperando; esperando = []; }
            const mails = grupo.length ? grupo : [""];
            const yaTiene = filas.filter(f => mails.includes(f.email)).length;
            for (const email of mails) filas.push({ email, clave, nota, otra: yaTiene > 0 });
        }
        if (!filas.length) continue;
        const web = credAdivinarWeb(filas.map(f => f.email).filter(Boolean), filas[0].clave);
        filas.forEach(f => salida.push({
            cliente: web,
            email: f.email,
            clave: f.clave,
            nota: [f.nota || (f.otra ? "otra clave" : ""), ...links].filter(Boolean).join(" · ")
        }));
    }
    return salida;
}
function _credSinDominioWeb(d) { return String(d || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0]; }
function credAdivinarWeb(mails, clave) {
    const lista = typeof clients !== "undefined" ? clients : [];
    const nombreDe = c => c.proyecto || c.nombre || "";
    // 1) un cliente con ese mail
    for (const m of mails) {
        const c = lista.find(x => String(x.email || "").trim().toLowerCase() === m);
        if (c && nombreDe(c)) return nombreDe(c);
    }
    // 2) un cliente con el dominio del mail
    const dominios = mails.map(m => m.split("@")[1]).filter(d => d && !_CRED_GENERICOS.test(d));
    for (const d of dominios) {
        const c = lista.find(x => _credSinDominioWeb(x.dominio || x.web || x.url) === d);
        if (c && nombreDe(c)) return nombreDe(c);
    }
    // 3) la clave sin números ni signos del final («Floreriaromina1@» → Floreriaromina), si coincide con un cliente
    const raiz = String(clave || "").replace(/[\d\W_]+$/u, "");
    const nr = _credNorm(raiz).replace(/\s/g, "");
    if (nr.length >= 4) {
        const c = lista.find(x => [x.proyecto, x.nombre, _credSinDominioWeb(x.dominio)].some(v => {
            const n = _credNorm(v).replace(/[\s.\-]/g, "");
            return n.length >= 4 && (n.includes(nr) || nr.includes(n));
        }));
        if (c && nombreDe(c)) return nombreDe(c);
    }
    // 4) sin cliente: el dominio propio del mail, o la clave
    if (dominios.length) return dominios[0].split(".")[0];
    return raiz || (mails[0] || "").split("@")[0] || "Sin nombre";
}

let credLote = [];
function _credLoteYaEsta(f) {
    return credenciales.some(k => String(k.email || "").toLowerCase() === f.email && String(k.clave || "") === f.clave);
}
function renderCredLote() {
    const tb = document.getElementById("credLoteTbody");
    const nuevas = credLote.filter(f => !f.repetida);
    document.getElementById("credLotePrevia").hidden = !credLote.length;
    document.getElementById("credLoteGuardar").hidden = !nuevas.length;
    document.getElementById("credLoteGuardar").textContent = `Guardar ${nuevas.length}`;
    const repetidas = credLote.length - nuevas.length;
    const webs = new Set(nuevas.map(f => _credNorm(f.cliente))).size;
    document.getElementById("credLoteEstado").textContent = credLote.length
        ? `${nuevas.length} para agregar de ${webs} web${webs === 1 ? "" : "s"}${repetidas ? ` · ${repetidas} ya estaban` : ""}`
        : "No encontré mails ni contraseñas en el texto.";
    tb.innerHTML = credLote.map((f, i) => `<tr${f.repetida ? ' class="muted"' : ""}>
        <td><input type="text" class="form-input" data-lote-i="${i}" data-lote-campo="cliente" value="${escapeHtml(f.cliente)}" maxlength="80" ${f.repetida ? "disabled" : ""}></td>
        <td>${f.email ? escapeHtml(f.email) : '<span class="muted">—</span>'}</td>
        <td><code>${escapeHtml(f.clave)}</code></td>
        <td><input type="text" class="form-input" data-lote-i="${i}" data-lote-campo="nota" value="${escapeHtml(f.nota)}" maxlength="120" ${f.repetida ? "disabled" : ""}></td>
        <td>${f.repetida ? "ya estaba" : `<button type="button" class="btn-ghost btn-sm" data-lote-sacar="${i}">Sacar</button>`}</td>
    </tr>`).join("");
}
document.getElementById("credLoteLeer")?.addEventListener("click", () => {
    credLote = credParsearLote(document.getElementById("credLoteTexto").value)
        .map(f => ({ ...f, repetida: _credLoteYaEsta(f) }));
    renderCredLote();
});
document.getElementById("credLoteTbody")?.addEventListener("input", (e) => {
    const el = e.target.closest("[data-lote-i]");
    if (el) credLote[+el.dataset.loteI][el.dataset.loteCampo] = el.value;
});
document.getElementById("credLoteTbody")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lote-sacar]");
    if (!b) return;
    credLote.splice(+b.dataset.loteSacar, 1);
    renderCredLote();
});
document.getElementById("credLoteGuardar")?.addEventListener("click", async () => {
    const nuevas = credLote.filter(f => !f.repetida && !_credLoteYaEsta(f) && f.cliente.trim() && f.clave);
    if (!nuevas.length) return;
    const btn = document.getElementById("credLoteGuardar");
    btn.disabled = true;
    let ok = 0;
    try {
        for (let i = 0; i < nuevas.length; i += 400) {
            const lote = writeBatch(db);
            for (const f of nuevas.slice(i, i + 400)) {
                lote.set(doc(collection(db, "credenciales")), {
                    cliente: f.cliente.trim(), email: f.email, clave: f.clave, nota: f.nota.trim(),
                    origen: "pegar-varias", createdAt: serverTimestamp(), updatedAt: serverTimestamp()
                });
            }
            await lote.commit();
            ok += Math.min(400, nuevas.length - i);
        }
        credLote = [];
        document.getElementById("credLoteTexto").value = "";
        renderCredLote();
        document.getElementById("credLoteEstado").textContent = `✓ ${ok} contraseña${ok === 1 ? "" : "s"} guardada${ok === 1 ? "" : "s"}.`;
    } catch (err) {
        alert(`No se pudo guardar (${ok} guardadas): ` + err.message);
    } finally {
        btn.disabled = false;
    }
});

document.getElementById("credTbody")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const id = btn.dataset.credVer || btn.dataset.credCopiar || btn.dataset.credEditar || btn.dataset.credBorrar;
    const c = credenciales.find(x => x.id === id);
    if (!c) return;
    if (btn.dataset.credVer) {
        credVisibles.has(id) ? credVisibles.delete(id) : credVisibles.add(id);
        renderCredenciales();
    } else if (btn.dataset.credCopiar) {
        try {
            await navigator.clipboard.writeText(c[btn.dataset.campo] || "");
            const t = btn.textContent;
            btn.textContent = "¡Copiado!";
            setTimeout(() => { btn.textContent = t; }, 1200);
        } catch (_) { alert("No se pudo copiar."); }
    } else if (btn.dataset.credEditar) {
        const f = document.getElementById("credForm");
        credEditId = id;
        f.cliente.value = c.cliente || "";
        f.email.value = c.email || "";
        f.clave.value = c.clave || "";
        f.nota.value = c.nota || "";
        document.getElementById("credGuardarBtn").textContent = "Guardar";
        document.getElementById("credCancelarBtn").hidden = false;
        f.cliente.focus();
    } else if (btn.dataset.credBorrar) {
        if (!confirm(`¿Borrar la contraseña de ${c.cliente}${c.email ? " (" + c.email + ")" : ""}?`)) return;
        try { await deleteDoc(doc(db, "credenciales", id)); }
        catch (err) { alert("No se pudo borrar: " + err.message); }
    }
});

// Facturación tiene dos pestañas: Suscripciones y Facturas emitidas.
document.querySelectorAll("#faSubtabs [data-fasub]").forEach(b => {
    b.addEventListener("click", () => {
        const sub = b.dataset.fasub;
        document.querySelectorAll("#faSubtabs [data-fasub]").forEach(x =>
            x.setAttribute("aria-pressed", String(x === b)));
        document.getElementById("faPanelSusc").hidden = sub !== "suscripciones";
        document.getElementById("faPanelFacturas").hidden = sub !== "facturas";
    });
});

/* ── Mantenimiento → Facturación (26-sep-2026) ──
   Las mensualidades que cobra Mercado Pago se facturan solas: el cron
   (mantenimiento/api/facturar-cobros.php) emite la Factura C de cada cobro
   aprobado desde que se activa acá. Esta vista muestra las suscripciones, a
   quién se le factura cada una, y los cobros de los últimos días con su
   factura. Todo viene de admin/api/facturacion-automatica.php, que consulta
   Mercado Pago en el momento: no depende de Firestore ni del webhook. El
   estado (factAuto…) está declarado junto a mantPlan. */
async function cargarFactAuto() {
    if (factAutoCargando) return;
    factAutoCargando = true;
    factAutoError = "";
    renderFactAuto();
    try {
        cargarFactArchivo();
        factAuto = await llamarFacturacion("estado", null, {}, "facturacion-automatica.php");
    } catch (err) {
        console.error(err);
        factAutoError = "No se pudo consultar la facturación automática: " + err.message;
    } finally {
        factAutoCargando = false;
        renderFactAuto();
    }
}

/* ── Facturas emitidas (3-oct-2026) ──
   Todo el registro de facturas (automáticas y a mano). Cada PDF queda guardado
   en el server al emitirse (config/arca/archivo.php); admin/api/facturas.php
   las lista y las baja de a una o todas juntas en un .zip (las de antes de
   esto se arman y se guardan la primera vez que se piden). */
let factArchivo = null;          // { facturas, meses } de facturas.php?accion=lista
let factArchivoError = "";
let factArchivoBajando = false;

async function cargarFactArchivo() {
    factArchivoError = "";
    try {
        factArchivo = await llamarFacturacion("lista", null, {}, "facturas.php");
    } catch (err) {
        console.error(err);
        factArchivoError = "No se pudo cargar la lista de facturas: " + err.message;
    }
    renderFactArchivo();
}

function _factArchivoMesTexto(mes) {
    const [a, m] = String(mes).split("-").map(Number);
    if (!a || !m) return mes;
    const texto = new Date(a, m - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function renderFactArchivo() {
    const tbody = document.getElementById("faArchivoTbody");
    const select = document.getElementById("faArchivoMes");
    const zipBtn = document.getElementById("faArchivoZipBtn");
    const resumen = document.getElementById("faArchivoResumen");
    if (!tbody || !select) return;

    if (factArchivoError) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="6">${escapeHtml(factArchivoError)}</td></tr>`;
        zipBtn.disabled = true;
        resumen.textContent = "";
        return;
    }
    if (!factArchivo) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Cargando…</td></tr>`;
        zipBtn.disabled = true;
        return;
    }

    const elegido = select.value;
    select.innerHTML = `<option value="">Todas</option>` + factArchivo.meses
        .map(m => `<option value="${escapeHtml(m)}">${escapeHtml(_factArchivoMesTexto(m))}</option>`).join("");
    select.value = factArchivo.meses.includes(elegido) ? elegido : "";

    const term = (searchMantInput?.value || "").trim().toLowerCase();
    const delMes = factArchivo.facturas.filter(f => !select.value || f.mes === select.value);
    const visibles = delMes.filter(f => !term || [f.cliente, f.receptor?.nombre, f.receptor?.numeroDocumento, numeroComprobante(f.puntoVenta, f.numero)]
        .some(v => String(v || "").toLowerCase().includes(term)));

    const total = delMes.reduce((suma, f) => suma + Number(f.total || 0), 0);
    resumen.textContent = delMes.length
        ? `${delMes.length} ${delMes.length === 1 ? "factura" : "facturas"} · ${fmtMoney(total)}${select.value ? ` en ${_factArchivoMesTexto(select.value).toLowerCase()}` : " en total"}. Cada PDF queda guardado en el servidor cuando se emite.`
        : "";
    zipBtn.disabled = factArchivoBajando || !delMes.length;
    zipBtn.textContent = factArchivoBajando ? "Armando el .zip…" : (select.value ? `Descargar las de ${_factArchivoMesTexto(select.value).toLowerCase()} (.zip)` : "Descargar todas (.zip)");

    if (!visibles.length) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="6">${factArchivo.facturas.length ? "No hay facturas con ese filtro." : "Todavía no hay facturas emitidas."}</td></tr>`;
        return;
    }
    const origenes = { automatica: "Automática", lista: "Desde Facturación", modal: "A mano" };
    tbody.innerHTML = visibles.map(f => `<tr>
        <td>${escapeHtml(numeroComprobante(f.puntoVenta, f.numero))}</td>
        <td>${_factAutoFecha(f.fecha)}</td>
        <td>${escapeHtml(f.cliente || "—")}<div class="muted" style="font-size:11px">${escapeHtml(_factAutoReceptorTexto(f.receptor))}</div></td>
        <td>${fmtMoney(f.total)}</td>
        <td>${escapeHtml(origenes[f.origen] || "A mano")}</td>
        <td class="actions-col"><button type="button" class="icon-btn" data-fa-archivo-pdf="${escapeHtml(f.clave)}" title="Descargar el PDF">⬇</button></td>
    </tr>`).join("");
}

async function _factArchivoBajar(params) {
    const token = currentUser ? await currentUser.getIdToken() : "";
    const res = await fetch("/admin/api/facturas.php?" + new URLSearchParams(params), {
        headers: { "Authorization": "Bearer " + token }
    });
    if (!res.ok) {
        const cuerpo = await res.text();
        let detalle = cuerpo;
        try { detalle = JSON.parse(cuerpo).error || cuerpo; } catch (e) {}
        throw new Error(detalle || `HTTP ${res.status}`);
    }
    const nombre = decodeURIComponent(res.headers.get("X-Nombre-Archivo") || "") || "facturas";
    const url = URL.createObjectURL(await res.blob());
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}

document.getElementById("faArchivoMes")?.addEventListener("change", renderFactArchivo);
document.getElementById("faArchivoZipBtn")?.addEventListener("click", async () => {
    const mes = document.getElementById("faArchivoMes").value;
    factArchivoBajando = true;
    renderFactArchivo();
    try {
        await _factArchivoBajar(mes ? { accion: "zip", mes } : { accion: "zip" });
        // Las que no estaban guardadas quedaron guardadas al armar el .zip.
        await cargarFactArchivo();
    } catch (err) {
        console.error(err);
        alert("No se pudo descargar el .zip: " + err.message);
    } finally {
        factArchivoBajando = false;
        renderFactArchivo();
    }
});
document.getElementById("faArchivoTbody")?.addEventListener("click", async e => {
    const btn = e.target.closest("[data-fa-archivo-pdf]");
    if (!btn) return;
    btn.disabled = true;
    try {
        await _factArchivoBajar({ accion: "pdf", clave: btn.dataset.faArchivoPdf });
    } catch (err) {
        console.error(err);
        alert("No se pudo descargar la factura: " + err.message);
    } finally {
        btn.disabled = false;
    }
});

// "AAAAMMDD" (ARCA) o ISO (Mercado Pago) → dd/mm/aaaa.
function _factAutoFecha(valor) {
    const texto = String(valor || "");
    const arca = /^(\d{4})(\d{2})(\d{2})$/.exec(texto);
    if (arca) return `${arca[3]}/${arca[2]}/${arca[1]}`;
    const fecha = texto ? new Date(texto) : null;
    return fecha && !isNaN(fecha) ? mantLongDate(fecha) : "—";
}

function _factAutoHora(iso) {
    const fecha = iso ? aAR(new Date(iso)) : null;
    if (!fecha || isNaN(fecha)) return "—";
    return `${mantShortDate(fecha)} ${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;
}

function _factAutoReceptorTexto(r) {
    if (!r || Number(r.tipoDocumento) === SIN_IDENTIFICAR) return "Consumidor final";
    const numero = String(r.numeroDocumento || "").replace(/^(\d{2})(\d{8})(\d)$/, "$1-$2-$3");
    return [`${r.etiquetaDocumento || "Doc."} ${numero}`, r.condicionIva, r.nombre].filter(Boolean).join(" · ");
}

function _factAutoSuscripcion(id) {
    return factAuto?.suscripciones.find(s => s.id === id) || null;
}

function _factAutoCoincide(item, term) {
    if (!term) return true;
    const receptor = _factAutoSuscripcion(item.suscripcion || item.id)?.receptor;
    return [item.nombre, item.id, item.suscripcion, receptor?.nombre, receptor?.numeroDocumento]
        .some(v => String(v || "").toLowerCase().includes(term));
}

function _factAutoFacturaHTML(f, detalle) {
    return `<span class="fa-estado-cobro fa-estado-cobro--ok">✓ ${escapeHtml(numeroComprobante(f.puntoVenta, f.numero))}</span>
        <div class="muted" style="font-size:11px">${escapeHtml(detalle)} · ${_factAutoFecha(f.fecha)} · ${escapeHtml(_factAutoReceptorTexto(f.receptor))}</div>`;
}

function _factAutoCobroHTML(c) {
    const f = c.factura;
    const facturar = texto => `<button type="button" class="btn-ghost btn-sm" data-fa-facturar="${escapeHtml(c.id)}">${texto}</button>`;
    const descargar = f ? `<button type="button" class="icon-btn" data-fa-descargar="${escapeHtml(c.id)}" title="Descargar la factura">⬇</button>` : "";
    let estado = "";
    let acciones = "";
    if (c.estado === "facturada") {
        estado = _factAutoFacturaHTML(f, f.origen === "automatica" ? "automática" : "desde esta lista");
        acciones = descargar;
    } else if (c.estado === "a_mano") {
        estado = _factAutoFacturaHTML(f, "facturada a mano desde su fila");
        acciones = descargar;
    } else if (c.estado === "pendiente") {
        estado = `<span class="fa-estado-cobro fa-estado-cobro--espera">Se factura en la próxima revisión</span>`;
    } else if (c.estado === "pausada") {
        estado = `<span class="fa-estado-cobro fa-estado-cobro--atencion">Se factura al reactivar</span>
            <div class="muted" style="font-size:11px">La facturación automática está pausada</div>`;
        acciones = facturar("Facturar ya");
    } else if (c.estado === "error") {
        estado = `<span class="fa-estado-cobro fa-estado-cobro--error">No se pudo facturar</span>
            <div class="muted" style="font-size:11px;max-width:360px">${escapeHtml(c.error)}</div>`;
        acciones = facturar("Reintentar");
    } else if (c.estado === "verificando") {
        estado = `<span class="fa-estado-cobro fa-estado-cobro--atencion">Quedó a mitad de camino</span>
            <div class="muted" style="font-size:11px">Antes de volver a emitir se verifica en ARCA si ya salió</div>`;
        acciones = facturar("Verificar");
    } else if (c.estado === "excluida") {
        estado = `<span class="fa-estado-cobro fa-estado-cobro--atencion">No se factura sola</span>
            <div class="muted" style="font-size:11px">Suscripción excluida</div>`;
        acciones = facturar("Facturar");
    } else {
        const p = c.pista;
        estado = `<span class="fa-estado-cobro fa-estado-cobro--atencion">Sin factura automática</span>
            <div class="muted" style="font-size:11px;max-width:360px">Anterior a la activación${p
                ? ` · ¿ya la hiciste a mano? Hay una del ${_factAutoFecha(p.fecha)} por ${fmtMoney(p.total)} (${escapeHtml(numeroComprobante(p.puntoVenta, p.numero))})`
                : ": si no la facturaste por otro lado, facturala desde acá"}</div>`;
        acciones = facturar("Facturar");
    }
    return `<tr>
        <td>${_factAutoFecha(c.aprobado)}<div class="muted" style="font-size:11px">${c.cuota ? `Cuota ${c.cuota} · ` : ""}pago ${escapeHtml(c.id)}</div></td>
        <td>${escapeHtml(c.nombre || _factAutoSuscripcion(c.suscripcion)?.nombre || "—")}</td>
        <td>${fmtMoney(c.monto)}</td>
        <td>${estado}</td>
        <td class="actions-col">${acciones}</td>
    </tr>`;
}

function _factAutoSuscripcionHTML(s) {
    const origen = { cargado: "cargado acá", ultima: "como su última factura", final: "por defecto" }[s.receptorOrigen] || "";
    const estadoMp = { authorized: "activa", paused: "pausada en Mercado Pago", cancelled: "dada de baja" }[s.estado] || s.estado;
    const f = s.ultimaFactura;
    return `<tr>
        <td><div style="font-weight:600">${escapeHtml(s.nombre || "—")}</div>
            <div class="muted" style="font-size:11px">Alta ${_factAutoFecha(s.alta)} · ${escapeHtml(estadoMp)}</div></td>
        <td>${fmtMoney(s.monto)}/mes</td>
        <td>${s.proximoCobro ? _factAutoFecha(s.proximoCobro) : `<span class="muted">—</span>`}</td>
        <td>${s.excluida ? `<span class="fa-estado-cobro fa-estado-cobro--atencion">No se factura sola</span>` : escapeHtml(_factAutoReceptorTexto(s.receptor))}
            ${s.excluida ? "" : `<div class="muted" style="font-size:11px">${escapeHtml(origen)}</div>`}
            <button type="button" class="fa-link" data-fa-receptor="${escapeHtml(s.id)}">Cambiar</button></td>
        <td>${f ? `${escapeHtml(numeroComprobante(f.puntoVenta, f.numero))}<div class="muted" style="font-size:11px">${_factAutoFecha(f.fecha)} · ${fmtMoney(f.total)}</div>` : `<span class="muted">—</span>`}</td>
        <td class="actions-col">${f ? `<button type="button" class="icon-btn" data-fa-descargar-susc="${escapeHtml(s.id)}" title="Descargar la última factura">⬇</button>` : ""}
            <button type="button" class="btn-ghost btn-sm" data-fa-excluir="${escapeHtml(s.id)}">${s.excluida ? "Que se facture sola" : "No facturar sola"}</button></td>
    </tr>`;
}

function renderFactAuto() {
    const cont = document.getElementById("mantFacturacion");
    if (!cont) return;
    const d = factAuto;
    const term = (searchMantInput?.value || "").trim().toLowerCase();

    const errorEl = document.getElementById("faError");
    errorEl.textContent = factAutoError;
    errorEl.hidden = !factAutoError;
    document.getElementById("faRecargarBtn").disabled = factAutoCargando;
    document.getElementById("faRecargarBtn").textContent = factAutoCargando ? "Consultando…" : "Actualizar";

    const badge = document.getElementById("faBadge");
    const activarBtn = document.getElementById("faActivarBtn");
    const suscTbody = document.getElementById("faSuscTbody");
    const cobrosTbody = document.getElementById("faCobrosTbody");
    if (!d) {
        badge.textContent = "…";
        badge.className = "fa-badge";
        activarBtn.disabled = true;
        const vacio = factAutoCargando ? "Consultando Mercado Pago…" : "Sin datos.";
        suscTbody.innerHTML = `<tr class="empty-row"><td colspan="6">${vacio}</td></tr>`;
        cobrosTbody.innerHTML = `<tr class="empty-row"><td colspan="5">${vacio}</td></tr>`;
        return;
    }

    badge.textContent = d.activa ? "Activada" : d.desde ? "Pausada" : "Desactivada";
    badge.className = "fa-badge" + (d.activa ? " fa-badge--activa" : d.desde ? " fa-badge--pausada" : "");
    activarBtn.disabled = factAutoCargando;
    activarBtn.textContent = d.activa ? "Pausar" : d.desde ? "Reactivar" : "Activar";
    activarBtn.className = d.activa ? "btn-ghost" : "btn-primary";

    const corrida = d.ultimaCorrida;
    document.getElementById("faCorrida").textContent = [
        d.desde ? `Factura los cobros aprobados desde el ${_factAutoHora(d.desde)}.` : "Todavía no se activó: no se factura nada solo.",
        corrida ? `Última revisión: ${_factAutoHora(corrida.fin)}${corrida.emitidas ? ` · ${corrida.emitidas} emitida${corrida.emitidas === 1 ? "" : "s"}` : ""}${corrida.errores ? ` · ${corrida.errores} con error` : ""}${corrida.falla ? ` · falló: ${corrida.falla}` : ""}.` : ""
    ].filter(Boolean).join(" ");

    const aviso = document.getElementById("faAviso");
    aviso.textContent = d.entorno !== "produccion" ? "Entorno de prueba (homologación): las facturas NO tienen validez fiscal." : "";
    aviso.hidden = d.entorno === "produccion";

    const suscripciones = d.suscripciones.filter(s => _factAutoCoincide(s, term));
    suscTbody.innerHTML = suscripciones.length
        ? suscripciones.map(_factAutoSuscripcionHTML).join("")
        : `<tr class="empty-row"><td colspan="6">${term ? "No hay suscripciones para esa búsqueda." : "No hay suscripciones activas en Mercado Pago."}</td></tr>`;

    document.getElementById("faCobrosTitulo").textContent = `Cobros de los últimos ${d.diasAtras} días`;
    const cobros = d.cobros.filter(c => _factAutoCoincide(c, term));
    cobrosTbody.innerHTML = cobros.length
        ? cobros.map(_factAutoCobroHTML).join("")
        : `<tr class="empty-row"><td colspan="5">${term ? "No hay cobros para esa búsqueda." : "No hubo cobros de suscripciones en estos días."}</td></tr>`;

    const atencion = d.cobros.filter(c => c.estado === "error" || c.estado === "verificando").length;
    const contador = document.getElementById("mantCountFacturacion");
    if (contador) {
        contador.textContent = atencion;
        contador.hidden = !atencion;
    }
}

// otraVez(datos, cuerpo): ante un error, el cuerpo con el que reintentar, o false para dejarlo sin avisar.
async function _factAutoAccion(boton, accion, cuerpo, otraVez = null) {
    const texto = boton?.textContent;
    if (boton) { boton.disabled = true; boton.textContent = "…"; }
    try {
        for (;;) {
            try {
                return await llamarFacturacion(accion, cuerpo, {}, "facturacion-automatica.php");
            } catch (err) {
                const siguiente = otraVez && err.datos ? otraVez(err.datos, cuerpo) : null;
                if (siguiente === false) return null;
                if (!siguiente) throw err;
                cuerpo = siguiente;
            }
        }
    } catch (err) {
        console.error(err);
        alert(err.message);
        return null;
    } finally {
        if (boton) { boton.disabled = false; boton.textContent = texto; }
    }
}

document.getElementById("faRecargarBtn")?.addEventListener("click", cargarFactAuto);

document.getElementById("faActivarBtn")?.addEventListener("click", async (e) => {
    if (!factAuto) return;
    const activar = !factAuto.activa;
    const enPausa = factAuto.cobros.filter(c => c.estado === "pausada").length;
    const pregunta = !activar
        ? "¿Pausar la facturación automática?\n\nLos cobros que entren mientras esté pausada se facturan cuando la vuelvas a activar."
        : factAuto.desde
            ? `¿Reactivar la facturación automática?${enPausa ? `\n\nSe van a facturar también los ${enPausa} cobros que entraron durante la pausa.` : ""}`
            : "¿Activar la facturación automática?\n\nDesde ahora, cada mensualidad que cobre Mercado Pago se factura sola (Factura C, a lo que diga \"Se factura a\" en cada suscripción). Los cobros de antes no se facturan solos: quedan en la lista para facturarlos desde acá si hace falta.";
    if (!confirm(pregunta)) return;
    if (await _factAutoAccion(e.currentTarget, "activar", { activa: activar })) await cargarFactAuto();
});

document.getElementById("faSuscTbody")?.addEventListener("click", async (e) => {
    const receptorBtn = e.target.closest("[data-fa-receptor]");
    const excluirBtn = e.target.closest("[data-fa-excluir]");
    const descargarBtn = e.target.closest("[data-fa-descargar-susc]");
    if (receptorBtn) abrirFactAutoReceptor(receptorBtn.dataset.faReceptor);
    if (descargarBtn) {
        const f = _factAutoSuscripcion(descargarBtn.dataset.faDescargarSusc)?.ultimaFactura;
        if (f) abrirComprobante(f);
    }
    if (excluirBtn) {
        const s = _factAutoSuscripcion(excluirBtn.dataset.faExcluir);
        if (!s) return;
        const excluidos = factAuto.cobros.filter(c => c.suscripcion === s.id && c.estado === "excluida").length;
        const pregunta = s.excluida
            ? `¿Que las mensualidades de ${s.nombre || "esta suscripción"} se vuelvan a facturar solas?${excluidos ? `\n\nSe van a facturar también los ${excluidos} cobros que entraron mientras estuvo excluida.` : ""}`
            : `¿Que las mensualidades de ${s.nombre || "esta suscripción"} NO se facturen solas?\n\nSus cobros van a seguir apareciendo en la lista, para facturarlos a mano si hace falta.`;
        if (!confirm(pregunta)) return;
        if (await _factAutoAccion(excluirBtn, "excluir", { suscripcion: s.id, excluida: !s.excluida })) await cargarFactAuto();
    }
});

document.getElementById("faCobrosTbody")?.addEventListener("click", async (e) => {
    const descargarBtn = e.target.closest("[data-fa-descargar]");
    const facturarBtn = e.target.closest("[data-fa-facturar]");
    const cobro = factAuto?.cobros.find(c => c.id === (descargarBtn || facturarBtn)?.dataset[descargarBtn ? "faDescargar" : "faFacturar"]);
    if (!cobro) return;
    if (descargarBtn && cobro.factura) abrirComprobante(cobro.factura);
    if (!facturarBtn) return;

    const suscripcion = _factAutoSuscripcion(cobro.suscripcion);
    const receptor = suscripcion?.receptor;
    const p = cobro.pista;
    if (!confirm(`¿Facturar ahora el cobro del ${_factAutoFecha(cobro.aprobado)} de ${cobro.nombre || suscripcion?.nombre || "esta suscripción"} por ${fmtMoney(cobro.monto)}?\n\n`
        + `Se emite la Factura C a ${receptor ? _factAutoReceptorTexto(receptor) : "lo que diga su suscripción"}.`
        + (p ? `\n\nOjo: hay una factura hecha a mano del mismo importe (${numeroComprobante(p.puntoVenta, p.numero)}, del ${_factAutoFecha(p.fecha)}). Si es de este cobro, no la emitas de nuevo.` : ""))) return;
    // El server vuelve a buscar facturas a mano parecidas: las que ya se mostraron
    // viajan con el pedido y, si encuentra otras, se pregunta de nuevo con esas.
    const datos = await _factAutoAccion(facturarBtn, "facturar", { pago: cobro.id, facturasVistas: p ? [p.numero] : [] }, (r, cuerpo) => {
        if (!r.confirmar || !r.parecidas?.length) return null;
        const lista = r.parecidas.map(f => `• ${numeroComprobante(f.puntoVenta, f.numero)} del ${_factAutoFecha(f.fecha)} por ${fmtMoney(f.total)}${f.cliente ? ` (${f.cliente})` : ""}`).join("\n");
        if (!confirm(`Hay ${r.parecidas.length === 1 ? "una factura hecha a mano" : "facturas hechas a mano"} del mismo importe cerca de este cobro:\n\n${lista}\n\nSi alguna es de este cobro, no lo factures de nuevo. ¿Emitir igual la factura del cobro?`)) return false;
        return { ...cuerpo, facturasVistas: [...cuerpo.facturasVistas, ...r.parecidas.map(f => f.numero)] };
    });
    if (!datos) return;
    const f = datos.factura;
    if (datos.resultado === "recuperada") alert(`${numeroComprobante(f.puntoVenta, f.numero)}: ya se había emitido en un intento anterior; quedó registrada.`);
    else if (f.observaciones) alert(`${numeroComprobante(f.puntoVenta, f.numero)} emitida, pero ARCA devolvió observaciones:\n\n${f.observaciones}`);
    await cargarFactAuto();
    await abrirComprobante(f);
});

/* A quién se le factura una suscripción (mismas pestañas que el modal de factura). */
const factAutoReceptorModal = document.getElementById("faReceptorModal");

function _factAutoCampoReceptor(id) {
    return document.getElementById("faReceptor" + id);
}

function _factAutoReceptorModo(modo) {
    factAutoReceptorModo = modo;
    const identificado = modo === "identificado";
    _factAutoCampoReceptor("ModoFinal").classList.toggle("active", !identificado);
    _factAutoCampoReceptor("ModoFinal").setAttribute("aria-selected", String(!identificado));
    _factAutoCampoReceptor("ModoIdentificado").classList.toggle("active", identificado);
    _factAutoCampoReceptor("ModoIdentificado").setAttribute("aria-selected", String(identificado));
    _factAutoCampoReceptor("PanelFinal").hidden = identificado;
    _factAutoCampoReceptor("PanelIdentificado").hidden = !identificado;
}

function abrirFactAutoReceptor(id) {
    const s = _factAutoSuscripcion(id);
    if (!s || !factAutoReceptorModal) return;
    factAutoReceptorDe = s;
    const r = s.receptor || {};
    _factAutoCampoReceptor("Suscriptor").textContent = s.nombre || s.id;
    _factAutoCampoReceptor("Monto").textContent = `${fmtMoney(s.monto)}/mes`;
    llenarSelect(
        _factAutoCampoReceptor("TipoDoc"),
        Object.entries(factAuto.tiposDocumento || {})
            .filter(([valor]) => Number(valor) !== SIN_IDENTIFICAR)
            .map(([valor, texto]) => ({ valor, texto })),
        Number(r.tipoDocumento) !== SIN_IDENTIFICAR && r.tipoDocumento ? r.tipoDocumento : 80
    );
    llenarSelect(
        _factAutoCampoReceptor("CondicionIva"),
        (factAuto.condicionesIva || []).map(c => ({ valor: c.id, texto: c.descripcion })),
        Number(r.tipoDocumento) !== SIN_IDENTIFICAR ? r.condicionIvaId : CONDICION_IVA_SUGERIDA[80]
    );
    const identificado = r.tipoDocumento && Number(r.tipoDocumento) !== SIN_IDENTIFICAR;
    _factAutoCampoReceptor("Documento").value = identificado ? r.numeroDocumento : "";
    _factAutoCampoReceptor("Nombre").value = identificado ? (r.nombre || "") : (s.nombre || "");
    _factAutoReceptorModo(identificado ? "identificado" : "final");
    _factAutoCampoReceptor("Error").hidden = true;
    factAutoReceptorModal.hidden = false;
}

function cerrarFactAutoReceptor() {
    if (factAutoReceptorModal) factAutoReceptorModal.hidden = true;
    factAutoReceptorDe = null;
}

_factAutoCampoReceptor("ModoFinal")?.addEventListener("click", () => _factAutoReceptorModo("final"));
_factAutoCampoReceptor("ModoIdentificado")?.addEventListener("click", () => _factAutoReceptorModo("identificado"));
_factAutoCampoReceptor("TipoDoc")?.addEventListener("change", () => {
    const tipo = _factAutoCampoReceptor("TipoDoc").value;
    _factAutoCampoReceptor("Documento").maxLength = tipo === "96" ? 10 : 13;
    const sugerida = CONDICION_IVA_SUGERIDA[tipo];
    const select = _factAutoCampoReceptor("CondicionIva");
    if (sugerida && [...select.options].some(o => o.value === String(sugerida))) select.value = String(sugerida);
});
_factAutoCampoReceptor("CancelarBtn")?.addEventListener("click", cerrarFactAutoReceptor);
document.getElementById("closeFaReceptorBtn")?.addEventListener("click", cerrarFactAutoReceptor);
factAutoReceptorModal?.addEventListener("click", (e) => {
    if (e.target === factAutoReceptorModal && !window.getSelection().toString().length) cerrarFactAutoReceptor();
});
_factAutoCampoReceptor("GuardarBtn")?.addEventListener("click", async (e) => {
    const s = factAutoReceptorDe;
    if (!s) return;
    const errorEl = _factAutoCampoReceptor("Error");
    const boton = e.currentTarget;
    boton.disabled = true;
    errorEl.hidden = true;
    try {
        await llamarFacturacion("receptor", {
            suscripcion: s.id,
            modo: factAutoReceptorModo,
            tipoDocumento: Number(_factAutoCampoReceptor("TipoDoc").value),
            documento: _factAutoCampoReceptor("Documento").value,
            condicionIva: Number(_factAutoCampoReceptor("CondicionIva").value),
            nombre: _factAutoCampoReceptor("Nombre").value
        }, {}, "facturacion-automatica.php");
        cerrarFactAutoReceptor();
        await cargarFactAuto();
    } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
    } finally {
        boton.disabled = false;
    }
});

/* Suscripción (6-nov): solo los que pagan mensual por Mercado Pago, activos (y los recién pasados a Cliente
   que todavía no se suscribieron). Los que pagan por afuera están en Por afuera; las bajas, pausas y cobros
   rechazados, en Cobros fallidos. */
function _mantEnSuscripcion(filas, sinSusc) {
    return {
        filas: filas.filter(f => f.m && f.clave === "activo" && f.m.pagaPorFuera !== true),
        clientes: sinSusc.filter(c => c.pagaPorFuera !== true && ["activo", "sin_susc"].includes(_claveMantCliente(c))),
    };
}

async function toggleCambiosPeriodo(id, checked) {
    const m = mantenimiento.find(item => item.id === id);
    if (!m) return;
    try {
        await updateDoc(doc(db, "mantenimiento", id), {
            cambiosPeriodo: checked ? mantCurrentPeriod(m).key : "",
            cambiosMes: "",
            updatedAt: serverTimestamp()
        });
    } catch (err) {
        console.error(err);
        alert("Error al guardar el cambio: " + err.message);
        renderMantenimiento(); // revertir el checkbox visual
    }
}

async function removeMant(id) {
    const m = mantenimiento.find(x => x.id === id);
    if (!m) return;
    if (!confirm(`¿Eliminar a "${m.nombre || m.email || "este suscriptor"}" de Mantenimiento?`)) return;
    try {
        await deleteDoc(doc(db, "mantenimiento", id));
    } catch (err) {
        console.error(err);
        alert("Error al eliminar: " + err.message);
    }
}

// ── Modal agregar / editar ──
const mantModal      = document.getElementById("mantModal");
const mantModalTitle = document.getElementById("mantModalTitle");
const mantCompletadoSelect = document.getElementById("mantCompletado");
let mantEditId = null;

function mantCompletadoOptionLabel(c) {
    const parts = [c.nombre, c.proyecto, c.telefono].map(v => String(v || "").trim()).filter(Boolean);
    return [...new Set(parts)].join(" · ") || "Cliente sin nombre";
}

function renderMantCompletadoOptions(selectedId = "") {
    if (!mantCompletadoSelect) return;
    const vinculados = new Map(
        mantenimiento
            .filter(m => m.completadoId)
            .map(m => [String(m.completadoId), m.id])
    );
    const options = completados.map(c => {
        const linkedMantId = vinculados.get(String(c.id));
        const ocupado = linkedMantId && linkedMantId !== mantEditId;
        const suffix = ocupado ? " — ya está en Mantenimiento" : "";
        return `<option value="${escapeHtml(c.id)}"${ocupado ? " disabled" : ""}>${escapeHtml(mantCompletadoOptionLabel(c) + suffix)}</option>`;
    }).join("");

    mantCompletadoSelect.innerHTML =
        `<option value="">Cargar datos manualmente</option>` +
        (options || `<option value="" disabled>No hay clientes en Completados</option>`);
    mantCompletadoSelect.value = selectedId || "";
}

function completarMantDesdeCompletado(completadoId) {
    const c = completados.find(item => item.id === completadoId);
    if (!c) return;
    document.getElementById("mantNombre").value = c.nombre || c.proyecto || "";
    document.getElementById("mantEmail").value = c.email || c.correo || "";
    document.getElementById("mantWhatsapp").value = c.whatsapp || c.telefono || "";
    document.getElementById("mantDominio").value = c.dominio || c.web || c.url || "";
}

function openMantModal(id) {
    mantEditId = id || null;
    const m = id ? mantenimiento.find(x => x.id === id) : null;
    mantModalTitle.textContent = m ? "Editar suscriptor" : "Agregar suscriptor";
    renderMantCompletadoOptions(m?.completadoId || "");
    document.getElementById("mantNombre").value   = m?.nombre   || "";
    document.getElementById("mantEmail").value    = m?.email    || "";
    document.getElementById("mantWhatsapp").value = m?.whatsapp || "";
    document.getElementById("mantDominio").value  = m?.dominio  || "";
    document.getElementById("mantPlan").value     = m
        ? (m.planLabel || MANT_PLAN_LABELS[m.plan] || m.plan || "")
        : "";
    document.getElementById("mantMonto").value    = m
        ? Number(m.monto ?? MANT_PLAN_MONTO[m.plan] ?? 0)
        : "";
    document.getElementById("mantEstado").value   = m?.estado   || "activo";
    document.getElementById("mantPorFueraCheck").checked = m?.pagaPorFuera === true;
    document.getElementById("mantDiaCobro").value = m?.diaCobro || "";
    document.getElementById("mantNotas").value    = m?.notas    || "";
    mantModal.hidden = false;
    document.getElementById("mantForm").scrollTop = 0;
}

function closeMantModal() { mantModal.hidden = true; mantEditId = null; }

document.getElementById("openMantModalBtn")?.addEventListener("click", () => openMantModal());
document.getElementById("closeMantModalBtn")?.addEventListener("click", closeMantModal);
document.getElementById("cancelMantBtn")?.addEventListener("click", closeMantModal);
mantCompletadoSelect?.addEventListener("change", (e) => completarMantDesdeCompletado(e.target.value));
mantModal?.addEventListener("click", (e) => {
    if (e.target === mantModal && !window.getSelection().toString().length) closeMantModal();
});

document.getElementById("mantForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const planLabel = document.getElementById("mantPlan").value.trim();
    const monto = Number(document.getElementById("mantMonto").value);
    const completadoId = mantCompletadoSelect?.value || "";
    if (!Number.isFinite(monto) || monto < 0) {
        alert("Ingresá un precio mensual válido.");
        return;
    }
    const duplicado = completadoId && mantenimiento.some(m => m.completadoId === completadoId && m.id !== mantEditId);
    if (duplicado) {
        alert("Ese cliente ya está agregado en Mantenimiento.");
        return;
    }
    const registroActual = mantEditId ? mantenimiento.find(m => m.id === mantEditId) : null;
    const diaCobro = Number(document.getElementById("mantDiaCobro").value);
    const data = {
        nombre:   document.getElementById("mantNombre").value.trim(),
        email:    document.getElementById("mantEmail").value.trim(),
        whatsapp: document.getElementById("mantWhatsapp").value.trim(),
        dominio:  document.getElementById("mantDominio").value.trim(),
        plan:      planLabel,
        planLabel,
        monto,
        completadoId,
        origen:   completadoId ? "completados" : (registroActual?.origen || "manual"),
        estado:   document.getElementById("mantEstado").value,
        pagaPorFuera: document.getElementById("mantPorFueraCheck").checked,
        // Día del mes en que cobra (el Calendario lo usa con los que pagan por afuera); vacío = el del alta.
        diaCobro: Number.isInteger(diaCobro) && diaCobro >= 1 && diaCobro <= 31 ? diaCobro : null,
        notas:    document.getElementById("mantNotas").value.trim(),
        updatedAt: serverTimestamp()
    };
    if (registroActual && typeof registroActual.cambiosPeriodo !== "string") {
        const period = mantCurrentPeriod(registroActual);
        data.cambiosPeriodo = mantUsedCurrentPeriod(registroActual, period) ? period.key : "";
        data.cambiosMes = "";
    }
    try {
        if (mantEditId) {
            await updateDoc(doc(db, "mantenimiento", mantEditId), data);
        } else {
            await addDoc(collection(db, "mantenimiento"), {
                ...data,
                cambiosMes: "",
                cambiosPeriodo: "",
                createdAt: serverTimestamp(),
                createdBy: currentUser?.uid || null
            });
        }
        closeMantModal();
    } catch (err) {
        console.error(err);
        alert("Error al guardar: " + err.message);
    }
});

// ══════════════════════════════════════════════════════════
//   STATS
// ══════════════════════════════════════════════════════════
/* Cuatro lecturas, todas sobre datos que ya están en memoria:
   - Bocetos por día y por hora: TODAS las propuestas (el formulario llenado), por su createdAt.
   - Señas por día: clientes + completados con `senaAt` (lo registra setStatus al pasar un
     pago único a Cliente; antes del 10-sep-2026 era el mismo sello) o, del 10 al 14-sep-2026,
     `primerPagoAt`. Los clientes del servicio mensual sin pago inicial no entran; los demás
     sin fecha se informan aparte en vez de ensuciar el gráfico.
   - Total por semana: clientes activos + completados; el pago único suma su valor total y el
     servicio mensual, el primer pago del modelo del 10 al 14-sep-2026 o $0. */

const STATS_HOURS = Array.from({ length: 24 }, (_, h) => h);

function _statsDayCounts(dates) {
    const counts = SKETCH_DAY_STATS_ORDER.map(() => 0);
    dates.forEach(d => { counts[SKETCH_DAY_STATS_ORDER.indexOf(d.getDay())]++; });
    return counts;
}

function _statsHourCounts(dates) {
    const counts = STATS_HOURS.map(() => 0);
    dates.forEach(d => { counts[aAR(d).getHours()]++; });
    return counts;
}

function _statsHourGridHTML(counts, sustantivo) {
    const max = Math.max(1, ...counts);
    const cols = STATS_HOURS.map(h => {
        const count = counts[h];
        const height = count > 0 ? Math.max(Math.round((count / max) * 100), 8) : 0;
        const label = String(h).padStart(2, "0");
        return `
            <div class="sketch-hour-column" title="${label}:00 a ${label}:59 — ${count} ${sustantivo}${count === 1 ? "" : "s"}">
                <span class="sketch-hour-count">${count}</span>
                <span class="sketch-hour-bar" aria-hidden="true"><i style="height:${height}%"></i></span>
                <span class="sketch-hour-label">${label}</span>
            </div>`;
    }).join("");
    return `<div class="sketch-hour-grid sketch-hour-grid--24">${cols}</div>`;
}

/* Los bocetos que ya se convirtieron en cliente NO están en `propuestas`: al convertirlos se
   borra la propuesta original y su fecha queda guardada en el cliente (`propuestaFecha`).
   Contar solo `propuestas` mostraría únicamente los bocetos pendientes — 6 sobre decenas de
   histórico. Se suman ambas fuentes, salteando los clientes cuya propuesta sigue viva para
   no contar el mismo boceto dos veces. */
function _statsBocetoDates() {
    const vivas = propuestas.map(p => _parseSketchDate(p.createdAt)).filter(Boolean);
    const convertidos = _statsProyectos()
        .filter(c => !(c.propuestaId && propuestas.some(p => p.id === c.propuestaId)))
        .map(_clientSketchDate)
        .filter(Boolean);
    return [...vivas, ...convertidos];
}

function _statsPrimerPagoEntries() {
    // Los clientes sin pago inicial (14-sep-2026) no tienen primer pago que graficar ni que reclamar.
    const todos = _statsProyectos().filter(c => !_statsSinPagoInicial(c));
    const dates = todos.map(c => _parseSketchDate(c.primerPagoAt) || _parseSketchDate(c.senaAt)).filter(Boolean);
    return { dates, total: todos.length, sinFecha: todos.length - dates.length };
}

/* Desde el 10-sep-2026 la web entregada sigue en Clientes (con su plan) y además deja una
   copia en Completados con `clienteId`: se cuenta una sola vez, la del cliente vivo. */
function _statsProyectos() {
    const vivos = clients.filter(c => getEstado(c) === "cliente");
    const idsVivos = new Set(vivos.map(c => c.id));
    return [...vivos, ...completados.filter(x => !(x.clienteId && idsVivos.has(x.clienteId)))];
}

/* La semana sale de la fecha del boceto, pero MÁS DE LA MITAD de los proyectos no vienen de
   un boceto: los que Pablo carga a mano con "+ Nuevo cliente" y los importados no tienen
   `propuestaId` ni `propuestaFecha`. Medido el 30-jul-2026: 20 de 40 proyectos ($4.595.000)
   quedaban fuera del total por eso. Para esos se usa la fecha en que se completó el proyecto
   o en que se cargó el registro, que es su fecha real. */
function _statsFechaSemana(c) {
    return _clientSketchDate(c)
        || _parseSketchDate(c.completadoAt)
        || _parseSketchDate(c.createdAt);
}

/* Lo que suma cada proyecto a su semana (dos modalidades, 15-sep-2026). Pago único: su
   `valorTotal`, el precio completo del proyecto, como antes del 10-sep-2026. Servicio
   mensual: el primer pago si lo tuvo (modelo del 10 al 14-sep-2026) y si no, $0; las
   mensualidades no entran acá, la mensualidad activa está en el tab Clientes. Sin
   modalidad definida, lo que tenga cargado. */
function _statsTotalProyecto(c) {
    const modalidad = modalidadDe(c);
    if (_conSena(modalidad)) return Number(c.valorTotal) || 0;
    if (modalidad === "mensual") return _num(c.primerPago);
    return _num(c.primerPago) || Number(c.valorTotal) || 0;
}

function _statsSinFecha() {
    const fuera = _statsProyectos().filter(c => !_statsFechaSemana(c));
    return { count: fuera.length, total: fuera.reduce((s, c) => s + _statsTotalProyecto(c), 0) };
}

/* Cliente del servicio mensual sin primer pago (14-sep-2026 en adelante): suma $0 a
   propósito, así que no es un "valor total sin cargar" ni tiene cobro que graficar. */
function _statsSinPagoInicial(c) {
    return modalidadDe(c) === "mensual" && !_num(c.primerPago) && !c.primerPagoAt;
}

function _statsSemanas() {
    const porSemana = new Map();
    _statsProyectos().forEach(c => {
        const week = _weekForDate(_statsFechaSemana(c), "");
        if (week.key === "undated") return;   // sin ninguna fecha: no se lista
        if (!porSemana.has(week.key)) porSemana.set(week.key, { week, total: 0, count: 0, sinPagoInicial: 0 });
        const grupo = porSemana.get(week.key);
        grupo.total += _statsTotalProyecto(c);
        grupo.count++;
        if (_statsSinPagoInicial(c)) grupo.sinPagoInicial++;
    });
    if (!porSemana.size) return [];

    // Rellenar las semanas sin movimiento entre la más vieja y hoy, para que la serie
    // no tenga huecos: una semana que falta se lee como "falta el dato", no como "$0".
    const desde = Math.min(...[...porSemana.values()].map(s => s.week.sort));
    const hasta = _weekForDate(new Date(), "").sort;
    const cursor = new Date(desde);
    while (cursor.getTime() <= hasta) {
        const week = _weekForDate(new Date(cursor), "");
        if (!porSemana.has(week.key)) porSemana.set(week.key, { week, total: 0, count: 0, sinPagoInicial: 0 });
        cursor.setDate(cursor.getDate() + 7);
    }

    return [...porSemana.values()].sort((a, b) => b.week.sort - a.week.sort);
}

function _statsSemanasHTML() {
    const semanas = _statsSemanas();
    if (!semanas.length) {
        return `<p class="sketch-stats-empty">Todavía no hay clientes ni completados para sumar por semana.</p>`;
    }
    /* El count se muestra para poder distinguir una semana SIN proyectos (gris, $0) de una
       semana CON proyectos que suman $0 porque tienen el valor total sin cargar — que es lo
       que pasa cuando el boceto no traía precio calculado (ver `valorTotal` al convertir).
       Los clientes del servicio mensual suman $0 a propósito y no disparan el aviso. */
    const filas = semanas.map(s => {
        const sinValor = s.count > s.sinPagoInicial && s.total === 0;
        const clases = ["stats-week-row"];
        if (!s.count) clases.push("stats-week-row--vacia");
        if (sinValor) clases.push("stats-week-row--sin-valor");
        const detalle = s.count
            ? `<small>${s.count} proyecto${s.count === 1 ? "" : "s"}${sinValor ? " sin valor total cargado" : ""}${s.sinPagoInicial ? ` · ${s.sinPagoInicial} con servicio mensual` : ""}</small>`
            : "";
        return `
        <div class="${clases.join(" ")}">
            <span class="stats-week-label">${escapeHtml(s.week.label)}${detalle}</span>
            <span class="stats-week-total">${fmtMoney(s.total)}</span>
        </div>`;
    }).join("");
    const total = semanas.reduce((sum, s) => sum + s.total, 0);
    const fuera = _statsSinFecha();
    const nota = fuera.count > 0
        ? `<p class="stats-note">${fuera.count} proyecto${fuera.count === 1 ? "" : "s"} por ${fmtMoney(fuera.total)} en total no tiene${fuera.count === 1 ? "" : "n"} ninguna fecha, así que no entra${fuera.count === 1 ? "" : "n"} en ninguna semana ni en el total general.</p>`
        : "";
    return `${filas}
        <div class="stats-week-row stats-week-row--total">
            <span class="stats-week-label">Total general</span>
            <span class="stats-week-total">${fmtMoney(total)}</span>
        </div>
        ${nota}`;
}

function renderStats() {
    const el = document.getElementById("statsContent");
    if (!el) return;

    const bocetos = _statsBocetoDates();
    const pagos = _statsPrimerPagoEntries();

    const bocetosDia = bocetos.length
        ? _sketchStatsBarsHTML(WEEKDAY_NAMES_MON_FIRST, _statsDayCounts(bocetos))
        : `<p class="sketch-stats-empty">Todavía no hay bocetos con fecha.</p>`;

    const pagosDia = pagos.dates.length
        ? _sketchStatsBarsHTML(WEEKDAY_NAMES_MON_FIRST, _statsDayCounts(pagos.dates))
        : `<p class="sketch-stats-empty">Todavía no hay señas con fecha registrada.</p>`;

    const pagosNota = pagos.sinFecha > 0
        ? `<p class="stats-note">${pagos.sinFecha} de ${pagos.total} proyectos no tienen registrada la fecha de la seña y no entran en estos gráficos.</p>`
        : "";

    el.innerHTML = `
        <div class="sketch-stats">
            <div class="sketch-stats-col">
                <div class="sketch-stats-title">Bocetos por día (${bocetos.length})</div>
                ${bocetosDia}
            </div>
            <div class="sketch-stats-col">
                <div class="sketch-stats-title">Señas por día (${pagos.dates.length})</div>
                ${pagosDia}
                ${pagosNota}
            </div>
        </div>

        <div class="sketch-stats">
            <div class="sketch-stats-col sketch-stats-col--hours">
                <div class="sketch-stats-title">Bocetos por horario — las 24 horas</div>
                ${bocetos.length
                    ? _statsHourGridHTML(_statsHourCounts(bocetos), "boceto")
                    : `<p class="sketch-stats-empty">Todavía no hay bocetos con fecha.</p>`}
            </div>
        </div>

        <div class="sketch-stats">
            <div class="sketch-stats-col sketch-stats-col--hours">
                <div class="sketch-stats-title">Total por semana — planes anuales y pagos únicos</div>
                <div class="stats-weeks">${_statsSemanasHTML()}</div>
                <p class="stats-note">Los clientes del plan anual y los de pago único suman su valor total (seña y saldo); los cobros anuales de los años siguientes no entran acá. Los del plan mensual suman $0, salvo el pago inicial que cobró el modelo del 10 al 14-sep-2026. Las mensualidades no entran acá: la mensualidad activa está en Clientes.</p>
            </div>
        </div>`;
}

/* Editar un completado (4-nov-2026): antes solo se podía bajar la factura o borrarlo. */
function editarCompletado(c) {
    const dlg = document.createElement("dialog");
    dlg.className = "modal";
    const campo = (name, label, value, type = "text") =>
        `<label style="display:grid;gap:4px;margin-bottom:10px">${label}<input name="${name}" type="${type}" value="${escapeHtml(value ?? "")}"${type === "number" ? ' min="0" step="1"' : ""}></label>`;
    dlg.innerHTML = `<form method="dialog" style="padding:20px;min-width:min(420px,90vw)">
        <h3 style="margin-top:0">Editar completado</h3>
        ${campo("nombre", "Nombre", c.nombre)}
        ${campo("proyecto", "Proyecto", c.proyecto)}
        ${campo("telefono", "Teléfono", c.telefono)}
        ${campo("valorTotal", "Valor total", c.valorTotal, "number")}
        ${campo("abono", "Abono mensual", c.abono, "number")}
        <p data-comp-error style="color:#c0392b;min-height:1em"></p>
        <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn" data-comp-cancel>Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
    </form>`;
    document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    dlg.querySelector("[data-comp-cancel]").addEventListener("click", () => dlg.close());
    dlg.querySelector("form").addEventListener("submit", async (event) => {
        event.preventDefault();
        const f = event.currentTarget.elements;
        const cambios = {
            nombre: f.nombre.value.trim(),
            proyecto: f.proyecto.value.trim(),
            telefono: f.telefono.value.trim(),
            valorTotal: Number(f.valorTotal.value) || 0,
            abono: Number(f.abono.value) || 0
        };
        if (!cambios.nombre) { dlg.querySelector("[data-comp-error]").textContent = "Falta el nombre."; return; }
        try {
            await updateDoc(doc(db, "completados", c.id), cambios);
            dlg.close();
        } catch (err) {
            dlg.querySelector("[data-comp-error]").textContent = "Error: " + err.message;
        }
    });
    dlg.showModal();
    dlg.querySelector('input[name="nombre"]').focus();
}
