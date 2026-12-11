<?php
/**
 * wabot/renovacion.php — el aviso de renovación a los del plan mensual que
 * pagan por afuera de Mercado Pago (Pablo, 25-oct: "quiero que el bot envíe
 * esta plantilla cuando sea la fecha de renovar").
 *
 * Quiénes son y qué día pagan lo decide el admin (Mantenimiento → Pagan por
 * afuera: la marca `pagaPorFuera`, el `diaCobro` y, sin día, el del alta).
 * Esa cuenta vive en admin/dashboard.js (_mantPorFueraLista) y depende de
 * Mantenimiento, Clientes y los avisos de baja: en vez de rehacerla acá, el
 * admin le pasa la lista al bot cada vez que cambia (accion renovaciones_sync
 * de admin.php) y el cron la usa. Se guarda en data/renovaciones.json:
 *   lista:    [{id, tel, persona, negocio, monto, dia, desde}]   id = "coleccion:docId"
 *   sync_ts:  cuándo la mandó el admin
 *   enviados: {id: {mes: "YYYY-MM", ts, ok}}   un aviso por mes y por cliente
 *
 * Desde el 16-nov el día del cobro le llega a Pablo por WhatsApp el aviso con
 * los datos (wabot_renovacion_correr). Desde el 23-nov (Pablo: «quiero que el
 * wabot vuelva a mandar plantilla de pagos») también vuelve a salir la plantilla
 * al cliente ese día (solo del segundo pago en adelante y si no pagó por
 * adelantado) y, cuando Pablo marca «💵 Pagó» en el admin, la de pago recibido.
 *   pagado:      en cada fila, el último cobro marcado pagado (pagadoHasta del admin)
 *   pagos_visto: {id: pagado} lo último que se vio de cada uno
 *   pagos_cola:  {id: {pagado, ts}} pagos recién marcados, para mandar el «recibimos tu pago»
 * Antes: el cron (seguimiento.php) mandaba la plantilla `renovacion_por_fuera` el día
 * del cobro, desde las 10 h, una sola vez. Si ese día no salió (cron caído, sin
 * chat), no se manda tarde: el texto dice "hoy", y Pablo recibe el push.
 */

require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/pagos-chequeo.php';   // antes de pedir plata, mirar MP (30-nov)

const WABOT_RENOVACION_ARCHIVO = WABOT_DATA . '/renovaciones.json';
// Desde esta hora de Argentina sale el aviso del día.
const WABOT_RENOVACION_HORA = 10;
// Desde este día (Argentina) salen las plantillas de pagos al cliente (23-nov: los de ese día ya los había atendido Pablo).
const WABOT_PAGOS_CLIENTE_DESDE = '2026-11-24';
/* Días desde el recordatorio del cobro (paga por afuera) hasta el aviso de pago pendiente: 7 hasta el
 * 30-nov, 5 esa mañana y 7 otra vez desde esa tarde (Pablo: «7 días y que no sean 48hs si no una semana más»). */
const WABOT_PLAZO_DIAS_POR_FUERA = 7;
/* Desde el aviso de pago pendiente hasta que a Pablo le llega «dar de baja»: una semana (30-nov, antes 48 h).
 * Vale para por afuera, último intento de MP y suscripción cancelada; un registro con `plazo_h` lo cambia
 * (Julieta Ledesma, 30-nov: Pablo pidió 48 h para ella). */
const WABOT_PLAZO_AVISO_HORAS = 7 * 24;

/** Las horas que tiene para pagar desde el aviso de pago pendiente ese plazo (`plazo_h` o una semana). */
function wabot_pagos_plazo_horas(array $p) {
    $h = (int)($p['plazo_h'] ?? 0);
    return $h > 0 ? $h : WABOT_PLAZO_AVISO_HORAS;
}

/** «una semana», «48 h»: el plazo en palabras para los avisos a Pablo. */
function wabot_pagos_plazo_texto($horas) {
    $horas = (int)$horas;
    if ($horas % 24 === 0 && $horas / 24 === 7) return 'una semana';
    if ($horas % 24 === 0 && $horas >= 72) return ($horas / 24) . ' días';
    return $horas . ' h';
}
/* Las plantillas que le piden plata al cliente (las que se frenan y, desde el 30-nov, pasan antes por el chequeo en MP). */
const WABOT_PAGOS_PLANTILLAS_DE_COBRO = ['renovacion_por_fuera', 'aviso_pago_48h', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'recordatorio_pago_previo', 'recordatorio_pago_pendiente', 'aviso_baja_manana'];
/* 9-dic (Pablo: «quiero que 1 dia antes de que sea la fecha de dar de baja una web, el bot le mande un mensaje
 * avisándole que mañana se va a dar de baja el servicio»): el aviso sale estas horas antes de que a Pablo le
 * llegue «no pagó, dar de baja». Si el cron lo agarra con menos de MIN horas, ya no sale (no sería «mañana»). */
const WABOT_AVISO_BAJA_MANANA_HORAS = 24;
const WABOT_AVISO_BAJA_MANANA_MIN_HORAS = 6;
/* 6-dic (análisis de bajas: los que pagan por transferencia se caen en la cuota 2, por olvido o «ya te
 * transfiero» y nada; Pablo: «Sí, cambialo»): el recordatorio con el link de pago sale estos días antes del
 * cobro (o uno menos, si ese día no pudo salir) y, sin pago, otro estos días después (antes, recién a los 7). */
const WABOT_RECORDATORIO_PREVIO_DIAS = 2;
const WABOT_RECORDATORIO_PENDIENTE_DIAS = 2;
// El de los 2 días, para los cobros desde acá: los atrasados de antes ya los venía siguiendo Pablo.
const WABOT_RECORDATORIO_PENDIENTE_DESDE = '2026-12-07';
/* El freno de emergencia del 30-nov (los pedidos de pago no salen: 'frenado'). Apagado desde que está el chequeo en MP. */
const WABOT_PAGOS_COBRO_FRENADO = false;
/* Días desde el último intento de MP (con la plantilla de pagar por transferencia) hasta el
 * aviso de 48 h (Pablo, 30-nov: «a los 2 días dar aviso de 48hs»). */
const WABOT_PLAZO_DIAS_ULTIMO_INTENTO = 2;
// Una lista que el admin no actualiza hace más de esto puede tener bajas que el bot no sabe.
const WABOT_RENOVACION_LISTA_VIEJA = 35 * 86400;
// Cuánto se guarda cada aviso enviado (el del mes no se repite; los viejos se podan).
const WABOT_RENOVACION_ENVIADOS_DIAS = 62;

// Los tests la apuntan a un archivo temporal (10-dic: la prueba de la carrera admin ↔ cron escribe de verdad).
function wabot_renovacion_archivo() {
    return (string)($GLOBALS['WABOT_TEST_RENOVACION_ARCHIVO'] ?? WABOT_RENOVACION_ARCHIVO);
}

/* 10-dic, carrera admin ↔ cron: el admin (admin.php: renovaciones_sync, cobros_rechazados_sync, webs_sync) y el
 * cron (seguimiento.php) leen, cambian y escriben renovaciones.json, cobros-rechazados.json y webs.json. El cron
 * tarda (WhatsApp, Mercado Pago) y guardaba su copia entera, leída al arrancar: pisaba la lista o el «Pagó» que el
 * admin había guardado mientras tanto (y el admin, al revés, podía pisar los plazos del cron). Ahora los dos
 * escriben bajo el mismo candado por archivo, y el cron no guarda su copia: aplica sobre lo que hay en disco
 * solo lo que cambió él (wabot_estado_fusionar). */

/** Corre $fn con el candado del archivo de estado $nombre. Espera (lo de adentro es leer, fusionar y escribir). */
function wabot_estado_con_candado($nombre, callable $fn) {
    wabot_ensure_dirs();
    $h = @fopen(WABOT_DATA . '/lock/estado-' . preg_replace('/[^0-9A-Za-z_-]/', '', (string)$nombre) . '.lock', 'c');
    if ($h) flock($h, LOCK_EX);
    try {
        return $fn();
    } finally {
        if ($h) { flock($h, LOCK_UN); fclose($h); }
    }
}

/**
 * Lo que el cron cambió desde que leyó ($base → $mio), aplicado sobre lo que hay ahora en disco ($disco, quizá
 * con algo nuevo del admin). En los campos $mapas ({id: registro}) se mira registro por registro: lo que el cron
 * agregó o cambió entra; lo que sacó sale solo si en disco sigue como lo leyó (si el admin lo volvió a escribir,
 * queda el del admin: un «Pagó» nuevo en la cola no se pierde). Los demás campos van enteros y solo si el admin
 * no los tocó mientras tanto (la lista, la fecha de la lista y la marca de lista vieja son del admin).
 */
