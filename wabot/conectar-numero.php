<?php
/**
 * wabot/conectar-numero.php — conectar el otro WhatsApp de Pablo (11 2506-8578,
 * en la app WhatsApp Business) a la API sin sacarlo del celular: el «registro
 * insertado» de Meta en modo coexistencia (5-dic).
 *
 * La página solo abre el flujo de Meta y guarda lo que devuelve (ids + el
 * código canjeado por un token) en data/linea2-alta.json. NO suscribe la app a
 * esa cuenta ni pide la sincronización del historial: eso se hace a mano,
 * recién cuando el webhook ya sabe tratar la segunda línea (si no, el bot le
 * contestaría a esos chats desde el 4068).
 *
 * Solo con la sesión del panel (la misma de admin.php).
 */

require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/sesion.php';
wabot_sesion_iniciar();
$logueado = !empty($_SESSION['wabot']);

const WABOT_ALTA_APP_ID = '957600463406054';     // app «bot wsp»
const WABOT_ALTA_CONFIG_ID = '1471183098446845'; // Inicio de sesión para empresas → registro insertado (token 60 días)
const WABOT_ALTA_VUELTA = 'https://www.gokywebs.com/wabot/conectar-numero.php'; // cargada en «URI de redirección de OAuth válidos»
define('WABOT_ALTA_ARCHIVO', WABOT_DATA . '/linea2-alta.json');

/* Modo pestaña (sin ventana emergente): ?ir=1 manda a Meta en esta misma
 * pestaña y Meta vuelve acá con ?code=…&state=…. El state queda en la sesión. */
if ($logueado && isset($_GET['ir'])) {
    $_SESSION['alta_state'] = bin2hex(random_bytes(16));
    $extras = ['setup' => new stdClass(), 'featureType' => 'whatsapp_business_app_onboarding', 'sessionInfoVersion' => '3'];
    header('Location: https://www.facebook.com/' . WABOT_GRAPH_VERSION . '/dialog/oauth?' . http_build_query([
        'client_id' => WABOT_ALTA_APP_ID, 'config_id' => WABOT_ALTA_CONFIG_ID,
        'response_type' => 'code', 'override_default_response_type' => 'true',
        'redirect_uri' => WABOT_ALTA_VUELTA, 'state' => $_SESSION['alta_state'],
        'extras' => json_encode($extras),
    ]));
    exit;
}
$stateEsperado = (string)($_SESSION['alta_state'] ?? '');
session_write_close();

function wabot_alta_leer() {
    $d = json_decode((string)@file_get_contents(WABOT_ALTA_ARCHIVO), true);
    return is_array($d) ? $d : ['eventos' => []];
}

function wabot_alta_guardar(array $d) {
    wabot_json_guardar_atomico(WABOT_ALTA_ARCHIVO, $d);
    @chmod(WABOT_ALTA_ARCHIVO, 0600);
}

