<?php
/**
 * Aclaración del resumen de noviembre (1-dic). El resumen mensual salió con la
 * línea «🛠️ Errores: 14 detectados, en revisión» y los clientes se asustaron
 * («¿cuáles son los errores?», «no entendí»). Pablo: explicar que fueron detalles
 * menores, normales, que seguramente pasaron desapercibidos y se resolvieron en el
 * momento, a los que contestaron y a los que no.
 *
 * A quién: los que recibieron el resumen de 2026-11 (webs.json → reportes ok) con
 * al menos un error. Con la ventana de 24 h abierta sale como texto; con la ventana
 * cerrada, por la plantilla `aclaracion_errores_web` (Utilidad, sin variables), que se crea acá.
 * Lo enviado queda en data/aclaracion-errores-2026-11.json: no sale dos veces.
 *
 *   php wabot/aclaracion-errores.php crear            crea la plantilla en Meta
 *   php wabot/aclaracion-errores.php estado           estado de la plantilla en Meta
 *   php wabot/aclaracion-errores.php probar           a quién y cómo (no manda nada)
 *   php wabot/aclaracion-errores.php enviar abiertas  texto a los que tienen la ventana abierta
 *   php wabot/aclaracion-errores.php enviar cerradas  plantilla a los demás (ya aprobada)
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/engine.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/renovacion.php';
require_once __DIR__ . '/webs.php';

const ACLAR_MES = '2026-11';
const ACLAR_REGISTRO = WABOT_DATA . '/aclaracion-errores-2026-11.json';
// Pablo (1-dic): sin el nombre y sin el «por ejemplo…» entre paréntesis. Sin variables.
// La primera versión (aclaracion_errores_resumen, con nombre y negocio) quedó en Meta sin usarse: el token no puede borrar plantillas.
const ACLAR_PLANTILLA = [
    'nombre' => 'aclaracion_errores_web', 'idioma' => 'es_AR', 'categoria' => 'UTILITY', 'activa' => true,
    'params' => [],
    'texto'  => 'Hola! Te aclaro lo de los errores del resumen de tu web: son detalles menores que el sistema registra solo. Es normal en cualquier web, seguramente pasaron desapercibidos y se resolvieron en el momento. Tu web funciona bien y no tenés que hacer nada. Cualquier duda, escribinos por acá.',
];
// Con la ventana abierta: el mismo mensaje, como texto.
const ACLAR_TEXTO = 'Hola! Te aclaro lo de los errores del resumen: son detalles menores que el sistema registra solo. Es normal en cualquier web, seguramente pasaron desapercibidos y se resolvieron en el momento. Tu web funciona bien y no tenés que hacer nada 👌';

function aclar_meta($metodo, $ruta, $body = null) {
    $ch = curl_init('https://graph.facebook.com/' . WABOT_GRAPH_VERSION . '/' . $ruta);
    $op = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30,
           CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . WABOT_META_TOKEN, 'Content-Type: application/json']];
    if ($metodo === 'POST') { $op[CURLOPT_POST] = true; $op[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE); }
    if ($metodo === 'DELETE') $op[CURLOPT_CUSTOMREQUEST] = 'DELETE';
    curl_setopt_array($ch, $op);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$code, json_decode((string)$res, true) ?? $res];
}

function aclar_registro() {
    $j = json_decode((string)@file_get_contents(ACLAR_REGISTRO), true);
    return is_array($j) ? $j : [];
}

/** Los que recibieron el resumen de noviembre con algún error, una vez por chat. */
function aclar_destinatarios() {
    $estado = wabot_webs_estado();
    $monitor = wabot_webs_monitor();
    $err = wabot_webs_err_datos(ACLAR_MES);
    $out = [];
    foreach ($estado['lista'] as $f) {
        $r = $estado['reportes'][$f['id']] ?? null;
        if (($r['mes'] ?? '') !== ACLAR_MES || empty($r['ok'])) continue;
        $d = wabot_webs_reporte_datos($f['dominio'], ACLAR_MES, $monitor, $err);
        if (!$d || (int)$d['errores_n'] === 0) continue;
        $clave = wabot_renovacion_clave($f['tel'], $motivo);
        if ($clave === null || isset($out[$clave])) continue;
        $out[$clave] = ['f' => $f, 'clave' => $clave, 'web_ok' => !empty($monitor[$f['dominio']]['ok'])];
    }
    return $out;
}