function wabot_estado_fusionar(array $base, array $mio, array $disco, array $mapas) {
    $out = $disco;
    foreach (array_keys($base + $mio) as $k) {
        if (in_array($k, $mapas, true)) {
            $b = (array)($base[$k] ?? []);
            $m = (array)($mio[$k] ?? []);
            $d = (array)($disco[$k] ?? []);
            foreach (array_keys($b + $m) as $sub) {
                $enB = array_key_exists($sub, $b);
                $enM = array_key_exists($sub, $m);
                if ($enB && $enM && $b[$sub] === $m[$sub]) continue;
                if ($enM) { $d[$sub] = $m[$sub]; continue; }
                if (array_key_exists($sub, $d) && $d[$sub] === $b[$sub]) unset($d[$sub]);
            }
            $out[$k] = $d;
            continue;
        }
        $enM = array_key_exists($k, $mio);
        if ($enM === array_key_exists($k, $base) && ($mio[$k] ?? null) === ($base[$k] ?? null)) continue;
        if (($disco[$k] ?? null) !== ($base[$k] ?? null) || array_key_exists($k, $disco) !== array_key_exists($k, $base)) continue;
        /* 10-dic (revisión): la marca de lista vieja la pone en 0 cada sincronización del admin. Si era 0 al leer, el
         * 0 del admin no se distingue por el valor y ganaba la marca del cron: la lista ya estaba al día y, cuando
         * volviera a quedar vieja, el aviso no salía. Si el admin sincronizó mientras tanto (cambió sync_ts), queda la suya. */
        if ($k === 'aviso_vieja_ts' && ($disco['sync_ts'] ?? null) !== ($base['sync_ts'] ?? null)) continue;
        if ($enM) $out[$k] = $mio[$k]; else unset($out[$k]);
    }
    return $out;
}

/**
 * Guarda lo que cambió una corrida del cron: bajo el candado, relee el archivo, le aplica lo suyo y lo escribe.
 * Devuelve el estado como quedó en disco (la base para la próxima vez que guarde la misma corrida).
 */
function wabot_estado_guardar_fusionado($nombre, array $base, array $mio, array $mapas, callable $leer, callable $guardar) {
    return wabot_estado_con_candado($nombre, function () use ($base, $mio, $mapas, $leer, $guardar) {
        $nuevo = wabot_estado_fusionar($base, $mio, $leer(), $mapas);
        if (!$guardar($nuevo)) return $nuevo;
        return $leer();
    });
}

// Los campos {id: registro} de renovaciones.json (el resto: lista, sync_ts, aviso_vieja_ts, pagos_init).
const WABOT_RENOVACION_MAPAS = ['enviados', 'pagos_visto', 'pagos_cola', 'plazos', 'previos'];

function wabot_renovacion_estado() {
    $j = json_decode((string)@file_get_contents(wabot_renovacion_archivo()), true);
    if (!is_array($j)) $j = [];
    return [
        'lista'    => array_values(array_filter((array)($j['lista'] ?? []), 'is_array')),
        'sync_ts'  => (int)($j['sync_ts'] ?? 0),
        'enviados' => (array)($j['enviados'] ?? []),
        'aviso_vieja_ts' => (int)($j['aviso_vieja_ts'] ?? 0),
        'pagos_visto' => (array)($j['pagos_visto'] ?? []),
        'pagos_cola' => (array)($j['pagos_cola'] ?? []),
        'pagos_init' => !empty($j['pagos_init']),
        // {id: {cobro, aviso_ts, dia_res, r2_ts, r2_res, a48_ts, a48_res, vencido_ts}}: el plazo (23-nov; r2 = el recordatorio de los 2 días, 6-dic).
        'plazos' => (array)($j['plazos'] ?? []),
        // {id: {cobro, res, ts}}: el recordatorio de 2 días antes del cobro (6-dic), el último que se resolvió.
        'previos' => (array)($j['previos'] ?? []),
    ];
}

function wabot_renovacion_guardar(array $estado) {
    return wabot_json_guardar_atomico(wabot_renovacion_archivo(), $estado);
}

/** Limpia una fila que manda el admin; null si no sirve. */
function wabot_renovacion_fila($f) {
    if (!is_array($f)) return null;
    $id = trim((string)($f['id'] ?? ''));
    if (!preg_match('/^(mantenimiento|clientes):[A-Za-z0-9_-]{1,64}$/', $id)) return null;
    $dia = (int)($f['dia'] ?? 0);
    $desde = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($f['desde'] ?? '')) ? (string)$f['desde'] : '';
    if ($dia < 1 || $dia > 31) $dia = $desde !== '' ? (int)substr($desde, 8, 2) : 0;
    if ($dia < 1) return null;
    $limpio = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$s)), 0, $max); };
    return [
        'id'      => $id,
        'tel'     => preg_replace('/\D+/', '', (string)($f['tel'] ?? '')),
        'persona' => $limpio($f['persona'] ?? '', 60),
        'negocio' => $limpio($f['negocio'] ?? '', 80),
        'monto'   => max(0, (int)round((float)($f['monto'] ?? 0))),
        'dia'     => $dia,
        'desde'   => $desde,
        'pagado'  => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($f['pagado'] ?? '')) ? (string)$f['pagado'] : '',
    ];
}

/** Los avisos de hace más de dos meses ya no frenan nada: se sacan para que el archivo no crezca. */
function wabot_renovacion_enviados_podar(array $enviados, $ahora) {
    $limite = (int)$ahora - WABOT_RENOVACION_ENVIADOS_DIAS * 86400;
    return array_filter($enviados, function ($e) use ($limite) {
        return is_array($e) && (int)($e['ts'] ?? 0) >= $limite;
    });
}

/** Lo que manda el admin. Devuelve el estado guardado. */
function wabot_renovacion_sync(array $lista, $ahora = null) {
    // 10-dic: bajo el mismo candado que el cron (wabot_estado_con_candado): leer, cambiar y escribir sin que nadie pise.
    return wabot_estado_con_candado('renovaciones', function () use ($lista, $ahora) {
        $estado = wabot_renovacion_estado();
        $estado['lista'] = array_values(array_filter(array_map('wabot_renovacion_fila', $lista)));
        $estado['sync_ts'] = $ahora ?? time();
        $estado['aviso_vieja_ts'] = 0;
        // Los avisos NO se atan a la lista (5-nov): una lista que llegaba incompleta los borraba todos,
        // la tabla dejaba de mostrarlos y el mismo día el cron podía mandar el aviso dos veces.
        $estado['enviados'] = wabot_renovacion_enviados_podar($estado['enviados'], $estado['sync_ts']);
        $estado = wabot_renovacion_pagos_detectar($estado);
        wabot_renovacion_guardar($estado);
        return $estado;
    });
}

/**
 * Los pagos por afuera recién marcados (23-nov): una fila cuyo `pagado` avanzó
 * desde la última lista va a la cola del «recibimos tu pago». La primera lista
 * (pagos_init) y los clientes que aparecen por primera vez solo se anotan: no se
 * avisan pagos viejos. Si Pablo deshace el «Pagó», sale de la cola.
 */
function wabot_renovacion_pagos_detectar(array $estado) {
    $estado += ['pagos_visto' => [], 'pagos_cola' => [], 'pagos_init' => false];
    foreach ($estado['lista'] as $f) {
        $id = $f['id'];
        $nuevo = (string)($f['pagado'] ?? '');
        $visto = array_key_exists($id, $estado['pagos_visto']) ? (string)$estado['pagos_visto'][$id] : null;
        if ($estado['pagos_init'] && $visto !== null && $nuevo !== '' && $nuevo > $visto) {
            $estado['pagos_cola'][$id] = ['pagado' => $nuevo, 'ts' => (int)$estado['sync_ts']];
            // 10-dic: sin este renglón no quedaba rastro de cuándo ni por qué entró a la cola.
            if (function_exists('wabot_log')) wabot_log('pago_recibido_en_cola', ['id' => $id, 'pagado' => $nuevo, 'antes' => $visto]);
        } elseif (isset($estado['pagos_cola'][$id]) && ($nuevo === '' || $nuevo < (string)$estado['pagos_cola'][$id]['pagado'])) {
            unset($estado['pagos_cola'][$id]);
        }
        $estado['pagos_visto'][$id] = $nuevo;
    }
    $estado['pagos_init'] = true;
    return $estado;
}