/** Canjea el código del flujo por un token de la empresa (prueba cada clave de app cargada). */
function wabot_alta_canjear($codigo, $vuelta = null) {
    $ultimo = '';
    foreach (wabot_app_secrets() as $secreto) {
        $q = ['client_id' => WABOT_ALTA_APP_ID, 'client_secret' => $secreto, 'code' => $codigo];
        if ($vuelta) $q['redirect_uri'] = $vuelta; // el código del modo pestaña está atado a la URL de vuelta
        $url = 'https://graph.facebook.com/' . WABOT_GRAPH_VERSION . '/oauth/access_token?' . http_build_query($q);
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20]);
        $r = json_decode((string)curl_exec($ch), true);
        curl_close($ch);
        if (!empty($r['access_token'])) return ['token' => $r['access_token']];
        $ultimo = (string)($r['error']['message'] ?? 'sin respuesta');
        // El código se gasta al primer canje bueno; con la clave equivocada Meta lo rechaza sin gastarlo.
    }
    return ['error' => $ultimo];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    if (!$logueado) { http_response_code(403); echo json_encode(['ok' => false, 'error' => 'sin sesión']); exit; }
    $origen = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origen !== '' && !preg_match('~^https://(www\.)?gokywebs\.com$~', $origen)) {
        http_response_code(403); echo json_encode(['ok' => false, 'error' => 'origen']); exit;
    }
    $accion = (string)($_POST['accion'] ?? '');
    $d = wabot_alta_leer();
    if ($accion === 'evento') {
        // Lo que manda la ventana de Meta: FINISH_…, CANCEL (en qué pantalla) o ERROR.
        $ev = json_decode((string)($_POST['datos'] ?? ''), true);
        if (!is_array($ev)) { echo json_encode(['ok' => false]); exit; }
        $d['eventos'][] = ['ts' => time(), 'evento' => $ev];
        $d['eventos'] = array_slice($d['eventos'], -30);
        if (!empty($ev['data']['waba_id'])) {
            foreach (['waba_id', 'phone_number_id', 'business_id'] as $k) {
                if (!empty($ev['data'][$k])) $d[$k] = (string)$ev['data'][$k];
            }
            $d['fin'] = (string)($ev['event'] ?? '');
            $d['fin_ts'] = time();
        }
        wabot_alta_guardar($d);
        wabot_log('linea2_alta_evento', ['evento' => (string)($ev['event'] ?? ''), 'paso' => (string)($ev['data']['current_step'] ?? '')]);
        echo json_encode(['ok' => true]);
        exit;
    }
    if ($accion === 'codigo') {
        $codigo = trim((string)($_POST['codigo'] ?? ''));
        if ($codigo === '') { echo json_encode(['ok' => false, 'error' => 'sin código']); exit; }
        $r = wabot_alta_canjear($codigo);
        if (isset($r['token'])) {
            $d['token'] = $r['token'];
            $d['token_ts'] = time();
            wabot_alta_guardar($d);
            wabot_log('linea2_alta_token', ['ok' => true]);
            echo json_encode(['ok' => true]);
        } else {
            wabot_log('linea2_alta_token', ['ok' => false, 'error' => $r['error']]);
            echo json_encode(['ok' => false, 'error' => $r['error']]);
        }
        exit;
    }
    echo json_encode(['ok' => false, 'error' => 'acción']);
    exit;
}

/** Qué cuentas de WhatsApp le dio permiso el token (para el modo pestaña, que no recibe los ids por mensaje). */
function wabot_alta_cuentas($token) {
    $ch = curl_init('https://graph.facebook.com/' . WABOT_GRAPH_VERSION . '/debug_token?input_token=' . urlencode($token));
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $token]]);
    $r = json_decode((string)curl_exec($ch), true);
    curl_close($ch);
    $ids = [];
    foreach (($r['data']['granular_scopes'] ?? []) as $g) {
        if (in_array($g['scope'] ?? '', ['whatsapp_business_management', 'whatsapp_business_messaging'], true)) {
            foreach (($g['target_ids'] ?? []) as $t) $ids[(string)$t] = true;
        }
    }
    return array_keys($ids);
}

$aviso = '';
if ($logueado && isset($_GET['code'])) {
    if ($stateEsperado === '' || !hash_equals($stateEsperado, (string)($_GET['state'] ?? ''))) {
        $aviso = 'La vuelta de Meta no coincide con esta sesión. Probá de nuevo.';
    } else {
        $r = wabot_alta_canjear((string)$_GET['code'], WABOT_ALTA_VUELTA);
        $d = wabot_alta_leer();
        if (isset($r['token'])) {
            $d['token'] = $r['token'];
            $d['token_ts'] = time();
            $d['wabas_token'] = wabot_alta_cuentas($r['token']);
            wabot_alta_guardar($d);
            wabot_log('linea2_alta_token', ['ok' => true, 'modo' => 'pestaña', 'wabas' => count($d['wabas_token'])]);
            $aviso = 'Conectado. Avisale a Claude para que active la línea y traiga el historial.';
        } else {
            wabot_log('linea2_alta_token', ['ok' => false, 'modo' => 'pestaña', 'error' => $r['error']]);
            $aviso = 'Meta volvió, pero no se pudo guardar el acceso: ' . $r['error'];
        }
    }
} elseif ($logueado && isset($_GET['error'])) {
    $aviso = 'Se cortó en Meta: ' . (string)($_GET['error_description'] ?? $_GET['error_reason'] ?? $_GET['error']);
}

