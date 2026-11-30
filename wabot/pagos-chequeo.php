<?php
/**
 * wabot/pagos-chequeo.php — antes de pedirle plata a un cliente, mirar Mercado Pago.
 *
 * Pablo, 30-nov-2026: «siempre antes de mandar nada habría que revisar si efectivamente pagó o no,
 * no importa si en admin todavía no se marcó como pagado, hay que revisar mercadopago».
 *
 * Lo usa wabot_pagos_plantilla_cliente (renovacion.php) con las plantillas que piden plata
 * (WABOT_PAGOS_PLANTILLAS_DE_COBRO). Mira los pagos aprobados de la cuenta desde 3 días antes del
 * cobro y decide:
 *   'pago'    ya pagó: MP cobró su suscripción, o entró un pago de ese monto (o 2-3 meses juntos)
 *             de alguien que sabemos que es él (el titular de alguna de sus suscripciones, por
 *             id de usuario de MP, email o CUIT). No se le manda nada; a Pablo le llega el renglón.
 *   'dudoso'  entró un pago de ese monto y no se sabe de quién es (transferencia bancaria al CVU,
 *             que no trae quién la mandó, o de una cuenta de MP que no conocemos) y no lo explica
 *             otro cliente que Pablo ya marcó «Pagó» esos días. Se frena hasta
 *             WABOT_CHEQUEO_ESPERA_H horas y a Pablo le llega UN aviso por pago con los que esperan
 *             ese monto, para que marque «Pagó» al que corresponda. Pasado el plazo, sale igual.
 *   'no'      no hay nada en MP: sale.
 *   'error'   MP no contestó: no sale y se reintenta en la próxima pasada.
 * Estado: data/pagos-chequeo.json {pagos: {id_pago: {visto_ts, avisado_ts}}}.
 */

require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/pagos.php';

const WABOT_CHEQUEO_ESPERA_H = 24;
const WABOT_CHEQUEO_ARCHIVO = WABOT_DATA . '/pagos-chequeo.json';

/** Los pagos aprobados de la cuenta desde $desdeTs (normalizados por pagos.php), con caché por corrida. */
function wabot_chequeo_pagos($desdeTs) {
    if (isset($GLOBALS['WABOT_TEST_MP_PAGOS'])) {
        return array_values(array_filter((array)$GLOBALS['WABOT_TEST_MP_PAGOS'], function ($p) use ($desdeTs) { return (int)$p['ts'] >= (int)$desdeTs; }));
    }
    static $cache = [];
    // Se pide siempre desde 40 días atrás y se filtra: un solo pedido por corrida.
    $base = (int)(floor((time() - 40 * 86400) / 86400) * 86400);
    if (!isset($cache[$base])) {
        $yo = wabot_pagos_mp_yo('wabot_pagos_mp');
        $todos = wabot_pagos_buscar('wabot_pagos_mp', $yo, $base);
        // Para el titular hace falta el id de usuario de MP del que pagó: pagos.php no lo guarda.
        $cache[$base] = $todos;
    }
    return array_values(array_filter($cache[$base], function ($p) use ($desdeTs) { return (int)$p['ts'] >= (int)$desdeTs; }));
}

/** Las suscripciones (preapproval) de un cliente, por su id de ficha: las de la lista y las conocidas. */
function wabot_chequeo_pres_de($id) {
    $id = (string)$id;
    if ($id === '') return [];
    $c = $GLOBALS['WABOT_TEST_COBROS_ESTADO'] ?? json_decode((string)@file_get_contents(WABOT_DATA . '/cobros-rechazados.json'), true);
    $pres = [];
    foreach (array_merge((array)($c['lista'] ?? []), array_values((array)($c['conocidos'] ?? []))) as $f) {
        if (is_array($f) && (string)($f['id'] ?? '') === $id && (string)($f['pre'] ?? '') !== '') $pres[(string)$f['pre']] = true;
    }
    return array_keys($pres);
}

/**
 * Quién es cada cliente para MP: emails y CUITs con los que pagó alguna de sus suscripciones
 * (sale de los mismos pagos de la ventana de 40 días) y los pagos que pagos.php le confirmó a su chat.
 * [id_ficha => ['emails' => [..], 'cuits' => [..]]]
 */
function wabot_chequeo_identidades(array $pagos, array $clientes) {
    $porPre = [];
    foreach ($pagos as $p) {
        if ($p['tipo'] === 'suscripcion' && $p['suscripcion'] !== '') $porPre[$p['suscripcion']][] = $p;
    }
    $confirmados = [];
    $pm = $GLOBALS['WABOT_TEST_PAGOS_MP'] ?? json_decode((string)@file_get_contents(WABOT_DATA . '/pagos-mp.json'), true);
    foreach ((array)($pm['pagos'] ?? []) as $x) {
        if (is_array($x) && ($x['estado'] ?? '') === 'confirmado' && !empty($x['clave'])) $confirmados[] = $x;
    }
    $out = [];
    foreach ($clientes as $f) {
        $id = (string)($f['id'] ?? '');
        if ($id === '') continue;
        $em = $cu = [];
        foreach (wabot_chequeo_pres_de($id) as $pre) {
            foreach ($porPre[$pre] ?? [] as $p) {
                if ($p['email'] !== '') $em[$p['email']] = true;
                if ($p['cuit'] !== '') $cu[$p['cuit']] = true;
            }
        }
        $t8 = wabot_pagos_tel8($f['tel'] ?? '');
        foreach ($confirmados as $x) {
            if (strlen($t8) === 8 && wabot_pagos_tel8($x['clave']) === $t8) {
                if (($x['email'] ?? '') !== '') $em[$x['email']] = true;
                if (($x['cuit'] ?? '') !== '') $cu[$x['cuit']] = true;
            }
        }
        $out[$id] = ['emails' => array_keys($em), 'cuits' => array_keys($cu)];
    }
    return $out;
}

