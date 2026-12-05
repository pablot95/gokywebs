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
    foreach (['ts', 'a48_ts', 'vencido_ts', 'cerrado', 'cruzado_ts', 'aviso_ts', 'plazo_h'] as $k) {
        if (!empty($e[$k])) $out[$k] = (int)$e[$k];
    }
    foreach (['res', 'a48_res', 'pre', 'id', 'desde', 'hasta', 'paso', 'cobro'] as $k) {
        if (isset($e[$k]) && (string)$e[$k] !== '') $out[$k] = (string)$e[$k];
    }
    // Lo que se anotó a mano en el registro (un envío manual, un plazo corrido por pedido de Pablo).
    $nota = trim(implode(' · ', array_filter([(string)($e['nota'] ?? ''), (string)($e['corrido'] ?? '')])));
    if ($nota !== '') $out['nota'] = mb_substr($nota, 0, 200);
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
    foreach (['renovacion_por_fuera', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'aviso_pago_48h', 'suscripcion_cancelada'] as $k) {
        $plantillas[$k] = wabot_plantilla_config($k, $cfg) !== null;
    }

    return [
        'ok' => true,
        'ahora' => time(),
        'mp' => $mp,
        'lista' => $lista,
        'a_pablo' => $aPablo,
        'renov' => $renov,
        'plantillas' => $plantillas,
        'plazos' => [
            'dias_por_fuera' => WABOT_PLAZO_DIAS_POR_FUERA,
            'dias_ultimo' => WABOT_PLAZO_DIAS_ULTIMO_INTENTO,
            'aviso_horas' => WABOT_PLAZO_AVISO_HORAS,
            'hora_desde' => WABOT_COBRO_RECH_HORA_DESDE,
            'hora_hasta' => WABOT_COBRO_RECH_HORA_HASTA,
            'hora_renovacion' => WABOT_RENOVACION_HORA,
        ],
    ];
}
