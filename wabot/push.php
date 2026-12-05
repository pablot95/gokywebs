<?php
/**
 * wabot/push.php — avisos al celular de Pablo cuando entra un mensaje que el
 * bot no contestó.
 *
 * Pablo, 24-sep: "que suene cada mensaje que entra que NO esté contestando el
 * bot". Ya no es solo el SL del 28-ago (demo entregada, derivado): también
 * suena con el bot apagado o pausado, cuando el bot eligió callarse, y cuando
 * su respuesta no salió. Si el bot contestó, no suena: eso lo resolvió él.
 *
 * Desde el 1-nov el aviso principal va por WHATSAPP: el bot le escribe a Pablo
 * a su número personal (wabot_aviso_whatsapp_enviar, más abajo). El push de
 * Firebase que sigue acá quedó de respaldo: Chrome en Android lo demoraba
 * minutos y terminaba dando de baja el permiso sin avisar; en el server había
 * quedado registrada solo la PC. wabot_push_enviar() manda por los dos.
 *
 * El push va por Firebase Cloud Messaging (gratis en el plan Spark) con la API HTTP v1,
 * que pide un access token de OAuth2 firmado con la cuenta de servicio (las
 * server keys viejas las dio de baja Google). El JWT se firma con openssl, sin
 * librerías.
 *
 * Hace falta, del lado de Pablo:
 *   1. config/service-account.json    (la cuenta de servicio de Firebase)
 *   2. La clave pública VAPID (Firebase → Configuración del proyecto → Cloud
 *      Messaging → Certificados push web). Ya está abajo, en
 *      WABOT_PUSH_VAPID_PROYECTO; WABOT_FCM_VAPID en la config la pisa.
 *   3. Tocar "Activar acá" en la pestaña Estado del panel, una vez por
 *      dispositivo.
 * Sin alguna de esas cosas, todo esto se queda callado y el bot sigue igual.
 */

require_once __DIR__ . '/lib.php';

define('WABOT_PUSH_TOKENS', WABOT_DATA . '/push-tokens.json');
define('WABOT_PUSH_OAUTH',  WABOT_DATA . '/fcm-oauth.json');

/**
 * La cuenta de servicio de Firebase. Vive en config/ —que el .htaccess bloquea
 * entera— y no en el repo: es una credencial.
 */
function wabot_push_cuenta() {
    static $cache = false;
    if ($cache !== false) return $cache;
    foreach ([__DIR__ . '/../config/service-account.json', __DIR__ . '/../service-account.json'] as $ruta) {
        if (!is_file($ruta)) continue;
        $d = json_decode((string)@file_get_contents($ruta), true);
        if (is_array($d) && !empty($d['client_email']) && !empty($d['private_key']) && !empty($d['project_id'])) {
            return $cache = $d;
        }
    }
    return $cache = null;
}

/** ¿Está todo lo que hace falta del lado del server para mandar? */
function wabot_push_configurado() {
    return wabot_push_cuenta() !== null;
}

/**
 * La clave pública VAPID que necesita el navegador para suscribirse. Es
 * pública de verdad —termina impresa en el JS del panel—, así que la del
 * proyecto va acá como valor por defecto y viaja con el deploy; la config del
 * server solo la pisa si alguna vez se regenera el par en Firebase.
 */
define('WABOT_PUSH_VAPID_PROYECTO', 'BPnob8uWfrcW3oXPUTNydqpEJ2bQ-BovevwrTgwJ7feb5TuSComH7CwYAs3RwKxXRKLUknmm4b-cEXEIHbzf7wM');

function wabot_push_vapid() {
    $config = defined('WABOT_FCM_VAPID') ? trim((string)WABOT_FCM_VAPID) : '';
    return $config !== '' ? $config : WABOT_PUSH_VAPID_PROYECTO;
}

/**
 * Un access token de Google, firmando un JWT con la clave de la cuenta de
 * servicio. Dura una hora y se cachea: pedir uno por notificación sería
 * gastar un viaje de red por mensaje.
 */
function wabot_push_access_token() {
    $guardado = json_decode((string)@file_get_contents(WABOT_PUSH_OAUTH), true);
    if (is_array($guardado) && !empty($guardado['token']) && (int)($guardado['vence'] ?? 0) > time() + 60) {
        return (string)$guardado['token'];
    }

    $sa = wabot_push_cuenta();
    if (!$sa) return '';

    $b64 = function ($s) { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); };
    $ahora = time();
    $cabecera = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
    $cuerpo   = $b64(json_encode([
        'iss'   => $sa['client_email'],
        'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
        'aud'   => 'https://oauth2.googleapis.com/token',
        'iat'   => $ahora,
        'exp'   => $ahora + 3600,
    ]));
    $firma = '';
    if (!@openssl_sign($cabecera . '.' . $cuerpo, $firma, $sa['private_key'], 'sha256WithRSAEncryption')) {
        wabot_log('error', ['donde' => 'push_jwt', 'msg' => 'no se pudo firmar']);
        return '';
    }
    $jwt = $cabecera . '.' . $cuerpo . '.' . $b64($firma);

    $ch = curl_init('https://oauth2.googleapis.com/token');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion'  => $jwt,
        ]),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
    ]);
    $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $d = json_decode((string)$res, true);
    if ($code < 200 || $code >= 300 || empty($d['access_token'])) {
        wabot_log('error', ['donde' => 'push_oauth', 'http' => $code, 'msg' => mb_substr((string)$res, 0, 200)]);
        return '';
    }
    wabot_json_guardar_atomico(WABOT_PUSH_OAUTH, json_encode([
        'token' => $d['access_token'],
        'vence' => time() + (int)($d['expires_in'] ?? 3600),
    ]));
    return (string)$d['access_token'];
}

/* ── Los dispositivos de Pablo ────────────────────────────────────────── */

function wabot_push_tokens() {
    $d = json_decode((string)@file_get_contents(WABOT_PUSH_TOKENS), true);
    return is_array($d) ? $d : [];
}

/** La app de Android (4-dic) se presenta con esta marca al final del User-Agent. */
const WABOT_PUSH_MARCA_APP = 'GokywebsWabotApp';

/** ¿El token es de la app de Android y no de un navegador? */
function wabot_push_token_es_app($meta) {
    return is_array($meta) && ($meta['tipo'] ?? '') === 'app';
}

/** Alta o refresco de un dispositivo. El token lo da el navegador o la app de Android. */
function wabot_push_token_guardar($token, $agente = '') {
    $token = trim((string)$token);
    if ($token === '' || strlen($token) > 400) return false;
    wabot_ensure_dirs();
    $todos = wabot_push_tokens();
    $agente = (string)$agente;
    $todos[$token] = ['ts' => time(), 'agente' => mb_substr($agente, 0, 120),
                      'tipo' => stripos($agente, WABOT_PUSH_MARCA_APP) !== false ? 'app' : 'web'];
    // Un dispositivo que no abre el panel en tres meses ya no existe.
    foreach ($todos as $t => $meta) {
        if ((int)($meta['ts'] ?? 0) < time() - 90 * 86400) unset($todos[$t]);
    }
    return wabot_json_guardar_atomico(WABOT_PUSH_TOKENS, json_encode($todos));
}

