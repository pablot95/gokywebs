/* Página de pago puntual — sin wizard. Con ?monto= en la URL va derecho al
   checkout de Mercado Pago (ver "Auto-redirect" al final del archivo); la
   página completa con los dos medios (transferencia o form manual de MP)
   queda de fallback.

   Monto dinámico por link: gokywebs.com/pago?monto=15000 cobra exactamente
   ese valor, por única vez (Pablo arma el link con el importe puntual de cada
   cliente: la seña o el resto del plan anual o del pago único, una carga de
   productos, etc.). /presupuestos/* no traen botones a esta página (el plan
   anual y el pago único se piden por WhatsApp); desde el 26-sep-2026 la tabla
   de acá ofrece la seña del plan anual (60000, la misma para todos los tipos de
   web) con ?monto=. Desde el 26-oct-2026 la seña del pago único ya no es la
   misma: $80.000 el sitio profesional (/pago/unico240) y $100.000 el resto
   (/pago/unico330).
   Desde el 14-sep-2026 no hay monto por defecto (el que había era el del
   modelo anterior): sin ?monto= válido no se ofrece el pago con
   Mercado Pago, porque no hay importe que cobrar, y quedan la transferencia y
   los links de suscripción. El plan mensual NO se cobra por acá: va por
   suscripción de Mercado Pago (/planmensual/sitioprofesional y /planmensual/tienda).
   OJO: es "monto", no "pago" — "?pago=fallido" ya existe en esta misma
   página para el aviso de pago rechazado (ver checkFailedPayment más abajo);
   reusar esa clave para el monto lo pisaría. */

const WHATSAPP_NUMBER = '5491140688675'; // número real de Gokywebs (mismo que el resto del sitio)
const ALIAS = 'gokywebs';

/* ?p=<monto>-<código> (6-dic-2026): el botón «Pagar con Mercado Pago» de los recordatorios de la
   renovación del plan mensual (wabot/renovacion.php). Un solo parámetro porque el botón de una
   plantilla de WhatsApp solo admite una variable al final del link. La referencia sale
   GKY-<código>-REN-<ts>: el bot sabe de quién es el pago y no lo toma como una venta nueva. */
const RENOVACION = (function () {
    const m = /^(\d{4,7})(?:-([A-Za-z0-9]{1,12}))?$/.exec((new URLSearchParams(window.location.search).get('p') || '').trim());
    return m ? { monto: m[1], codigo: (m[2] || '').toUpperCase() } : null;
})();

function getMontoFromQuery() {
    const raw = RENOVACION ? RENOVACION.monto : new URLSearchParams(window.location.search).get('monto');
    if (!raw) return null;
    const n = Math.floor(Number(raw));
    // Sanity: entero positivo dentro de un rango razonable — evita basura o valores absurdos en el link.
    if (!Number.isFinite(n) || n < 1000 || n > 5000000) return null;
    return n;
}

const MONTO_PARAM = getMontoFromQuery(); // null si no vino ?monto= o vino inválido
const MONTO = MONTO_PARAM; // sin default: sin monto no hay nada que cobrar por Mercado Pago
const MONTO_FMT = MONTO !== null ? '$' + MONTO.toLocaleString('es-AR') : '';

/* ?c=<código> (1-nov-2026): el código corto de la charla del bot (el mismo del link del
   formulario, gokywebs.com/form/?c=XX). Viaja a Mercado Pago como external_reference
   GKY-<código>-<ts>: así el bot ata el pago al chat del cliente apenas lo ve
   (wabot/pagos.php). Sin él, la referencia genérica GKY-PAGO-… de siempre. */
function getCodigoFromQuery() {
    if (RENOVACION) return RENOVACION.codigo;
    const raw = (new URLSearchParams(window.location.search).get('c') || '').trim().toUpperCase();
    return /^[A-Z0-9]{1,12}$/.test(raw) ? raw : '';
}
const CODIGO = getCodigoFromQuery();
function nuevaReferencia() {
    const codigo = CODIGO;
    if (RENOVACION) return 'GKY-' + (codigo || 'PAGO') + '-REN-' + Date.now();
    return codigo
        ? 'GKY-' + codigo + '-' + Date.now()
        : 'GKY-PAGO-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

function pintarMonto() {
    if (MONTO === null) {
        // Sin monto el form de Mercado Pago no tiene qué cobrar: se oculta (con
        // style, porque el form trae display:flex inline y le gana a `hidden`) y
        // queda el aviso para pedir el link por WhatsApp.
        const form = document.getElementById('mpForm');
        if (form) form.style.display = 'none';
        const aviso = document.getElementById('mpSinMonto');
        if (aviso) aviso.hidden = false;
        return;
    }
    const title = document.getElementById('montoTitle');
    if (title) title.textContent = 'los ' + MONTO_FMT;
    const transfer = document.getElementById('montoTransfer');
    if (transfer) transfer.textContent = ' · ' + MONTO_FMT;
    const redirect = document.getElementById('montoRedirect');
    if (redirect) {
        const monto = document.createElement('strong');
        monto.textContent = MONTO_FMT;
        redirect.replaceChildren(' para pagar ', monto);
    }
}
pintarMonto();

function toast(msg, type = 'info') {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = `<span class="toast-dot"></span><span>${msg}</span>`;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3500);
}

