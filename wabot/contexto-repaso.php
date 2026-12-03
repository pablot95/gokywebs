<?php
/**
 * wabot/contexto-repaso.php — repaso de las charlas que ya estaban en curso (2-dic-2026).
 *
 * Las señales de contexto-comercial.php (dijo que no, lo va a ver con otra persona, pidió una
 * persona, Pablo le dijo «sin apuro») se anotan cuando ENTRA cada mensaje. Las charlas de antes de
 * publicar el cambio no las tienen: este repaso relee las de los últimos días y las anota, así los
 * seguimientos que ya estaban por salir (el recordatorio de los datos, las plantillas de las 18 h)
 * también las respetan.
 *
 *   php wabot/contexto-repaso.php              en seco: muestra qué anotaría, no toca nada
 *   php wabot/contexto-repaso.php dias=10      mira los últimos 10 días (7 si no se dice)
 *   php wabot/contexto-repaso.php aplicar      anota las señales en las charlas
 *
 * No manda mensajes y no cancela nada por su cuenta: solo anota. Lo pendiente lo frena cada cron en
 * su validación de antes de mandar (wabot_seguimiento_validar_envio). Solo por consola.
 */

if (php_sapi_name() !== 'cli') { http_response_code(404); exit; }

require_once __DIR__ . '/engine.php';

$args = array_slice($argv, 1);
$aplicar = in_array('aplicar', $args, true);
$dias = 7;
foreach ($args as $a) if (preg_match('/^dias=(\d{1,3})$/', $a, $m)) $dias = max(1, (int)$m[1]);

$cfg = wabot_config_load();
$ahora = time();
$campos = ['rechazo_ts', 'rechazo_motivo', 'rechazo_texto', 'evaluando_ts', 'evaluando_texto', 'humano_pedido_ts', 'humano_pedido_texto',
           'pablo_espera_ts', 'pablo_ultimo_ts', 'ctx_reevaluar_ts'];
$res = ['modo' => $aplicar ? 'aplicar' : 'en seco', 'dias' => $dias, 'miradas' => 0, 'con_senal' => 0, 'anotadas' => 0, 'charlas' => []];

foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
    $clave = basename($f, '.json');
    if (stripos($clave, 'TEST') !== false || @filemtime($f) < $ahora - $dias * 86400) continue;
    $cv = wabot_conv_load($clave);
    if (!is_array($cv) || empty($cv['transcript'])) continue;
    $res['miradas']++;
    $s = wabot_ctx_senales_de_transcript($cv);
    // Lo que importa para lo pendiente: un no, una evaluación, un pedido de una persona o el «sin apuro» de Pablo.
    $fuertes = array_intersect_key($s, array_flip(['rechazo_ts', 'evaluando_ts', 'humano_pedido_ts', 'pablo_espera_ts']));
    if (!$fuertes) continue;
    $nuevos = [];
    foreach ($campos as $k) if (isset($s[$k]) && !isset($cv[$k])) $nuevos[$k] = $s[$k];
    if (!$nuevos) continue;
    $res['con_senal']++;
    $prueba = array_merge($cv, $nuevos);
    $fila = [
        'clave' => $clave,
        'nombre' => (string)($cv['nombre'] ?? ''),
        'senal' => isset($s['rechazo_ts']) ? 'dijo que no (' . ($s['rechazo_motivo'] ?? '') . ')' : (isset($s['humano_pedido_ts']) ? 'pidió una persona'
            : (isset($s['evaluando_ts']) ? 'lo está evaluando' : 'Pablo: sin apuro')),
        'frase' => (string)($s['rechazo_texto'] ?? $s['humano_pedido_texto'] ?? $s['evaluando_texto'] ?? ''),
        'cuando' => date('d/m H:i', (int)max($fuertes)),
        'espera_datos' => !empty($cv['datos_demo_espera_ts']),
        'frena_plantillas' => wabot_seguimiento_freno($prueba, $cfg, $ahora, 'plantilla'),
        'frena_datos' => wabot_seguimiento_freno($prueba, $cfg, $ahora, 'datos_demo'),
    ];
    if ($aplicar) {
        $lock = wabot_lock_tomar($clave);
        if (!$lock) { $fila['anotada'] = false; $res['charlas'][] = $fila; continue; }
        try {
            $cv = wabot_conv_load($clave);
            $s = wabot_ctx_senales_de_transcript($cv);
            $cambio = false;
            foreach ($campos as $k) if (isset($s[$k]) && !isset($cv[$k])) { $cv[$k] = $s[$k]; $cambio = true; }
            if ($cambio) {
                wabot_conv_save($cv);
                wabot_log('contexto_repaso', ['clave' => $clave, 'senal' => $fila['senal']]);
                $res['anotadas']++;
            }
            $fila['anotada'] = $cambio;
        } finally {
            wabot_lock_soltar($lock);
        }
    }
    $res['charlas'][] = $fila;
}

echo json_encode($res, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n";
