<?php
/**
 * wabot/seguimiento.php — automatismos por cron:
 *   - la confirmación del formulario, a los 5 minutos de que lo completa;
 *   - la "última llamada" antes de que cierre la ventana de Meta;
 *   - seguimiento_demo_72h, a las 18 h tras 72 h sin respuesta;
 *   - seguimiento_interesado, a las 18 h tras 4 días sin mensajes;
 *   - la presentación automática de la demo: 18 h o 14 h del día siguiente (presentar.php, 18-oct);
 *   - el aviso de renovación del día del cobro a los que pagan por afuera (renovacion.php, 25-oct);
 *   - el aviso al suscriptor de MP el día siguiente al primer cobro rechazado (cobros-rechazados.php, 12-nov);
 *   - el monitoreo de las webs en mantenimiento, el aviso de caída resuelta y el
 *     resumen mensual de cada web (webs.php, 29-oct);
 *   - el re-aviso a Pablo (push) de las charlas que le tocan y siguen sin respuesta.
 *   - los pagos que entraron en Mercado Pago, atados a su chat y confirmados (pagos.php, 1-nov);
 *   - el recordatorio al cliente que pagó y dejó a medias los datos para la web (onboarding.php, 1-nov).
 *
 * Desde el hosting, cada 5-30 minutos (zona horaria argentina para las plantillas):
 *   php /home/USUARIO/public_html/wabot/seguimiento.php
 * o por URL, con el verify token como clave:
 *   https://gokywebs.com/wabot/seguimiento.php?clave=VERIFY_TOKEN
 *
 * Correrlo de más no duplica los envíos: cada conversación registra su intento.
 */

// engine.php, no lib.php: los textos de los crons también pasan por el punto
// único de salida (wabot_salida_emisor_texto), que vive en engine. Con solo
// lib.php cargado la función no existe y el cron moría con un fatal.
require_once __DIR__ . '/engine.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/presentar.php';
require_once __DIR__ . '/renovacion.php';
require_once __DIR__ . '/cobros-rechazados.php';
require_once __DIR__ . '/webs.php';
require_once __DIR__ . '/pagos.php';
require_once __DIR__ . '/onboarding.php';
require_once __DIR__ . '/clientes.php';

if (php_sapi_name() !== 'cli') {
    $auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? '');
    $bearer = preg_match('/^Bearer\s+(.+)$/i', $auth, $m) ? trim($m[1]) : '';
    // Query queda por compatibilidad, pero para nuevos cron HTTP se recomienda
    // Authorization: Bearer para no dejar la clave en logs e historial.
    $clave = $bearer !== '' ? $bearer : (string)($_GET['clave'] ?? '');
    if ($clave === '' || !hash_equals(WABOT_VERIFY_TOKEN, $clave)) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: application/json; charset=utf-8');
}

// Renovaciones, reportes y avisos comparten registros por corrida. Otra invocación espera al siguiente cron.
$lockSeguimiento = wabot_lock_tomar('cronSeguimiento');
if (!$lockSeguimiento) {
    echo json_encode(['ocupado' => true]);
    return;
}
register_shutdown_function('wabot_lock_soltar', $lockSeguimiento);

// 2-dic: hasta que Meta apruebe las plantillas de cobro con Alias / CVU / Nombre, se pregunta cada
// media hora; con las cuatro aprobadas, esta misma pasada ya las usa (plantillas-cobro-datos.php).
try {
    require_once __DIR__ . '/plantillas-cobro-datos.php';
    wabot_cobro_datos_chequear();
} catch (\Throwable $e) { wabot_log('error', ['donde' => 'seguimiento_cobro_datos', 'msg' => mb_substr($e->getMessage(), 0, 200)]); }
// 6-dic: lo mismo con los recordatorios de pago con link (2 días antes y 2 días después del cobro):
// al aprobarlos Meta se prenden solos (plantillas-recordatorio-pago.php).
try {
    require_once __DIR__ . '/plantillas-recordatorio-pago.php';
    wabot_recordatorios_pago_chequear();
} catch (\Throwable $e) { wabot_log('error', ['donde' => 'seguimiento_recordatorios_pago', 'msg' => mb_substr($e->getMessage(), 0, 200)]); }
// 9-dic: el aviso de «mañana se da de baja el servicio», igual: al aprobarlo Meta se prende solo (plantillas-aviso-baja.php).
try {
    require_once __DIR__ . '/plantillas-aviso-baja.php';
    wabot_aviso_baja_manana_chequear();
} catch (\Throwable $e) { wabot_log('error', ['donde' => 'seguimiento_aviso_baja_manana', 'msg' => mb_substr($e->getMessage(), 0, 200)]); }
// 10-dic: las dos que tenían «¿» / «¡» (aviso_pago_48h, suscripcion_cancelada): al aprobar Meta las *_v2, pasan solas (plantillas-sin-signos.php).
try {
    require_once __DIR__ . '/plantillas-sin-signos.php';
    wabot_sin_signos_chequear();
} catch (\Throwable $e) { wabot_log('error', ['donde' => 'seguimiento_sin_signos', 'msg' => mb_substr($e->getMessage(), 0, 200)]); }
$cfg = wabot_config_load();
// En este orden: el recordatorio del formulario (más temprano en la charla),
// la última llamada y las plantillas. Cada uno respeta wabot_auto_reciente(),
// así que en la misma pasada nunca salen dos al mismo cliente.
/* Cada paso por separado (auditoría del 10-nov): una excepción en uno cortaba todos los que
 * venían después en esa pasada (renovaciones, webs, re-avisos, pendientes). */