/* ── Copiar alias ── */
document.getElementById('btnCopyAlias')?.addEventListener('click', async () => {
    const btn = document.getElementById('btnCopyAlias');
    try {
        await navigator.clipboard.writeText(ALIAS);
        btn.classList.add('copied');
        btn.innerHTML = '✓ Copiado';
        toast('Alias copiado', 'success');
        setTimeout(() => {
            btn.classList.remove('copied');
            btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copiar`;
        }, 2000);
    } catch (e) {
        toast('No se pudo copiar. Alias: ' + ALIAS, 'error');
    }
});

/* ── Botón "Ya transferí" → WhatsApp con mensaje precargado ──
   Se arma con el nombre si ya lo escribió en el form de Mercado Pago;
   si no, un mensaje genérico igual de válido. */
function updateTransferLink() {
    const nombre = document.getElementById('mp-nombre')?.value.trim();
    const transferi = MONTO_FMT ? `Transferí ${MONTO_FMT}` : 'Hice la transferencia';
    const para = RENOVACION ? 'del plan mensual de mi web' : 'para mi proyecto';
    const lines = nombre
        ? [`Hola! Soy ${nombre}.`, `${transferi} ${para}, ya te paso el comprobante.`]
        : [`Hola! ${transferi} ${para}, ya te paso el comprobante.`];
    const link = document.getElementById('btnWspTransfer');
    if (link) link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join(' '))}`;
}
document.getElementById('mp-nombre')?.addEventListener('input', updateTransferLink);
updateTransferLink();

/* ── Banner de reintento (?pago=fallido) ── */
(function checkFailedPayment() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pago') === 'fallido') {
        document.getElementById('retryBanner')?.classList.add('visible');
        toast('El pago no pudo procesarse. Intentá nuevamente.', 'error');
    }
})();

/* ── Validación del form de Mercado Pago ── */
function validateForm() {
    let ok = true;

    const nombre = document.getElementById('mp-nombre').value.trim();
    const errNombre = document.getElementById('err-nombre');
    if (nombre.length < 3) {
        document.getElementById('mp-nombre').classList.add('error');
        errNombre.classList.add('visible'); ok = false;
    } else {
        document.getElementById('mp-nombre').classList.remove('error');
        errNombre.classList.remove('visible');
    }

    const tel = document.getElementById('mp-tel').value.replace(/\D/g, '');
    const errTel = document.getElementById('err-tel');
    if (tel.length < 7 || tel.length > 15) {
        document.getElementById('mp-tel').classList.add('error');
        errTel.classList.add('visible'); ok = false;
    } else {
        document.getElementById('mp-tel').classList.remove('error');
        errTel.classList.remove('visible');
    }

    return ok;
}

async function handlePayment(e) {
    e.preventDefault();
    if (MONTO === null) { toast('Pedinos por WhatsApp el link con el monto a pagar.', 'error'); return; }
    if (!validateForm()) { toast('Completá tu nombre y WhatsApp', 'error'); return; }

    const nombre   = document.getElementById('mp-nombre').value.trim();
    const pais     = document.getElementById('mp-pais').value;
    const tel      = document.getElementById('mp-tel').value.trim();
    const whatsapp = pais + ' ' + tel;

    const reference = nuevaReferencia();

    localStorage.setItem('gky_pago', JSON.stringify({ reference, nombre, whatsapp }));

    const btn = document.getElementById('btnPay');
    btn.disabled = true;
    btn.textContent = 'Procesando…';

    try {
        const res = await fetch('api/crear-preferencia.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, whatsapp, reference, monto: MONTO })
        });
        const data = await res.json();
        if (data.init_point) {
            window.location.href = data.init_point;
        } else {
            throw new Error(data.message || data.error || 'Error al crear preferencia');
        }
    } catch (err) {
        console.error(err);
        toast('Error al conectar con Mercado Pago. Intentá de nuevo o abonás por transferencia.', 'error');
        btn.disabled = false;
        btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            Pagar con Mercado Pago`;
    }
}

document.getElementById('mpForm')?.addEventListener('submit', handlePayment);

/* ── Auto-redirect a Mercado Pago ──
   Los links gokywebs.com/pago?monto=X van derecho al checkout de MP, sin pedir nombre/whatsapp
   (crear-preferencia.php ya los trata como opcionales). Si falla la creación de la preferencia,
   o si es un reintento tras un pago fallido (?pago=fallido), se muestra la página completa
   (transferencia + form manual de MP) tal como funcionaba antes. */
const autoRedirectEl = document.getElementById('autoRedirect');
const pagoHeroEl     = document.getElementById('pagoHero');
const pagoMainEl     = document.getElementById('pagoMain');
const isRetry = new URLSearchParams(window.location.search).get('pago') === 'fallido';

function showFullPage() {
    if (autoRedirectEl) autoRedirectEl.hidden = true;
    if (pagoHeroEl) pagoHeroEl.hidden = false;
    if (pagoMainEl) pagoMainEl.hidden = false;
}

async function autoRedirectToMP() {
    const reference = nuevaReferencia();
    localStorage.setItem('gky_pago', JSON.stringify({ reference, nombre: '', whatsapp: '' }));
    try {
        const res = await fetch('api/crear-preferencia.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre: '', whatsapp: '', reference, monto: MONTO })
        });
        const data = await res.json();
        if (data.init_point) {
            window.location.href = data.init_point;
        } else {
            throw new Error(data.message || data.error || 'Error al crear preferencia');
        }
    } catch (err) {
        console.error(err);
        showFullPage();
        toast('No pudimos conectar con Mercado Pago. Elegí un medio de pago abajo.', 'error');
    }
}

document.getElementById('btnVerOtrasFormas')?.addEventListener('click', showFullPage);

if (MONTO_PARAM !== null && !isRetry) {
    autoRedirectToMP();
} else {
    showFullPage();
}
