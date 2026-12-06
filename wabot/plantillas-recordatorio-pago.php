<?php
/**
 * Recordatorios de pago con link de Mercado Pago (6-dic).
 *
 * El análisis de bajas del 6-dic mostró que los clientes que pagan por transferencia se caen en la
 * cuota 2. No dicen que sea caro: se olvidan, o contestan «ya te transfiero» y después no pagan.
 * Pablo dijo «Sí, cambialo» al aviso 2 días antes con el link de pago y al recordatorio a los
 * 2 días si no pagó. Las dos plantillas (textos.php) llevan un botón de URL:
 * www.gokywebs.com/pago/?p=<monto>-<código de la charla>.
 *
 *   php wabot/plantillas-recordatorio-pago.php crear    las crea en Meta (si ya existen, da error y sigue)
 *   php wabot/plantillas-recordatorio-pago.php estado   el estado de cada una en Meta. Con las dos
 *                                                       aprobadas las prende (bot-config.json) y deja la marca.
 *
 * El cron (seguimiento.php) hace lo mismo que `estado` cada media hora hasta que las dos estén
 * aprobadas (wabot_recordatorios_pago_chequear) y le avisa a Pablo. Después se apagan y prenden
 * desde Ajustes → Plantillas, como las otras.
 */
$recPagoCli = PHP_SAPI === 'cli' && realpath((string)($argv[0] ?? '')) === __FILE__;
if (PHP_SAPI !== 'cli' && realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/textos.php';
require_once __DIR__ . '/plantillas-cobro-datos.php';   // cobro_datos_meta: el mismo pedido a la Graph API

// Clave en el bot => valores de ejemplo para Meta, en el orden de 'params' (y 'pago' para el botón).
const REC_PAGO_EJEMPLOS = [
    'recordatorio_pago_previo'    => ['nombre' => 'Juan', 'fecha' => '15/12/2026', 'negocio' => 'Panadería Sol', 'monto' => '$25.000', 'pago' => '25000-AB'],
    'recordatorio_pago_pendiente' => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000', 'fecha' => '15/12/2026', 'pago' => '25000-AB'],
];
const REC_PAGO_MARCA = WABOT_DATA . '/migrated/recordatorios-pago-aprobadas.json';

/** El cuerpo de la plantilla como lo pide Meta: {campo} → {{n}}, con los ejemplos. [componentes] */
function wabot_rec_pago_componentes($clave) {
    $p = wabot_textos_default()['plantillas'][$clave];
    $ej = REC_PAGO_EJEMPLOS[$clave];
    $texto = (string)$p['texto'];
    $valores = [];
    foreach (array_values((array)$p['params']) as $i => $campo) {
        $texto = str_replace('{' . $campo . '}', '{{' . ($i + 1) . '}}', $texto);
        $valores[] = $ej[$campo];
    }
    return [
        ['type' => 'BODY', 'text' => $texto, 'example' => ['body_text' => [$valores]]],
        ['type' => 'BUTTONS', 'buttons' => [[
            'type' => 'URL', 'text' => (string)$p['boton_texto'], 'url' => (string)$p['boton_url'],
            'example' => [str_replace('{{1}}', $ej['pago'], (string)$p['boton_url'])],
        ]]],
    ];
}

/**
 * Las dos ya aprobadas en Meta: las prende en bot-config.json (lo que se guarda desde Ajustes) con la
 * categoría que les dio Meta. Una vez: después manda lo que Pablo tilde en Ajustes.
 */
function wabot_rec_pago_prender(array $aprobadas) {
    $ruta = WABOT_DIR . '/bot-config.json';
    $g = json_decode((string)@file_get_contents($ruta), true);
    if (!is_array($g)) $g = [];
    $def = wabot_textos_default()['plantillas'];
    foreach ($aprobadas as $clave => $categoria) {
        $e = is_array($g['plantillas'][$clave] ?? null) ? $g['plantillas'][$clave] : $def[$clave];
        // Lo que no se edita en Ajustes sale siempre de textos.php (una guardada vieja podía no tener el botón).
        foreach (['nombre', 'idioma', 'params', 'boton', 'boton_texto', 'boton_url', 'texto'] as $k) $e[$k] = $def[$clave][$k];
        $e['activa'] = true;
        $e['automatico'] = true;
        $e['categoria'] = (string)$categoria;
        $g['plantillas'][$clave] = $e;
    }
    $json = json_encode($g, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return is_string($json) && wabot_json_guardar_atomico($ruta, $json);
}

/** Estado de las dos en Meta; con las dos aprobadas las prende y deja la marca. ['aprobadas', 'estados', 'marca'] */
function wabot_rec_pago_estado() {
    $waba = wabot_waba_id();
    $def = wabot_textos_default()['plantillas'];
    $aprobadas = []; $estados = [];
    foreach (array_keys(REC_PAGO_EJEMPLOS) as $clave) {
        $p = $def[$clave];
        [$code, $res] = cobro_datos_meta('GET', "$waba/message_templates?name=" . $p['nombre'] . '&fields=name,id,status,category,rejected_reason,language');
        $estados[$clave] = $code === 200 ? 'sin_crear' : "HTTP $code";
        foreach ((array)($res['data'] ?? []) as $t) {
            if (($t['name'] ?? '') !== $p['nombre'] || ($t['language'] ?? '') !== $p['idioma']) continue;
            $estados[$clave] = (string)($t['status'] ?? '') . (($t['rejected_reason'] ?? 'NONE') !== 'NONE' ? ' (' . $t['rejected_reason'] . ')' : '');
            if (($t['status'] ?? '') === 'APPROVED') $aprobadas[$clave] = (string)$t['category'];
        }
    }
    $marca = count($aprobadas) === count(REC_PAGO_EJEMPLOS);
    if ($marca && !is_file(REC_PAGO_MARCA)) {
        if (!wabot_rec_pago_prender($aprobadas)) return ['aprobadas' => $aprobadas, 'estados' => $estados, 'marca' => false];
        @mkdir(dirname(REC_PAGO_MARCA), 0775, true);
        file_put_contents(REC_PAGO_MARCA, json_encode($aprobadas + ['_ts' => date('c')], JSON_UNESCAPED_UNICODE) . "\n");
        $marca = 'nueva';
    }
    return ['aprobadas' => $aprobadas, 'estados' => $estados, 'marca' => $marca];
}

/** Para el cron: nada si ya están; si no, pregunta a Meta y, al aprobarse las dos, le avisa a Pablo. */
function wabot_recordatorios_pago_chequear() {
    if (is_file(REC_PAGO_MARCA) || wabot_waba_id() === '') return null;
    $r = wabot_rec_pago_estado();
    if ($r['marca'] === 'nueva' && function_exists('wabot_aviso_whatsapp_enviar')) {
        wabot_aviso_whatsapp_enviar('✅ Recordatorios de pago con link aprobados',
            'Desde ahora a los que pagan por afuera les llega el aviso 2 días antes del cobro y, si a los 2 días no pagó, otro recordatorio. Los dos con el botón para pagar con Mercado Pago.');
    }
    return $r['estados'];
}

if (!$recPagoCli) return;

$modo = $argv[1] ?? 'estado';
$waba = wabot_waba_id();
if ($waba === '') { echo "Sin WABA id\n"; exit(1); }

if ($modo === 'crear') {
    $def = wabot_textos_default()['plantillas'];
    foreach (array_keys(REC_PAGO_EJEMPLOS) as $clave) {
        $p = $def[$clave];
        [$code, $res] = cobro_datos_meta('POST', "$waba/message_templates", [
            'name' => $p['nombre'], 'language' => $p['idioma'], 'category' => $p['categoria'],
            'components' => wabot_rec_pago_componentes($clave),
        ]);
        echo "$clave ({$p['nombre']}): HTTP $code ", json_encode($res, JSON_UNESCAPED_UNICODE), "\n";
    }
    exit(0);
}
if ($modo === 'ver') {   // lo que se le mandaría a Meta, sin mandar nada
    foreach (array_keys(REC_PAGO_EJEMPLOS) as $clave) echo $clave, ': ', json_encode(wabot_rec_pago_componentes($clave), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit(0);
}

$r = wabot_rec_pago_estado();
foreach ($r['estados'] as $clave => $estado) echo "$clave: $estado", isset($r['aprobadas'][$clave]) ? ' · ' . $r['aprobadas'][$clave] : '', "\n";
echo $r['marca'] ? "Las dos aprobadas: prendidas en el bot\n" : 'Aprobadas ' . count($r['aprobadas']) . ' de ' . count(REC_PAGO_EJEMPLOS) . ": todavía no salen\n";
