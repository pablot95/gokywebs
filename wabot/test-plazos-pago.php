<?php
/**
 * Plazos de pago (Pablo, 23-nov): aviso de 48 h, «dar de baja» a Pablo y el aviso de baja al
 * cliente al anotarla en Bajas. Solo CLI, sin red ni disco.
 *   php wabot/test-plazos-pago.php
 */
require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/cobros-rechazados.php';
require_once __DIR__ . '/webs-bajas.php';

$ar = function ($s) { return (int)strtotime($s . ' -03:00'); };
$GLOBALS['WABOT_TEST_COBRO_LISTAS'] = [];
$GLOBALS['WABOT_TEST_POR_FUERA'] = [];
$GLOBALS['WABOT_TEST_BAJAS'] = [];
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_PF_PAGADO'] = [];
$cfg = wabot_config_load();
foreach (['renovacion_por_fuera', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'suscripcion_cancelada', 'pago_recibido', 'aviso_pago_48h', 'servicio_dado_de_baja'] as $k) {
    $cfg['plantillas'][$k] = array_merge((array)$cfg['plantillas'][$k], ['activa' => true, 'automatico' => true]);
}
$envios = [];
$enviar = function ($clave, $f, $valores, $plantilla) use (&$envios) { $envios[] = [$plantilla, $clave, $valores]; return true; };
$avisos = [];
$avisar = function ($t, $l, $c) use (&$avisos) { $avisos[] = [$t, implode("\n", $l), $c]; return true; };
$de = function ($p) use (&$envios) { return array_values(array_filter($envios, function ($e) use ($p) { return $e[0] === $p; })); };
$titulos = function () use (&$avisos) { return array_column($avisos, 0); };

echo "=== Las plantillas ===\n";
$p = wabot_textos_default()['plantillas'];   // las oficiales: las de cobro de antes siguen hasta que Meta aprueba las *_datos (2-dic)
caso('último intento: pagar por transferencia, sin el plazo (30-nov)', ($p['cobro_rechazado_ultimo']['nombre'] ?? '') === 'cobro_rechazado_transferencia_datos'
    && strpos($p['cobro_rechazado_ultimo']['texto'], '48 hs') === false && strpos($p['cobro_rechazado_ultimo']['texto'], 'transferencia') !== false);
caso('aviso de 48 h: nombre, negocio, monto', ($p['aviso_pago_48h']['params'] ?? []) === ['nombre', 'negocio', 'monto']);
// 30-nov (Pablo: «es muy agresivo… que sea algo más amigable»): el plazo sigue, sin «Tenés 48 hs» ni «se da de baja».
// Esa tarde: «7 días y que no sean 48hs si no una semana más» → pago_pendiente_una_semana.
// 10-dic: la oficial es la *_v2, sin «¿» ni «¡» (hasta que Meta la apruebe sigue pago_pendiente_semana_datos).
caso('aviso amable: plantilla de una semana, sin amenaza', ($p['aviso_pago_48h']['nombre'] ?? '') === 'pago_pendiente_semana_datos_v2'
    && strpos($p['aviso_pago_48h']['texto'], 'en los próximos 7 días') !== false && strpos($p['aviso_pago_48h']['texto'], 'Tenés 48 hs') === false
    && strpos($p['aviso_pago_48h']['texto'], 'se da de baja') === false);
// 2-dic: los cuatro avisos de cobro llevan los datos de la cuenta en renglones (Alias / CVU / Nombre).
// (los textos oficiales: una guardada con el nombre viejo sigue hasta que Meta aprueba las nuevas)
$pd = wabot_textos_default()['plantillas'];
foreach (['renovacion_por_fuera', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'aviso_pago_48h'] as $k)
    caso("$k: Alias, CVU y Nombre en renglones", strpos($pd[$k]['texto'], "Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi") !== false && strpos($pd[$k]['texto'], 'al alias gokywebs') === false);
caso('servicio dado de baja: nombre y negocio', ($p['servicio_dado_de_baja']['params'] ?? []) === ['nombre', 'negocio']);

echo "\n=== Pagan por afuera: recordatorio → 7 días → aviso → una semana → dar de baja ===\n";
$fila = function ($pagado = '') {
    return wabot_renovacion_fila(['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan Pérez', 'negocio' => 'Panadería Sol',
        'monto' => 20000, 'dia' => 25, 'desde' => '2026-10-25', 'pagado' => $pagado]);
};
$estado = function ($ts, $pagado = '') use ($fila) {
    return ['lista' => [$fila($pagado)], 'sync_ts' => $ts, 'enviados' => [], 'aviso_vieja_ts' => 0, 'pagos_visto' => [], 'pagos_cola' => [], 'pagos_init' => true, 'plazos' => []];
};
$d25 = $ar('2026-11-25 10:30:00');
$r = wabot_renovacion_correr($cfg, $d25, $estado($d25), $enviar, $avisar);
caso('el día del cobro: recordatorio y arranca el plazo', count($de('renovacion_por_fuera')) === 1 && ($r['estado']['plazos']['clientes:AAA']['cobro'] ?? '') === '2026-11-25');

$e = $r['estado'];
$envios = []; $avisos = [];
$e['sync_ts'] = $ar('2026-12-01 10:00:00');
$r = wabot_renovacion_correr($cfg, $ar('2026-12-01 11:00:00'), $e, $enviar, $avisar);
caso('a los 6 días todavía nada', !$envios && !$avisos);

