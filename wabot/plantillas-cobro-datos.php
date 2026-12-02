<?php
/**
 * Plantillas de cobro con los datos de transferencia completos (2-dic).
 * Pablo: «que el alias (en los pasos de seguimiento de pagos) se pase así:
 * Alias: gokywebs / CVU: 0000003100053462800156 / Nombre: Pablo Travi».
 * Las cuatro de antes decían «al alias gokywebs» en el medio de la frase y una
 * plantilla de Meta no se edita: van cuatro nuevas, con los mismos datos que
 * `transferencia_cbu` y las páginas de pago/.
 *
 *   php wabot/plantillas-cobro-datos.php crear    las crea en Meta (las que ya existen dan error y siguen)
 *   php wabot/plantillas-cobro-datos.php estado   estado de cada una en Meta; con las cuatro
 *                                                 aprobadas deja la marca y el bot pasa a usarlas
 *                                                 (wabot_config_load, data/migrated/cobro-datos-aprobadas.json)
 *
 * El cron (seguimiento.php) hace lo mismo que `estado` cada media hora hasta que
 * estén las cuatro aprobadas (wabot_cobro_datos_chequear), y le avisa a Pablo.
 * Los textos son los mismos de textos.php (wabot_textos_default), con {campo} → {{n}}.
 */
$cobroDatosCli = PHP_SAPI === 'cli' && realpath((string)($argv[0] ?? '')) === __FILE__;
if (PHP_SAPI !== 'cli' && realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/textos.php';

// Clave en el bot => valores de ejemplo para Meta, en el orden de 'params'.
const COBRO_DATOS_EJEMPLOS = [
    'renovacion_por_fuera'   => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
    'cobro_rechazado'        => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
    'cobro_rechazado_ultimo' => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
    'aviso_pago_48h'         => ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'],
];
const COBRO_DATOS_MARCA = WABOT_DATA . '/migrated/cobro-datos-aprobadas.json';

function cobro_datos_meta($metodo, $ruta, $body = null) {
    $ch = curl_init('https://graph.facebook.com/' . WABOT_GRAPH_VERSION . '/' . $ruta);
    $op = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30,
           CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . WABOT_META_TOKEN, 'Content-Type: application/json']];
    if ($metodo === 'POST') { $op[CURLOPT_POST] = true; $op[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE); }
    curl_setopt_array($ch, $op);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$code, json_decode((string)$res, true) ?? $res];
}

/**
 * Estado de las cuatro en Meta. Con las cuatro aprobadas deja la marca (clave => categoría que
 * les dio Meta) y desde ahí wabot_config_load usa las nuevas.
 * ['aprobadas' => [clave => categoría], 'estados' => [clave => estado], 'marca' => bool]
 */
function wabot_cobro_datos_estado() {
    $waba = wabot_waba_id();
    $def = wabot_textos_default()['plantillas'];
    $aprobadas = []; $estados = [];
    foreach (array_keys(COBRO_DATOS_EJEMPLOS) as $clave) {
        $p = $def[$clave];
        [$code, $res] = cobro_datos_meta('GET', "$waba/message_templates?name=" . $p['nombre'] . '&fields=name,id,status,category,rejected_reason,language');
        $estados[$clave] = $code === 200 ? 'sin_crear' : "HTTP $code";
        foreach ((array)($res['data'] ?? []) as $t) {
            if (($t['name'] ?? '') !== $p['nombre'] || ($t['language'] ?? '') !== $p['idioma']) continue;
            $estados[$clave] = (string)($t['status'] ?? '') . (($t['rejected_reason'] ?? 'NONE') !== 'NONE' ? ' (' . $t['rejected_reason'] . ')' : '');
            if (($t['status'] ?? '') === 'APPROVED') $aprobadas[$clave] = (string)$t['category'];
        }
    }
    $marca = count($aprobadas) === count(COBRO_DATOS_EJEMPLOS);
    if ($marca) {
        @mkdir(dirname(COBRO_DATOS_MARCA), 0775, true);
        file_put_contents(COBRO_DATOS_MARCA, json_encode($aprobadas, JSON_UNESCAPED_UNICODE) . "\n");
    }
    return ['aprobadas' => $aprobadas, 'estados' => $estados, 'marca' => $marca];
}

/** Para el cron: nada si ya están; si no, pregunta a Meta y, al aprobarse las cuatro, le avisa a Pablo. */
function wabot_cobro_datos_chequear() {
    if (is_file(COBRO_DATOS_MARCA) || wabot_waba_id() === '') return null;
    $r = wabot_cobro_datos_estado();
    if ($r['marca'] && function_exists('wabot_aviso_whatsapp_enviar')) {
        wabot_aviso_whatsapp_enviar('✅ Plantillas de cobro aprobadas',
            'Desde ahora los avisos de cobro van con Alias, CVU y Nombre en renglones.');
    }
    return $r['estados'];
}

if (!$cobroDatosCli) return;

$modo = $argv[1] ?? 'estado';
$waba = wabot_waba_id();
if ($waba === '') { echo "Sin WABA id\n"; exit(1); }

if ($modo === 'crear') {
    $def = wabot_textos_default()['plantillas'];
    foreach (COBRO_DATOS_EJEMPLOS as $clave => $ejemplo) {
        $p = $def[$clave];
        $texto = (string)$p['texto'];
        $valores = [];
        foreach (array_values((array)$p['params']) as $i => $campo) {
            $texto = str_replace('{' . $campo . '}', '{{' . ($i + 1) . '}}', $texto);
            $valores[] = $ejemplo[$campo];
        }
        [$code, $res] = cobro_datos_meta('POST', "$waba/message_templates", [
            'name' => $p['nombre'], 'language' => $p['idioma'], 'category' => $p['categoria'],
            'components' => [['type' => 'BODY', 'text' => $texto, 'example' => ['body_text' => [$valores]]]],
        ]);
        echo "$clave ({$p['nombre']}): HTTP $code ", json_encode($res, JSON_UNESCAPED_UNICODE), "\n";
    }
    exit(0);
}

$r = wabot_cobro_datos_estado();
foreach ($r['estados'] as $clave => $estado) echo "$clave: $estado", isset($r['aprobadas'][$clave]) ? ' · ' . $r['aprobadas'][$clave] : '', "\n";
echo $r['marca'] ? "Las cuatro aprobadas: el bot ya usa las nuevas\n"
                 : 'Aprobadas ' . count($r['aprobadas']) . ' de ' . count(COBRO_DATOS_EJEMPLOS) . ": el bot sigue con las de antes\n";
