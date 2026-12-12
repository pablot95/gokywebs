<?php
/**
 * Aviso mensual de cambios (10-dic): la plantilla `aviso_cambios_mes` (textos.php) que sale a los 20 días de
 * arrancar el ciclo del plan mensual a quien todavía no usó el cambio incluido (webs.php).
 *
 *   php wabot/plantillas-cambios-mes.php ver      lo que se le mandaría a Meta, sin mandar nada
 *   php wabot/plantillas-cambios-mes.php crear    la crea en Meta (queda en revisión; si ya existe, da error)
 *   php wabot/plantillas-cambios-mes.php estado   el estado en Meta
 *
 * NO se prende sola: cuando Meta la aprueba, se tilda «Activa» en Ajustes → Plantillas del admin.
 */
$cambiosCli = PHP_SAPI === 'cli' && realpath((string)($argv[0] ?? '')) === __FILE__;
if (PHP_SAPI !== 'cli' && realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/textos.php';
require_once __DIR__ . '/plantillas-cobro-datos.php';   // cobro_datos_meta: el mismo pedido a la Graph API

// Con `navidad` al final (`crear navidad`, `estado navidad`; 12-dic): la de diciembre con el diseño navideño.
define('CAMBIOS_MES_CLAVE', ($cambiosCli && ($argv[2] ?? '') === 'navidad') ? 'aviso_cambios_navidad' : 'aviso_cambios_mes');
const CAMBIOS_MES_EJEMPLOS = ['nombre' => 'Juan', 'negocio' => 'Panadería Sol'];

/** El cuerpo como lo pide Meta: {campo} → {{n}}, con los ejemplos. */
function wabot_cambios_mes_componentes() {
    $p = wabot_textos_default()['plantillas'][CAMBIOS_MES_CLAVE];
    $texto = (string)$p['texto'];
    $valores = [];
    foreach (array_values((array)$p['params']) as $i => $campo) {
        $texto = str_replace('{' . $campo . '}', '{{' . ($i + 1) . '}}', $texto);
        $valores[] = CAMBIOS_MES_EJEMPLOS[$campo];
    }
    return [['type' => 'BODY', 'text' => $texto, 'example' => ['body_text' => [$valores]]]];
}

if (!$cambiosCli) return;

$modo = $argv[1] ?? 'estado';
if ($modo === 'ver') {
    echo json_encode(wabot_cambios_mes_componentes(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit(0);
}
$waba = wabot_waba_id();
if ($waba === '') { echo "Sin WABA id\n"; exit(1); }
$p = wabot_textos_default()['plantillas'][CAMBIOS_MES_CLAVE];
if ($modo === 'crear') {
    [$code, $res] = cobro_datos_meta('POST', "$waba/message_templates", [
        'name' => $p['nombre'], 'language' => $p['idioma'], 'category' => $p['categoria'],
        'components' => wabot_cambios_mes_componentes(),
    ]);
    echo "{$p['nombre']}: HTTP $code ", json_encode($res, JSON_UNESCAPED_UNICODE), "\n";
    exit(0);
}
[$code, $res] = cobro_datos_meta('GET', "$waba/message_templates?name=" . $p['nombre'] . '&fields=name,id,status,category,rejected_reason,language');
if ($code !== 200 || empty($res['data'])) { echo "{$p['nombre']}: " . ($code === 200 ? 'sin crear' : "HTTP $code") . "\n"; exit(0); }
foreach ($res['data'] as $t) {
    echo ($t['name'] ?? '') . ' (' . ($t['language'] ?? '') . '): ' . ($t['status'] ?? '?') . ' · ' . ($t['category'] ?? '?')
        . (($t['rejected_reason'] ?? 'NONE') !== 'NONE' ? ' (' . $t['rejected_reason'] . ')' : '') . "\n";
}