/** "2026-11-19" + 1 mes = "2026-12-19" (el 31 en un mes de 30 es el 30). */
function wabot_renovacion_mas_un_mes($ymd) {
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', (string)$ymd, $m)) return '';
    $a = (int)$m[1];
    $mes = (int)$m[2] + 1;
    if ($mes > 12) { $mes = 1; $a++; }
    $ultimo = (int)gmdate('t', gmmktime(12, 0, 0, $mes, 1, $a));
    return sprintf('%04d-%02d-%02d', $a, $mes, min((int)$m[3], $ultimo));
}

/**
 * Una plantilla de pagos al cliente de una fila del admin (23-nov): renovación,
 * pago recibido, cobro rechazado, último intento, baja. $marca evita repetirla
 * en el mismo chat aunque se pierda el registro. Devuelve 'ok', 'ya', 'inactiva',
 * 'sin_chat', 'telefono', 'ambiguo', 'ocupado' o 'error'. $enviar(clave, fila,
 * valores, plantilla) reemplaza la red en los tests.
 */
function wabot_pagos_plantilla_cliente(array $f, $plantilla, array $valores, $cfg, $marca, $enviar = null) {
    /* Pablo (23-nov): «Esto que se haga a partir de mañana! Porque a los de hoy ya les mandé».
     * Lo de antes de esa fecha queda anotado como hecho ('antes') y no se manda nunca. */
    if (!$enviar && gmdate('Y-m-d', time() - 3 * 3600) < WABOT_PAGOS_CLIENTE_DESDE) return 'antes';
    /* Freno (30-nov, Pablo: «siempre antes de mandar nada habría que revisar si efectivamente pagó o no…
     * hay que revisar mercadopago»): mientras no esté el chequeo en MP, los pedidos de pago no salen.
     * 'frenado' no es final: se reintenta en cada pasada. */
    if (!$enviar && WABOT_PAGOS_COBRO_FRENADO && in_array($plantilla, WABOT_PAGOS_PLANTILLAS_DE_COBRO, true)) return 'frenado';
    if (in_array($plantilla, WABOT_PAGOS_PLANTILLAS_DE_COBRO, true) && (!$enviar || isset($GLOBALS['WABOT_TEST_MP_PAGOS']))
        && (string)($f['tel'] ?? '') !== '' && !wabot_pagos_en_baja((string)$f['tel'], (string)($f['id'] ?? ''))) {
        // El chequeo en MP (pagos-chequeo.php): el cobro desde el que se mira y lo que debe los pone el que llama.
        $chk = wabot_pagos_chequeo_mp($f, (string)($f['_cobro'] ?? gmdate('Y-m-d', time() - 3 * 3600 - 5 * 86400)), (int)($f['_monto'] ?? ($f['monto'] ?? 0)));
        $GLOBALS['WABOT_PAGOS_ULTIMO_CHEQUEO'] = $chk;
        wabot_log('chequeo_mp', ['plantilla' => $plantilla, 'id' => $f['id'] ?? '', 'tel' => $f['tel'] ?? '', 'estado' => $chk['estado'], 'detalle' => $chk['detalle']]);
        if ($chk['estado'] === 'pago') return 'pago_mp';
        if ($chk['estado'] === 'dudoso') return 'dudoso';
        if ($chk['estado'] === 'error') return 'error_mp';
    }
    if (wabot_plantilla_config($plantilla, $cfg) === null) return 'inactiva';
    $tel = (string)($f['tel'] ?? '');
    if ($tel === '') return 'sin_chat';
    // Ya dada de baja (Mantenimiento → Bajas): no le llega nada de pagos, salvo el aviso de la baja misma.
    // 10-dic (Pablo: «cada web es individual»): la baja de ESTA web (id de la fila), no la de otra del mismo teléfono.
    if ($plantilla !== 'servicio_dado_de_baja' && wabot_pagos_en_baja($tel, (string)($f['id'] ?? ''))) return 'baja';
    $clave = wabot_renovacion_clave($tel, $motivo);
    if ($clave === null) return $motivo === 'ambiguo' ? 'ambiguo' : 'telefono';
    /* El link de pago del botón (6-dic): `_pago_monto` → pago = "<monto>-<código de la charla>", el final de
     * www.gokywebs.com/pago/?p=… (la página arma la referencia GKY-<código>-REN-…: pagos.php la toma como
     * renovación y el chequeo sabe que es de este cliente). En los tests, solo el monto. */
    $pagoMonto = array_key_exists('_pago_monto', $valores) ? (int)$valores['_pago_monto'] : null;
    unset($valores['_pago_monto']);
    if ($enviar) {
        if ($pagoMonto !== null) $valores['pago'] = (string)$pagoMonto;
        return $enviar($clave, $f, $valores, $plantilla) ? 'ok' : 'error';
    }

    $lock = wabot_lock_tomar($clave);
    if (!$lock) return 'ocupado';
    try {
        $conv = wabot_conv_load($clave);
        if ($marca !== '' && !empty($conv['avisos_pago'][$marca])) return 'ya';
        if ($pagoMonto !== null) {
            $codigo = wabot_codigo_asignar($conv);
            $valores['pago'] = $pagoMonto . ($codigo !== '' ? '-' . $codigo : '');
        }
        $negocio = (string)($f['negocio'] ?? '');
        if (trim((string)($conv['nombre_negocio'] ?? '')) === '' && $negocio !== '') $conv['nombre_negocio'] = $negocio;
        // Sin nombre en la ficha: el nombre que el chat ya confirmó (lo dijo la persona), si lo hay.
        if (($valores['nombre'] ?? '') === WABOT_SALUDO_SIN_NOMBRE) {
            $n = wabot_renovacion_nombre(wabot_primer_nombre($conv), $negocio);
            if ($n !== '') $valores['nombre'] = $n;
        }
        /* 10-dic (Pablo: «si dice llamame no le voy a contestar, quién se cree que soy su empleado?»): que el
         * cliente haya pedido hablar con una persona (humano_pedido_ts) ya no frena los avisos de pago; antes
         * quedaban en 'ocupado' hasta que Pablo le escribiera. Un mensaje suyo sin procesar en la cola sí. */
        if (wabot_cola_tiene($clave)) return 'ocupado';
        if (!wabot_enviar_plantilla($conv, $plantilla, $cfg, $valores)) return 'error';
        if ($marca !== '') {
            $conv['avisos_pago'] = array_slice((array)($conv['avisos_pago'] ?? []), -30, null, true);
            $conv['avisos_pago'][$marca] = time();
        }
        wabot_conv_save($conv);
        return 'ok';
    } finally {
        wabot_lock_soltar($lock);
    }
}

/**
 * ¿Pablo ya le confirmó este pago a mano? Después del último aviso de pago nuestro, el cliente
 * escribió (el comprobante), Pablo le contestó, y de esa respuesta pasó más de un día: un «recibimos
 * tu pago» automático ahora llega tarde y fuera de lugar. Si Pablo no le contestó (el botón «Pagó»
 * es la confirmación) o le contestó hace poco, sale como siempre.
 */
function wabot_pagos_confirmado_a_mano($conv, $ahora = null, $pagado = '') {
    $ahora = $ahora ?? time();
    $filas = array_values((array)($conv['transcript'] ?? []));
    $desde = -1;
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$pagado)) {
        // Atado a este cobro: desde unos días antes de la fecha que marcó Pablo, haya o no aviso nuestro.
        $desdeTs = (int)strtotime($pagado . ' 00:00:00 -03:00') - 5 * 86400;
        foreach ($filas as $i => $fila) if ((int)($fila['ts'] ?? 0) < $desdeTs) $desde = $i;
    } else {
        $hay = false;
        foreach ($filas as $i => $fila) {
            if (($fila['q'] ?? '') === 'bot' && in_array((string)($fila['plantilla'] ?? ''), WABOT_PAGOS_PLANTILLAS_DE_COBRO, true)) { $desde = $i; $hay = true; }
        }
        if (!$hay) return false;
    }
    $escribio = false;
    for ($i = $desde + 1; $i < count($filas); $i++) {
        $q = (string)($filas[$i]['q'] ?? '');
        // Solo cuenta lo que parece el aviso del pago (el comprobante, «ya transferí»), no otra consulta.
        if ($q === 'cliente' && preg_match('/^\[(foto|documento|archivo)|comprobante|transf|\bpag(o|ue|ué|ado|amos|ar|é)\b|abon|deposit/iu', (string)($filas[$i]['t'] ?? ''))) $escribio = true;
        elseif ($q === 'humano' && $escribio) return $ahora - (int)($filas[$i]['ts'] ?? 0) > 86400;
    }
    return false;
}