$e = $r['estado']; $e['sync_ts'] = $ar('2026-12-02 10:00:00');
$r = wabot_renovacion_correr($cfg, $ar('2026-12-02 11:00:00'), $e, $enviar, $avisar);
$a48 = $de('aviso_pago_48h');
caso('a los 7 días sin pagar: aviso de pago pendiente al cliente', count($a48) === 1 && $a48[0][2] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$20.000'], json_encode($envios, JSON_UNESCAPED_UNICODE));
caso('y a Pablo le avisa que salió', $titulos() === ['⏳ Aviso de pago pendiente (una semana para pagar)'], json_encode($titulos(), JSON_UNESCAPED_UNICODE));

$e = $r['estado']; $envios = []; $avisos = [];
$e['sync_ts'] = $ar('2026-12-04 10:00:00');
$r = wabot_renovacion_correr($cfg, $ar('2026-12-04 18:00:00'), $e, $enviar, $avisar);
caso('a las 48 h ya no vence (ahora es una semana) ni repite', !$envios && !$avisos);

$e = $r['estado']; $e['sync_ts'] = $ar('2026-12-09 10:00:00');
$r = wabot_renovacion_correr($cfg, $ar('2026-12-09 11:30:00'), $e, $enviar, $avisar);
caso('a la semana sin pagar: «dar de baja» a Pablo', $titulos() === ['⛔ Venció el plazo para pagar: dar de baja'] && strpos($avisos[0][1], 'Panadería Sol') !== false, json_encode($avisos, JSON_UNESCAPED_UNICODE));
caso('queda en vencidos para el aviso de la baja', isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']));
$avisos = [];
$e = $r['estado']; $e['sync_ts'] = $ar('2026-12-10 10:00:00');
wabot_renovacion_correr($cfg, $ar('2026-12-10 11:30:00'), $e, $enviar, $avisar);
caso('una sola vez', !$avisos);

$envios = []; $avisos = [];
$e = wabot_renovacion_correr($cfg, $d25, $estado($d25), $enviar, $avisar)['estado'];
$e['lista'] = [$fila('2026-11-25')]; $e['sync_ts'] = $ar('2026-12-02 10:00:00'); $envios = []; $avisos = [];
$r = wabot_renovacion_correr($cfg, $ar('2026-12-02 11:00:00'), $e, $enviar, $avisar);
caso('si Pablo marcó «Pagó» ese cobro, el plazo se corta', !$de('aviso_pago_48h') && !isset($r['estado']['plazos']['clientes:AAA']));

$envios = [];
$sinChat = $estado($d25); $sinChat['lista'][0]['tel'] = '';
$r = wabot_renovacion_correr($cfg, $d25, $sinChat, $enviar, $avisar);
caso('si el recordatorio no le llegó, no arranca el plazo', !isset($r['estado']['plazos']['clientes:AAA']));

echo "\n=== Web en Bajas: no le llega nada de pagos ===\n";
$GLOBALS['WABOT_TEST_BAJAS'] = [['telefono' => '+54 9 11 4444-5555', 'reactivada' => '']];
caso('la plantilla no sale («baja»)', wabot_pagos_plantilla_cliente(['tel' => '1144445555'], 'renovacion_por_fuera', [], $cfg, '', $enviar) === 'baja');
$GLOBALS['WABOT_TEST_BAJAS'] = [['telefono' => '1144445555', 'reactivada' => '2026-11-30']];
caso('reactivada: vuelve a salir', wabot_pagos_plantilla_cliente(['tel' => '1144445555'], 'renovacion_por_fuera', [], $cfg, '', $enviar) === 'ok');
$GLOBALS['WABOT_TEST_BAJAS'] = [];

echo "\n=== Suscripción, registros de antes del 30-nov: último intento (ya decía 48 h) → 48 h → dar de baja ===\n";
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$f1 = wabot_cobro_rech_fila(['id' => 'clientes:AAA', 'pre' => 'S1aaaaaa', 'tel' => '1144445555', 'persona' => 'Juan Pérez', 'negocio' => 'Panadería Sol', 'seguro' => true]);
$mp = function ($cobrado = false, $estadoSub = 'authorized', $extra = []) {
    return function ($ruta) use ($cobrado, $estadoSub, $extra) {
        if ($ruta === '/users/me') return ['id' => 999];
        if (strpos($ruta, '/v1/payments/search') === 0) return ['results' => []];
        if (strpos($ruta, '/preapproval/search') === 0) return ['paging' => ['total' => 1], 'results' => array_merge([
            ['id' => 'S1aaaaaa', 'collector_id' => 999, 'status' => $estadoSub, 'date_created' => '2026-09-10T16:00:00.000-04:00', 'summarized' => ['semaphore' => 'green']],
        ], $extra)];
        if (strpos($ruta, 'preapproval_id=S1aaaaaa') !== false) return ['results' => [
            ['id' => 7033861876, 'status' => $cobrado ? 'processed' : 'scheduled', 'debit_date' => '2026-11-10T16:00:00.000-04:00',
             'payment' => ['status' => $cobrado ? 'approved' : 'rejected']],
            ['id' => 7032750000, 'status' => 'processed', 'debit_date' => '2026-10-10T16:00:00.000-04:00', 'payment' => ['status' => 'approved']],
        ]];
        throw new RuntimeException('ruta no esperada ' . $ruta);
    };
};
$base = function ($ts) use ($f1) {
    return ['lista' => [$f1], 'sync_ts' => $ts, 'enviados' => [], 'aviso_vieja_ts' => 0, 'conocidos' => [], 'canceladas' => [],
        'clientes' => ['ultimo:7033861876' => ['ts' => $ar = $ts, 'res' => 'ok', 'pre' => 'S1aaaaaa', 'id' => 'clientes:AAA', 'desde' => '2026-11-10', 'monto' => 20000.0]]];
};
$t0 = $ar('2026-11-20 11:00:00');
$avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-21 15:00:00'), $base($t0), $mp(), $enviar, $avisar);
caso('a las 28 h del último intento nada', !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $base($t0), $mp(), $enviar, $avisar);
caso('a las 49 h sin pagar: «dar de baja» a Pablo', in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true)
    && !empty($r['estado']['clientes']['ultimo:7033861876']['vencido_ts']) && isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']), json_encode($titulos(), JSON_UNESCAPED_UNICODE));
$avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $base($t0), $mp(true), $enviar, $avisar);
caso('si MP lo terminó cobrando, se cierra sin aviso', !$avisos && !empty($r['estado']['clientes']['ultimo:7033861876']['cerrado']));
$GLOBALS['WABOT_TEST_PF_PAGADO'] = ['clientes:AAA' => '2026-11-10'];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $base($t0), $mp(false, 'cancelled'), $enviar, $avisar);
caso('si pasó a pagar por afuera y Pablo le marcó el pago, se cierra', !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true)
    && !empty($r['estado']['clientes']['ultimo:7033861876']['cerrado']), json_encode($titulos(), JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_PF_PAGADO'] = [];
$nueva = $base($t0);
$nueva['lista'][] = wabot_cobro_rech_fila(['id' => 'clientes:AAA', 'pre' => 'S2nuevaa', 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'seguro' => true]);
$avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $nueva, $mp(false, 'cancelled', [['id' => 'S2nuevaa', 'collector_id' => 999, 'status' => 'authorized', 'date_created' => '2026-11-21T10:00:00.000-04:00']]), $enviar, $avisar);
caso('si se volvió a suscribir, se cierra', !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));


