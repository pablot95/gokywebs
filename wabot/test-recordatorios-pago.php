<?php
/**
 * Recordatorios de pago con link (6-dic): 2 días antes del cobro, a los 2 días sin pago, el plazo que
 * arranca aunque el aviso del día quede frenado por un pago dudoso, y el link de pago (GKY-<código>-REN-…)
 * que el chequeo reconoce y pagos.php no toma como venta nueva. Solo CLI, sin red ni disco del bot.
 *   php wabot/test-recordatorios-pago.php
 */
require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/renovacion.php';
require_once __DIR__ . '/plantillas-recordatorio-pago.php';

$ar = function ($s) { return (int)strtotime($s . ' -03:00'); };
$GLOBALS['WABOT_TEST_BAJAS'] = [];
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_LOGS'] = false;
$cfg = wabot_config_load();
foreach (['renovacion_por_fuera', 'aviso_pago_48h', 'recordatorio_pago_previo', 'recordatorio_pago_pendiente', 'pago_recibido'] as $k) {
    $cfg['plantillas'][$k] = array_merge((array)$cfg['plantillas'][$k], ['activa' => true, 'automatico' => true]);
}
$envios = [];
$enviar = function ($clave, $f, $valores, $plantilla) use (&$envios) { $envios[] = [$plantilla, $clave, $valores]; return true; };
$avisos = [];
$avisar = function ($t, $l, $c) use (&$avisos) { $avisos[] = [$t, implode("\n", $l), $c]; return true; };
$de = function ($p) use (&$envios) { return array_values(array_filter($envios, function ($e) use ($p) { return $e[0] === $p; })); };
$titulos = function () use (&$avisos) { return array_column($avisos, 0); };

echo "=== Las plantillas ===\n";
$p = wabot_textos_default()['plantillas'];
foreach (['recordatorio_pago_previo', 'recordatorio_pago_pendiente'] as $k) {
    $t = str_replace("\r\n", "\n", $p[$k]['texto']);   // en la PC el checkout tiene CRLF; en el servidor, LF
    caso("$k: utilidad, apagada hasta que Meta la apruebe", $p[$k]['categoria'] === 'UTILITY' && empty($p[$k]['activa']));
    caso("$k: Alias, CVU y Nombre en renglones", strpos($t, "Alias: gokywebs\nCVU: 0000003100053462800156\nNombre: Pablo Travi") !== false, json_encode($t, JSON_UNESCAPED_UNICODE));
    caso("$k: sin «¿» y sin saludar al negocio", strpos($t, '¿') === false && strpos($t, 'Hola {negocio}') === false && strpos($t, 'Hola {nombre}') === 0);
    caso("$k: botón al link de pago con una sola variable al final", $p[$k]['boton'] === ['pago'] && $p[$k]['boton_url'] === 'https://www.gokywebs.com/pago/?p={{1}}');
    $comp = wabot_rec_pago_componentes($k);
    $cuerpo = $comp[0]['text'];
    caso("$k: para Meta, {campo} → {{n}} en orden y con ejemplos", !preg_match('/\{[a-z]+\}/', $cuerpo) && substr_count($cuerpo, '{{') === count($p[$k]['params'])
        && count($comp[0]['example']['body_text'][0]) === count($p[$k]['params']) && $comp[1]['buttons'][0]['example'] === ['https://www.gokywebs.com/pago/?p=25000-AB'], $cuerpo);
    caso("$k: no empieza ni termina con una variable (Meta lo rechaza)", !preg_match('/^\{\{|\}\}$/', trim($cuerpo)));
}
caso('las dos piden plata: pasan por el chequeo en MP', in_array('recordatorio_pago_previo', WABOT_PAGOS_PLANTILLAS_DE_COBRO, true) && in_array('recordatorio_pago_pendiente', WABOT_PAGOS_PLANTILLAS_DE_COBRO, true));

