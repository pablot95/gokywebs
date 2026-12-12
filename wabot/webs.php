<?php
/**
 * wabot/webs.php — lo que el mantenimiento hace sin que nadie lo vea, contado
 * por WhatsApp (Pablo, 29-oct: "hacer visible lo invisible, lo vamos a mandar
 * por wabot a través de plantilla así se automatiza").
 *
 * Dos plantillas de Utilidad (ver plantillas-meta.md):
 *   - `reporte_mensual_web` (en Meta `resumen_mensual_web`): a partir del día 1
 *     (de 10 a 20 h), a cada cliente con mantenimiento, el resumen del mes anterior
 *     de su web: disponibilidad y visitas. Una vez por mes y por cliente. Los errores
 *     ya no van (1-dic: el de noviembre los contaba y los clientes se asustaron); se
 *     siguen calculando para lo que ve Pablo en Mantenimiento.
 *   - `web_caida_resuelta`: cuando una web que estuvo caída vuelve a responder,
 *     el aviso de que pasó y ya está. Solo si estuvo caída un rato de verdad
 *     (WABOT_WEBS_CAIDA_MIN y al menos WABOT_WEBS_CAIDA_CHEQUEOS chequeos fallidos seguidos), en horario de contacto (si fue de noche, sale a la
 *     mañana) y como mucho una vez por día por web. Pablo recibe el push siempre,
 *     al caerse y al volver.
 *
 * Quiénes son y qué dominio tiene cada uno lo sabe el admin (Mantenimiento):
 * igual que con la renovación (renovacion.php), se lo pasa al bot cada vez que
 * cambia (accion webs_sync de admin.php) y acá queda en data/webs.json:
 *   lista:    [{id, tel, persona, negocio, dominio, plan, desde}]   id = "coleccion:docId"
 *   sync_ts:  cuándo la mandó el admin
 *   reportes: {id: {mes: "YYYY-MM", ts, ok, resultado}}   un reporte por mes y por cliente
 *
 * El monitoreo corre en cada pasada del cron (seguimiento.php, 0 y 30): pide la
 * portada de cada dominio por https (las que fallan se vuelven a pedir en la
 * misma pasada antes de darlas por caídas) y guarda data/webs-estado.json, por
 * dominio: {ok, desde_ts, ultimo_ts, http, motivo, ssl_hasta_ts,
 *           meses: {"YYYY-MM": {chequeos, fallidos, dias: {"DD": 1}}},
 *           caidas: [{desde, hasta, motivo}], aviso_pendiente: {desde, hasta}|null, aviso_ts}
 *
 * Las visitas y los errores del mes los suma err/log.php (misma máquina) en
 * err/data/visitas-YYYY-MM.json y err/data/errores-YYYY-MM.json; qué pasó con
 * cada error lo anota la rutina de Claude en err/data/estados.json.
 *
 * Fechas siempre en hora argentina (UTC-3 fijo), como el resto del bot.
 */

require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/webs-bajas.php';    // las webs dadas de baja no se monitorean (16-nov)
require_once __DIR__ . '/renovacion.php';   // wabot_renovacion_clave / _nombre: el chat para un teléfono del admin
require_once __DIR__ . '/webs-cambios.php';  // los cambios que Claude le hace a cada web (10-dic)

const WABOT_WEBS_ARCHIVO = WABOT_DATA . '/webs.json';
const WABOT_WEBS_MONITOR = WABOT_DATA . '/webs-estado.json';
// Lo que escribe err/log.php: visitas-YYYY-MM.json, errores-YYYY-MM.json, estados.json.
const WABOT_WEBS_ERR_DATA = __DIR__ . '/../err/data';
// El reporte sale desde el día 1 de cada mes, de 10 a 20 h, y cuenta el mes anterior.
const WABOT_WEBS_REPORTE_DIA = 1;
const WABOT_WEBS_HORA_DESDE = 10;
const WABOT_WEBS_HORA_HASTA = 20;
// Sin al menos tantos días monitoreados no hay reporte de ese mes (el primero sale completo, no a medias).
const WABOT_WEBS_REPORTE_MIN_DIAS = 15;
// Una caída más corta que esto no se le cuenta al cliente (Pablo igual recibe el push).
const WABOT_WEBS_CAIDA_MIN = 20 * 60;
// Y tiene que haber fallado en tantos chequeos seguidos (cada media hora). Con uno solo no se sabe si
// estuvo caída 30 minutos o 10 segundos: el 8-nov un pico de 508 en el plan de las tiendas, que el
// chequeo agarró una vez, les llegó a 16 clientes como caída de media hora (Pablo, 9-nov).
const WABOT_WEBS_CAIDA_CHEQUEOS = 2;
// Cuántas webs se piden a la vez: unas 45 están en el mismo plan de Hostinger, y pedirlas todas juntas
// le suma 45 procesos de golpe a un plan que ya anda cerca del tope (el 508 es justo eso).
const WABOT_WEBS_A_LA_VEZ = 6;
// 9-dic: Pablo no quiere más el aviso «la web dejó de responder… ya estaba funcionando otra vez»
// al cliente (salió a Viajar Sostenible / Periodismo Turístico). Candado aparte de Ajustes: aunque
// la plantilla quede prendida en bot-config.json, en producción no sale. Los tests pasan $enviar.
const WABOT_WEBS_AVISO_CAIDA_CLIENTE = false;
// 10-dic (Pablo: «que el bot mande mensaje a clientes una vez al mes, si no pidieron cambios ese mes, por si
// necesitan hacer alguna modificación»): a los WABOT_WEBS_CAMBIOS_DIAS días de arrancar el ciclo del plan
// mensual (el mismo ciclo de «Cambio del mes» del admin), si el cambio incluido sigue sin usarse, sale
// `aviso_cambios_mes`. Con 20 todavía le quedan unos 10 días para pedirlo. Una vez por ciclo y por cliente.
const WABOT_WEBS_CAMBIOS_DIAS = 20;
// 12-dic: del 1 a este día de diciembre el aviso sale con la oferta del diseño navideño (`aviso_cambios_navidad`), si está activa.
const WABOT_WEBS_CAMBIOS_NAVIDAD_HASTA = 22;
// «Ya tuvo su cambio» lo da la casilla «Cambio del mes» del admin o, desde el mismo 10-dic (Pablo: «yo no
// marco esas casillas, marcalas vos con cada cambio que hacemos»), una marca de webs-cambios.php, que
// Claude anota por SSH con cada cambio que le hace a la web de un cliente.
// Entre un aviso de caída y otro a la misma web, por lo menos un día.
const WABOT_WEBS_AVISO_CADA = 86400;
// Y a un mismo cliente, como mucho uno por mes (Pablo, 9-nov: el 8-nov un 508 de media hora
// del hosting les llegó a 16 clientes; más de uno por mes ya es molestar).
const WABOT_WEBS_AVISO_CLIENTE_CADA = 30 * 86400;
// Una lista que el admin no actualiza hace más de esto puede tener bajas que el bot no sabe.
const WABOT_WEBS_LISTA_VIEJA = 35 * 86400;
const WABOT_WEBS_UA = 'Mozilla/5.0 (compatible; GokywebsMonitor/1.0; +https://gokywebs.com)';