function wabot_push_token_borrar($token) {
    $todos = wabot_push_tokens();
    if (!isset($todos[$token])) return;
    unset($todos[$token]);
    wabot_json_guardar_atomico(WABOT_PUSH_TOKENS, json_encode($todos));
}

/* ── El envío ─────────────────────────────────────────────────────────── */

/**
 * Manda la notificación PUSH a todos los dispositivos registrados. Los que
 * Google rechaza por token inválido se borran solos: un celular formateado no
 * tiene que hacer fallar los envíos para siempre.
 *
 * Devuelve a cuántos dispositivos llegó. Los avisos del bot no llaman a esto
 * directo sino a wabot_push_enviar(), que además manda el WhatsApp.
 */
/**
 * El mensaje para la app de Android (4-dic): solo «data» y prioridad alta. Sin
 * el bloque «notification», Firebase no la dibuja por su cuenta: llega siempre
 * a la app (Avisos.kt), que la arma como las de WhatsApp —un renglón por
 * mensaje y «Responder»— aunque esté cerrada. La prioridad alta es la que
 * despierta al celular en ahorro de batería; con eso no se demora como el push
 * de Chrome de septiembre.
 */
function wabot_push_mensaje_app($token, $titulo, $cuerpo, array $datos) {
    $datos['titulo'] = (string)$titulo;
    $datos['cuerpo'] = (string)$cuerpo;
    /* «Ya lo leíste» no tiene que despertar al celular: con prioridad normal
     * llega al momento si está prendido y, si duerme, al despertarse, antes
     * de que lo mires. Mismo collapse_key por chat: si se juntan varios, uno. */
    $leido = ($datos['tipo'] ?? '') === 'leido';
    $android = $leido
        ? ['priority' => 'NORMAL', 'ttl' => '86400s', 'collapse_key' => 'leido-' . md5((string)($datos['tel'] ?? ''))]
        : ['priority' => 'HIGH', 'ttl' => '86400s'];
    return ['message' => [
        'token' => (string)$token,
        'data' => array_map('strval', $datos),
        'android' => $android,
    ]];
}

/**
 * Pablo, 5-dic: «si yo en la computadora abro uno o todos los chats del bot,
 * las notificaciones en el celular siguen estando». Cuando un chat queda
 * leído en el panel (abierto a la vista, marcado «Ya le contesté» o
 * archivado) se le avisa a la app (tipo=leido) y borra la notificación de ese
 * chat, como WhatsApp cuando lo leés en la web. Solo a la app, nunca a los
 * navegadores, y sin texto: no se ve nada, solo se saca la que estaba.
 */
function wabot_push_leido_app($clave) {
    $clave = (string)$clave;
    if ($clave === '' || !WABOT_PUSH_APP_MENSAJES) return 0;
    $n = (int)wabot_push_fcm_enviar('', '', ['tipo' => 'leido', 'tel' => $clave], true);
    if ($n > 0) wabot_log('push_leido', ['tel' => $clave, 'dispositivos' => $n]);
    return $n;
}

function wabot_push_fcm_enviar($titulo, $cuerpo, $datos = [], $soloApp = false) {
    $sa = wabot_push_cuenta();
    $tokens = wabot_push_tokens();
    if ($soloApp) $tokens = array_filter($tokens, 'wabot_push_token_es_app');
    if (!$sa || !$tokens) return 0;
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED'])) return 0;

    $access = wabot_push_access_token();
    if ($access === '') return 0;

    $url = 'https://fcm.googleapis.com/v1/projects/' . rawurlencode((string)$sa['project_id']) . '/messages:send';
    $link = (string)($datos['link'] ?? 'https://www.gokywebs.com/wabot/admin.php');
    $datos['link'] = $link;
    $enviados = 0;

    foreach ($tokens as $token => $meta) {
        $mensaje = wabot_push_token_es_app($meta)
            ? wabot_push_mensaje_app($token, $titulo, $cuerpo, $datos)
            : [
            'message' => [
                'token' => $token,
                'notification' => ['title' => (string)$titulo, 'body' => (string)$cuerpo],
                // Los datos viajan como strings sí o sí: FCM rechaza el resto.
                'data' => array_map('strval', $datos),
                'webpush' => [
                    // Que la entregue ya aunque el celular esté en ahorro de batería.
                    'headers' => ['Urgency' => 'high', 'TTL' => '86400'],
                    'notification' => [
                        'icon'  => 'https://www.gokywebs.com/logo.png',
                        // Mismo tag = el mensaje nuevo del mismo chat reemplaza
                        // al anterior en la barra en vez de apilar diez, pero
                        // renotify hace que vuelva a sonar igual.
                        'tag'   => 'wabot-' . (string)($datos['tel'] ?? 'msg'),
                        'renotify' => true,
                    ],
                    'fcm_options' => ['link' => $link],
                ],
            ],
        ];
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($mensaje, JSON_UNESCAPED_UNICODE),
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $access, 'Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
        ]);
        $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);

        if ($code >= 200 && $code < 300) { $enviados++; continue; }
        // 404 = el token ya no existe; 403 = no es de este proyecto.
        if ($code === 404 || $code === 403) {
            wabot_push_token_borrar($token);
            wabot_log('push_token_baja', ['http' => $code]);
            continue;
        }
        wabot_log('error', ['donde' => 'push_envio', 'http' => $code,
                            'msg' => mb_substr((string)$res, 0, 200)]);
    }
    return $enviados;
}

/* ── El aviso por WhatsApp (Pablo, 1-nov) ─────────────────────────────────
 *
 * "Las notificaciones de wabot en el celular ya no me llegan, se desactivan"
 * y "llegaban re tarde". El push depende de Chrome y de Android: el sistema lo
 * demora con el ahorro de batería y con el tiempo le saca el permiso al sitio.
 * WhatsApp le suena al instante y no se desactiva, así que el bot le escribe a
 * su número personal lo mismo que iba en la notificación, con el link al chat.
 *
 * Meta deja mandarle texto libre durante las 24 h siguientes al último mensaje
 * que Pablo le mandó al bot (webhook.php lo anota acá, en data/aviso-pablo.json,
 * y no lo trata como cliente). Fuera de esa ventana va la plantilla de utilidad
 * `aviso_pablo` (textos.php), que no sale hasta que Meta la apruebe y esté con
 * activa:true; mientras tanto, fuera de la ventana solo queda el push.
 */

define('WABOT_AVISO_PABLO', WABOT_DATA . '/aviso-pablo.json');

/** Estado del canal: cuándo escribió Pablo por última vez y cómo salió el último aviso. */
function wabot_aviso_estado() {
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED'])) return (array)($GLOBALS['WABOT_TEST_AVISO_ESTADO'] ?? []);
    $d = json_decode((string)@file_get_contents(WABOT_AVISO_PABLO), true);
    return is_array($d) ? $d : [];
}