/** Todos los clientes que pagan (por afuera y por suscripción), para saber de quién es cada pago. */
function wabot_chequeo_clientes() {
    if (isset($GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'])) return (array)$GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'];
    $out = [];
    $r = json_decode((string)@file_get_contents(WABOT_DATA . '/renovaciones.json'), true);
    foreach ((array)($r['lista'] ?? []) as $f) if (is_array($f) && !empty($f['id'])) $out[(string)$f['id']] = $f + ['por_fuera' => true];
    $c = json_decode((string)@file_get_contents(WABOT_DATA . '/cobros-rechazados.json'), true);
    foreach ((array)($c['lista'] ?? []) as $f) if (is_array($f) && !empty($f['id']) && !isset($out[(string)$f['id']])) $out[(string)$f['id']] = $f;
    return $out;
}

/** ¿El monto del pago es el del cliente (1, 2 o 3 meses)? */
function wabot_chequeo_monto_ok($pago, $monto) {
    $monto = (int)$monto;
    if ($monto <= 0) return false;
    foreach ([1, 2, 3] as $k) if ((int)$pago === $monto * $k) return true;
    return false;
}

function wabot_chequeo_es_de(array $p, array $ident) {
    return ($p['email'] !== '' && in_array($p['email'], $ident['emails'], true)) || ($p['cuit'] !== '' && in_array($p['cuit'], $ident['cuits'], true));
}

function wabot_chequeo_estado() {
    if (isset($GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'])) return $GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'];
    $j = json_decode((string)@file_get_contents(WABOT_CHEQUEO_ARCHIVO), true);
    return ['pagos' => (array)($j['pagos'] ?? [])];
}

function wabot_chequeo_guardar(array $e) {
    $e['pagos'] = array_filter($e['pagos'], function ($x) { return is_array($x) && (int)($x['visto_ts'] ?? 0) > time() - 60 * 86400; });
    if (isset($GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'])) { $GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'] = $e; return; }
    wabot_json_guardar_atomico(WABOT_CHEQUEO_ARCHIVO, ['pagos' => $e['pagos']]);
}

function wabot_chequeo_fecha($ts) { return gmdate('d/m H:i', (int)$ts - 3 * 3600); }

function wabot_chequeo_medio(array $p) {
    if ($p['tipo'] === 'transferencia') return 'transferencia bancaria al CVU (MP no dice quién la mandó)';
    if ($p['tipo'] === 'transferencia_mp') return 'transferencia de una cuenta de MP' . ($p['email'] !== '' ? ' (' . $p['email'] . ($p['cuit'] !== '' ? ', CUIT ' . $p['cuit'] : '') . ')' : '');
    if ($p['tipo'] === 'checkout') return 'link de pago' . ($p['email'] !== '' ? ' (' . $p['email'] . ')' : '');
    return $p['tipo'];
}

/**
 * El chequeo. $f: la fila del cliente (id, tel, persona, negocio, pre si tiene suscripción);
 * $desde: Y-m-d del cobro; $monto: lo que debe. Devuelve ['estado' => pago|dudoso|no|error, 'detalle' => texto].
 * $avisar(titulo, renglones, clave) reemplaza el WhatsApp a Pablo en los tests.
 */
function wabot_pagos_chequeo_mp(array $f, $desde, $monto, $avisar = null) {
    $avisar = $avisar ?? 'wabot_aviso_cobro_pablo';
    $ahora = (int)($GLOBALS['WABOT_TEST_AHORA'] ?? time());
    $desdeTs = (strtotime((string)$desde . ' 03:00 UTC') ?: $ahora) - 3 * 86400;
    try {
        $pagos = wabot_chequeo_pagos($desdeTs);
    } catch (Throwable $e) {
        wabot_log('error', ['donde' => 'chequeo_mp', 'msg' => mb_substr($e->getMessage(), 0, 200)]);
        return ['estado' => 'error', 'detalle' => 'Mercado Pago no contestó'];
    }
    $id = (string)($f['id'] ?? '');
    $clientes = wabot_chequeo_clientes();
    if ($id !== '' && !isset($clientes[$id])) $clientes[$id] = $f;
    $ident = wabot_chequeo_identidades(wabot_chequeo_pagos($ahora - 40 * 86400), $clientes);
    $mio = $ident[$id] ?? ['emails' => [], 'cuits' => []];
    $misPres = array_flip(array_merge(wabot_chequeo_pres_de($id), (string)($f['pre'] ?? '') !== '' ? [(string)$f['pre']] : []));

    // 1) Suyo seguro: su suscripción cobró, o pagó alguien que sabemos que es él.
    foreach ($pagos as $p) {
        if ($p['tipo'] === 'suscripcion' && isset($misPres[$p['suscripcion']])) {
            return ['estado' => 'pago', 'detalle' => 'Mercado Pago cobró su suscripción el ' . wabot_chequeo_fecha($p['ts']) . ' (' . wabot_moneda($p['monto']) . ')'];
        }
        if (in_array($p['tipo'], ['transferencia_mp', 'checkout'], true) && wabot_chequeo_es_de($p, $mio) && wabot_chequeo_monto_ok($p['monto'], $monto)) {
            return ['estado' => 'pago', 'detalle' => 'en Mercado Pago entró ' . wabot_moneda($p['monto']) . ' el ' . wabot_chequeo_fecha($p['ts']) . ' por ' . wabot_chequeo_medio($p)];
        }
    }

    // 2) Pagos de ese monto que no son de nadie conocido.
    $deOtro = function (array $p) use ($ident, $id) {
        if ($p['tipo'] === 'suscripcion') return true;
        foreach ($ident as $otro => $i) if ($otro !== $id && wabot_chequeo_es_de($p, $i)) return true;
        return false;
    };
    // Los que Pablo ya marcó «Pagó» esos días con el mismo monto se llevan un pago cada uno.
    $marcados = [];
    foreach ($clientes as $otro => $c) {
        if ($otro === $id || empty($c['pagado'])) continue;
        $marcados[] = ['monto' => (int)($c['monto'] ?? 0), 'ts' => strtotime($c['pagado'] . ' 15:00 UTC') ?: 0];
    }
    $sueltos = [];
    foreach ($pagos as $p) {
        if (!in_array($p['tipo'], ['transferencia', 'transferencia_mp', 'checkout'], true) || !wabot_chequeo_monto_ok($p['monto'], $monto) || $deOtro($p)) continue;
        foreach ($marcados as $k => $m) {
            if (wabot_chequeo_monto_ok($p['monto'], $m['monto']) && abs($p['ts'] - $m['ts']) <= 4 * 86400) { unset($marcados[$k]); continue 2; }
        }
        $sueltos[] = $p;
    }
    if (!$sueltos) return ['estado' => 'no', 'detalle' => 'en Mercado Pago no hay pagos suyos desde el ' . wabot_chequeo_fecha($desdeTs)];

    // 3) Dudoso: se frena hasta WABOT_CHEQUEO_ESPERA_H horas desde que se vio cada pago; a Pablo, un aviso por pago.
    $estado = wabot_chequeo_estado();
    $frena = [];
    foreach ($sueltos as $p) {
        $e = $estado['pagos'][$p['id']] ?? null;
        if (!$e) {
            $esperan = [];
            foreach ($clientes as $c) {
                if (wabot_chequeo_monto_ok($p['monto'], $c['monto'] ?? 0) && (string)($c['pagado'] ?? '') < gmdate('Y-m-d', $p['ts'] - 25 * 86400)) $esperan[] = trim((string)($c['negocio'] ?? '')) ?: ('ficha ' . ($c['id'] ?? ''));
            }
            $esperan = array_values(array_unique(array_filter($esperan)));
            $ok = $avisar('💵 Entró un pago y no sé de quién es', [
                wabot_moneda($p['monto']) . ' el ' . wabot_chequeo_fecha($p['ts']) . ', ' . wabot_chequeo_medio($p) . '.',
                'Lo tengo en cuenta antes de pedirle el pago a ' . (trim((string)($f['negocio'] ?? '')) ?: 'un cliente') . '.',
                $esperan ? 'Pagan ese monto: ' . implode(', ', array_slice($esperan, 0, 12)) . (count($esperan) > 12 ? '…' : '') . '.' : '',
                'Si es de alguno, marcale «💵 Pagó» en el admin. A los de ese monto les frené el aviso de cobro ' . WABOT_CHEQUEO_ESPERA_H . ' h; si no marcás nada, sale igual.',
            ], '');
            $estado['pagos'][$p['id']] = $e = ['visto_ts' => $ahora, 'avisado_ts' => $ok ? $ahora : 0, 'monto' => $p['monto']];
            wabot_chequeo_guardar($estado);
        }
        if ($ahora < (int)$e['visto_ts'] + WABOT_CHEQUEO_ESPERA_H * 3600) $frena[] = $p;
    }
    if ($frena) {
        $p = $frena[0];
        return ['estado' => 'dudoso', 'detalle' => 'entró ' . wabot_moneda($p['monto']) . ' el ' . wabot_chequeo_fecha($p['ts']) . ' sin saber de quién es (' . wabot_chequeo_medio($p) . ')'];
    }
    return ['estado' => 'no', 'detalle' => 'los pagos de ese monto sin dueño ya esperaron ' . WABOT_CHEQUEO_ESPERA_H . ' h'];
}