/* ─────────────────── Estado en disco ─────────────────── */

// Los tests las apuntan a archivos temporales (10-dic, la prueba de la carrera admin ↔ cron).
function wabot_webs_archivo() {
    return (string)($GLOBALS['WABOT_TEST_WEBS_ARCHIVO'] ?? WABOT_WEBS_ARCHIVO);
}
function wabot_webs_monitor_archivo() {
    return (string)($GLOBALS['WABOT_TEST_WEBS_MONITOR'] ?? WABOT_WEBS_MONITOR);
}

// Los campos {id: registro} de webs.json, para guardar fusionando (wabot_estado_fusionar, 10-dic).
const WABOT_WEBS_MAPAS = ['reportes', 'cambios'];

function wabot_webs_estado() {
    $j = json_decode((string)@file_get_contents(wabot_webs_archivo()), true);
    if (!is_array($j)) $j = [];
    return [
        'lista'    => array_values(array_filter((array)($j['lista'] ?? []), 'is_array')),
        'sync_ts'  => (int)($j['sync_ts'] ?? 0),
        'reportes' => (array)($j['reportes'] ?? []),
        'cambios'  => (array)($j['cambios'] ?? []),   // {id: {ciclo: "YYYY-MM-DD", ts, ok, resultado}}: el aviso de cambios de cada ciclo
        'aviso_vieja_ts' => (int)($j['aviso_vieja_ts'] ?? 0),
    ];
}

function wabot_webs_guardar(array $estado) {
    return wabot_json_guardar_atomico(wabot_webs_archivo(), $estado);
}

function wabot_webs_monitor() {
    $j = json_decode((string)@file_get_contents(wabot_webs_monitor_archivo()), true);
    return is_array($j) ? $j : [];
}

function wabot_webs_monitor_guardar(array $monitor) {
    return wabot_json_guardar_atomico(wabot_webs_monitor_archivo(), $monitor);
}

/** "https://www.Panadería.com.ar/inicio" → "panadería.com.ar"; '' si no parece un dominio. */
function wabot_webs_dominio($raw) {
    $d = mb_strtolower(trim((string)$raw));
    $d = preg_replace('#^[a-z]+://#', '', $d);
    $d = preg_replace('/^www\./', '', $d);
    $d = (string)preg_split('#[/?\#:\s]#', $d)[0];
    if ($d === '' || strlen($d) > 80 || !preg_match('/^[\p{L}\p{N}]([\p{L}\p{N}.-]*[\p{L}\p{N}])?\.[\p{L}]{2,}$/u', $d)) return '';
    if (preg_match('/\.(test|local|localhost|internal)$/', $d)) return '';
    return $d;
}

/** Limpia una fila que manda el admin; null si no sirve. */
function wabot_webs_fila($f) {
    if (!is_array($f)) return null;
    $id = trim((string)($f['id'] ?? ''));
    if (!preg_match('/^(mantenimiento|clientes):[A-Za-z0-9_-]{1,64}$/', $id)) return null;
    $limpio = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$s)), 0, $max); };
    $desde = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($f['desde'] ?? '')) ? (string)$f['desde'] : '';
    $dia = function ($k) use ($f) { return preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($f[$k] ?? '')) ? (string)$f[$k] : ''; };
    return [
        'id'      => $id,
        'tel'     => preg_replace('/\D+/', '', (string)($f['tel'] ?? '')),
        'persona' => $limpio($f['persona'] ?? '', 60),
        'negocio' => $limpio($f['negocio'] ?? '', 80),
        'dominio' => wabot_webs_dominio($f['dominio'] ?? ''),
        'plan'    => ($f['plan'] ?? '') === 'anual' ? 'anual' : 'mensual',
        'desde'   => $desde,
        // El ciclo del «Cambio del mes» (admin: mantCurrentPeriod) y si ya lo usó; solo el plan mensual lo tiene.
        'ciclo'     => ($f['plan'] ?? '') === 'anual' ? '' : $dia('ciclo'),
        'ciclo_fin' => ($f['plan'] ?? '') === 'anual' ? '' : $dia('ciclo_fin'),
        'cambio'    => !empty($f['cambio']),
    ];
}

/** Lo que manda el admin. Devuelve el estado guardado. */
function wabot_webs_sync(array $lista, $ahora = null) {
    // 10-dic: bajo el mismo candado que el cron (renovacion.php, wabot_estado_con_candado).
    return wabot_estado_con_candado('webs', function () use ($lista, $ahora) {
        $estado = wabot_webs_estado();
        $estado['lista'] = array_values(array_filter(array_map('wabot_webs_fila', $lista)));
        $estado['sync_ts'] = $ahora ?? time();
        $estado['aviso_vieja_ts'] = 0;
        // Los reportes de los que ya no están en la lista no hacen falta.
        $ids = array_column($estado['lista'], 'id');
        $estado['reportes'] = array_intersect_key($estado['reportes'], array_flip($ids));
        $estado['cambios'] = array_intersect_key((array)($estado['cambios'] ?? []), array_flip($ids));
        wabot_webs_guardar($estado);
        return $estado;
    });
}

/* ─────────────────── Fechas (hora argentina) ─────────────────── */

function wabot_webs_local($ts) { return (int)$ts - 3 * 3600; }
function wabot_webs_dia($ts)   { return gmdate('Y-m-d', wabot_webs_local($ts)); }
function wabot_webs_mes($ts)   { return gmdate('Y-m', wabot_webs_local($ts)); }

/** "2026-10" → "2026-09". */
function wabot_webs_mes_anterior($mes) {
    [$a, $m] = array_map('intval', explode('-', $mes));
    return sprintf('%04d-%02d', $m === 1 ? $a - 1 : $a, $m === 1 ? 12 : $m - 1);
}

