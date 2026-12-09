<?php
/**
 * «Mañana se da de baja el servicio» (9-dic).
 *
 * Pablo: «quiero que 1 dia antes de que sea la fecha de dar de baja una web, el bot le mande un mensaje
 * avisándole que mañana se va a dar de baja el servicio». Sale 24 h antes de que a Pablo le llegue
 * «no pagó, dar de baja» (renovacion.php: wabot_pagos_aviso_baja_manana). La plantilla (textos.php,
 * aviso_baja_manana) es nueva en Meta: hasta que la aprueben no sale y el «dar de baja» sigue igual.
 *
 *   php wabot/plantillas-aviso-baja.php ver      lo que se le mandaría a Meta, sin mandar nada
 *   php wabot/plantillas-aviso-baja.php crear    la crea en Meta (si ya existe, da error)
 *   php wabot/plantillas-aviso-baja.php estado   su estado en Meta; aprobada, la prende (bot-config.json) y deja la marca
 *
 * El cron (seguimiento.php) hace lo mismo que `estado` cada media hora hasta que esté aprobada
 * (wabot_aviso_baja_manana_chequear) y le avisa a Pablo. Después se apaga y prende desde Ajustes → Plantillas.
 */
$avisoBajaCli = PHP_SAPI === 'cli' && realpath((string)($argv[0] ?? '')) === __FILE__;
if (PHP_SAPI !== 'cli' && realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/textos.php';
require_once __DIR__ . '/plantillas-cobro-datos.php';   // cobro_datos_meta: el mismo pedido a la Graph API

const AVISO_BAJA_CLAVE = 'aviso_baja_manana';
const AVISO_BAJA_EJEMPLO = ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$25.000'];
const AVISO_BAJA_MARCA = WABOT_DATA . '/migrated/aviso-baja-manana-aprobada.json';

/** El cuerpo como lo pide Meta: {campo} → {{n}}, con el ejemplo. [componentes] */
function wabot_aviso_baja_componentes() {
    $p = wabot_textos_default()['plantillas'][AVISO_BAJA_CLAVE];
    $texto = (string)$p['texto'];
    $valores = [];
    foreach (array_values((array)$p['params']) as $i => $campo) {
        $texto = str_replace('{' . $campo . '}', '{{' . ($i + 1) . '}}', $texto);
        $valores[] = AVISO_BAJA_EJEMPLO[$campo];
    }
    return [['type' => 'BODY', 'text' => $texto, 'example' => ['body_text' => [$valores]]]];
}

/** Aprobada en Meta: la prende en bot-config.json con la categoría que le dio Meta. Una vez. */
function wabot_aviso_baja_prender($categoria) {
    $ruta = WABOT_DIR . '/bot-config.json';
    $g = json_decode((string)@file_get_contents($ruta), true);
    if (!is_array($g)) $g = [];
    $def = wabot_textos_default()['plantillas'][AVISO_BAJA_CLAVE];
    $e = is_array($g['plantillas'][AVISO_BAJA_CLAVE] ?? null) ? $g['plantillas'][AVISO_BAJA_CLAVE] : $def;
    foreach (['nombre', 'idioma', 'params', 'texto'] as $k) $e[$k] = $def[$k];
    $e['activa'] = true;
    $e['automatico'] = true;
    $e['categoria'] = (string)$categoria;
    $g['plantillas'][AVISO_BAJA_CLAVE] = $e;
    $json = json_encode($g, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return is_string($json) && wabot_json_guardar_atomico($ruta, $json);
}

/** Su estado en Meta; aprobada, la prende y deja la marca. ['estado', 'categoria', 'marca'] */
function wabot_aviso_baja_estado() {
    $p = wabot_textos_default()['plantillas'][AVISO_BAJA_CLAVE];
    [$code, $res] = cobro_datos_meta('GET', wabot_waba_id() . '/message_templates?name=' . $p['nombre'] . '&fields=name,id,status,category,rejected_reason,language');
    $estado = $code === 200 ? 'sin_crear' : "HTTP $code";
    $categoria = '';
    foreach ((array)($res['data'] ?? []) as $t) {
        if (($t['name'] ?? '') !== $p['nombre'] || ($t['language'] ?? '') !== $p['idioma']) continue;
        $estado = (string)($t['status'] ?? '') . (($t['rejected_reason'] ?? 'NONE') !== 'NONE' ? ' (' . $t['rejected_reason'] . ')' : '');
        if (($t['status'] ?? '') === 'APPROVED') $categoria = (string)$t['category'];
    }
    $marca = $categoria !== '';
    if ($marca && !is_file(AVISO_BAJA_MARCA)) {
        if (!wabot_aviso_baja_prender($categoria)) return ['estado' => $estado, 'categoria' => $categoria, 'marca' => false];
        @mkdir(dirname(AVISO_BAJA_MARCA), 0775, true);
        file_put_contents(AVISO_BAJA_MARCA, json_encode([AVISO_BAJA_CLAVE => $categoria, '_ts' => date('c')], JSON_UNESCAPED_UNICODE) . "\n");
        $marca = 'nueva';
    }
    return ['estado' => $estado, 'categoria' => $categoria, 'marca' => $marca];
}

/** Para el cron: nada si ya está; si no, pregunta a Meta y, al aprobarse, le avisa a Pablo. */
function wabot_aviso_baja_manana_chequear() {
    if (is_file(AVISO_BAJA_MARCA) || wabot_waba_id() === '') return null;
    $r = wabot_aviso_baja_estado();
    if ($r['marca'] === 'nueva' && function_exists('wabot_aviso_whatsapp_enviar')) {
        wabot_aviso_whatsapp_enviar('✅ Aviso de «mañana se da de baja» aprobado',
            'Desde ahora, el día antes de que te llegue «no pagó, dar de baja», al cliente le llega que mañana se da de baja el servicio, con los datos para transferir.');
    }
    return $r['estado'];
}

if (!$avisoBajaCli) return;

$modo = $argv[1] ?? 'estado';
if ($modo === 'ver') {
    echo json_encode(wabot_aviso_baja_componentes(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit(0);
}
$waba = wabot_waba_id();
if ($waba === '') { echo "Sin WABA id\n"; exit(1); }
if ($modo === 'crear') {
    $p = wabot_textos_default()['plantillas'][AVISO_BAJA_CLAVE];
    [$code, $res] = cobro_datos_meta('POST', "$waba/message_templates", [
        'name' => $p['nombre'], 'language' => $p['idioma'], 'category' => $p['categoria'],
        'components' => wabot_aviso_baja_componentes(),
    ]);
    echo AVISO_BAJA_CLAVE, " ({$p['nombre']}): HTTP $code ", json_encode($res, JSON_UNESCAPED_UNICODE), "\n";
    exit($code === 200 ? 0 : 1);
}
$r = wabot_aviso_baja_estado();
echo AVISO_BAJA_CLAVE, ': ', $r['estado'], $r['categoria'] !== '' ? ' · ' . $r['categoria'] : '', "\n";
echo $r['marca'] ? "Aprobada: prendida en el bot\n" : "Todavía no sale\n";