echo "\n=== Fechas ===\n";
caso('próximo cobro: el de este mes si no pasó', wabot_renovacion_proximo_cobro(15, $ar('2026-12-13 11:00:00')) === '2026-12-15');
caso('próximo cobro: hoy cuenta', wabot_renovacion_proximo_cobro(13, $ar('2026-12-13 11:00:00')) === '2026-12-13');
caso('próximo cobro: el del mes que viene si ya pasó', wabot_renovacion_proximo_cobro(2, $ar('2026-12-13 11:00:00')) === '2027-01-02');
caso('próximo cobro: el 31 en febrero es el 28', wabot_renovacion_proximo_cobro(31, $ar('2027-02-01 11:00:00')) === '2027-02-28');
caso('días entre fechas, con cambio de año', wabot_renovacion_dias_entre('2026-12-31', '2027-01-02') === 2);

echo "\n=== Paga por afuera: 2 días antes → el día → 2 días después → 7 días ===\n";
$fila = function ($pagado = '', $desde = '2026-11-15') {
    return wabot_renovacion_fila(['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan Pérez', 'negocio' => 'Panadería Sol',
        'monto' => 20000, 'dia' => 15, 'desde' => $desde, 'pagado' => $pagado]);
};
$estado = function ($ts, $pagado = '', $desde = '2026-11-15') use ($fila) {
    return ['lista' => [$fila($pagado, $desde)], 'sync_ts' => $ts, 'enviados' => [], 'aviso_vieja_ts' => 0, 'pagos_visto' => [], 'pagos_cola' => [],
        'pagos_init' => true, 'plazos' => [], 'previos' => []];
};
$correr = function ($cuando, $e) use ($cfg, $enviar, $avisar, $ar) {
    $e['sync_ts'] = $ar($cuando) - 600;
    return wabot_renovacion_correr($cfg, $ar($cuando), $e, $enviar, $avisar);
};

$envios = []; $avisos = [];
$r = $correr('2026-12-12 11:00:00', $estado($ar('2026-12-12 10:00:00')));
caso('3 días antes, nada', !$envios && !$avisos);
$r = $correr('2026-12-13 10:30:00', $r['estado']);
$pv = $de('recordatorio_pago_previo');
caso('2 días antes: el recordatorio con el link de pago', count($pv) === 1 && $pv[0][2] == ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'fecha' => '15/12/2026', 'monto' => '$20.000 por mes', 'pago' => '20000'],
    json_encode($envios, JSON_UNESCAPED_UNICODE));
caso('a Pablo no le llega nada por eso', !$avisos);
caso('queda anotado', ($r['estado']['previos']['clientes:AAA']['cobro'] ?? '') === '2026-12-15' && $r['estado']['previos']['clientes:AAA']['res'] === 'ok');
$envios = [];
$r = $correr('2026-12-13 15:00:00', $r['estado']);
$r = $correr('2026-12-14 11:00:00', $r['estado']);
caso('no se repite ese día ni al otro', !$envios);

$r = $correr('2026-12-15 10:30:00', $r['estado']);
caso('el día del cobro: la renovación de siempre', count($de('renovacion_por_fuera')) === 1 && ($r['estado']['plazos']['clientes:AAA']['cobro'] ?? '') === '2026-12-15');
caso('y a Pablo le dice cuándo sale el recordatorio de los 2 días', count($avisos) === 1 && strpos($avisos[0][1], 'el 17/12/2026 le llega otro recordatorio con el link de pago') !== false,
    json_encode($avisos, JSON_UNESCAPED_UNICODE));
$envios = []; $avisos = [];
$r = $correr('2026-12-16 11:00:00', $r['estado']);
caso('al día siguiente nada', !$envios && !$avisos);
$r = $correr('2026-12-17 10:30:00', $r['estado']);
$r2 = $de('recordatorio_pago_pendiente');
caso('a los 2 días sin pagar: el recordatorio con el link', count($r2) === 1 && $r2[0][2] == ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$20.000', 'fecha' => '15/12/2026', 'pago' => '20000'],
    json_encode($envios, JSON_UNESCAPED_UNICODE));