function wabot_webs_mes_nombre($mes) {
    $nombres = [1 => 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return $nombres[(int)substr($mes, 5, 2)] ?? $mes;
}

function wabot_webs_hora_texto($ts) {
    $l = wabot_webs_local($ts);
    return (int)gmdate('G', $l) . ':' . gmdate('i', $l);
}

/** "hoy a las 15:00", "ayer a las 23:30", "el 3/11 a las 23:30". */
function wabot_webs_cuando_texto($ts, $ahora) {
    $dia = wabot_webs_dia($ts);
    $hoy = wabot_webs_dia($ahora);
    $ayer = wabot_webs_dia($ahora - 86400);
    $hora = wabot_webs_hora_texto($ts);
    if ($dia === $hoy) return "hoy a las $hora";
    if ($dia === $ayer) return "ayer a las $hora";
    return 'el ' . (int)substr($dia, 8, 2) . '/' . (int)substr($dia, 5, 2) . " a las $hora";
}

/** 1800 → "30 minutos"; 9000 → "2 horas y 30 minutos"; 97200 → "1 día y 3 horas". */
function wabot_webs_duracion_texto($seg) {
    $min = max(1, (int)round($seg / 60));
    $plural = function ($n, $uno, $varios) { return $n . ' ' . ($n === 1 ? $uno : $varios); };
    if ($min < 60) return $plural($min, 'minuto', 'minutos');
    $h = intdiv($min, 60); $m = $min % 60;
    if ($h < 24) return $plural($h, 'hora', 'horas') . ($m ? ' y ' . $plural($m, 'minuto', 'minutos') : '');
    $d = intdiv($h, 24); $h = $h % 24;
    return $plural($d, 'día', 'días') . ($h ? ' y ' . $plural($h, 'hora', 'horas') : '');
}

function wabot_webs_numero($n) {
    return number_format((int)$n, 0, ',', '.');
}

/* ─────────────────── Monitoreo ─────────────────── */

/**
 * Pide la portada de cada dominio por https, de a WABOT_WEBS_A_LA_VEZ. Devuelve, por
 * dominio: ['ok' => bool, 'http' => int, 'motivo' => '', 'ssl_hasta' => ts|0].
 * Una web "ok" responde 2xx/3xx con el certificado válido y no es la página de
 * cuenta suspendida de Hostinger.
 */
function wabot_webs_pedir(array $dominios) {
    $out = [];
    if (!$dominios) return $out;
    $nuevo = function ($d) {
        $ch = curl_init('https://' . $d . '/');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS      => 5,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 25,
            CURLOPT_USERAGENT      => WABOT_WEBS_UA,
            CURLOPT_ENCODING       => '',
            CURLOPT_CERTINFO       => true,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => ['Accept: text/html,*/*;q=0.8', 'Accept-Language: es-AR,es;q=0.9'],
        ]);
        return $ch;
    };
    // Ventana: entran de a WABOT_WEBS_A_LA_VEZ y la siguiente se suma cuando termina una. Así el
    // tiempo de espera de cada una corre desde que se pide, no desde que entró a la cola.
    $cola = array_values($dominios);
    $mh = curl_multi_init();
    $activas = [];   // spl_object_id => [dominio, handle]
    $sumar = function () use (&$cola, &$activas, $mh, $nuevo) {
        while ($cola && count($activas) < WABOT_WEBS_A_LA_VEZ) {
            $d = array_shift($cola);
            $ch = $nuevo($d);
            curl_multi_add_handle($mh, $ch);
            $activas[spl_object_id($ch)] = [$d, $ch];
        }
    };
    $sumar();
    while ($activas) {
        $st = curl_multi_exec($mh, $corriendo);
        if ($st !== CURLM_OK) break;
        // En multi, curl_errno() no sirve: el código de cada pedido llega por curl_multi_info_read().
        while ($info = curl_multi_info_read($mh)) {
            $id = spl_object_id($info['handle']);
            if (!isset($activas[$id])) continue;
            [$d, $ch] = $activas[$id];
            $out[$d] = wabot_webs_respuesta($ch, (int)$info['result']);
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);
            unset($activas[$id]);
        }
        $sumar();
        if ($activas && $corriendo) curl_multi_select($mh, 1.0);
    }
    // Lo que quedó sin respuesta (multi roto): como error de conexión.
    foreach ($activas as [$d, $ch]) {
        $out[$d] = wabot_webs_respuesta($ch, curl_errno($ch) ?: 7);
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    foreach ($cola as $d) $out[$d] = wabot_webs_resultado(7, '', 0, '');
    curl_multi_close($mh);
    // En el orden en que se pidieron.
    $orden = [];
    foreach ($dominios as $d) if (isset($out[$d])) $orden[$d] = $out[$d];
    return $orden;
}

/** El resultado de un pedido terminado. */
function wabot_webs_respuesta($ch, $errno) {
    $sslHasta = 0;
    $certs = curl_getinfo($ch, CURLINFO_CERTINFO);
    if (is_array($certs) && isset($certs[0]['Expire date'])) {
        $t = strtotime((string)$certs[0]['Expire date']);
        if ($t) $sslHasta = $t;
    }
    return wabot_webs_resultado((int)$errno, curl_error($ch), (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE), (string)curl_multi_getcontent($ch), $sslHasta);
}

/** Interpreta una respuesta; separado de curl para probarlo sin red. */
function wabot_webs_resultado($errno, $error, $http, $body, $sslHasta = 0) {
    $r = ['ok' => false, 'http' => (int)$http, 'motivo' => '', 'ssl_hasta' => (int)$sslHasta];
    if ($errno !== 0) {
        // Códigos de libcurl: 6 DNS, 7 conectar, 28 tiempo, 35/51/58/60 SSL.
        if ($errno === 6) $r['motivo'] = 'el dominio no resuelve (DNS)';
        elseif ($errno === 7) $r['motivo'] = 'no se pudo conectar';
        elseif ($errno === 28) $r['motivo'] = 'no responde (tiempo de espera agotado)';
        elseif (in_array($errno, [35, 51, 58, 60], true)) $r['motivo'] = 'certificado de seguridad inválido';
        else $r['motivo'] = 'error de conexión' . ($error !== '' ? ' (' . mb_substr((string)$error, 0, 60) . ')' : '');
        return $r;
    }
    if ($http >= 500) { $r['motivo'] = "error $http del servidor"; return $r; }
    if ($http >= 400) { $r['motivo'] = "error $http"; return $r; }
    if ($http < 200)  { $r['motivo'] = 'sin respuesta'; return $r; }
    // La página de Hostinger cuando la cuenta está suspendida responde 200.
    if (preg_match('/(website|site|account|sitio|cuenta)\s+(is|has been|está|fue)\s+suspend/iu', $body)) {
        $r['motivo'] = 'cuenta suspendida en el hosting';
        return $r;
    }
    $r['ok'] = true;
    return $r;
}

function wabot_webs_estado_dominio_nuevo() {
    return ['ok' => null, 'desde_ts' => 0, 'ultimo_ts' => 0, 'http' => 0, 'motivo' => '', 'ssl_hasta_ts' => 0,
            'meses' => [], 'caidas' => [], 'aviso_pendiente' => null, 'aviso_ts' => 0];
}

/** El negocio (o la persona) de un dominio, para los avisos a Pablo. */
function wabot_webs_quien(array $lista, $dominio) {
    foreach ($lista as $f) {
        if ($f['dominio'] !== $dominio) continue;
        if ($f['negocio'] !== '') return $f['negocio'];
        if ($f['persona'] !== '') return $f['persona'];
    }
    return $dominio;
}

