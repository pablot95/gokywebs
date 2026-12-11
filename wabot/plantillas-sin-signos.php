<?php
/**
 * Las plantillas aprobadas que tenían «¿» / «¡» (10-dic; tres más el 11-dic).
 *
 * Pablo: nunca «¿» ni «¡» en los textos para clientes. aviso_pago_48h (pago_pendiente_semana_datos:
 * «¿cómo estás?» y «¡Gracias!») y suscripcion_cancelada (suscripcion_baja_consulta: «¿Querés seguir…»).
 * El 11-dic (Pablo), también el «¡Gracias!» de renovacion_por_fuera, recordatorio_pago_pendiente (con su
 * botón de pago) y pago_recibido.
 * Una plantilla de Meta no se edita: van nuevas, *_v2, con el mismo texto sin los signos
 * (textos.php). Hasta que Meta las apruebe siguen las de antes (lib.php, WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS).
 *
 *   php wabot/plantillas-sin-signos.php ver      lo que se le mandaría a Meta, sin mandar nada
 *   php wabot/plantillas-sin-signos.php crear    las crea en Meta (las que ya existen dan error y siguen)
 *   php wabot/plantillas-sin-signos.php estado   estado de cada una; las aprobadas pasan a usarse
 *                                                (marca data/migrated/sin-signos-aprobadas.json)
 *
 * El cron (seguimiento.php) hace lo mismo que `estado` cada media hora hasta que estén todas
 * (wabot_sin_signos_chequear) y le avisa a Pablo. Cada una pasa sola apenas Meta la aprueba.
 */
$sinSignosCli = PHP_SAPI === 'cli' && realpath((string)($argv[0] ?? '')) === __FILE__;
if (PHP_SAPI !== 'cli' && realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/textos.php';
require_once __DIR__ . '/plantillas-cobro-datos.php';   // cobro_datos_meta: el mismo pedido a la Graph API

// Clave en el bot => valores de ejemplo para Meta, por campo.
const SIN_SIGNOS_EJEMPLOS = [
    'aviso_pago_48h'        => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
    'suscripcion_cancelada' => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'fecha' => '15/12/2026'],
    'renovacion_por_fuera'  => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
    'recordatorio_pago_pendiente' => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000', 'fecha' => '15/12/2026', 'pago' => '25000-AB'],
    'pago_recibido'         => ['nombre' => 'Juan', 'monto' => '$25.000', 'negocio' => 'Panadería Sol', 'fecha' => '15/01/2027'],
];
const SIN_SIGNOS_MARCA = WABOT_DATA . '/migrated/sin-signos-aprobadas.json';

/** Lo que se le pide a Meta para una: nombre, idioma, categoría, el cuerpo con {campo} → {{n}} y el ejemplo, y el botón de URL si lo tiene. */
function wabot_sin_signos_pedido($clave) {
    $p = wabot_textos_default()['plantillas'][$clave];
    $texto = str_replace("\r\n", "\n", (string)$p['texto']);   // textos.php tiene fin de línea CRLF
    $valores = [];
    foreach (array_values((array)$p['params']) as $i => $campo) {
        $texto = str_replace('{' . $campo . '}', '{{' . ($i + 1) . '}}', $texto);
        $valores[] = SIN_SIGNOS_EJEMPLOS[$clave][$campo];
    }
    $componentes = [['type' => 'BODY', 'text' => $texto, 'example' => ['body_text' => [$valores]]]];
    // El mismo botón que la de antes (plantillas-recordatorio-pago.php: wabot_rec_pago_componentes).
    if (trim((string)($p['boton_url'] ?? '')) !== '') {
        $componentes[] = ['type' => 'BUTTONS', 'buttons' => [[
            'type' => 'URL', 'text' => (string)$p['boton_texto'], 'url' => (string)$p['boton_url'],
            'example' => [str_replace('{{1}}', SIN_SIGNOS_EJEMPLOS[$clave]['pago'], (string)$p['boton_url'])],
        ]]];
    }
    return ['name' => $p['nombre'], 'language' => $p['idioma'], 'category' => $p['categoria'], 'components' => $componentes];
}

/**
 * Estado de cada una en Meta. Las aprobadas se suman a la marca (clave => categoría que les dio Meta)
 * y desde ahí wabot_config_load las usa. ['aprobadas', 'estados', 'nuevas' => claves recién aprobadas]
 */
