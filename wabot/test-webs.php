<?php
/**
 * El mantenimiento contado por WhatsApp (Pablo, 29-oct): monitoreo de las webs,
 * aviso de caída resuelta y resumen mensual (webs.php). Solo CLI, sin red ni
 * disco: la lista, las respuestas de cada web y los envíos se simulan.
 */
require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/webs.php';

$ar = function ($s) { return (int)strtotime($s . ' -03:00'); };
$cfg = wabot_config_load();
foreach (['reporte_mensual_web', 'web_caida_resuelta'] as $k) {
    $cfg['plantillas'][$k] = array_merge((array)$cfg['plantillas'][$k], ['activa' => true, 'automatico' => true]);
}

echo "=== La lista que manda el admin ===\n";
$lista = array_values(array_filter(array_map('wabot_webs_fila', [
    ['id' => 'clientes:AAA', 'tel' => '11 4444-5555', 'persona' => 'Juan Pérez', 'negocio' => 'Panadería Sol', 'dominio' => 'https://www.PanaderiaSol.com.ar/inicio', 'plan' => 'mensual', 'desde' => '2026-09-25'],
    ['id' => 'mantenimiento:BBB', 'tel' => '1155556666', 'persona' => 'Ana', 'negocio' => '', 'dominio' => 'gomeria.com.ar', 'plan' => 'anual'],
    ['id' => 'clientes:CCC', 'tel' => '', 'persona' => 'Leo', 'negocio' => 'Sin dominio', 'dominio' => '', 'plan' => 'raro'],
    ['id' => 'malo', 'tel' => '1', 'dominio' => 'x.com'],
    ['id' => 'clientes:DDD', 'tel' => '1177778888', 'persona' => 'Mia', 'negocio' => 'Local', 'dominio' => 'localhost'],
])));
caso('la fila sin id válido no entra', count($lista) === 4);
caso('el dominio queda limpio', $lista[0]['dominio'] === 'panaderiasol.com.ar', $lista[0]['dominio']);
caso('un plan desconocido cuenta como mensual', $lista[2]['plan'] === 'mensual' && $lista[1]['plan'] === 'anual');
caso('localhost no es un dominio', $lista[3]['dominio'] === '');
caso('el teléfono queda solo con dígitos', $lista[0]['tel'] === '1144445555');

echo "\n=== Cómo se interpreta una respuesta ===\n";
caso('200 es ok', wabot_webs_resultado(0, '', 200, '<html>hola</html>', 1800000000)['ok'] === true);
caso('301 seguida hasta un 200 es ok', wabot_webs_resultado(0, '', 200, 'x')['ok'] === true);
$r = wabot_webs_resultado(0, '', 503, '');
caso('503 no es ok y dice el motivo', !$r['ok'] && $r['motivo'] === 'error 503 del servidor', $r['motivo']);
caso('404 tampoco', wabot_webs_resultado(0, '', 404, '')['motivo'] === 'error 404');
caso('la página de cuenta suspendida de Hostinger no es ok aunque sea 200', wabot_webs_resultado(0, '', 200, '<h1>This website has been suspended</h1>')['motivo'] === 'cuenta suspendida en el hosting');
caso('DNS', wabot_webs_resultado(6, 'Could not resolve host', 0, '')['motivo'] === 'el dominio no resuelve (DNS)');
caso('tiempo de espera', wabot_webs_resultado(28, 'Timeout', 0, '')['motivo'] === 'no responde (tiempo de espera agotado)');
caso('certificado', wabot_webs_resultado(60, 'SSL', 0, '')['motivo'] === 'certificado de seguridad inválido');
caso('la fecha del certificado viaja', wabot_webs_resultado(0, '', 200, 'x', 1800000000)['ssl_hasta'] === 1800000000);

echo "\n=== Textos de tiempo ===\n";
$ahora = $ar('2026-11-03 15:30:00');
caso('hoy a las 15:00', wabot_webs_cuando_texto($ar('2026-11-03 15:00:00'), $ahora) === 'hoy a las 15:00', wabot_webs_cuando_texto($ar('2026-11-03 15:00:00'), $ahora));
caso('ayer a las 23:30', wabot_webs_cuando_texto($ar('2026-11-02 23:30:00'), $ahora) === 'ayer a las 23:30');
caso('el 30/10 a las 9:05', wabot_webs_cuando_texto($ar('2026-10-30 09:05:00'), $ahora) === 'el 30/10 a las 9:05', wabot_webs_cuando_texto($ar('2026-10-30 09:05:00'), $ahora));
caso('30 minutos', wabot_webs_duracion_texto(1800) === '30 minutos');
caso('2 horas y 30 minutos', wabot_webs_duracion_texto(9000) === '2 horas y 30 minutos');
caso('1 día y 3 horas', wabot_webs_duracion_texto(97200) === '1 día y 3 horas', wabot_webs_duracion_texto(97200));
caso('1 hora justa', wabot_webs_duracion_texto(3600) === '1 hora');
caso('mes anterior', wabot_webs_mes_anterior('2026-01') === '2025-12' && wabot_webs_mes_anterior('2026-11') === '2026-10');
caso('nombre del mes', wabot_webs_mes_nombre('2026-10') === 'octubre');

echo "\n=== Monitoreo: caída, vuelta y aviso ===\n";
$respuestas = [];   // dominio => lista de resultados, se consumen de a uno por pedido
$pedidos = [];
$pedir = function ($dominios) use (&$respuestas, &$pedidos) {
    $out = [];
    foreach ($dominios as $d) {
        $pedidos[] = $d;
        $out[$d] = !empty($respuestas[$d]) ? array_shift($respuestas[$d]) : wabot_webs_resultado(0, '', 200, 'ok', 1800000000);
    }
    return $out;
};
$ok   = wabot_webs_resultado(0, '', 200, 'ok', 1800000000);
$mal  = wabot_webs_resultado(28, 'Timeout', 0, '');
$avisos = [];
$avisar = function ($t, $c) use (&$avisos) { $avisos[] = [$t, $c]; };
$mandados = [];
$enviar = function ($clave, $f, $valores, $plantilla) use (&$mandados) { $mandados[] = [$clave, $f['id'], $plantilla, $valores]; return true; };