/**
 * Una pasada de monitoreo. $pedir(dominios) reemplaza la red en los tests;
 * $avisar(titulo, cuerpo) es el push a Pablo. Devuelve el monitor actualizado
 * y qué pasó. El aviso al cliente lo manda wabot_webs_avisos_correr().
 */
function wabot_webs_chequear(array $lista, $ahora, array $monitor, $pedir = null, $avisar = null) {
    $pedir  = $pedir ?? 'wabot_webs_pedir';
    $avisar = $avisar ?? function ($t, $c) { return wabot_push_enviar($t, $c, ['link' => 'https://www.gokywebs.com/admin/dashboard.html']); };
    $res = ['chequeadas' => 0, 'caidas' => [], 'volvieron' => [], 'siguen_caidas' => []];

    $dominios = array_values(array_unique(array_filter(array_column($lista, 'dominio'))));
    if (!$dominios) return ['monitor' => $monitor] + $res;

    $r = $pedir($dominios);
    // Un corte de un segundo no es una caída: lo que falló se vuelve a pedir antes de darlo por caído.
    $fallidos = array_keys(array_filter($r, function ($x) { return empty($x['ok']); }));
    if ($fallidos) {
        if (empty($GLOBALS['WABOT_TEST_SIN_RED'])) sleep(5);
        foreach ($pedir($fallidos) as $d => $x) $r[$d] = $x;
    }

    $mes = wabot_webs_mes($ahora);
    $dia = substr(wabot_webs_dia($ahora), 8, 2);
    foreach ($dominios as $d) {
        $x = $r[$d] ?? null;
        if (!is_array($x)) continue;
        $res['chequeadas']++;
        $e = is_array($monitor[$d] ?? null) ? $monitor[$d] + wabot_webs_estado_dominio_nuevo() : wabot_webs_estado_dominio_nuevo();
        $m = (array)($e['meses'][$mes] ?? ['chequeos' => 0, 'fallidos' => 0, 'dias' => []]);
        $m['chequeos'] = (int)$m['chequeos'] + 1;
        if (!$x['ok']) $m['fallidos'] = (int)$m['fallidos'] + 1;
        $m['dias'][$dia] = 1;
        $e['meses'][$mes] = $m;
        // Solo el mes actual y el anterior: el reporte no mira más atrás.
        $e['meses'] = array_intersect_key($e['meses'], array_flip([$mes, wabot_webs_mes_anterior($mes)]));
        $e['http'] = $x['http'];
        $e['motivo'] = $x['motivo'];
        if ($x['ssl_hasta'] > 0) $e['ssl_hasta_ts'] = $x['ssl_hasta'];
        $quien = wabot_webs_quien($lista, $d);

        if ($x['ok'] && $e['ok'] === false) {
            // Volvió.
            $desde = (int)$e['desde_ts'];
            $duro = $ahora - $desde;
            $e['caidas'][] = ['desde' => $desde, 'hasta' => $ahora, 'motivo' => (string)($e['motivo_caida'] ?? '')];
            $e['caidas'] = array_slice($e['caidas'], -30);
            // Sin el contador (caídas de antes del 9-nov) se avisa como antes.
            $fallos = (int)($e['fallos_seguidos'] ?? WABOT_WEBS_CAIDA_CHEQUEOS);
            if ($duro >= WABOT_WEBS_CAIDA_MIN && $fallos >= WABOT_WEBS_CAIDA_CHEQUEOS) $e['aviso_pendiente'] = ['desde' => $desde, 'hasta' => $ahora];
            // Que volvió no se avisa (Pablo, 2-nov: solo lo que pide algo de él); la caída sí.
            $res['volvieron'][] = $d;
            unset($e['motivo_caida'], $e['fallos_seguidos']);
        } elseif (!$x['ok'] && $e['ok'] !== false) {
            // Se cayó (o nunca respondió).
            $e['motivo_caida'] = $x['motivo'];
            $e['fallos_seguidos'] = 1;
            $avisar('Se cayó la web de ' . $quien, $d . ': ' . $x['motivo'] . '. Te aviso cuando vuelva.');
            $res['caidas'][] = $d;
        } elseif (!$x['ok']) {
            $e['fallos_seguidos'] = (int)($e['fallos_seguidos'] ?? 1) + 1;
            $res['siguen_caidas'][] = $d;
        }
        // Solo lo que falla o cambia queda en el log: 36 webs cada media hora serían 1.700 líneas por día.
        if (!$x['ok'] || $x['ok'] !== $e['ok']) wabot_log('web_chequeo', ['dominio' => $d, 'ok' => $x['ok'], 'http' => $x['http'], 'motivo' => $x['motivo']]);
        if ($x['ok'] !== $e['ok']) $e['desde_ts'] = $ahora;
        $e['ok'] = $x['ok'];
        $e['ultimo_ts'] = $ahora;
        $monitor[$d] = $e;
    }
    // Lo que ya no está en la lista se olvida.
    $monitor = array_intersect_key($monitor, array_flip($dominios));
    return ['monitor' => $monitor] + $res;
}

/** ¿Hora decente para escribirle a un cliente? */
function wabot_webs_en_horario($ahora) {
    $h = wabot_hora_local($ahora);
    return $h >= WABOT_WEBS_HORA_DESDE && $h < WABOT_WEBS_HORA_HASTA;
}

/**
 * Manda la plantilla $clave a una fila del admin con los valores ya armados.
 * $enviar(clave, fila, valores) reemplaza la red en los tests. Devuelve 'ok',
 * 'sin_chat', 'telefono', 'ambiguo', 'ocupado' o 'error'.
 */
function wabot_webs_enviar(array $f, $plantilla, array $valores, $cfg, $enviar = null) {
    if ($f['tel'] === '') return 'sin_chat';
    $clave = wabot_renovacion_clave($f['tel'], $motivo);
    if ($clave === null) return $motivo === 'ambiguo' ? 'ambiguo' : 'telefono';
    if ($enviar) return $enviar($clave, $f, $valores, $plantilla) ? 'ok' : 'error';

    $lock = wabot_lock_tomar($clave);
    if (!$lock) return 'ocupado';
    try {
        $conv = wabot_conv_load($clave);
        if (trim((string)($conv['nombre_negocio'] ?? '')) === '' && $f['negocio'] !== '') $conv['nombre_negocio'] = $f['negocio'];
        /* 10-dic (Pablo, «sí sí»: como con los avisos de pago, renovacion.php): que el cliente haya pedido hablar con una
         * persona (humano_pedido_ts) ya no frena el reporte mensual ni el aviso de cambios del mes; antes quedaban en
         * 'ocupado' hasta que Pablo le escribiera. Un mensaje suyo sin procesar en la cola sí. El aviso de caída sigue
         * apagado al cliente (WABOT_WEBS_AVISO_CAIDA_CLIENTE). */
        if (wabot_cola_tiene($clave)) return 'ocupado';
        if (!wabot_enviar_plantilla($conv, $plantilla, $cfg, $valores)) return 'error';
        $conv[$plantilla . '_ts'] = time();
        wabot_conv_save($conv);
        return 'ok';
    } finally {
        wabot_lock_soltar($lock);
    }
}