$paso = function ($nombre, callable $f) {
    try {
        return $f();
    } catch (\Throwable $e) {
        wabot_log('error', ['donde' => 'seguimiento_' . $nombre, 'msg' => mb_substr($e->getMessage(), 0, 200)]);
        return ['error' => mb_substr($e->getMessage(), 0, 200)];
    }
};
$confirmacion = $paso('form_confirmacion', function () use ($cfg) { return wabot_form_confirmacion_correr($cfg); });
$recordatorio = $paso('form_recordatorio', function () use ($cfg) { return wabot_form_recordatorio_correr($cfg); });
$ofertaEntrega = $paso('oferta_entrega', function () use ($cfg) { return wabot_oferta_entrega_seguimiento_correr($cfg); });
$ultima = $paso('ultima_llamada', function () use ($cfg) { return wabot_ultima_llamada_correr($cfg); });
$plantillas = $paso('plantillas', function () use ($cfg) { return wabot_plantillas_auto_correr($cfg); });
// La demo de los bocetos de antes de las 15 h sale a las 18 h; la de los de después, al otro día a las 14 h (18-oct).
$presentarAuto = $paso('presentar_auto', function () use ($cfg) { return wabot_presentar_auto_correr($cfg); });
// El día del cobro de los que pagan por afuera, el aviso a Pablo por WhatsApp con los datos (16-nov; antes, plantilla al cliente).
$renovacion = $paso('renovacion', function () use ($cfg) { return wabot_renovacion_correr($cfg); });
// Cobro rechazado o suscripción cancelada/pausada en Mercado Pago: aviso a Pablo por WhatsApp (16-nov; antes, plantilla al cliente).
$cobroRechazado = $paso('cobro_rechazado', function () use ($cfg) { return wabot_cobro_rech_correr($cfg); });
// Las webs en mantenimiento: ¿responden? Avisa las caídas resueltas y, desde el día 1, el resumen del mes (29-oct).
$webs = $paso('webs', function () use ($cfg) { return wabot_webs_correr($cfg); });
// Los pagos que entraron en Mercado Pago: atados al chat y confirmados, o a la lista de sin asignar (pagos.php, 1-nov).
$pagos = $paso('pagos', function () use ($cfg) { return wabot_pagos_correr($cfg); });
// Al que pagó y se cortó en el medio de los datos para la web, el recordatorio a las 24 h (onboarding.php).
$onboarding = $paso('onboarding', function () use ($cfg) { return wabot_onboarding_recordatorio_correr($cfg); });
// Los clientes del admin cruzados con sus chats (clientes.php): la vista Clientes de Conversaciones los lee de esta caché.
// Cada 3 h y no en cada corrida (13-nov): leer clientes + mantenimiento cada media hora gastaba la
// cuota de Firestore. Abrir la vista Clientes la sigue refrescando a los 10 min.
try { if (@filemtime(wabot_clientes_cache_archivo()) < time() - 3 * 3600) wabot_clientes_datos(); } catch (\Throwable $e) { wabot_log('error', ['donde' => 'clientes_cron', 'msg' => mb_substr($e->getMessage(), 0, 200)]); }
// Re-aviso de lo que sigue esperando: va por push, apagado desde el 16-nov (WABOT_PUSH_ACTIVO en push.php).
$reaviso = $paso('push_reaviso', function () { return wabot_push_reaviso_correr(); });
// «Tenés un mensaje de X» y el resumen de las 20 h: apagados desde el 16-nov (WABOT_AVISO_MENSAJES_ACTIVO).
try { $resumen = wabot_aviso_resumen_correr(); } catch (\Throwable $e) { $resumen = ['error' => mb_substr($e->getMessage(), 0, 200)]; }
// El resumen diario de los chats sin responder a su WhatsApp, a la hora elegida en Estado (9-nov).
try { $pendientes = wabot_aviso_pendientes_correr(); } catch (\Throwable $e) { $pendientes = ['error' => mb_substr($e->getMessage(), 0, 200)]; }
// Los datos de la demo por el chat: al que lleva unos minutos sin escribir se le arma la ficha (10-nov). También corre cada 5 min en cron-prospectos-chatgpt.php.
try { $datosDemo = wabot_datos_demo_espera_correr($cfg); } catch (\Throwable $e) { $datosDemo = ['error' => mb_substr($e->getMessage(), 0, 200)]; }
// Los mensajes que quedaron varados en la cola pasan a la charla y quedan pendientes (10-nov). También corre cada 5 min.
$colaBarrida = $paso('cola', function () { return wabot_cola_barrer(); });

echo json_encode([
    'ultima_llamada' => isset($ultima['error']) ? $ultima : [
        'revisadas' => $ultima['revisadas'] ?? 0,
        'enviados'  => $ultima['enviados'] ?? 0,
        'detalle'   => $ultima['detalle'] ?? [],
    ],
    'plantillas' => $plantillas,
    'form_confirmacion' => $confirmacion,
    'form_recordatorio' => $recordatorio,
    'oferta_entrega' => $ofertaEntrega,
    'presentar_auto' => $presentarAuto,
    'renovacion' => $renovacion,
    'cobro_rechazado' => $cobroRechazado,
    'webs' => $webs,
    'push_reaviso' => $reaviso,
    'aviso_resumen' => $resumen,
    'aviso_pendientes' => $pendientes,
    'datos_demo_espera' => $datosDemo,
    'cola' => $colaBarrida,
    'pagos' => $pagos,
    'onboarding' => $onboarding,
], JSON_UNESCAPED_UNICODE) . "\n";