$estado = wabot_alta_leer();
?><!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Conectar el otro número · Wabot</title>
<style>
  body { font-family: system-ui, sans-serif; background: #0A1F44; color: #fff; margin: 0; padding: 32px 20px; }
  .caja { max-width: 560px; margin: 0 auto; background: #10295a; border-radius: 14px; padding: 24px; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  p, li { color: #cfd8ea; line-height: 1.5; font-size: 15px; }
  button { background: #1877f2; border: 0; border-radius: 8px; color: #fff; font-size: 16px; font-weight: 700; padding: 12px 22px; cursor: pointer; }
  button:disabled { opacity: .5; cursor: default; }
  #estado { margin-top: 16px; font-size: 14px; white-space: pre-wrap; color: #9fe3b5; }
  .mal { color: #ffb4a8 !important; }
  a { color: #8ab4ff; }
</style>
</head>
<body>
<div class="caja">
<?php if (!$logueado): ?>
  <h1>Entrá primero al panel</h1>
  <p>Esta página usa la sesión del panel del wabot. <a href="admin.php">Entrar al panel</a> y volvé.</p>
<?php else: ?>
  <h1>Conectar el 11 2506-8578 a la API</h1>
  <p>El número sigue funcionando en la app WhatsApp Business del celular; además sus mensajes llegan al panel. El bot <b>no</b> contesta ahí: solo te avisa.</p>
  <ol>
    <li>Tocá el botón y entrá con tu Facebook.</li>
    <li>Elegí <b>conectar tu cuenta existente de WhatsApp Business</b> y poné el 11 2506-8578.</li>
    <li>En el celular, en WhatsApp Business, te llega un mensaje de Facebook: tocá <b>Conectar</b>, aceptá compartir el historial y pegá el código.</li>
    <li>Dejá la app abierta unos minutos mientras se sincroniza.</li>
  </ol>
  <p><button id="conectar" disabled>Conectar con Facebook</button></p>
  <p style="font-size:13px">¿No se abre la ventana? <a href="?ir=1">Hacerlo en esta misma pestaña</a>.</p>
  <div id="estado"><?php
    if ($aviso !== '') echo htmlspecialchars($aviso);
    elseif (!empty($estado['token'])) echo 'Ya conectado el ' . date('d/m H:i', (int)$estado['token_ts']) . '.';
  ?></div>
<?php endif; ?>
</div>
<?php if ($logueado): ?>
<script>
(function () {
  const btn = document.getElementById('conectar');
  const estado = document.getElementById('estado');
  const decir = (t, mal) => { estado.textContent = t; estado.classList.toggle('mal', !!mal); };
  const mandar = (campos) => fetch('conectar-numero.php', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(campos)
  }).then(r => r.json()).catch(() => ({ ok: false, error: 'sin conexión' }));

  window.fbAsyncInit = function () {
    FB.init({ appId: '<?= WABOT_ALTA_APP_ID ?>', autoLogAppEvents: true, xfbml: false, version: '<?= WABOT_GRAPH_VERSION ?>' });
    btn.disabled = false;
  };

  window.addEventListener('message', (ev) => {
    if (!/(^|\.)facebook\.com$/.test(new URL(ev.origin).hostname)) return;
    let datos;
    try { datos = JSON.parse(ev.data); } catch (e) { return; }
    if (!datos || datos.type !== 'WA_EMBEDDED_SIGNUP') return;
    mandar({ accion: 'evento', datos: JSON.stringify(datos) });
    if (datos.event === 'CANCEL') decir('Se cerró sin terminar (pantalla: ' + ((datos.data || {}).current_step || '?') + ').', true);
    else if (datos.event === 'ERROR') decir('Meta dio un error: ' + ((datos.data || {}).error_message || '?'), true);
    else if (/^FINISH/.test(datos.event || '')) decir('Listo del lado de Meta (' + datos.event + '). Guardando…');
  });

  btn.addEventListener('click', () => {
    decir('Abriendo Facebook…');
    FB.login((resp) => {
      const codigo = resp && resp.authResponse && resp.authResponse.code;
      if (!codigo) { if (!estado.classList.contains('mal')) decir('No terminó el alta.', true); return; }
      mandar({ accion: 'codigo', codigo }).then(r => {
        if (r.ok) decir('Conectado. Avisale a Claude para que active la línea y traiga el historial.');
        else decir('Meta conectó el número, pero no se pudo guardar el acceso: ' + (r.error || '?'), true);
      });
    }, {
      config_id: '<?= WABOT_ALTA_CONFIG_ID ?>',
      response_type: 'code',
      override_default_response_type: true,
      extras: { setup: {}, featureType: 'whatsapp_business_app_onboarding', sessionInfoVersion: '3' }
    });
  });
})();
</script>
<script async defer crossorigin="anonymous" src="https://connect.facebook.net/es_LA/sdk.js"></script>
<?php endif; ?>
</body>
</html>