caso('sin aviso a Pablo (ya sabe del cobro)', !$avisos);
$envios = [];
$r = $correr('2026-12-18 11:00:00', $r['estado']);
$r = $correr('2026-12-21 11:00:00', $r['estado']);
caso('no se repite', !$envios && !$avisos);
$r = $correr('2026-12-22 10:30:00', $r['estado']);
caso('a los 7 días, el aviso de pago pendiente como siempre', count($de('aviso_pago_48h')) === 1 && $titulos() === ['⏳ Aviso de pago pendiente (una semana para pagar)'], json_encode($titulos(), JSON_UNESCAPED_UNICODE));

echo "\n=== Cuándo no sale ===\n";
$envios = [];
$correr('2026-12-13 10:30:00', $estado($ar('2026-12-13 10:00:00'), '2026-12-15'));
caso('pagado por adelantado: ni el de 2 días antes', !$de('recordatorio_pago_previo'));
$envios = [];
$correr('2026-12-13 10:30:00', $estado($ar('2026-12-13 10:00:00'), '', '2026-12-13'));
caso('el día del alta (ya pagó el primer mes): no', !$de('recordatorio_pago_previo'));
$envios = [];
$conDeuda = $estado($ar('2026-12-13 10:00:00'));
$conDeuda['plazos']['clientes:AAA'] = ['cobro' => '2026-11-15', 'aviso_ts' => $ar('2026-11-15 10:30:00'), 'a48_ts' => $ar('2026-11-22 10:30:00'), 'a48_res' => 'ok', 'vencido_ts' => $ar('2026-11-29 10:30:00')];
$correr('2026-12-13 10:30:00', $conDeuda);
caso('con el cobro anterior impago (ya tiene sus avisos): no', !$de('recordatorio_pago_previo'));
$envios = [];
$r = $correr('2026-12-14 10:30:00', $estado($ar('2026-12-14 10:00:00')));
caso('si 2 días antes no salió, sale 1 día antes', count($de('recordatorio_pago_previo')) === 1);
$envios = [];
$sinMonto = $estado($ar('2026-12-13 10:00:00')); $sinMonto['lista'][0]['monto'] = 0;
$correr('2026-12-13 10:30:00', $sinMonto);
caso('sin monto en la ficha: no (no hay link que armar)', !$de('recordatorio_pago_previo'));
$envios = [];
$e = $correr('2026-12-15 10:30:00', $estado($ar('2026-12-15 10:00:00')))['estado'];
$e['lista'] = [$fila('2026-12-15')];
$correr('2026-12-17 10:30:00', $e);
caso('si Pablo marcó «Pagó», el de los 2 días no sale', !$de('recordatorio_pago_pendiente'));
$envios = [];
$e = $correr('2026-12-15 10:30:00', $estado($ar('2026-12-15 10:00:00')))['estado'];
$correr('2026-12-20 12:00:00', $e);
caso('si el cron lo agarra a 2 días del aviso de los 7, no sale', !$de('recordatorio_pago_pendiente'));
$envios = [];
$viejo = $estado($ar('2026-12-06 10:00:00'));
$viejo['lista'][0]['dia'] = 3;
$viejo['plazos']['clientes:AAA'] = ['cobro' => '2026-12-03', 'aviso_ts' => $ar('2026-12-03 10:30:00')];
$correr('2026-12-06 11:00:00', $viejo);
caso('los atrasados de antes del 7-dic no lo reciben (los seguía Pablo)', !$de('recordatorio_pago_pendiente'));

