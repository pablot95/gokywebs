<?php
/**
 * wabot/pagos-seguimiento.php — lo que el bot ya le mandó a cada cliente por un cobro
 * que falló, para Mantenimiento → Pagos fallidos del admin (Pablo, 5-dic: «agregar a
 * pagos fallidos un listado de mensajes que ya se mandaron (las etapas, no los textos
 * enteros) y que falta mandar y cuándo se van a mandar»).
 *
 * Solo lee lo que ya guardan las dos secuencias:
 *   - cobros-rechazados.json (suscripción de MP): `clientes` {marca: registro}, con las
 *     marcas primero:{cobro}, ultimo:{cobro}, baja:{pre} y pago:{pago}; `enviados`
 *     {cobro: …} = el aviso a Pablo de ese cobro; `lista` = de quién es cada suscripción.
 *   - renovaciones.json (paga por afuera): `enviados` {id: {cliente_mes, cliente, ts}} =
 *     el recordatorio del día del cobro; `plazos` {id: {cobro, aviso_ts, a48_ts, …}}.
 * Las fechas de lo que falta las arma el admin con `plazos` (los mismos números que
 * usan los crons), así un cambio de plazo acá se ve allá sin tocar el admin.
 */

require_once __DIR__ . '/cobros-rechazados.php';   // trae renovacion.php

/** Los campos de un registro que le sirven al admin (sin teléfonos ni nombres). */
function wabot_pagos_seg_registro(array $e) {
    $out = [];
    foreach (['ts', 'a48_ts', 'vencido_ts', 'cerrado', 'cruzado_ts', 'aviso_ts', 'plazo_h', 'pb_ts'] as $k) {
        if (!empty($e[$k])) $out[$k] = (int)$e[$k];
    }
    foreach (['res', 'a48_res', 'pb_res', 'pre', 'id', 'desde', 'hasta', 'paso', 'cobro'] as $k) {
        if (isset($e[$k]) && (string)$e[$k] !== '') $out[$k] = (string)$e[$k];
    }
    // Lo que se anotó a mano en el registro (un envío manual, un plazo corrido por pedido de Pablo).
    $nota = trim(implode(' · ', array_filter([(string)($e['nota'] ?? ''), (string)($e['corrido'] ?? '')])));
    if ($nota !== '') $out['nota'] = mb_substr($nota, 0, 200);
    return $out;
}

/* Lo que contestó el cliente (Pablo, 6-dic: «quiero que si el cliente contestó, figure ahí la
 * respuesta»). wabot_conv_resolver recorre las 4000 charlas por cada teléfono; acá se arma el
 * índice una sola vez (últimos 8 dígitos → claves de WhatsApp). Las de Instagram no entran: los
 * avisos de cobro salen siempre por WhatsApp. */
function wabot_pagos_seg_indice_chats() {
    $idx = [];
    foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
        $k = basename($f, '.json');
        if (!ctype_digit($k)) continue;
        foreach (wabot_tel_abonados($k) as $a) $idx[$a][$k] = true;
    }
    return $idx;
}

/** La charla de ese teléfono (la clave), o null si no hay una sola. */
function wabot_pagos_seg_clave($tel, array $idx) {
    $tel = preg_replace('/\D+/', '', (string)$tel);
    if ($tel === '') return null;
    if (is_file(wabot_conv_path($tel))) return $tel;
    $claves = [];
    foreach (wabot_tel_abonados($tel) as $a) foreach (array_keys($idx[$a] ?? []) as $k) $claves[$k] = true;
    return count($claves) === 1 ? (string)key($claves) : null;
}

/** Los mensajes del cliente desde $desde (los últimos 4, cortos): [{ts, t}]. */
function wabot_pagos_seg_mensajes($clave, $desde) {
    $conv = json_decode((string)@file_get_contents(wabot_conv_path($clave)), true);
    $out = [];
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        if (!is_array($fila) || ($fila['q'] ?? '') !== 'cliente' || (int)($fila['ts'] ?? 0) < $desde) continue;
        $t = trim(preg_replace('/\s+/u', ' ', (string)($fila['t'] ?? '')));
        if ($t === '') continue;
        $out[] = ['ts' => (int)$fila['ts'], 't' => mb_strlen($t) > 280 ? mb_substr($t, 0, 279) . '…' : $t];
    }
    return array_slice($out, -4);
}

/**
 * {id: [{ts, t}]}: lo que escribió cada cliente desde el primer aviso de cobro que le salió
 * (de hace 62 días como mucho). El admin se queda con los del cobro que muestra.
 */