/** "Juan" o el saludo sin nombre (nunca el negocio) para el {{1}} de la plantilla, como en la renovación. */
function wabot_webs_nombre(array $f) {
    return wabot_saludo_nombre($f['persona'], $f['negocio']);
}

/** Cuándo le salió a este cliente el último aviso de caída (lo guarda wabot_webs_enviar en su chat). */
function wabot_webs_ultimo_aviso(array $f) {
    if ($f['tel'] === '') return 0;
    $clave = wabot_renovacion_clave($f['tel'], $motivo);
    if ($clave === null || !wabot_conv_existe($clave)) return 0;
    return (int)(wabot_conv_load($clave)['web_caida_resuelta_ts'] ?? 0);
}

/**
 * Los avisos de caída resuelta que quedaron pendientes: salen en horario, una
 * vez por día por web y como mucho una vez por mes a cada cliente de ese dominio.
 * $ultimo(fila) reemplaza la lectura del chat en los tests.
 */
function wabot_webs_avisos_correr(array $lista, $ahora, array $monitor, $cfg, $enviar = null, $avisar = null, $ultimo = null) {
    $ultimo = $ultimo ?? 'wabot_webs_ultimo_aviso';
    $res = ['enviados' => 0, 'fallidos' => 0, 'salteados' => 0, 'detalle' => []];
    $p = wabot_plantilla_config('web_caida_resuelta', $cfg);
    $activa = $p !== null && (!array_key_exists('automatico', $p) || !empty($p['automatico']));
    if (!WABOT_WEBS_AVISO_CAIDA_CLIENTE && $enviar === null) $activa = false;
    foreach ($monitor as $d => $e) {
        if (!is_array($e) || empty($e['aviso_pendiente'])) continue;
        if (!$activa) { $monitor[$d]['aviso_pendiente'] = null; continue; }
        if (!wabot_webs_en_horario($ahora)) continue;
        $av = $e['aviso_pendiente'];
        $monitor[$d]['aviso_pendiente'] = null;
        // Una web que se cae seguido no bombardea al cliente: un aviso por día.
        if ($ahora - (int)($e['aviso_ts'] ?? 0) < WABOT_WEBS_AVISO_CADA) continue;
        $monitor[$d]['aviso_ts'] = $ahora;
        foreach ($lista as $f) {
            if ($f['dominio'] !== $d) continue;
            if ($ahora - (int)$ultimo($f) < WABOT_WEBS_AVISO_CLIENTE_CADA) {
                $res['salteados']++;
                $res['detalle'][] = ['id' => $f['id'], 'dominio' => $d, 'resultado' => 'mes'];
                wabot_log('web_caida_aviso', ['id' => $f['id'], 'dominio' => $d, 'resultado' => 'mes']);
                continue;
            }
            $valores = [
                'nombre'  => wabot_webs_nombre($f),
                'negocio' => $f['negocio'] !== '' ? $f['negocio'] : 'tu negocio',
                'desde'   => wabot_webs_cuando_texto((int)$av['desde'], $ahora),
                'hasta'   => wabot_webs_cuando_texto((int)$av['hasta'], $ahora),
            ];
            $r = wabot_webs_enviar($f, 'web_caida_resuelta', $valores, $cfg, $enviar);
            $res['detalle'][] = ['id' => $f['id'], 'dominio' => $d, 'resultado' => $r];
            if ($r === 'ok') $res['enviados']++; else $res['fallidos']++;
            wabot_log('web_caida_aviso', ['id' => $f['id'], 'dominio' => $d, 'resultado' => $r]);
        }
    }
    return ['monitor' => $monitor] + $res;
}

/* ─────────────────── Reporte mensual ─────────────────── */

function wabot_webs_err_leer($nombre) {
    $f = WABOT_WEBS_ERR_DATA . '/' . $nombre;
    if (!is_file($f)) return [];
    $j = json_decode((string)@file_get_contents($f), true);
    return is_array($j) ? $j : [];
}

/** Lo que err/log.php y la rutina de Claude dejaron del mes: visitas, errores y estados. */
function wabot_webs_err_datos($mes) {
    return [
        'visitas' => wabot_webs_err_leer("visitas-$mes.json"),
        'errores' => wabot_webs_err_leer("errores-$mes.json"),
        'estados' => wabot_webs_err_leer('estados.json'),
    ];
}

/**
 * Lo de err/data de un dominio aunque esté escrito distinto: err.js anota el
 * host del navegador (avanzamás.com.ar llega como xn--avanzams-fza.com.ar) y
 * la ficha puede tenerlo sin tilde o con www. (Pablo, 6-nov: avanzamás iba a
 * salir «sin visitas registradas» con 45 en el mes).
 */
function wabot_webs_dominio_clave($d) {
    $d = strtolower(trim((string)$d));
    if (strpos($d, 'www.') === 0) $d = substr($d, 4);
    $labels = [];
    foreach (explode('.', $d) as $l) {
        if (strpos($l, 'xn--') === 0) {
            $u = function_exists('idn_to_utf8') ? @idn_to_utf8($l, 0, defined('INTL_IDNA_VARIANT_UTS46') ? INTL_IDNA_VARIANT_UTS46 : 0) : false;
            if (!is_string($u) || $u === '') $u = wabot_webs_punycode_decode(substr($l, 4));
            if (is_string($u) && $u !== '') $l = $u;
        }
        $labels[] = $l;
    }
    $d = implode('.', $labels);
    $d = strtr($d, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
                    'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u', 'Ü' => 'u', 'Ñ' => 'n']);
    return $d;
}

/** RFC 3492, solo para leer dominios con tilde cuando PHP no trae intl. */
function wabot_webs_punycode_decode($in) {
    $n = 128; $i = 0; $bias = 72; $out = [];
    $pos = strrpos($in, '-');
    if ($pos !== false) {
        for ($j = 0; $j < $pos; $j++) $out[] = ord($in[$j]);
        $in = substr($in, $pos + 1);
    }
    $len = strlen($in); $k0 = 0;
    while ($k0 < $len) {
        $oldi = $i; $w = 1;
        for ($k = 36; ; $k += 36) {
            if ($k0 >= $len) return false;
            $c = ord($in[$k0++]);
            if ($c >= 48 && $c <= 57) $digit = $c - 22;
            elseif ($c >= 97 && $c <= 122) $digit = $c - 97;
            elseif ($c >= 65 && $c <= 90) $digit = $c - 65;
            else return false;
            $i += $digit * $w;
            $t = $k <= $bias ? 1 : ($k >= $bias + 26 ? 26 : $k - $bias);
            if ($digit < $t) break;
            $w *= 36 - $t;
        }
        $num = count($out) + 1;
        $delta = $oldi === 0 ? intdiv($i - $oldi, 700) : intdiv($i - $oldi, 2);
        $delta += intdiv($delta, $num);
        for ($kk = 0; $delta > 455; $kk += 36) $delta = intdiv($delta, 35);
        $bias = $kk + intdiv(36 * $delta, $delta + 38);
        $n += intdiv($i, $num);
        $i %= $num;
        array_splice($out, $i, 0, [$n]);
        $i++;
    }
    $s = '';
    foreach ($out as $cp) $s .= mb_chr($cp, 'UTF-8');
    return $s;
}