function wabot_aviso_estado_guardar(array $estado) {
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED'])) { $GLOBALS['WABOT_TEST_AVISO_ESTADO'] = $estado; return true; }
    wabot_ensure_dirs();
    return wabot_json_guardar_atomico(WABOT_AVISO_PABLO, json_encode($estado));
}

/** El número de Pablo al que van los avisos, solo dígitos (549…), o ''. */
function wabot_aviso_tel($cfg = null) {
    $cfg = $cfg ?? wabot_config_load();
    $tel = preg_replace('/[^0-9]/', '', (string)($cfg['aviso_whatsapp_tel'] ?? ''));
    return strlen($tel) >= 10 ? $tel : '';
}

function wabot_aviso_whatsapp_activo($cfg = null) {
    // test-aviso-pablo.php los prende cuando no le pasa la config: de fábrica están apagados (2-nov).
    if ($cfg === null && isset($GLOBALS['WABOT_TEST_AVISO_ACTIVO'])) $cfg = ['aviso_whatsapp_activo' => (bool)$GLOBALS['WABOT_TEST_AVISO_ACTIVO']] + wabot_config_load();
    $cfg = $cfg ?? wabot_config_load();
    return !empty($cfg['aviso_whatsapp_activo']) && wabot_aviso_tel($cfg) !== '';
}

/** ¿Hay algún canal por el que avisarle? WhatsApp activo o el push configurado. */
function wabot_aviso_configurado($cfg = null) {
    return wabot_push_configurado() || wabot_aviso_whatsapp_activo($cfg);
}

/**
 * Pablo le escribió al bot desde su celular: desde ahora y por 24 h el aviso
 * puede ir como texto libre. Se guarda lo mínimo; el texto solo al log.
 */
function wabot_aviso_entrante_registrar($clave, $texto = '') {
    $estado = wabot_aviso_estado();
    $estado['entrante_ts'] = time();
    $estado['entrante_tel'] = preg_replace('/[^0-9]/', '', (string)$clave);
    wabot_aviso_estado_guardar($estado);
    wabot_log('aviso_pablo_entrante', ['tel' => $estado['entrante_tel'], 'texto' => mb_substr((string)$texto, 0, 80)]);
}

/** Hasta cuándo (ts) está abierta la ventana de 24 h, con dos minutos de margen; 0 si nunca escribió. */
function wabot_aviso_ventana_hasta() {
    $ts = (int)(wabot_aviso_estado()['entrante_ts'] ?? 0);
    return $ts > 0 ? $ts + 24 * 3600 - 120 : 0;
}

function wabot_aviso_ventana_abierta($ahora = null) {
    return wabot_aviso_ventana_hasta() > ($ahora ?? time());
}

/**
 * Le manda el aviso a Pablo por WhatsApp. Mismo título, cuerpo y link que la
 * notificación push, en un solo mensaje. Devuelve true si salió por texto o
 * por plantilla.
 *
 * En los tests no sale nada salvo que la suite lo pida con
 * $GLOBALS['WABOT_TEST_AVISO_PABLO'] = true: las demás cuentan los envíos al
 * cliente y un WhatsApp a Pablo les cambiaría la cuenta.
 */
function wabot_aviso_whatsapp_enviar($titulo, $cuerpo, $datos = [], $cfg = null) {
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED']) && empty($GLOBALS['WABOT_TEST_AVISO_PABLO'])) return false;
    if ($cfg === null && isset($GLOBALS['WABOT_TEST_AVISO_ACTIVO'])) $cfg = ['aviso_whatsapp_activo' => (bool)$GLOBALS['WABOT_TEST_AVISO_ACTIVO']] + wabot_config_load();
    $cfg = $cfg ?? wabot_config_load();
    // Los avisos de cobros (16-nov) salen aunque el interruptor de avisos por WhatsApp esté
    // apagado: ese interruptor es el de los mensajes de clientes; alcanza con el número.
    if (empty($datos['cobros']) && !wabot_aviso_whatsapp_activo($cfg)) return false;
    if (wabot_aviso_tel($cfg) === '') return false;
    $tel    = wabot_aviso_tel($cfg);
    $titulo = trim((string)$titulo);
    $cuerpo = trim((string)$cuerpo);
    $link   = trim((string)($datos['link'] ?? 'https://www.gokywebs.com/wabot/admin.php'));
    // La clave del chat, para el botón de la plantilla (?ver=…). Sin clave va el panel a secas.
    $clave  = preg_replace('/[^0-9A-Za-z_-]/', '', (string)($datos['tel'] ?? ''));
    if ($clave === '' && preg_match('/[?&]ver=([^&]+)/', $link, $m)) $clave = preg_replace('/[^0-9A-Za-z_-]/', '', rawurldecode($m[1]));

    $via = '';
    $ok = false;

    if (wabot_aviso_ventana_abierta()) {
        // WhatsApp corta los mensajes en 4096 caracteres; el link va siempre.
        if (mb_strlen($cuerpo) > 3000) $cuerpo = '…' . mb_substr($cuerpo, -2999);
        // El resumen de los sin leer (3-nov) va pelado: sin título ni link.
        $texto = !empty($datos['solo_texto']) ? $cuerpo : $titulo . ($cuerpo !== '' ? "\n" . $cuerpo : '') . "\n" . $link;
        $ok = wabot_wa_send_text($tel, $texto);
        $via = 'texto';
    }
    if (!$ok) {
        // Fuera de la ventana (o Meta la dio por cerrada antes que nosotros): la plantilla.
        $p = wabot_plantilla_config('aviso_pablo', $cfg);
        if ($p !== null) {
            // Las variables de una plantilla no admiten saltos de línea ni espacios de más.
            $plano = function ($s) { return trim(preg_replace('/\s*\n\s*/u', ' · ', preg_replace('/[ \t]+/u', ' ', (string)$s))); };
            $textoPlano = $plano($cuerpo !== '' ? $cuerpo : 'Te escribió y espera respuesta.');
            if (mb_strlen($textoPlano) > 900) $textoPlano = mb_substr($textoPlano, 0, 899) . '…';
            $ok = wabot_wa_send_template($tel, $p['nombre'], $p['idioma'] ?? 'es_AR',
                                         [$plano($titulo) ?: 'Un cliente', $textoPlano], [$clave !== '' ? $clave : '-']);
            $via = 'plantilla';
        }
    }
    // El id de este envío no es de ninguna charla: que no se lo lleve el próximo renglón de un transcript.
    wabot_salida_tomar();

    /* Releído recién ahora: mientras Meta contestaba (hasta 20 s) Pablo pudo
     * escribirle al bot, y guardar el estado leído antes le cerraba la ventana. */
    $estado = wabot_aviso_estado();
    $estado['ultimo_aviso_ts'] = time();
    $estado['ultimo_aviso_ok'] = $ok;
    $estado['ultimo_aviso_via'] = $ok ? $via : ($via !== '' ? $via : 'ninguna');
    wabot_aviso_estado_guardar($estado);
    wabot_log('aviso_pablo', ['via' => $estado['ultimo_aviso_via'], 'ok' => $ok, 'tel' => $clave]);
    return $ok;
}