echo "\n=== El día del cobro con un pago dudoso: el plazo corre igual (Bernardon, 5-dic) ===\n";
$GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'] = ['pagos' => []];
$GLOBALS['WABOT_TEST_PAGOS_MP'] = ['pagos' => []];
$GLOBALS['WABOT_TEST_COBROS_ESTADO'] = ['lista' => [], 'conocidos' => []];
$GLOBALS['WABOT_TEST_TITULARES'] = [];
$GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'] = ['clientes:AAA' => ['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => 20000, 'dia' => 15, 'pagado' => '']];
$pago = function ($id, $monto, $cuando, $tipo, $email = '', $ref = '') use ($ar) {
    return ['id' => $id, 'monto' => $monto, 'ts' => $ar($cuando), 'tipo' => $tipo, 'email' => $email, 'cuit' => '', 'suscripcion' => '', 'cuota' => 0, 'referencia' => $ref];
};
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('t1', 20000, '2026-12-14 12:00:00', 'transferencia')];
$GLOBALS['WABOT_TEST_CHEQUEO_AVISAR'] = $avisar;
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-12-15 10:30:00');
$envios = []; $avisos = [];
$e = $estado($ar('2026-12-15 10:00:00'));
$e['previos']['clientes:AAA'] = ['cobro' => '2026-12-15', 'res' => 'ok', 'ts' => $ar('2026-12-13 10:30:00')];
$r = $correr('2026-12-15 10:30:00', $e);
caso('el día: frenado por el pago sin dueño', !$de('renovacion_por_fuera') && in_array('💵 Entró un pago y no sé de quién es', $titulos(), true), json_encode($titulos(), JSON_UNESCAPED_UNICODE));
caso('pero el plazo arranca igual', ($r['estado']['plazos']['clientes:AAA']['cobro'] ?? '') === '2026-12-15' && $r['estado']['plazos']['clientes:AAA']['dia_res'] === 'dudoso');
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-12-15 19:30:00');
$r = $correr('2026-12-15 19:30:00', $r['estado']);
caso('y no se pisa en las pasadas siguientes', $r['estado']['plazos']['clientes:AAA']['aviso_ts'] === $ar('2026-12-15 10:30:00'));
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-12-17 10:30:00');
$envios = [];
$r = $correr('2026-12-17 10:30:00', $r['estado']);
caso('a los 2 días (el pago sin dueño ya esperó 24 h): le llega el recordatorio, el primero', count($de('recordatorio_pago_pendiente')) === 1, json_encode($envios, JSON_UNESCAPED_UNICODE));

echo "\n=== El link de pago: el chequeo sabe de quién es ===\n";
$GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'] = ['pagos' => []];
$GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES']['clientes:CCC'] = ['id' => 'clientes:CCC', 'tel' => '1166667777', 'persona' => 'Rita', 'negocio' => 'Kiosco', 'monto' => 20000, 'dia' => 16, 'pagado' => ''];
$GLOBALS['WABOT_TEST_CODIGOS'] = ['AB' => '5491144445555'];
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('k1', 20000, '2026-12-16 09:00:00', 'checkout', 'cualquiera@gmail.com', 'GKY-AB-REN-1765900000000')];
$avisos = [];
$fA = ['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => 20000];
$c = wabot_pagos_chequeo_mp($fA, '2026-12-15', 20000, $avisar);
caso('pagó con su link (código de su charla): ya pagó', $c['estado'] === 'pago', json_encode($c, JSON_UNESCAPED_UNICODE));
caso('y para otro cliente con el mismo monto ese pago no es dudoso', wabot_pagos_chequeo_mp(['id' => 'clientes:CCC', 'tel' => '1166667777', 'negocio' => 'Kiosco', 'monto' => 20000], '2026-12-16', 20000, $avisar)['estado'] === 'no' && !$avisos);
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('k2', 20000, '2026-12-16 09:00:00', 'checkout', 'cualquiera@gmail.com', 'GKY-PAGO-REN-1765900000000')];
caso('sin código (GKY-PAGO-REN) no se le atribuye a nadie', wabot_pagos_chequeo_mp($fA, '2026-12-15', 20000, $avisar)['estado'] === 'dudoso');
$envios = [];
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('k1', 20000, '2026-12-16 09:00:00', 'checkout', 'cualquiera@gmail.com', 'GKY-AB-REN-1765900000000')];
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-12-17 10:30:00');
$e = $estado($ar('2026-12-17 10:00:00'));
$e['plazos']['clientes:AAA'] = ['cobro' => '2026-12-15', 'aviso_ts' => $ar('2026-12-15 10:30:00'), 'dia_res' => 'ok'];
$avisos = [];
$r = $correr('2026-12-17 10:30:00', $e);
caso('si ya pagó con el link, el de los 2 días no sale y a Pablo le llega «marcale Pagó»', !$de('recordatorio_pago_pendiente')
    && $titulos() === ['✅ Ya pagó según Mercado Pago'] && strpos($avisos[0][1], 'Marcale «💵 Pagó»') !== false, json_encode([$envios, $avisos], JSON_UNESCAPED_UNICODE));
