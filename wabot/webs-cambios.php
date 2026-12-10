<?php
/**
 * Los cambios que se le hacen a la web de un cliente (Pablo, 10-dic: «yo no marco esas casillas, marcalas vos
 * con cada cambio que hacemos»). Cada vez que Claude hace un cambio en la web de un cliente del plan mensual,
 * lo anota acá por SSH; el bot lo cuenta como «Cambio del mes» usado y no le manda el aviso mensual
 * (webs.php, wabot_webs_cambios_correr), y el admin tilda solo la casilla del cliente (dashboard.js, al
 * sincronizar la lista de webs).
 *
 *   php wabot/webs-cambios.php marcar dominio=floreriaromina.com.ar nota="cambió el horario"
 *   php wabot/webs-cambios.php quitar dominio=floreriaromina.com.ar     (si se anotó por error: saca la última marca)
 *   php wabot/webs-cambios.php listar [dominio=…]
 *
 * Vive en wabot/data/webs-cambios.json: {marcas: [{dominio, ts, nota}]}. Una marca cuenta para el ciclo
 * del cliente en el que cae su fecha.
 */
require_once __DIR__ . '/lib.php';

const WABOT_CAMBIOS_ARCHIVO = WABOT_DATA . '/webs-cambios.json';

// Los tests la apuntan a un archivo temporal.
function wabot_cambios_archivo() {
    return $GLOBALS['WABOT_TEST_CAMBIOS_ARCHIVO'] ?? WABOT_CAMBIOS_ARCHIVO;
}

/** "https://www.Gomeria.com.ar/x" → "gomeria.com.ar" (como el dominio de la lista del admin). */
function wabot_cambios_dominio($raw) {
    $d = mb_strtolower(trim((string)$raw));
    $d = preg_replace('#^[a-z]+://#', '', $d);
    $d = preg_replace('/^www\./', '', $d);
    return (string)preg_split('#[/?\#:\s]#', $d)[0];
}

function wabot_cambios_leer() {
    $f = wabot_cambios_archivo();
    $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : null;
    return array_values(array_filter(is_array($j['marcas'] ?? null) ? $j['marcas'] : [], 'is_array'));
}

function wabot_cambios_guardar(array $marcas) {
    $json = json_encode(['marcas' => array_values($marcas)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    return is_string($json) && wabot_json_guardar_atomico(wabot_cambios_archivo(), $json);
}

/** Anota un cambio hecho hoy (o en $ts) a la web de $dominio. Devuelve la marca. */
function wabot_cambios_marcar($dominio, $nota = '', $ts = null) {
    $d = wabot_cambios_dominio($dominio);
    if ($d === '' || strpos($d, '.') === false) throw new InvalidArgumentException('Falta dominio=');
    $marcas = wabot_cambios_leer();
    $m = ['dominio' => $d, 'ts' => $ts ?? time(), 'nota' => mb_substr(trim((string)$nota), 0, 200)];
    $marcas[] = $m;
    // Las de más de 400 días no sirven para ningún ciclo.
    $corte = ($ts ?? time()) - 400 * 86400;
    $marcas = array_values(array_filter($marcas, function ($x) use ($corte) { return (int)($x['ts'] ?? 0) >= $corte; }));
    wabot_cambios_guardar($marcas);
    return $m;
}

/** Saca la última marca de ese dominio. */
function wabot_cambios_quitar($dominio) {
    $d = wabot_cambios_dominio($dominio);
    $marcas = wabot_cambios_leer();
    for ($i = count($marcas) - 1; $i >= 0; $i--) {
        if (($marcas[$i]['dominio'] ?? '') === $d) { array_splice($marcas, $i, 1); wabot_cambios_guardar($marcas); return true; }
    }
    return false;
}

/** {dominio: último ts}: lo que usa el bot para saber si un cliente ya tuvo su cambio del ciclo. */
function wabot_cambios_ultimas(?array $marcas = null) {
    $out = [];
    foreach ($marcas ?? wabot_cambios_leer() as $m) {
        $d = (string)($m['dominio'] ?? '');
        if ($d !== '') $out[$d] = max((int)($out[$d] ?? 0), (int)($m['ts'] ?? 0));
    }
    return $out;
}

/** ¿Hay una marca de ese dominio dentro del ciclo que arrancó el $ciclo (YYYY-MM-DD, hora argentina)? */
function wabot_cambios_en_ciclo(array $ultimas, $dominio, $ciclo) {
    $ts = (int)($ultimas[wabot_cambios_dominio($dominio)] ?? 0);
    if ($ts <= 0 || !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$ciclo)) return false;
    return $ts >= (int)strtotime($ciclo . ' 00:00:00 -03:00');
}

/* ─────────────────── CLI ─────────────────── */
if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    $accion = $argv[1] ?? 'listar';
    $args = [];
    foreach (array_slice($argv, 2) as $a) {
        if (strpos($a, '=') === false) continue;
        [$k, $v] = explode('=', $a, 2);
        $args[$k] = $v;
    }
    try {
        if ($accion === 'marcar') {
            $m = wabot_cambios_marcar($args['dominio'] ?? '', $args['nota'] ?? '');
            echo 'Anotado: ', $m['dominio'], ' · ', gmdate('d/m/Y H:i', $m['ts'] - 3 * 3600), $m['nota'] !== '' ? ' · ' . $m['nota'] : '', "\n";
            echo "El admin tilda «Cambio del mes» la próxima vez que se abra; el bot ya no le manda el aviso de este ciclo.\n";
        } elseif ($accion === 'quitar') {
            $ok = wabot_cambios_quitar($args['dominio'] ?? '');
            echo $ok ? "OK\n" : "No hay marcas de ese dominio.\n";
            exit($ok ? 0 : 1);
        } else {
            $q = wabot_cambios_dominio($args['dominio'] ?? '');
            foreach (wabot_cambios_leer() as $m) {
                if ($q !== '' && $m['dominio'] !== $q) continue;
                echo gmdate('Y-m-d H:i', (int)$m['ts'] - 3 * 3600), '  ', $m['dominio'], !empty($m['nota']) ? '  · ' . $m['nota'] : '', "\n";
            }
        }
    } catch (Throwable $e) {
        fwrite(STDERR, $e->getMessage() . "\n");
        exit(1);
    }
}
