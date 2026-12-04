<?php
/**
 * wabot/test-vigia-zips.php — lo del 4-dic, sin red ni Firestore:
 *
 *   php wabot/test-vigia-zips.php
 *
 * 1. La vigía de cron-prospectos-chatgpt.php: sin zip de ChatGPT a los 90 min del mail
 *    se reenvía una vez; sin zip a los 90 min del reenvío, WhatsApp a Pablo (9 a 23 h).
 * 2. demo_auto_carpeta (tools/demo-auto/preparar.php): si demo/<slug>/ es de una demo
 *    anterior al pedido, la nueva va a <slug>2; si es de este pedido, error como antes.
 * 3. La entrega automática usa demoSlug cuando está.
 */

require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/cron-prospectos-chatgpt.php';
require_once __DIR__ . '/presentar.php';
require_once __DIR__ . '/../tools/demo-auto/preparar.php';

$ar = function ($dia, $hora, $min = 0) { [$a, $m, $d] = array_map('intval', explode('-', $dia)); return gmmktime($hora + 3, $min, 0, $m, $d, $a); };
$iso = function ($ts) { return gmdate('Y-m-d\TH:i:s\Z', $ts); };

echo "Vigía de los zips\n";
$t0 = $ar('2026-12-05', 10);
$docs = [
    'A' => ['nombre_negocio' => 'Sin zip'],
    'B' => ['nombre_negocio' => 'Con zip', 'imagenesIa' => ['nombre' => 'b.zip']],
    'C' => ['nombre_negocio' => 'Recién', ],
    'D' => ['nombre_negocio' => 'Ya hecha', 'bocetoHecho' => true],
    'V' => ['nombre_negocio' => 'Vieja'],
    'N' => ['nombre_negocio' => 'Sin mail'],
];
$enviados = ['A' => $iso($t0), 'B' => $iso($t0), 'C' => $iso($t0 + 3600), 'D' => $iso($t0), 'V' => '2026-12-04T10:00:00Z'];
$mails = []; $avisos = [];
$enviar = function ($id, $p) use (&$mails) { $mails[] = $id; return true; };
$avisar = function ($t, $l) use (&$avisos) { $avisos[] = $t . ': ' . implode(' / ', $l); return true; };
$estado = ['inicio' => 'x', 'ultimo' => 'y', 'enviados' => $enviados];

$e1 = prospecto_chatgpt_vigia($estado, $t0 + 80 * 60, $docs, $enviar, $avisar);
caso('a los 80 min no se reenvía nada', !$mails && !$avisos && !empty($e1['vigia_ultimo']));
$e2 = prospecto_chatgpt_vigia($e1, $t0 + 95 * 60, $docs, $enviar, $avisar);
caso('cada 30 min: a los 95 min todavía no vuelve a mirar', !$mails && $e2 === $e1);
$e3 = prospecto_chatgpt_vigia($e1, $t0 + 111 * 60, $docs, $enviar, $avisar);
caso('a los 111 min se reenvía solo el que no tiene zip', $mails === ['A'], json_encode($mails));
caso('ni el que tiene zip, ni el recién mandado, ni la demo hecha, ni los de antes del arranque, ni el sin mail',
    !array_intersect($mails, ['B', 'C', 'D', 'V', 'N']));
caso('queda anotado el reenvío y se conservan inicio/ultimo/enviados',
    !empty($e3['vigia']['A']['reenviado']) && $e3['inicio'] === 'x' && $e3['enviados'] === $enviados);