/** La entrada de visitas-/errores-AAAA-MM.json de un dominio (con o sin tilde, www., punycode). */
function wabot_webs_err_de(array $tabla, $dominio) {
    if (is_array($tabla[$dominio] ?? null)) return $tabla[$dominio];
    $clave = wabot_webs_dominio_clave($dominio);
    foreach ($tabla as $k => $v) {
        if (is_array($v) && wabot_webs_dominio_clave($k) === $clave) return $v;
    }
    return [];
}

/**
 * Los cuatro renglones del reporte de un dominio para un mes, con los textos
 * listos para la plantilla, o null si ese mes no se monitoreó.
 */
function wabot_webs_reporte_datos($dominio, $mes, array $monitor, array $err) {
    $e = is_array($monitor[$dominio] ?? null) ? $monitor[$dominio] : null;
    $m = is_array($e['meses'][$mes] ?? null) ? $e['meses'][$mes] : null;
    $chequeos = (int)($m['chequeos'] ?? 0);
    if (!$e || $chequeos === 0) return null;
    $fallidos = (int)($m['fallidos'] ?? 0);
    $dias = count((array)($m['dias'] ?? []));

    $pct = 100 * ($chequeos - $fallidos) / $chequeos;
    $caidas = array_values(array_filter((array)($e['caidas'] ?? []), function ($c) use ($mes) {
        return is_array($c) && wabot_webs_mes((int)($c['desde'] ?? 0)) === $mes;
    }));
    if ($fallidos === 0) {
        $disponibilidad = '100 % (online todo el mes)';
    } else {
        $pctTxt = number_format($pct, $pct >= 99.95 ? 0 : 1, ',', '.') . ' %';
        $n = count($caidas);
        if ($n === 1) {
            $duro = wabot_webs_duracion_texto((int)$caidas[0]['hasta'] - (int)$caidas[0]['desde']);
            $disponibilidad = "$pctTxt (una caída de $duro, ya resuelta)";
        } elseif ($n > 1) {
            $disponibilidad = "$pctTxt ($n caídas cortas, ya resueltas)";
        } else {
            $disponibilidad = "$pctTxt (hubo momentos sin respuesta, ya resueltos)";
        }
    }

    $visitas = (int)(wabot_webs_err_de((array)($err['visitas'] ?? []), $dominio)['total'] ?? 0);
    $visitasTxt = $visitas === 0 ? 'sin visitas registradas'
        : wabot_webs_numero($visitas) . ($visitas === 1 ? ' visita' : ' visitas');

    $grupos = array_keys((array)(wabot_webs_err_de((array)($err['errores'] ?? []), $dominio)['grupos'] ?? []));
    $n = count($grupos);
    if ($n === 0) {
        $erroresTxt = 'ninguno detectado';
    } else {
        $corregidos = 0; $revisados = 0;
        foreach ($grupos as $h) {
            $estado = (string)($err['estados'][$h]['estado'] ?? '');
            if (in_array($estado, ['pr', 'rama'], true)) $corregidos++;
            elseif (in_array($estado, ['descartado', 'no_reproduce', 'sin_repo'], true)) $revisados++;
        }
        $pendientes = $n - $corregidos - $revisados;
        $partes = [];
        if ($corregidos) $partes[] = $corregidos === $n ? ($n === 1 ? 'ya corregido' : "los $n ya corregidos") : "$corregidos " . ($corregidos === 1 ? 'corregido' : 'corregidos');
        if ($revisados)  $partes[] = $revisados === $n ? ($n === 1 ? 'revisado, sin impacto para los visitantes' : 'revisados, sin impacto para los visitantes') : "$revisados " . ($revisados === 1 ? 'revisado sin impacto' : 'revisados sin impacto');
        if ($pendientes) $partes[] = $pendientes === $n ? 'en revisión' : "$pendientes en revisión";
        $erroresTxt = $n . ($n === 1 ? ' detectado' : ' detectados') . ', ' . implode(', ', $partes);
    }

    $ssl = (int)($e['ssl_hasta_ts'] ?? 0);
    $sslTxt = $ssl > 0 ? 'vigente hasta el ' . gmdate('d/m/Y', wabot_webs_local($ssl)) : ($e['ok'] ? 'vigente' : 'sin datos');

    return [
        'disponibilidad' => $disponibilidad, 'visitas' => $visitasTxt, 'errores' => $erroresTxt, 'ssl' => $sslTxt,
        'dias' => $dias, 'pct' => round($pct, 2), 'visitas_n' => $visitas, 'errores_n' => $n, 'caidas_n' => count($caidas),
    ];
}

/**
 * La corrida del reporte. Para los tests: $estado y $monitor (sin disco), $err
 * (lo de err/data), $enviar y $avisar. Devuelve qué hizo y el estado nuevo.
 */