/**
 * El aviso a Pablo, uno por cosa: solo el push. Por WhatsApp ya no va de a
 * uno (Pablo, 3-nov: "que no sea mensaje por mensaje"); a su número llega
 * únicamente el resumen de los chats sin leer (wabot_aviso_resumen_correr).
 */
function wabot_push_enviar($titulo, $cuerpo, $datos = []) {
    // Pablo, 16-nov: «por ahora el bot solo me mandaría esto» (los avisos de cobros, más abajo).
    // Nada de push: ni mensajes nuevos, ni sin responder, ni errores, ni webs caídas.
    if (WABOT_PUSH_ACTIVO) return (int)wabot_push_fcm_enviar($titulo, $cuerpo, $datos);
    // Pablo, 4-dic: «tener wabot en el celular y ver las notificaciones como si
    // fueran WhatsApp». A la app de Android van los chats que esperan respuesta
    // (y la prueba del botón «Probar»); a los navegadores y lo demás, nada.
    $paraApp = ($datos['tipo'] ?? '') === 'mensaje' || ($datos['tel'] ?? '') === 'prueba';
    if (WABOT_PUSH_APP_MENSAJES && $paraApp) return (int)wabot_push_fcm_enviar($titulo, $cuerpo, $datos, true);
    return 0;
}

/* ── Lo único que le llega a Pablo (16-nov) ───────────────────────────────
 *
 * «No quiero que se envíen más las plantillas por cobros atrasados o para
 * avisar de un pago. Quiero que me envíe a mi WhatsApp, con la info del
 * cliente, si es pago por afuera o cobro atrasado, o suscripción cancelada
 * y toda la info. Que deje de enviarme cuando alguien me escribe o los
 * chats sin responder, y los errores, y cuando la web dejó de funcionar.»
 *
 * Los push, el «Tenés un mensaje de X» y el resumen de las 20 h quedan
 * apagados con estas constantes; a su WhatsApp solo van los avisos de
 * renovacion.php (pago por afuera) y cobros-rechazados.php (cobro atrasado,
 * suscripción cancelada o pausada), por wabot_aviso_cobro_pablo().
 */
const WABOT_PUSH_ACTIVO = false;
const WABOT_AVISO_MENSAJES_ACTIVO = false;
/** Los chats sin responder, a la app de Android del panel (4-dic). Solo a la app. */
const WABOT_PUSH_APP_MENSAJES = true;

/** Un aviso de cobros a su WhatsApp: título + renglones; $clave = el chat del cliente si se conoce. */
function wabot_aviso_cobro_pablo($titulo, array $lineas, $clave = '') {
    $clave = preg_replace('/[^0-9A-Za-z_-]/', '', (string)$clave);
    $lineas = array_values(array_filter(array_map('trim', $lineas), 'strlen'));
    $link = $clave !== '' && wabot_conv_existe($clave)
        ? 'https://www.gokywebs.com/wabot/admin.php?tab=conversaciones&ver=' . rawurlencode($clave)
        : 'https://www.gokywebs.com/admin/dashboard.html';
    return wabot_aviso_whatsapp_enviar($titulo, implode("\n", $lineas), ['link' => $link, 'tel' => $clave !== '' ? $clave : '-', 'cobros' => true]);
}

/**
 * El texto del botón "Copiar" de la vista Sin leer (Pablo, 3-nov): por cada
 * charla, quién es y si tiene la demo entregada, y sus últimos 10 mensajes
 * con el formato de "Copiar msjs" ([dd/mm hh:mm] Cliente/Gokywebs: texto).
 */
function wabot_conv_copiar_texto(array $claves) {
    $bloques = [];
    foreach (array_slice(array_values(array_unique(array_map('strval', $claves))), 0, 100) as $clave) {
        if ($clave === '' || !wabot_conv_existe($clave)) continue;
        $cv = wabot_conv_load($clave);
        $grupo = wabot_conv_grupo($cv);
        $etiqueta = in_array($grupo, ['presentados', 'presentadas_48'], true) ? 'Demo entregada' : ($grupo === 'muestra' ? 'Demo por presentar' : 'Chat');
        $quien = wabot_push_quien($cv);
        $tel = (string)($cv['channel_user_id'] ?? $cv['tel'] ?? $clave);
        $lineas = [];
        foreach ((array)($cv['transcript'] ?? []) as $t) {
            if (!is_array($t) || !in_array(($t['q'] ?? ''), ['cliente', 'bot', 'humano'], true)) continue;
            $texto = trim((string)($t['t'] ?? ''));
            if ($texto === '' && !empty($t['media']['clase'])) $texto = '[' . $t['media']['clase'] . ']';
            $lineas[] = '[' . date('d/m H:i', (int)($t['ts'] ?? 0)) . '] ' . (($t['q'] ?? '') === 'cliente' ? 'Cliente' : 'Gokywebs') . ': ' . $texto;
        }
        $bloques[] = '— ' . $quien . (strpos($quien, $tel) === false && $tel !== '' ? ' (' . $tel . ')' : '') . ' · ' . $etiqueta . "\n"
                   . implode("\n", array_slice($lineas, -10));
    }
    return implode("\n\n", $bloques);
}

/* ── Resumen de los sin leer por WhatsApp (Pablo, 3-nov) ──────────────────
 *
 * "Que me mande cuántos chats tengo sin leer, nada más, separados por demo
 * entregada y chat normal. Sin links, sin nada":
 *     DemosE: 1
 *     Normal: 2
 * Los chats con la demo por presentar no cuentan ("ni me los muestre").
 * "Sin leer" es la misma cuenta que el chip del panel (esNoLeido + visibleEn
 * en admin.php). Sale cuando entra un chat sin leer nuevo desde el último
 * resumen, con 10 minutos como mínimo entre uno y otro: lo que entra en el
 * medio lo levanta el cron.
 */
const WABOT_AVISO_RESUMEN_ESPACIO = 600;

/** ¿Esta fila de la lista cuenta como sin leer en el panel? (admin.php, esNoLeido + visibleEn('no_leidos')). */
function wabot_aviso_resumen_sin_leer($it, $ahora) {
    if (($it['grupo'] ?? '') === 'archivado' || !empty($it['sin_respuesta_bienvenida'])) return false;
    if (($it['estado'] ?? '') === 'bot' && empty($it['handoff_pendiente'])) return false;
    $cli = (int)($it['ultimo_cliente_ts'] ?? 0);
    if ($cli <= (int)($it['ultimo_salida_ts'] ?? 0) || !empty($it['contestado']) || empty($it['no_leido'])) return false;
    return $cli > 0 && $ahora - $cli <= 24 * 3600;
}