function wabot_pagos_seg_respuestas(array $cr, array $rv, $ahora) {
    $tel = [];
    foreach ((array)$cr['lista'] as $f) if ((string)($f['tel'] ?? '') !== '') $tel[(string)$f['id']] = (string)$f['tel'];
    foreach ((array)$rv['lista'] as $f) if ((string)($f['tel'] ?? '') !== '') $tel[(string)$f['id']] = (string)$f['tel'];
    $idDePre = [];
    foreach ((array)$cr['lista'] as $f) $idDePre[(string)$f['pre']] = (string)$f['id'];
    foreach ((array)$cr['conocidos'] as $pre => $f) {
        if (is_array($f) && !isset($idDePre[(string)$pre])) $idDePre[(string)$pre] = (string)($f['id'] ?? '');
    }

    // Desde cuándo mirar cada uno: el primer aviso que le llegó.
    $desde = [];
    $anotar = function ($id, $ts) use (&$desde) {
        $ts = (int)$ts;
        if ($id === '' || $ts <= 0) return;
        if (!isset($desde[$id]) || $ts < $desde[$id]) $desde[$id] = $ts;
    };
    foreach ((array)$cr['clientes'] as $marca => $e) {
        // El «recibimos tu pago» no es un aviso de cobro: lo que conteste ahí no va.
        if (strpos((string)$marca, 'pago:') === 0) continue;
        if (!is_array($e) || !in_array((string)($e['res'] ?? ''), ['ok', 'ya'], true)) continue;
        $anotar($idDePre[(string)($e['pre'] ?? '')] ?? (string)($e['id'] ?? ''), $e['ts'] ?? 0);
    }
    foreach ((array)$rv['plazos'] as $id => $p) if (is_array($p)) $anotar((string)$id, $p['aviso_ts'] ?? 0);
    foreach ((array)$rv['enviados'] as $id => $e) {
        if (is_array($e) && in_array((string)($e['cliente'] ?? ''), ['ok', 'ya'], true)) $anotar((string)$id, $e['ts'] ?? 0);
    }

    $idx = null;
    $out = [];
    foreach ($desde as $id => $ts) {
        if (!isset($tel[$id])) continue;
        $ts = max($ts, (int)$ahora - 62 * 86400);
        if ($idx === null) $idx = wabot_pagos_seg_indice_chats();
        $clave = wabot_pagos_seg_clave($tel[$id], $idx);
        if ($clave === null) continue;
        $m = wabot_pagos_seg_mensajes($clave, $ts);
        if ($m) $out[$id] = $m;
    }
    return $out;
}

function wabot_pagos_seguimiento($cfg) {
    $cr = wabot_cobro_rech_estado();
    $rv = wabot_renovacion_estado();

    $mp = [];
    foreach ((array)$cr['clientes'] as $marca => $e) {
        if (is_array($e)) $mp[(string)$marca] = wabot_pagos_seg_registro($e);
    }
    // De quién es cada suscripción para el bot: sin `seguro` o sin teléfono, al cliente no le escribe.
    $lista = [];
    foreach ((array)$cr['lista'] as $f) {
        $lista[(string)$f['pre']] = ['id' => (string)$f['id'], 'seguro' => !empty($f['seguro']), 'tel' => (string)($f['tel'] ?? '') !== ''];
    }
    $aPablo = [];
    foreach ((array)$cr['enviados'] as $cobro => $e) {
        if (is_array($e)) $aPablo[(string)$cobro] = (int)($e['ts'] ?? 0);
    }

    $renov = [];
    foreach ((array)$rv['enviados'] as $id => $e) {
        if (!is_array($e)) continue;
        $renov[(string)$id]['envio'] = [
            'mes' => (string)($e['cliente_mes'] ?? ''),
            'res' => (string)($e['cliente'] ?? ''),
            'ts' => (int)($e['ts'] ?? 0),
            'pablo_mes' => (string)($e['mes'] ?? ''),
        ];
    }
    foreach ((array)$rv['plazos'] as $id => $p) {
        if (is_array($p)) $renov[(string)$id]['plazo'] = wabot_pagos_seg_registro($p);
    }

    $plantillas = [];
    foreach (['renovacion_por_fuera', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'aviso_pago_48h', 'aviso_baja_manana', 'suscripcion_cancelada'] as $k) {
        $plantillas[$k] = wabot_plantilla_config($k, $cfg) !== null;
    }

    return [
        'ok' => true,
        'ahora' => time(),
        'mp' => $mp,
        'lista' => $lista,
        'a_pablo' => $aPablo,
        'renov' => $renov,
        'respuestas' => wabot_pagos_seg_respuestas($cr, $rv, time()),
        'plantillas' => $plantillas,
        'plazos' => [
            'dias_por_fuera' => WABOT_PLAZO_DIAS_POR_FUERA,
            'dias_ultimo' => WABOT_PLAZO_DIAS_ULTIMO_INTENTO,
            'aviso_horas' => WABOT_PLAZO_AVISO_HORAS,
            'baja_manana_horas' => WABOT_AVISO_BAJA_MANANA_HORAS,
            'hora_desde' => WABOT_COBRO_RECH_HORA_DESDE,
            'hora_hasta' => WABOT_COBRO_RECH_HORA_HASTA,
            'hora_renovacion' => WABOT_RENOVACION_HORA,
        ],
    ];
}