function wabot_webs_reporte_correr($cfg, $ahora, array $estado, array $monitor, $err = null, $enviar = null, $avisar = null) {
    $res = ['revisados' => 0, 'enviados' => 0, 'fallidos' => 0, 'sin_datos' => 0, 'detalle' => []];
    $p = wabot_plantilla_config('reporte_mensual_web', $cfg);
    if ($p === null || (array_key_exists('automatico', $p) && empty($p['automatico']))) return $res + ['apagado' => true, 'estado' => $estado];
    if ((int)substr(wabot_webs_dia($ahora), 8, 2) < WABOT_WEBS_REPORTE_DIA || !wabot_webs_en_horario($ahora)) return $res + ['estado' => $estado];
    if (!$estado['lista']) return $res + ['estado' => $estado];
    $avisar = $avisar ?? function ($t, $c) { return wabot_push_enviar($t, $c, ['link' => 'https://www.gokywebs.com/admin/dashboard.html']); };

    $mes = wabot_webs_mes_anterior(wabot_webs_mes($ahora));
    $err = $err ?? wabot_webs_err_datos($mes);
    $mesNombre = wabot_webs_mes_nombre($mes);
    $fallas = [];
    foreach ($estado['lista'] as $f) {
        if ((string)($estado['reportes'][$f['id']]['mes'] ?? '') === $mes) continue;
        $res['revisados']++;
        if ($f['dominio'] === '') {
            $estado['reportes'][$f['id']] = ['mes' => $mes, 'ts' => $ahora, 'ok' => false, 'resultado' => 'sin_dominio'];
            $res['sin_datos']++;
            continue;
        }
        $e = $monitor[$f['dominio']] ?? null;
        // Caída en este momento: el reporte espera a que vuelva (la próxima pasada).
        if (is_array($e) && $e['ok'] === false) continue;
        $datos = wabot_webs_reporte_datos($f['dominio'], $mes, $monitor, $err);
        if ($datos === null || $datos['dias'] < WABOT_WEBS_REPORTE_MIN_DIAS) {
            $estado['reportes'][$f['id']] = ['mes' => $mes, 'ts' => $ahora, 'ok' => false, 'resultado' => $datos === null ? 'sin_datos' : 'pocos_datos'];
            $res['sin_datos']++;
            continue;
        }
        $valores = [
            'nombre'         => wabot_webs_nombre($f),
            'mes'            => $mesNombre,
            'negocio'        => $f['negocio'] !== '' ? $f['negocio'] : 'tu negocio',
            'disponibilidad' => $datos['disponibilidad'],
            'visitas'        => $datos['visitas'],
        ];
        $r = wabot_webs_enviar($f, 'reporte_mensual_web', $valores, $cfg, $enviar);
        if ($r === 'ocupado') continue;   // otro proceso tiene el chat: la próxima pasada
        $estado['reportes'][$f['id']] = ['mes' => $mes, 'ts' => $ahora, 'ok' => $r === 'ok', 'resultado' => $r];
        $res['detalle'][] = ['id' => $f['id'], 'dominio' => $f['dominio'], 'resultado' => $r];
        wabot_log('web_reporte', ['id' => $f['id'], 'dominio' => $f['dominio'], 'resultado' => $r, 'mes' => $mes]);
        if ($r === 'ok') {
            $res['enviados']++;
        } else {
            $res['fallidos']++;
            $motivos = ['sin_chat' => 'sin teléfono', 'telefono' => 'teléfono raro', 'ambiguo' => 'dos chats con ese número', 'error' => 'WhatsApp no lo aceptó'];
            $fallas[] = ($f['negocio'] !== '' ? $f['negocio'] : ($f['persona'] !== '' ? $f['persona'] : $f['dominio'])) . ' (' . ($motivos[$r] ?? $r) . ')';
        }
    }
    // Solo si alguno no salió (Pablo, 2-nov: solo lo que pide algo de él).
    if ($fallas) {
        $avisar('Reporte mensual sin enviar', 'No salió el resumen de ' . $mesNombre . ' a: ' . implode(', ', $fallas) . '. Escribiles a mano.');
    }
    return $res + ['estado' => $estado];
}

/**
 * El aviso mensual de cambios: a cada cliente del plan mensual que a los WABOT_WEBS_CAMBIOS_DIAS días de
 * arrancar su ciclo todavía no usó el cambio incluido, `aviso_cambios_mes` («si necesitás algún cambio en
 * la web, escribime»). Una vez por ciclo. «Usó el cambio» = la casilla del admin o una marca de
 * webs-cambios.php ($ultimas: {dominio: ts}, del disco si no se pasa). Devuelve qué hizo y el estado nuevo.
 */
function wabot_webs_cambios_correr($cfg, $ahora, array $estado, $enviar = null, $avisar = null, ?array $ultimas = null) {
    $res = ['revisados' => 0, 'enviados' => 0, 'fallidos' => 0, 'detalle' => []];
    $p = wabot_plantilla_config('aviso_cambios_mes', $cfg);
    if ($p === null || (array_key_exists('automatico', $p) && empty($p['automatico']))) return $res + ['apagado' => true, 'estado' => $estado];
    if (!wabot_webs_en_horario($ahora) || !$estado['lista']) return $res + ['estado' => $estado];
    $avisar = $avisar ?? function ($t, $c) { return wabot_push_enviar($t, $c, ['link' => 'https://www.gokywebs.com/admin/dashboard.html']); };
    if (!isset($estado['cambios']) || !is_array($estado['cambios'])) $estado['cambios'] = [];
    $ultimas = $ultimas ?? wabot_cambios_ultimas();

    $hoy = wabot_webs_dia($ahora);
    $hoyTs = strtotime($hoy . ' 00:00:00 UTC');
    // Del 1 al 22 de diciembre, con la oferta del diseño navideño si esa plantilla está activa (12-dic).
    $plantilla = 'aviso_cambios_mes';
    if (substr($hoy, 5, 2) === '12' && (int)substr($hoy, 8, 2) <= WABOT_WEBS_CAMBIOS_NAVIDAD_HASTA
        && wabot_plantilla_config('aviso_cambios_navidad', $cfg) !== null) $plantilla = 'aviso_cambios_navidad';
    $fallas = [];
    foreach ($estado['lista'] as $f) {
        if ($f['plan'] === 'anual' || $f['ciclo'] === '' || $f['ciclo_fin'] === '') continue;
        // El ciclo de la lista tiene que ser el de hoy (si no, se sincronizó antes de que cambiara).
        if ($hoy < $f['ciclo'] || $hoy >= $f['ciclo_fin']) continue;
        if (($hoyTs - strtotime($f['ciclo'] . ' 00:00:00 UTC')) / 86400 < WABOT_WEBS_CAMBIOS_DIAS) continue;
        if ($f['cambio'] || wabot_cambios_en_ciclo($ultimas, $f['dominio'], $f['ciclo'])) continue;   // ya tuvo su cambio de este ciclo
        if ((string)($estado['cambios'][$f['id']]['ciclo'] ?? '') === $f['ciclo']) continue;   // ya se le avisó
        $res['revisados']++;
        $valores = [
            'nombre'  => wabot_webs_nombre($f),
            'negocio' => $f['negocio'] !== '' ? $f['negocio'] : 'tu negocio',
        ];
        $r = wabot_webs_enviar($f, $plantilla, $valores, $cfg, $enviar);
        if ($r === 'ocupado') continue;   // otro proceso tiene el chat: la próxima pasada
        $estado['cambios'][$f['id']] = ['ciclo' => $f['ciclo'], 'ts' => $ahora, 'ok' => $r === 'ok', 'resultado' => $r];
        $res['detalle'][] = ['id' => $f['id'], 'resultado' => $r];
        wabot_log('web_cambios_aviso', ['id' => $f['id'], 'resultado' => $r, 'ciclo' => $f['ciclo'], 'plantilla' => $plantilla]);
        if ($r === 'ok') {
            $res['enviados']++;
        } else {
            $res['fallidos']++;
            $motivos = ['sin_chat' => 'sin teléfono', 'telefono' => 'teléfono raro', 'ambiguo' => 'dos chats con ese número', 'error' => 'WhatsApp no lo aceptó'];
            $fallas[] = ($f['negocio'] !== '' ? $f['negocio'] : ($f['persona'] !== '' ? $f['persona'] : $f['id'])) . ' (' . ($motivos[$r] ?? $r) . ')';
        }
    }
    if ($fallas) {
        $avisar('Aviso de cambios sin enviar', 'No salió el aviso mensual de cambios a: ' . implode(', ', $fallas) . '. Escribiles a mano si querés.');
    }
    return $res + ['estado' => $estado];
}