function wabot_sin_signos_estado() {
    $waba = wabot_waba_id();
    $def = wabot_textos_default()['plantillas'];
    $marca = json_decode((string)@file_get_contents(SIN_SIGNOS_MARCA), true);
    if (!is_array($marca)) $marca = [];
    $estados = []; $nuevas = [];
    foreach (array_keys(SIN_SIGNOS_EJEMPLOS) as $clave) {
        $p = $def[$clave];
        [$code, $res] = cobro_datos_meta('GET', "$waba/message_templates?name=" . $p['nombre'] . '&fields=name,id,status,category,rejected_reason,language');
        $estados[$clave] = $code === 200 ? 'sin_crear' : "HTTP $code";
        foreach ((array)($res['data'] ?? []) as $t) {
            if (($t['name'] ?? '') !== $p['nombre'] || ($t['language'] ?? '') !== $p['idioma']) continue;
            $estados[$clave] = (string)($t['status'] ?? '') . (($t['rejected_reason'] ?? 'NONE') !== 'NONE' ? ' (' . $t['rejected_reason'] . ')' : '');
            if (($t['status'] ?? '') === 'APPROVED' && !isset($marca[$clave])) {
                $marca[$clave] = (string)$t['category'];
                $nuevas[] = $clave;
            }
        }
    }
    if ($nuevas) {
        @mkdir(dirname(SIN_SIGNOS_MARCA), 0775, true);
        file_put_contents(SIN_SIGNOS_MARCA, json_encode($marca, JSON_UNESCAPED_UNICODE) . "\n");
    }
    return ['aprobadas' => $marca, 'estados' => $estados, 'nuevas' => $nuevas];
}

/** Para el cron: nada si ya están todas; si no, pregunta a Meta y, al aprobarse alguna, le avisa a Pablo. */
function wabot_sin_signos_chequear() {
    $marca = json_decode((string)@file_get_contents(SIN_SIGNOS_MARCA), true);
    if ((is_array($marca) && count(array_intersect_key($marca, SIN_SIGNOS_EJEMPLOS)) === count(SIN_SIGNOS_EJEMPLOS)) || wabot_waba_id() === '') return null;
    $r = wabot_sin_signos_estado();
    if ($r['nuevas'] && function_exists('wabot_aviso_whatsapp_enviar')) {
        $que = ['aviso_pago_48h' => 'el aviso de pago pendiente (una semana)', 'suscripcion_cancelada' => 'la consulta por la suscripción dada de baja',
                'renovacion_por_fuera' => 'el aviso de renovación por transferencia', 'recordatorio_pago_pendiente' => 'el recordatorio de pago con link',
                'pago_recibido' => 'el aviso de pago recibido'];
        wabot_aviso_whatsapp_enviar('✅ Plantillas sin «¿» aprobadas',
            'Desde ahora ' . implode(' y ', array_map(fn($c) => $que[$c] ?? $c, $r['nuevas'])) . (count($r['nuevas']) > 1 ? ' salen' : ' sale') . ' sin los signos de apertura.');
    }
    return $r['estados'];
}

if (!$sinSignosCli) return;

$modo = $argv[1] ?? 'estado';
if ($modo === 'ver') {
    foreach (array_keys(SIN_SIGNOS_EJEMPLOS) as $clave) echo json_encode(wabot_sin_signos_pedido($clave), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit(0);
}
$waba = wabot_waba_id();
if ($waba === '') { echo "Sin WABA id\n"; exit(1); }
if ($modo === 'crear') {
    foreach (array_keys(SIN_SIGNOS_EJEMPLOS) as $clave) {
        $pedido = wabot_sin_signos_pedido($clave);
        [$code, $res] = cobro_datos_meta('POST', "$waba/message_templates", $pedido);
        echo "$clave ({$pedido['name']}): HTTP $code ", json_encode($res, JSON_UNESCAPED_UNICODE), "\n";
    }
    exit(0);
}
$r = wabot_sin_signos_estado();
foreach ($r['estados'] as $clave => $estado) echo "$clave: $estado", isset($r['aprobadas'][$clave]) ? ' · ' . $r['aprobadas'][$clave] : '', "\n";
echo count($r['aprobadas']) . ' de ' . count(SIN_SIGNOS_EJEMPLOS) . " aprobadas: las aprobadas ya salen sin los signos\n";