/** Los últimos 8 dígitos de un teléfono (para comparar números escritos de distinta forma). */
function wabot_pagos_tel8($tel) {
    return substr(preg_replace('/\D+/', '', (string)$tel), -8);
}

/** "https://www.Web.com.ar/x" → "web.com.ar" (para comparar el dominio de una baja con el de la lista de webs). */
function wabot_pagos_dominio($d) {
    $d = mb_strtolower(trim((string)$d));
    $d = preg_replace('#^[a-z]+://#', '', $d);
    $d = preg_replace('/^www\./', '', $d);
    return (string)preg_split('#[/?\#:\s]#', $d)[0];
}

/** La lista de webs que manda el admin (webs.json): de ahí sale qué dominio es cada ficha ("coleccion:docId"). */
function wabot_pagos_webs_lista() {
    if (isset($GLOBALS['WABOT_TEST_WEBS'])) return array_values(array_filter((array)$GLOBALS['WABOT_TEST_WEBS'], 'is_array'));
    if (isset($GLOBALS['WABOT_TEST_BAJAS'])) return [];   // las pruebas de bajas sin lista de webs no leen el disco
    $j = json_decode((string)@file_get_contents(function_exists('wabot_webs_archivo') ? wabot_webs_archivo() : WABOT_DATA . '/webs.json'), true);
    return array_values(array_filter((array)($j['lista'] ?? []), 'is_array'));
}

/**
 * ¿Esa web está en Bajas (webs-bajas.json, sin reactivar; baja o pausa)? 10-dic (Pablo: «cada web es individual»):
 * antes bastaba el teléfono, y dar de baja o pausar una web frenaba los avisos de pago de la otra web del mismo
 * cliente. Ahora va por la web: el id de la fila ("coleccion:docId") está en la baja (`ids`, anotados al darla de
 * baja) o es la ficha de ese dominio en la lista de webs. Si la web de la fila está identificada y no es esa, no
 * está de baja. Solo cuando no se puede saber qué web es (sin id, o una ficha que no está en la lista de webs) vale
 * el teléfono, y solo con las bajas que tampoco se pueden atar a una web (las anotadas antes del 10-dic).
 */
function wabot_pagos_en_baja($tel, $id = '') {
    if (isset($GLOBALS['WABOT_TEST_BAJAS'])) $bajas = (array)$GLOBALS['WABOT_TEST_BAJAS'];
    else {
        $j = json_decode((string)@file_get_contents(function_exists('wabot_bajas_archivo') ? wabot_bajas_archivo() : WABOT_DATA . '/webs-bajas.json'), true);
        $bajas = (array)($j['bajas'] ?? []);
    }
    $bajas = array_values(array_filter($bajas, function ($b) { return is_array($b) && empty($b['reactivada']); }));
    if (!$bajas) return false;
    $id = (string)$id;
    $t8 = wabot_pagos_tel8($tel);
    if ($id === '') {
        foreach ($bajas as $b) if (strlen($t8) === 8 && wabot_pagos_tel8($b['telefono'] ?? '') === $t8) return true;
        return false;
    }
    // Qué dominio tiene cada ficha de la lista de webs, y qué fichas tiene cada dominio.
    $dominioDe = [];
    $idsDe = [];
    foreach (wabot_pagos_webs_lista() as $w) {
        $wid = (string)($w['id'] ?? '');
        if ($wid === '') continue;
        $d = wabot_pagos_dominio($w['dominio'] ?? '');
        $dominioDe[$wid] = $d;
        if ($d !== '') $idsDe[$d][$wid] = true;
    }
    foreach ($bajas as $b) {
        if (in_array($id, array_map('strval', (array)($b['ids'] ?? [])), true)) return true;
        $d = wabot_pagos_dominio($b['dominio'] ?? '');
        if ($d !== '' && ($dominioDe[$id] ?? '') === $d) return true;
    }
    // La web de la fila está identificada (su ficha está en la lista de webs con su dominio) y no es ninguna de las de baja.
    if (($dominioDe[$id] ?? '') !== '') return false;
    if (strlen($t8) < 8) return false;
    foreach ($bajas as $b) {
        if (wabot_pagos_tel8($b['telefono'] ?? '') !== $t8) continue;
        // Una baja atada a otra web (sus ids, o su dominio con ficha en la lista) es de esa otra web.
        if ((array)($b['ids'] ?? []) || !empty($idsDe[wabot_pagos_dominio($b['dominio'] ?? '')])) continue;
        return true;
    }
    return false;
}

/* Vencidos (23-nov, Pablo: «si no paga [en 48 h], se da de baja»): el cliente al que se le
 * cumplieron las 48 h sin pagar queda en data/pagos-vencidos.json y a Pablo le llega «dar de baja».
 * La baja la hace él (pasar la web a mantenimiento); al anotarla en webs-bajas.php, si el cliente
 * está acá, le llega la plantilla servicio_dado_de_baja. */
const WABOT_PAGOS_VENCIDOS_ARCHIVO = WABOT_DATA . '/pagos-vencidos.json';

function wabot_pagos_vencidos_leer() {
    if (isset($GLOBALS['WABOT_TEST_VENCIDOS'])) return (array)$GLOBALS['WABOT_TEST_VENCIDOS'];
    $j = json_decode((string)@file_get_contents(WABOT_PAGOS_VENCIDOS_ARCHIVO), true);
    return (array)($j['vencidos'] ?? []);
}

function wabot_pagos_vencidos_guardar(array $v) {
    if (isset($GLOBALS['WABOT_TEST_VENCIDOS'])) { $GLOBALS['WABOT_TEST_VENCIDOS'] = $v; return true; }
    return wabot_json_guardar_atomico(WABOT_PAGOS_VENCIDOS_ARCHIVO, ['vencidos' => $v]);
}

/**
 * Leer, cambiar con $fn(&$vencidos) y guardar pagos-vencidos.json bajo su candado (10-dic): lo escriben los dos
 * crons de pagos y webs-bajas.php por SSH, que marcaba `avisado_baja` sobre lo que había leído antes de mandar la
 * plantilla (y en el medio el cron podía anotar otro vencido, que se perdía).
 */
function wabot_pagos_vencidos_modificar(callable $fn) {
    return wabot_estado_con_candado('vencidos', function () use ($fn) {
        $v = wabot_pagos_vencidos_leer();
        $r = $fn($v);
        wabot_pagos_vencidos_guardar($v);
        return $r;
    });
}

/** Anota un vencido (id "coleccion:docId") con lo necesario para el aviso de la baja. */
function wabot_pagos_vencido_anotar(array $f, $motivo, $ahora) {
    wabot_pagos_vencidos_modificar(function (array &$v) use ($f, $motivo, $ahora) {
        // Los de hace más de 4 meses ya no esperan baja.
        $v = array_filter($v, function ($x) use ($ahora) { return is_array($x) && (int)($x['ts'] ?? 0) >= (int)$ahora - 120 * 86400; });
        $v[(string)$f['id']] = ['id' => (string)$f['id'], 'tel' => (string)($f['tel'] ?? ''), 'persona' => (string)($f['persona'] ?? ''),
            'negocio' => (string)($f['negocio'] ?? ''), 'motivo' => (string)$motivo, 'ts' => (int)$ahora, 'avisado_baja' => 0];
    });
}

/** El aviso a Pablo de un plazo para pagar vencido: [titulo, renglones, clave]. */
function wabot_pagos_aviso_vencido(array $f, $motivo) {
    $clave = (string)($f['tel'] ?? '') !== '' ? (wabot_renovacion_clave($f['tel'], $m) ?? '') : '';
    $cliente = trim(($f['persona'] ?? '') . (($f['persona'] ?? '') !== '' && ($f['negocio'] ?? '') !== '' ? ' — ' : '') . ($f['negocio'] ?? ''));
    return ['⛔ Venció el plazo para pagar: dar de baja', [
        'Cliente: ' . ($cliente !== '' ? $cliente : 'sin nombre en la ficha'),
        'WhatsApp: ' . ($clave !== '' ? '+' . $clave : 'sin teléfono de WhatsApp'),
        'Motivo: ' . $motivo,
        'Cuando la pases a mantenimiento y quede anotada en Bajas, al cliente le llega el aviso de baja.',
    ], $clave];
}