$modo = $argv[1] ?? 'probar';

if ($modo === 'crear') {
    $waba = wabot_waba_id();
    if ($waba === '') { echo "Sin WABA id\n"; exit(1); }
    [$code, $res] = aclar_meta('POST', "$waba/message_templates", [
        'name' => ACLAR_PLANTILLA['nombre'], 'language' => ACLAR_PLANTILLA['idioma'], 'category' => ACLAR_PLANTILLA['categoria'],
        'components' => [['type' => 'BODY', 'text' => ACLAR_PLANTILLA['texto']]],
    ]);
    echo "HTTP $code\n", json_encode($res, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit($code >= 200 && $code < 300 ? 0 : 1);
}

// La primera versión, con nombre y negocio, que Pablo cambió antes de usarse.
if ($modo === 'borrar_vieja') {
    [$code, $res] = aclar_meta('DELETE', wabot_waba_id() . '/message_templates?name=aclaracion_errores_resumen');
    echo "HTTP $code
", json_encode($res, JSON_UNESCAPED_UNICODE), "
";
    exit(0);
}

if ($modo === 'estado') {
    $waba = wabot_waba_id();
    [$code, $res] = aclar_meta('GET', "$waba/message_templates?name=" . ACLAR_PLANTILLA['nombre'] . '&fields=name,status,category,rejected_reason,language');
    echo "HTTP $code\n", json_encode($res, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
    exit(0);
}

if ($modo === 'probar' || $modo === 'enviar') {
    $grupo = $argv[2] ?? '';
    $enviar = $modo === 'enviar';
    if ($enviar && !in_array($grupo, ['abiertas', 'cerradas'], true)) { echo "enviar abiertas|cerradas\n"; exit(1); }
    $cfg = wabot_config_load();
    $cfg['plantillas']['aclaracion_errores'] = ACLAR_PLANTILLA;
    $hechos = aclar_registro();
    $cuenta = [];
    foreach (aclar_destinatarios() as $clave => $it) {
        $f = $it['f'];
        $negocio = $f['negocio'] !== '' ? $f['negocio'] : ($f['persona'] !== '' ? $f['persona'] : 'tu negocio');
        $r = 'ok';
        if (!empty($hechos[$clave]['ok'])) $r = 'ya_enviado';
        elseif (!wabot_conv_existe($clave)) $r = 'sin_chat';
        elseif (!$it['web_ok']) $r = 'web_caida';   // «tu web funciona bien» no sería cierto ahora
        $abierta = $r === 'ok' && wabot_ventana_restante(wabot_conv_load($clave)) > 0;
        $via = $abierta ? 'texto' : 'plantilla';
        if ($r === 'ok' && $enviar && ($grupo === 'abiertas') === $abierta) {
            $lock = wabot_lock_tomar($clave);
            if (!$lock) $r = 'ocupado';
            else try {
                $conv = wabot_conv_load($clave);
                if ($abierta) {
                    $texto = ACLAR_TEXTO;
                    if (wabot_wa_send_text(wabot_channel_user_id($conv), $texto)) {
                        wabot_conv_transcript($conv, 'bot', $texto);
                    } else $r = 'error';
                } else {
                    if (!wabot_enviar_plantilla($conv, 'aclaracion_errores', $cfg)) $r = 'error';
                }
                wabot_conv_save($conv);
                if ($r === 'ok') {
                    wabot_log('aclaracion_errores', ['tel' => $conv['tel'] ?? '', 'via' => $via]);
                    $hechos[$clave] = ['ok' => true, 'ts' => time(), 'via' => $via, 'negocio' => $negocio];
                    file_put_contents(ACLAR_REGISTRO, json_encode($hechos, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
                }
            } finally { wabot_lock_soltar($lock); }
            usleep(800000);
        } elseif ($r === 'ok' && $enviar) {
            continue;   // es del otro grupo
        }
        $k = $r === 'ok' ? ($enviar ? 'enviado_' : 'va_por_') . $via : $r;
        $cuenta[$k] = ($cuenta[$k] ?? 0) + 1;
        echo strtoupper($k) . " | $clave | $negocio\n";
    }
    echo json_encode($cuenta), "\n";
    exit(0);
}

echo "modo: crear | estado | probar | enviar abiertas|cerradas\n";
exit(1);