echo "\n=== Suscripción desde el 30-nov: último intento (transferencia) → 2 días → aviso → una semana → dar de baja ===\n";
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$baseT = function ($ts) use ($base) {
    $b = $base($ts);
    $b['clientes']['ultimo:7033861876']['paso'] = 'transferencia';
    return $b;
};
$t0 = $ar('2026-11-20 11:00:00');
$envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-21 15:00:00'), $baseT($t0), $mp(), $enviar, $avisar);
caso('al día siguiente nada', !$de('aviso_pago_48h') && !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $baseT($t0), $mp(), $enviar, $avisar);
$a = $de('aviso_pago_48h');
caso('a los 2 días sin pagar: aviso de pago pendiente al cliente (no «dar de baja» todavía)', count($a) === 1 && $a[0][2]['monto'] === '$20.000'
    && in_array('⏳ Aviso de pago pendiente (una semana para pagar)', $titulos(), true) && !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true), json_encode([$envios, $titulos()], JSON_UNESCAPED_UNICODE));
$e = $r['estado']; $envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-23 15:00:00'), $e, $mp(), $enviar, $avisar);
caso('a las 27 h del aviso, nada', !$envios && !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-24 12:30:00'), $r['estado'], $mp(), $enviar, $avisar);
caso('a las 48 h del aviso, todavía nada (el plazo es una semana)', !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true) && empty($r['estado']['clientes']['ultimo:7033861876']['vencido_ts']));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-29 12:30:00'), $r['estado'], $mp(), $enviar, $avisar);
caso('a la semana del aviso sin pagar: «dar de baja» a Pablo', in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true)
    && !empty($r['estado']['clientes']['ultimo:7033861876']['vencido_ts']) && isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']));
// Julieta Ledesma (30-nov): Pablo le dio 48 h; el registro lo dice con `plazo_h`.
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$j = $baseT($t0);
$j['clientes']['ultimo:7033861876'] += ['a48_ts' => $ar('2026-11-22 12:00:00'), 'a48_res' => 'ok', 'plazo_h' => 48];
$avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-24 12:30:00'), $j, $mp(), $enviar, $avisar);
caso('con plazo_h 48 vence a las 48 h', in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true) && isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']), json_encode($titulos(), JSON_UNESCAPED_UNICODE));
$envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-11-22 12:00:00'), $baseT($t0), $mp(true), $enviar, $avisar);
caso('si MP lo terminó cobrando, ni aviso de 48 h', !$de('aviso_pago_48h') && !empty($r['estado']['clientes']['ultimo:7033861876']['cerrado']));