/** Las cuentas del resumen: ['demos' => n, 'normal' => n, 'ultimo' => ts del cliente más reciente]. */
function wabot_aviso_resumen_cuentas($items, $ahora) {
    $r = ['demos' => 0, 'normal' => 0, 'ultimo' => 0];
    foreach ($items as $it) {
        if (stripos((string)($it['conversation_key'] ?? $it['tel'] ?? ''), 'TEST') !== false) continue;
        if (!wabot_aviso_resumen_sin_leer($it, $ahora)) continue;
        $grupo = (string)($it['grupo'] ?? '');
        if ($grupo === 'muestra') continue;
        if ($grupo === 'presentados' || $grupo === 'presentadas_48') $r['demos']++;
        else $r['normal']++;
        $r['ultimo'] = max($r['ultimo'], (int)$it['ultimo_cliente_ts']);
    }
    return $r;
}

function wabot_aviso_resumen_texto($c) {
    return 'DemosE: ' . $c['demos'] . "\nNormal: " . $c['normal'];
}

/* ── Desde el 4-nov: solo demos entregadas, de a una persona ──────────────
 *
 * Pablo: "que los mensajes que manda el bot a mi whatsapp sean solo de demos
 * entregadas, que me diga 'Tenés un mensaje de xxxx' y el siguiente mensaje
 * no lo diga, solo me vuelva a escribir si otro de demo escribió".
 * Se avisa la primera vez que una demo entregada queda sin leer; si esa
 * misma persona sigue escribiendo, silencio. Vuelve a sonar cuando escribe
 * OTRA demo entregada (y después, si vuelve la primera, suena de nuevo
 * porque ya no es la última avisada). Los chats normales no avisan.
 */

/** Las demos entregadas sin leer que escribieron después de $desde, de la más vieja a la más nueva. */
function wabot_aviso_demo_nuevos($items, $ahora, $desde) {
    $r = [];
    foreach ($items as $it) {
        $clave = (string)($it['conversation_key'] ?? $it['tel'] ?? '');
        if ($clave === '' || stripos($clave, 'TEST') !== false) continue;
        if (!in_array((string)($it['grupo'] ?? ''), ['presentados', 'presentadas_48'], true)) continue;
        if (!wabot_aviso_resumen_sin_leer($it, $ahora)) continue;
        if ((int)$it['ultimo_cliente_ts'] <= $desde) continue;
        $r[] = $it;
    }
    usort($r, function ($a, $b) { return (int)$a['ultimo_cliente_ts'] <=> (int)$b['ultimo_cliente_ts']; });
    return $r;
}

function wabot_aviso_demo_texto($it) {
    return 'Tenés un mensaje de ' . wabot_push_quien($it);
}

/**
 * Manda "Tenés un mensaje de X" por cada demo entregada nueva sin leer, salvo
 * que X sea la última que ya se avisó. $items y $enviar solo los pasan las
 * pruebas; en producción, la lista del panel y el WhatsApp a Pablo.
 */
function wabot_aviso_resumen_correr($ahora = null, $items = null, $enviar = null) {
    $ahora = $ahora ?? time();
    if ($enviar === null) {
        if (!WABOT_AVISO_MENSAJES_ACTIVO) return ['enviado' => false, 'motivo' => 'apagado_16nov'];
        if (!wabot_aviso_whatsapp_activo()) return ['enviado' => false, 'motivo' => 'apagado'];
        $enviar = function ($texto) {
            return wabot_aviso_whatsapp_enviar('Mensaje de demo', $texto, ['solo_texto' => true, 'tel' => '-']);
        };
    }
    $estado = wabot_aviso_estado();
    $nuevos = wabot_aviso_demo_nuevos($items ?? wabot_lista_items(), $ahora, (int)($estado['resumen_hasta'] ?? 0));
    if (!$nuevos) return ['enviado' => false, 'motivo' => 'nada_nuevo'];
    $ultimaClave = (string)($estado['demo_ultima_clave'] ?? '');
    $hasta = (int)($estado['resumen_hasta'] ?? 0);
    $mandados = [];
    foreach ($nuevos as $it) {
        $clave = (string)($it['conversation_key'] ?? $it['tel'] ?? '');
        if ($clave !== $ultimaClave) {
            if (!$enviar(wabot_aviso_demo_texto($it))) break;   // lo que no salió lo levanta la próxima vuelta
            $mandados[] = $clave;
            $ultimaClave = $clave;
        }
        $hasta = max($hasta, (int)$it['ultimo_cliente_ts']);
    }
    // Releído: el envío pisa el estado (ultimo_aviso_*) y Pablo pudo escribir mientras tanto.
    $estado = wabot_aviso_estado();
    $estado['resumen_hasta'] = $hasta;
    $estado['demo_ultima_clave'] = $ultimaClave;
    if ($mandados) $estado['resumen_ts'] = $ahora;
    wabot_aviso_estado_guardar($estado);
    if (!$mandados) return ['enviado' => false, 'motivo' => 'misma_persona'];
    wabot_log('aviso_demo', ['claves' => $mandados]);
    return ['enviado' => true, 'claves' => $mandados];
}

/* ── Cuándo avisar ────────────────────────────────────────────────────── */

/**
 * ¿Esta conversación quedó con un mensaje del cliente sin contestar? Se mira el
 * estado FINAL del turno, así que cubre de una todos los caminos donde el bot
 * no habla: apagado global o del chat, pausa por respuesta humana, derivado,
 * el bot que eligió callarse, un archivo que no pudo leer, o una respuesta que
 * Meta rechazó. Si el bot contestó, el último mensaje es suyo y no suena.
 *
 * Archivado no suena (Pablo lo sacó de la vista a mano; si el cliente escribe
 * se desarchiva solo, ver wabot_conv_transcript). "Ya le contesté" marcado
 * desde el panel tampoco, mientras el chat no se mueva.
 */
function wabot_push_debe_avisar($cv) {
    if (!is_array($cv) || empty($cv['transcript'])) return false;
    if (wabot_conv_grupo($cv) === 'archivado') return false;
    if (wabot_conv_contestada($cv)) return false;
    // Datos de la demo que atiende el bot (11-nov): no es algo para contestar.
    if (function_exists('wabot_conv_bot_con_datos_demo') && wabot_conv_bot_con_datos_demo($cv)) return false;
    $lineas = (array)$cv['transcript'];
    $ult = end($lineas);
    return is_array($ult) && ($ult['q'] ?? '') === 'cliente';
}

/** Cómo se llama en la notificación: agenda, negocio, nombre o el número. */
function wabot_push_quien($cv) {
    foreach (['nombre_agenda', 'nombre_negocio', 'nombre'] as $campo) {
        $v = trim((string)($cv[$campo] ?? ''));
        if ($v !== '') return $v;
    }
    return (($cv['canal'] ?? '') === 'instagram' ? 'Instagram · ' : '+')
         . (string)($cv['channel_user_id'] ?? $cv['tel'] ?? '');
}

/**
 * Avisa si esta conversación quedó esperando a Pablo. Se llama cuando el
 * webhook terminó su turno, con lo que quedó guardado en disco.
 *
 * No hay espaciado entre avisos: una ráfaga que entra junta la procesa un solo
 * webhook (el que tiene el candado), así que ya llega como UNA notificación;
 * un mensaje que llega más tarde es otro aviso, que es lo que pidió Pablo.
 */
