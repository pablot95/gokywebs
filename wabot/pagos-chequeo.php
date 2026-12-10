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
 *             de alguien que es él: mismo email o CUIT que sus suscripciones o que pagos ya
 *             confirmados, o el email de MP trae un apellido o una palabra del negocio que es
 *             solo de él (vanesalinas1365@… → Vanesa Salinas, titular de la suscripción de Mundo
 *             de colores). No se le manda nada; a Pablo le llega el renglón.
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
    // Se pide siempre desde 120 días atrás y se filtra: un solo pedido por corrida (los emails y CUITs de
    // las suscripciones salen de sus cobros, que son mensuales).
    $base = (int)(floor((time() - 120 * 86400) / 86400) * 86400);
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
        $nombres = [(string)($f['persona'] ?? ''), (string)($f['negocio'] ?? '')];
        foreach (wabot_chequeo_pres_de($id) as $pre) $nombres[] = (string)(wabot_chequeo_titulares()[$pre] ?? '');
        $out[$id] = ['emails' => array_keys($em), 'cuits' => array_keys($cu), 'palabras' => wabot_chequeo_palabras_nombre($nombres), 'tel8' => $t8];
    }
    return $out;
}

/** El titular de cada suscripción de MP (nombre y apellido): [pre => nombre]. Caché por corrida. */
function wabot_chequeo_titulares() {
    if (isset($GLOBALS['WABOT_TEST_TITULARES'])) return (array)$GLOBALS['WABOT_TEST_TITULARES'];
    static $t = null;
    if ($t !== null) return $t;
    $t = [];
    try {
        require_once __DIR__ . '/auditar-vinculos.php';
        foreach (wabot_audvinc_suscripciones('wabot_pagos_mp') as $pre => $s) $t[$pre] = (string)$s['nombre_mp'];
    } catch (Throwable $e) {
        wabot_log('error', ['donde' => 'chequeo_titulares', 'msg' => mb_substr($e->getMessage(), 0, 200)]);
    }
    return $t;
}

/**
 * Las palabras que identifican a un cliente en un email: apellidos (todo menos el primer nombre de la
 * persona o del titular de MP) y palabras del negocio, de 5 letras o más, sin las de rubro ni nombres comunes.
 */
