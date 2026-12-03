<?php
/**
 * wabot/contexto-repaso.php — repaso de las charlas que ya estaban en curso (2-dic-2026).
 *
 * Las señales de contexto-comercial.php (dijo que no, lo va a ver con otra persona, pidió una
 * persona, Pablo le dijo «sin apuro») se anotan cuando ENTRA cada mensaje. Las charlas de antes de
 * publicar el cambio no las tienen: este repaso relee las conversaciones sin límite de antigüedad y las anota, así los
 * seguimientos que ya estaban por salir (el recordatorio de los datos, las plantillas de las 18 h)
 * también las respetan.
 *
 *   php wabot/contexto-repaso.php              en seco: muestra qué anotaría, no toca nada
 *   php wabot/contexto-repaso.php dias=10      limita explícitamente a los últimos 10 días
 *   php wabot/contexto-repaso.php aplicar      anota las señales en las charlas
 *
 * No manda mensajes y no cancela nada por su cuenta: solo anota. Lo pendiente lo frena cada cron en
 * su validación de antes de mandar (wabot_seguimiento_validar_envio). Solo por consola.
 */

if (php_sapi_name() !== 'cli') { http_response_code(404); exit; }

require_once __DIR__ . '/engine.php';

$args = array_slice($argv, 1);
$aplicar = in_array('aplicar', $args, true);
$dias = null;
foreach ($args as $a) {
    if ($a === 'aplicar') continue;
    if (preg_match('/^dias=([1-9][0-9]{0,2})$/', $a, $m)) { $dias = (int)$m[1]; continue; }
    fwrite(STDERR, "Uso: php wabot/contexto-repaso.php [dias=1..999] [aplicar]\n");
    exit(2);
}

function wabot_repaso_senales($clave, $cv) {
    $todas = wabot_transcript_completo($clave, $cv);
    $inicio = (int)($cv['session_started_ts'] ?? 0);
    $actual = array_filter($todas, static fn($f) => (int)($f['ts'] ?? 0) >= $inicio);
    $s = wabot_ctx_senales_de_transcript(['transcript' => $actual]);
    foreach ($todas as $fila) {
        if (($fila['q'] ?? '') === 'cliente' && wabot_ctx_rechazo($fila['t'] ?? '') === 'no_contactar') $s['no_contactar_ts'] = (int)$fila['ts'];
    }
    return $s;
}

$cfg = wabot_config_load(true);
$ahora = time();
$campos = ['no_contactar_ts', 'rechazo_ts', 'rechazo_motivo', 'rechazo_texto', 'evaluando_ts', 'evaluando_texto', 'humano_pedido_ts', 'humano_pedido_texto',
           'pablo_espera_ts', 'pablo_ultimo_ts', 'ctx_reevaluar_ts'];
$res = ['modo' => $aplicar ? 'aplicar' : 'en seco', 'dias' => $dias, 'miradas' => 0, 'con_senal' => 0, 'anotadas' => 0, 'clientes_sin_anotar' => 0, 'charlas' => []];

foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
    $clave = basename($f, '.json');
    if (stripos($clave, 'TEST') !== false || ($dias !== null && @filemtime($f) < $ahora - $dias * 86400)) continue;
    $lock = $aplicar ? wabot_lock_tomar($clave) : null;
    if ($aplicar && !$lock) { $res['charlas'][] = ['clave' => $clave, 'pendiente' => 'charla ocupada']; continue; }
    try {
        if ($aplicar && wabot_cola_tiene($clave)) { $res['charlas'][] = ['clave' => $clave, 'pendiente' => 'mensaje en cola']; continue; }
        if (!is_array(json_decode((string)@file_get_contents($f), true))) {
            $res['charlas'][] = ['clave' => $clave, 'error' => 'Conversación ilegible'];
            continue;
        }
        $cv = wabot_conv_load($clave);
        if (empty($cv['transcript']) && !is_file(wabot_historial_path($clave))) continue;
        $res['miradas']++;
        $s = wabot_repaso_senales($clave, $cv);
        // La charla de un cliente (ya pagó o tiene ficha): «te aviso cuando esté» o «vamos a ir probando»
        // no son una evaluación de compra ni un no. Sí se le respeta el pedido de no recibir mensajes
        // y el de hablar con una persona.
        $esCliente = !empty($cv['pago_confirmado_ts']) || !empty($cv['pago_recibido_ts']) || trim((string)($cv['cliente_id'] ?? '')) !== '';
        if ($esCliente && !isset($s['no_contactar_ts']) && (isset($s['rechazo_ts']) || isset($s['evaluando_ts']))) {
            unset($s['rechazo_ts'], $s['rechazo_motivo'], $s['rechazo_texto'], $s['evaluando_ts'], $s['evaluando_texto']);
            $res['clientes_sin_anotar']++;
        }
        // Lo que importa para lo pendiente: un no, una evaluación, un pedido de una persona o el «sin apuro» de Pablo.
        $fuertes = array_intersect_key($s, array_flip(['no_contactar_ts', 'rechazo_ts', 'evaluando_ts', 'humano_pedido_ts', 'pablo_espera_ts']));
        if (!$fuertes) continue;
        $nuevos = [];
        foreach ($campos as $k) if (isset($s[$k]) && !isset($cv[$k])) $nuevos[$k] = $s[$k];
        foreach (['rechazo' => ['motivo', 'texto'], 'evaluando' => ['texto'], 'humano_pedido' => ['texto']] as $tipo => $atributos) {
            if (isset($cv[$tipo . '_ts']) && $cv[$tipo . '_ts'] != ($s[$tipo . '_ts'] ?? null)) {
                foreach ($atributos as $attr) unset($nuevos[$tipo . '_' . $attr]);
            }
        }
        if (!$nuevos) continue;
        $res['con_senal']++;
        $prueba = array_merge($cv, $nuevos);
        $fila = [
            'clave' => $clave,
            'nombre' => (string)($cv['nombre'] ?? ''),
            'senal' => isset($s['no_contactar_ts']) ? 'pidió no recibir mensajes' : (isset($s['rechazo_ts']) ? 'dijo que no (' . ($s['rechazo_motivo'] ?? '') . ')' : (isset($s['humano_pedido_ts']) ? 'pidió una persona'
                : (isset($s['evaluando_ts']) ? 'lo está evaluando' : 'Pablo: sin apuro'))),
            'frase' => (string)($s['rechazo_texto'] ?? $s['humano_pedido_texto'] ?? $s['evaluando_texto'] ?? ''),
            'cuando' => date('d/m H:i', (int)max($fuertes)),
            'espera_datos' => !empty($cv['datos_demo_espera_ts']),
            'frena_plantillas' => wabot_seguimiento_freno($prueba, $cfg, $ahora, 'plantilla'),
            'frena_datos' => wabot_seguimiento_freno($prueba, $cfg, $ahora, 'datos_demo'),
        ];
        if ($aplicar) {
            $fila['anotada'] = wabot_conv_save($prueba);
            if ($fila['anotada']) {
                $res['anotadas']++;
                wabot_log('contexto_repaso', ['clave' => $clave, 'senal' => $fila['senal']]);
            } else {
                $fila['error'] = 'No se pudo guardar';
            }
        }
        $res['charlas'][] = $fila;
    } finally {
        wabot_lock_soltar($lock);
    }
}

echo json_encode($res, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n";