function wabot_push_avisar_si_corresponde($cv) {
    if (!wabot_aviso_configurado() || !wabot_push_debe_avisar($cv)) return false;

    // Todos los mensajes del cliente desde lo último que se le contestó.
    $pendientes = [];
    foreach (array_reverse(wabot_transcript_citas((array)$cv['transcript'])) as $linea) {
        if (($linea['q'] ?? '') !== 'cliente') break;
        // Se respetan los renglones que escribió el cliente; solo se limpian
        // los espacios de más y las líneas en blanco repetidas.
        $t = preg_replace(['/[ \t]+/u', '/\s*\n\s*\n\s*/u'], [' ', "\n"], (string)($linea['t'] ?? ''));
        $t = trim($t);
        /* Si respondió citando un mensaje, va arriba lo citado: un "Este" o un
         * "Sí" suelto no se entiende sin saber a qué contesta. */
        $citado = trim(preg_replace('/\s+/u', ' ', (string)($linea['cita_t'] ?? '')));
        if ($t !== '' && $citado !== '') {
            $t = '↩ «' . (mb_strlen($citado) > 90 ? mb_substr($citado, 0, 89) . '…' : $citado) . "»\n" . $t;
        }
        if ($t !== '') array_unshift($pendientes, $t);
    }
    /* Pablo, 24-sep: "que se vean como los de WhatsApp, que no diga '2
     * mensajes' porque no los puedo leer". Un renglón por mensaje y enteros:
     * Android expande la notificación y los muestra todos. El único tope es el
     * de FCM (4 KB por mensaje): si una ráfaga no entra, se cortan los más
     * viejos, nunca el último. */
    $cuerpo = $pendientes ? implode("\n", $pendientes) : 'Te escribió y espera respuesta.';
    if (mb_strlen($cuerpo) > 1500) $cuerpo = '…' . mb_substr($cuerpo, -1499);

    $titulo = wabot_push_quien($cv);
    // Quiere pagar, eligió un plan o se está impacientando: que se note (16-oct).
    $urgencia = wabot_push_urgencia($cv);
    if ($urgencia !== '') $titulo = '⚠ ' . $titulo . ' · ' . $urgencia;
    $clave  = (string)($cv['conversation_key'] ?? $cv['tel'] ?? '');

    $ok = wabot_push_enviar($titulo, $cuerpo, [
        'tipo' => 'mensaje',
        'tel'  => $clave,
        'link' => 'https://www.gokywebs.com/wabot/admin.php?tab=conversaciones&ver=' . rawurlencode($clave),
    ]);
    if ($ok > 0) wabot_log('push', ['tel' => $clave, 'dispositivos' => $ok]);
    return $ok > 0;
}

/* ── Lo que sigue esperando (Pablo, 16-oct) ───────────────────────────────
 *
 * La auditoría de chats del 27-sep al 16-oct encontró charlas que el bot le
 * pasó a Pablo y nadie contestó: Ainara (comparar landing con catálogo),
 * Martín (SEO) y Javier, que aceptó el plan anual y después escribió "Si no me
 * contestan los descarto". El push del primer mensaje se pierde entre los
 * demás, así que:
 *   - el push inmediato sale marcado ⚠ cuando quiere pagar, eligió un plan o
 *     se impacienta (wabot_push_urgencia);
 *   - el cron (seguimiento.php) vuelve a avisar lo que sigue sin respuesta a
 *     las 2 h (1 h si es urgente), de 9 a 22, en UNA notificación con todas.
 * Una vez por mensaje del cliente: si vuelve a escribir, cuenta de nuevo. Lo
 * re-avisado se guarda aparte (data/push-reaviso.json), sin tocar la charla.
 */

define('WABOT_PUSH_REAVISO', WABOT_DATA . '/push-reaviso.json');

/** Los mensajes del cliente desde lo último que se le contestó, en orden. */
function wabot_push_textos_pendientes($cv) {
    $textos = [];
    foreach (array_reverse((array)($cv['transcript'] ?? [])) as $linea) {
        if (($linea['q'] ?? '') !== 'cliente') break;
        $t = trim(preg_replace('/\s+/u', ' ', (string)($linea['t'] ?? '')));
        if ($t !== '') array_unshift($textos, $t);
    }
    return $textos;
}

/**
 * Por qué esta charla no puede esperar, o ''. Mira la columna del panel, el
 * motivo con el que el bot la pasó y lo que escribió el cliente desde la
 * última respuesta.
 */
function wabot_push_urgencia($cv) {
    $grupo = wabot_conv_grupo($cv);
    if ($grupo === 'pago') return 'avisó que pagó';
    $t = mb_strtolower(implode("\n", wabot_push_textos_pendientes($cv)));
    if (preg_match('/\b(te|les?) (hago|paso|mando|env[ií]o) (el |la )?(pago|transferencia|comprobante|se[nñ]a)\b|\bpas(a|á)me (el |tu )?(link|alias|cbu|cvu)\b|\ba (d[oó]nde|qu[eé] cuenta) (te |les? )?(transfiero|pago|deposito)\b|\b(quiero|queremos) (pagar|contratar|arrancar|avanzar)\b/u', $t)) return 'quiere pagar';
    $motivo = mb_strtolower((string)($cv['comercial_motivo'] ?? ''));
    if (preg_match('/\b(pag\w*|link de pago|transfer\w*|comprobante)\b/u', $motivo)) return 'quiere pagar';
    if (preg_match('/\b(si no (me )?(contestan|responden|contest[aá]s|respond[eé]s)|nadie (me )?(contesta|responde)|sigo esperando|estoy esperando|no me (contestaron|respondieron|contestan|responden)|me (contestan|responden)\?|los descarto|busco (a )?otro|me voy con otro)/u', $t)) return 'se impacienta';
    if ($grupo === 'prospecto') return 'eligió forma de pago';
    if (preg_match('/\b(elijo|me quedo con|vamos con|voy con|prefiero|quiero|dale(,)? (con )?)\s*(el )?(plan )?(anual|mensual)\b/u', $t)) return 'eligió un plan';
    return '';
}

/**
 * ¿Hay que volver a avisar de esta charla? Le toca a Pablo (el mismo SL del
 * panel), el último mensaje es del cliente, hace más de 2 h (1 h si es
 * urgente) y menos de 3 días (lo más viejo ya tiene la ventana de Meta
 * cerrada y vive en el panel), y todavía no se re-avisó por ese mensaje.
 */
function wabot_push_reaviso_corresponde($cv, $estado, $ahora) {
    if (!wabot_push_debe_avisar($cv) || !wabot_conv_es_sl($cv)) return false;
    $ult = (int)wabot_conv_ultimo_ts($cv);
    $espera = $ahora - $ult;
    $clave = (string)($cv['conversation_key'] ?? $cv['tel'] ?? '');
    if ($ult <= 0 || $espera > 3 * 86400 || (int)($estado[$clave] ?? 0) >= $ult) return false;
    return $espera >= (wabot_push_urgencia($cv) !== '' ? 1 : 2) * 3600;
}