$e4 = prospecto_chatgpt_vigia($e3, $t0 + 150 * 60, $docs, $enviar, $avisar);
caso('C se reenvía a su hora y A no se reenvía dos veces', $mails === ['A', 'C'] && !$avisos, json_encode($mails));
$e5 = prospecto_chatgpt_vigia($e4, $t0 + 205 * 60, $docs, $enviar, $avisar);
caso('a los 90 min del reenvío sin zip, aviso a Pablo con el negocio', count($avisos) === 1 && strpos($avisos[0], 'Sin zip') !== false, implode("\n", $avisos));
$docs['C']['imagenesIa'] = ['nombre' => 'c.zip'];   // el zip de C llegó después del reenvío
$e6 = prospecto_chatgpt_vigia($e5, $t0 + 240 * 60, $docs, $enviar, $avisar);
caso('avisa una sola vez, y no por el que recibió el zip después del reenvío',
    count($avisos) === 1 && !empty($e6['vigia']['A']['avisado']) && empty($e6['vigia']['C']['avisado']), implode("
", $avisos));

$noche = $ar('2026-12-05', 23, 30);
$acc = prospecto_chatgpt_vigia_decidir(['Z' => []], ['Z' => $iso($noche - 4 * 3600)], ['Z' => ['reenviado' => $iso($noche - 2 * 3600)]], $noche);
caso('de noche (23 a 9 h) no avisa por WhatsApp', $acc === []);
$acc = prospecto_chatgpt_vigia_decidir(['Z' => []], ['Z' => $iso($noche - 2 * 3600)], [], $noche);
caso('de noche sí reenvía el mail', $acc === [['reenviar', 'Z']]);
$acc = prospecto_chatgpt_vigia_decidir(['Z' => []], ['Z' => $iso($t0 - 25 * 3600)], [], $t0);
caso('pasadas 24 h no se mira más', $acc === []);

echo "Carpeta de la demo\n";
$dir = sys_get_temp_dir() . '/demo-carpeta-' . getmypid();
@mkdir($dir . '/libros', 0777, true);
file_put_contents($dir . '/libros/index.html', 'x');
touch($dir . '/libros/index.html', $ar('2026-11-13', 6));
$pedido = $ar('2026-12-03', 18, 50);
caso('carpeta libre: el nombre de siempre', demo_auto_carpeta($dir, 'nueva', $pedido) === ['slug' => 'nueva']);
caso('demo vieja de otro con el mismo nombre → libros2', demo_auto_carpeta($dir, 'libros', $pedido) === ['slug' => 'libros2']);
@mkdir($dir . '/libros2/images', 0777, true);
file_put_contents($dir . '/libros2/images/a.png', 'x');
touch($dir . '/libros2/images/a.png', $pedido + 1800);
caso('libros2 en curso para este pedido → error (zip repetido)', isset(demo_auto_carpeta($dir, 'libros', $pedido)['error']));
file_put_contents($dir . '/nueva.txt', '');
@mkdir($dir . '/propia', 0777, true);
file_put_contents($dir . '/propia/index.html', 'x');
touch($dir . '/propia/index.html', $pedido + 7200);
caso('demo ya hecha para este pedido → error, como antes', isset(demo_auto_carpeta($dir, 'propia', $pedido)['error']));
caso('el pedido apunta a la carpeta elegida',
    strpos(prospecto_demo_pedido(['nombre_negocio' => 'Libros'], 'libros2'), 'Gokywebsweb/demo/libros2/') !== false
    && strpos(prospecto_demo_pedido(['nombre_negocio' => 'Libros']), 'Gokywebsweb/demo/libros/') !== false);
array_map('unlink', array_filter([$dir . '/libros/index.html', $dir . '/libros2/images/a.png', $dir . '/propia/index.html', $dir . '/nueva.txt'], 'is_file'));
@rmdir($dir . '/libros2/images'); @rmdir($dir . '/libros2'); @rmdir($dir . '/libros'); @rmdir($dir . '/propia'); @rmdir($dir);

echo "Entrega automática con demoSlug\n";
$GLOBALS['WABOT_TEST_PRESENTAR_LOCAL'] = sys_get_temp_dir() . '/wabot-test-vigia-local-' . getmypid() . '.json';
@unlink($GLOBALS['WABOT_TEST_PRESENTAR_LOCAL']);
$props = ['L' => ['createdAt' => $iso($ar('2026-12-03', 18, 50)), 'nombre_negocio' => 'DedicaVentaLibros', 'telefono' => '1150000009', 'demoSlug' => 'dedicaventalibros2']];
$enviadas = []; $vistas = [];
$presentar = function ($d) use (&$enviadas) { $enviadas[] = $d; return ['ok' => true, 'enviado' => true, 'demo_ok' => true, 'slug' => $d['slug'] ?: 'x', 'textos' => [], 'textos_enviados' => []]; };
$marcar = function ($id, $m) use (&$props) { $props[$id]['autoPresentada'] = $m; return true; };
$hayDemo = function ($slug) use (&$vistas) { $vistas[] = $slug; return $slug === 'dedicaventalibros2'; };
$deHoy = function ($slug) use ($ar) { return $ar('2026-12-04', 10); };
wabot_presentar_auto_correr(['presentar_auto' => true], $ar('2026-12-04', 14, 2), $props, $presentar, $marcar, $hayDemo, function () { return 1; }, $deHoy);
caso('mira la carpeta de demoSlug y la manda con ese link', $vistas === ['dedicaventalibros2'] && ($enviadas[0]['slug'] ?? '') === 'dedicaventalibros2', json_encode([$vistas, $enviadas]));
@unlink($GLOBALS['WABOT_TEST_PRESENTAR_LOCAL']);
unset($GLOBALS['WABOT_TEST_PRESENTAR_LOCAL']);

todo_ok();