/* ─────────────────── La pasada del cron y lo que ve el admin ─────────────────── */

/**
 * Lo que corre seguimiento.php: el chequeo de todas las webs, los avisos de
 * caída que quedaron pendientes y, cuando toca, el reporte mensual. Para los
 * tests, $deps trae estado, monitor, pedir, enviar, avisar y err; con eso no
 * toca el disco y devuelve el estado nuevo.
 */
function wabot_webs_correr($cfg, $ahora = null, array $deps = []) {
    $ahora = $ahora ?? time();
    $enDisco = !array_key_exists('estado', $deps);
    $estado  = $deps['estado'] ?? wabot_webs_estado();
    $monitor = $deps['monitor'] ?? wabot_webs_monitor();
    $avisar  = $deps['avisar'] ?? null;
    if (!$estado['lista']) return ['sin_lista' => true];
    // Las webs dadas de baja (webs-bajas.php, 16-nov) muestran la página de mantenimiento: no se monitorean
    // ni se reportan (si no, cuentan como caídas y al volver el cliente recibiría «tu web volvió a funcionar»).
    $bajas = $deps['bajas'] ?? wabot_bajas_dominios_activos();
    $filtrar = function (array $e) use ($bajas) {
        if ($bajas) $e['lista'] = array_values(array_filter($e['lista'], function ($f) use ($bajas) { return empty($bajas[$f['dominio'] ?? '']); }));
        return $e;
    };
    /* 10-dic: la pasada no guarda su copia entera: la había leído al arrancar y, después de pedir todas las webs,
     * pisaba la lista que el admin hubiera sincronizado mientras tanto. Bajo el candado del archivo aplica sobre lo
     * que haya en disco solo lo suyo (reportes, avisos de cambios, marca de lista vieja) y, como antes, le saca a
     * esa lista las webs dadas de baja o en pausa (guias.php y los demás leen webs.json «sin bajas ni pausados»). */
    $base = $estado;
    $estado = $filtrar($estado);
    $guardar = function () use (&$estado, &$base, $filtrar) {
        $base = wabot_estado_guardar_fusionado('webs', $base, ['lista' => $base['lista']] + $estado, WABOT_WEBS_MAPAS, 'wabot_webs_estado',
            function (array $e) use ($filtrar) { return wabot_webs_guardar($filtrar($e)); });
        $estado = $filtrar($base);
    };

    $res = [];
    if ($ahora - (int)$estado['sync_ts'] > WABOT_WEBS_LISTA_VIEJA && !$estado['aviso_vieja_ts']) {
        // Sin abrir el admin hace más de un mes: puede haber bajas que el bot no sabe. Se monitorea igual, pero avisa.
        $av = $avisar ?? function ($t, $c) { return wabot_push_enviar($t, $c, ['link' => 'https://www.gokywebs.com/admin/dashboard.html']); };
        $av('Lista de webs sin actualizar', 'El bot monitorea y reporta con una lista de hace más de 35 días. Abrí el admin para actualizarla.');
        $estado['aviso_vieja_ts'] = $ahora;
        if ($enDisco) $guardar();
        $res['lista_vieja'] = true;
    }

    $chequeo = wabot_webs_chequear($estado['lista'], $ahora, $monitor, $deps['pedir'] ?? null, $avisar);
    $monitor = $chequeo['monitor'];
    unset($chequeo['monitor']);
    $avisos = wabot_webs_avisos_correr($estado['lista'], $ahora, $monitor, $cfg, $deps['enviar'] ?? null, $avisar, $deps['ultimo'] ?? null);
    $monitor = $avisos['monitor'];
    unset($avisos['monitor']);
    if ($enDisco) wabot_webs_monitor_guardar($monitor);

    $reporte = wabot_webs_reporte_correr($cfg, $ahora, $estado, $monitor, $deps['err'] ?? null, $deps['enviar'] ?? null, $avisar);
    $estado = $reporte['estado'];
    unset($reporte['estado']);
    $cambios = wabot_webs_cambios_correr($cfg, $ahora, $estado, $deps['enviar'] ?? null, $avisar, $deps['cambios_marcas'] ?? null);
    $estado = $cambios['estado'];
    unset($cambios['estado']);
    if ($enDisco) $guardar();

    $res += ['chequeo' => $chequeo, 'avisos' => $avisos, 'reporte' => $reporte, 'cambios' => $cambios];
    if (!$enDisco) $res += ['estado' => $estado, 'monitor' => $monitor];
    return $res;
}

/**
 * Lo que muestra el admin debajo de cada dominio: cómo está la web ahora, los
 * números del mes en curso y qué reporte salió. Respuesta de webs_sync.
 */
function wabot_webs_resumen_admin(array $estado, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    $monitor = wabot_webs_monitor();
    $mes = wabot_webs_mes($ahora);
    $err = wabot_webs_err_datos($mes);
    $webs = [];
    foreach ($estado['lista'] as $f) {
        $d = $f['dominio'];
        if ($d === '' || isset($webs[$d]) || !is_array($monitor[$d] ?? null)) continue;
        $e = $monitor[$d];
        $datos = wabot_webs_reporte_datos($d, $mes, $monitor, $err);
        $webs[$d] = [
            'ok' => $e['ok'], 'desde_ts' => (int)$e['desde_ts'], 'ultimo_ts' => (int)$e['ultimo_ts'],
            'motivo' => (string)$e['motivo'], 'ssl_hasta_ts' => (int)($e['ssl_hasta_ts'] ?? 0),
            'mes' => $datos ? ['disponibilidad' => $datos['disponibilidad'], 'visitas' => $datos['visitas'], 'errores' => $datos['errores'],
                                'visitas_n' => $datos['visitas_n'], 'errores_n' => $datos['errores_n'], 'dias' => $datos['dias']] : null,
        ];
    }
    $pr = wabot_plantilla_config('reporte_mensual_web', $cfg);
    $pc = wabot_plantilla_config('web_caida_resuelta', $cfg);
    $pm = wabot_plantilla_config('aviso_cambios_mes', $cfg);
    return [
        'cantidad'   => count($estado['lista']),
        'plantillas' => [
            'reporte' => $pr !== null && (!array_key_exists('automatico', $pr) || !empty($pr['automatico'])),
            'caida'   => $pc !== null && (!array_key_exists('automatico', $pc) || !empty($pc['automatico'])),
            'cambios' => $pm !== null && (!array_key_exists('automatico', $pm) || !empty($pm['automatico'])),
        ],
        'mes'      => $mes,
        'cambios_marcas' => (object)wabot_cambios_ultimas(),   // {dominio: ts}: el admin tilda «Cambio del mes» con esto
        'webs'     => $webs,
        'reportes' => $estado['reportes'],
    ];
}