/** Cuánto hace que espera, corto: "45 min", "3 h", "2 d". */
function wabot_push_espera_texto($segundos) {
    if ($segundos < 3600) return max(1, (int)floor($segundos / 60)) . ' min';
    if ($segundos < 86400) return (int)floor($segundos / 3600) . ' h';
    return (int)floor($segundos / 86400) . ' d';
}

/**
 * Arma la notificación del re-aviso: una charla → su nombre y lo que escribió;
 * varias → un renglón por charla, las urgentes primero. Devuelve
 * [titulo, cuerpo, datos].
 */
function wabot_push_reaviso_mensaje($items, $ahora) {
    usort($items, function ($a, $b) {
        return [($a['urgencia'] === '') ? 1 : 0, $a['ult']] <=> [($b['urgencia'] === '') ? 1 : 0, $b['ult']];
    });
    $base = 'https://www.gokywebs.com/wabot/admin.php?tab=conversaciones';
    if (count($items) === 1) {
        $i = $items[0];
        $titulo = ($i['urgencia'] !== '' ? '⚠ ' : '⏰ ') . $i['quien'] . ' · te espera hace ' . wabot_push_espera_texto($ahora - $i['ult']);
        $l = [];
        if ($i['urgencia'] !== '') $l[] = ucfirst($i['urgencia']);
        if ($i['motivo'] !== '') $l[] = 'El bot te lo pasó: ' . $i['motivo'];
        $l[] = implode("\n", array_slice($i['textos'], -3)) ?: 'Te escribió y espera respuesta.';
        return [$titulo, mb_substr(implode("\n", $l), 0, 1500), ['tel' => $i['clave'], 'link' => $base . '&ver=' . rawurlencode($i['clave'])]];
    }
    $urgentes = count(array_filter($items, function ($i) { return $i['urgencia'] !== ''; }));
    $titulo = ($urgentes ? '⚠ ' : '⏰ ') . count($items) . ' charlas te esperan' . ($urgentes ? " ($urgentes urgente" . ($urgentes > 1 ? 's' : '') . ')' : '');
    $l = [];
    foreach (array_slice($items, 0, 6) as $i) {
        $ultimo = (string)(end($i['textos']) ?: '');
        $ultimo = mb_strlen($ultimo) > 80 ? mb_substr($ultimo, 0, 79) . '…' : $ultimo;
        $l[] = ($i['urgencia'] !== '' ? '⚠ ' : '') . $i['quien'] . ' (' . wabot_push_espera_texto($ahora - $i['ult']) . ')' . ($ultimo !== '' ? ': ' . $ultimo : '');
    }
    if (count($items) > 6) $l[] = 'y ' . (count($items) - 6) . ' más';
    return [$titulo, implode("\n", $l), ['tel' => 'reaviso', 'link' => $base]];
}

/**
 * La pasada del cron. $convs y $enviar solo los pasan las pruebas (charlas en
 * memoria y un envío falso); en producción lee data/conv y manda por FCM.
 */
function wabot_push_reaviso_correr($ahora = null, $convs = null, $enviar = null) {
    $ahora = $ahora ?? time();
    $res = ['candidatas' => 0, 'enviado' => false];
    $h = wabot_hora_local($ahora);
    if ($h < 9 || $h >= 22) return $res + ['motivo' => 'fuera_de_horario'];
    if ($enviar === null) {
        if (!wabot_aviso_configurado()) return $res + ['motivo' => 'aviso_sin_configurar'];
        $enviar = 'wabot_push_enviar';
    }
    $estado = is_file(WABOT_PUSH_REAVISO) ? (array)json_decode((string)@file_get_contents(WABOT_PUSH_REAVISO), true) : [];
    if ($convs === null) {
        $convs = [];
        foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
            $clave = basename($f, '.json');
            if (stripos($clave, 'TEST') !== false) continue;
            $convs[] = wabot_conv_load($clave);
        }
    }
    $items = [];
    foreach ($convs as $cv) {
        if (!wabot_push_reaviso_corresponde($cv, $estado, $ahora)) continue;
        $items[] = [
            'clave' => (string)($cv['conversation_key'] ?? $cv['tel'] ?? ''),
            'quien' => wabot_push_quien($cv),
            'ult' => (int)wabot_conv_ultimo_ts($cv),
            'urgencia' => wabot_push_urgencia($cv),
            'motivo' => trim((string)($cv['comercial_motivo'] ?? '')),
            'textos' => wabot_push_textos_pendientes($cv),
        ];
    }
    $res['candidatas'] = count($items);
    if (!$items) return $res;

    [$titulo, $cuerpo, $datos] = wabot_push_reaviso_mensaje($items, $ahora);
    $n = (int)$enviar($titulo, $cuerpo, $datos);
    if ($n <= 0) return $res + ['motivo' => 'sin_dispositivos'];
    foreach ($items as $i) $estado[$i['clave']] = $ahora;
    // Lo de más de una semana ya no puede volver a entrar (tope de 3 días).
    $estado = array_filter($estado, function ($ts) use ($ahora) { return (int)$ts > $ahora - 7 * 86400; });
    if (!wabot_json_guardar_atomico(WABOT_PUSH_REAVISO, $estado)) wabot_log('error', ['donde' => 'push_reaviso_guardar']);
    wabot_log('push_reaviso', ['charlas' => array_column($items, 'clave'), 'dispositivos' => $n]);
    $res['enviado'] = true;
    $res['detalle'] = array_column($items, 'clave');
    return $res;
}

/* ── Resumen diario de los chats sin responder (9-nov) ─────────────────────
 *
 * Pablo: «¿se puede agregar algo que cada 20 hs me diga si hay chats que
 * quedaron pendientes? quizás los abro y después no me doy cuenta». A las
 * 20 h (aviso_pendientes_hora, pestaña Estado) le llega a su WhatsApp la
 * lista de lo que le toca y sigue sin respuesta: el mismo SL del panel
 * (wabot_conv_es_sl), que NO mira si abrió el chat, solo si alguien le
 * contestó al cliente. Renglón por renglón lo de los últimos 3 días (los
 * urgentes primero, hasta 8), lo más viejo como número (ya tiene la ventana
 * de Meta cerrada y vive en el panel). Una vez por día; sin pendientes
 * recientes no manda nada. El push de cada 2 h (wabot_push_reaviso_correr)
 * sigue igual: este es el repaso del final del día, a su WhatsApp.
 *
 * Fuera de su ventana de 24 h con el bot sale con la plantilla aviso_pablo
 * (wabot_aviso_whatsapp_enviar): sin ella aprobada y activa, a las 20 h casi
 * nunca llegaría (visto el 9-nov: 32 avisos sin salir en una tarde).
 */
const WABOT_AVISO_PENDIENTES_DIAS = 3;
const WABOT_AVISO_PENDIENTES_RENGLONES = 8;
const WABOT_AVISO_PENDIENTES_HORA_DEFAULT = 20;

function wabot_aviso_pendientes_archivo() {
    return (string)($GLOBALS['WABOT_TEST_AVISO_PENDIENTES_ARCHIVO'] ?? (WABOT_DATA . '/aviso-pendientes.json'));
}