echo "\n=== Canceló la suscripción: llega la fecha → aviso → una semana → dar de baja ===\n";
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$baseB = function ($ts) use ($f1) {
    return ['lista' => [], 'sync_ts' => $ts, 'enviados' => [], 'aviso_vieja_ts' => 0, 'conocidos' => ['S1aaaaaa' => $f1], 'canceladas' => ['S1aaaaaa:cancelled' => $ts],
        'clientes' => ['baja:S1aaaaaa' => ['ts' => $ts, 'res' => 'ok', 'pre' => 'S1aaaaaa', 'id' => 'clientes:AAA', 'hasta' => '2026-12-10', 'monto' => 20000.0]]];
};
$tb = $ar('2026-11-20 11:00:00');
$envios = []; $avisos = [];
wabot_cobro_rech_correr($cfg, $ar('2026-12-09 11:00:00'), $baseB($tb), $mp(false, 'cancelled'), $enviar, $avisar);
caso('antes de la fecha, nada', !$de('aviso_pago_48h'));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-12-10 11:00:00'), $baseB($tb), $mp(false, 'cancelled'), $enviar, $avisar);
$a = $de('aviso_pago_48h');
caso('el día que vence lo pago: aviso de pago pendiente con el monto', count($a) === 1 && $a[0][2]['monto'] === '$20.000' && in_array('⏳ Aviso de pago pendiente (una semana para pagar)', $titulos(), true), json_encode($envios, JSON_UNESCAPED_UNICODE));
$e = $r['estado']; $envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-12-11 15:00:00'), $e, $mp(false, 'cancelled'), $enviar, $avisar);
caso('a las 28 h nada', !$envios && !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-12-12 11:30:00'), $r['estado'], $mp(false, 'cancelled'), $enviar, $avisar);
caso('a las 48 h todavía nada', !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$r = wabot_cobro_rech_correr($cfg, $ar('2026-12-17 11:30:00'), $r['estado'], $mp(false, 'cancelled'), $enviar, $avisar);
caso('a la semana sin pagar: «dar de baja»', in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true) && isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']));
$envios = [];
$GLOBALS['WABOT_TEST_PF_PAGADO'] = ['clientes:AAA' => '2026-12-10'];
$r = wabot_cobro_rech_correr($cfg, $ar('2026-12-10 11:00:00'), $baseB($tb), $mp(false, 'cancelled'), $enviar, $avisar);
caso('si pasó a pagar por afuera y le marcaron el pago, no hay aviso', !$de('aviso_pago_48h') && !empty($r['estado']['clientes']['baja:S1aaaaaa']['cerrado']));
$GLOBALS['WABOT_TEST_PF_PAGADO'] = [];

echo "\n=== Aviso de baja al cliente al anotar la web en Bajas ===\n";
$GLOBALS['WABOT_TEST_VENCIDOS'] = ['clientes:AAA' => ['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan Pérez', 'negocio' => 'Panadería Sol', 'ts' => time(), 'avisado_baja' => 0]];
$GLOBALS['WABOT_TEST_WEBS'] = [['id' => 'clientes:AAA', 'dominio' => 'panaderiasol.com.ar']];
$envios = [];
$rb = wabot_bajas_avisar_cliente(['dominio' => 'panaderiasol.com.ar', 'telefono' => ''], $enviar);
$sb = $de('servicio_dado_de_baja');
caso('por el dominio: le llega el aviso de baja', $rb === 'ok' && count($sb) === 1 && $sb[0][2] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol'], json_encode($envios, JSON_UNESCAPED_UNICODE));
caso('una sola vez', wabot_bajas_avisar_cliente(['dominio' => 'panaderiasol.com.ar', 'telefono' => ''], $enviar) === '' && count($de('servicio_dado_de_baja')) === 1);
$GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']['avisado_baja'] = 0; $envios = [];
caso('también por el teléfono', wabot_bajas_avisar_cliente(['dominio' => '', 'telefono' => '+54 9 11 4444-5555'], $enviar) === 'ok');

echo "
=== 30-nov: el aviso de baja sale con cualquier baja ===
";
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_WEBS'] = [['id' => 'clientes:BBB', 'dominio' => 'florcita.com.ar', 'tel' => '5491177778888', 'persona' => 'Marta', 'negocio' => 'florcita']];
$envios = [];
$rb = wabot_bajas_avisar_cliente(['web' => 'Florería Florcita', 'dominio' => 'florcita.com.ar', 'telefono' => '', 'fecha' => '2026-11-30'], $enviar);
$sb = $de('servicio_dado_de_baja');
caso('sin plazo vencido, por el dominio de la lista de webs', $rb === 'ok' && count($sb) === 1 && $sb[0][2] === ['nombre' => 'Marta', 'negocio' => 'Florería Florcita'], json_encode($envios, JSON_UNESCAPED_UNICODE));
$envios = [];
$rb = wabot_bajas_avisar_cliente(['web' => 'Otra', 'dominio' => 'otra.com.ar', 'telefono' => '1199998888', 'cliente' => 'Roberto Gómez', 'fecha' => '2026-11-30'], $enviar);
$sb = $de('servicio_dado_de_baja');
caso('sin web en la lista, con el teléfono anotado en la baja', $rb === 'ok' && count($sb) === 1 && $sb[0][2] === ['nombre' => 'Roberto', 'negocio' => 'Otra'], json_encode($envios, JSON_UNESCAPED_UNICODE));
$envios = [];
caso('sin teléfono por ningún lado no manda nada', wabot_bajas_avisar_cliente(['web' => 'X', 'dominio' => 'x.com.ar', 'telefono' => ''], $enviar) === '' && !$envios);
$p2 = wabot_config_load()['plantillas']['servicio_dado_de_baja'];
caso('la plantilla nueva dice que se reactiva con el pago', $p2['nombre'] === 'web_dada_de_baja_reactivar' && strpos($p2['texto'], 'reactivarla cuando quieras haciendo el pago') !== false);

echo "\n=== 1-dic: pausa (el cliente pidió apagarla un tiempo), no baja ===\n";
$GLOBALS['WABOT_TEST_BAJAS_ARCHIVO'] = tempnam(sys_get_temp_dir(), 'bajas');
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_WEBS'] = [['id' => 'clientes:PPP', 'dominio' => 'pausada.com.ar', 'tel' => '5491133332222', 'persona' => 'Andrés', 'negocio' => 'Pausada']];
$fp = wabot_bajas_agregar(['web' => 'Pausada', 'dominio' => 'https://www.pausada.com.ar/', 'telefono' => '5491133332222', 'fecha' => '2026-12-01', 'tipo' => 'pausa']);
caso('la pausa queda con tipo pausa y no le manda la plantilla de baja', $fp['tipo'] === 'pausa' && !isset($fp['aviso_cliente']), json_encode($fp, JSON_UNESCAPED_UNICODE));
caso('una pausa tampoco se monitorea', !empty(wabot_bajas_dominios_activos()['pausada.com.ar']));
$fb = wabot_bajas_agregar(['web' => 'De baja', 'dominio' => 'debaja.com.ar', 'fecha' => '2026-12-01', 'avisar' => 'no']);
caso('sin tipo es baja (y las filas viejas sin tipo también)', $fb['tipo'] === 'baja' && wabot_bajas_tipo(null) === 'baja' && wabot_bajas_tipo('Pausa') === 'pausa');
$fp2 = wabot_bajas_agregar(['dominio' => 'pausada.com.ar', 'motivo' => 'Sigue en pausa']);
caso('actualizar una pausa sin decir el tipo la deja en pausa', $fp2['tipo'] === 'pausa' && $fp2['web'] === 'Pausada' && count(wabot_bajas_leer()) === 2);
caso('reactivar una pausa la saca del no-monitoreo', wabot_bajas_cerrar('pausada.com.ar') && empty(wabot_bajas_dominios_activos()['pausada.com.ar']));
@unlink($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO']);
unset($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO']);

echo "\n=== 30-nov: antes de pedir plata, Mercado Pago ===\n";
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-11-30 11:00:00');
$GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'] = ['pagos' => []];
$GLOBALS['WABOT_TEST_PAGOS_MP'] = ['pagos' => []];
$GLOBALS['WABOT_TEST_COBROS_ESTADO'] = ['lista' => [], 'conocidos' => ['S9viejaa' => ['id' => 'clientes:AAA', 'pre' => 'S9viejaa']]];
$GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'] = [
    'clientes:AAA' => ['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => 20000, 'dia' => 25, 'pagado' => ''],
    'clientes:BBB' => ['id' => 'clientes:BBB', 'tel' => '1155556666', 'persona' => 'Ana', 'negocio' => 'Florería', 'monto' => 20000, 'dia' => 27, 'pagado' => '2026-11-27'],
    'clientes:CCC' => ['id' => 'clientes:CCC', 'tel' => '1166667777', 'persona' => 'Rita', 'negocio' => 'Kiosco Gutiérrez', 'monto' => 20000, 'dia' => 26, 'pagado' => ''],
    'clientes:DDD' => ['id' => 'clientes:DDD', 'tel' => '1177778888', 'persona' => 'Luis', 'negocio' => 'Bar', 'monto' => 20000, 'dia' => 5, 'pagado' => ''],
];
$GLOBALS['WABOT_TEST_TITULARES'] = ['S9viejaa' => 'Juan Carlos Pereyra'];
$pago = function ($id, $monto, $cuando, $tipo, $email = '', $cuit = '', $sus = '') use ($ar) {
    return ['id' => $id, 'monto' => $monto, 'ts' => $ar($cuando), 'tipo' => $tipo, 'email' => $email, 'cuit' => $cuit, 'suscripcion' => $sus, 'cuota' => 0, 'referencia' => ''];
};
$fA = ['id' => 'clientes:AAA', 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => 20000, '_cobro' => '2026-11-25', '_monto' => 20000];
$avisos = [];
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [];
caso('sin pagos en MP: sale', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'no');
// Le conocemos el email por una suscripción vieja suya (S9viejaa), que cobró en octubre.
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p1', 20000, '2026-10-26 10:00:00', 'suscripcion', 'juan@x.com', '20111', 'S9viejaa'),
    $pago('p2', 20000, '2026-11-27 15:00:00', 'transferencia_mp', 'juan@x.com', '20111')];
$c = wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar);
caso('transferencia de su cuenta de MP: ya pagó', $c['estado'] === 'pago' && strpos($c['detalle'], 'juan@x.com') !== false, json_encode($c, JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p1', 20000, '2026-10-26 10:00:00', 'suscripcion', 'juan@x.com', '20111', 'S9viejaa'), $pago('p3', 40000, '2026-11-28 15:00:00', 'transferencia_mp', 'juan@x.com', '20111')];
caso('dos meses juntos también cuenta', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'pago');
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p4', 20000, '2026-11-28 15:00:00', 'suscripcion', 'otro@x.com', '', 'S9viejaa')];
caso('su suscripción cobró: ya pagó', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'pago');
// Una transferencia bancaria sin dueño: la explica Florería (marcada «Pagó» el 27/11)…
$avisos = [];
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p5', 20000, '2026-11-27 12:00:00', 'transferencia')];
caso('pago sin dueño que explica otro cliente ya marcado: sale', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'no' && !$avisos);
// …pero dos no: la segunda queda dudosa.
$GLOBALS['WABOT_TEST_MP_PAGOS'][] = $pago('p6', 20000, '2026-11-28 12:00:00', 'transferencia');
$c = wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar);
caso('pago sin dueño de ese monto: se frena y a Pablo le llega uno', $c['estado'] === 'dudoso' && $titulos() === ['💵 Entró un pago y no sé de quién es']
    && strpos($avisos[0][1], 'Kiosco') !== false && strpos($avisos[0][1], 'Florería') === false, json_encode($avisos, JSON_UNESCAPED_UNICODE));
$avisos = [];
$fC = ['id' => 'clientes:CCC', 'tel' => '1166667777', 'negocio' => 'Kiosco', 'monto' => 20000];
caso('al otro que debe lo mismo también se lo frena, sin repetir el aviso', wabot_pagos_chequeo_mp($fC, '2026-11-26', 20000, $avisar)['estado'] === 'dudoso' && !$avisos);
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-12-01 12:00:00');
caso('pasadas las 24 h sin que Pablo marque nada, sale', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'no');
$GLOBALS['WABOT_TEST_AHORA'] = $ar('2026-11-30 11:00:00');
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p7', 30000, '2026-11-28 12:00:00', 'transferencia')];
caso('otro monto no cuenta', wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar)['estado'] === 'no');
$GLOBALS['WABOT_TEST_CHEQUEO_ESTADO'] = ['pagos' => []]; $avisos = [];
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p8', 20000, '2026-11-28 12:00:00', 'transferencia_mp', 'jcpereyra77@gmail.com', '27999')];
$c = wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar);
caso('el apellido del titular de su suscripción está en el email: ya pagó', $c['estado'] === 'pago' && !$avisos, json_encode($c, JSON_UNESCAPED_UNICODE));
caso('…y para otro cliente ese pago no es dudoso', wabot_pagos_chequeo_mp(['id' => 'clientes:CCC', 'tel' => '1166667777', 'negocio' => 'Kiosco Gutiérrez', 'monto' => 20000], '2026-11-26', 20000, $avisar)['estado'] === 'no');
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p9', 20000, '2026-11-28 12:00:00', 'transferencia_mp', 'kioscogutierrez@gmail.com', '27888')];
$GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES']['clientes:EEE'] = ['id' => 'clientes:EEE', 'tel' => '1188889999', 'persona' => 'Ema', 'negocio' => 'Kiosk Gutie', 'monto' => 20000, 'dia' => 26, 'pagado' => ''];
caso('si dos clientes coinciden, gana la palabra más larga', wabot_chequeo_dueno(['email' => 'kioscogutierrez@gmail.com', 'cuit' => ''],
    wabot_chequeo_identidades([], $GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'])) === 'clientes:CCC');
unset($GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES']['clientes:EEE']);
caso('una palabra del negocio en el email también', wabot_pagos_chequeo_mp(['id' => 'clientes:CCC', 'tel' => '1166667777', 'negocio' => 'Kiosco Gutiérrez', 'monto' => 20000], '2026-11-26', 20000, $avisar)['estado'] === 'pago');
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p10', 20000, '2026-11-22 12:00:00', 'transferencia_mp', 'mariana1990@gmail.com', '27777')];
$c = wabot_pagos_chequeo_mp($fA, '2026-11-25', 20000, $avisar);
caso('un nombre común no alcanza: queda dudoso', $c['estado'] === 'dudoso');
caso('en «pagan ese monto» solo los que tienen el cobro cerca y sin marcar', strpos($avisos[0][1], 'Panadería Sol') !== false && strpos($avisos[0][1], 'Kiosco') !== false
    && strpos($avisos[0][1], 'Bar') === false && strpos($avisos[0][1], 'Florería') === false, json_encode($avisos, JSON_UNESCAPED_UNICODE));
// Dentro de la plantilla: ya pagó → 'pago_mp' (final, no sale); dudoso → no final.
$GLOBALS['WABOT_TEST_MP_PAGOS'] = [$pago('p1', 20000, '2026-10-26 10:00:00', 'suscripcion', 'juan@x.com', '20111', 'S9viejaa'),
    $pago('p2', 20000, '2026-11-27 15:00:00', 'transferencia_mp', 'juan@x.com', '20111')];
$envios = [];
$r = wabot_pagos_plantilla_cliente($fA, 'aviso_pago_48h', ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$20.000'], $cfg, '', $enviar);
caso('la plantilla no sale si MP dice que pagó', $r === 'pago_mp' && !$envios && wabot_pagos_resultado_final($r) && strpos(wabot_pagos_resultado_texto($r), 'Pagó') !== false);
$r = wabot_pagos_plantilla_cliente($fA, 'pago_recibido', ['nombre' => 'Juan', 'monto' => '$20.000', 'negocio' => 'Panadería Sol', 'fecha' => '27/12/2026'], $cfg, '', $enviar);
caso('lo que no pide plata (pago recibido) no pasa por el chequeo', $r === 'ok');
caso('dudoso no es final', !wabot_pagos_resultado_final('dudoso') && !wabot_pagos_resultado_final('error_mp'));
unset($GLOBALS['WABOT_TEST_MP_PAGOS'], $GLOBALS['WABOT_TEST_AHORA'], $GLOBALS['WABOT_TEST_TITULARES'], $GLOBALS['WABOT_TEST_CHEQUEO_CLIENTES'], $GLOBALS['WABOT_TEST_COBROS_ESTADO'], $GLOBALS['WABOT_TEST_PAGOS_MP']);

echo "\n=== 9-dic: el día antes del «dar de baja», al cliente «mañana se da de baja» ===\n";
$pb = wabot_textos_default()['plantillas']['aviso_baja_manana'];
caso('plantilla: nombre, negocio, monto; dice mañana, con los datos y sin «¿»', $pb['params'] === ['nombre', 'negocio', 'monto'] && !$pb['activa']
    && strpos($pb['texto'], 'Mañana se da de baja el servicio') !== false && strpos(str_replace("\r", '', $pb['texto']), "Alias: gokywebs\nCVU: 0000003100053462800156\nNombre: Pablo Travi") !== false
    && strpos($pb['texto'], '¿') === false);
caso('pasa por el chequeo en MP como las de cobro', in_array('aviso_baja_manana', WABOT_PAGOS_PLANTILLAS_DE_COBRO, true));
$cfgB = $cfg;
$cfgB['plantillas']['aviso_baja_manana'] = array_merge((array)$cfgB['plantillas']['aviso_baja_manana'], ['activa' => true, 'automatico' => true]);
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
// Por afuera: aviso de pago pendiente el 2-dic 11:00 → «dar de baja» el 9-dic 11:00 → «mañana» desde el 8-dic 11:00.
$conA48 = function () use ($cfg, $d25, $estado, $enviar, $avisar, $ar) {
    $e = wabot_renovacion_correr($cfg, $d25, $estado($d25), $enviar, $avisar)['estado'];
    $e['plazos']['clientes:AAA'] += ['a48_ts' => $ar('2026-12-02 11:00:00'), 'a48_res' => 'ok'];
    return $e;
};
$e = $conA48(); $e['sync_ts'] = $ar('2026-12-08 10:00:00'); $envios = []; $avisos = [];
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-08 10:30:00'), $e, $enviar, $avisar);
caso('a 24,5 h de la baja todavía nada', !$envios && !$avisos && empty($r['estado']['plazos']['clientes:AAA']['pb_ts']));
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-08 11:30:00'), $r['estado'], $enviar, $avisar);
$m = $de('aviso_baja_manana');
caso('a 23,5 h: le llega «mañana se da de baja» con nombre, negocio y monto', count($m) === 1 && $m[0][2] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'monto' => '$20.000']
    && ($r['estado']['plazos']['clientes:AAA']['pb_res'] ?? '') === 'ok', json_encode($envios, JSON_UNESCAPED_UNICODE));
caso('a Pablo no le llega nada todavía', !$avisos, json_encode($avisos, JSON_UNESCAPED_UNICODE));
$envios = [];
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-08 17:00:00'), $r['estado'], $enviar, $avisar);
caso('una sola vez', !$de('aviso_baja_manana'));
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-09 11:30:00'), $r['estado'], $enviar, $avisar);
caso('al otro día, «dar de baja» a Pablo como siempre', $titulos() === ['⛔ Venció el plazo para pagar: dar de baja'] && isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:AAA']), json_encode($titulos(), JSON_UNESCAPED_UNICODE));

$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$e = $conA48(); $e['sync_ts'] = $ar('2026-12-08 10:00:00'); $envios = []; $avisos = [];
$r = wabot_renovacion_correr($cfg, $ar('2026-12-08 11:30:00'), $e, $enviar, $avisar);
caso('plantilla sin aprobar (apagada): no sale ni queda marcada, se reintenta', !$envios && empty($r['estado']['plazos']['clientes:AAA']['pb_ts']));
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-08 15:00:00'), $r['estado'], $enviar, $avisar);
caso('si se aprueba dentro de la ventana, sale', count($de('aviso_baja_manana')) === 1);
$e = $conA48(); $e['sync_ts'] = $ar('2026-12-08 10:00:00'); $envios = []; $avisos = [];
$r = wabot_renovacion_correr($cfg, $ar('2026-12-09 11:30:00'), $e, $enviar, $avisar);
caso('apagada toda la ventana: el «dar de baja» llega igual a su hora', in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true) && !$envios);

$e = $conA48(); $e['sync_ts'] = $ar('2026-12-09 10:00:00'); $envios = []; $avisos = [];
$r = wabot_renovacion_correr($cfgB, $ar('2026-12-09 10:30:00'), $e, $enviar, $avisar);
caso('si el bot lo ve con menos de 6 h, no le dice «mañana»', !$envios && ($r['estado']['plazos']['clientes:AAA']['pb_res'] ?? '') === 'tarde_baja');

$e = $conA48(); $e['plazos']['clientes:AAA']['a48_res'] = 'telefono'; $e['sync_ts'] = $ar('2026-12-08 10:00:00'); $envios = [];
wabot_renovacion_correr($cfgB, $ar('2026-12-08 11:30:00'), $e, $enviar, $avisar);
caso('si el aviso de pago pendiente no le llegó, tampoco este', !$de('aviso_baja_manana'));

$e = $conA48(); $e['lista'] = [$fila('2026-11-25')]; $e['sync_ts'] = $ar('2026-12-08 10:00:00'); $envios = [];
wabot_renovacion_correr($cfgB, $ar('2026-12-08 11:30:00'), $e, $enviar, $avisar);
caso('si Pablo marcó «Pagó», no sale', !$de('aviso_baja_manana'));

// Suscripción (último intento → transferencia): aviso de pago pendiente el 22-nov 12:00 → baja el 29-nov 12:00.
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$s = $baseT($t0);
$s['clientes']['ultimo:7033861876'] += ['a48_ts' => $ar('2026-11-22 12:00:00'), 'a48_res' => 'ok'];
$envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfgB, $ar('2026-11-28 11:00:00'), $s, $mp(), $enviar, $avisar);
caso('suscripción: a 25 h de la baja, nada', !$de('aviso_baja_manana'));
$r = wabot_cobro_rech_correr($cfgB, $ar('2026-11-28 12:30:00'), $r['estado'], $mp(), $enviar, $avisar);
$m = $de('aviso_baja_manana');
caso('suscripción: a 23,5 h le llega «mañana se da de baja»', count($m) === 1 && $m[0][2]['monto'] === '$20.000'
    && ($r['estado']['clientes']['ultimo:7033861876']['pb_res'] ?? '') === 'ok' && !in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true), json_encode([$envios, $titulos()], JSON_UNESCAPED_UNICODE));
$envios = [];
$r = wabot_cobro_rech_correr($cfgB, $ar('2026-11-29 12:30:00'), $r['estado'], $mp(), $enviar, $avisar);
caso('suscripción: al otro día «dar de baja» y no repite el aviso', !$de('aviso_baja_manana') && in_array('⛔ Venció el plazo para pagar: dar de baja', $titulos(), true));
$envios = []; $avisos = [];
$r = wabot_cobro_rech_correr($cfgB, $ar('2026-11-28 12:30:00'), $s, $mp(true), $enviar, $avisar);
caso('suscripción: si MP lo terminó cobrando, ni aviso', !$de('aviso_baja_manana') && !empty($r['estado']['clientes']['ultimo:7033861876']['cerrado']));
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];

echo "\n— El nombre de pila no identifica un pago (10-dic) —\n";
$pal10 = wabot_chequeo_palabras_nombre(['Camila Fernández', 'Dulce Camila Pastelería', 'Matías Ezequiel Rodríguez']);
caso('de la persona y del titular, los apellidos; del negocio, todo', !in_array('matias', $pal10, true) && in_array('fernandez', $pal10, true) && in_array('rodriguez', $pal10, true)
    && in_array('ezequiel', $pal10, true) && in_array('camila', $pal10, true) && in_array('pasteleria', $pal10, true), json_encode($pal10));
caso('sin negocio que lo nombre, «camila» sola no alcanza', !in_array('camila', wabot_chequeo_palabras_nombre(['Camila Fernández', 'Pastelería Dulzura']), true));
caso('una persona cargada con una sola palabra se conserva (puede ser el apellido)', in_array('chavarria', wabot_chequeo_palabras_nombre(['Chavarria', '']), true));
$ident10 = ['clientes:CAM' => ['emails' => [], 'cuits' => [], 'palabras' => wabot_chequeo_palabras_nombre(['Camila Fernández', 'Pastelería Dulzura']), 'tel8' => '']];
caso('la transferencia de otra Camila no es de ella', wabot_chequeo_dueno(['email' => 'camila.gomez88@gmail.com', 'cuit' => '', 'referencia' => ''], $ident10) === '');
caso('la de su apellido sí', wabot_chequeo_dueno(['email' => 'cami.fernandez@gmail.com', 'cuit' => '', 'referencia' => ''], $ident10) === 'clientes:CAM');

echo "\n=== 10-dic: cada web es individual (dos webs con el mismo teléfono) ===\n";
// Pablo: «cada web es individual». Antes la baja o la pausa de una frenaba los avisos de pago de la otra.
$webMG1 = ['id' => 'clientes:MG1', 'dominio' => 'tienda-moni.com.ar', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Tienda Moni'];
$webMG2 = ['id' => 'clientes:MG2', 'dominio' => 'estudio-moni.com.ar', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Estudio Moni'];
$fMG1 = ['id' => 'clientes:MG1', 'tel' => '11 2514-8369', 'persona' => 'Moni Gramajo', 'negocio' => 'Tienda Moni'];
$fMG2 = ['id' => 'clientes:MG2', 'tel' => '1125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Estudio Moni'];
$aviso = function ($f) use ($cfg, $enviar) { return wabot_pagos_plantilla_cliente($f, 'renovacion_por_fuera', [], $cfg, '', $enviar); };
$GLOBALS['WABOT_TEST_WEBS'] = [$webMG1, $webMG2];
$GLOBALS['WABOT_TEST_BAJAS'] = [['dominio' => 'tienda-moni.com.ar', 'telefono' => '1125148369', 'reactivada' => '']];
caso('la baja de una web frena sus avisos de pago', $aviso($fMG1) === 'baja');
caso('y no los de la otra web del mismo teléfono', $aviso($fMG2) === 'ok');
$GLOBALS['WABOT_TEST_BAJAS'][0]['tipo'] = 'pausa';
caso('con una pausa, igual: solo la pausada', $aviso($fMG1) === 'baja' && $aviso($fMG2) === 'ok');
$GLOBALS['WABOT_TEST_WEBS'] = [$webMG2];   // el admin ya la sacó de la lista de webs
$GLOBALS['WABOT_TEST_BAJAS'] = [['dominio' => 'tienda-moni.com.ar', 'telefono' => '1125148369', 'reactivada' => '', 'ids' => ['clientes:MG1']]];
caso('con su ficha anotada en la baja, aunque ya no esté en la lista: frena esa y no la otra', $aviso($fMG1) === 'baja' && $aviso($fMG2) === 'ok');
$GLOBALS['WABOT_TEST_BAJAS'] = [['dominio' => 'tienda-moni.com.ar', 'telefono' => '1125148369', 'reactivada' => '']];
caso('una baja de antes (sin ficha anotada): la otra web, que está en la lista, sigue', $aviso($fMG2) === 'ok');
caso('y la que no se puede identificar queda frenada por el teléfono, como antes', $aviso($fMG1) === 'baja');
caso('sin la ficha (quien llame sin la fila), por el teléfono como antes', wabot_pagos_en_baja('1125148369'));

$GLOBALS['WABOT_TEST_BAJAS_ARCHIVO'] = tempnam(sys_get_temp_dir(), 'bajas');
$GLOBALS['WABOT_TEST_WEBS'] = [$webMG1, $webMG2];
$fa = wabot_bajas_agregar(['web' => 'Tienda Moni', 'dominio' => 'https://www.tienda-moni.com.ar/', 'telefono' => '1125148369', 'fecha' => '2026-12-10', 'avisar' => 'no']);
caso('al anotar la baja queda la ficha de esa web (sacada de la lista de webs por el dominio)', ($fa['ids'] ?? null) === ['clientes:MG1'], json_encode($fa, JSON_UNESCAPED_UNICODE));
$fa2 = wabot_bajas_agregar(['dominio' => 'tienda-moni.com.ar', 'id' => 'mantenimiento:XYZ9, cualquiera', 'avisar' => 'no']);
caso('id= suma otra ficha a mano (lo que no es una ficha no entra) y no se pierde la anterior', ($fa2['ids'] ?? null) === ['clientes:MG1', 'mantenimiento:XYZ9'], json_encode($fa2['ids'] ?? null));
$bajasAntes = $GLOBALS['WABOT_TEST_BAJAS'];
unset($GLOBALS['WABOT_TEST_BAJAS']);
caso('leída del archivo de bajas: frena esa web y no la otra', wabot_pagos_en_baja('1125148369', 'clientes:MG1') && !wabot_pagos_en_baja('1125148369', 'clientes:MG2'));
$GLOBALS['WABOT_TEST_BAJAS'] = $bajasAntes;
@unlink($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO']);
unset($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO']);

// El aviso de baja al cliente: el plazo vencido de la otra web no es de esta.
$GLOBALS['WABOT_TEST_BAJAS'] = [];
$GLOBALS['WABOT_TEST_VENCIDOS'] = ['clientes:MG2' => ['id' => 'clientes:MG2', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Estudio Moni', 'ts' => time(), 'avisado_baja' => 0]];
$envios = [];
$rb = wabot_bajas_avisar_cliente(['web' => 'Tienda Moni', 'dominio' => 'tienda-moni.com.ar', 'telefono' => '1125148369', 'fecha' => '2026-12-10'], $enviar);
$sb = $de('servicio_dado_de_baja');
caso('la baja de una web no usa (ni marca avisado) el plazo vencido de la otra', $rb === 'ok' && ($sb[0][2]['negocio'] ?? '') === 'Tienda Moni'
    && empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']), json_encode([$envios, $GLOBALS['WABOT_TEST_VENCIDOS']], JSON_UNESCAPED_UNICODE));
$envios = [];
$rb2 = wabot_bajas_avisar_cliente(['web' => 'Estudio Moni', 'dominio' => 'estudio-moni.com.ar', 'telefono' => '1125148369', 'fecha' => '2026-12-10'], $enviar);
caso('la baja de la otra sí usa el suyo y lo marca avisado', $rb2 === 'ok' && ($de('servicio_dado_de_baja')[0][2]['negocio'] ?? '') === 'Estudio Moni'
    && !empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']));
$GLOBALS['WABOT_TEST_VENCIDOS'] = ['clientes:MG1' => ['id' => 'clientes:MG1', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Tienda Moni', 'ts' => time(), 'avisado_baja' => 0]];
$envios = [];
$rb3 = wabot_bajas_avisar_cliente(['web' => 'Tienda Moni', 'dominio' => '', 'telefono' => '1125148369', 'fecha' => '2026-12-10', 'ids' => ['clientes:MG1']], $enviar);
caso('una baja sin dominio pero con su ficha anotada encuentra su plazo vencido', $rb3 === 'ok' && !empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG1']['avisado_baja']));

// pagos-vencidos.json: el aviso de baja marca sobre lo que hay ahora en el archivo, no sobre lo leído antes de mandar.
$GLOBALS['WABOT_TEST_VENCIDOS'] = ['clientes:MG2' => ['id' => 'clientes:MG2', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Estudio Moni', 'ts' => time(), 'avisado_baja' => 0]];
$enviarYAnotar = function ($clave, $f, $valores, $plantilla) use (&$envios, $ar) {
    $envios[] = [$plantilla, $clave, $valores];
    // Mientras sale la plantilla, el cron anota otro vencido.
    wabot_pagos_vencido_anotar(['id' => 'clientes:OTRO', 'tel' => '1199990000', 'persona' => 'Otro', 'negocio' => 'Otro'], 'no pagó', time());
    return true;
};
$envios = [];
wabot_bajas_avisar_cliente(['web' => 'Estudio Moni', 'dominio' => 'estudio-moni.com.ar', 'telefono' => '', 'fecha' => '2026-12-10'], $enviarYAnotar);
caso('el vencido que el cron anotó mientras salía el aviso de baja no se pierde', isset($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:OTRO'])
    && !empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']), json_encode(array_keys($GLOBALS['WABOT_TEST_VENCIDOS'])));
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_BAJAS'] = [];

echo "\n— Revisión (10-dic): dos webs dadas de baja, ninguna en la lista de webs —\n";
$GLOBALS['WABOT_TEST_WEBS'] = [];
$GLOBALS['WABOT_TEST_BAJAS'] = [
    ['web' => 'Tienda Moni', 'dominio' => 'tienda-moni.com.ar', 'telefono' => '1125148369', 'ids' => ['clientes:MG1'], 'reactivada' => '', 'fecha' => '2026-12-10'],
    ['web' => 'Estudio Moni', 'dominio' => 'estudio-moni.com.ar', 'telefono' => '1125148369', 'ids' => ['clientes:MG2'], 'reactivada' => '', 'fecha' => '2026-12-10', 'tipo' => 'pausa'],
];
$vencidoMG2 = ['clientes:MG2' => ['id' => 'clientes:MG2', 'tel' => '5491125148369', 'persona' => 'Moni Gramajo', 'negocio' => 'Estudio Moni', 'ts' => time(), 'avisado_baja' => 0]];
$GLOBALS['WABOT_TEST_VENCIDOS'] = $vencidoMG2;
$envios = [];
$rr = wabot_bajas_avisar_cliente($GLOBALS['WABOT_TEST_BAJAS'][0], $enviar);
caso('con su ficha anotada, la baja de una no toma por el teléfono el vencido de la otra (ni lo marca avisado)', $rr === 'ok'
    && ($de('servicio_dado_de_baja')[0][2]['negocio'] ?? '') === 'Tienda Moni' && empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']),
    json_encode([$rr, $envios, $GLOBALS['WABOT_TEST_VENCIDOS']], JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_BAJAS'][0]['ids'] = [];
$envios = [];
$rr2 = wabot_bajas_avisar_cliente($GLOBALS['WABOT_TEST_BAJAS'][0], $enviar);
caso('una baja vieja sin ficha tampoco toma el vencido que está anotado en la otra baja', $rr2 === 'ok'
    && ($de('servicio_dado_de_baja')[0][2]['negocio'] ?? '') === 'Tienda Moni' && empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']),
    json_encode([$rr2, $envios], JSON_UNESCAPED_UNICODE));
$envios = [];
$rr3 = wabot_bajas_avisar_cliente($GLOBALS['WABOT_TEST_BAJAS'][1], $enviar);
caso('y la baja de la otra sí usa el suyo y lo marca avisado', $rr3 === 'ok' && ($de('servicio_dado_de_baja')[0][2]['negocio'] ?? '') === 'Estudio Moni'
    && !empty($GLOBALS['WABOT_TEST_VENCIDOS']['clientes:MG2']['avisado_baja']));
$GLOBALS['WABOT_TEST_VENCIDOS'] = [];
$GLOBALS['WABOT_TEST_BAJAS'] = [];

todo_ok();