$t0 = $ar('2026-10-29 14:00:00');
$c1 = wabot_webs_chequear($lista, $t0, [], $pedir, $avisar);
caso('se piden solo los dominios cargados, una vez cada uno', $pedidos === ['panaderiasol.com.ar', 'gomeria.com.ar'], json_encode($pedidos));
caso('las dos quedan online', $c1['monitor']['panaderiasol.com.ar']['ok'] === true && $c1['monitor']['gomeria.com.ar']['ok'] === true);
caso('el mes suma el chequeo y el día', $c1['monitor']['panaderiasol.com.ar']['meses']['2026-10'] === ['chequeos' => 1, 'fallidos' => 0, 'dias' => ['29' => 1]], json_encode($c1['monitor']['panaderiasol.com.ar']['meses']));
caso('guarda hasta cuándo vale el certificado', $c1['monitor']['panaderiasol.com.ar']['ssl_hasta_ts'] === 1800000000);
caso('sin novedades, ningún push', !$avisos);

// Un corte de un segundo: falla la primera vez y responde en el reintento.
$pedidos = []; $respuestas = ['panaderiasol.com.ar' => [$mal, $ok]];
$c2 = wabot_webs_chequear($lista, $t0 + 1800, $c1['monitor'], $pedir, $avisar);
caso('lo que falla se vuelve a pedir en la misma pasada', $pedidos === ['panaderiasol.com.ar', 'gomeria.com.ar', 'panaderiasol.com.ar'], json_encode($pedidos));
caso('si responde en el reintento no es una caída', $c2['monitor']['panaderiasol.com.ar']['ok'] === true && !$c2['caidas'] && !$avisos);
caso('y no cuenta como fallido', $c2['monitor']['panaderiasol.com.ar']['meses']['2026-10']['fallidos'] === 0);

// Caída de verdad: falla las dos veces.
$respuestas = ['panaderiasol.com.ar' => [$mal, $mal]];
$t1 = $t0 + 3600;
$c3 = wabot_webs_chequear($lista, $t1, $c2['monitor'], $pedir, $avisar);
caso('dos fallas seguidas = caída', $c3['caidas'] === ['panaderiasol.com.ar'] && $c3['monitor']['panaderiasol.com.ar']['ok'] === false);
caso('Pablo recibe el push con el negocio y el motivo', count($avisos) === 1 && $avisos[0][0] === 'Se cayó la web de Panadería Sol' && strpos($avisos[0][1], 'no responde (tiempo de espera agotado)') !== false, json_encode($avisos, JSON_UNESCAPED_UNICODE));
caso('desde cuándo', $c3['monitor']['panaderiasol.com.ar']['desde_ts'] === $t1);
caso('el mes suma el fallido', $c3['monitor']['panaderiasol.com.ar']['meses']['2026-10']['fallidos'] === 1);

$avisos = []; $respuestas = ['panaderiasol.com.ar' => [$mal, $mal]];
$c4 = wabot_webs_chequear($lista, $t1 + 1800, $c3['monitor'], $pedir, $avisar);
caso('sigue caída: sin push nuevo', $c4['siguen_caidas'] === ['panaderiasol.com.ar'] && !$avisos);

// Vuelve a la hora.
$avisos = []; $respuestas = [];
$t2 = $t1 + 3600;
$c5 = wabot_webs_chequear($lista, $t2, $c4['monitor'], $pedir, $avisar);
$m5 = $c5['monitor']['panaderiasol.com.ar'];
caso('volvió', $c5['volvieron'] === ['panaderiasol.com.ar'] && $m5['ok'] === true);
caso('la caída queda anotada con desde y hasta', $m5['caidas'] === [['desde' => $t1, 'hasta' => $t2, 'motivo' => 'no responde (tiempo de espera agotado)']], json_encode($m5['caidas']));
// 2-nov (Pablo): que volvió no se le avisa (la caída sí, más arriba).
caso('que volvió no le llega a Pablo', $avisos === [], json_encode($avisos, JSON_UNESCAPED_UNICODE));
caso('queda el aviso al cliente pendiente', $m5['aviso_pendiente'] === ['desde' => $t1, 'hasta' => $t2]);