/** El aviso a Pablo de que salió (o no) el aviso de pago pendiente: [titulo, renglones, clave]. */
function wabot_pagos_aviso_48h(array $f, $motivo, $r, $horas = WABOT_PLAZO_AVISO_HORAS) {
    [, $l, $clave] = wabot_pagos_aviso_vencido($f, $motivo);
    if ($r === 'pago_mp') return ['✅ Ya pagó según Mercado Pago', [$l[0], $l[1], 'Motivo del aviso: ' . $motivo, wabot_pagos_resultado_texto($r), 'No le mandé el aviso de pago pendiente ni corre el plazo.'], $clave];
    $plazo = wabot_pagos_plazo_texto($horas);
    return ['⏳ Aviso de pago pendiente (' . $plazo . ' para pagar)', [$l[0], $l[1], 'Motivo: ' . $motivo, wabot_pagos_resultado_texto($r),
        $r === 'ok' ? 'Si en ' . $plazo . ' no paga, te aviso para darla de baja.' : 'Como no le llegó, no corre el plazo: resolvelo vos.'], $clave];
}

/**
 * «Mañana se da de baja el servicio» (9-dic) sobre un registro de plazo con el aviso de pago pendiente
 * enviado (`a48_ts`, `a48_res` ok): null si todavía no le toca o ya salió; si no, el resultado de esta
 * pasada. El que llama guarda `pb_ts` / `pb_res` cuando el resultado es final; 'inactiva' (Meta todavía
 * no la aprobó, o está apagada) se reintenta mientras dure la ventana, y el «dar de baja» sale igual a su hora.
 */
function wabot_pagos_aviso_baja_manana(array $p, array $f, $monto, $cobro, $cfg, $marca, $enviar, $ahora) {
    if (!empty($p['pb_ts']) || empty($p['a48_ts']) || ($p['a48_res'] ?? '') !== 'ok') return null;
    $baja = (int)$p['a48_ts'] + wabot_pagos_plazo_horas($p) * 3600;
    if ($ahora < $baja - WABOT_AVISO_BAJA_MANANA_HORAS * 3600 || $ahora >= $baja) return null;
    if ($ahora > $baja - WABOT_AVISO_BAJA_MANANA_MIN_HORAS * 3600) return 'tarde_baja';
    return wabot_pagos_plantilla_cliente($f + ['_cobro' => (string)$cobro, '_monto' => (int)$monto], 'aviso_baja_manana',
        wabot_pagos_nombre_negocio($f) + ['monto' => wabot_moneda($monto)], $cfg, $marca, $enviar);
}

/** ¿Hay que guardar ese resultado del aviso de baja de mañana? (los que se reintentan, no) */
function wabot_pagos_aviso_baja_manana_final($r) {
    return $r !== 'inactiva' && wabot_pagos_resultado_final($r);
}

/** El aviso a Pablo cuando el de baja de mañana encontró el pago en MP: [titulo, renglones, clave]. */
function wabot_pagos_aviso_baja_manana_pago(array $f, $motivo) {
    [, $l, $clave] = wabot_pagos_aviso_vencido($f, $motivo);
    return ['✅ Ya pagó según Mercado Pago', [$l[0], $l[1], 'Motivo del plazo: ' . $motivo, wabot_pagos_resultado_texto('pago_mp'),
        'No le mandé el aviso de que mañana se da de baja, y el «dar de baja» no te va a llegar.'], $clave];
}

/** El saludo y el negocio de una fila: ['nombre' => 'Juan', 'negocio' => 'Panadería Sol']. */
function wabot_pagos_nombre_negocio(array $f) {
    $negocio = (string)($f['negocio'] ?? '');
    $persona = (string)($f['persona'] ?? '');
    return ['nombre' => wabot_saludo_nombre($persona, $negocio), 'negocio' => $negocio !== '' ? $negocio : 'tu negocio'];
}

/** Un resultado final (no se reintenta) de una plantilla al cliente. 'cruzado' (el vínculo con MP contradice la charla, 23-nov) no lo es: corregido el vínculo, sale. */
function wabot_pagos_resultado_final($r) {
    return !in_array($r, ['error', 'ocupado', 'cruzado', 'frenado', 'dudoso', 'error_mp'], true);
}

/** El renglón para el aviso a Pablo con lo que pasó con la plantilla al cliente. */
function wabot_pagos_resultado_texto($r) {
    $t = ['ok' => 'enviada', 'antes' => 'no se manda (es de antes del 24-nov, lo atendiste vos)', 'baja' => 'no se manda: la web está en Bajas', 'ya' => 'ya la tenía', 'inactiva' => 'NO salió: la plantilla está apagada (Ajustes → Plantillas)',
          'sin_chat' => 'NO salió: sin teléfono en la ficha', 'telefono' => 'NO salió: el teléfono no parece de WhatsApp',
          'ambiguo' => 'NO salió: el número coincide con dos chats', 'ocupado' => 'se reintenta en la próxima pasada',
          'error' => 'falló el envío, se reintenta en la próxima pasada',
          'frenado' => 'frenada hasta que esté el chequeo de pagos en Mercado Pago (se reintenta sola)',
          'pago_mp' => 'no se manda: ya pagó según Mercado Pago (' . (string)($GLOBALS['WABOT_PAGOS_ULTIMO_CHEQUEO']['detalle'] ?? '') . '). Marcale «💵 Pagó» en el admin',
          'dudoso' => 'frenada: ' . (string)($GLOBALS['WABOT_PAGOS_ULTIMO_CHEQUEO']['detalle'] ?? 'hay un pago sin dueño de ese monto') . '; se reintenta',
          'error_mp' => 'no salió: Mercado Pago no contestó el chequeo de pago; se reintenta',
          'cruzado' => 'NO se manda: el vínculo con Mercado Pago está cruzado (sale sola cuando lo corrijas)',
          'tarde' => 'no se manda: ya está cerca el aviso de los 7 días',
          'tarde_baja' => 'no se manda: faltan menos de ' . WABOT_AVISO_BAJA_MANANA_MIN_HORAS . ' h para el «dar de baja»'];
    return 'Plantilla al cliente: ' . ($t[$r] ?? $r);
}

/** El día del cobro de este mes (Y-m-d, reloj argentino): el 31 en un mes de 30 es el 30. */
function wabot_renovacion_dia_del_mes($dia, $ahora) {
    $local = (int)$ahora - 3 * 3600;
    $a = (int)gmdate('Y', $local);
    $m = (int)gmdate('n', $local);
    $ultimo = (int)gmdate('t', gmmktime(12, 0, 0, $m, 1, $a));
    return sprintf('%04d-%02d-%02d', $a, $m, min((int)$dia, $ultimo));
}

/** El próximo cobro (Y-m-d, reloj argentino): el de este mes si todavía no pasó (hoy incluido), si no el del que viene. */
function wabot_renovacion_proximo_cobro($dia, $ahora) {
    $este = wabot_renovacion_dia_del_mes($dia, $ahora);
    $local = (int)$ahora - 3 * 3600;
    if ($este >= gmdate('Y-m-d', $local)) return $este;
    return wabot_renovacion_dia_del_mes($dia, gmmktime(15, 0, 0, (int)gmdate('n', $local) + 1, 1, (int)gmdate('Y', $local)));
}

/** Días de $desde a $hasta (Y-m-d). */
function wabot_renovacion_dias_entre($desde, $hasta) {
    return (int)round(((strtotime($hasta . ' 12:00 UTC') ?: 0) - (strtotime($desde . ' 12:00 UTC') ?: 0)) / 86400);
}

/**
 * La clave del chat para ese teléfono: el chat que ya existe o, si nunca
 * escribió, una nueva con el número como lo espera WhatsApp (549 + área +
 * número, sin el 15). null si no se puede (vacío, raro o dos chats posibles).
 */
function wabot_renovacion_clave($tel, &$motivo = null) {
    $motivo = null;
    $clave = wabot_conv_resolver($tel, $motivo);
    if ($clave !== null) return $clave;
    if ($motivo === 'ambiguo') return null;

    $d = ltrim(preg_replace('/\D/', '', (string)$tel), '0');
    if (strpos($d, '54') === 0) $d = ltrim(substr($d, 2), '0');
    if (strpos($d, '9') === 0 && strlen($d) === 11) $d = substr($d, 1);
    if (strlen($d) === 12) {
        foreach ([2, 3, 4] as $area) {
            if (substr($d, $area, 2) === '15') { $d = substr($d, 0, $area) . substr($d, $area + 2); break; }
        }
    }
    if (strlen($d) !== 10) { $motivo = 'telefono'; return null; }
    $motivo = 'nuevo';
    return '549' . $d;
}