function wabot_aviso_pendientes_activo($cfg = null) {
    $cfg = $cfg ?? wabot_config_load();
    return !empty($cfg['aviso_pendientes_activo']) && wabot_aviso_whatsapp_activo($cfg);
}

/** A qué hora de Argentina sale (0-23); fuera de rango, las 20. */
function wabot_aviso_pendientes_hora($cfg = null) {
    $cfg = $cfg ?? wabot_config_load();
    $h = (int)($cfg['aviso_pendientes_hora'] ?? WABOT_AVISO_PENDIENTES_HORA_DEFAULT);
    return ($h >= 0 && $h <= 23) ? $h : WABOT_AVISO_PENDIENTES_HORA_DEFAULT;
}

/**
 * Lo que le toca a Pablo y sigue sin respuesta, partido en dos:
 * ['recientes' => [...], 'viejas' => n]. Recientes = el cliente escribió hace
 * menos de WABOT_AVISO_PENDIENTES_DIAS; cada una con quién, cuándo, urgencia,
 * sus mensajes sin contestar y si Pablo ya la abrió. Urgentes primero y,
 * dentro de cada grupo, de la más nueva a la que más espera: a las 20 h lo
 * de hoy todavía se contesta como texto (ventana de Meta abierta); lo de
 * hace dos días ya necesita plantilla y suele ser un «gracias, lo miro».
 */
function wabot_aviso_pendientes_items($convs, $ahora) {
    $recientes = [];
    $viejas = 0;
    foreach ($convs as $cv) {
        if (!is_array($cv)) continue;
        $clave = (string)($cv['conversation_key'] ?? $cv['tel'] ?? '');
        if ($clave === '' || stripos($clave, 'TEST') !== false) continue;
        if (!wabot_conv_es_sl($cv)) continue;
        $ult = (int)wabot_conv_ultimo_ts($cv);
        if ($ult <= 0) continue;
        if ($ahora - $ult > WABOT_AVISO_PENDIENTES_DIAS * 86400) { $viejas++; continue; }
        $recientes[] = [
            'clave'    => $clave,
            'quien'    => wabot_push_quien($cv),
            'ult'      => $ult,
            'urgencia' => wabot_push_urgencia($cv),
            'textos'   => wabot_push_textos_pendientes($cv),
            'abierta'  => (int)($cv['panel_visto_ts'] ?? 0) >= $ult,
        ];
    }
    usort($recientes, function ($a, $b) {
        return [($a['urgencia'] === '') ? 1 : 0, $b['ult']] <=> [($b['urgencia'] === '') ? 1 : 0, $a['ult']];
    });
    return ['recientes' => $recientes, 'viejas' => $viejas];
}

/** El mensaje: [titulo, cuerpo]. El título es el primer renglón (y {quien} en la plantilla). */
function wabot_aviso_pendientes_texto($items, $ahora) {
    $rec = $items['recientes'];
    $n = count($rec);
    $abiertas = count(array_filter($rec, function ($i) { return !empty($i['abierta']); }));
    $titulo = 'Chats sin responder: ' . $n . ($abiertas > 0 ? " ($abiertas ya " . ($abiertas === 1 ? 'abierto' : 'abiertos') . ')' : '');
    $l = [];
    foreach (array_slice($rec, 0, WABOT_AVISO_PENDIENTES_RENGLONES) as $i) {
        $ultimo = trim((string)(end($i['textos']) ?: ''));
        if (mb_strlen($ultimo) > 80) $ultimo = mb_substr($ultimo, 0, 79) . '…';
        $l[] = ($i['urgencia'] !== '' ? '⚠ ' : '• ') . $i['quien'] . ' (hace ' . wabot_push_espera_texto($ahora - $i['ult']) . ')'
             . ($ultimo !== '' ? ': ' . $ultimo : '');
    }
    if ($n > WABOT_AVISO_PENDIENTES_RENGLONES) $l[] = 'y ' . ($n - WABOT_AVISO_PENDIENTES_RENGLONES) . ' más';
    if ((int)$items['viejas'] > 0) $l[] = 'De más de ' . WABOT_AVISO_PENDIENTES_DIAS . ' días: ' . (int)$items['viejas'] . '.';
    return [$titulo, implode("\n", $l)];
}

/**
 * La pasada del cron (seguimiento.php, cada 30 min): a la hora elegida y una
 * vez por día. Si el envío falla (Meta, plantilla todavía sin aprobar) no se
 * anota el día y la vuelta siguiente lo reintenta mientras siga siendo esa
 * hora. $convs, $enviar y $cfg solo los pasan las pruebas.
 */
function wabot_aviso_pendientes_correr($ahora = null, $convs = null, $enviar = null, $cfg = null) {
    $ahora = $ahora ?? time();
    $cfg = $cfg ?? wabot_config_load();
    $res = ['enviado' => false];
    if ($enviar === null && !wabot_aviso_pendientes_activo($cfg)) return $res + ['motivo' => 'apagado'];
    if ($enviar === null && !WABOT_AVISO_MENSAJES_ACTIVO) return $res + ['motivo' => 'apagado_16nov'];
    if (wabot_hora_local($ahora) !== wabot_aviso_pendientes_hora($cfg)) return $res + ['motivo' => 'no_es_la_hora'];
    $dia = gmdate('Y-m-d', $ahora - 3 * 3600);
    $archivo = wabot_aviso_pendientes_archivo();
    $estado = is_file($archivo) ? (array)json_decode((string)@file_get_contents($archivo), true) : [];
    if ((string)($estado['ultimo_dia'] ?? '') === $dia) return $res + ['motivo' => 'ya_mandado_hoy'];
    if ($convs === null) {
        $convs = [];
        foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
            $clave = basename($f, '.json');
            if (stripos($clave, 'TEST') !== false) continue;
            $convs[] = wabot_conv_load($clave);
        }
    }
    $items = wabot_aviso_pendientes_items($convs, $ahora);
    $res['recientes'] = count($items['recientes']);
    $res['viejas'] = $items['viejas'];
    if (!$items['recientes']) return $res + ['motivo' => 'sin_pendientes'];
    [$titulo, $cuerpo] = wabot_aviso_pendientes_texto($items, $ahora);
    if ($enviar === null) {
        $enviar = function ($t, $c) use ($cfg) {
            return wabot_aviso_whatsapp_enviar($t, $c, ['tel' => '-', 'link' => 'https://www.gokywebs.com/wabot/admin.php?tab=conversaciones'], $cfg);
        };
    }
    if (!$enviar($titulo, $cuerpo)) return $res + ['motivo' => 'no_salio'];
    @file_put_contents($archivo, json_encode(['ultimo_dia' => $dia, 'ts' => $ahora, 'recientes' => count($items['recientes']), 'viejas' => $items['viejas']]), LOCK_EX);
    wabot_log('aviso_pendientes', ['recientes' => array_column($items['recientes'], 'clave'), 'viejas' => $items['viejas']]);
    $res['enviado'] = true;
    $res['detalle'] = array_column($items['recientes'], 'clave');
    return $res;
}