$av1 = wabot_webs_avisos_correr($lista, $t2, $c5['monitor'], $cfg, $enviar, $avisar);
caso('en horario, el aviso sale al cliente de ese dominio', $av1['enviados'] === 1 && count($mandados) === 1 && $mandados[0][1] === 'clientes:AAA' && $mandados[0][2] === 'web_caida_resuelta', json_encode($av1));
caso('con nombre, negocio, desde y hasta', $mandados[0][3] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol', 'desde' => 'hoy a las 15:00', 'hasta' => 'hoy a las 16:00'], json_encode($mandados[0][3], JSON_UNESCAPED_UNICODE));
caso('a un número sin chat le arma el 549', $mandados[0][0] === '5491144445555');
caso('y el pendiente se limpia', $av1['monitor']['panaderiasol.com.ar']['aviso_pendiente'] === null && $av1['monitor']['panaderiasol.com.ar']['aviso_ts'] === $t2);

// Otra caída el mismo día: Pablo sí, el cliente no (una por día).
$mandados = []; $avisos = [];
$mon = $av1['monitor'];
$mon['panaderiasol.com.ar']['aviso_pendiente'] = ['desde' => $t2 + 3600, 'hasta' => $t2 + 7200];
$av2 = wabot_webs_avisos_correr($lista, $t2 + 7200, $mon, $cfg, $enviar, $avisar);
caso('una segunda caída el mismo día no se le repite al cliente', $av2['enviados'] === 0 && !$mandados && $av2['monitor']['panaderiasol.com.ar']['aviso_pendiente'] === null);

// Caída corta (una sola pasada de 30 min... que vuelve en 10): no se le cuenta.
$respuestas = ['gomeria.com.ar' => [$mal, $mal]];
$c6 = wabot_webs_chequear($lista, $t2 + 1800, $av2['monitor'], $pedir, $avisar);
$respuestas = [];
$c7 = wabot_webs_chequear($lista, $t2 + 1800 + 600, $c6['monitor'], $pedir, $avisar);
caso('una caída de 10 minutos vuelve sin aviso pendiente', $c7['monitor']['gomeria.com.ar']['ok'] === true && empty($c7['monitor']['gomeria.com.ar']['aviso_pendiente']));

// Un solo chequeo fallido y al siguiente anda (8-nov: el pico de 508 a las 20:30): no se sabe cuánto duró, no se le cuenta.
$respuestas = ['gomeria.com.ar' => [$mal, $mal]];
$u0 = $ar('2026-10-29 20:30:00');
$cu1 = wabot_webs_chequear($lista, $u0, $c7['monitor'], $pedir, $avisar);
caso('un chequeo fallido lleva la cuenta en 1', ($cu1['monitor']['gomeria.com.ar']['fallos_seguidos'] ?? 0) === 1);
$respuestas = [];
$cu2 = wabot_webs_chequear($lista, $u0 + 1800, $cu1['monitor'], $pedir, $avisar);
caso('una sola falla de 30 min vuelve sin aviso al cliente', $cu2['monitor']['gomeria.com.ar']['ok'] === true && empty($cu2['monitor']['gomeria.com.ar']['aviso_pendiente']), json_encode($cu2['monitor']['gomeria.com.ar']));
caso('pero queda anotada como caída para el resumen', end($cu2['monitor']['gomeria.com.ar']['caidas'])['desde'] === $u0);
caso('y la cuenta se borra al volver', !isset($cu2['monitor']['gomeria.com.ar']['fallos_seguidos']));
// Una caída de antes del 9-nov (sin la cuenta) avisa como siempre.
$viejo = $cu1['monitor']; unset($viejo['gomeria.com.ar']['fallos_seguidos']);
$cu3 = wabot_webs_chequear($lista, $u0 + 1800, $viejo, $pedir, $avisar);
caso('una caída sin la cuenta (de antes) avisa como antes', ($cu3['monitor']['gomeria.com.ar']['aviso_pendiente'] ?? null) === ['desde' => $u0, 'hasta' => $u0 + 1800]);

// De noche: el aviso espera a la mañana. Falla a las 3:00 y a las 3:30, vuelve a las 4.
$respuestas = ['gomeria.com.ar' => [$mal, $mal]];
$n0 = $ar('2026-10-30 03:00:00');
$c8a = wabot_webs_chequear($lista, $n0, $cu2['monitor'], $pedir, $avisar);
$respuestas = ['gomeria.com.ar' => [$mal, $mal]];
$c8 = wabot_webs_chequear($lista, $n0 + 1800, $c8a['monitor'], $pedir, $avisar);
caso('dos chequeos fallidos seguidos', ($c8['monitor']['gomeria.com.ar']['fallos_seguidos'] ?? 0) === 2);
$respuestas = [];
$c9 = wabot_webs_chequear($lista, $n0 + 3600, $c8['monitor'], $pedir, $avisar);
$mandados = [];
$av3 = wabot_webs_avisos_correr($lista, $n0 + 3600, $c9['monitor'], $cfg, $enviar, $avisar);
caso('a las 4 no se le escribe al cliente, queda pendiente', !$mandados && $av3['monitor']['gomeria.com.ar']['aviso_pendiente'] === ['desde' => $n0, 'hasta' => $n0 + 3600]);
$av4 = wabot_webs_avisos_correr($lista, $ar('2026-10-30 10:05:00'), $av3['monitor'], $cfg, $enviar, $avisar);
caso('a las 10 sale, y dice "hoy a las 3:00"', count($mandados) === 1 && $mandados[0][1] === 'mantenimiento:BBB' && $mandados[0][3]['desde'] === 'hoy a las 3:00' && $mandados[0][3]['hasta'] === 'hoy a las 4:00', json_encode($mandados, JSON_UNESCAPED_UNICODE));
caso('sin negocio dice "tu negocio" y el nombre es la persona', $mandados[0][3]['negocio'] === 'tu negocio' && $mandados[0][3]['nombre'] === 'Ana');

// 9-nov: «Hola _,» (ARMONIA, persona "_") y «Hola Todo,» (Todo Pernil, persona = negocio).
// Pablo (25-nov): «Hola [nombre del negocio]» queda pésimo: sin nombre de pila, «Hola 👋,».
caso('una persona sin letras NO saluda con el negocio', wabot_webs_nombre(['persona' => '_', 'negocio' => 'ARMONIA']) === '👋');
caso('un emoji solo tampoco', wabot_webs_nombre(['persona' => '😎', 'negocio' => 'Lulu indumentaria']) === '👋');
caso('persona igual al negocio: sin nombre', wabot_webs_nombre(['persona' => 'Todo Pernil', 'negocio' => 'Todo Pernil']) === '👋');
caso('la persona de verdad sigue cortándose a la primera palabra', wabot_webs_nombre(['persona' => 'Fernanda Gutierrez', 'negocio' => 'Los Fantasmas de la Pesca']) === 'Fernanda');
caso('sin letras ni negocio: sin nombre', wabot_webs_nombre(['persona' => '_', 'negocio' => '']) === '👋');
caso('perfil que es el rubro («Psicóloga Humanista ✨»): sin nombre', wabot_webs_nombre(['persona' => 'Psicóloga Humanista ✨', 'negocio' => 'Universo']) === '👋');
caso('primera palabra del negocio («Librería JD» / «Libreria»): sin nombre', wabot_webs_nombre(['persona' => 'Librería JD', 'negocio' => 'Libreria']) === '👋');
caso('parecida al negocio («Sosaa» / «SOSA Hnos.»): sin nombre', wabot_webs_nombre(['persona' => 'Sosaa', 'negocio' => 'SOSA Hnos.']) === '👋');
caso('«Yo» no es un nombre', wabot_webs_nombre(['persona' => 'Yo', 'negocio' => 'Jorge coach']) === '👋');
caso('marca en mayúsculas («VALUHCATY ARTE»): sin nombre', wabot_webs_nombre(['persona' => 'VALUHCATY ARTE', 'negocio' => '']) === '👋');
caso('nombre en minúscula sale con mayúscula', wabot_webs_nombre(['persona' => 'matias fernandez', 'negocio' => 'Dr. Hooks']) === 'Matias');
caso('nombre con emoji: solo el nombre', wabot_webs_nombre(['persona' => 'Laura ❤️❤️', 'negocio' => 'Hizteriktienda']) === 'Laura');

$mandados = [];
$apagada = $cfg; $apagada['plantillas']['web_caida_resuelta']['automatico'] = false;
$mon = $av4['monitor']; $mon['gomeria.com.ar']['aviso_pendiente'] = ['desde' => $n0, 'hasta' => $n0 + 1800];
$av5 = wabot_webs_avisos_correr($lista, $ar('2026-10-30 11:00:00'), $mon, $apagada, $enviar, $avisar);
caso('con la plantilla en manual no sale y el pendiente se descarta', !$mandados && $av5['monitor']['gomeria.com.ar']['aviso_pendiente'] === null);

// 9-nov (Pablo): a un mismo cliente, como mucho un aviso de caída por mes.
$mandados = [];
$mon = $av4['monitor'];
$mon['gomeria.com.ar']['aviso_ts'] = 0;
$mon['gomeria.com.ar']['aviso_pendiente'] = ['desde' => $n0, 'hasta' => $n0 + 1800];
$hace20 = function ($f) use ($ar) { return $f['id'] === 'mantenimiento:BBB' ? $ar('2026-10-20 10:00:00') : 0; };
$av6 = wabot_webs_avisos_correr($lista, $ar('2026-11-08 10:00:00'), $mon, $cfg, $enviar, $avisar, $hace20);
caso('con un aviso hace 19 días no le sale otro', !$mandados && $av6['salteados'] === 1 && $av6['detalle'][0]['resultado'] === 'mes' && $av6['monitor']['gomeria.com.ar']['aviso_pendiente'] === null, json_encode($av6));
$mon['gomeria.com.ar']['aviso_pendiente'] = ['desde' => $n0, 'hasta' => $n0 + 1800];
$av7 = wabot_webs_avisos_correr($lista, $ar('2026-11-20 10:00:00'), $mon, $cfg, $enviar, $avisar, $hace20);
caso('pasados 30 días sí sale', count($mandados) === 1 && $av7['enviados'] === 1 && $av7['salteados'] === 0, json_encode($av7));

echo "\n=== El resumen del mes ===\n";
// Un octubre entero monitoreado: 20 días, 48 chequeos por día, una caída de 1 hora.
$monitorMes = function ($fallidos, $caidas, $dias = 20) {
    $d = [];
    for ($i = 1; $i <= $dias; $i++) $d[sprintf('%02d', $i)] = 1;
    return ['ok' => true, 'desde_ts' => 0, 'ultimo_ts' => 0, 'http' => 200, 'motivo' => '', 'ssl_hasta_ts' => 1800000000,
            'meses' => ['2026-10' => ['chequeos' => 48 * $dias, 'fallidos' => $fallidos, 'dias' => $d]],
            'caidas' => $caidas, 'aviso_pendiente' => null, 'aviso_ts' => 0];
};
$ar10 = function ($s) use ($ar) { return $ar("2026-10-$s"); };
$monitor = [
    'panaderiasol.com.ar' => $monitorMes(2, [['desde' => $ar10('12 03:00:00'), 'hasta' => $ar10('12 04:00:00'), 'motivo' => 'x']]),
    'gomeria.com.ar'      => $monitorMes(0, []),
];
$err = [
    'visitas' => ['panaderiasol.com.ar' => ['total' => 1234, 'dias' => []]],
    'errores' => ['panaderiasol.com.ar' => ['veces' => 40, 'grupos' => ['aaa' => 30, 'bbb' => 8, 'ccc' => 2]]],
    'estados' => ['aaa' => ['estado' => 'pr'], 'bbb' => ['estado' => 'descartado']],
];
$d1 = wabot_webs_reporte_datos('panaderiasol.com.ar', '2026-10', $monitor, $err);
caso('disponibilidad con una caída', $d1['disponibilidad'] === '99,8 % (una caída de 1 hora, ya resuelta)', $d1['disponibilidad']);
caso('visitas con punto de miles', $d1['visitas'] === '1.234 visitas', $d1['visitas']);
caso('errores: corregidos, revisados y en revisión', $d1['errores'] === '3 detectados, 1 corregido, 1 revisado sin impacto, 1 en revisión', $d1['errores']);
caso('certificado con fecha', $d1['ssl'] === 'vigente hasta el 15/01/2027', $d1['ssl']);
$d2 = wabot_webs_reporte_datos('gomeria.com.ar', '2026-10', $monitor, $err);
caso('sin caídas: 100 %', $d2['disponibilidad'] === '100 % (online todo el mes)');
caso('sin visitas ni errores', $d2['visitas'] === 'sin visitas registradas' && $d2['errores'] === 'ninguno detectado');
caso('un mes sin monitoreo no tiene datos', wabot_webs_reporte_datos('gomeria.com.ar', '2026-09', $monitor, $err) === null);
$errTodos = $err; $errTodos['estados'] = ['aaa' => ['estado' => 'pr'], 'bbb' => ['estado' => 'rama'], 'ccc' => ['estado' => 'pr']];
caso('todos corregidos', wabot_webs_reporte_datos('panaderiasol.com.ar', '2026-10', $monitor, $errTodos)['errores'] === '3 detectados, los 3 ya corregidos');
$errUno = $err; $errUno['errores']['panaderiasol.com.ar']['grupos'] = ['aaa' => 5]; $errUno['estados'] = [];
caso('uno en revisión', wabot_webs_reporte_datos('panaderiasol.com.ar', '2026-10', $monitor, $errUno)['errores'] === '1 detectado, en revisión');
// Dominio con tilde: err.js lo anota en punycode y la ficha lo tiene sin tilde (6-nov).
$monTilde = ['avanzamas.com.ar' => $monitor['panaderiasol.com.ar']];
$errTilde = ['visitas' => ['xn--avanzams-fza.com.ar' => ['total' => 45]], 'errores' => ['xn--avanzams-fza.com.ar' => ['veces' => 2, 'grupos' => ['aa' => 1, 'bb' => 1]]], 'estados' => []];
$dT = wabot_webs_reporte_datos('avanzamas.com.ar', '2026-10', $monTilde, $errTilde);
caso('visitas de avanzamás aunque la ficha diga avanzamas', ($dT['visitas'] ?? '') === '45 visitas', json_encode($dT, JSON_UNESCAPED_UNICODE));
caso('y sus errores también', ($dT['errores_n'] ?? 0) === 2);
caso('punycode con ñ', wabot_webs_dominio_clave('xn--espacioacompaarte-rxb.com.ar') === 'espacioacompanarte.com.ar');
caso('www. no cambia el dominio', wabot_webs_dominio_clave('www.Floreriaromina.com.ar') === 'floreriaromina.com.ar');
caso('un dominio parecido no se confunde', wabot_webs_err_de(['avanzamas2.com.ar' => ['total' => 9]], 'avanzamas.com.ar') === []);

echo "\n=== Cuándo sale el reporte ===\n";
$estadoBase = function ($ahora) use ($lista) { return ['lista' => $lista, 'sync_ts' => $ahora - 3600, 'reportes' => [], 'aviso_vieja_ts' => 0]; };
$mandados = []; $avisos = [];
$h = $ar('2026-11-01 10:05:00');
$r1 = wabot_webs_reporte_correr($cfg, $h, $estadoBase($h), $monitor, $err, $enviar, $avisar);
caso('el 1 a las 10 sale a los dos con dominio', $r1['enviados'] === 2 && count($mandados) === 2, json_encode($r1));
// Sin los errores desde el 1-dic: el resumen de noviembre los contaba y los clientes se asustaron.
caso('con las 5 variables en orden, sin errores ni certificado', $mandados[0][3] === ['nombre' => 'Juan', 'mes' => 'octubre', 'negocio' => 'Panadería Sol', 'disponibilidad' => '99,8 % (una caída de 1 hora, ya resuelta)', 'visitas' => '1.234 visitas'], json_encode($mandados[0][3], JSON_UNESCAPED_UNICODE));
caso('es la plantilla del reporte', $mandados[0][2] === 'reporte_mensual_web');
caso('el que no tiene dominio queda marcado sin reintento', ($r1['estado']['reportes']['clientes:CCC']['resultado'] ?? '') === 'sin_dominio' && ($r1['estado']['reportes']['clientes:DDD']['resultado'] ?? '') === 'sin_dominio');
caso('si salieron todos, a Pablo no le llega nada', $avisos === [], json_encode($avisos, JSON_UNESCAPED_UNICODE));

$mandados = [];
$r2 = wabot_webs_reporte_correr($cfg, $h + 1800, $r1['estado'], $monitor, $err, $enviar, $avisar);
caso('una segunda pasada no lo repite', $r2['enviados'] === 0 && !$mandados && $r2['revisados'] === 0);

$mandados = [];
wabot_webs_reporte_correr($cfg, $ar('2026-11-01 09:30:00'), $estadoBase($h), $monitor, $err, $enviar, $avisar);
caso('antes de las 10 no sale', !$mandados);
wabot_webs_reporte_correr($cfg, $ar('2026-11-01 20:30:00'), $estadoBase($h), $monitor, $err, $enviar, $avisar);
caso('después de las 20 tampoco', !$mandados);

$mandados = [];
$r3 = wabot_webs_reporte_correr($cfg, $ar('2026-11-04 12:00:00'), $estadoBase($h), $monitor, $err, $enviar, $avisar);
caso('si el 1 no salió, sale otro día del mes (sigue siendo octubre)', $r3['enviados'] === 2 && $mandados[0][3]['mes'] === 'octubre');

$mandados = []; $avisos = [];
$pocos = $monitor; $pocos['gomeria.com.ar'] = $monitorMes(0, [], 5);
$r4 = wabot_webs_reporte_correr($cfg, $h, $estadoBase($h), $pocos, $err, $enviar, $avisar);
caso('con 5 días monitoreados no hay reporte de esa web', $r4['enviados'] === 1 && ($r4['estado']['reportes']['mantenimiento:BBB']['resultado'] ?? '') === 'pocos_datos', json_encode($r4['estado']['reportes']));

$mandados = [];
$caida = $monitor; $caida['gomeria.com.ar']['ok'] = false;
$r5 = wabot_webs_reporte_correr($cfg, $h, $estadoBase($h), $caida, $err, $enviar, $avisar);
caso('a una web caída ahora no se le manda, y queda para la próxima pasada', $r5['enviados'] === 1 && !isset($r5['estado']['reportes']['mantenimiento:BBB']));

$mandados = []; $avisos = [];
$sinTel = $estadoBase($h); $sinTel['lista'][0]['tel'] = '123';
$r6 = wabot_webs_reporte_correr($cfg, $h, $sinTel, $monitor, $err, $enviar, $avisar);
caso('con un teléfono raro no manda, lo marca y se lo dice a Pablo', $r6['fallidos'] === 1 && ($r6['estado']['reportes']['clientes:AAA']['resultado'] ?? '') === 'telefono' && ($avisos[0][0] ?? '') === 'Reporte mensual sin enviar' && strpos($avisos[0][1], 'Panadería Sol (teléfono raro)') !== false, json_encode($avisos, JSON_UNESCAPED_UNICODE));

$mandados = [];
$apagada = $cfg; $apagada['plantillas']['reporte_mensual_web']['activa'] = false;
$r7 = wabot_webs_reporte_correr($apagada, $h, $estadoBase($h), $monitor, $err, $enviar, $avisar);
caso('con la plantilla apagada no hace nada', !$mandados && !empty($r7['apagado']));

echo "\n=== El aviso mensual de cambios ===\n";
$cfgCam = $cfg;
$cfgCam['plantillas']['aviso_cambios_mes'] = array_merge((array)$cfg['plantillas']['aviso_cambios_mes'], ['activa' => true, 'automatico' => true]);
$filaCam = function ($id, $ini, $fin, $cambio, $plan = 'mensual') { return wabot_webs_fila(['id' => $id, 'tel' => '1144445555', 'persona' => 'Juan', 'negocio' => 'Panadería Sol', 'dominio' => 'panaderiasol.com.ar', 'plan' => $plan, 'ciclo' => $ini, 'ciclo_fin' => $fin, 'cambio' => $cambio]); };
$estCam = function ($ahora, array $filas) { return ['lista' => $filas, 'sync_ts' => $ahora - 3600, 'reportes' => [], 'cambios' => [], 'aviso_vieja_ts' => 0]; };
$dia20 = $ar('2026-12-10 11:00:00');   // el ciclo arrancó el 20-nov: van 20 días
$filasCam = [
    $filaCam('mantenimiento:A', '2026-11-20', '2026-12-20', false),
    $filaCam('mantenimiento:B', '2026-11-20', '2026-12-20', true),             // ya pidió su cambio
    $filaCam('clientes:C', '2026-11-25', '2026-12-25', false),                 // van 15 días: todavía no
    $filaCam('clientes:D', '2026-11-20', '2026-12-20', false, 'anual'),        // el anual no tiene cambio del mes
    $filaCam('clientes:E', '', '', false),                                    // sin ciclo
];
caso('la fila lleva su ciclo y si usó el cambio', $filasCam[0]['ciclo'] === '2026-11-20' && $filasCam[0]['ciclo_fin'] === '2026-12-20' && $filasCam[1]['cambio'] === true && $filasCam[0]['cambio'] === false);
caso('el plan anual no guarda ciclo', $filasCam[3]['ciclo'] === '' && $filasCam[3]['plan'] === 'anual');
$mandados = []; $avisos = [];
$c1 = wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar);
caso('a los 20 días sale solo al que no usó el cambio', $c1['enviados'] === 1 && count($mandados) === 1 && $mandados[0][1] === 'mantenimiento:A', json_encode($c1['detalle']));
caso('con la plantilla aviso_cambios_mes y solo nombre y negocio', $mandados[0][2] === 'aviso_cambios_mes' && $mandados[0][3] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol'], json_encode($mandados[0][3], JSON_UNESCAPED_UNICODE));
caso('queda anotado el ciclo', ($c1['estado']['cambios']['mantenimiento:A']['ciclo'] ?? '') === '2026-11-20');
$mandados = [];
$c2 = wabot_webs_cambios_correr($cfgCam, $dia20 + 1800, $c1['estado'], $enviar, $avisar);
caso('una segunda pasada no lo repite', $c2['enviados'] === 0 && !$mandados);
$mandados = [];
$sigCiclo = [$filaCam('mantenimiento:A', '2026-12-20', '2027-01-20', false)];
$estSig = $c1['estado']; $estSig['lista'] = $sigCiclo; $estSig['sync_ts'] = $ar('2027-01-09 10:00:00');
wabot_webs_cambios_correr($cfgCam, $ar('2027-01-09 12:00:00'), $estSig, $enviar, $avisar);
caso('al mes siguiente (ciclo nuevo) vuelve a salir', count($mandados) === 1);
caso('y en enero sale la de siempre aunque la navideña esté prendida', (function () use ($cfgCam, $estSig, $enviar, $avisar, $ar, &$mandados) {
    $mandados = [];
    $cfgN = $cfgCam; $cfgN['plantillas']['aviso_cambios_navidad'] = array_merge(wabot_textos_default()['plantillas']['aviso_cambios_navidad'], ['activa' => true]);
    wabot_webs_cambios_correr($cfgN, $ar('2027-01-09 12:00:00'), $estSig, $enviar, $avisar);
    return count($mandados) === 1 && $mandados[0][2] === 'aviso_cambios_mes';
})());
echo "\n--- Diciembre: con el diseño navideño (12-dic) ---\n";
$cfgNav = $cfgCam; $cfgNav['plantillas']['aviso_cambios_navidad'] = array_merge(wabot_textos_default()['plantillas']['aviso_cambios_navidad'], ['activa' => true]);
$mandados = [];
wabot_webs_cambios_correr($cfgNav, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar);
caso('del 1 al 22 de diciembre, con la navideña prendida, sale esa', count($mandados) === 1 && $mandados[0][2] === 'aviso_cambios_navidad' && $mandados[0][3] === ['nombre' => 'Juan', 'negocio' => 'Panadería Sol']);
$mandados = [];
wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar);
caso('con la navideña apagada sale la de siempre', count($mandados) === 1 && $mandados[0][2] === 'aviso_cambios_mes');
$mandados = [];
$filas23 = [$filaCam('mantenimiento:A', '2026-12-03', '2027-01-03', false)];
wabot_webs_cambios_correr($cfgNav, $ar('2026-12-23 12:00:00'), $estCam($ar('2026-12-23 12:00:00'), $filas23), $enviar, $avisar);
caso('desde el 23 de diciembre vuelve la de siempre', count($mandados) === 1 && $mandados[0][2] === 'aviso_cambios_mes');
$txtNav = (string)wabot_textos_default()['plantillas']['aviso_cambios_navidad']['texto'];
caso('la navideña ofrece el diseño navideño, sin «¿» y con los mismos parámetros', mb_strpos($txtNav, 'diseño navideño') !== false && mb_strpos($txtNav, '¿') === false && wabot_textos_default()['plantillas']['aviso_cambios_navidad']['params'] === ['nombre', 'negocio'] && empty(wabot_textos_default()['plantillas']['aviso_cambios_navidad']['activa']));
$mandados = [];
wabot_webs_cambios_correr($cfgCam, $ar('2026-12-10 09:00:00'), $estCam($dia20, $filasCam), $enviar, $avisar);
wabot_webs_cambios_correr($cfgCam, $ar('2026-12-10 21:00:00'), $estCam($dia20, $filasCam), $enviar, $avisar);
caso('solo de 10 a 20 h', !$mandados);
caso('el cliente con una marca de cambio hecho en este ciclo no recibe el aviso', (function () use ($cfgCam, $dia20, $estCam, $filasCam, $enviar, $avisar, $ar, &$mandados) {
    $mandados = [];
    wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar, ['panaderiasol.com.ar' => $ar('2026-12-02 15:00:00')]);
    return !$mandados;
})());
caso('una marca del ciclo anterior no cuenta', (function () use ($cfgCam, $dia20, $estCam, $filasCam, $enviar, $avisar, $ar, &$mandados) {
    $mandados = [];
    wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar, ['panaderiasol.com.ar' => $ar('2026-11-05 15:00:00')]);
    return count($mandados) === 1;
})());
caso('la marca va por dominio, sin www ni https', wabot_cambios_dominio('https://www.PanaderiaSol.com.ar/inicio') === 'panaderiasol.com.ar' && wabot_cambios_en_ciclo(['panaderiasol.com.ar' => $ar('2026-11-20 00:30:00')], 'www.panaderiasol.com.ar', '2026-11-20') && !wabot_cambios_en_ciclo(['panaderiasol.com.ar' => $ar('2026-11-19 23:30:00')], 'panaderiasol.com.ar', '2026-11-20'));
$GLOBALS['WABOT_TEST_CAMBIOS_ARCHIVO'] = sys_get_temp_dir() . '/webs-cambios-test-' . getmypid() . '.json';
@unlink($GLOBALS['WABOT_TEST_CAMBIOS_ARCHIVO']);
wabot_cambios_marcar('https://www.Gomeria.com.ar/x', 'cambió el horario', $ar('2026-12-02 15:00:00'));
wabot_cambios_marcar('gomeria.com.ar', '', $ar('2026-12-05 10:00:00'));
caso('marcar guarda la marca y la última gana', count(wabot_cambios_leer()) === 2 && wabot_cambios_ultimas()['gomeria.com.ar'] === $ar('2026-12-05 10:00:00'));
caso('quitar saca solo la última', wabot_cambios_quitar('gomeria.com.ar') && wabot_cambios_ultimas()['gomeria.com.ar'] === $ar('2026-12-02 15:00:00') && !wabot_cambios_quitar('otra.com.ar'));
caso('sin dominio no anota', (function () { try { wabot_cambios_marcar(''); return false; } catch (InvalidArgumentException $e) { return true; } })());
@unlink($GLOBALS['WABOT_TEST_CAMBIOS_ARCHIVO']); unset($GLOBALS['WABOT_TEST_CAMBIOS_ARCHIVO']);
$mandados = [];
$venc = $filaCam('mantenimiento:A', '2026-11-10', '2026-12-10', false);   // la lista quedó con el ciclo anterior
wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, [$venc]), $enviar, $avisar);
caso('un ciclo que ya venció en la lista no sale', !$mandados);
$mandados = [];
$cfgOff = $cfg; $cfgOff['plantillas']['aviso_cambios_mes'] = array_merge((array)$cfg['plantillas']['aviso_cambios_mes'], ['activa' => false]);
caso('apagada (como viene de fábrica) no manda nada', !empty(wabot_webs_cambios_correr($cfgOff, $dia20, $estCam($dia20, $filasCam), $enviar, $avisar)['apagado']) && !$mandados);
caso('la plantilla viene apagada de fábrica', empty(wabot_textos_default()['plantillas']['aviso_cambios_mes']['activa']));
$sinTel = $filaCam('clientes:F', '2026-11-20', '2026-12-20', false); $sinTel['tel'] = '';
$avisos = [];
$c3 = wabot_webs_cambios_correr($cfgCam, $dia20, $estCam($dia20, [$sinTel]), $enviar, $avisar);
caso('sin teléfono: no sale y a Pablo le llega un solo aviso', $c3['fallidos'] === 1 && count($avisos) === 1 && strpos($avisos[0][1], 'sin teléfono') !== false, json_encode($avisos, JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_PLANTILLAS'] = [];
$cvC = conv_nueva();
wabot_enviar_plantilla($cvC, 'aviso_cambios_mes', $cfgCam, ['nombre' => 'Juan', 'negocio' => 'Panadería Sol']);
caso('en el chat queda el texto con los datos', strpos((string)(end($cvC['transcript'])['t'] ?? ''), 'Hola Juan, este mes todavía no pediste ningún cambio en la web de Panadería Sol.') === 0, (string)(end($cvC['transcript'])['t'] ?? ''));
caso('y sin signo de apertura de pregunta', mb_strpos((string)($cfgCam['plantillas']['aviso_cambios_mes']['texto'] ?? ''), '¿') === false);

echo "\n=== La pasada completa del cron ===\n";
$mandados = []; $avisos = []; $respuestas = [];
$todo = wabot_webs_correr($cfg, $h, ['estado' => $estadoBase($h), 'monitor' => $monitor, 'pedir' => $pedir, 'enviar' => $enviar, 'avisar' => $avisar, 'err' => $err]);
caso('chequea, no avisa nada y manda el reporte', $todo['chequeo']['chequeadas'] === 2 && $todo['avisos']['enviados'] === 0 && $todo['reporte']['enviados'] === 2, json_encode($todo['reporte']));
caso('el chequeo del 1 de noviembre abre el mes nuevo sin perder octubre', isset($todo['monitor']['panaderiasol.com.ar']['meses']['2026-11']) && isset($todo['monitor']['panaderiasol.com.ar']['meses']['2026-10']));
$vieja = $estadoBase($h); $vieja['sync_ts'] = $h - 40 * 86400;
$avisos = [];
$tv = wabot_webs_correr($cfg, $h, ['estado' => $vieja, 'monitor' => $monitor, 'pedir' => $pedir, 'enviar' => $enviar, 'avisar' => $avisar, 'err' => $err]);
caso('con la lista de hace 40 días monitorea igual pero avisa una vez', !empty($tv['lista_vieja']) && $avisos[0][0] === 'Lista de webs sin actualizar' && $tv['chequeo']['chequeadas'] === 2);
caso('sin lista no hace nada', !empty(wabot_webs_correr($cfg, $h, ['estado' => ['lista' => [], 'sync_ts' => 0, 'reportes' => [], 'aviso_vieja_ts' => 0], 'monitor' => []])['sin_lista']));

echo "\n=== Las plantillas en el chat ===\n";
$GLOBALS['WABOT_TEST_PLANTILLAS'] = [];
$cv = conv_nueva();
$okP = wabot_enviar_plantilla($cv, 'reporte_mensual_web', $cfg, ['nombre' => 'Juan', 'mes' => 'octubre', 'negocio' => 'Panadería Sol', 'disponibilidad' => '100 % (online todo el mes)', 'visitas' => '312 visitas', 'errores' => '14 detectados, en revisión']);
$pl = $GLOBALS['WABOT_TEST_PLANTILLAS'][0] ?? [];
caso('el reporte sale por resumen_mensual_web con sus 5 variables (los errores no van aunque vengan)', $okP && ($pl[1] ?? '') === 'resumen_mensual_web' && ($pl[3] ?? []) === ['Juan', 'octubre', 'Panadería Sol', '100 % (online todo el mes)', '312 visitas'], json_encode($pl, JSON_UNESCAPED_UNICODE));
$ult = end($cv['transcript']);
caso('en el chat queda el texto con los datos', strpos((string)($ult['t'] ?? ''), "Hola Juan, te paso el resumen de octubre de la web de Panadería Sol:\n✅ Disponibilidad: 100 % (online todo el mes)\n👥 Visitas: 312 visitas") === 0, (string)($ult['t'] ?? ''));
caso('el texto termina con el saludo de Pablo, sin errores ni certificado', str_ends_with((string)($ult['t'] ?? ''), "👥 Visitas: 312 visitas\n\nSi necesitas algo, escribime, saludos!") && mb_stripos((string)$ult['t'], 'certificado') === false && mb_stripos((string)$ult['t'], 'error') === false, (string)($ult['t'] ?? ''));
caso('y el bot queda apagado en ese chat (contesta Pablo)', !empty($cv['bot_off']));
$GLOBALS['WABOT_TEST_PLANTILLAS'] = [];
$cv2 = conv_nueva();
wabot_enviar_plantilla($cv2, 'web_caida_resuelta', $cfg, ['nombre' => 'Ana', 'negocio' => 'Gomería', 'desde' => 'hoy a las 3:00', 'hasta' => 'hoy a las 3:30']);
$pl2 = $GLOBALS['WABOT_TEST_PLANTILLAS'][0] ?? [];
caso('el aviso de caída va con sus 4 variables', ($pl2[3] ?? []) === ['Ana', 'Gomería', 'hoy a las 3:00', 'hoy a las 3:30'], json_encode($pl2, JSON_UNESCAPED_UNICODE));
caso('y su texto', strpos((string)(end($cv2['transcript'])['t'] ?? ''), 'Hola Ana, te aviso que la web de Gomería dejó de responder hoy a las 3:00 y hoy a las 3:30 ya estaba funcionando otra vez.') === 0, (string)(end($cv2['transcript'])['t'] ?? ''));

echo "\n=== 10-dic: el admin sincroniza mientras el cron pide las webs ===\n";
$GLOBALS['WABOT_TEST_WEBS_ARCHIVO'] = sys_get_temp_dir() . '/wabot-test-webs-' . getmypid() . '.json';
$GLOBALS['WABOT_TEST_WEBS_MONITOR'] = sys_get_temp_dir() . '/wabot-test-websmon-' . getmypid() . '.json';
@unlink($GLOBALS['WABOT_TEST_WEBS_ARCHIVO']); @unlink($GLOBALS['WABOT_TEST_WEBS_MONITOR']);
$filasW = array_merge($lista, [['id' => 'clientes:BAJ', 'tel' => '1199990000', 'persona' => 'Ex', 'negocio' => 'De baja', 'dominio' => 'debaja.com.ar', 'plan' => 'mensual']]);
wabot_webs_sync($filasW, $h - 3600);
wabot_webs_monitor_guardar($monitor);
$filasW2 = array_merge($filasW, [['id' => 'clientes:NEW', 'tel' => '1122223333', 'persona' => 'Nuevo', 'negocio' => 'Nueva', 'dominio' => 'nueva.com.ar', 'plan' => 'mensual']]);
$sincronizoW = false; $mandados = []; $avisos = [];
$pedirSync = function ($dominios) use ($pedir, &$sincronizoW, $filasW2, $h) {
    if (!$sincronizoW) { $sincronizoW = true; wabot_webs_sync($filasW2, $h); }   // el admin, mientras se piden las webs
    return $pedir($dominios);
};
$tW = wabot_webs_correr($cfg, $h, ['monitor' => $monitor, 'pedir' => $pedirSync, 'enviar' => $enviar, 'avisar' => $avisar, 'err' => $err, 'bajas' => ['debaja.com.ar' => true]]);
$finW = wabot_webs_estado();
$idsW = array_column($finW['lista'], 'id');
caso('el admin sincronizó en el medio y el cron mandó los reportes', $sincronizoW && ($tW['reporte']['enviados'] ?? 0) === 2, json_encode($tW['reporte'] ?? null));
caso('la lista nueva del admin no se pierde', in_array('clientes:NEW', $idsW, true) && $finW['sync_ts'] === $h, json_encode($idsW));
caso('los reportes del cron quedan anotados', ($finW['reportes']['clientes:AAA']['resultado'] ?? '') === 'ok' && ($finW['reportes']['mantenimiento:BBB']['resultado'] ?? '') === 'ok', json_encode($finW['reportes']));
caso('y webs.json sigue sin las dadas de baja', !in_array('clientes:BAJ', $idsW, true));
$mandados = [];
wabot_webs_correr($cfg, $h + 1800, ['monitor' => $monitor, 'pedir' => $pedir, 'enviar' => $enviar, 'avisar' => $avisar, 'err' => $err, 'bajas' => ['debaja.com.ar' => true]]);
caso('la pasada siguiente no repite los reportes', !array_filter($mandados, function ($m) { return $m[2] === 'reporte_mensual_web'; }), json_encode($mandados, JSON_UNESCAPED_UNICODE));
@unlink($GLOBALS['WABOT_TEST_WEBS_ARCHIVO']); @unlink($GLOBALS['WABOT_TEST_WEBS_MONITOR']);
unset($GLOBALS['WABOT_TEST_WEBS_ARCHIVO'], $GLOBALS['WABOT_TEST_WEBS_MONITOR']);

echo "\n=== 10-dic: «llamame» no frena el reporte mensual ni el aviso de cambios del mes ===\n";
// Pablo («sí sí»), como con los avisos de pago: salen aunque el cliente haya pedido hablar con una persona.
$clavesL = ['5491144445555', '5491155556666'];
foreach ($clavesL as $k) {
    @unlink(WABOT_DATA . '/conv/' . $k . '.json');
    $cvL = wabot_conv_load($k);
    $cvL['humano_pedido_ts'] = time() - 3600;
    wabot_conv_save($cvL);
}
$GLOBALS['WABOT_TEST_PLANTILLAS'] = [];
$rL = wabot_webs_enviar($lista[0], 'reporte_mensual_web', ['nombre' => 'Juan', 'mes' => 'noviembre', 'negocio' => 'Panadería Sol', 'disponibilidad' => '100 % (online todo el mes)', 'visitas' => '312 visitas'], $cfg);
caso('el reporte mensual sale aunque haya pedido una persona (antes quedaba «ocupado»)', $rL === 'ok' && ($GLOBALS['WABOT_TEST_PLANTILLAS'][0][1] ?? '') === 'resumen_mensual_web', $rL);
$rL2 = wabot_webs_enviar($filaCam('clientes:AAA', '2026-11-20', '2026-12-20', false), 'aviso_cambios_mes', ['nombre' => 'Juan', 'negocio' => 'Panadería Sol'], $cfgCam);
caso('y el aviso de cambios del mes también', $rL2 === 'ok' && count($GLOBALS['WABOT_TEST_PLANTILLAS']) === 2, $rL2);
$GLOBALS['WABOT_TEST_PLANTILLAS'] = [];
$monL = $monitor; $monL['gomeria.com.ar']['aviso_pendiente'] = ['desde' => $ar('2026-10-30 03:00:00'), 'hasta' => $ar('2026-10-30 03:30:00')];
$cfgCaida = $cfg; $cfgCaida['plantillas']['web_caida_resuelta'] = array_merge((array)($cfg['plantillas']['web_caida_resuelta'] ?? []), ['activa' => true, 'automatico' => true]);
wabot_webs_avisos_correr($lista, $ar('2026-10-30 11:00:00'), $monL, $cfgCaida, null, $avisar, function ($f) { return 0; });
caso('el aviso de caída al cliente sigue apagado (aunque la plantilla esté prendida)', !$GLOBALS['WABOT_TEST_PLANTILLAS'], json_encode($GLOBALS['WABOT_TEST_PLANTILLAS'], JSON_UNESCAPED_UNICODE));
foreach ($clavesL as $k) @unlink(WABOT_DATA . '/conv/' . $k . '.json');

todo_ok();