/** "Juan Pérez" → "Juan". */
function wabot_renovacion_nombre($persona, $negocio = '') {
    /* Pablo (25-nov): «menciona al cliente como "Hola [nombre del negocio]" !!! queda malísimo».
     * La persona de la ficha casi siempre es el perfil de WhatsApp («🥊», «Yo», «Psicóloga
     * Humanista ✨», «Librería JD»): si de ahí no sale un nombre de pila, se devuelve '' y el que
     * llama saluda sin nombre (WABOT_SALUDO_SIN_NOMBRE), NUNCA con el negocio. */
    $p = function_exists('wabot_nombre_usable') ? wabot_nombre_usable((string)$persona) : trim((string)$persona);
    if ($p === '') return '';
    $norm = function ($s) {
        $s = mb_strtolower(trim((string)$s), 'UTF-8');
        $s = strtr($s, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u']);
        return preg_replace('/[^\p{L}\p{N} ]+/u', ' ', $s);
    };
    $neg = ' ' . preg_replace('/\s+/u', ' ', $norm($negocio)) . ' ';
    // Toda la ficha igual al negocio («Peluso Carina» / «Peluso Carina»): no se sabe cuál es el nombre.
    if (trim($neg) !== '' && trim(preg_replace('/\s+/u', ' ', $norm($p))) === trim($neg)) return '';
    $w = (string)preg_split('/\s+/u', $p)[0];
    $w = trim($w, " ()[]{}.,;:~-_'\"");
    $wn = trim($norm($w));
    if (mb_strlen($wn) < 2 || !preg_match('/^\p{L}+$/u', $wn)) return '';
    // La primera palabra es parte del negocio («Librería JD» / «Libreria», «Primadonna Estética»).
    if (trim($neg) !== '' && strpos($neg, ' ' . $wn . ' ') !== false) return '';
    // Palabras que no son el nombre de nadie.
    if (preg_match('/^(yo|soy|el|la|los|las|mi|tu|su|om|sr|sra|dr|dra|lic|arq|ing|prof|profe|psicologa|psicologo|psico|libreria|estetica|tienda|local|negocio|empresa|ventas|oficina|gestoria|peluqueria|consultorio|estudio|taller|admin|info|contacto|cliente|hola)$/u', $wn)) return '';
    // Parecida a una palabra del negocio («Sosaa» / «SOSA Hnos.»).
    foreach (preg_split('/\s+/u', trim($neg)) as $pn) {
        if (mb_strlen($pn) >= 4 && (str_starts_with($wn, $pn) || str_starts_with($pn, $wn))) return '';
    }
    // TODO EN MAYÚSCULAS: «ANA» se saluda «Ana»; «VALUHCATY ARTE» o «HARDCASTLE» son marcas, no nombres.
    if (mb_strtoupper($p, 'UTF-8') === $p && (mb_strlen($w) > 6 || count(preg_split('/\s+/u', $p)) > 1)) return '';
    if (mb_strtoupper($w, 'UTF-8') === $w) $w = mb_strtolower($w, 'UTF-8');
    // «matias» → «Matias».
    return mb_strtoupper(mb_substr($w, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($w, 1, null, 'UTF-8');
}

/** El {{1}} del «Hola …» de una plantilla al cliente: el nombre de pila o el saludo sin nombre. */
function wabot_saludo_nombre($persona, $negocio = '') {
    return wabot_renovacion_nombre($persona, $negocio) ?: WABOT_SALUDO_SIN_NOMBRE;
}

/**
 * Manda la plantilla a una fila. $enviar(clave, fila, valores) reemplaza la red
 * en los tests. Devuelve 'ok', 'ya' (el chat ya lo tuvo este mes), 'sin_chat', 'telefono', 'ambiguo', 'ocupado' o 'error'.
 */
function wabot_renovacion_enviar_fila(array $f, $cfg, $enviar = null) {
    $negocio = $f['negocio'] !== '' ? $f['negocio'] : 'tu negocio';
    $valores = ['nombre' => wabot_saludo_nombre($f['persona'], $f['negocio']), 'negocio' => $negocio, 'monto' => wabot_moneda($f['monto']) . ' por mes'];

    if ($f['tel'] === '') return 'sin_chat';
    $clave = wabot_renovacion_clave($f['tel'], $motivo);
    if ($clave === null) return $motivo === 'ambiguo' ? 'ambiguo' : 'telefono';
    if ($enviar) return $enviar($clave, $f, $valores) ? 'ok' : 'error';

    $lock = wabot_lock_tomar($clave);
    if (!$lock) return 'ocupado';
    try {
        $conv = wabot_conv_load($clave);
        // Segundo candado: si el chat ya recibió el aviso este mes, no se repite aunque el registro se haya perdido.
        $ya = (int)($conv['renovacion_aviso_ts'] ?? 0);
        if ($ya && gmdate('Y-m', $ya - 3 * 3600) === gmdate('Y-m', time() - 3 * 3600)) return 'ya';
        if (trim((string)($conv['nombre_negocio'] ?? '')) === '' && $f['negocio'] !== '') $conv['nombre_negocio'] = $f['negocio'];
        // 10-dic: el pedido de una persona no frena un aviso de pago (wabot_pagos_plantilla_cliente).
        if (wabot_cola_tiene($clave)) return 'ocupado';
        if (!wabot_enviar_plantilla($conv, 'renovacion_por_fuera', $cfg, $valores)) return 'error';
        $conv['renovacion_aviso_ts'] = time();
        wabot_conv_save($conv);
        return 'ok';
    } finally {
        wabot_lock_soltar($lock);
    }
}

/** "2026-03-14" → "14/03/2026"; '' si no viene. */
function wabot_renovacion_fecha_texto($ymd) {
    return preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', (string)$ymd, $m) ? "$m[3]/$m[2]/$m[1]" : '';
}

/** El aviso a Pablo (16-nov) para una fila: [titulo, renglones, clave del chat o '']. */
function wabot_renovacion_aviso_texto(array $f) {
    $clave = $f['tel'] !== '' ? (wabot_renovacion_clave($f['tel'], $motivo) ?? '') : '';
    $cliente = trim($f['persona'] . ($f['persona'] !== '' && $f['negocio'] !== '' ? ' — ' : '') . $f['negocio']);
    $desde = wabot_renovacion_fecha_texto($f['desde']);
    return ['💵 Pago por afuera: hoy le toca pagar', [
        'Cliente: ' . ($cliente !== '' ? $cliente : 'sin nombre en la ficha'),
        'WhatsApp: ' . ($clave !== '' ? '+' . $clave : ($f['tel'] !== '' ? $f['tel'] . ' (no parece un número de WhatsApp)' : 'sin teléfono cargado')),
        'Monto: ' . ($f['monto'] > 0 ? wabot_moneda($f['monto']) . ' por mes' : 'sin monto en la ficha'),
        'Día de cobro: el ' . $f['dia'] . ' de cada mes',
        $desde !== '' ? 'Cliente desde: ' . $desde : '',
        'Pagan por afuera (transferencia), no por Mercado Pago.',
    ], $clave];
}

/**
 * La corrida del cron. El día del cobro le avisa a Pablo por WhatsApp con los
 * datos del cliente (16-nov) y, desde el 23-nov, le manda al cliente la plantilla
 * de renovación; también el «recibimos tu pago» de los recién marcados «Pagó».
 * Para los tests: $estado (sin disco), $enviar(clave, fila, valores, plantilla)
 * y $avisar(titulo, renglones, clave).
 */
function wabot_renovacion_correr($cfg, $ahora = null, $estado = null, $enviar = null, $avisar = null) {
    $ahora = $ahora ?? time();
    $res = ['revisados' => 0, 'enviados' => 0, 'fallidos' => 0, 'detalle' => []];
    if (wabot_hora_local($ahora) < WABOT_RENOVACION_HORA || wabot_hora_local($ahora) >= 20) return $res;

    $enDisco = $estado === null;
    $estado = $estado ?? wabot_renovacion_estado();
    $avisar = $avisar ?? 'wabot_aviso_cobro_pablo';
    /* 10-dic: no se guarda la copia entera leída al arrancar (pisaba lo que el admin sincronizó mientras el cron
     * mandaba los WhatsApp): bajo el candado del archivo se aplica solo lo que cambió esta corrida, y lo que
     * queda en disco pasa a ser la base y el estado con el que sigue. */
    $base = $estado;
    $guardar = function () use (&$estado, &$base) {
        $estado = $base = wabot_estado_guardar_fusionado('renovaciones', $base, $estado, WABOT_RENOVACION_MAPAS,
            'wabot_renovacion_estado', 'wabot_renovacion_guardar');
    };

    if (!$estado['lista']) return $res;
    if ($ahora - (int)$estado['sync_ts'] > WABOT_RENOVACION_LISTA_VIEJA) {
        // Sin abrir el admin hace más de un mes: puede haber bajas que el bot no sabe.
        if (!$estado['aviso_vieja_ts']) {
            $avisar('Avisos de pago por afuera frenados', ['La lista de los que pagan por afuera tiene más de 35 días. Abrí el admin (Mantenimiento) para actualizarla.'], '');
            $estado['aviso_vieja_ts'] = $ahora;
            if ($enDisco) $guardar();
        }
        return $res + ['lista_vieja' => true];
    }

    $hoy = gmdate('Y-m-d', $ahora - 3 * 3600);
    $mes = substr($hoy, 0, 7);
    $res += ['clientes' => 0, 'pagos' => 0, 'previos' => 0];
    $estado += ['pagos_cola' => [], 'previos' => [], 'plazos' => []];
    foreach ($estado['lista'] as $f) {
        $res['revisados']++;

        /* 6-dic: WABOT_RECORDATORIO_PREVIO_DIAS antes del cobro, el recordatorio con el link de pago (y el alias).
         * Del segundo pago en adelante, sin marcar pagado por adelantado y sin un cobro anterior todavía impago
         * (ese ya tiene sus avisos). Si ese día no pudo salir (pago dudoso, MP sin contestar), al otro. */
        $proximo = wabot_renovacion_proximo_cobro($f['dia'], $ahora);
        $faltan = wabot_renovacion_dias_entre($hoy, $proximo);
        $previo = (array)($estado['previos'][$f['id']] ?? []);
        $plazoViejo = (string)($estado['plazos'][$f['id']]['cobro'] ?? '');
        if ($faltan >= 1 && $faltan <= WABOT_RECORDATORIO_PREVIO_DIAS && (string)($previo['cobro'] ?? '') !== $proximo
            && ($f['desde'] === '' || $f['desde'] < $hoy) && (string)($f['pagado'] ?? '') < $proximo && (int)$f['monto'] > 0
            && ($plazoViejo === '' || $plazoViejo >= $proximo)) {
            $r = wabot_pagos_plantilla_cliente($f + ['_cobro' => $proximo, '_monto' => (int)$f['monto']], 'recordatorio_pago_previo',
                wabot_pagos_nombre_negocio($f) + ['fecha' => wabot_renovacion_fecha_texto($proximo), 'monto' => wabot_moneda($f['monto']) . ' por mes', '_pago_monto' => (int)$f['monto']],
                // 10-dic: la marca en la charla lleva la web (id): dos webs del mismo cliente con el mismo día de cobro son dos avisos.
                $cfg, 'previo:' . $f['id'] . ':' . $proximo, $enviar);
            if (wabot_pagos_resultado_final($r) || $faltan === 1 && wabot_hora_local($ahora) >= 19) {
                $estado['previos'][$f['id']] = ['cobro' => $proximo, 'res' => $r, 'ts' => $ahora];
                if ($r === 'ok') $res['previos']++;
                $res['detalle'][] = ['id' => $f['id'], 'previo' => $r];
                wabot_log('recordatorio_previo_cliente', ['id' => $f['id'], 'tel' => $f['tel'], 'cobro' => $proximo, 'resultado' => $r]);
                if ($enDisco) $guardar();
            }
        }

        if (wabot_renovacion_dia_del_mes($f['dia'], $ahora) !== $hoy) continue;
        // El día del alta ya pagó el primer mes: el aviso es del segundo pago en adelante.
        if ($f['desde'] !== '' && $f['desde'] >= $hoy) continue;
        $env = (array)($estado['enviados'][$f['id']] ?? []);

        // La plantilla al cliente (23-nov), salvo que ya haya pagado este cobro por adelantado.
        $cliente = (string)($env['cliente_mes'] ?? '') === $mes ? (string)($env['cliente'] ?? '') : null;
        if ($cliente === null) {
            $cliente = (string)($f['pagado'] ?? '') >= $hoy ? 'pagado'
                : wabot_pagos_plantilla_cliente($f + ['_cobro' => $hoy, '_monto' => (int)$f['monto']], 'renovacion_por_fuera',
                    wabot_pagos_nombre_negocio($f) + ['monto' => wabot_moneda($f['monto']) . ' por mes'], $cfg, 'renovacion:' . $f['id'] . ':' . $mes, $enviar);   // 10-dic: por web
            if (wabot_pagos_resultado_final($cliente)) {
                $env['cliente_mes'] = $mes;
                $env['cliente'] = $cliente;
                if ($cliente === 'ok') {
                    $res['clientes']++;
                    // Desde el recordatorio corren los días (WABOT_PLAZO_DIAS_POR_FUERA) hasta el aviso de 48 h.
                    $estado['plazos'][$f['id']] = ['cobro' => $hoy, 'aviso_ts' => $ahora];
                }
                wabot_log('renovacion_cliente', ['id' => $f['id'], 'tel' => $f['tel'], 'resultado' => $cliente]);
                $estado['enviados'][$f['id']] = $env + ['ts' => $ahora];
                if ($enDisco) $guardar();
            }
        }
        /* 6-dic: el plazo arranca aunque el recordatorio del día no haya salido por un pago dudoso o porque MP
         * no contestó (5-dic, Bernardon: dudoso todo el día, al cliente no le llegó nada y el aviso quedó solo
         * en Pablo). Los avisos que siguen vuelven a pasar por el chequeo en MP; el de los 2 días es el primero
         * que le llega. Sin teléfono, número raro, plantilla apagada o ya pagó: no hay plazo, como antes. */
        if (in_array($cliente, ['ok', 'ya', 'dudoso', 'error_mp', 'error', 'ocupado', 'frenado'], true)
            && (string)($estado['plazos'][$f['id']]['cobro'] ?? '') !== $hoy && (string)($f['pagado'] ?? '') < $hoy) {
            $estado['plazos'][$f['id']] = ['cobro' => $hoy, 'aviso_ts' => $ahora, 'dia_res' => $cliente];
            if ($enDisco) $guardar();
        }

        if ((string)($env['mes'] ?? '') === $mes) continue;
        [$titulo, $lineas, $clave] = wabot_renovacion_aviso_texto($f);
        $lineas[] = $cliente === 'pagado' ? 'Ya lo marcaste pagado: al cliente no se le mandó el recordatorio.' : wabot_pagos_resultado_texto($cliente);
        if ((string)($estado['plazos'][$f['id']]['cobro'] ?? '') === $hoy && wabot_plantilla_config('recordatorio_pago_pendiente', $cfg) !== null) {
            $lineas[] = 'Si no paga, el ' . wabot_renovacion_fecha_texto(gmdate('Y-m-d', strtotime($hoy . ' 12:00 UTC') + WABOT_RECORDATORIO_PENDIENTE_DIAS * 86400))
                . ' le llega otro recordatorio con el link de pago.';
        }
        $ok = (bool)$avisar($titulo, $lineas, $clave);
        if (!$ok) { $res['fallidos']++; continue; }   // no salió: la próxima pasada lo reintenta (hasta las 20 h)
        $estado['enviados'][$f['id']] = array_merge((array)($estado['enviados'][$f['id']] ?? []), ['mes' => $mes, 'ts' => $ahora, 'ok' => true, 'resultado' => 'pablo']);
        if ($enDisco) $guardar();
        $res['enviados']++;
        $res['detalle'][] = ['id' => $f['id'], 'resultado' => 'pablo', 'cliente' => $cliente];
        wabot_log('renovacion_aviso', ['id' => $f['id'], 'tel' => $f['tel'], 'resultado' => 'pablo']);
    }

    $porId = [];
    foreach ($estado['lista'] as $f) $porId[$f['id']] = $f;

    /* El plazo (Pablo, 23-nov: «si pagan por afuera, y a los 7 días de darle el aviso de que
     * tiene que pagar, se le da un aviso de 48 hs; si no paga, se da de baja»; 30-nov: «a los 5
     * días si no contesta mandar mensaje para que se acuerde y dar aviso de 48hs, a las 48hs
     * mandarme mensaje a mi whatsapp»; esa tarde: «7 días y que no sean 48hs si no una semana más»).
     * Corre solo desde un recordatorio que le llegó; marcar «Pagó» ese cobro lo corta. */
    $estado += ['plazos' => []];
    foreach ((array)$estado['plazos'] as $id => $p) {
        $f = $porId[$id] ?? null;
        $cobro = (string)($p['cobro'] ?? '');
        // Ya no paga por afuera, pagó ese cobro, o es de hace más de 2 meses: el plazo se cierra.
        if (!$f || $cobro === '' || (string)($f['pagado'] ?? '') >= $cobro || $ahora - (int)($p['aviso_ts'] ?? 0) > 62 * 86400) {
            unset($estado['plazos'][$id]);
            continue;
        }
        if (!empty($p['vencido_ts'])) continue;
        $motivo = 'no pagó el cobro del ' . wabot_renovacion_fecha_texto($cobro) . ' (paga por afuera)';
        /* 6-dic: WABOT_RECORDATORIO_PENDIENTE_DIAS después del cobro, sin pago, el recordatorio con el link
         * (Pablo, «Sí, cambialo»: «si contesta "ya te transfiero" o 👍 y no paga, recordatorio a las 24-48 h, no
         * a los 7 días»). Va prometa o no; el aviso de los 7 días y la semana para pagar siguen igual. Si el cron
         * lo agarra tarde (a 2 días o menos del de los 7), no sale. */
        if (empty($p['r2_ts']) && empty($p['a48_ts']) && $cobro >= WABOT_RECORDATORIO_PENDIENTE_DESDE
            && wabot_renovacion_dias_entre($cobro, $hoy) >= WABOT_RECORDATORIO_PENDIENTE_DIAS) {
            $r = $ahora >= (int)$p['aviso_ts'] + (WABOT_PLAZO_DIAS_POR_FUERA - 2) * 86400 ? 'tarde'
                : wabot_pagos_plantilla_cliente($f + ['_cobro' => $cobro, '_monto' => (int)$f['monto']], 'recordatorio_pago_pendiente',
                    wabot_pagos_nombre_negocio($f) + ['monto' => wabot_moneda($f['monto']), 'fecha' => wabot_renovacion_fecha_texto($cobro), '_pago_monto' => (int)$f['monto']],
                    $cfg, 'r2:' . $id . ':' . $cobro, $enviar);
            if (!wabot_pagos_resultado_final($r)) continue;
            $estado['plazos'][$id]['r2_ts'] = $ahora;
            $estado['plazos'][$id]['r2_res'] = $r;
            $res['detalle'][] = ['id' => $id, 'recordatorio_2d' => $r];
            wabot_log('recordatorio_pendiente_cliente', ['id' => $id, 'tel' => $f['tel'], 'cobro' => $cobro, 'resultado' => $r]);
            if ($r === 'pago_mp') {
                [, $l, $c] = wabot_pagos_aviso_vencido($f, $motivo);
                $avisar('✅ Ya pagó según Mercado Pago', [$l[0], $l[1], 'Cobro del ' . wabot_renovacion_fecha_texto($cobro) . ' (paga por afuera)', wabot_pagos_resultado_texto($r),
                    'No le mandé el recordatorio de los 2 días. Marcale «💵 Pagó» así tampoco le llega el aviso de los 7 días.'], $c);
            }
            if ($enDisco) $guardar();
            continue;
        }
        if (empty($p['a48_ts'])) {
            if ($ahora < (int)$p['aviso_ts'] + WABOT_PLAZO_DIAS_POR_FUERA * 86400) continue;
            $r = wabot_pagos_plantilla_cliente($f + ['_cobro' => $cobro, '_monto' => (int)$f['monto']], 'aviso_pago_48h', wabot_pagos_nombre_negocio($f) + ['monto' => wabot_moneda($f['monto'])],
                $cfg, 'a48:' . $id . ':' . $cobro, $enviar);
            if (!wabot_pagos_resultado_final($r)) continue;
            $estado['plazos'][$id]['a48_ts'] = $ahora;
            $estado['plazos'][$id]['a48_res'] = $r;
            [$t, $l, $c] = wabot_pagos_aviso_48h($f, $motivo, $r);
            $avisar($t, $l, $c);
            $res['detalle'][] = ['id' => $id, 'aviso_48h' => $r];
            wabot_log('aviso_48h_cliente', ['id' => $id, 'tel' => $f['tel'], 'cobro' => $cobro, 'resultado' => $r, 'via' => 'por_fuera']);
            if ($enDisco) $guardar();
            continue;
        }
        // 9-dic: el día antes del «dar de baja», al cliente «mañana se da de baja el servicio».
        $pb = wabot_pagos_aviso_baja_manana($p, $f, $f['monto'], $cobro, $cfg, 'pb:' . $id . ':' . $cobro, $enviar, $ahora);
        if ($pb !== null) {
            if (!wabot_pagos_aviso_baja_manana_final($pb)) continue;
            $estado['plazos'][$id]['pb_ts'] = $ahora;
            $estado['plazos'][$id]['pb_res'] = $pb;
            if ($pb === 'pago_mp') { [$t, $l, $c] = wabot_pagos_aviso_baja_manana_pago($f, $motivo); $avisar($t, $l, $c); }
            $res['detalle'][] = ['id' => $id, 'aviso_baja_manana' => $pb];
            wabot_log('aviso_baja_manana_cliente', ['id' => $id, 'tel' => $f['tel'], 'cobro' => $cobro, 'resultado' => $pb, 'via' => 'por_fuera']);
            if ($enDisco) $guardar();
            continue;
        }
        // Ese aviso encontró el pago en MP: no corre el «dar de baja» (que Pablo le marque «💵 Pagó»).
        if (($p['pb_res'] ?? '') === 'pago_mp') continue;
        if (($p['a48_res'] ?? '') !== 'ok' || $ahora < (int)$p['a48_ts'] + wabot_pagos_plazo_horas($p) * 3600) continue;
        [$t, $l, $c] = wabot_pagos_aviso_vencido($f, $motivo);
        if (!$avisar($t, $l, $c)) continue;
        wabot_pagos_vencido_anotar($f, $motivo, $ahora);
        $estado['plazos'][$id]['vencido_ts'] = $ahora;
        $res['detalle'][] = ['id' => $id, 'vencido' => true];
        wabot_log('pago_vencido', ['id' => $id, 'tel' => $f['tel'], 'cobro' => $cobro, 'via' => 'por_fuera']);
        if ($enDisco) $guardar();
    }

    // «Recibimos tu pago» de los que Pablo marcó con «💵 Pagó» en el admin (23-nov).
    foreach ((array)$estado['pagos_cola'] as $id => $p) {
        $f = $porId[$id] ?? null;
        // Ya no está en la lista (baja, dejó de pagar por afuera) o la marca tiene más de 3 días: no se manda tarde.
        if (!$f || $ahora - (int)($p['ts'] ?? 0) > 3 * 86400) {
            unset($estado['pagos_cola'][$id]);
            wabot_log('pago_recibido_cliente', ['id' => $id, 'pagado' => $p['pagado'] ?? '', 'resultado' => $f ? 'vencido' : 'sin_fila', 'via' => 'por_fuera']);
            continue;
        }
        /* 10-dic (Marmolería LG): pagó el 4, Pablo le contestó «recibido» ese día y el «Pagó» del admin se
         * marcó el 9: el «recibimos tu pago» le cayó cinco días tarde, en medio de otra charla. Si Pablo
         * ya le contestó ese pago y pasó más de un día, la confirmación la dio él. */
        $claveP = (string)($f['tel'] ?? '') !== '' ? wabot_renovacion_clave((string)$f['tel']) : null;
        if ($claveP !== null && wabot_pagos_confirmado_a_mano(wabot_conv_load($claveP), $ahora, (string)$p['pagado'])) {
            unset($estado['pagos_cola'][$id]);
            $res['detalle'][] = ['id' => $id, 'pago_recibido' => 'confirmado_a_mano'];
            wabot_log('pago_recibido_cliente', ['id' => $id, 'tel' => $f['tel'], 'pagado' => $p['pagado'], 'resultado' => 'confirmado_a_mano', 'via' => 'por_fuera']);
            continue;
        }
        $hasta = wabot_renovacion_mas_un_mes((string)$p['pagado']);
        $r = wabot_pagos_plantilla_cliente($f, 'pago_recibido',
            wabot_pagos_nombre_negocio($f) + ['monto' => wabot_moneda($f['monto']), 'fecha' => wabot_renovacion_fecha_texto($hasta)],
            $cfg, 'pago:' . $id . ':' . $p['pagado'], $enviar);
        if (!wabot_pagos_resultado_final($r)) continue;
        unset($estado['pagos_cola'][$id]);
        if ($r === 'ok') $res['pagos']++;
        $res['detalle'][] = ['id' => $id, 'pago_recibido' => $r];
        wabot_log('pago_recibido_cliente', ['id' => $id, 'tel' => $f['tel'], 'pagado' => $p['pagado'], 'resultado' => $r, 'via' => 'por_fuera']);
    }
    if ($enDisco) $guardar();
    return $res + ($enDisco ? [] : ['estado' => $estado]);
}
