<?php
/**
 * wabot/test-lib.php — lo que comparten todas las suites (solo CLI).
 *
 *   require_once __DIR__ . '/test-lib.php';
 *
 * Corta la red antes de cargar el motor (sin WhatsApp, Firestore ni Gemini:
 * ver los ganchos WABOT_TEST_* en lib.php), trae el borde común
 * (redactor.php → engine.php → lib.php) y define el helper de casos.
 * Cada suite termina con todo_ok(), que imprime el resumen y sale con el
 * código que corresponde.
 */

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

$GLOBALS['WABOT_TEST_SIN_RED'] = true;
// Las suites no van a Instagram ni a Facebook a buscar la foto de perfil (colores sacados, 12-nov).
if (!isset($GLOBALS['WABOT_TEST_IMAGEN_PERFIL'])) $GLOBALS['WABOT_TEST_IMAGEN_PERFIL'] = function ($url) { return null; };
$GLOBALS['WABOT_TEST_FALLAS'] = 0;
$GLOBALS['WABOT_TEST_TOTAL']  = 0;
// Las suites prueban la charla completa: el modo "solo bienvenida" (3-oct) se prueba en test-solo-bienvenida.php.
if (!isset($GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'])) $GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'] = false;
// La prueba de precios A/B (31-oct, ab-precios.php) va apagada salvo en test-ab-precios.php: el resto prueba lo de siempre.
if (!isset($GLOBALS['WABOT_TEST_SIN_AB'])) $GLOBALS['WABOT_TEST_SIN_AB'] = true;
/* Desde el 9-nov el bot pide los datos de la demo por el chat (datos-demo.php) y el link
 * de /form/ queda como alternativa (datos_por_chat en false). Estas suites prueban el
 * camino del link, que sigue vivo; test-datos-demo.php prueba el pedido por el chat. */
if (!isset($GLOBALS['WABOT_TEST_FORM_LINK'])) $GLOBALS['WABOT_TEST_FORM_LINK'] = true;
/* Desde el 2-dic el bloque de precios sale con el mensual primero (comercial.planes_orden). Estas
 * suites prueban el bloque del 14-nov (pago único / suscripción), que sigue vivo: sale cuando
 * preguntan por el pago único y vuelve entero con planes_orden = 'unico'. El del mensual primero
 * se prueba en test-contexto-comercial.php. */
if (!isset($GLOBALS['WABOT_TEST_PLANES_ORDEN'])) $GLOBALS['WABOT_TEST_PLANES_ORDEN'] = 'unico';

require_once __DIR__ . '/redactor.php';

/** Un caso: imprime ✓/✗ y, si falló y hay detalle, lo que salió. */
function caso($nombre, $ok, $detalle = '') {
    $GLOBALS['WABOT_TEST_TOTAL']++;
    if (!$ok) $GLOBALS['WABOT_TEST_FALLAS']++;
    echo ($ok ? '  ✓ ' : '  ✗ ') . $nombre . ($ok || $detalle === '' ? '' : "  -> $detalle") . "\n";
}

/** Resumen final y código de salida. */
function todo_ok() {
    $fallas = (int)$GLOBALS['WABOT_TEST_FALLAS'];
    $total  = (int)$GLOBALS['WABOT_TEST_TOTAL'];
    echo "\n" . ($fallas === 0 ? "TODO OK" : "FALLARON $fallas") . " — $total casos\n";
    exit($fallas === 0 ? 0 : 1);
}

/**
 * Una conversación desde cero, sin tocar disco. La clave con "TEST" adentro
 * hace que lib.php no cree leads ni mande nada aunque se olvide el gancho.
 */
function conv_nueva($clave = '999TEST999', array $extra = []) {
    $c = [
        'tel' => $clave, 'channel_user_id' => $clave, 'canal' => 'whatsapp', 'conversation_key' => $clave,
        'fase' => 'nuevo', 'tipo' => null, 'descripcion' => null, 'colores' => null, 'colores_hex' => null,
        'referencia' => null, 'msgs' => [], 'ultimo_ts' => 0, 'ultimo_cliente_ts' => 0, 'transcript' => [],
        'espera_avisada' => false, 'no_texto_avisado' => false, 'bot_off' => false, 'pausado_hasta' => 0,
        'lead_creado' => false,
        /* La pregunta de reconocimiento (21-sep) ya hecha: estas suites prueban
         * lo que pasa DESPUÉS de saber el tipo. La pregunta en sí se prueba en
         * test-detectores.php y de punta a punta en test-flujo-final.php, que
         * la piden con ['reconocimiento_hecho' => false]. */
        'reconocimiento_hecho' => true,
    ];
    foreach ($extra as $k => $v) $c[$k] = $v;
    return $c;
}

/** El clasificador simulado: se setea antes de cada llamada a wabot_engine(). */
function clasifica($acciones, $extra = []) {
    $GLOBALS['WABOT_TEST_CLASIFICADOR'] = function () use ($acciones, $extra) {
        return array_merge(['acciones' => (array)$acciones, 'info_keys' => [], 'descripcion' => null, 'colores' => null], $extra);
    };
}

/** Un turno por el borde común, con el mensaje ya en el transcript (como el webhook). */
function turno($texto, &$c, $cfg) {
    wabot_conv_transcript($c, 'cliente', $texto);
    $c['ultimo_cliente_ts'] = time();
    $r = wabot_salida_preparar(wabot_responder($texto, $c, $cfg), $c, $cfg);
    foreach ((array)$r as $m) wabot_conv_transcript($c, 'bot', wabot_respuesta_texto_transcript((string)$m));
    return (array)$r;
}

function tiene_form($r) { return strpos(implode(' ', (array)$r), 'gokywebs.com/form/') !== false; }

/*
 * El turno del precio desde el 29-sep (Pablo: "la imagen puede ser confusa"):
 *   1. la propuesta y, en el mismo mensaje, las 3 modalidades con su monto;
 *   2. la oferta del primer diseño.
 * Los links al detalle de cada modalidad (las páginas de pago/) ya no van en el turno
 * del precio (Pablo, 2-oct: "que se envíe si el cliente pregunta").
 * Los textos se escriben acá a mano, no se sacan del código que prueban.
 */

/** Las modalidades como cierran la propuesta: desde el 3-oct, mensual y anual ($unico ya no sale). */
function modalidades_de_precio($mensual, $anual, $unico = '') {
    return "Podés elegir 1 de estas 2 modalidades:\n\n1. Mensual: $mensual por mes, incluye mantenimiento\n"
         . "2. Anual: $anual por año, incluye mantenimiento";
}

/** Los links de las páginas del tipo (ya no van en el turno del precio desde el 2-oct; solo si el cliente pregunta) — sitio profesional; tienda, cursos e inmobiliaria comparten. */
function links_de_precio($tipo) {
    [$m, $a] = $tipo === 'landing' ? ['mensual20000', 'anual140'] : ['mensual30000', 'anual190'];   // 3-nov: de nuevo anual190 (del 24-oct al 3-nov, anual210)
    return "Acá podés ver el detalle de cada modalidad:\n\nMensual: gokywebs.com/pago/$m\nAnual: gokywebs.com/pago/$a";
}

/** ¿Salió el turno del precio de ese tipo? La propuesta que nombra lo que se arma, sin los links al detalle (2-oct). */
function salio_precio($r, $tipo) {
    $r = array_values((array)$r);
    $frase = ['landing' => 'un sitio profesional completo', 'ecommerce' => 'una tienda online completa',
              'elearning' => 'una plataforma de cursos completa', 'inmobiliaria' => 'una web inmobiliaria completa'][$tipo] ?? '';
    return $frase !== '' && mb_strpos((string)($r[0] ?? ''), $frase) !== false && !in_array(links_de_precio($tipo), $r, true);
}