unset($GLOBALS['WABOT_TEST_MP_PAGOS'], $GLOBALS['WABOT_TEST_AHORA'], $GLOBALS['WABOT_TEST_TITULARES'], $GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'],
    $GLOBALS['WABOT_TEST_COBROS_ESTADO'], $GLOBALS['WABOT_TEST_PAGOS_MP'], $GLOBALS['WABOT_TEST_CODIGOS'], $GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'], $GLOBALS['WABOT_TEST_CHEQUEO_AVISAR']);

echo "\n=== pagos.php: el pago con el link de la renovación no es una venta nueva ===\n";
$tmp = sys_get_temp_dir() . '/wabot-test-recpago-' . getmypid();
@mkdir($tmp, 0755, true);
$GLOBALS['WABOT_TEST_PAGOS_ARCHIVO'] = $tmp . '/pagos-mp.json';
$YO = '221070899';
$ahora = $ar('2026-12-16 12:00:00');
file_put_contents($GLOBALS['WABOT_TEST_PAGOS_ARCHIVO'], json_encode(['pagos' => [], 'corrida_ts' => $ahora - 1800, 'yo' => $YO]));
$cfgP = $cfg; $cfgP['pagos_auto'] = true;
$mpRen = function ($ruta) use ($YO, $ahora) {
    if (strpos($ruta, '/users/me') === 0) return ['id' => $YO];
    return ['paging' => ['total' => 1], 'results' => [[
        'id' => 555, 'status' => 'approved', 'collector_id' => $YO, 'transaction_amount' => 20000, 'date_approved' => gmdate('Y-m-d\TH:i:s.000\Z', $ahora - 600),
        'operation_type' => 'regular_payment', 'payment_type_id' => 'credit_card', 'payment_method_id' => 'visa', 'external_reference' => 'GKY-AB-REN-1765900000000',
        'point_of_interaction' => ['type' => 'CHECKOUT'], 'payer' => ['id' => '1', 'email' => 'juan@x.com']]]];
};
$confirmados = [];
$avisosCobro = [];
$rp = wabot_pagos_correr($cfgP, $ahora, ['mp' => $mpRen, 'candidatos' => [],
    'cargar' => function ($k) use (&$confirmados) { $confirmados[] = $k; return []; }, 'guardar' => function ($c) { return true; },
    'avisar_cobro' => function ($t, $l, $c) use (&$avisosCobro) { $avisosCobro[] = [$t, implode("\n", $l), $c]; return true; }]);
$fp = wabot_pagos_estado()['pagos']['555'] ?? [];
caso('queda como renovación con el link, sin confirmar (ni onboarding)', ($fp['estado'] ?? '') === 'renovacion_link' && !$confirmados && $rp['confirmados'] === 0, json_encode([$rp, $fp], JSON_UNESCAPED_UNICODE));
caso('y a Pablo le llega para marcar «Pagó»', count($avisosCobro) === 1 && strpos($avisosCobro[0][1], '$20.000') !== false && strpos($avisosCobro[0][1], 'Pagó') !== false,
    json_encode($avisosCobro, JSON_UNESCAPED_UNICODE));
@unlink($GLOBALS['WABOT_TEST_PAGOS_ARCHIVO']); @rmdir($tmp);

todo_ok();