function wabot_chequeo_palabras_nombre(array $nombres) {
    static $comunes = ['tienda', 'store', 'shop', 'online', 'estudio', 'servicio', 'servicios', 'construcciones', 'construciones', 'construccion',
        'gestoria', 'libreria', 'mueble', 'muebles', 'muebleria', 'estetica', 'beauty', 'center', 'centro', 'turismo', 'viajes', 'consultora',
        'consulting', 'carpinteria', 'herreria', 'metalica', 'premium', 'market', 'mayorista', 'distribuciones', 'distribuidora', 'bazar',
        'perfumes', 'accesorios', 'indumentaria', 'deportes', 'sabores', 'dulce', 'todos', 'arg', 'argentina', 'oficial', 'grupo', 'group',
        'profesional', 'coach', 'asociacion', 'cooperativa', 'limitada', 'mutual', 'personal', 'transporte', 'trasporte', 'fletes',
        'mensajeria', 'games', 'plus', 'service', 'hermanos', 'hnos', 'pinturas', 'marmoleria', 'cabeza', 'rifas', 'super', 'mundo',
        'colores', 'espacio', 'universo', 'resiliente', 'psico', 'iglesia', 'inmobiliaria', 'propiedades', 'maria', 'mariana', 'mariela',
        'natalia', 'daniela', 'gabriela', 'carolina', 'florencia', 'agustina', 'jorge', 'carlos', 'gustavo', 'marcelo', 'sebastian',
        'martin', 'pablo', 'diego', 'javier', 'alejandro', 'alejandra', 'andrea', 'silvana', 'claudia', 'patricia', 'laura', 'romina',
        'cecilia', 'andres', 'fernanda', 'fernando', 'roberto', 'ricardo', 'gonzalo', 'nicolas', 'cristina', 'veronica', 'valeria',
        'victoria', 'eugenia', 'soledad', 'luciana', 'lorena', 'vanesa', 'vanina', 'karina', 'marina', 'paola', 'sandra', 'susana'];
    $out = [];
    foreach ($nombres as $i => $n) {
        $palabras = preg_split('/[^a-z]+/', strtr(mb_strtolower((string)$n, 'UTF-8'), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n'])) ?: [];
        $palabras = array_values(array_filter($palabras, 'strlen'));
        foreach ($palabras as $k => $w) {
            /* 10-dic: el primer nombre de la persona (0) y de cada titular de MP (2 en adelante) no identifica
             * a nadie, como dice arriba y nunca se había aplicado: la transferencia de otra «camila» o de otro
             * «matias» por el mismo monto daba por pago el cobro del cliente homónimo. Del negocio (1), todo. */
            if ($i !== 1 && $k === 0 && count($palabras) > 1) continue;
            if (strlen($w) < 5 || in_array($w, $comunes, true)) continue;
            $out[$w] = true;
        }
    }
    return array_keys($out);
}

/**
 * De quién es un pago: el id de la ficha si es de un solo cliente (email o CUIT conocido; si no, una
 * palabra del nombre que está en el email y es de un solo cliente), o '' si no se sabe.
 */
function wabot_chequeo_dueno(array $p, array $ident) {
    /* 6-dic: el link de pago de los recordatorios lleva el código de la charla en la referencia
     * (GKY-<código>-REN-…): el código da el chat y el chat, el cliente con ese teléfono. */
    if (preg_match('/^GKY-([A-Z0-9]{1,12})-/i', (string)($p['referencia'] ?? ''), $m) && strtoupper($m[1]) !== 'PAGO') {
        $cod = strtoupper($m[1]);
        $clave = isset($GLOBALS['WABOT_TEST_CODIGOS']) ? (string)($GLOBALS['WABOT_TEST_CODIGOS'][$cod] ?? '') : wabot_codigo_buscar($cod);
        $t8 = wabot_pagos_tel8($clave);
        if (strlen($t8) === 8) {
            $porRef = array_keys(array_filter($ident, function ($i) use ($t8) { return (string)($i['tel8'] ?? '') === $t8; }));
            if (count($porRef) === 1) return (string)$porRef[0];
        }
    }
    $porDato = [];
    foreach ($ident as $id => $i) {
        if (($p['email'] !== '' && in_array($p['email'], $i['emails'], true)) || ($p['cuit'] !== '' && in_array($p['cuit'], $i['cuits'], true))) $porDato[$id] = true;
    }
    if (count($porDato) === 1) return (string)array_key_first($porDato);
    if (count($porDato) > 1) return '';
    $local = preg_replace('/[^a-z]+/', '', strtolower((string)strtok($p['email'], '@')));
    if (strlen($local) < 5) return '';
    // Si la palabra está en el email de más de un cliente, gana la más larga (jchavarriachaves: «chavarri», no «chava»).
    $porNombre = [];
    foreach ($ident as $id => $i) {
        foreach ((array)($i['palabras'] ?? []) as $w) if (strpos($local, $w) !== false) $porNombre[$id] = max($porNombre[$id] ?? 0, strlen($w));
    }
    if (!$porNombre) return '';
    arsort($porNombre);
    $largos = array_values($porNombre);
    return count($largos) === 1 || $largos[0] > $largos[1] ? (string)array_key_first($porNombre) : '';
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
    $avisar = $avisar ?? ($GLOBALS['WABOT_TEST_CHEQUEO_AVISAR'] ?? 'wabot_aviso_cobro_pablo');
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
    $ident = wabot_chequeo_identidades(wabot_chequeo_pagos($ahora - 120 * 86400), $clientes);
    $misPres = array_flip(array_merge(wabot_chequeo_pres_de($id), (string)($f['pre'] ?? '') !== '' ? [(string)$f['pre']] : []));

    // 1) Suyo seguro: su suscripción cobró, o pagó alguien que sabemos que es él.
    foreach ($pagos as $p) {
        if ($p['tipo'] === 'suscripcion' && isset($misPres[$p['suscripcion']])) {
            return ['estado' => 'pago', 'detalle' => 'Mercado Pago cobró su suscripción el ' . wabot_chequeo_fecha($p['ts']) . ' (' . wabot_moneda($p['monto']) . ')'];
        }
        if (in_array($p['tipo'], ['transferencia_mp', 'checkout'], true) && $id !== '' && wabot_chequeo_dueno($p, $ident) === $id && wabot_chequeo_monto_ok($p['monto'], $monto)) {
            return ['estado' => 'pago', 'detalle' => 'en Mercado Pago entró ' . wabot_moneda($p['monto']) . ' el ' . wabot_chequeo_fecha($p['ts']) . ' por ' . wabot_chequeo_medio($p)];
        }
    }

    // 2) Pagos de ese monto que no son de nadie conocido.
    $deOtro = function (array $p) use ($ident, $id) {
        if ($p['tipo'] === 'suscripcion') return true;
        $d = wabot_chequeo_dueno($p, $ident);
        return $d !== '' && $d !== $id;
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
                if (!wabot_chequeo_monto_ok($p['monto'], $c['monto'] ?? 0) || empty($c['dia'])) continue;
                // Su cobro de ese mes (o del anterior/siguiente) a 7 días o menos del pago, y sin marcar «Pagó».
                $cerca = false;
                foreach ([-1, 0, 1] as $dm) {
                    $ref = strtotime(gmdate('Y-m-15', $p['ts']) . ' 12:00 UTC ' . ($dm >= 0 ? '+' : '') . $dm . ' month');
                    $cobro = wabot_renovacion_dia_del_mes((int)$c['dia'], $ref + 3 * 3600);
                    if (abs((strtotime($cobro . ' 15:00 UTC') ?: 0) - $p['ts']) <= 7 * 86400 && (string)($c['pagado'] ?? '') < $cobro) $cerca = true;
                }
                if ($cerca) $esperan[] = trim((string)($c['negocio'] ?? '')) ?: ('ficha ' . ($c['id'] ?? ''));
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
