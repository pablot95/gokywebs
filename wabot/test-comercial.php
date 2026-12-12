<?php
/**
 * wabot/test-comercial.php — el flujo comercial unificado (plan del 9-oct-2026), sin red.
 *
 *   php wabot/test-comercial.php
 *
 * GPT Sol se simula con WABOT_TEST_OPENAI_HTTP: cada caso le carga la decisión
 * que daría el modelo y mira lo que el SISTEMA hace con ella: los bloques
 * aprobados, los montos (incluidas las cotizaciones históricas), el orden de la
 * secuencia, las redes deterministas sobre la decisión, los estados (formulario
 * enviado, para Pablo, rechazo), el recordatorio del formulario y el modo
 * automático de punta a punta por el webhook. Lo que NO prueba es que Sol
 * interprete bien: para eso está test-comercial-vivo.php, con el modelo real.
 */

require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/push.php';

$cfg = wabot_config_load();
$cfg['activo'] = true;
$cfg['form_activo'] = true;
foreach (['demora_primer_mensaje', 'demora_segundos', 'demora_entre_mensajes', 'demora_minima', 'demora_bienvenida'] as $k) $cfg[$k] = 0;
$cfg['demora_por_longitud'] = false;

$tmp = sys_get_temp_dir() . '/wabot-test-comercial-' . getmypid();
@mkdir($tmp, 0755, true);
$GLOBALS['WABOT_TEST_IA_USO_DIR'] = $tmp . '/uso';
$GLOBALS['WABOT_TEST_OPENAI_KEY'] = 'sk-test-no-es-una-key-real';
$GLOBALS['WABOT_TEST_IA_PROVEEDOR'] = 'openai';
$GLOBALS['WABOT_TEST_FLUJO_COMERCIAL'] = 'auto';
$GLOBALS['TC_DICE_RUBRO'] = true;   // la bienvenida fija no sale: el primer mensaje ya cuenta el rubro

const PLANES_PANEL = "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\nPor suscripción, con dos opciones:\n2) Plan anual: {anual}\n3) Plan mensual: {mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico";
const PLANES_INFO = "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\nPor suscripción, con dos opciones:\n2) Plan anual: {anual}\n3) Plan mensual: {mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Adaptada para celular\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico";
const OFERTA = 'Si te interesa, te preparamos una demo gratis para que veas cómo quedaría tu web antes de decidir. Querés que la armemos?';
// 26-oct: el pago único va primero; si no se dice cuál, el de lista del plan.
function planes($cual, $anual, $mensual, $unico = null) {
    return strtr($cual === 'panel' ? PLANES_PANEL : PLANES_INFO, ['{unico}' => $unico ?? ($cual === 'panel' ? '$330.000' : '$240.000'), '{anual}' => $anual, '{mensual}' => $mensual]);
}

/** Una decisión del modelo, con lo que no se pasa en blanco. */
function dc(array $d = []) {
    $base = ['accion' => 'responder', 'solucion' => 'sin_definir', 'intencion' => 'ninguna', 'pago_unico' => false, 'mensajes' => [],
             'info_claves' => [], 'motivo' => null,
             'ficha' => ['nombre' => null, 'negocio' => null, 'rubro' => null, 'que_vende' => null, 'objetivo' => null,
                         'necesidad' => null, 'funciones' => [], 'observaciones' => null]];
    if (isset($d['ficha'])) $d['ficha'] = array_merge($base['ficha'], $d['ficha']);
    return array_merge($base, $d);
}

/**
 * Carga lo que contesta la API, en orden (solo para la tarea comercial; la de
 * la bienvenida contesta sola). $revisor: lo que contesta el revisor, en orden;
 * si no hay nada cargado, aprueba. 'falla' simula que no contesta. $sombra: lo
 * mismo para el revisor en sombra (14-oct).
 */
function oa(array $cola, array $revisor = [], array $sombra = []) {
    $GLOBALS['OA_COLA'] = $cola;
    $GLOBALS['OA_PEDIDOS'] = [];
    $GLOBALS['OA_REVISOR'] = $revisor;
    $GLOBALS['OA_REVISIONES'] = [];
    $GLOBALS['OA_SOMBRA'] = $sombra;
    $GLOBALS['OA_SOMBRAS'] = [];
    $GLOBALS['WABOT_TEST_OPENAI_HTTP'] = function ($payload) {
        if (str_ends_with((string)($payload['prompt_cache_key'] ?? ''), 'comercial_revisor_sombra')) {
            $GLOBALS['OA_SOMBRAS'][] = $payload;
            $rev = array_shift($GLOBALS['OA_SOMBRA']) ?? ['ok' => true, 'problemas' => [], 'falta_contestar' => []];
            if ($rev === 'falla') return [400, '{"error":{"message":"simulada"}}', 0];
            return [200, json_encode(['id' => 'resp_sombra', 'model' => (string)$payload['model'], 'status' => 'completed',
                'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode($rev, JSON_UNESCAPED_UNICODE)]]]],
                'usage' => ['input_tokens' => 4000, 'input_tokens_details' => ['cached_tokens' => 3500], 'output_tokens' => 30, 'total_tokens' => 4030]], JSON_UNESCAPED_UNICODE)];
        }
        if (str_ends_with((string)($payload['prompt_cache_key'] ?? ''), 'comercial_revisor')) {
            $GLOBALS['OA_REVISIONES'][] = $payload;
            $rev = array_shift($GLOBALS['OA_REVISOR']) ?? ['ok' => true, 'problemas' => [], 'falta_contestar' => []];
            if ($rev === 'falla') return [400, '{"error":{"message":"simulada"}}', 0];
            return [200, json_encode(['id' => 'resp_rev', 'model' => 'gpt-6-sol', 'status' => 'completed',
                'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode($rev, JSON_UNESCAPED_UNICODE)]]]],
                'usage' => ['input_tokens' => 4000, 'input_tokens_details' => ['cached_tokens' => 3500], 'output_tokens' => 60, 'total_tokens' => 4060]], JSON_UNESCAPED_UNICODE)];
        }
        $tarea = (string)($payload['prompt_cache_key'] ?? '');
        $ok = function ($datos) {
            return [200, json_encode(['id' => 'resp_test', 'model' => 'gpt-6-sol', 'status' => 'completed',
                'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode($datos, JSON_UNESCAPED_UNICODE)]]]],
                'usage' => ['input_tokens' => 4000, 'input_tokens_details' => ['cached_tokens' => 3000], 'output_tokens' => 220,
                            'output_tokens_details' => ['reasoning_tokens' => 40], 'total_tokens' => 4220]], JSON_UNESCAPED_UNICODE)];
        };
        if (str_ends_with($tarea, 'bienvenida_rubro')) return $ok(['ya_dice_rubro' => !empty($GLOBALS['TC_DICE_RUBRO'])]);
        $GLOBALS['OA_PEDIDOS'][] = $payload;
        $sig = array_shift($GLOBALS['OA_COLA']);
        if ($sig === null) return [0, ''];
        if (isset($sig['http'])) return [$sig['http'], (string)($sig['body'] ?? ''), 0];
        return $ok($sig);
    };
}
function pedidos() { return (array)($GLOBALS['OA_PEDIDOS'] ?? []); }
function cv($clave = '5491100009001TEST', array $extra = []) { return conv_nueva($clave, array_merge(['nombre' => 'Marta'], $extra)); }
/** Una charla ya cotizada por el flujo nuevo, con la oferta hecha. */
function cv_cotizada($solucion = 'tienda', array $extra = []) {
    global $cfg;
    $c = cv('5491100009002TEST', $extra);
    wabot_conv_transcript($c, 'cliente', 'Vendo zapatillas');
    oa([dc(['accion' => 'cotizar', 'solucion' => $solucion, 'mensajes' => ['Perfecto, te podemos armar una tienda online para que vendas desde la web.'],
            'ficha' => ['rubro' => 'tu local de zapatillas', 'que_vende' => 'zapatillas']])]);
    turno('Vendo zapatillas', $c, $cfg);
    return $c;
}
function con_form($r) { return count(array_filter((array)$r, fn($m) => strpos((string)$m, 'gokywebs.com/form/') !== false)) > 0; }

echo "— 1. Configuración —\n";
caso('arranca apagado de fábrica (la activación no es un efecto del deploy)', (wabot_textos_default()['flujo_comercial'] ?? '') === 'off');
caso('es un ajuste del panel', in_array('flujo_comercial', wabot_ajustes_claves(), true));
caso('un modo inventado vuelve a off', (function () { unset($GLOBALS['WABOT_TEST_FLUJO_COMERCIAL']); $m = wabot_flujo_comercial(['flujo_comercial' => 'turbo']); $GLOBALS['WABOT_TEST_FLUJO_COMERCIAL'] = 'auto'; return $m; })() === 'off');
caso('los bloques aprobados están tal cual', ($cfg['comercial']['oferta_demo'] ?? '') === OFERTA && trim((string)$cfg['comercial']['planes_panel']) === PLANES_PANEL && trim((string)$cfg['comercial']['planes_informativa']) === PLANES_INFO);
caso('los textos del link que no abre y del plan elegido están configurados (26/27-oct)', strpos((string)($cfg['comercial']['link_no_abre'] ?? ''), '{link}') !== false
    && strpos((string)($cfg['comercial']['plan_elegido'] ?? ''), '{plan}') !== false && !isset($cfg['comercial']['aviso_humano']));
caso('el texto del formulario es el aprobado', str_starts_with((string)$cfg['prediseno_link'], 'Para hacer la demo, solo tendrías que llenar este formulario, toma 2 minutos: {link}'));
$ins = wabot_comercial_instrucciones_comportamiento();
foreach (['catalogo', 'reservas', 'crm', 'dos webs', 'descuento', 'pago_unico', 'formulario', 'presenciales'] as $p) {
    caso("las instrucciones hablan de «{$p}»", mb_stripos($ins, $p) !== false);
}
caso('las instrucciones viejas no se cargan en este flujo (nada de "vender o mostrar")', mb_stripos($ins, 'solo mostrar?') === false && mb_stripos($ins, 'Después del precio no conversás') === false);
$info = wabot_comercial_info($cfg);
caso('la descripción de las soluciones y planes no trae montos', strpos((string)strstr($info, 'RESPUESTAS OFICIALES', true), '$') === false);
caso('y lista las respuestas oficiales (incluido el descuento), sin los ejemplos de cómo preguntan (27-oct, gasto)', strpos($info, '- descuento:') !== false && strpos($info, '- pago_antes_demo:') !== false && strpos($info, 'lo preguntan así') === false);
// 27-oct: sin los ejemplos el prompt del asistente pasó de 72.600 a 49.400 caracteres; el del revisor, de 78.000 a 29.500.
// 9-nov: +3.600 caracteres por el índice duda → clave y las cinco respuestas post-demo que ahora también van antes (se derivaban teniendo respuesta).
// 2-dic: +1.000 por las respuestas de Pablo a la florería (renovación del pago único, fecha de entrega, zonas, pedidos, llevarse la web).
// 10-dic: +2.100 por las siete respuestas oficiales de las preguntas frecuentes que no tenían (seña, devolución, cambio del mes…) y su índice.
caso('el prompt del asistente no vuelve a crecer (menos de 61.500 caracteres)', mb_strlen(wabot_comercial_instrucciones($cfg)) < 61500, (string)mb_strlen(wabot_comercial_instrucciones($cfg)));
$insRevC = wabot_comercial_instrucciones_revisor_completas($cfg);
caso('el revisor lee sus reglas, el resumen de las del asistente y la información comercial, no las reglas enteras', strpos($insRevC, 'LAS REGLAS DEL ASISTENTE (resumen') !== false
    && strpos($insRevC, 'INFORMACIÓN COMERCIAL DE GOKYWEBS') !== false && strpos($insRevC, 'CÓMO ESCRIBIR') === false && mb_strlen($insRevC) < 37000, (string)mb_strlen($insRevC));   // 10-nov: +1.000 por las decisiones de Pablo (dudas generales, portal de noticias, cuatro respuestas nuevas); 2-dic: +1.000 por las de la florería; 10-dic: +1.600 por las siete respuestas oficiales nuevas
// Pablo, 10-nov: las dudas generales las contesta el asistente; lo que necesita un dato que no hay sigue yendo a él.
caso('10-nov: una duda general se contesta con criterio y lo que pide un dato que no hay sigue siendo humano', mb_strpos($ins, 'una duda general (') !== false
    && mb_strpos($ins, 'no lo adivines: accion humano con el motivo') !== false && mb_strpos($ins, 'Cualquier cosa que no sabés contestar con lo aprobado') === false
    && mb_strpos(wabot_comercial_reglas_resumen(), 'Dudas generales (Pablo, 10-nov)') !== false);
caso('10-nov: portal de noticias, clases en vivo, elegir profesional y tienda con caja se cotizan', mb_strpos($ins, 'Un portal, diario o página de noticias también') !== false
    && mb_strpos($ins, 'Dar clases en vivo es cursos') !== false && mb_strpos($ins, 'con qué profesional atenderse también es reservas') !== false
    && mb_strpos($ins, 'llevar la caja o los ingresos y egresos del local tampoco es motivo') !== false
    && wabot_comercial_fuera_de_lista(['ficha' => ['senales' => ['portal']]], $cfg) === ''
    && wabot_comercial_fuera_de_lista(['ficha' => ['senales' => ['mercadolibre']]], $cfg) !== '');
caso('10-nov: dominio propio, aumento e Instagram tienen su respuesta oficial, y el mensual ya no habla del aumento', mb_strpos($info, '- dominio_propio: Sí, se puede usar el dominio que ya tenés.') !== false
    && mb_strpos($info, '- dominio_propio_precio:') !== false && mb_strpos($info, '- actualizacion_precio: El valor se actualiza una vez al año.') !== false
    && mb_strpos($info, '- instagram: Nuestro Instagram es instagram.com/gokywebs') !== false
    && mb_strpos((string)$cfg['info']['mensual'], 'se actualiza') === false);
caso('el modelo ve los últimos 20 mensajes enteros (27-oct, antes 30)', (int)($cfg['comercial']['historial'] ?? 0) === 20);
caso('el descuento y "pagar antes?" se pueden pedir por clave', in_array('descuento', wabot_comercial_info_claves($cfg), true) && in_array('pago_antes_demo', wabot_comercial_info_claves($cfg), true));
caso('el esquema exige todos los campos (con la segunda web, 10-oct)', (wabot_comercial_esquema($cfg)['schema']['required'] ?? []) === ['accion', 'solucion', 'segunda_solucion', 'modalidad_clases', 'intencion', 'pago_unico', 'internacional', 'mensajes', 'info_claves', 'motivo', 'ficha']);

echo "— 2. La secuencia de la cotización: tres mensajes —\n";
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online para que vendas las zapatillas directo desde la web, sin estar pendiente de cada consulta.'],
        'ficha' => ['rubro' => 'tu local de zapatillas', 'que_vende' => 'zapatillas']])]);
$r = turno('Hola! Vendo zapatillas', $c, $cfg);
caso('«Vendo zapatillas» → tres mensajes separados', count($r) === 3, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('1: la propuesta breve del modelo, con el saludo devuelto (el nombre del perfil no se usa)', ($r[0] ?? '') === 'Hola! Perfecto, te podemos armar una tienda online para que vendas las zapatillas directo desde la web, sin estar pendiente de cada consulta', $r[0] ?? '');
caso('2: los planes con panel, anual primero, $190.000 / $30.000', ($r[1] ?? '') === planes('panel', '$190.000', '$30.000'), $r[1] ?? '');
caso('3: la oferta de la demo, tal cual, sin coletilla', ($r[2] ?? '') === OFERTA, $r[2] ?? '');
caso('una sola llamada al modelo', count(pedidos()) === 1);
caso('queda cotizada: precio congelado, tipo tienda, oferta abierta', !empty($c['precio_dado']) && ($c['tipo'] ?? '') === 'ecommerce' && ($c['comercial_cotizacion']['anual'] ?? '') === '$190.000'
    && ($c['precio_cotizado'] ?? '') === '$190.000' && ($c['mensualidad_cotizada'] ?? '') === '$30.000' && !empty($c['comercial_oferta_ts']) && ($c['fase'] ?? '') === 'prediseno', json_encode(array_intersect_key($c, array_flip(['precio_dado', 'tipo', 'comercial_cotizacion', 'fase']))));
caso('la ficha guarda lo que entendió', wabot_ficha($c)['rubro'] === 'tu local de zapatillas' && ($c['comercial_solucion'] ?? '') === 'tienda');
caso('y nada queda pendiente para Pablo', empty($c['handoff_pendiente']) && empty($c['control_manual']));
$ctx = (string)(pedidos()[0]['input'][0]['content'] ?? '');
caso('el contexto le dice que todavía no había precio ni oferta', strpos($ctx, 'Todavía no le pasamos el precio') !== false && strpos($ctx, 'Todavía no le ofrecimos la demo') !== false);
caso('el mensaje nuevo va entero en el contexto', strpos($ctx, 'Hola! Vendo zapatillas') !== false);

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Perfecto, te podemos armar un catálogo con tus suplementos para que armen el pedido y te llegue por WhatsApp.'], 'ficha' => ['que_vende' => 'suplementos']])]);
$r = turno('Vendo suplementos, solo quiero mostrarlos y que me pidan por WhatsApp', $c, $cfg);
caso('catálogo sin cobro → plan con panel (tienda), no la informativa barata', ($r[1] ?? '') === planes('panel', '$190.000', '$30.000') && ($c['tipo'] ?? '') === 'ecommerce' && ($c['comercial_solucion'] ?? '') === 'catalogo', $r[1] ?? '');

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Buenísimo, te podemos armar una página con tu información y el contacto directo por WhatsApp.'], 'ficha' => ['rubro' => 'tu consultorio de psicología']])]);
$r = turno('Soy psicóloga, solo quiero información y contacto', $c, $cfg);
caso('informativa → $140.000 / $20.000 con el bloque informativo, sin panel', ($r[1] ?? '') === planes('informativa', '$140.000', '$20.000') && ($c['tipo'] ?? '') === 'landing', $r[1] ?? '');

foreach (['reservas' => 'landing', 'cursos' => 'elearning', 'inmobiliaria' => 'inmobiliaria'] as $sol => $tipo) {
    $c = cv();
    oa([dc(['accion' => 'cotizar', 'solucion' => $sol, 'mensajes' => ['Perfecto, te la podemos armar.'], 'ficha' => ['rubro' => 'tu negocio de ' . $sol]])]);
    $r = turno('Tengo un negocio de ' . $sol . ' y quiero una web', $c, $cfg);
    caso("$sol → plan con panel ($190.000 / $30.000), tipo $tipo", ($r[1] ?? '') === planes('panel', '$190.000', '$30.000') && ($c['tipo'] ?? '') === $tipo, json_encode($r, JSON_UNESCAPED_UNICODE));
}
$c = cv();
// La inscripción no la pidió ("que me escriban"): una corrección (16-oct), y el plan sigue con panel.
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'modalidad_clases' => 'presencial', 'mensajes' => ['Perfecto, te podemos armar una web para mostrar tus cursos de maquillaje y que te escriban directo'], 'ficha' => ['que_vende' => 'cursos de maquillaje presenciales']])]);
$r = turno('Dicto cursos de maquillaje presenciales, para mostrarlos y que me escriban', $c, $cfg);
caso('cursos presenciales solo para mostrar → informativa sin panel', ($r[1] ?? '') === planes('info', '$140.000', '$20.000') && count(pedidos()) === 1 && ($c['comercial_solucion'] ?? '') === 'informativa', $r[1] ?? '');

echo "— 3. La propuesta: adaptada por el modelo, con red —\n";
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos la tienda por $30.000 por mes.'], 'ficha' => ['que_vende' => 'ropa']]),
    dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online para que vendas tu ropa directo desde la web.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa', $c, $cfg);
caso('una propuesta con un monto se corrige una vez (y el "Perfecto," de Pablo se conserva)', count(pedidos()) === 2 && ($r[0] ?? '') === 'Perfecto, te podemos armar una tienda online para que vendas tu ropa directo desde la web', json_encode($r, JSON_UNESCAPED_UNICODE));
caso('la corrección le dice por qué', strpos((string)(pedidos()[1]['input'][2]['content'] ?? ''), 'nombra un monto') !== false);
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos la tienda integrada con Mercado Libre.'], 'ficha' => ['que_vende' => 'ropa']]),
    dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te la armamos con facturación electrónica incluida.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa', $c, $cfg);
// 10-nov: ya no se tira el turno entero (el cliente quedaba sin respuesta, hasta pidiendo el precio): se descarta el texto del modelo y sale lo fijo aprobado.
caso('si insiste con una función no aprobada, su texto se descarta y sale lo fijo aprobado (nunca improvisa)', count($r) >= 2
    && !str_contains(implode(' ', $r), 'facturación electrónica') && !str_contains(implode(' ', $r), 'Mercado Libre')
    && str_contains((string)$r[0], (string)$cfg['comercial']['propuesta_fija']['tienda']) && !empty($c['precio_dado'])
    && in_array('sin_texto', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => [], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa', $c, $cfg);
caso('sin propuesta del modelo sale la fija de la solución', ($r[0] ?? '') === 'Hola Marta! ' . $cfg['comercial']['propuesta_fija']['tienda'] || ($r[0] ?? '') === $cfg['comercial']['propuesta_fija']['tienda'], $r[0] ?? '');
foreach (['Sale $25.000.' => 'nombra un monto', 'Te lo conectamos con Mercado Libre.' => 'nombra una función o condición que no corresponde',
          'Podés pagar en cuotas sin interés.' => 'ofrece una condición comercial', 'Te escribe Pablo.' => 'nombra a alguien del equipo',
          'La demo es gratis.' => 'ofrece una condición comercial'] as $m => $motivo) {
    caso("red: «{$m}» ($motivo)", wabot_comercial_mensaje_problema($m) === $motivo, (string)wabot_comercial_mensaje_problema($m));
}
caso('una propuesta normal pasa', wabot_comercial_mensaje_problema('Perfecto, te podemos armar una tienda online para que vendas directo desde la web, incluso sin estar pendiente del celular 24/7.') === null);
// 10-oct, Charlie: "Vendo por mercado libre y necesito tener un canal de venta alternativo" quedaba sin respuesta.
caso('red: nombrar Mercado Libre como el canal donde ya vende pasa; ofrecer conectarlo, no',
    wabot_comercial_mensaje_problema('Buenísimo. Podemos armarte una tienda online propia, como otro canal de venta además de Mercado Libre') === null
    && wabot_comercial_mensaje_problema('Te sincronizamos el stock con Mercado Libre') !== null
    && wabot_comercial_mensaje_problema('Mercado Libre se puede vincular con la tienda') !== null);
caso('ficha: vender por Mercado Libre no es pedir la conexión; conectarla o traer las publicaciones, sí',
    wabot_ficha_senales_de('Vendo por mercado libre y necesito tener un canal de venta alternativo') === []
    && wabot_ficha_senales_de('Tengo todo publicado en Mercado Libre y quiero mi propia web') === []
    && in_array('mercadolibre', wabot_ficha_senales_de('Se puede sincronizar el stock con mercado libre?'), true)
    && wabot_ficha_senales_de('Quiero que la web tome mis publicaciones de Mercado Libre') === ['mercadolibre']);
$c = cv('5491100009007TEST');
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Buenísimo. Podemos armarte una tienda online propia, como otro canal de venta además de Mercado Libre'],
        'ficha' => ['rubro' => 'tu negocio', 'que_vende' => 'productos que vende por Mercado Libre']])]);
$r = turno('Vendo  por mercado libre y necesito tener un canal de venta alternativo', $c, $cfg);
caso('el caso de Charlie: vende por Mercado Libre y quiere otro canal → se cotiza la tienda (propuesta, planes y oferta)',
    count($r) === 3 && mb_stripos($r[0], 'además de Mercado Libre') !== false && ($r[1] ?? '') === planes('panel', '$190.000', '$30.000') && ($r[2] ?? '') === OFERTA,
    json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 4. Sin negocio no hay precio —\n";
$c = cv();
oa([dc(['accion' => 'responder', 'info_claves' => ['precio_sin_rubro']])]);
$r = turno('Hola, cuánto sale?', $c, $cfg);
caso('«cuánto sale?» sin datos → explica que varía y pregunta, sin montos', count($r) === 1 && strpos($r[0], '$') === false && stripos($r[0], 'a qué te dedicás') !== false && empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['Depende de lo que necesites.']])]);
$r = turno('Cuánto cuesta una página?', $c, $cfg);
caso('si el modelo no pidió la oficial, la red la pone igual (y saca lo demás)', count($r) === 1 && stripos($r[0], 'a qué te dedicás') !== false && stripos($r[0], 'Depende') === false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos una tienda.']])]);
$r = turno('Quiero una tienda online', $c, $cfg);
caso('cotizar sin saber qué vende se frena: se pregunta', empty($c['precio_dado']) && count($r) === 1 && strpos($r[0], '?') !== false && !empty($c['rubro_preguntado']), json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos una tienda.']])]);
$r = turno('Es para vender', $c, $cfg);
caso('y no se pregunta dos veces: sin negocio y ya preguntado, silencio para Pablo', $r === [] && !empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'responder', 'info_claves' => ['pago']])]);
$r = turno('Cómo se paga?', $c, $cfg);
caso('antes del precio no sale ninguna respuesta oficial con montos', !array_filter($r, fn($m) => strpos($m, '$') !== false), json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 5. Aceptación de la demo y formulario —\n";
$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Dale, a ver cómo quedaría', $c, $cfg);
caso('«Dale, a ver cómo quedaría» → el formulario, una sola vez', count($r) === 1 && con_form($r) && str_starts_with($r[0], 'Para hacer la demo, solo tendrías que llenar este formulario'), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('queda en pausa por formulario (sin control manual, sin bloquear el recordatorio)', !empty($c['link_form_enviado']) && ($c['comercial_pausa'] ?? '') === 'formulario' && empty($c['control_manual']) && empty($c['seguimiento_bloqueado']) && !empty($c['form_link_mandado_ts']));
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['plazos']])]);
$r = turno('Y cuánto tarda?', $c, $cfg);
caso('después del formulario (sin completar), una duda habitual se contesta (22-oct)', $r === [$cfg['info']['plazos']] && count(pedidos()) === 1
    && ($c['comercial_pausa'] ?? '') === 'formulario' && empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('el modelo sabe que el formulario ya salió', strpos((string)(pedidos()[0]['input'][0]['content'] ?? ''), 'YA LE MANDAMOS EL FORMULARIO') !== false);
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Dale', $c, $cfg);
caso('un segundo sí no manda el formulario de nuevo', $r === [] && ($c['comercial_pausa'] ?? '') === 'formulario', json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Gracias! Lo usamos para armar la demo']])]);
$r = turno('[foto] Te paso el logo', $c, $cfg);
caso('material después del formulario → se agradece', $r === ['Gracias! Lo usamos para armar la demo'], json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'No le abre el link del formulario'])]);
$r = turno('No me abre el link', $c, $cfg);
caso('"no me abre el link" → se le reenvía el mismo link sin pasar por el modelo, queda para Pablo y el recordatorio espera (26-oct)', count($r) === 1 && con_form($r)
    && count(pedidos()) === 0 && !empty($c['handoff_pendiente']) && (int)($c['form_duda_pablo_ts'] ?? 0) > 0
    && ($c['comercial_pausa'] ?? '') === 'formulario' && empty($c['control_manual']) && empty($c['seguimiento_bloqueado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$cP = $c;
wabot_conv_transcript($cP, 'humano', 'Hola! Probá de nuevo ahora');
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Ahí lo abrí, una pregunta más: cuánto tarda?', $cP, $cfg);
caso('si Pablo ya escribió después del formulario, el bot no se mete', $r === [] && count(pedidos()) === 0);
$cC = $c; $cC['form_completado_ts'] = time();
$GLOBALS['WABOT_TEST_BOT_HASTA_DEMO'] = false;
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Ya lo completé, cuánto tarda?', $cC, $cfg);
caso('con «Seguir hasta la demo» apagado, con el formulario completo el bot sigue callado (10-oct)', $r === [] && count(pedidos()) === 0);
$GLOBALS['WABOT_TEST_BOT_HASTA_DEMO'] = true;
// 11-nov: con los datos recibidos el bot sigue hasta la demo.
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['plazos']])]);
$cH = $cC;
$r = turno('Ya lo completé, cuánto tarda?', $cH, $cfg);
caso('con el formulario completo y «Seguir hasta la demo» prendido, contesta lo simple (11-nov)', $r === [$cfg['info']['plazos']] && count(pedidos()) === 1
    && empty($cH['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('el modelo sabe que ya tenemos los datos y que el material se acusa', strpos((string)(pedidos()[0]['input'][0]['content'] ?? ''), 'Ya tenemos los datos de la demo') !== false
    && strpos((string)(pedidos()[0]['input'][0]['content'] ?? ''), 'Lo sumamos a la demo') !== false);
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$cH = $cC; $cH['handoff_pendiente'] = false; wabot_conv_transcript($cH, 'bot', 'Te la mandamos hoy a la tarde');
$r = turno('Muchas gracias!', $cH, $cfg);
caso('un «gracias» esperando la demo no gasta el modelo ni queda para Pablo', $r === [] && count(pedidos()) === 0 && empty($cH['handoff_pendiente'])
    && ($cH['comercial_ultimo']['accion'] ?? '') === 'esperar');
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$cH = $cC; $cH['handoff_pendiente'] = false; wabot_conv_transcript($cH, 'bot', 'Te la mandamos hoy a la tarde');
$r = turno('', $cH, $cfg);
caso('una foto sin texto esperando la demo no gasta el modelo ni queda para Pablo', $r === [] && count(pedidos()) === 0 && empty($cH['handoff_pendiente']));
$cH = $cC; $cH['handoff_pendiente'] = true;
$r = turno('', $cH, $cfg);
caso('si ya había algo para Pablo, la foto no se lo saca', $r === [] && count(pedidos()) === 0 && !empty($cH['handoff_pendiente']));
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Pide una llamada'])]);
$cH = $cC;
$r = turno('Me podés llamar mañana?', $cH, $cfg);
caso('lo que no sabe esperando la demo se lo pasa a Pablo en silencio', $r === [] && !empty($cH['handoff_pendiente']) && empty($cH['control_manual']));
$cH = $cC; $cH['presentado_ts'] = time();
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Cuánto tarda?', $cH, $cfg);
caso('con la demo entregada ya no contesta (sin «Bot después de la demo»)', $r === [] && count(pedidos()) === 0);
$cfgOff = $cfg; $cfgOff['comercial']['post_formulario'] = false;
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Cuánto tarda?', $c, $cfgOff);
caso('con comercial.post_formulario = false vuelve el silencio de antes', $r === [] && count(pedidos()) === 0);

$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Qué necesitás para hacerla?', $c, $cfg);
caso('«Qué necesitás para hacerla?» → formulario', con_form($r) && count($r) === 1, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta', 'info_claves' => ['demo_gratis']])]);
$r = turno('Dale, pero tengo que pagar algo antes?', $c, $cfg);
caso('acepta con una duda habitual → la respuesta oficial y el formulario en el mismo turno', count($r) === 2 && stripos($r[0], 'No tiene costo') !== false && con_form([$r[1]]), json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'ninguna', 'mensajes' => ['Contame un poco más.']])]);
$r = turno('Dale', $c, $cfg);
caso('un «Dale» pelado justo después de la oferta, aunque el modelo dude, se lleva el formulario (red del sí claro)', con_form($r) && count($r) === 1, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'posterga', 'mensajes' => ['Dale, sin apuro. Cuando lo charles me avisás y seguimos.']])]);
$r = turno('Me interesa, pero lo hablo con mi socio y te aviso', $c, $cfg);
caso('postergar no manda el formulario', !con_form($r) && count($r) === 1 && empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));

// Marcela (1-nov): pidió tiempo, el bot dijo "Armalo con calma" y el "👍 si" que siguió salió como sí a la demo.
$marcela = function ($acuse, array $decision) use ($cfg) {
    $c = cv_cotizada();
    oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'posterga', 'mensajes' => ['Sí, perfecto! Armalo con calma y cuando lo tengas me escribís 😊']])]);
    turno('Dejame q arme nombre texto y lo q mas o menos quiero poner y te contesto entre lunes y martes. Te parece bien?', $c, $cfg);
    oa([dc($decision)]);
    $r = turno($acuse, $c, $cfg);
    return [$r, $c];
};
[$r, $c] = $marcela('👍 si', ['accion' => 'esperar', 'solucion' => 'tienda']);
caso('«👍 si» después de «te contesto entre lunes y martes» no es sí a la demo: la red del sí claro no manda el formulario',
    $r === [] && !con_form($r) && empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));
[$r, $c] = $marcela('👍 si', ['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta']);
caso('aunque el modelo lo lea como aceptación, después de postergar un acuse espera (sin formulario)',
    $r === [] && empty($c['link_form_enviado']) && in_array('acuse_tras_postergar', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode([$r, $c['comercial_ultimo']['ajustes'] ?? null], JSON_UNESCAPED_UNICODE));
[$r, $c] = $marcela('Ok', ['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta']);
caso('lo mismo con un «Ok»', $r === [] && empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));
[$r, $c] = $marcela('Ya lo tengo, dale armemos la demo', ['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta']);
caso('si vuelve y la pide con todas las letras, el formulario sale', con_form($r) && !empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));
// Si después de postergar se le vuelve a ofrecer la demo, el sí a esa oferta nueva vale.
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'posterga', 'mensajes' => ['Dale, sin apuro.']])]);
turno('Lo pienso y te aviso', $c, $cfg);
wabot_conv_transcript($c, 'bot', 'Te consulto, querés que te armemos la demo así ves cómo quedaría?');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'ninguna', 'mensajes' => ['Contame un poco más.']])]);
$r = turno('Dale', $c, $cfg);
caso('postergó, se le volvió a ofrecer la demo y dijo «Dale»: ahí sí sale el formulario', con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));
foreach (['Dejame q arme nombre texto y lo q mas o menos quiero poner y te contesto entre lunes y martes. Te parece bien?',
          'Déjame que lo analizamos con los otros profes y te confirmo', 'Si me gustaría pero ahora no tengo plata bueno gracias sería cuando me decida',
          'Lo pienso y te aviso'] as $t) {
    caso("«{$t}» pide tiempo", wabot_comercial_texto_posterga($t));
}
foreach (['Ok.. yo estoy en el sur del pais. Es todo x la web?', 'El primer pago, es en 1cuota?', 'No sé nada de tecnología', 'Te digo que vendo lanas', 'Si'] as $t) {
    caso("«{$t}» no pide tiempo", !wabot_comercial_texto_posterga($t));
}

$c = cv();
oa([dc(['accion' => 'formulario', 'solucion' => 'sin_definir', 'intencion' => 'acepta'])]);
$r = turno('Sí', $c, $cfg);
caso('un «sí» sin oferta previa nunca manda el formulario', !con_form($r) && empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta', 'ficha' => ['que_vende' => 'velas']])]);
$r = turno('Sí, quiero la demo, vendo velas', $c, $cfg);
caso('pide la demo sin precio todavía → se cotiza (la oferta sale con el precio)', count($r) === 3 && ($r[2] ?? '') === OFERTA && !con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['ejemplos']])]);
$r = turno('Solo quiero ver ejemplos de trabajos', $c, $cfg);
caso('ver ejemplos no es aceptar la demo', !con_form($r) && count($r) === 1 && stripos($r[0], 'portfolio') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 6. Casos para Pablo: silencio con motivo —\n";
$c = cv();
oa([dc(['accion' => 'humano', 'solucion' => 'crm', 'motivo' => 'Pide un CRM para su equipo de ventas'])]);
$r = turno('Necesito un CRM para gestionar a mis vendedores y el seguimiento de clientes', $c, $cfg);
caso('CRM → silencio con el motivo para Pablo, sin precio y SIN tomar el control (1-nov: "solo calla en esa")', $r === [] && empty($c['precio_dado']) && ($c['comercial_pausa'] ?? '') === 'humano'
    && ($c['comercial_motivo'] ?? '') === 'Pide un CRM para su equipo de ventas' && empty($c['control_manual']) && !empty($c['handoff_pendiente']) && !empty($c['seguimiento_bloqueado']), json_encode($c['comercial_ultimo'] ?? []));
caso('mientras no escriba de nuevo, el estado sigue siendo «humano» (el panel lo muestra pendiente)', wabot_comercial_estado($c) === 'humano' && wabot_comercial_elegible($c, $cfg, 'auto')[0] === false);
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos una tienda.']])]);
$r = turno('Y si fuera una tienda cuánto sale?', $c, $cfg);
caso('si el cliente vuelve a escribir y Pablo no contestó, el flujo sigue: la pausa se levanta y cotiza', count(pedidos()) === 1 && $r !== [] && empty($c['comercial_pausa']) && empty($c['seguimiento_bloqueado']), json_encode([$r, $c['comercial_pausa'] ?? null]));
$c2 = cv('5491100009006TEST');
oa([dc(['accion' => 'humano', 'solucion' => 'crm', 'motivo' => 'Pide un CRM'])]);
turno('Necesito un CRM', $c2, $cfg);
wabot_conv_transcript($c2, 'humano', 'Hola, te cuento yo: un CRM no hacemos');
wabot_conv_tomar_control($c2);
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te armamos una tienda.']])]);
$r = turno('Y una tienda?', $c2, $cfg);
caso('si Pablo le contestó (su eco toma el control), el bot sigue callado como siempre', $r === [] && count(pedidos()) === 0 && !empty($c2['control_manual']));
wabot_conv_encender_manual($c2);
caso('"Encender bot" la devuelve limpia', empty($c2['comercial_pausa']) && empty($c2['control_manual']) && empty($c2['seguimiento_bloqueado']));

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'crm', 'mensajes' => ['Te armamos el sistema.']])]);
$r = turno('Quiero un sistema para gestionar el stock del depósito', $c, $cfg);
caso('cotizar con solución crm lo corrige la red: humano', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano');

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online con tus productos y el stock desde el panel.'], 'ficha' => ['que_vende' => 'bazar']])]);
$r = turno('Vendo bazar y quiero manejar el stock y los pedidos de mi tienda', $c, $cfg);
caso('stock y pedidos del panel estándar no se derivan por el vocabulario', count($r) === 3 && !empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada();
$c['ficha']['senales'] = ['mercadolibre'];
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Dale, y que se sincronice con Mercado Libre', $c, $cfg);
caso('una conexión no aprobada frena el formulario aunque acepte la demo', $r === [] && empty($c['link_form_enviado']) && ($c['comercial_pausa'] ?? '') === 'humano' && stripos((string)$c['comercial_motivo'], 'Mercado Libre') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

// Pablo, 10-nov: el portal de noticias se cotiza con el plan con panel; la señal de la ficha ya no lo frena.
$c = cv();
$c['ficha']['senales'] = ['portal'];
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa_panel', 'mensajes' => ['Buenísimo. Podemos armarte un portal de noticias para que publiques tus notas desde el panel.'], 'ficha' => ['rubro' => 'tu portal de noticias']])]);
$r = turno('Queremos armar un portal de noticias', $c, $cfg);
caso('un portal de noticias se cotiza con el plan con panel, no va a Pablo', count($r) === 3 && !empty($c['precio_dado']) && ($c['comercial_pausa'] ?? '') !== 'humano'
    && strpos(implode(' ', $r), '$30.000') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

// Dos webs (Pablo, 10-oct): juntas con $10.000 menos por mes y $50.000 menos por año sobre la suma.
foreach ([['informativa', 'informativa', '$230.000', '$30.000'], ['informativa', 'tienda', '$280.000', '$40.000'], ['tienda', 'reservas', '$330.000', '$50.000'],
          ['cursos', 'informativa_panel', '$330.000', '$50.000']] as [$a, $b, $anual, $mensual]) {
    $m = wabot_comercial_dos_webs_montos($a, $b, $cfg);
    caso("dos webs $a + $b → $anual anual y $mensual mensual por las dos", ($m['anual'] ?? '') === $anual && ($m['mensual'] ?? '') === $mensual, json_encode($m));
}
caso('dos webs con un CRM o sin solución no se cotizan', wabot_comercial_dos_webs_montos('tienda', 'crm', $cfg) === null && wabot_comercial_dos_webs_montos('tienda', 'sin_definir', $cfg) === null);
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'segunda_solucion' => 'tienda',
        'mensajes' => ['Buenísimo. Podemos armarte una web para la agencia de viajes y una tienda online para la pañalera'],
        'ficha' => ['rubro' => 'tu agencia de viajes y la pañalera']])]);
$r = turno('Necesito dos webs, una para mi agencia de viajes y otra para la pañalera de mi hija', $c, $cfg);
caso('pide dos webs de entrada → propuesta, el precio de las dos con descuento y la oferta (antes iba a Pablo)',
    count($r) === 3 && mb_stripos($r[0], 'agencia de viajes') !== false
    && strpos($r[1], 'Por las dos webs (web informativa y tienda online)') === 0 && strpos($r[1], '$280.000 por las dos (en vez de $330.000)') !== false
    && strpos($r[1], '$40.000 por mes por las dos (en vez de $50.000)') !== false && $r[2] === OFERTA
    && ($c['comercial_dos_webs']['mensual'] ?? '') === '$40.000' && ($c['comercial_cotizacion']['plan'] ?? '') === 'informativa' && !empty($c['comercial_oferta_ts']),
    json_encode($r, JSON_UNESCAPED_UNICODE));
caso('y después el modelo sabe que ya se le pasó el precio de las dos', strpos(wabot_comercial_contexto('y cuánto tardan?', $c, $cfg), 'YA LE PASAMOS EL PRECIO DE LAS DOS WEBS') !== false);
// 10-oct 01:00, en vivo: "Si dale, y me gustaría otra web para venta de productos" → el bot se calló.
$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'segunda_solucion' => 'tienda', 'intencion' => 'acepta', 'mensajes' => ['Buenísimo, la otra tienda también te la armamos']])]);
$r = turno('Si dale, y me gustaría otra web para venta de productos', $c, $cfg);
caso('acepta la demo y pide otra web en el mismo mensaje → el precio de las dos y el formulario (no se calla)',
    count($r) === 3 && strpos($r[1], 'Por las dos webs (las dos son tienda online)') === 0 && strpos($r[1], '$50.000 por mes por las dos') !== false
    && con_form([$r[2]]) && !empty($c['link_form_enviado']) && ($c['comercial_dos_webs']['anual'] ?? '') === '$330.000', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'segunda_solucion' => 'crm'])]);
$r = turno('Y aparte quiero un sistema para manejar los clientes', $c, $cfg);
caso('la otra es un sistema de gestión → para Pablo, con el motivo', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano' && stripos((string)$c['comercial_motivo'], 'sistema de gestión') !== false);

$c = cv_cotizada();
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'No puede abrir el formulario'])]);
$c['link_form_enviado'] = true; $c['comercial_pausa'] = 'formulario';
$r = turno('No me abre el link del formulario', $c, $cfg);
caso('problemas con el formulario → se reenvía el link y queda pendiente para Pablo', count($r) === 1 && con_form($r) && !empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 7. Descuento, pago único, cotización previa —\n";
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => []])]);
$r = turno('Me hacés descuento?', $c, $cfg);
caso('«Me hacés descuento?» → el texto aprobado, sin derivar', count($r) === 1 && $r[0] === $cfg['descuento'] && empty($c['comercial_pausa']) && empty($c['control_manual']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['cupones']])]);
$r = turno('Puedo hacer cupones de descuento para mis clientes?', $c, $cfg);
caso('los cupones de descuento de SU tienda no se confunden con pedir rebaja', count($r) === 1 && stripos($r[0], 'cupones') !== false && $r[0] !== $cfg['descuento'], json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'pago_unico' => true, 'mensajes' => ['Perfecto, te podemos armar una web con tus servicios y el contacto directo.'], 'ficha' => ['rubro' => 'tu estudio contable']])]);
$r = turno('Soy contador. No quiero suscripción, quiero comprar la web', $c, $cfg);
caso('«quiero comprarla» → el bloque con el pago único ($240.000) primero, sin repetirlo abajo', ($r[1] ?? '') === planes('informativa', '$140.000', '$20.000') && !empty($c['quiere_web_propia']), $r[1] ?? '');
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa', $c, $cfg);
caso('sin pedirlo, el pago único no se ofrece', strpos(implode(' ', $r), 'pago único') === false);
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Dale, entonces lo armamos como catálogo y los pedidos te llegan por WhatsApp.']])]);
$r = turno('Solo quiero mostrar los productos y que me pidan por WhatsApp', $c, $cfg);
caso('aclara la solución con el mismo plan: no se repiten los planes, sale solo la aclaración (simulación del 9-oct)',
    $r === ['Dale, entonces lo armamos como catálogo y los pedidos te llegan por WhatsApp'] && ($c['comercial_solucion'] ?? '') === 'catalogo', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda', ['quiere_web_propia' => true]);
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting']])]);
$r = turno('Y el hosting quién lo paga?', $c, $cfg);
caso('hosting del pago único → incluido el primer año; a su nombre, aparte (Pablo, 9-oct)', count($r) === 1 && $r[0] === $cfg['info']['hosting_pago_unico'] && empty($c['comercial_pausa']), json_encode($r, JSON_UNESCAPED_UNICODE));

// Pablo cotizó a mano en la charla (los planes del 7-oct, hoy más baratos que la lista): se mantienen.
$c = cv('5491100009003TEST');
wabot_conv_transcript($c, 'cliente', 'Vendo zapatillas');
wabot_conv_transcript($c, 'humano', 'Perfecto, te podemos armar una tienda online para que vendas directamente desde la web');
wabot_conv_transcript($c, 'humano', "Podés elegir entre dos planes:\n\n• Plan mensual: \$30.000 por mes\n• Plan anual: \$220.000 por año\n\nAmbos incluyen todo:\n✓ Desarrollo completo de la web");
wabot_conv_transcript($c, 'humano', OFERTA);
$cot = wabot_comercial_cotizacion($c, $cfg);
caso('la cotización que pegó Pablo se lee de la charla: $220.000 / $30.000, plan con panel', $cot && $cot['origen'] === 'chat' && $cot['anual'] === '$220.000' && $cot['mensual'] === '$30.000' && $cot['plan'] === 'panel', json_encode($cot));
caso('y la oferta de Pablo cuenta como hecha', wabot_comercial_oferta_hecha($c, $cfg) && wabot_comercial_ultimo_es_oferta($c, $cfg));
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te lo repito.']])]);
$r = turno('Perdón, cuánto era el precio?', $c, $cfg);
caso('pide el precio de nuevo → solo los planes, con los montos de antes ($220.000, no los $240.000 de lista), sin volver a ofrecer la demo',
    count($r) === 1 && str_contains($r[0], '$220.000') && str_contains($r[0], '$30.000') && substr_count($r[0], '$') === 2, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('el contexto le avisó que ya tenía precio', strpos((string)(pedidos()[0]['input'][0]['content'] ?? ''), 'YA LE PASAMOS EL PRECIO') !== false);
$c = cv('5491100009004TEST');
wabot_conv_transcript($c, 'cliente', 'Hola, soy abogado');
wabot_conv_transcript($c, 'humano', "Podés elegir entre dos planes:\n\n1) Plan anual: \$190.000 \n2) Plan mensual: \$30.000 \n\nAmbos incluyen todo:");
$cot = wabot_comercial_cotizacion($c, $cfg);
caso('el formato con 1) y 2) también se lee', $cot && $cot['anual'] === '$190.000' && $cot['mensual'] === '$30.000', json_encode($cot));
$m = wabot_comercial_montos_de_texto('Entiendo, si querés comprar la web en su totalidad, es un pago único de $330.000 .');
caso('el pago único dicho a mano también', $m['unico'] === '$330.000' && $m['anual'] === '', json_encode($m));

// Cotizada por el motor de antes, por encima y por debajo de la lista: se respeta lo congelado (9-oct).
foreach (['$180.000' => 'por encima', '$120.000' => 'por debajo'] as $congelado => $como) {
    $c = cv('5491100009005TEST', ['tipo' => 'landing', 'precio_dado' => true, 'precio_cotizado' => $congelado, 'mensualidad_cotizada' => '$20.000',
        'precio_unico_cotizado' => '$220.000', 'sena_cotizada' => '$60.000', 'precio_modelo' => 'anual', 'precio_cotizado_ts' => time() - 86400, 'fase' => 'prediseno', 'oferta_diseno_ts' => time() - 86400]);
    $v = wabot_precio_vigente($c, $cfg);
    caso("congelado $como de la lista ($congelado) se mantiene en wabot_precio_vigente", $v['precio'] === $congelado, $v['precio']);
    oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['De nuevo.']])]);
    $r = turno('cuánto era?', $c, $cfg);
    caso("y en los planes que se repiten", ($r[0] ?? '') === planes('informativa', $congelado, '$20.000', '$220.000'), $r[0] ?? '');
}
$cfgLista = $cfg; $cfgLista['cotizacion_conservar'] = false;
$c = cv('5491100009006TEST', ['tipo' => 'landing', 'precio_dado' => true, 'precio_cotizado' => '$180.000', 'precio_modelo' => 'anual']);
caso('con el ajuste apagado vuelve la regla vieja (vale la lista si es más baja)', wabot_precio_vigente($c, $cfgLista)['precio'] === '$140.000');
caso('wabot_monto_congelado: el congelado si existe, si no la lista', wabot_monto_congelado('$180.000', '$160.000') === '$180.000' && wabot_monto_congelado('', '$160.000') === '$160.000' && wabot_monto_congelado('$0', '$160.000') === '$160.000');

echo "— 8. Rechazo, acuses, fallas —\n";
$c = cv_cotizada();
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda', 'intencion' => 'rechaza'])]);
$r = turno('No, no me interesa, gracias', $c, $cfg);
caso('rechazo → silencio, sin recordatorios para avanzar', $r === [] && ($c['comercial_pausa'] ?? '') === 'rechazo' && ($c['cierre'] ?? '') === 'rechazo' && !empty($c['seguimiento_bloqueado']) && empty($c['handoff_pendiente']));
$c = cv_cotizada();
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Ok, gracias', $c, $cfg);
caso('un acuse → nada, y nada pendiente', $r === [] && empty($c['handoff_pendiente']) && empty($c['comercial_pausa']));
$c = cv();
oa([['http' => 500, 'body' => '{"error":{"message":"caido"}}'], ['http' => 500, 'body' => '{}'], ['http' => 500, 'body' => '{}']]);
$r = turno('Vendo ropa', $c, $cfg);
caso('OpenAI caído → silencio y pendiente para Pablo (nunca el motor viejo)', $r === [] && !empty($c['handoff_pendiente']) && empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['Te consulto, a qué te dedicás?']])]);
$r = turno('Hola, buenas tardes', $c, $cfg);
caso('devuelve el saludo una vez', ($r[0] ?? '') === 'Hola, buenas tardes! Te consulto, a qué te dedicás?', $r[0] ?? '');
oa([dc(['accion' => 'responder', 'mensajes' => ['Te consulto, qué vendés?']])]);
$r = turno('Hola de nuevo', $c, $cfg);
caso('y no lo repite', ($r[0] ?? '') === 'Te consulto, qué vendés?', $r[0] ?? '');

echo "— 9. La bienvenida, el proveedor y el que no viene a comprar —\n";
$GLOBALS['TC_DICE_RUBRO'] = false;
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['esto no sale']])]);
$r = turno('Hola, quiero info', $c, $cfg);
caso('el primer mensaje sin rubro recibe la bienvenida fija (sin modelo)', $r === [trim((string)$cfg['bienvenida'])] && count(pedidos()) === 0 && !empty($c['bienvenida_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
$GLOBALS['TC_DICE_RUBRO'] = true;
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Buenísimo, te podemos armar una página para tu verdulería con toda la info y el contacto.'], 'ficha' => ['rubro' => 'tu verdulería']])]);
$r = turno('Tengo una verdulería', $c, $cfg);
caso('después de la bienvenida sigue el flujo', count($r) === 3 && !empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv('5491100009007TEST', ['canal' => 'instagram', 'conversation_key' => 'ig5491100009007TEST']);
oa([dc(['accion' => 'responder', 'mensajes' => ['Te consulto, a qué te dedicás?']])]);
$GLOBALS['TC_DICE_RUBRO'] = false;
$r = turno('Hola', $c, $cfg);
caso('en Instagram no hay bienvenida: contesta el flujo', $r === ['Hola! Te consulto, a qué te dedicás?'], json_encode($r, JSON_UNESCAPED_UNICODE));
// Adriana (3-nov 12:36): vuelve días después con el texto del anuncio, sin haber dicho nunca el rubro.
$c = cv('5491100009011TEST', ['fase' => 'menu']);
wabot_conv_transcript($c, 'cliente', 'Hola. ¿Puedo obtener más información sobre esto?');
wabot_conv_transcript($c, 'bot', trim((string)$cfg['bienvenida']));
foreach ($c['transcript'] as &$fila) $fila['ts'] = time() - 5 * 86400;
unset($fila);
oa([dc(['accion' => 'responder', 'info_claves' => ['proceso']])]);
$r = turno('Hola. Puedo obtener más información?', $c, $cfg);
caso('vuelve días después con el texto del anuncio y sin rubro → otra vez la bienvenida (sin modelo)', $r === [trim((string)$cfg['bienvenida'])] && count(pedidos()) === 0, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv('5491100009012TEST', ['fase' => 'menu']);
wabot_conv_transcript($c, 'cliente', 'Hola');
wabot_conv_transcript($c, 'bot', trim((string)$cfg['bienvenida']));
oa([dc(['accion' => 'responder', 'mensajes' => ['Te consulto, a qué te dedicás?']])]);
$r = turno('Hola, info', $c, $cfg);
caso('recién preguntado (menos de 12 h) → no se repite la bienvenida', $r !== [trim((string)$cfg['bienvenida'])], json_encode($r, JSON_UNESCAPED_UNICODE));
$GLOBALS['TC_DICE_RUBRO'] = true;
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Somos una agencia de marketing digital, hacemos paginas web y redes sociales. Consultanos por nuestros planes: 15000 por mes.', $c, $cfg);
caso('un proveedor con su promo: nada, sin modelo', $r === [] && count(pedidos()) === 0 && ($c['cierre'] ?? '') === 'proveedor');
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Hola, les mando mi CV para sumarme al equipo', $c, $cfg);
caso('el que busca trabajo recibe el texto de siempre y queda para Pablo', $r === [$cfg['mensaje_laboral']] && count(pedidos()) === 0 && !empty($c['handoff_pendiente']));
// Ezequiel (1-nov): el pedido de trabajo venía pegado al texto del anuncio y salió la bienvenida que pide el rubro.
$GLOBALS['TC_DICE_RUBRO'] = false;
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['no']])]);
$r = turno('Hola. Puedo obtener más información?Puedo trabajar remoto con ustedes ?', $c, $cfg);
caso('"Puedo trabajar remoto con ustedes?" en el primer mensaje: el texto laboral, no la bienvenida que pide el rubro',
    $r === [$cfg['mensaje_laboral']] && empty($c['bienvenida_ts']) && ($c['contexto_consulta'] ?? '') === 'laboral' && count(pedidos()) === 0, json_encode($r, JSON_UNESCAPED_UNICODE));
$GLOBALS['TC_DICE_RUBRO'] = true;

echo "— 10. El recordatorio del formulario según el estado —\n";
$cfgRec = $cfg; $cfgRec['form_recordatorio_activo'] = true; $cfgRec['seguimiento_hora_desde'] = 0; $cfgRec['seguimiento_hora_hasta'] = 24;
$hace13h = time() - 13 * 3600;
$base = ['form_link_mandado_ts' => $hace13h, 'ultimo_cliente_ts' => time() - 3 * 3600,
         'transcript' => [['q' => 'cliente', 't' => 'dale', 'ts' => time() - 3 * 3600], ['q' => 'bot', 't' => 'Para hacer la demo… gokywebs.com/form/?c=AB', 'ts' => $hace13h]]];
$c = cv('5491100009008TEST', $base + ['link_form_enviado' => true, 'comercial_pausa' => 'formulario']);
caso('formulario mandado hace 13 h: se respeta el mínimo', !wabot_form_recordatorio_corresponde($c, $cfgRec));
$c = cv('5491100009008TEST', $base + ['link_form_enviado' => true, 'comercial_pausa' => 'humano', 'seguimiento_bloqueado' => true]);
caso('derivada a Pablo por un caso especial → sin recordatorio', !wabot_form_recordatorio_corresponde($c, $cfgRec));
$c = cv('5491100009008TEST', $base + ['comercial_pausa' => 'rechazo', 'cierre' => 'rechazo', 'seguimiento_bloqueado' => true]);
caso('el que rechazó → sin recordatorio', !wabot_form_recordatorio_corresponde($c, $cfgRec));
caso('la oferta aprobada se reconoce para el seguimiento de las 23 h', wabot_texto_es_oferta_entrega(OFERTA) && wabot_texto_es_oferta_entrega('Siempre antes de avanzar, armamos una primera entrega de la web, sin costo, para que puedas verla antes de decidir'));
caso('y un texto cualquiera no', !wabot_texto_es_oferta_entrega('La demo queda disponible 5 días.'));

echo "— 11. El contexto y el estado —\n";
$c = cv();
$largo = str_repeat('necesito que la web tenga turnos online y ', 40) . 'FINAL_DEL_AUDIO';
wabot_conv_transcript($c, 'cliente', $largo);
wabot_conv_transcript($c, 'bot', 'Te consulto, a qué te dedicás?');
wabot_conv_transcript($c, 'cliente', 'Soy dentista');
$ctx = wabot_comercial_contexto('Soy dentista', $c, $cfg);
caso('un audio largo de antes no pierde el final (2500 caracteres por mensaje del cliente)', strpos($ctx, 'FINAL_DEL_AUDIO') !== false);
for ($i = 0; $i < 45; $i++) { wabot_conv_transcript($c, 'cliente', "mensaje $i"); wabot_conv_transcript($c, 'bot', "respuesta nuestra $i"); }
$ctx = wabot_comercial_contexto('otro', $c, $cfg);
caso('lo viejo se resume con los dos lados', strpos($ctx, 'ANTES EN LA CHARLA') !== false && strpos($ctx, 'Gokywebs: respuesta nuestra') !== false);
caso('estado: atención / formulario / humano / rechazo', wabot_comercial_estado(cv()) === 'atencion' && wabot_comercial_estado(cv('x', ['form_link_mandado_ts' => 1])) === 'formulario'
    && wabot_comercial_estado(cv('x', ['comercial_pausa' => 'humano'])) === 'humano' && wabot_comercial_estado(cv('x', ['comercial_pausa' => 'rechazo'])) === 'rechazo');
caso('con el modo sugerencias, el control manual no frena la sugerencia', wabot_comercial_elegible(cv('x', ['control_manual' => true]), $cfg, 'sugerencias')[0] === true
    && wabot_comercial_elegible(cv('x', ['control_manual' => true]), $cfg, 'auto')[0] === false);

echo "— 12. De punta a punta por el webhook —\n";
$src = (string)file_get_contents(__DIR__ . '/webhook.php');
$desde = strpos($src, 'function wabot_conv_identidad_entrante');
$hasta = strpos($src, '/* ── Instagram: otro formato');
eval(substr($src, $desde, $hasta - $desde));
$tel = '5491100009009TEST';
@unlink(wabot_conv_path($tel)); @unlink(wabot_cola_path($tel));
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online para tus zapatillas.'], 'ficha' => ['que_vende' => 'zapatillas']])]);
wabot_procesar_entrante(['channel_user_id' => $tel, 'conversation_key' => $tel, 'id' => uniqid('tc.1'), 'canal' => 'whatsapp', 'texto' => 'Vendo zapatillas', 'nombre' => 'Marta', 'media' => null], $cfg);
$cvd = wabot_conv_load($tel);
caso('el webhook manda los tres mensajes y guarda la charla cotizada', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 3 && !empty($cvd['precio_dado']) && ($cvd['comercial_cotizacion']['anual'] ?? '') === '$190.000'
    && count(array_filter($cvd['transcript'], fn($l) => $l['q'] === 'bot')) === 3, json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
caso('el segundo mensaje enviado es el bloque de planes exacto', ($GLOBALS['WABOT_TEST_ENVIADOS'][1][1] ?? '') === planes('panel', '$190.000', '$30.000'));
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
wabot_procesar_entrante(['channel_user_id' => $tel, 'conversation_key' => $tel, 'id' => uniqid('tc.2'), 'canal' => 'whatsapp', 'texto' => 'Dale, armala', 'nombre' => 'Marta', 'media' => null], $cfg);
$cvd = wabot_conv_load($tel);
caso('el sí manda el formulario y la charla queda en pausa por formulario', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && strpos($GLOBALS['WABOT_TEST_ENVIADOS'][0][1], 'gokywebs.com/form/') !== false
    && ($cvd['comercial_pausa'] ?? '') === 'formulario' && !empty($cvd['form_link_mandado_ts']));
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting']])]);
wabot_procesar_entrante(['channel_user_id' => $tel, 'conversation_key' => $tel, 'id' => uniqid('tc.3'), 'canal' => 'whatsapp', 'texto' => 'Y el hosting va incluido?', 'nombre' => 'Marta', 'media' => null], $cfg);
caso('después del formulario el webhook contesta la duda y la charla sigue en pausa por formulario (22-oct)', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1
    && strpos($GLOBALS['WABOT_TEST_ENVIADOS'][0][1], 'hosting') !== false && (wabot_conv_load($tel)['comercial_pausa'] ?? '') === 'formulario', json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
@unlink(wabot_conv_path($tel)); @unlink(wabot_cola_path($tel));

// En el modo off, nada de esto corre: la charla se atiende como siempre.
$GLOBALS['WABOT_TEST_FLUJO_COMERCIAL'] = 'off';
$GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'] = true;
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['no'], 'ficha' => ['que_vende' => 'ropa']])]);
$GLOBALS['TC_DICE_RUBRO'] = false;
$r = turno('Hola', $c, $cfg);
caso('en off, el primer mensaje recibe la bienvenida de siempre y el flujo no interviene', $r === [trim((string)$cfg['bienvenida'])] && count(pedidos()) === 0);
$GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'] = false;
$GLOBALS['WABOT_TEST_FLUJO_COMERCIAL'] = 'auto';

echo "— 13. Reglas del 9-oct a la noche (Pablo) —\n";
$GLOBALS['TC_DICE_RUBRO'] = true;
caso('anual de lista (4-nov): $140.000 la informativa y $190.000 el resto; mantenimiento del pago único $15.000 para todos',
    $cfg['tipos']['landing']['precio'] === '$140.000' && $cfg['tipos']['ecommerce']['precio'] === '$190.000' && $cfg['tipos']['elearning']['precio'] === '$190.000'
    && $cfg['tipos']['inmobiliaria']['precio'] === '$190.000' && $cfg['tipos']['landing']['mantenimiento'] === '$15.000' && $cfg['tipos']['ecommerce']['mantenimiento'] === '$15.000');
caso('pago único $240.000 / $330.000 (26-oct)', $cfg['tipos']['landing']['precio_unico'] === '$240.000' && $cfg['tipos']['ecommerce']['precio_unico'] === '$330.000');
caso('las páginas de pago del anual son anual140 y anual190 (4-nov)', wabot_planes_paginas()['landing']['anual']['pagina'] === 'anual140' && wabot_planes_paginas()['ecommerce']['anual']['pagina'] === 'anual190');
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa_panel', 'mensajes' => ['Perfecto, te podemos armar una web para tu estudio, con un panel para que cambies vos los textos y las fotos.'], 'ficha' => ['rubro' => 'tu estudio de arquitectura']])]);
$r = turno('Soy arquitecta y quiero una web para mostrar mis obras, y poder cambiar yo misma las fotos', $c, $cfg);
caso('informativa con panel (quiere cambiar ella el contenido) → plan con panel $190.000 / $30.000, tipo landing con panel',
    ($r[1] ?? '') === planes('panel', '$190.000', '$30.000') && ($c['tipo'] ?? '') === 'landing' && !empty($c['landing_con_panel']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('a esa charla sí le corresponde el texto con panel', !wabot_conv_sin_panel($c));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Buenísimo, te podemos armar una página para tu estudio contable.'], 'ficha' => ['rubro' => 'tu estudio contable']])]);
turno('Soy contadora', $c, $cfg);
caso('la informativa de $20.000 queda sin panel', wabot_conv_sin_panel($c) && empty($c['landing_con_panel']));
$incl = wabot_texto_info('que_incluye', $cfg, $c);
caso('"qué incluye" en la informativa no nombra un panel', mb_stripos($incl, 'panel') === false && mb_stripos($incl, 'un cambio por mes') !== false, $incl);
$carga = wabot_texto_info('carga', $cfg, $c);
caso('"lo puedo cambiar yo?" en la informativa: los cambios los hacemos nosotros, con panel va el plan de $30.000', mb_stripos($carga, 'los hacemos nosotros') !== false && strpos($carga, '$30.000') !== false, $carga);
caso('la propuesta de respaldo de la informativa no nombra un panel', mb_stripos($cfg['comercial']['propuesta_fija']['informativa'], 'panel') === false);
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'cursos', 'internacional' => true, 'mensajes' => ['Perfecto, te podemos armar una web para tus cursos, con inscripción y pago online desde cualquier país.'], 'ficha' => ['que_vende' => 'cursos de ayurveda']])]);
$r = turno('Doy cursos de ayurveda online para toda Latinoamérica y necesito cobrar desde otros países', $c, $cfg);
// 26-oct (Pablo): "internacional lo sacamos de opción, eso lo doy yo dado el caso".
caso('cobros internacionales → para Pablo, sin cotizar el plan internacional', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano'
    && empty($c['comercial_cotizacion']) && empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$cot = wabot_comercial_cotizacion(['transcript' => [['q' => 'humano', 't' => "Podés elegir entre dos planes:\n\n1) Plan anual: \$240.000\n2) Plan mensual: \$40.000", 'ts' => time()]]], $cfg);
caso('una cotización internacional pegada a mano se reconoce por el mensual de $40.000', ($cot['plan'] ?? '') === 'internacional', json_encode($cot));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'internacional' => true, 'pago_unico' => true, 'mensajes' => ['Te armamos la tienda.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa a todo el mundo y quiero comprar la web, no suscripción', $c, $cfg);
caso('internacional con pago único (sin precio de lista) → para Pablo', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online con todos tus repuestos.'], 'ficha' => ['que_vende' => 'repuestos']])]);
$r = turno('Vendo repuestos de autos, tengo unos 3000 productos', $c, $cfg);
caso('miles de productos ya no van a Pablo: se cotiza y se avisa que lo digan antes', !empty($c['precio_dado']) && empty($c['comercial_pausa'])
    && strpos(implode(' ', $r), 'miles de productos') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['instagram_sigue', 'muchos_productos'], 'mensajes' => ['Buenas! Te podemos armar una tienda online de ropa.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Hola buenas, quiero pasar mi tienda de Instagram a una web, son unos 400 productos de ropa', $c, $cfg);
// Desde el 2-nov (Mary) las dos oficiales van en un mensaje: cuatro en vez de cinco.
caso('cotizar conserva las respuestas seleccionadas aunque el cliente no escriba signos de pregunta, con un solo saludo',
    count($r) === 4 && strpos($r[0], 'miles de productos') !== false && strpos($r[0], 'Instagram') !== false && str_starts_with($r[0], 'Hola')
    && str_starts_with($r[1], 'Te podemos armar'), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Te podemos armar una tienda.'], 'ficha' => ['que_vende' => 'leches']])]);
turno('Vendo leches maternizadas', $c, $cfg);
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Entonces lo armamos como catálogo con pedido por WhatsApp.']])]);
turno('Solo quiero mostrar y que me pidan por WhatsApp', $c, $cfg);
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Entonces lo armamos como catálogo.']])]);
$r = turno('Si', $c, $cfg);
caso('"Si" después de aclarar la solución, con la oferta abierta → el formulario (simulación 10)', con_form($r) && count($r) === 1, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('envíos: por provincia, con Correo Argentino y Andreani integrados, sin "por zona"', mb_stripos($cfg['info']['envios'], 'provincia') !== false
    && mb_stripos($cfg['info']['envios'], 'Andreani') !== false && mb_stripos($cfg['info']['envios'], 'por zona') === false);
caso('el dominio se transfiere con el primer pago', mb_stripos($cfg['info']['dominio_a_nombre'], 'primer pago') !== false);
caso('el dominio no protege la marca', mb_stripos($cfg['info']['marca'], 'registrar') !== false);
$d = wabot_comercial_normalizar(dc(['mensajes' => ["Dale, pensalo con calma.\nCuando quieras me escribís."]]), $cfg);
caso('sin punto final en los mensajes del modelo (los "..." quedan)', $d['mensajes'] === ["Dale, pensalo con calma\nCuando quieras me escribís"]
    && wabot_comercial_normalizar(dc(['mensajes' => ['Mmm...']]), $cfg)['mensajes'] === ['Mmm...'], json_encode($d['mensajes'], JSON_UNESCAPED_UNICODE));
$ins = wabot_comercial_instrucciones_comportamiento();
caso('las instrucciones piden no asumir el género y presentar la web como herramienta', mb_stripos($ins, 'género') !== false && mb_stripos($ins, 'herramienta') !== false);

echo "— 14. Devolución del 9-oct a la noche: pregunta pendiente, quién carga, catálogo, herramienta —\n";
// La web es una herramienta: el modelo nunca promete resultados.
foreach (['Con la web vas a conseguir más clientes', 'Te ayuda a llegar a más gente', 'Así vendés más', 'Te garantizamos ventas',
          'La tienda te va a traer clientes nuevos', 'Vas a tener más ventas'] as $m) {
    $p = (string)wabot_comercial_mensaje_problema($m);
    caso("red: «{$m}» promete resultados", str_starts_with($p, 'promete resultados'), $p);
}
foreach (['Si tenés más consultas, escribime', 'Si vendés más de un rubro, va todo en la misma tienda', 'Te ayuda a vender más fácil desde el celular',
          'Perfecto, te podemos armar una tienda online para que vendas directamente desde la web, incluso generar ventas sin que estés pendiente del celular',
          'Así aprovechás mejor a la gente que te llega por Instagram o por tus anuncios'] as $m) {
    caso("red: «{$m}» no es una promesa", wabot_comercial_mensaje_problema($m) === null, (string)wabot_comercial_mensaje_problema($m));
}
foreach ((array)$cfg['comercial']['propuesta_fija'] as $s => $p) {
    caso("la propuesta de respaldo de $s pasa la red, sin punto final", wabot_comercial_mensaje_problema($p) === null && !str_ends_with($p, '.'), (string)wabot_comercial_mensaje_problema($p));
}
$ins = wabot_comercial_instrucciones_comportamiento();
caso('instrucciones: la propuesta dice para qué le sirve como herramienta y nunca promete resultados',
    mb_stripos($ins, 'Para qué le sirve como herramienta') !== false && mb_stripos($ins, 'Nunca prometas resultados') !== false && mb_stripos($ins, 'alcanzar a más público') === false);
caso('instrucciones: la palabra "catálogo" sola no alcanza (asumir venta online)', mb_stripos($ins, 'La palabra "catálogo" sola no alcanza') !== false && mb_stripos($ins, 'También si pide "un catálogo"') === false);
caso('instrucciones: la pregunta de los turnos queda pendiente (ya no "no vuelvas a preguntar: cotizá")',
    mb_stripos($ins, 'no vuelvas a preguntar: cotizá la informativa') === false && mb_stripos($ins, 'la pregunta queda pendiente') !== false);

// Quién carga los productos: "Se pueden cargar todos ustedes?" no es "lo puedo manejar yo?".
$cn = (string)($cfg['info']['carga_nosotros'] ?? '');
caso('carga_nosotros: con las palabras de Pablo (costo adicional según la cantidad), corta y sin monto',
    mb_stripos($cn, 'costo adicional según la cantidad') !== false && mb_strlen($cn) <= 260 && strpos($cn, '$') === false, $cn);
$infoTxt = wabot_comercial_info($cfg);
// Menos de 30 productos los cargamos todos nosotros (Pablo, 1-nov).
caso('carga y carga_nosotros dicen que con hasta 30 productos la carga la hacemos nosotros',
    mb_stripos($cn, 'hasta 30') !== false && mb_stripos((string)$cfg['info']['carga'], 'hasta 30') !== false
    && mb_strlen((string)$cfg['info']['carga']) <= 260 && mb_stripos($ins, 'hasta 30') !== false);
caso('carga_pocos no se le ofrece al modelo (la elige el sistema con la cantidad)', !in_array('carga_pocos', wabot_comercial_info_claves($cfg), true)
    && strpos($infoTxt, '- carga_pocos:') === false);
$cp = cv_cotizada('tienda');
$cp['ficha']['cantidad_productos'] = 20;
$r = wabot_comercial_info_textos(['carga_nosotros'], $cp, $cfg, false);
caso('con 20 productos contados, "lo cargan ustedes?" → los cargamos todos nosotros sin costo, con su cantidad',
    count($r) === 1 && mb_stripos($r[0], 'Con 20 productos') !== false && mb_stripos($r[0], 'sin costo') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
$cp['ficha']['cantidad_productos'] = 45;
$r = wabot_comercial_info_textos(['carga_nosotros'], $cp, $cfg, false);
caso('con 45 productos sale carga_nosotros tal cual', count($r) === 1 && $r[0] === $cn, json_encode($r, JSON_UNESCAPED_UNICODE));
// 27-oct: los ejemplos de cómo preguntan ya no van en el prompt (gasto); la regla de quién carga la aplica la red de abajo.
caso('carga_nosotros se le ofrece al modelo y sus ejemplos siguen en consultas-ejemplos.php', in_array('carga_nosotros', wabot_comercial_info_claves($cfg), true)
    && strpos($infoTxt, '- carga_nosotros:') !== false && in_array('Se pueden cargar todos ustedes?', wabot_consultas_ejemplos('carga_nosotros', 15), true));
foreach (['Se pueden cargar todos ustedes?' => true, 'Los articulos los cargan ustedes o lo debo hacer yo?' => true, 'yo te paso los precios, los ponés vos?' => true,
          'los productos vienen ya cargados?' => true, 'y vos me cargás los productos?' => true, 'El contenido lo cargan ustedes?' => true,
          'Los productos los cargo yo?' => false, 'Ustedes hacen la demo sin cargo?' => false, 'Ustedes ponen el dominio?' => false,
          'Puedo cambiar yo los precios?' => false] as $m => $esperado) {
    caso("¿pide que carguemos nosotros? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_pide_que_carguemos($m) === $esperado);
}
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['carga'], 'mensajes' => []])]);
$r = turno('Se pueden cargar todos ustedes?', $c, $cfg);
caso('"Se pueden cargar todos ustedes?" con la respuesta de "lo manejás vos" elegida → sale carga_nosotros (simulación 11)',
    count($r) === 1 && $r[0] === $cn, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Buenísimo, te podemos armar una página para tu estudio contable.'], 'ficha' => ['rubro' => 'tu estudio contable']])]);
turno('Soy contadora', $c, $cfg);
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'info_claves' => ['carga_nosotros'], 'mensajes' => []])]);
$r = turno('El contenido lo cargan ustedes?', $c, $cfg);
caso('en la informativa sin panel, "lo cargan ustedes?" → los cambios los hacemos nosotros (carga_sitio)',
    count($r) === 1 && mb_stripos($r[0], 'los hacemos nosotros') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
// Caballo Crew (2-nov): "la pág la manejarían ustedes?" → "los cambios los hacemos nosotros", sin decir que es uno por mes.
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'info_claves' => ['manual_sitio'], 'mensajes' => []])]);
$r = turno('Consulta aparte la pag la manejarian ustedes', $c, $cfg);
caso('"la manejarían ustedes?" en la informativa → los cambios los hacemos nosotros, con el límite de uno por mes',
    count($r) === 1 && mb_stripos($r[0], 'los hacemos nosotros') !== false && mb_stripos($r[0], 'uno por mes') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('las instrucciones dicen el límite de los cambios de la informativa', mb_stripos(wabot_comercial_instrucciones($cfg), 'los cambios los hacemos nosotros, uno por mes incluido') !== false);

// La pregunta de los turnos queda pendiente: no se elige por el cliente ni se cotiza.
function cv_turnos() {
    $c = cv('5491100009003TEST');
    wabot_conv_transcript($c, 'cliente', 'Tengo una peluquería');
    wabot_conv_transcript($c, 'bot', 'Para tu peluquería, preferís que te pidan turno por WhatsApp o que reserven día y horario desde la web?');
    return $c;
}
$propPelu = ['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Para tu peluquería podemos armarte una web con tus servicios y horarios, para que te pidan turno por WhatsApp'], 'ficha' => ['rubro' => 'tu peluquería']];
caso('la pregunta de los turnos se reconoce (la del modelo y la fija)', wabot_comercial_es_pregunta_turnos('Para tu peluquería, preferís que te pidan turno por WhatsApp o que reserven día y horario desde la web?')
    && wabot_comercial_es_pregunta_turnos($cfg['comercial']['pregunta_turnos'])
    && wabot_comercial_es_pregunta_turnos('querés solamente mostrar tus servicios y recibir consultas, o también necesitás que puedan reservar turnos directamente desde la página?')
    && !wabot_comercial_es_pregunta_turnos('Te consulto, a qué te dedicás o qué vendés?'));
$c = cv_turnos();
oa([dc($propPelu + ['info_claves' => ['plazos']])]);
$r = turno('Y cuánto tardan en hacerla?', $c, $cfg);
caso('turnos sin contestar + "cuánto tardan?" → el plazo y se le recuerda la pregunta, sin cotizar (simulación 02)',
    count($r) === 2 && mb_stripos($r[0], '7 días') !== false && ($r[1] ?? '') === $cfg['comercial']['pregunta_turnos'] && empty($c['precio_dado']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_turnos();
oa([dc($propPelu)]);
$r = turno('Por WhatsApp está bien', $c, $cfg);
caso('turnos contestados ("por WhatsApp") → se cotiza la informativa', count($r) === 3 && ($r[1] ?? '') === planes('informativa', '$140.000', '$20.000'), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_turnos();
oa([dc($propPelu)]);
turno('Y tardan mucho?', $c, $cfg);
oa([dc($propPelu)]);
$r = turno('Y hacen logos también?', $c, $cfg);
caso('ya recordada una vez y sigue sin contestar → decide el modelo (no repregunta en loop)', count($r) === 3 && ($r[1] ?? '') === planes('informativa', '$140.000', '$20.000'), json_encode($r, JSON_UNESCAPED_UNICODE));

// "Si tiene un costo" sin contestar: los dos precios y que elija, como Pablo el 9-oct.
foreach (['Cuánto sale?' => true, 'Si tiene un costo' => true, 'Precio?' => true, 'Cuánto?' => true, 'cuánto tardan y cuánto sale?' => true,
          'Y cuánto tardan en hacerla?' => false, 'Y hacen logos también?' => false] as $m => $esperado) {
    caso("¿pregunta el costo? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_pregunta_costo($m) === $esperado);
}
$conConReservas = "Con reservas quedaría en:\n\n1) Pago único: \$330.000\n2) Plan anual: \$190.000\n3) Plan mensual: \$30.000";
$c = cv_turnos();
oa([dc($propPelu + ['accion' => 'responder', 'mensajes' => ['Depende de cómo quieras los turnos']])]);
$r = turno('Si tiene un costo', $c, $cfg);
caso('turnos sin contestar + "Si tiene un costo" → "Es otro plan si incluye reservas", sin reservas y con reservas, sin oferta todavía',
    count($r) === 3 && $r[0] === 'Es otro plan si incluye reservas'
    && $r[1] === 'Sin reservas t' . mb_substr(planes('informativa', '$140.000', '$20.000'), 1) && $r[2] === $conConReservas
    && !empty($c['precio_dado']) && ($c['comercial_cotizacion']['plan'] ?? '') === 'informativa' && empty($c['comercial_oferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
$cDos = $c;
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu peluquería']])]);
$r = turno('Sin reservas, que me escriban por WhatsApp', $c, $cfg);
caso('elige sin reservas → "Perfecto, entonces" pegado a la oferta de la demo, sin repetir los planes',
    count($r) === 1 && $r[0] === 'Perfecto, entonces si te interesa, te preparamos una demo gratis para que veas cómo quedaría tu web antes de decidir. Querés que la armemos?'
    && !empty($c['comercial_oferta_ts']) && ($c['comercial_cotizacion']['mensual'] ?? '') === '$20.000', json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'formulario', 'solucion' => 'informativa', 'intencion' => 'acepta', 'mensajes' => []])]);
$r = turno('Dale', $c, $cfg);
caso('y la oferta pegada se reconoce: "Dale" → el formulario', con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = $cDos;
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu peluquería']])]);
$r = turno('Con reservas', $c, $cfg);
// Pablo, 10-oct: "dio dos veces el precio": los montos con reservas ya los vio en "Con reservas quedaría en".
caso('elige con reservas → "Perfecto, entonces" pegado a la oferta, sin repetir los planes, y queda congelado el plan con panel',
    count($r) === 1 && $r[0] === 'Perfecto, entonces si te interesa, te preparamos una demo gratis para que veas cómo quedaría tu web antes de decidir. Querés que la armemos?'
    && ($c['comercial_cotizacion']['plan'] ?? '') === 'panel' && ($c['mensualidad_cotizada'] ?? '') === '$30.000' && ($c['precio_cotizado'] ?? '') === '$190.000'
    && !empty($c['comercial_oferta_ts']) && !empty($c['landing_con_panel']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = $cDos;
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces la web de la clínica va con reservas para que los pacientes elijan día y horario desde la página'], 'ficha' => ['rubro' => 'tu clínica']])]);
$r = turno('Ok me sirve con reservas', $c, $cfg);
caso('elige con reservas con una confirmación más larga → la confirmación y la oferta (como pasó el 10-oct, sin el bloque de planes)',
    count($r) === 2 && mb_stripos($r[0], 'va con reservas') !== false && $r[1] === OFERTA && strpos(implode(' ', $r), '$190.000') === false
    && ($c['mensualidad_cotizada'] ?? '') === '$30.000', json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => [], 'ficha' => ['rubro' => 'tu clínica']])]);
$r = turno('Cuánto era con reservas?', $c, $cfg);
caso('y si después pide el precio, se le repiten los planes con reservas (los congelados)', count($r) >= 1 && strpos(implode(' ', $r), '$190.000') !== false && strpos(implode(' ', $r), '$140.000') === false,
    json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv('5491100009004TEST');
wabot_conv_transcript($c, 'cliente', 'Soy masajista');
wabot_conv_transcript($c, 'bot', "Buenísimo. Podemos armarte una web para mostrar los tipos de masajes que ofrecés, precios, horarios y contacto directo\n\nTe consulto: querés que la gente solamente te escriba por WhatsApp o también que pueda reservar turnos desde la página?");
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tus masajes']])]);
$r = turno('Que escriba por Whatsapp solamente', $c, $cfg);
caso('la pregunta de Pablo contestada → "Perfecto, entonces podés elegir entre dos planes:" + la oferta (dos mensajes)',
    count($r) === 2 && $r[0] === 'Perfecto, entonces t' . mb_substr(planes('informativa', '$140.000', '$20.000'), 1) && $r[1] === OFERTA, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv('5491100009005TEST');
wabot_conv_transcript($c, 'cliente', 'Tengo un gabinete de estética y vendo mi línea de cosmética');
wabot_conv_transcript($c, 'bot', "Buenísimo. Podemos armarte una web para mostrar los tratamientos y vender tu línea de cosmética\n\nTe consulto: querés que la gente pueda reservar turnos directamente desde la página también?");
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu gabinete de estética']])]);
$r = turno('Si', $c, $cfg);
caso('"Si" a "querés que también puedan reservar turnos?" contesta la pregunta → se cotiza con reservas', count($r) === 2 && strpos($r[0], '$30.000') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
// 10-oct, en vivo: "Directamente si" no contaba como respuesta y el bot repetía la pregunta (el revisor la frenó: sin precio).
foreach (['Directamente si' => true, 'Si, directamente' => true, 'Directo desde la página' => true, 'Que reserven ellos solos' => true,
          'Obvio que si' => true, 'Las 2' => true, 'Y tardan mucho?' => false, 'Y si tardan mucho' => false, 'Si, cuánto sale' => false,
          'Y hacen logos también?' => false] as $m => $esperado) {
    caso("¿contesta la pregunta de los turnos? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_contesta_turnos($m) === $esperado);
}
$c = cv('5491100009006TEST');
wabot_conv_transcript($c, 'cliente', 'Soy psicologo');
wabot_conv_transcript($c, 'bot', "Podemos armarte una web para presentar tu trabajo en psicología y facilitar el contacto\n\nQuerés que te escriban por WhatsApp para coordinar turnos o que puedan reservarlos directamente desde la página?");
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu trabajo en psicología']])]);
$r = turno('Directamente si', $c, $cfg);
caso('"Directamente si" a la pregunta de los turnos → se cotiza con reservas (planes con panel + oferta), no se repregunta',
    count($r) === 2 && $r[0] === 'Perfecto, entonces t' . mb_substr(planes('panel', '$190.000', '$30.000'), 1) && $r[1] === OFERTA, json_encode($r, JSON_UNESCAPED_UNICODE));

// 19-oct, una masajista: "Ambas opciones son buenas" se llevó solo la informativa, y "Sería para turnos señado?" quedó para Pablo,
// que le pasó el plan de la tienda ($30.000 / $190.000) con la seña por Mercado Pago incluida.
foreach (['Ambas opciones son buenas' => true, 'Las dos' => true, 'ambas cosas' => true, 'Los 2 me sirven' => true,
          'Solo WhatsApp' => false, 'Por WhatsApp' => false, 'Las dos, pero sin reservas' => false, 'Me da lo mismo' => false] as $m => $esperado) {
    caso("¿elige las dos opciones? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_elige_las_dos($m) === $esperado);
}
function cv_masajista() {
    $c = cv('5491100009007TEST');
    wabot_conv_transcript($c, 'cliente', 'Soy masajista');
    wabot_conv_transcript($c, 'bot', "Podemos armarte una web para mostrar los masajes que ofrecés, tus horarios y el contacto directo\n\nQuerés que la gente te pida turno por WhatsApp o que pueda reservar día y horario desde la página?");
    return $c;
}
$c = cv_masajista();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
$r = turno('Ambas opciones son buenas', $c, $cfg);
caso('"Ambas opciones son buenas" a la pregunta de los turnos → los dos precios (sin y con reservas = el de la tienda), sin oferta todavía',
    count($r) === 3 && $r[0] === 'Es otro plan si incluye reservas' && $r[1] === 'Sin reservas t' . mb_substr(planes('informativa', '$140.000', '$20.000'), 1)
    && $r[2] === $conConReservas && !empty($c['comercial_dos_planes_ts']) && empty($c['comercial_oferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
// 10-nov 17:51, una cabaña de Bariloche (Pablo, 11-nov: «ESTE PRECIO ESTA MAL»): a «Dame las 2 opciones» le llegó solo
// el sitio de $140.000 / $20.000. Pablo: «Sí, siempre $190.000»: un alojamiento va con el plan con panel, sin los dos precios.
function cv_cabana() {
    $c = cv('5491100009017TEST');
    wabot_conv_transcript($c, 'cliente', 'Tengo una cabaña, está publicada en Airbnb');
    wabot_conv_transcript($c, 'bot', "Perfecto, la tenés publicada en Airbnb\n\nPara tu web propia, preferís coordinar las reservas por WhatsApp o que puedan reservar directamente desde la página?");
    return $c;
}
$planesPanel = 'Perfecto, entonces t' . mb_substr(planes('panel', '$190.000', '$30.000'), 1);
$cCab = cv_cabana();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu cabaña']])]);
$r = turno('Dame las 2 opciones', $cCab, $cfg);
caso('«Dame las 2 opciones» de un alojamiento → el plan con panel ($190.000 / $30.000) y la oferta, sin los dos precios (11-nov)',
    count($r) === 2 && $r[0] === $planesPanel && $r[1] === OFERTA && ($cCab['comercial_cotizacion']['anual'] ?? '') === '$190.000'
    && empty($cCab['comercial_dos_planes_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('el modelo sabe que es un alojamiento', strpos((string)(pedidos()[0]['input'][0]['content'] ?? ''), 'Es un alojamiento') !== false);
$cCab = cv_cabana();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu cabaña']])]);
$r = turno('Coordinar por WhatsApp conmigo', $cCab, $cfg);
caso('«Coordinar por WhatsApp» en un alojamiento → igual $190.000 / $30.000 (Walter, 10-nov)', count($r) === 2 && $r[0] === $planesPanel
    && ($cCab['comercial_solucion'] ?? '') === 'informativa_panel', json_encode($r, JSON_UNESCAPED_UNICODE));
$cCab = cv_cabana();
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu cabaña']])]);
$r = turno('Que reserven desde la página', $cCab, $cfg);
caso('con reservas desde la web sigue siendo reservas ($190.000)', count($r) === 2 && $r[0] === $planesPanel && ($cCab['comercial_solucion'] ?? '') === 'reservas', json_encode($r, JSON_UNESCAPED_UNICODE));
$cHos = cv('5491100009018TEST');
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, te podemos armar una web para tu hospedaje'], 'ficha' => ['rubro' => 'tu hospedaje', 'necesidad' => 'hospedaje']])]);
$r = turno('Tengo un hospedaje en Mendoza, cuánto sale?', $cHos, $cfg);
caso('un hospedaje que pide el precio de entrada → el plan con panel', strpos(implode("\n", $r), '$190.000') !== false && strpos(implode("\n", $r), '$140.000') === false, json_encode($r, JSON_UNESCAPED_UNICODE));
foreach (['Tengo cabañas en Villa Gesell' => true, 'Alquiler temporario de departamentos' => true, 'Es un hostel' => true, 'Lo tengo en Booking y Airbnb' => true,
          'Un apart en Mar del Plata' => true, 'El alojamiento de la web está incluido?' => false, 'Soy psicóloga' => false, 'Vendo ropa, aparte hago envíos' => false,
          'Alquiler de autos' => false, 'Tengo una inmobiliaria con alquileres' => false] as $m => $esperado) {
    caso("¿alojamiento? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_es_alojamiento(cv('5491100009019TEST'), $m) === $esperado);
}
// La masajista (abajo) no es un alojamiento: «Ambas opciones son buenas» sigue dando los dos precios.
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces'], 'info_claves' => ['turnos_sena'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
$r = turno('Con reservas, sería para turnos señado?', $c, $cfg);
caso('y si elige con reservas preguntando por la seña → la seña (incluida), el plan con panel congelado y la oferta, sin repetir los montos',
    count($r) === 2 && $r[0] === $cfg['info']['turnos_sena'] && mb_stripos($r[1], 'demo gratis') !== false && strpos(implode(' ', $r), '$190.000') === false
    && ($c['comercial_cotizacion']['plan'] ?? '') === 'panel' && ($c['mensualidad_cotizada'] ?? '') === '$30.000' && empty($c['comercial_pausa']), json_encode($r, JSON_UNESCAPED_UNICODE));

// Ya cotizada la informativa con la demo ofrecida: pide el precio con reservas y pregunta por la seña → se lo pasa (no lo deriva ni pregunta si lo quiere).
$c = cv_masajista();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
turno('Por WhatsApp', $c, $cfg);
$antesOferta = (int)($c['comercial_oferta_ts'] ?? 0);
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['En ese caso'], 'info_claves' => ['turnos_sena'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
$r = turno("Si también\nSería para turnos señado?", $c, $cfg);
caso('informativa ya cotizada + "Sería para turnos señado?" → la seña y "En ese caso podés elegir…" con el plan de la tienda, sin volver a ofrecer la demo',
    $antesOferta > 0 && count($r) === 2 && $r[0] === $cfg['info']['turnos_sena'] && $r[1] === 'En ese caso t' . mb_substr(planes('panel', '$190.000', '$30.000'), 1)
    && !in_array(OFERTA, $r, true) && ($c['comercial_cotizacion']['plan'] ?? '') === 'panel' && ($c['precio_cotizado'] ?? '') === '$190.000'
    && !empty($c['landing_con_panel']) && empty($c['comercial_pausa']) && empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('la seña de los turnos es una respuesta oficial (corta) y las instrucciones dicen que las reservas salen lo mismo que una tienda',
    in_array('turnos_sena', wabot_comercial_info_claves($cfg), true) && mb_strlen((string)$cfg['info']['turnos_sena']) <= 260
    && mb_stripos($ins, 'sale lo mismo que una tienda') !== false && mb_stripos($ins, 'turnos señados') !== false
    && mb_stripos(wabot_comercial_info($cfg), 'salen lo mismo que una tienda') !== false);

// Lo que salió de los chats de Pablo del 9-oct.
foreach (['medios_pago_tienda' => 'billetera virtual', 'mp_nombre_negocio' => 'nombre del negocio'] as $k => $frase) {
    caso("respuesta oficial nueva $k (texto de Pablo), corta y ofrecida al modelo", mb_stripos((string)($cfg['info'][$k] ?? ''), $frase) !== false
        && mb_strlen((string)$cfg['info'][$k]) <= 260 && in_array($k, wabot_comercial_info_claves($cfg), true) && strpos($infoTxt, "- $k:") !== false);
}
caso('instrucciones: la herramienta con las palabras de Pablo, "no hacemos publicidad directamente", dropshipping y nada de mes de gracia',
    mb_stripos($ins, 'La web te sirve como herramienta para') !== false && mb_stripos($ins, 'Nosotros no hacemos publicidad directamente') !== false
    && mb_stripos($ins, 'dropshipping') !== false && mb_stripos($ins, 'nunca ofrezcas un mes de gracia') !== false);
caso('instrucciones: la pregunta de los turnos como la hace Pablo, y "Perfecto, entonces" al contestarla',
    mb_stripos($ins, 'Te consulto: querés que la gente solamente te escriba por WhatsApp') !== false && mb_stripos($ins, '"Perfecto, entonces"') !== false);
foreach (['La web te ayuda a captar nuevos clientes'] as $m) {
    caso("red: «{$m}» promete resultados", str_starts_with((string)wabot_comercial_mensaje_problema($m), 'promete resultados'));
}
foreach (["Buenísimo. En tu caso podemos armarte una tienda online para vender los productos del bazar y regalería directamente desde la web, con fotos, precios, stock y categorías\n\nLa web te sirve como una herramienta para ordenar mejor el negocio y aprovechar a la gente que llegue desde Instagram, Facebook, WhatsApp, Google o publicidad, sin tener que responder cada producto uno por uno\n\nDespués tendrías un panel para cargar productos nuevos, cambiar precios, imágenes y stock cuando quieras",
          'La web te sirve como herramienta para presentar mejor tus servicios y facilitar que potenciales clientes te contacten directamente',
          'La web te sirve como herramienta para tener presencia profesional y poder compartirla en Google, redes y publicidad. Nosotros no hacemos publicidad directamente, así que el alcance se trabaja aparte'] as $m) {
    caso('red: una propuesta real de Pablo (9-oct) pasa: «' . mb_substr(str_replace("\n", ' ', $m), 0, 60) . '…»', wabot_comercial_mensaje_problema($m) === null, (string)wabot_comercial_mensaje_problema($m));
}
caso('"Perfecto, entonces" se reconoce como confirmación corta; una propuesta entera no', wabot_comercial_es_confirmacion_corta('Perfecto, entonces')
    && wabot_comercial_es_confirmacion_corta('Perfecto entonces') && !wabot_comercial_es_confirmacion_corta('Perfecto, entonces te armamos una web para tu peluquería'));

// Productos: venta online salvo que diga expresamente que no quiere cobrar (Pablo, 9-oct).
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Podemos armarte un catálogo de velas para que te pidan por WhatsApp'], 'ficha' => ['que_vende' => 'velas']]),
    dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Podemos armarte una tienda online de velas para que la gente compre directo desde la web, con un panel para manejar los productos'], 'ficha' => ['que_vende' => 'velas']])]);
$r = turno('Necesito armar un catálogo de velas', $c, $cfg);
caso('"catálogo de velas" sin decir que no quiere cobrar → una corrección y queda tienda (simulación 19)', count(pedidos()) === 2 && ($c['comercial_solucion'] ?? '') === 'tienda'
    && strpos((string)(pedidos()[1]['input'][2]['content'] ?? ''), 'asumí venta online') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Podemos armarte un catálogo de velas'], 'ficha' => ['que_vende' => 'velas']]),
    dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Podemos armarte un catálogo de velas'], 'ficha' => ['que_vende' => 'velas']])]);
$r = turno('Necesito armar un catálogo de velas', $c, $cfg);
caso('si el modelo insiste con catálogo, vale (la duda nunca deja al cliente sin respuesta)', count($r) === 3 && ($c['comercial_solucion'] ?? '') === 'catalogo', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'mensajes' => ['Te armamos un catálogo con pedido por WhatsApp'], 'ficha' => ['que_vende' => 'suplementos']])]);
turno('Vendo suplementos, solo quiero mostrarlos y que me pidan por WhatsApp', $c, $cfg);
caso('catálogo pedido expresamente → sin corrección (una sola llamada)', count(pedidos()) === 1 && ($c['comercial_solucion'] ?? '') === 'catalogo');

// Cursos: plan con panel siempre, pero sin agregar funciones que no pidió (Pablo, 16-oct: Roque y Marcelo).
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'cursos', 'modalidad_clases' => 'desconocida', 'mensajes' => ['Podemos armarte una web para tus capacitaciones'], 'ficha' => ['que_vende' => 'capacitaciones']])]);
$r = turno('Doy capacitaciones', $c, $cfg);
caso('sin modalidad pregunta presencial o virtual antes de cotizar', $r === ['Te consulto, las clases son presenciales o virtuales?'] && empty($c['precio_dado']), json_encode($r));

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'cursos', 'mensajes' => ['Podemos armarte una web de cursos online donde tus alumnos se inscriben y pagan desde la web'], 'ficha' => ['que_vende' => 'cursos de cocina']])]);
turno('Doy cursos de cocina online y quiero que los alumnos se inscriban y paguen desde la web', $c, $cfg);
caso('si los pidió, alumnos/inscripción/pago van sin corrección', count(pedidos()) === 1 && ($c['comercial_solucion'] ?? '') === 'cursos');
caso('Marcelo: "Después tendrían un panel para actualizar las capacitaciones" no es de más',
    wabot_comercial_cursos_funciones_de_mas("Podemos armarles una web simple para mostrar sus capacitaciones, con la información de cada una y una forma de contacto directo\n\nDespués tendrían un panel para actualizar las capacitaciones cuando lo necesiten", 'queremos hacer una página web..para que puedan contactarnos y ver nuestras capacitaciones.. tiene que ser simple') === []);

echo "— 15. El revisor: se da cuenta antes de mandar (Pablo, 9-oct) —\n";
// La respuesta "equivocada" es una clave ancha (plazos): las angostas sin rastro (marketing) ya las saca la red antes del revisor (26-oct).
$revMal = ['ok' => false, 'problemas' => [['tipo' => 'contradice', 'detalle' => 'Preguntó por los envíos y se le contesta el plazo de entrega']], 'falta_contestar' => ['hacen envíos al interior?']];
$revRepite = ['ok' => false, 'problemas' => [['tipo' => 'repite', 'detalle' => 'Dice dos veces el plazo de entrega']], 'falta_contestar' => []];
$decMal = dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['plazos'], 'mensajes' => []]);
$decBien = dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['envios'], 'mensajes' => []]);
$c = cv_cotizada('tienda');
oa([$decMal, $decBien], [$revMal]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('el revisor ve que contesta otra cosa → el modelo corrige una vez y sale la corregida', $r === [$cfg['info']['envios']] && count(pedidos()) === 2
    && count($GLOBALS['OA_REVISIONES']) === 2 && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'corregida', json_encode($r, JSON_UNESCAPED_UNICODE));
$pedidoCorr = (string)(pedidos()[1]['input'][2]['content'] ?? '');
caso('la corrección le dice qué vio el revisor y lo que iba a salir', strpos($pedidoCorr, 'Preguntó por los envíos y se le contesta el plazo de entrega') !== false
    && strpos($pedidoCorr, 'hacen envíos al interior?') !== false && strpos($pedidoCorr, 'La web queda lista en menos de 7 días') !== false, $pedidoCorr);
$revIn = (string)($GLOBALS['OA_REVISIONES'][0]['input'][0]['content'] ?? '');
caso('el revisor recibe la charla y la respuesta propuesta con su tipo', strpos($revIn, 'Y hacen envíos al interior?') !== false
    && strpos($revIn, 'RESPUESTA PROPUESTA') !== false && strpos($revIn, '[Respuesta oficial] La web queda lista en menos de 7 días') !== false, mb_substr($revIn, -400));
caso('y sus instrucciones traen la información comercial (para ver si inventa)', strpos((string)($GLOBALS['OA_REVISIONES'][0]['instructions'] ?? ''), 'INFORMACIÓN COMERCIAL DE GOKYWEBS') !== false);
// 9-nov: si lo corregido sigue mal, el modelo corrige una vez más; después de eso solo inventar, prometer o contradecir frenan.
$c = cv_cotizada('tienda');
oa([$decMal, $decMal, $decMal], [$revMal, $revMal, $revMal]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('si lo corregido sigue contradiciendo tras el tercer intento, en automático no sale y lo ve Pablo con el motivo', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano'
    && str_starts_with((string)($c['comercial_motivo'] ?? ''), 'Revisión: ') && !empty($c['handoff_pendiente']) && count(pedidos()) === 3 && count($GLOBALS['OA_REVISIONES']) === 3
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'frenada', json_encode([$r, $c['comercial_motivo'] ?? '', count(pedidos())], JSON_UNESCAPED_UNICODE));
$pedido3 = (string)(pedidos()[2]['input'][2]['content'] ?? '');
caso('el tercer intento recibe lo que el revisor vio en lo corregido y sabe que es la segunda corrección', strpos($pedido3, 'Es la segunda corrección') !== false
    && strpos($pedido3, 'Preguntó por los envíos y se le contesta el plazo de entrega') !== false, $pedido3);
$c = cv_cotizada('tienda');
oa([$decMal, $decMal, $decBien], [$revMal, $revMal]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('si el tercer intento lo resuelve, sale la corregida', $r === [$cfg['info']['envios']] && empty($c['comercial_pausa']) && count(pedidos()) === 3
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'corregida' && in_array('revision_tercer_intento', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
$revInventa = ['ok' => false, 'problemas' => [['tipo' => 'inventa', 'detalle' => 'Dice que la tienda avisa por mail cada envío, una función que no está aprobada']], 'falta_contestar' => []];
$c = cv_cotizada('tienda');
oa([$decBien, $decBien, $decBien], [$revInventa, $revInventa, $revInventa]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('inventar también frena después del tercer intento', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano' && strpos((string)$c['comercial_motivo'], 'avisa por mail') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
$revSaltea = ['ok' => false, 'problemas' => [['tipo' => 'se_saltea_paso', 'detalle' => 'Debería repetir los planes antes de la respuesta']], 'falta_contestar' => []];
$c = cv_cotizada('tienda');
oa([$decBien, $decBien, $decBien], [$revSaltea, $revSaltea, $revSaltea]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('un problema de forma que el revisor sigue viendo tras tres intentos ya no frena: sale igual, anotado como dudosa', $r === [$cfg['info']['envios']] && empty($c['comercial_pausa'])
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa' && in_array('revision_sale_igual', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode([$r, $c['comercial_ultimo']['revision'] ?? null], JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([$decBien, $decBien], [$revRepite, $revRepite]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('si lo que queda es menor (repite), sale igual y queda anotado como dudosa', $r === [$cfg['info']['envios']] && empty($c['comercial_pausa'])
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([$decBien], ['falla']);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('si el revisor no contesta, el turno sigue como estaba (nunca frena por eso)', $r === [$cfg['info']['envios']] && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'sin_revisar', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda', 'mensajes' => []]), $decBien],
   [['ok' => false, 'problemas' => [], 'falta_contestar' => ['hacen envíos al interior?']]]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('no contestar una pregunta también se revisa ("se saltea respuestas") → la corrige', $r === [$cfg['info']['envios']] && count($GLOBALS['OA_REVISIONES']) === 2, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Pide conectar con Mercado Libre'])]);
turno('Se puede conectar con Mercado Libre?', $c, $cfg);
caso('pasarlo a Pablo no se revisa', count($GLOBALS['OA_REVISIONES']) === 0);
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Dale', $c, $cfg);
caso('solo el formulario, sin pregunta del cliente, no se revisa (no gasta)', con_form($r) && count($GLOBALS['OA_REVISIONES']) === 0, json_encode($r, JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_REVISOR'] = false;
$c = cv_cotizada('tienda');
oa([$decMal]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('con el revisor apagado no hay llamada de más', count($GLOBALS['OA_REVISIONES']) === 0 && count($r) === 1);
unset($GLOBALS['WABOT_TEST_REVISOR']);
caso('de fábrica el revisor está prendido', ($cfg['comercial']['revisor'] ?? null) === true && wabot_comercial_revisor_activo($cfg));
$insRev = wabot_comercial_instrucciones_revisor();
foreach (['no_contesta', 'contradice', 'decide_por_cliente', 'se_saltea_paso', 'repite', 'inventa', 'promete', 'Ante la duda, ok = true'] as $p) {
    caso("las instrucciones del revisor hablan de «{$p}»", mb_stripos($insRev, $p) !== false);
}

echo "— 15b. El revisor con su propio modelo y en sombra (14-oct: bajar el gasto) —\n";
$cfgRev = $cfg;
$cfgRev['openai_modelo_revisor'] = 'gpt-6-luna';
$c = cv_cotizada('tienda');
oa([$decBien]);
$r = turno('Y hacen envíos al interior?', $c, $cfgRev);
caso('el revisor puede usar otro modelo que el asistente', $r === [$cfg['info']['envios']] && ($GLOBALS['OA_REVISIONES'][0]['model'] ?? '') === 'gpt-6-luna'
    && (pedidos()[0]['model'] ?? '') === wabot_openai_modelo($cfg), json_encode([$GLOBALS['OA_REVISIONES'][0]['model'] ?? null, pedidos()[0]['model'] ?? null]));
$cfgRev['openai_modelo_revisor'] = '';
caso('vacío = el mismo modelo del asistente', wabot_comercial_revisor_modelo($cfgRev) === wabot_openai_modelo($cfgRev));
caso('el modelo del revisor y la sombra se guardan desde el panel', in_array('openai_modelo_revisor', wabot_ajustes_claves(), true) && in_array('openai_revisor_sombra', wabot_ajustes_claves(), true));

caso('en los tests y las simulaciones la sombra no corre sola', wabot_comercial_revisor_sombra_modelo($cfg) === '');
$httpAntes = $GLOBALS['WABOT_TEST_OPENAI_HTTP'];
unset($GLOBALS['WABOT_TEST_OPENAI_HTTP'], $GLOBALS['WABOT_TEST_SIN_RED']);
$sinClave = $cfg;
unset($sinClave['openai_revisor_sombra']);
$sombraDef = wabot_comercial_revisor_sombra_modelo($sinClave);
$sombraOff = wabot_comercial_revisor_sombra_modelo(['openai_revisor_sombra' => ''] + $cfg);
$sombraIgual = wabot_comercial_revisor_sombra_modelo(['openai_revisor_sombra' => 'gpt-6-sol', 'openai_modelo' => 'gpt-6-sol', 'openai_modelo_revisor' => ''] + $cfg);
$GLOBALS['WABOT_TEST_OPENAI_HTTP'] = $httpAntes;
$GLOBALS['WABOT_TEST_SIN_RED'] = true;
caso('de fábrica la sombra está apagada (27-oct); vacía, apagada; igual al revisor, no corre', $sombraDef === '' && $sombraOff === '' && $sombraIgual === '',
    json_encode([$sombraDef, $sombraOff, $sombraIgual]));

$c = cv_cotizada('tienda');
$GLOBALS['WABOT_TEST_SOMBRA_DIR'] = $tmp . '/sombra';
$GLOBALS['WABOT_TEST_DESPUES_AL_TOQUE'] = true;
$GLOBALS['WABOT_TEST_REVISOR_SOMBRA'] = 'gpt-6-luna';
oa([$decBien], [], [['ok' => false, 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'No dice si llegan al interior']], 'falta_contestar' => []]]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
$s0 = $GLOBALS['OA_SOMBRAS'][0] ?? [];
$r0 = $GLOBALS['OA_REVISIONES'][0] ?? [];
caso('la sombra revisa exactamente lo mismo, con su modelo, y no cambia la respuesta', $r === [$cfg['info']['envios']] && count($GLOBALS['OA_REVISIONES']) === 1
    && count($GLOBALS['OA_SOMBRAS']) === 1 && ($s0['model'] ?? '') === 'gpt-6-luna' && ($s0['input'] ?? null) === ($r0['input'] ?? false)
    && ($s0['instructions'] ?? null) === ($r0['instructions'] ?? false) && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'ok' && empty($c['comercial_pausa']),
    json_encode([$r, count($GLOBALS['OA_SOMBRAS']), $s0['model'] ?? null], JSON_UNESCAPED_UNICODE));
$filasSombra = @file($tmp . '/sombra/' . date('Y-m') . '.jsonl', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
$fs = json_decode((string)end($filasSombra), true) ?: [];
caso('se anota la comparación: el revisor aprobó y la sombra frenaba', count($filasSombra) === 1 && ($fs['real']['ok'] ?? null) === true && ($fs['sombra']['ok'] ?? null) === false
    && ($fs['modelo_sombra'] ?? '') === 'gpt-6-luna' && ($fs['cliente'] ?? '') === 'Y hacen envíos al interior?' && strpos((string)($fs['borrador'] ?? ''), 'Respuesta oficial') !== false,
    json_encode($fs, JSON_UNESCAPED_UNICODE));
$resSombra = wabot_comercial_sombra_resumen(1);
caso('el resumen cuenta lo que coincide y lo que no', $resSombra['comparadas'] === 1 && $resSombra['coinciden'] === 0 && $resSombra['n_de_mas'] === 1 && $resSombra['n_de_menos'] === 0
    && $resSombra['modelo_sombra'] === 'gpt-6-luna', json_encode(array_diff_key($resSombra, ['de_mas' => 1, 'de_menos' => 1])));
$usoSombra = wabot_ia_uso_resumen();
caso('su costo se anota aparte, como sombra', isset($usoSombra['por_tarea']['comercial_revisor_sombra']) && isset($usoSombra['por_modo']['sombra']));
$c = cv_cotizada('tienda');
oa([$decBien], [], ['falla']);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('si la sombra falla, el cliente recibe lo mismo y no cuenta como comparación', $r === [$cfg['info']['envios']] && count($GLOBALS['OA_SOMBRAS']) === 1
    && wabot_comercial_sombra_resumen(1)['fallas'] === 1);
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Pide conectar con Mercado Libre'])]);
turno('Se puede conectar con Mercado Libre?', $c, $cfg);
caso('sin revisión no hay sombra (pasarlo a Pablo no gasta)', count($GLOBALS['OA_SOMBRAS']) === 0);
unset($GLOBALS['WABOT_TEST_REVISOR_SOMBRA'], $GLOBALS['WABOT_TEST_DESPUES_AL_TOQUE']);

// 4-nov: Johana pregunta por las clases en vivo y luego dice que vuelve a la tarde.
$c = cv_cotizada('cursos');
$c['transcript'][] = ['q' => 'cliente', 't' => 'Puedo dar las clases en vivo?', 'ts' => time()];
$c['transcript'][] = ['q' => 'cliente', 't' => 'Te contacto esta tarde', 'ts' => time()];
$mal = dc(['accion' => 'responder', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'mensajes' => ['Dale, hablamos esta tarde']]);
$bien = dc(['accion' => 'responder', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'mensajes' => ['Sí, podés dar acceso desde la web a tus clases en vivo por Zoom o Meet. Dale, hablamos esta tarde']]);
oa([$mal, $bien], [['ok' => false, 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'No respondió sobre las clases en vivo']], 'falta_contestar' => ['clases en vivo']], ['ok' => true, 'problemas' => [], 'falta_contestar' => []]]);
$r = turno('Te contacto esta tarde', $c, $cfg);
$payload = json_encode(pedidos(), JSON_UNESCAPED_UNICODE);
caso('la pregunta anterior llega al modelo y al revisor aunque el disparador sea la despedida', str_contains($payload, 'Puedo dar las clases en vivo?') && count(pedidos()) === 2 && str_contains(implode(' ', $r), 'Zoom o Meet'), json_encode($r));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'ficha' => ['que_vende' => 'clases virtuales de cocina'], 'mensajes' => ['Podemos armarte una web con acceso para tus alumnos a las clases y materiales desde la plataforma']])]);
$r = turno('Doy clases virtuales de cocina', $c, $cfg);
caso('virtuales implica enseñar desde la web sin volver a preguntar ni quitar el acceso de alumnos', count(pedidos()) === 1 && ($r[1] ?? '') === planes('panel', '$190.000', '$30.000'), json_encode($r));
$c = cv_cotizada('tienda');
$c['ficha']['cantidad_productos'] = 30;
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['carga_nosotros']])]);
$r = turno('Son 30 productos, los cargan ustedes?', $c, $cfg);
caso('exactamente 30 productos se cargan sin costo', str_contains(implode(' ', $r), 'sin costo') && !str_contains(implode(' ', $r), 'costo adicional'), json_encode($r));

foreach ((array)glob($tmp . '/sombra/*') as $f) @unlink($f);
@rmdir($tmp . '/sombra');

echo "— 16. Conversaciones live: solo las que tiene el bot (Pablo, 9-oct) —\n";
$c = cv('5491100009010TEST');
wabot_conv_transcript($c, 'cliente', 'Hola! Quiero mas información');
wabot_conv_transcript($c, 'bot', trim((string)$cfg['bienvenida']));
caso('solo la bienvenida, sin respuesta del cliente → no se vigila', !wabot_comercial_bot_tiene($c, $cfg));
wabot_conv_transcript($c, 'cliente', 'Vendo zapatillas');
caso('el cliente le contestó a la bienvenida → la tiene el bot', wabot_comercial_bot_tiene($c, $cfg) && wabot_comercial_bot_salio($c) === null);
$c = cv_cotizada('tienda');
caso('el bot cotizó y espera al cliente → la tiene el bot', wabot_comercial_bot_tiene($c, $cfg));
$tomada = $c;
wabot_conv_tomar_control($tomada);
$salio = wabot_comercial_bot_salio($tomada);
caso('la tomó Pablo → sale, "La tomaste vos", con la hora', !wabot_comercial_bot_tiene($tomada, $cfg) && ($salio['motivo'] ?? '') === 'La tomaste vos' && abs(($salio['ts'] ?? 0) - time()) < 5, json_encode($salio, JSON_UNESCAPED_UNICODE));
$c2 = cv_cotizada('tienda');
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Pide conectar con Mercado Libre'])]);
turno('Se puede conectar con Mercado Libre?', $c2, $cfg);
$salio = wabot_comercial_bot_salio($c2);
caso('el bot se la pasó a Pablo → sale, con el motivo', !wabot_comercial_bot_tiene($c2, $cfg) && ($salio['motivo'] ?? '') === 'Te la pasó: Pide conectar con Mercado Libre' && ($salio['ts'] ?? 0) > 0, json_encode($salio, JSON_UNESCAPED_UNICODE));
$c3 = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
turno('Dale', $c3, $cfg);
caso('mandó el formulario → sale ("la seguís vos")', !wabot_comercial_bot_tiene($c3, $cfg) && str_starts_with((string)(wabot_comercial_bot_salio($c3)['motivo'] ?? ''), 'Le mandó el formulario'));
$c4 = cv_cotizada('tienda');
$c4['archivado'] = true;   // archivarla después del turno: un mensaje del cliente la saca del archivo
$c5 = cv_cotizada('tienda');
$c5['pausado_hasta'] = time() + 3600;
caso('archivada o en pausa → no se vigila', !wabot_comercial_bot_tiene($c4, $cfg) && !wabot_comercial_bot_tiene($c5, $cfg));
$telLive = '5491100009011TEST';
$cl = cv($telLive);
wabot_conv_transcript($cl, 'cliente', 'Hola! Quiero mas información');
wabot_conv_transcript($cl, 'bot', trim((string)$cfg['bienvenida']));
wabot_conv_transcript($cl, 'cliente', 'Tengo una peluquería');
wabot_conv_save($cl);
$fila = wabot_lista_item($telLive);
caso('la fila de la lista dice si la tiene el bot (para no abrir cada charla en cada refresco)', !empty($fila['bot_tiene']) && array_key_exists('bot_salio', $fila) && $fila['bot_salio'] === null);
@unlink(wabot_conv_path($telLive));

echo "— 17. Las dudas del archivo de Pablo (10-oct): que no se quede callado —\n";
// "Esto además de organizarme mejor aumenta las ventas???": la respuesta honesta lo niega y la red la frenaba dos veces.
foreach (['La web sola no te garantiza más ventas: depende de la gente que llegue', 'No podemos prometerte que vas a vender más',
          'Por sí sola no trae más clientes, la difusión es aparte', 'Nunca te vamos a garantizar ventas',
          'Te ayuda a ordenar las ventas, pero no aumenta las ventas por sí sola'] as $m) {
    caso("red: «{$m}» lo niega, no es una promesa", wabot_comercial_mensaje_problema($m) === null, (string)wabot_comercial_mensaje_problema($m));
}
foreach (['No te preocupes, vas a vender más', 'No solo vas a vender más, también te vas a organizar', 'Te garantizamos ventas',
          'No tenés que hacer nada y vas a conseguir más clientes', 'Ya no vas a perder pedidos. Vas a tener más ventas'] as $m) {
    caso("red: «{$m}» sigue siendo una promesa", str_starts_with((string)wabot_comercial_mensaje_problema($m), 'promete resultados'), (string)wabot_comercial_mensaje_problema($m));
}
// "Cuánto sale una web para artes marciales? Cómo es el tema?": el revisor pedía también el proceso y frenaba el precio.
$revFalta = ['ok' => false, 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'Preguntó cómo es el proceso y no se le contesta']], 'falta_contestar' => ['cómo es el tema']];
$decCotiza = dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Buenísimo. Podemos armarte una web para presentar la escuela de artes marciales, las clases, horarios y contacto por WhatsApp'],
                 'ficha' => ['rubro' => 'tu escuela de artes marciales', 'que_vende' => 'clases de artes marciales']]);
// 9-nov: una duda sin contestar ya no frena el precio (se frenaban 30 charlas en 27 días y Pablo mandaba a mano lo mismo): sale y queda pendiente.
$c = cv();
oa([$decCotiza, $decCotiza, $decCotiza], [$revFalta, $revFalta, $revFalta]);
$r = turno('Cuánto sale hacer una web para una entidad de artes marciales? Cómo es el tema?', $c, $cfg);
caso('cotizando, una duda sin resolver ya no frena la salida: sale la cotización y la duda queda pendiente', count($r) === 3 && empty($c['comercial_pausa']) && !empty($c['precio_dado'])
    && ($c['comercial_pendientes'] ?? []) === ['cómo es el tema'] && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa', json_encode([$r, $c['comercial_pausa'] ?? ''], JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([$decMal, $decMal, $decMal], [$revFalta, $revFalta, $revFalta]);
$r = turno('Y hacen envíos al interior?', $c, $cfg);
caso('contestando una duda, lo que queda sin contestar sale igual y queda pendiente para el turno siguiente', $r === [$cfg['info']['plazos']] && empty($c['comercial_pausa'])
    && ($c['comercial_pendientes'] ?? []) === ['cómo es el tema'], json_encode($r, JSON_UNESCAPED_UNICODE));
// "Renovación de hosting y dominio, no sé qué vendría a ser eso": respuesta oficial con las dos cosas.
caso('respuesta oficial que_es_hosting: hosting y dominio, incluidos, corta y ofrecida al modelo', mb_stripos((string)($cfg['info']['que_es_hosting'] ?? ''), 'servidor') !== false
    && mb_stripos((string)$cfg['info']['que_es_hosting'], 'dominio') !== false && mb_strlen((string)$cfg['info']['que_es_hosting']) <= 260
    && in_array('que_es_hosting', wabot_comercial_info_claves($cfg), true) && strpos(wabot_comercial_info($cfg), '- que_es_hosting:') !== false
    && mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'que_es_hosting') !== false);
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['mantenimiento', 'que_es_hosting']])]);
$r = turno('Y el mantenimiento por mes, renovación de hosting y dominio, no sé qué vendría a ser eso', $c, $cfg);
caso('mantenimiento + qué es el hosting → las dos respuestas oficiales', $r === [$cfg['info']['mantenimiento'], $cfg['info']['que_es_hosting']], json_encode($r, JSON_UNESCAPED_UNICODE));
// Las respuestas de Pablo a lo que el bot no sabía (10-oct).
$infoTxt = wabot_comercial_info($cfg);
$insNuevas = wabot_comercial_instrucciones_comportamiento();
foreach (['cambios_extra' => '$10.000', 'traspaso' => 'no tiene costo', 'pasar_pago_unico' => 'no se descuenta', 'medios_pago' => 'transferencia',
          'videos' => 'videos', 'horarios_entrega' => 'franja horaria', 'logo_version' => 'blanco y negro', 'banners_publicidad' => 'plan con panel'] as $k => $frase) {
    caso("respuesta oficial $k (Pablo, 10-oct): corta, ofrecida al modelo y nombrada en las instrucciones", mb_stripos((string)($cfg['info'][$k] ?? ''), $frase) !== false
        && mb_strlen((string)$cfg['info'][$k]) <= 260 && in_array($k, wabot_comercial_info_claves($cfg), true) && strpos($infoTxt, "- $k:") !== false
        && strpos($insNuevas, $k) !== false && wabot_consultas_ejemplos($k, 3));
}
// Lo que Pablo le contestó a la florería de Lolo (2-dic): ahora también son respuestas oficiales.
foreach (['renovacion_pago_unico' => '$70.000', 'zonas_envio' => 'zonas de envío', 'pedidos_aviso' => 'por mail', 'trasladar_web' => '18 meses'] as $k => $frase) {
    caso("respuesta oficial $k (Pablo, 2-dic): ofrecida al modelo y nombrada en las instrucciones", mb_stripos((string)($cfg['info'][$k] ?? ''), $frase) !== false
        && in_array($k, wabot_comercial_info_claves($cfg), true) && strpos($infoTxt, "- $k:") !== false && strpos($insNuevas, $k) !== false && wabot_consultas_ejemplos($k, 3));
}
caso('horarios_entrega: también la fecha', mb_stripos($cfg['info']['horarios_entrega'], 'fecha') !== false);
// Las 7 preguntas juntas (2-dic, replay con GPT real): respuestas que dicen lo mismo no salen dos veces.
$cFlor = cv_cotizada('tienda');
$tFlor = wabot_comercial_info_textos(['hosting_pago_unico', 'cobros_tienda', 'pedidos_aviso', 'titularidad', 'trasladar_web', 'renovacion_pago_unico', 'entrega_codigo'], $cFlor, $cfg, false);
caso('con trasladar_web no van titularidad ni entrega_codigo; con renovacion_pago_unico no va hosting_pago_unico', count($tFlor) === 4
    && !in_array($cfg['info']['titularidad'], $tFlor, true) && !in_array($cfg['info']['hosting_pago_unico'], $tFlor, true) && in_array($cfg['info']['trasladar_web'], $tFlor, true), json_encode($tFlor, JSON_UNESCAPED_UNICODE));
caso('con pedidos_aviso, de cobros_tienda queda solo lo de Mercado Pago', ($tFlor[0] ?? '') === 'Sí, tus clientes pueden pagar con Mercado Pago desde la tienda.', (string)($tFlor[0] ?? ''));
caso('cada una sola sigue igual', wabot_comercial_info_textos(['cobros_tienda'], $cFlor, $cfg, false) === [$cfg['info']['cobros_tienda']]
    && wabot_comercial_info_textos(['titularidad'], $cFlor, $cfg, false) === [$cfg['info']['titularidad']]);
caso('cambios extra: $10.000 por mes por 3 cambios, $60.000 más en el anual', strpos($cfg['info']['cambios_extra'], '$10.000 por mes') !== false
    && strpos($cfg['info']['cambios_extra'], '3 cambios') !== false && strpos($cfg['info']['cambios_extra'], '$60.000') !== false);
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['traspaso', 'pasar_pago_unico']])]);
$r = turno('Y después de los 18 meses cuánto debería abonar para que me hagan el traspaso? Y puedo pasarme al pago único?', $c, $cfg);
caso('el traspaso dice el mantenimiento de la charla y el pago único su monto (marcadores completados)', count($r) === 2 && strpos($r[0], '$15.000 por mes') !== false
    && strpos($r[1], 'pago único, de $') !== false && strpos(implode(' ', $r), '{') === false, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('los banners ya no son "fuera de lista" (con panel, sí); el portal de fichas sigue siendo para Pablo (el de noticias se cotiza desde el 10-nov)',mb_stripos($infoTxt, 'noticias o banners') === false
    && mb_stripos($insNuevas, 'noticias, banners') === false && mb_stripos($infoTxt, 'portales con fichas de profesionales') !== false);
caso('instrucciones: "te hago el pago ya" / el link de pago lo sigue Pablo; preguntar cómo se paga es una duda',
    mb_stripos($insNuevas, 'te hago el pago ya') !== false && mb_stripos($insNuevas, 'es una duda (medios_pago o pago)') !== false);
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'intencion' => 'acepta', 'motivo' => 'Quiere pagar el anual ya'])]);
$r = turno('Va a ser anual. Te hago el pago ya para todo el año', $c, $cfg);
caso('"te hago el pago ya" → solo el aviso de derivación y lo ve Pablo con el motivo', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano' && ($c['comercial_motivo'] ?? '') === 'Quiere pagar el anual ya', json_encode($r, JSON_UNESCAPED_UNICODE));


echo "— 14. Todas las dudas y seguimiento de pendientes (10-oct) —\n";
$clavesCuatro = ['hosting', 'mantenimiento', 'carga', 'plataformas'];
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => array_merge($clavesCuatro, ['hosting', 'clave_inexistente'])])]);
$r = turno('El hosting está incluido? Qué incluye el mantenimiento? Puedo editar mis productos? Qué plataforma usan?', $c, $cfg);
// Desde el 22-oct, cuatro o más respuestas oficiales salen juntas en un solo mensaje, en orden.
$posiciones = array_map(fn($p) => strpos($r[0] ?? '', $p), ['hosting', 'mantenimiento', 'panel', 'WordPress']);
caso('cuatro dudas conocidas → las cuatro respuestas en un solo mensaje, sin duplicados ni claves inventadas', count($r) === 1
    && !in_array(false, $posiciones, true) && $posiciones === array_values(array_unique($posiciones)) && $posiciones == array_values((function ($p) { sort($p); return $p; })($posiciones))
    && substr_count($r[0], 'hosting y el dominio .com.ar') === 1, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting', 'mantenimiento', 'carga']])]);
$r = turno('Incluye hosting? Qué es el mantenimiento? Lo edito yo?', $c, $cfg);
caso('tres respuestas oficiales siguen saliendo por separado', count($r) === 3, json_encode($r, JSON_UNESCAPED_UNICODE));

$clavesVenta = ['envios', 'medios_pago_tienda', 'proceso', 'mantenimiento'];
$cotCompleta = dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => $clavesVenta,
    'mensajes' => ['Podemos armarte una tienda online de vinos'], 'ficha' => ['que_vende' => 'vinos']]);
$c = cv();
oa([$cotCompleta]);
$r = turno('Vendo vinos. Quisiera saber cuánto sale, cómo son los envíos, con qué pueden pagar, cómo se empieza y qué mantenimiento incluye', $c, $cfg);
caso('cotiza y contesta cuatro dudas aunque no haya signos de pregunta, incluido el proceso', count($r) === 4
    && str_starts_with($r[0], $cfg['info']['envios']) && strpos($r[0], $cfg['info']['medios_pago_tienda']) !== false
    && strpos($r[0], $cfg['info']['proceso']) !== false && strpos($r[0], 'mantenimiento') !== false
    && strpos($r[2], 'Plan anual: $190.000') !== false && end($r) === OFERTA, json_encode($r, JSON_UNESCAPED_UNICODE));
// Con el valor ya pasado, "Te pasamos el valor y…" no va (22-oct, Maxi: "Cómo se comenzaría?").
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['proceso']])]);
$r = turno('Como se comenzaria', $c, $cfg);
caso('el proceso con el precio ya dado arranca por el diseño', count($r) === 1 && str_starts_with($r[0], 'Si te interesa, te armamos sin cargo un primer diseño')
    && strpos($r[0], 'Te pasamos el valor') === false, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['envios', 'medios_pago_tienda']])]);
$r = turno('Cuánto sale? Y cómo son los envíos y los medios de pago de la tienda?', $c, $cfg);
caso('repetir el precio también contesta las dudas que lo acompañan', count($r) === 3 && $r[0] === $cfg['info']['envios']
    && $r[1] === $cfg['info']['medios_pago_tienda'] && strpos($r[2], 'Plan anual') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
oa([dc(['accion' => 'cotizar', 'solucion' => 'catalogo', 'info_claves' => ['envios', 'medios_pago_tienda'],
    'mensajes' => ['Entonces lo armamos como catálogo con pedido por WhatsApp']])]);
$r = turno('Solo quiero mostrar y que me pidan por WhatsApp. Cómo son los envíos y los pagos?', $c, $cfg);
caso('cambio de solución con mismo precio conserva las dudas, sin repetir los planes', count($r) === 3 && $r[0] === $cfg['info']['envios']
    && $r[1] === $cfg['info']['medios_pago_tienda'] && strpos(implode(' ', $r), 'Plan anual') === false, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'segunda_solucion' => 'tienda',
    'info_claves' => ['envios', 'medios_pago_tienda'], 'ficha' => ['rubro' => 'electricidad y vinos']])]);
$r = turno('Quiero una web de electricidad y otra para vender vinos. Cómo son los envíos y con qué me pueden pagar?', $c, $cfg);
caso('dos webs juntas no pierden las dudas', count($r) === 4 && $r[0] === $cfg['info']['envios']
    && $r[1] === $cfg['info']['medios_pago_tienda'] && strpos($r[2], 'Por las dos webs') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta', 'info_claves' => $clavesCuatro])]);
$r = turno('Dale, armala, pero antes contame lo del hosting, mantenimiento, si edito los productos y qué plataforma usan?', $c, $cfg);
caso('aceptar la demo con cuatro dudas → contesta todas antes del formulario', count($r) === 2 && strpos($r[0], 'WordPress') !== false && con_form([$r[1]])
    && ($c['comercial_pausa'] ?? '') === 'formulario', json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Quiere pagar ya'])]);
$r = turno('Te transfiero ahora, pasame los datos', $c, $cfg);
caso('después del formulario, lo que es para Pablo avisa una vez y frena el recordatorio hasta que él conteste', $r === [] && !empty($c['handoff_pendiente'])
    && ($c['comercial_pausa'] ?? '') === 'formulario' && (int)($c['form_duda_pablo_ts'] ?? 0) >= (int)($c['form_link_mandado_ts'] ?? 1), json_encode($r, JSON_UNESCAPED_UNICODE));

// Las reglas que agregan una respuesta prioritaria tampoco pueden borrar las otras.
$c = cv_cotizada('tienda');
foreach (['Lo cargan ustedes?' => 'carga_nosotros', 'Me hacés un descuento?' => 'descuento'] as $t => $esperada) {
    $d = wabot_comercial_normalizar(dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting', 'envios', 'medios_pago_tienda']]), $cfg);
    [$v] = wabot_comercial_validar($d, $t, $c, $cfg);
    caso("regla $esperada conserva todas las otras respuestas", count($v['info_claves']) === 4 && in_array($esperada, $v['info_claves'], true));
}
$d = wabot_comercial_normalizar(dc(['accion' => 'responder', 'solucion' => 'tienda', 'pago_unico' => true,
    'info_claves' => ['hosting', 'envios', 'medios_pago_tienda', 'plazos']]), $cfg);
[$v] = wabot_comercial_validar($d, 'Y el hosting del pago único?', $c, $cfg);
caso('hosting del pago único reemplaza la respuesta general sin perder las demás', $v['info_claves'] === ['hosting_pago_unico', 'envios', 'medios_pago_tienda', 'plazos']);
$cMuchos = $c;
wabot_ficha_actualizar($cMuchos, 'Tengo 500 productos');
$d = wabot_comercial_normalizar(dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting', 'envios', 'medios_pago_tienda']]), $cfg);
[$v] = wabot_comercial_validar($d, 'Tengo 500 productos', $cMuchos, $cfg);
caso('aviso de muchos productos conserva las tres dudas', count($v['info_claves']) === 4 && $v['info_claves'][0] === 'muchos_productos');
$d = wabot_comercial_normalizar(dc(['accion' => 'formulario', 'mensajes' => ['Una respuesta', 'Otra respuesta', 'La tercera respuesta']]), $cfg);
caso('los mensajes libres tampoco se recortan al mandar el formulario', count($d['mensajes']) === 3);

$faltaDos = ['ok' => false, 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'Faltan la plataforma y quién carga los productos']],
    'falta_contestar' => ['Qué plataforma usan?', 'Quién carga los productos?']];
$parcial = dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting']]);
$completa = dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting', 'plataformas', 'carga']]);
$c = cv_cotizada('tienda');
oa([$parcial, $completa], [$faltaDos]);
$r = turno('Incluye hosting? Qué plataforma usan? Quién carga los productos?', $c, $cfg);
caso('el revisor pide completar y la respuesta corregida resuelve todas las dudas', count($r) === 3
    && ($c['comercial_pendientes'] ?? null) === [] && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'corregida');

$c = cv_cotizada('tienda');
oa([$parcial, $parcial, $parcial], [$faltaDos, $faltaDos, $faltaDos]);
$r = turno('Incluye hosting? Qué plataforma usan? Quién carga los productos?', $c, $cfg);
caso('si no se corrige en tres intentos, sale lo que hay y conserva las dos dudas pendientes (9-nov: antes se frenaba y lo veía Pablo)', count($r) === 1 && mb_stripos($r[0], 'hosting') !== false
    && ($c['comercial_pendientes'] ?? []) === $faltaDos['falta_contestar'] && empty($c['comercial_pausa'])
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa', json_encode([$r, $c['comercial_pendientes'] ?? null], JSON_UNESCAPED_UNICODE));
caso('los pendientes llegan al contexto del turno siguiente', strpos(wabot_comercial_contexto('Hola', $c, $cfg), 'DUDAS QUE QUEDARON PENDIENTES') !== false
    && strpos(wabot_comercial_contexto('Hola', $c, $cfg), 'Quién carga los productos?') !== false);
// En el turno siguiente el modelo las contesta: solo se limpian tras una revisión satisfactoria.
oa([$completa]);
$r = turno('Y lo que te pregunté?', $c, $cfg);
// Es su segundo mensaje después de la oferta y se le contesta sin preguntarle nada: va también la repregunta de la demo (26-oct). El hosting ya salió y no se repite.
caso('al resolver pendientes verificados se limpian y no quedan arrastrados', count($r) === 3 && ($c['comercial_pendientes'] ?? null) === []
    && $r[2] === wabot_comercial_texto_confirmar_demo($cfg), json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
oa([$parcial, $completa], [$faltaDos, 'falla']);
$r = turno('Incluye hosting? Qué plataforma usan? Quién carga los productos?', $c, $cfg);
caso('si falla la segunda revisión, sale lo corregido pero la omisión conocida no se da por resuelta: sigue pendiente', count($r) === 3
    && ($c['comercial_pendientes'] ?? []) === $faltaDos['falta_contestar'] && empty($c['comercial_pausa']), json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
$c['comercial_pendientes'] = ['Quién carga los productos?'];
oa([$completa], ['falla']);
$r = turno('Y lo que te pregunté?', $c, $cfg);
caso('si falla la primera revisión con pendientes previos, la respuesta sale y los conserva pendientes (9-nov: antes derivaba el turno entero)', count($r) >= 3
    && ($c['comercial_pendientes'] ?? []) === ['Quién carga los productos?'] && empty($c['comercial_pausa'])
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa', json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv_cotizada('tienda');
oa([$parcial, dc(['accion' => 'humano', 'solucion' => 'tienda', 'motivo' => 'Pablo debe confirmar el caso'])], [$faltaDos]);
$r = turno('Incluye hosting? Qué plataforma usan? Quién carga los productos?', $c, $cfg);
caso('derivar durante la corrección conserva las preguntas para que Pablo las conteste', $r === []
    && ($c['comercial_pendientes'] ?? []) === $faltaDos['falta_contestar'] && strpos($c['comercial_motivo'], 'Pablo debe confirmar el caso') !== false);

$c = cv_cotizada('tienda');
$revInconsistente = $faltaDos; $revInconsistente['ok'] = true;
oa([$parcial, $parcial, $parcial], [$revInconsistente, $revInconsistente, $revInconsistente]);
$r = turno('Incluye hosting? Qué plataforma usan? Quién carga los productos?', $c, $cfg);
caso('ok=true no oculta un falta_contestar no vacío', count($r) === 1 && ($c['comercial_pendientes'] ?? []) === $faltaDos['falta_contestar']
    && ($c['comercial_ultimo']['revision']['estado'] ?? '') === 'dudosa', json_encode($r, JSON_UNESCAPED_UNICODE));

// 9-nov: Pablo contestó a mano → las dudas pendientes eran para él y el bot no las arrastra más.
$c = cv_cotizada('tienda');
$c['comercial_pendientes'] = ['Quién carga los productos?'];
wabot_conv_transcript($c, 'humano', 'Si son pocos los cargamos nosotros');
caso('si Pablo contesta a mano, las dudas pendientes del bot se limpian', ($c['comercial_pendientes'] ?? null) === []);

echo "— 17b. Lo que no hacemos y las dudas que se derivaban teniendo respuesta (9-nov) —\n";
caso('respuesta oficial no_hacemos: existe, corta, ofrecida al modelo y conocida por el revisor', mb_strlen((string)($cfg['info']['no_hacemos'] ?? '')) > 0 && mb_strlen((string)$cfg['info']['no_hacemos']) <= 260
    && in_array('no_hacemos', wabot_comercial_info_claves($cfg), true) && strpos(wabot_comercial_info($cfg), '- no_hacemos:') !== false
    && mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'no_hacemos') !== false && mb_stripos(wabot_comercial_reglas_resumen(), 'no_hacemos') !== false);
caso('la información comercial ya no manda a humano lo que no hacemos: publicidad, logos y flyers van con su respuesta oficial', strpos(wabot_comercial_info($cfg), 'LO QUE NO HACEMOS (no se deriva') !== false
    && preg_match('/LO QUE NO ES DE LISTA \(accion humano[^\n]*publicidad/u', wabot_comercial_info($cfg)) === 0);
caso('rastro de no_hacemos: lo que pidieron de verdad sí, «tengo fotos» no', wabot_info_clave_tiene_rastro('no_hacemos', 'Yo te digo el servicio q ofrezco y ustedes me hacen flyer o videos', ['transcript' => []])
    && wabot_info_clave_tiene_rastro('no_hacemos', 'También me pueden armar Spotify', ['transcript' => []])
    && !wabot_info_clave_tiene_rastro('no_hacemos', 'Tengo fotos de mis productos y quiero una tienda', ['transcript' => []]));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['no_hacemos']])]);
$r = turno('Yo te digo el servicio q ofrezco y ustedes me hacen flyer o videos?', $c, $cfg);
caso('pedir flyers o videos se contesta con no_hacemos y la charla sigue con el bot', count($r) >= 1 && $r[0] === $cfg['info']['no_hacemos'] && empty($c['comercial_pausa']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('las respuestas post-demo que preguntan antes ya se pueden pedir antes; las que dan por entregada la demo, no',
    in_array('google_difusion', wabot_comercial_info_claves($cfg), true) && in_array('dejo_de_pagar', wabot_comercial_info_claves($cfg), true) && in_array('cambios_demo', wabot_comercial_info_claves($cfg), true)
    && !in_array('material_web', wabot_comercial_info_claves($cfg), true) && !in_array('tiempo_entrega', wabot_comercial_info_claves($cfg), true)
    && in_array('material_web', wabot_comercial_info_claves($cfg, true), true));
caso('el índice duda → clave está en las instrucciones, y dejo_de_pagar dejó de ser motivo de humano', mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'Antes de decidir humano porque') !== false
    && mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'dominio_a_nombre, accesos, titularidad') !== false
    && mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'es una duda, no esto: respuesta oficial dejo_de_pagar') !== false);

$c = cv_cotizada('tienda');
oa([$parcial, $parcial], [$faltaDos, $faltaDos]);
$decision = wabot_comercial_decidir('Qué plataforma usan? Quién carga los productos?', $c, $cfg, 'sugerencia');
caso('sugerencias conserva el borrador con el aviso y las preguntas sin alterar la charla real', $decision['b']['accion'] === 'responder'
    && $decision['revision']['estado'] === 'dudosa' && $decision['b']['resumen']['pendientes'] === $faltaDos['falta_contestar']
    && empty($c['comercial_pendientes']));
wabot_comercial_efectos_aplicar($c, $decision['b']['mensajes'], $decision['b']['resumen'], $cfg);
caso('aplicar los efectos de una sugerencia conserva las preguntas pendientes', $c['comercial_pendientes'] === $faltaDos['falta_contestar']);

$c = cv_cotizada('tienda');
$c['comercial_cotizacion']['anual'] = '$250.000';
$c['comercial_cotizacion']['mensual'] = '$35.000';
$c['precio_cotizado'] = '$250.000';
$c['mensualidad_cotizada'] = '$35.000';
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['pago', 'envios']])]);
$r = turno('Cuánto sale? Cómo se paga y cómo son los envíos?', $c, $cfg);
caso('las dudas con montos usan la cotización histórica, no los precios de lista', strpos(implode(' ', $r), '$35.000') !== false
    && strpos(implode(' ', $r), '$250.000') !== false && strpos(implode(' ', $r), '$190.000') === false
    && strpos(implode(' ', $r), '{') === false, json_encode($r, JSON_UNESCAPED_UNICODE));

$c = cv();
wabot_conv_transcript($c, 'bot', $cfg['comercial']['pregunta_turnos']);
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'info_claves' => ['plazos', 'medios_pago'], 'ficha' => ['rubro' => 'peluquería']])]);
$r = turno('Tengo una peluquería. Qué costo tiene, cuánto tarda y qué medios de pago aceptan?', $c, $cfg);
caso('la comparación con y sin reservas conserva ambas dudas (juntas en un mensaje) y todavía no ofrece la demo', count($r) === 4
    && strpos($r[0], '7 días') !== false && strpos($r[0], $cfg['info']['medios_pago']) !== false && !in_array(OFERTA, $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));

$sinLista = ['falta' => [], 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'Falta el hosting'], ['tipo' => 'no_contesta', 'detalle' => 'Falta el panel']]];
caso('si el revisor no da lista, se conservan todos los detalles de omisiones', wabot_comercial_revision_pendientes($sinLista) === ['Falta el hosting', 'Falta el panel']);

$c = cv_cotizada('tienda');
$c['comercial_pendientes'] = ['Quién carga los productos?'];
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta']), dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta', 'info_claves' => ['carga']])],
    [['ok' => false, 'problemas' => [], 'falta_contestar' => ['Quién carga los productos?']]]);
$r = turno('Dale', $c, $cfg);
caso('un formulario solo también se revisa si había una duda pendiente', count($GLOBALS['OA_REVISIONES']) === 2
    && count($r) === 2 && strpos($r[0], 'panel') !== false && con_form($r) && ($c['comercial_pendientes'] ?? null) === [], json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 15. Charlas del 22-oct —\n";
// Geo es acá: tras la oferta le preguntamos otra cosa, contó que no abrió y un "Ok" a "Somos de Tigre…" mandaba el formulario.
$c = cv_cotizada('tienda');
wabot_conv_transcript($c, 'cliente', 'No hay nada funcionando');
wabot_conv_transcript($c, 'bot', 'Te referís a que el lugar todavía no está funcionando o a que no tenés una web?');
wabot_conv_transcript($c, 'cliente', 'No abrimos... pensaba mes que viene. Ustedes en donde estan?');
wabot_conv_transcript($c, 'bot', $cfg['info']['ubicacion']);
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Ok', $c, $cfg);
caso('un "Ok" con la charla en otro tema no manda el formulario: pregunta si quiere la demo', count($r) === 1 && !con_form($r) && strpos($r[0], 'demo') !== false
    && empty($c['link_form_enviado']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('esa repregunta es un texto fijo: no pasa por el revisor (con GPT real la frenaba)', count($GLOBALS['OA_REVISIONES']) === 0);
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Sí, dale', $c, $cfg);
caso('y el sí a esa pregunta manda el formulario', count($r) === 1 && con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
wabot_conv_transcript($c, 'cliente', 'Y el hosting?');
wabot_conv_transcript($c, 'bot', $cfg['info']['hosting']);
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Dale', $c, $cfg);
caso('con la oferta abierta (aclaramos una duda sin preguntar nada), el "dale" sigue aceptando', count($r) === 1 && con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));

// nicolas (poda en altura) pidió marketing y publicidad: se lo pasaba a Pablo; a Patri, con lo mismo, se le contestaba.
$c = cv();
wabot_conv_transcript($c, 'bot', $cfg['bienvenida']);
oa([dc(['accion' => 'humano', 'solucion' => 'sin_definir', 'motivo' => 'Busca marketing y publicidad para poda en altura, no una web']),
    dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'info_claves' => ['marketing'],
        'mensajes' => ['Buenísimo. Podemos armarte una web para mostrar tus servicios de poda en altura y contacto directo por WhatsApp'], 'ficha' => ['rubro' => 'tu servicio de poda en altura']])]);
$r = turno('Me dedico a la poda en altura y quiero hacer marketing, publicidad. Me gustaría asesorarme', $c, $cfg);
caso('pedir publicidad no se deriva: se le pide al modelo que conteste y siga con la web', count(pedidos()) === 2 && in_array($cfg['info']['marketing'], $r, true)
    && strpos(implode(' ', $r), 'Plan anual') !== false && ($c['comercial_pausa'] ?? '') !== 'humano', json_encode($r, JSON_UNESCAPED_UNICODE));
caso('el motivo de la corrección llega al modelo', strpos(json_encode(pedidos()[1]['input'] ?? [], JSON_UNESCAPED_UNICODE), 'respuesta oficial marketing') !== false);
caso('las instrucciones dicen que gastronomía es tienda sin preguntar y que publicidad no se deriva',
    strpos(wabot_comercial_instrucciones_comportamiento(), '"gastronomía" a secas') !== false
    && strpos(wabot_comercial_instrucciones_comportamiento(), 'Pedir publicidad, marketing') !== false
    && strpos(wabot_comercial_instrucciones_comportamiento(), 'DESPUÉS DE PEDIR LOS DATOS') !== false);   // 9-nov: antes «DESPUÉS DEL FORMULARIO»

echo "\n— 26-oct: el número que elige es el del bloque con el pago único primero —\n";
$bloque = planes('informativa', '$140.000', '$20.000');
$cvNum = ['precio_dado' => true, 'transcript' => [['q' => 'bot', 't' => "Podés elegir entre dos planes:\n\n1) Plan anual: \$140.000\n2) Plan mensual: \$20.000", 'ts' => time() - 9000], ['q' => 'bot', 't' => $bloque, 'ts' => time() - 60]]];
caso('lo último que vio fue el bloque nuevo: "1) Pago único" primero', wabot_modalidades_unico_primero($cvNum) && !wabot_modalidades_anual_primero($cvNum));
caso('"la 1" es el pago único, "2" el anual, "el 3" el mensual', wabot_modalidad_elegida_en('la 1', true, 'unico') === 'propia'
    && wabot_modalidad_elegida_en('2', true, 'unico') === 'unico' && wabot_modalidad_elegida_en('el 3', true, 'unico') === 'mensual');
$cvViejo = ['precio_dado' => true, 'transcript' => [$cvNum['transcript'][0]]];
caso('una charla que solo vio el de antes sigue con 1 anual, 2 mensual', !wabot_modalidades_unico_primero($cvViejo) && wabot_modalidades_anual_primero($cvViejo)
    && wabot_modalidad_elegida_en('1', true, wabot_modalidades_anual_primero($cvViejo)) === 'unico');
$cvAnota = $cvNum + ['tipo' => 'landing'];
wabot_modalidad_anotar('la 1', $cvAnota, $cfg);
caso('al anotarla, "la 1" queda como pago único y web propia', ($cvAnota['modalidad_elegida'] ?? '') === 'propia' && !empty($cvAnota['quiere_web_propia']), json_encode(array_intersect_key($cvAnota, array_flip(['modalidad_elegida', 'quiere_web_propia']))));
$sinUnico = wabot_comercial_planes_texto('cursos', ['plan' => 'internacional', 'anual' => '$240.000', 'mensual' => '$40.000', 'unico' => ''], $cfg);
caso('una cotización sin pago único (la internacional ya dada) sale con el bloque de antes', str_starts_with($sinUnico, 'Podés elegir entre dos planes:') && strpos($sinUnico, 'Pago único') === false, $sinUnico);

echo "\n— 16. Charlas del 26/27-oct —\n";
// Pau (abogada): "los clientes no llegan" se llevó "Publicidad y redes no hacemos" sin haber pedido publicidad.
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'info_claves' => ['marketing'],
        'mensajes' => ['Buenísimo. Podemos armarte una web para presentar las especialidades de los estudios y el contacto por WhatsApp'],
        'ficha' => ['rubro' => 'tus estudios jurídicos', 'que_vende' => 'servicios jurídicos']])]);
$r = turno('Soy abogada, tenemos cinco estudios en dos provincias y los clientes no llegan', $c, $cfg);
caso('una respuesta oficial angosta que nadie pidió (marketing) no sale: quedan la propuesta y el precio', count($r) === 3 && !in_array($cfg['info']['marketing'], $r, true)
    && in_array('sin_rastro', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'info_claves' => ['marketing'], 'mensajes' => ['Buenísimo. Podemos armarte una web para tu estudio'],
        'ficha' => ['rubro' => 'tu estudio jurídico', 'que_vende' => 'servicios jurídicos']])]);
$r = turno('Soy abogada. Hacen publicidad en redes también?', $c, $cfg);
caso('si la pidió, la respuesta oficial marketing sale', in_array($cfg['info']['marketing'], $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));

// Acompañar(te): "Hoy debería ser plan mensual" era aceptar la demo; el modelo la desalentaba y el formulario lo mandó Pablo.
$c = cv_cotizada('cursos');
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'mensajes' => ['Te entiendo. No hace falta que decidas una inversión ahora']])]);
$r = turno("Hoy debería ser plan mensual\nNecesito trabajar y generar ingresos", $c, $cfg);
caso('elegir un plan después del precio es aceptar la demo: confirmación del plan + formulario, sin el desaliento del modelo', count($r) === 2
    && $r[0] === 'Perfecto, anotamos el plan mensual' && con_form([$r[1]]) && !empty($c['link_form_enviado']) && ($c['modalidad_elegida'] ?? '') === 'mensual'
    && in_array('plan_elegido_formulario', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
// En vivo (27-oct, nutricionista): el modelo ya elegía el formulario con "Prefiero el mensual", pero el plan no se anotaba ni salía el acuse.
$c = cv_cotizada('informativa');
oa([dc(['accion' => 'formulario', 'solucion' => 'informativa', 'mensajes' => []])]);
$r = turno('Prefiero el mensual', $c, $cfg);
caso('si el modelo ya eligió el formulario, el plan igual se anota y sale el acuse', count($r) === 2
    && $r[0] === 'Perfecto, anotamos el plan mensual' && con_form([$r[1]]) && ($c['modalidad_elegida'] ?? '') === 'mensual', json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'mensajes' => []])]);
$r = turno('Dale, armala', $c, $cfg);
caso('y un sí sin plan sigue mandando solo el formulario', count($r) === 1 && con_form($r) && empty($c['modalidad_elegida']), json_encode($r, JSON_UNESCAPED_UNICODE));
foreach (['Hoy debería ser plan mensual' => 'mensual', 'me quedo con el anual' => 'unico', 'la 1' => 'propia', 'Voy con el pago único' => 'propia', 'Dale, el mensual' => 'mensual'] as $t => $esp) {
    caso("«{$t}» elige $esp", wabot_comercial_elige_plan($t, $c) === $esp, (string)wabot_comercial_elige_plan($t, $c));
}
foreach (['cuánto sale el plan mensual?', 'el mensual no me sirve', 'quiero saber del pago único', 'el mensual incluye el hosting?', 'mensual o anual me da igual', 'Bueno'] as $t) {
    caso("«{$t}» no elige nada", wabot_comercial_elige_plan($t, $c) === null, (string)wabot_comercial_elige_plan($t, $c));
}

// Tomás (academia de medicina): cuatro turnos de dudas después del precio y nunca le llegó el formulario.
$c = cv_cotizada('cursos');
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting']])]);
$r = turno('Buenísimo. Y el hosting va incluido?', $c, $cfg);
caso('la primera duda después de la oferta se contesta sola', $r === [$cfg['info']['hosting']], json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['plazos']])]);
$r = turno('Y cuánto tardan en hacerla?', $c, $cfg);
caso('a la segunda, después de contestar, se le vuelve a ofrecer la demo una vez', count($r) === 2 && $r[0] === $cfg['info']['plazos']
    && $r[1] === wabot_comercial_texto_confirmar_demo($cfg) && !empty($c['comercial_reoferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['mantenimiento']])]);
$r = turno('Y el mantenimiento qué incluye?', $c, $cfg);
caso('no se la vuelve a ofrecer dos veces', $r === [$cfg['info']['mantenimiento']], json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'esperar', 'solucion' => 'cursos'])]);
$r = turno('Dale', $c, $cfg);
caso('y el sí a esa repregunta manda el formulario', count($r) === 1 && con_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('cursos');
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting'], 'mensajes' => ['Vos manejarías los cursos desde el panel. Querés que te cuente cómo se cargan los videos?']])]);
turno('Y el hosting?', $c, $cfg);
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'mensajes' => ['Los subís desde el panel, uno por curso, y te consulto: los querés con acceso por alumno?']])]);
$r = turno('Sí, contame', $c, $cfg);
caso('si en el turno le preguntamos otra cosa, no se le vuelve a ofrecer la demo encima', count($r) === 1 && empty($c['comercial_reoferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));

// Tomás también: el texto del pago único dos veces en tres minutos; Ceci: "no usamos Tiendanube" dos veces seguidas.
$c = cv_cotizada('cursos');
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting']])]);
turno('Y el hosting va incluido?', $c, $cfg);
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting'], 'mensajes' => ['Como te decía, va incluido en el plan y lo renovamos nosotros']])]);
$r = turno('Pero el hosting lo pago aparte o va con el plan?', $c, $cfg);
caso('una respuesta oficial recién mandada no se repite tal cual: queda la aclaración del modelo', !in_array($cfg['info']['hosting'], $r, true)
    && ($r[0] ?? '') === 'Como te decía, va incluido en el plan y lo renovamos nosotros', json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting']])]);
$r = turno('No entendí lo del hosting', $c, $cfg);
caso('si es lo único que hay para decirle, sale igual', $r === [$cfg['info']['hosting']], json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting'], 'mensajes' => ['Claro, te lo paso de nuevo']])]);
$r = turno('Pasame de nuevo lo del hosting', $c, $cfg);
caso('si pide que se lo repitamos, va aunque haya salido hace nada', in_array($cfg['info']['hosting'], $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));

// Tomás: tres oficiales y dos del modelo salían como cinco mensajes seguidos.
$c = cv_cotizada('cursos');
oa([dc(['accion' => 'responder', 'solucion' => 'cursos', 'info_claves' => ['hosting', 'que_es_hosting', 'mantenimiento'],
        'mensajes' => ['Todo bien, gracias! No hay problema, te aclaro la diferencia', 'Vos manejarías los cursos y videos desde el panel; los cambios de diseño nos los pedís a nosotros']])]);
$r = turno('[audio] Hola, todo bien? Entiendo que el hosting es el almacenamiento, no? Y qué sería el mantenimiento? Y pagando el total manejaría todo yo?', $c, $cfg);
caso('tres oficiales y dos del modelo no salen como cinco mensajes: las oficiales van juntas', count($r) === 3, json_encode($r, JSON_UNESCAPED_UNICODE));

// Eliana (1-nov, lencería): tres oficiales al cotizar + propuesta, precio y demo salían como seis mensajes seguidos.
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['no_se_nada', 'logo', 'proceso'],
        'mensajes' => ['Podemos armarte una tienda online para vender la lencería'], 'ficha' => ['que_vende' => 'lencería']])]);
$r = turno('[audio] Estamos en cero, el rubro es lencería. Oriéntenme en valores, y si ustedes hacen el logo, cómo se manejan', $c, $cfg);
caso('tres oficiales al cotizar van juntas en un mensaje, antes de la propuesta y el precio', count($r) === 4
    && strpos($r[0], $cfg['info']['no_se_nada']) === 0 && strpos($r[0], $cfg['info']['logo']) !== false && strpos($r[0], 'primer diseño') !== false
    && strpos($r[1], 'lencería') !== false && end($r) === OFERTA, json_encode($r, JSON_UNESCAPED_UNICODE));

// Mary (1-nov, Natura y Avon): envíos y qué incluye al cotizar + propuesta, precio y demo salían como cinco mensajes.
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['envios', 'logo'],
        'mensajes' => ['Podemos armarte una tienda online para vender tus productos Natura y Avon'], 'ficha' => ['que_vende' => 'productos Natura y Avon']])]);
$r = turno("Hola como estas\nMe dedico a vender productos Natura y avon\nquiero expandir mi negocio con envíos en caba y amba\nquiero saber si me hacen el logo", $c, $cfg);
caso('dos oficiales al cotizar también van juntas: cuatro mensajes, no cinco', count($r) === 4
    && strpos($r[0], 'Correo Argentino') !== false && strpos($r[0], $cfg['info']['logo']) !== false && strpos($r[1], 'Natura') !== false && end($r) === OFERTA,
    json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['envios', 'que_incluye'],
        'mensajes' => ['Podemos armarte una tienda online para vender tus productos Natura y Avon'], 'ficha' => ['que_vende' => 'productos Natura y Avon']])]);
$r = turno("Me dedico a vender productos Natura y avon, con envíos en caba y amba. Cuánto cuesta y qué trae el paquete?", $c, $cfg);
caso('«qué trae el paquete» con el precio en el mismo turno: el bloque de planes ya lo dice, la respuesta oficial no sale antes',
    count($r) === 4 && strpos(implode("\n", $r), $cfg['info']['que_incluye']) === false && strpos($r[0], 'Correo Argentino') !== false && end($r) === OFERTA,
    json_encode($r, JSON_UNESCAPED_UNICODE));

// Al derivar, el bot sigue en silencio (Pablo, 27-oct: "que se siga callando").
$c = cv();
oa([dc(['accion' => 'humano', 'solucion' => 'crm', 'motivo' => 'Pide un CRM'])]);
$r = turno('Necesito un CRM', $c, $cfg);
caso('al derivar no sale nada: lo sigue Pablo', $r === [] && ($c['comercial_pausa'] ?? '') === 'humano' && !isset($c['comercial_aviso_humano_ts']));

// Sabrina (Instagram): "no puedo abrir el link" quedó sin respuesta.
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
turno('Dale', $c, $cfg);
oa([]);
$r = turno('Buenas tardes gente, no puedo abrir el link', $c, $cfg);
caso('"no puedo abrir el link" → se reenvía el mismo link sin gastar un turno del modelo, y Pablo queda avisado', count($r) === 1 && con_form($r) && count(pedidos()) === 0
    && !empty($c['handoff_pendiente']) && !empty($c['form_duda_pablo_ts']) && ($c['comercial_ultimo']['ajustes'] ?? []) === ['link_no_abre'], json_encode($r, JSON_UNESCAPED_UNICODE));
foreach (['No me abre el link del formulario', 'el link no anda', 'no me carga la página del formulario', 'No me llegó el formulario', 'el enlace me da error'] as $t) {
    caso("«{$t}» es el link que no abre", wabot_comercial_link_no_abre($t));
}
foreach (['Ya lo completé', 'no quiero el formulario ahora', 'lo lleno más tarde', 'Qué formulario?', 'no entendí el formulario'] as $t) {
    caso("«{$t}» no", !wabot_comercial_link_no_abre($t));
}
// Miriam (2-nov): "No puedo ingresar", citando el mensaje del formulario, quedó sin respuesta.
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
turno('La 2da opción', $c, $cfg);
$filas = $c['transcript'];
$idForm = 'wamid.FORM' . count($filas);
$c['transcript'][count($filas) - 1]['id'] = $idForm;   // el mensaje del link, con su id de WhatsApp
oa([]);
caso('sin la palabra link no alcanza si no hay charla', !wabot_comercial_link_no_abre('No puedo ingresar'));
wabot_conv_transcript($c, 'cliente', 'No puedo ingresar');
$c['transcript'][count($c['transcript']) - 1]['cita'] = $idForm;
$c['ultimo_cliente_ts'] = time();
$r = wabot_salida_preparar(wabot_responder('No puedo ingresar', $c, $cfg), $c, $cfg);
foreach ((array)$r as $m) wabot_conv_transcript($c, 'bot', wabot_respuesta_texto_transcript((string)$m));
caso('"No puedo ingresar" citando el link del formulario → se le reenvía el link y Pablo queda avisado', count($r) === 1 && con_form($r) && count(pedidos()) === 0
    && !empty($c['handoff_pendiente']) && ($c['comercial_ultimo']['ajustes'] ?? []) === ['link_no_abre'], json_encode($r, JSON_UNESCAPED_UNICODE));
oa([]);
$r = turno('Sigue sin abrir el link', $c, $cfg);
caso('si después del reenvío sigue sin entrar, no se le manda otro link igual: lo ve Pablo', $r === [] && count(pedidos()) === 0
    && !empty($c['handoff_pendiente']) && ($c['comercial_ultimo']['ajustes'] ?? []) === ['link_no_abre_otra_vez'], json_encode($r, JSON_UNESCAPED_UNICODE));
$cLink = ['transcript' => [['q' => 'bot', 't' => 'Para hacer la demo, solo tendrías que llenar este formulario: https://gokywebs.com/form/', 'id' => 'wamid.F'],
                           ['q' => 'cliente', 't' => 'x']]];
foreach (['No puedo ingresar', 'no me abre', 'No lo puedo abrir', 'no me deja entrar'] as $t) {
    caso("«{$t}» justo después del link del formulario es el link que no abre", wabot_comercial_link_no_abre($t, $cLink));
}
foreach (['No puedo ahora, lo hago más tarde', 'no puedo', 'no entiendo', 'Si'] as $t) {
    caso("«{$t}» después del link, no", !wabot_comercial_link_no_abre($t, $cLink));
}
$cOtra = ['transcript' => [['q' => 'bot', 't' => 'Si te interesa, te preparamos una demo gratis', 'id' => 'wamid.O'], ['q' => 'cliente', 't' => 'x']]];
caso('«No puedo ingresar» después de otro mensaje que no es el link, no', !wabot_comercial_link_no_abre('No puedo ingresar', $cOtra));
// El saludo duplicado: 8 de las 13 correcciones del revisor del 26-oct eran "Muy bien, gracias. Bien, gracias!" o volver a saludar.
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Todo bien, gracias! Podemos armarte una tienda online para tus perfumes'], 'ficha' => ['que_vende' => 'perfumes']])]);
$r = turno('Hola, cómo estás? Vendo perfumes', $c, $cfg);
caso('si el modelo ya contestó cómo está, no se le antepone otro "Muy bien, gracias"', str_starts_with((string)($r[0] ?? ''), 'Todo bien, gracias!') && strpos((string)($r[0] ?? ''), 'Muy bien') === false
    && !empty($c['saludo_devuelto']), $r[0] ?? '');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['hosting'], 'mensajes' => ['Hola, buenas tardes! Cualquier otra duda me decís']])]);
$r = turno('Y el hosting?', $c, $cfg);
caso('ya saludado, el "Hola, buenas tardes!" del modelo se saca', ($r[1] ?? '') === 'Cualquier otra duda me decís', json_encode($r, JSON_UNESCAPED_UNICODE));
caso('un mensaje de sistema de WhatsApp no se contesta; el texto, la foto y el request_welcome sí', wabot_wa_tipo_ignorado('system')
    && !wabot_wa_tipo_ignorado('text') && !wabot_wa_tipo_ignorado('image') && !wabot_wa_tipo_ignorado('request_welcome'));
caso('las instrucciones traen las reglas del 26/27-oct', mb_stripos($ins, 'hoy debería ser plan mensual') !== false && mb_stripos($ins, 'Toowebs') !== false
    && mb_stripos($ins, 'Transmisiones en vivo') !== false && mb_stripos($ins, 'EN ESE MISMO TURNO') !== false && mb_stripos($ins, 'NO preguntes por turnos') !== false);


// 4-nov: Johana pregunta por las clases en vivo y luego dice que vuelve a la tarde.
$c = cv_cotizada('cursos');
$c['transcript'][] = ['q' => 'cliente', 't' => 'Puedo dar las clases en vivo?', 'ts' => time()];
$c['transcript'][] = ['q' => 'cliente', 't' => 'Te contacto esta tarde', 'ts' => time()];
$mal = dc(['accion' => 'responder', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'mensajes' => ['Dale, hablamos esta tarde']]);
$bien = dc(['accion' => 'responder', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'mensajes' => ['Sí, podés dar acceso desde la web a tus clases en vivo por Zoom o Meet. Dale, hablamos esta tarde']]);
oa([$mal, $bien], [['ok' => false, 'problemas' => [['tipo' => 'no_contesta', 'detalle' => 'No respondió sobre las clases en vivo']], 'falta_contestar' => ['clases en vivo']], ['ok' => true, 'problemas' => [], 'falta_contestar' => []]]);
$r = turno('Te contacto esta tarde', $c, $cfg);
$payload = json_encode(pedidos(), JSON_UNESCAPED_UNICODE);
caso('la pregunta anterior llega al modelo y al revisor aunque el disparador sea la despedida', str_contains($payload, 'Puedo dar las clases en vivo?') && count(pedidos()) === 2 && str_contains(implode(' ', $r), 'Zoom o Meet'), json_encode($r));
$c = cv();
oa([dc(['accion' => 'cotizar', 'solucion' => 'cursos', 'modalidad_clases' => 'virtual', 'ficha' => ['que_vende' => 'clases virtuales de cocina'], 'mensajes' => ['Podemos armarte una web con acceso para tus alumnos a las clases y materiales desde la plataforma']])]);
$r = turno('Doy clases virtuales de cocina', $c, $cfg);
caso('virtuales implica enseñar desde la web sin volver a preguntar ni quitar el acceso de alumnos', count(pedidos()) === 1 && ($r[1] ?? '') === planes('panel', '$190.000', '$30.000'), json_encode($r));
$c = cv_cotizada('tienda');
$c['ficha']['cantidad_productos'] = 30;
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'info_claves' => ['carga_nosotros']])]);
$r = turno('Son 30 productos, los cargan ustedes?', $c, $cfg);
caso('exactamente 30 productos se cargan sin costo', str_contains(implode(' ', $r), 'sin costo') && !str_contains(implode(' ', $r), 'costo adicional'), json_encode($r));

foreach ((array)glob($tmp . '/uso/*') as $f) @unlink($f);
@rmdir($tmp . '/uso'); @rmdir($tmp);
echo "\n— Revisión del 10-nov: wasap, «referido a» y el precio que no salía —\n";
foreach (['Por washapt los turnos', 'por wasap', 'por watsap', 'por wasapp', 'por wathsapp', 'por whasapp', 'x wp nomas'] as $tW) {
    caso("«{$tW}» contesta la pregunta de los turnos", wabot_comercial_contesta_turnos($tW));
}
caso('«todo referido a Salud» no es un conocido', !wabot_texto_es_conocido('Hago venta por Mercado Libre de descartables Hospitalarios y accesorios (todo referido a Salud) y todo venta libre'));
caso('«vengo referido por Juan» y «tengo un referido para vos» siguen siéndolo', wabot_texto_es_conocido('Hola, vengo referido por Juan')
    && wabot_texto_es_conocido('soy un referido de Marta') && wabot_texto_es_conocido('Tengo un referido para vos'));
caso('pedir el precio otra vez, con otras palabras', wabot_comercial_pide_precio_otra_vez('Pero queria tener una idea de lo que sale una página')
    && wabot_comercial_pide_precio_otra_vez('Que precio tiene esto') && wabot_comercial_pide_precio_otra_vez('a cuanto sale?')
    && !wabot_comercial_pide_precio_otra_vez('Solo quiero mostrar los productos, nada más') && !wabot_comercial_pide_precio_otra_vez('Dale, me interesa'));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => [], 'motivo' => 'Pide nuevamente el precio; repetir los planes'])]);
$r = turno('Pero queria tener una idea de lo que sale una página', $c, $cfg);
caso('con el precio ya dado, lo vuelve a pedir y el modelo no manda nada: salen los planes', count($r) >= 1 && str_contains(implode(' ', $r), '$')
    && in_array('repite_planes', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda', 'mensajes' => []])]);
$r = turno('Gracias, lo veo', $c, $cfg);
caso('un acuse con el precio ya dado no repite los planes', !str_contains(implode(' ', $r), '$'), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
wabot_conv_transcript($c, 'bot', 'Hola! Hacemos páginas web a medida. Te consulto, a qué te dedicás o qué vendés?');
$c['rubro_preguntado'] = true;
oa([dc(['accion' => 'cotizar', 'solucion' => 'sin_definir', 'mensajes' => [], 'motivo' => 'Pidió precio y ya se le preguntó el rubro'])]);
$r = turno('Q sale', $c, $cfg);
caso('«Q sale» sin rubro y con el rubro ya preguntado: no queda en silencio', count($r) === 1 && $r[0] === (string)$cfg['info']['precio_sin_rubro'], json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Te la armamos integrada con Mercado Libre.']]),
    dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Te la armamos con facturación electrónica incluida.']])]);
$r = turno('Que precio tiene esto', $c, $cfg);
caso('el texto del modelo se rechaza dos veces y preguntaba el precio: salen los planes, sin su texto', str_contains(implode(' ', $r), '$')
    && !str_contains(implode(' ', $r), 'facturación') && !str_contains(implode(' ', $r), 'Mercado Libre'), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Te la armamos integrada con Mercado Libre.']]),
    dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Te la armamos con facturación electrónica incluida.']])]);
$r = turno('Se puede conectar con mi sistema de stock del local?', $c, $cfg);
caso('si no queda nada aprobado para decir, se calla y queda pendiente para Pablo', $r === [] && !empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));

echo "\n— Revisión del 10-nov: una pregunta no posterga, datos que no son de un proveedor —\n";
caso('una pregunta con «más adelante» no posterga', !wabot_comercial_posterga_fuera_de_pregunta('Y más adelante puedo agregar productos?')
    && !wabot_comercial_posterga_fuera_de_pregunta('cuando tenga las fotos se pueden cambiar?'));
caso('postergar y preguntar «te parece bien?» sí posterga (Marcela, 1-nov)', wabot_comercial_posterga_fuera_de_pregunta('Dejame q arme nombre texto y te contesto entre lunes y martes. Te parece bien?')
    && wabot_comercial_posterga_fuera_de_pregunta('Lo hablo con mi socio y te aviso'));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Sí, los productos los podés sumar cuando quieras desde tu panel.']])]);
turno('Y más adelante puedo agregar productos?', $c, $cfg);
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Dale', $c, $cfg);
caso('«Dale» después de una pregunta con «más adelante»: es el sí a la demo, sale el formulario', con_form($r) || count(array_filter($r, fn($m) => str_contains((string)$m, 'Para armar la demo'))) > 0, json_encode($r, JSON_UNESCAPED_UNICODE));
caso('«ya pagué el dominio» no es un cliente nuestro', wabot_contexto_consulta('Ya tengo pagado el dominio y quisiera conservarlo', cv()) === null
    && wabot_contexto_consulta('Ya pagué el dominio, es dulcetentacion.com.ar', cv()) === null);
caso('«ya pagué la renovación del hosting» sí', wabot_contexto_consulta('Hola, ya pagué la renovación del hosting', cv()) === 'cliente_existente'
    && wabot_contexto_consulta('ya te pagué, fijate', cv()) === 'cliente_existente');

echo "\n— Revisión del 10-nov: lo que no salió no se da por enviado —\n";
$c = cv();
$antes = $c;
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online.'], 'ficha' => ['que_vende' => 'ropa']])]);
$r = turno('Vendo ropa', $c, $cfg);
caso('el turno cotizó (precio dado y oferta hecha)', !empty($c['precio_dado']) && !empty($c['comercial_oferta_ts']) && count($r) >= 3);
$todo = $c;
// En el webhook lo que no sale no se anota en la charla: acá se sacan los renglones que anotó turno().
$c['transcript'] = array_values(array_filter($c['transcript'], fn($f) => ($f['q'] ?? '') !== 'bot'));
$hecho = wabot_comercial_deshacer_no_enviados($c, $antes, [], $r, $cfg, 'fallo');
caso('no salió nada: la charla no queda como «precio dado» y pasa a pendiente', empty($c['precio_dado']) && wabot_comercial_cotizacion($c, $cfg) === null
    && empty($c['comercial_oferta_ts']) && !empty($c['handoff_pendiente']) && in_array('precio', $hecho, true),
    json_encode([$hecho, $c['precio_dado'] ?? null, wabot_comercial_cotizacion($c, $cfg), $c['comercial_oferta_ts'] ?? null, $c['handoff_pendiente'] ?? null], JSON_UNESCAPED_UNICODE));
$c = $todo;
$hecho = wabot_comercial_deshacer_no_enviados($c, $antes, array_slice($r, 0, count($r) - 1), [end($r)], $cfg, 'descartado');
caso('salió el precio y se descartó la oferta: el precio queda, la oferta no', !empty($c['precio_dado']) && wabot_comercial_cotizacion($c, $cfg) !== null
    && empty($c['comercial_oferta_ts']) && ($c['fase'] ?? '') === 'precio' && $hecho === ['oferta'], json_encode([$hecho, $c['fase'] ?? null]));
caso('descartar no deja la charla pendiente para Pablo', empty($c['handoff_pendiente']));
$c = $todo;
caso('si salió todo no se toca nada', wabot_comercial_deshacer_no_enviados($c, $antes, $r, [], $cfg, 'fallo') === [] && $c === $todo);
$c = cv_cotizada();
$antes = $c;
oa([dc(['accion' => 'formulario', 'solucion' => 'tienda', 'intencion' => 'acepta'])]);
$r = turno('Dale, armala', $c, $cfg);
caso('el turno mandó el formulario', con_form($r) && !empty($c['link_form_enviado']) && ($c['comercial_pausa'] ?? '') === 'formulario');
$hecho = wabot_comercial_deshacer_no_enviados($c, $antes, [], $r, $cfg, 'descartado');
caso('el formulario que no salió no queda como mandado', empty($c['link_form_enviado']) && ($c['comercial_pausa'] ?? '') !== 'formulario' && empty($c['form_link_mandado_ts'])
    && !empty($c['precio_dado']) && in_array('formulario', $hecho, true), json_encode($hecho));

echo "\n— Revisión del 10-nov: aviso cuando Meta rechaza los envíos —\n";
$GLOBALS['WABOT_TEST_ENVIO_FALLOS_ARCHIVO'] = sys_get_temp_dir() . '/wabot-test-envio-fallos-' . getmypid() . '.json';
@unlink($GLOBALS['WABOT_TEST_ENVIO_FALLOS_ARCHIVO']);
$a = wabot_envio_resultado('instagram', false, 401, '{"error":{"message":"Error validating access token","type":"OAuthException","code":190}}');
caso('token rechazado: avisa al primer envío', is_array($a) && str_contains($a[0], 'Instagram') && str_contains($a[1], 'token'), json_encode($a, JSON_UNESCAPED_UNICODE));
caso('y no vuelve a avisar enseguida', wabot_envio_resultado('instagram', false, 401, '') === null);
caso('otro error: recién a la tercera falla seguida', wabot_envio_resultado('whatsapp', false, 500, '') === null && wabot_envio_resultado('whatsapp', false, 0, '') === null
    && is_array($a = wabot_envio_resultado('whatsapp', false, 500, '')) && str_contains($a[0], 'WhatsApp'), json_encode($a, JSON_UNESCAPED_UNICODE));
wabot_envio_resultado('whatsapp', true);
$estadoEnvio = json_decode((string)file_get_contents($GLOBALS['WABOT_TEST_ENVIO_FALLOS_ARCHIVO']), true);
caso('un envío que sale bien limpia la cuenta', (int)($estadoEnvio['whatsapp']['n'] ?? -1) === 0 && (int)($estadoEnvio['instagram']['n'] ?? 0) === 2);
@unlink($GLOBALS['WABOT_TEST_ENVIO_FALLOS_ARCHIVO']);
unset($GLOBALS['WABOT_TEST_ENVIO_FALLOS_ARCHIVO']);

echo "\n— La descripción de una foto no cierra a un cliente como proveedor (10-dic) —\n";
$desc10 = 'Mandó una captura de una página web de una agencia de marketing digital, con servicios de redes sociales y diseño web y un botón "Contactanos" para pedir presupuesto.';
caso('lo escrito: sin la descripción de la foto, con o sin epígrafe', wabot_comercial_texto_escrito('[foto] ' . $desc10) === ''
    && wabot_comercial_texto_escrito($desc10) === ''
    && wabot_comercial_texto_escrito("[foto] Algo así me gustaría\n(" . $desc10 . ")") === 'Algo así me gustaría'
    && wabot_comercial_texto_escrito("Hola\n[audio] quiero una web para mi local") === "Hola\n[audio] quiero una web para mi local",
    wabot_comercial_texto_escrito("[foto] Algo así me gustaría\n(" . $desc10 . ")"));
caso('la descripción sola sí parece de proveedor (por eso se saca)', wabot_texto_es_proveedor($desc10));
$GLOBALS['TC_DICE_RUBRO'] = true;
$c = cv();
wabot_conv_transcript($c, 'cliente', 'Hola, tengo una peluquería');
wabot_conv_transcript($c, 'bot', 'Genial! Querés una web para mostrar tus servicios?');
oa([dc(['accion' => 'responder', 'mensajes' => ['Buenísimo, la tomamos de referencia']])]);
$r = turno($desc10, $c, $cfg);
caso('una foto de referencia sin epígrafe: no queda cerrado como proveedor', ($c['cierre'] ?? '') !== 'proveedor', (string)($c['cierre'] ?? ''));
$c = cv();
turno('Somos una agencia de marketing digital, hacemos paginas web y redes sociales. Consultanos por nuestros planes: 15000 por mes.', $c, $cfg);
caso('el proveedor de verdad se sigue cerrando', ($c['cierre'] ?? '') === 'proveedor');
oa([dc(['accion' => 'responder', 'mensajes' => ['Dale! Contame a qué se dedica tu negocio']])]);
$r = turno('Perdón, me expresé mal: quiero una página web para mi negocio', $c, $cfg);
caso('y si después pide una web, se reabre y se lo atiende', ($c['cierre'] ?? '') !== 'proveedor' && $r !== [], json_encode($r, JSON_UNESCAPED_UNICODE));

echo "\n— La tanda con audio o foto no se duplica; sin nada escrito no se consulta al modelo (10-dic) —\n";
$c = cv();
wabot_conv_transcript($c, 'bot', trim((string)$cfg['bienvenida']));
wabot_conv_transcript($c, 'cliente', 'hola');
wabot_conv_transcript($c, 'cliente', '[audio] quiero una web para mi peluquería');
caso('«hola» + un audio: una sola vez cada uno', wabot_comercial_tanda_pendiente("hola\nquiero una web para mi peluquería", $c) === "hola\n[audio] quiero una web para mi peluquería",
    wabot_comercial_tanda_pendiente("hola\nquiero una web para mi peluquería", $c));
caso('el audio que llegó después del texto ya contestado a medias, tampoco', wabot_comercial_tanda_pendiente('quiero una web para mi peluquería', $c) === "hola\n[audio] quiero una web para mi peluquería");
$c = cv();
wabot_conv_transcript($c, 'cliente', 'Tengo una peluquería');
wabot_conv_transcript($c, 'bot', 'Genial! Querés una web para mostrar tus servicios?');
wabot_conv_transcript($c, 'cliente', '[sticker]');
oa([dc(['accion' => 'responder', 'mensajes' => ['No debería salir']])]);
$r = turno('', $c, $cfg);
caso('un sticker solo a mitad de charla: no se consulta al modelo, lo ve Pablo', $r === [] && count(pedidos()) === 0 && !empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv();
wabot_conv_transcript($c, 'cliente', 'Tengo una peluquería');
wabot_conv_transcript($c, 'bot', 'Genial! Querés una web para mostrar tus servicios?');
wabot_conv_transcript($c, 'cliente', 'Sí, cuánto sale?');
wabot_conv_transcript($c, 'cliente', '[sticker]');
oa([dc(['accion' => 'responder', 'mensajes' => ['Te cuento']])]);
$r = turno('', $c, $cfg);
caso('pero si antes escribió algo sin contestar, eso sí se contesta', count(pedidos()) === 1, json_encode($r, JSON_UNESCAPED_UNICODE));

echo "\n— El descuento de SU tienda no es pedirnos uno; una duda no elige plan (10-dic) —\n";
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Sí, lo podés cargar desde el panel']])]);
$r = turno('Quiero cargar un descuento por cantidad en mis productos, se puede?', $c, $cfg);
caso('«quiero cargar un descuento por cantidad en mis productos» no recibe «No manejamos descuentos»', !in_array($cfg['descuento'], $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => []])]);
$r = turno('Hay algún descuento si pago por transferencia?', $c, $cfg);
caso('«hay algún descuento si pago por transferencia?» sí', in_array($cfg['descuento'], $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));
$cPlan = ['comercial_cotizacion' => ['modelo' => '']];
caso('«mensual tiene algun contrato» y «voy a ver si puedo con el mensual» no eligen plan', wabot_comercial_elige_plan('mensual tiene algun contrato', $cPlan) === null && wabot_comercial_elige_plan('voy a ver si puedo con el mensual', $cPlan) === null);
caso('«el mensual» y «me quedo con el mensual» sí', wabot_comercial_elige_plan('el mensual', $cPlan) === 'mensual' && wabot_comercial_elige_plan('me quedo con el mensual', $cPlan) === 'mensual');

echo "\n— El precio de referencia no es la cotización del cliente (10-dic) —\n";
$ref10 = strtr(trim((string)($cfg['comercial']['precio_referencia'] ?? '')), ['{mensual_sin_panel}' => (string)$cfg['tipos']['landing']['mensualidad'], '{mensual_con_panel}' => (string)$cfg['tipos']['ecommerce']['mensualidad']]);
$c = cv();
wabot_conv_transcript($c, 'cliente', 'Hola, cuánto sale una web?');
wabot_conv_transcript($c, 'bot', $ref10);
caso('el texto de referencia del bot no queda como cotización ni como presupuesto especial', wabot_comercial_cotizacion($c, $cfg) === null && wabot_estado_comercial($c, $cfg) !== 'presupuesto_especial',
    json_encode(wabot_comercial_cotizacion($c, $cfg), JSON_UNESCAPED_UNICODE));
$c = cv();
wabot_conv_transcript($c, 'cliente', 'Hola, cuánto sale una web?');
wabot_conv_transcript($c, 'humano', 'Para vos te la dejo en $25.000 por mes');
caso('el precio que pasa Pablo a mano sí', (wabot_comercial_cotizacion($c, $cfg)['mensual'] ?? '') === '$25.000');

echo "\n— Después de los dos precios, un «no gracias» no dispara la oferta; «también turnos» contesta la pregunta (10-dic) —\n";
$dosPrecios = function () use ($cfg) {
    $c = cv_masajista();
    oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
    turno('Ambas opciones son buenas', $c, $cfg);
    return $c;
};
$c = $dosPrecios();
oa([dc(['accion' => 'esperar', 'intencion' => 'rechaza'])]);
$r = turno('No gracias', $c, $cfg);
caso('«No gracias» después de los dos precios: ni precio ni oferta de la demo', !preg_match('/\$/', implode(' ', $r)) && empty($c['comercial_oferta_ts']) && !in_array('dos_planes_eligio', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = $dosPrecios();
oa([dc(['accion' => 'esperar', 'intencion' => 'posterga'])]);
$r = turno('Lo veo con mi marido y te escribo', $c, $cfg);
caso('«lo veo con mi marido y te escribo» tampoco', !preg_match('/\$/', implode(' ', $r)) && empty($c['comercial_oferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
$c = $dosPrecios();
oa([dc(['accion' => 'responder', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, entonces']])]);
$r = turno('Con reservas', $c, $cfg);
caso('el que elige («Con reservas») sí recibe su precio con la oferta', in_array('dos_planes_eligio', (array)($c['comercial_ultimo']['ajustes'] ?? []), true), json_encode([$r, $c['comercial_ultimo']['ajustes'] ?? null], JSON_UNESCAPED_UNICODE));
caso('«También turnos» / «sí, con turnos» / «sin turnos» contestan la pregunta de los turnos', wabot_comercial_contesta_turnos('También turnos') && wabot_comercial_contesta_turnos('quiero con turnos') && wabot_comercial_contesta_turnos('sin turnos por ahora'));
caso('«Cuánto sale?» no la contesta', !wabot_comercial_contesta_turnos('Cuánto sale?'));

echo "\n— Revisión del diff (10-dic): descuento pedido a nosotros, plan con verbo fuerte, turnos con pregunta —\n";
foreach (['Me pueden aplicar algún descuento?', 'Hay descuento en la primera cuota?', 'Los precios tienen algún descuento por pago en efectivo?', 'Hay algún descuento si les recomiendo a mis clientes?'] as $m) {
    $c = cv_cotizada();
    oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => []])]);
    $r = turno($m, $c, $cfg);
    caso("«{$m}» → el texto aprobado del descuento", in_array($cfg['descuento'], $r, true), json_encode($r, JSON_UNESCAPED_UNICODE));
}
$cPlan2 = ['comercial_cotizacion' => ['modelo' => '']];
caso('«Contrato el mensual» y «Me quedo con el anual que tiene los 2 meses de regalo» eligen', wabot_comercial_elige_plan('Contrato el mensual', $cPlan2) === 'mensual'
    && wabot_comercial_elige_plan('Me quedo con el anual que tiene los 2 meses de regalo', $cPlan2) !== null && wabot_comercial_elige_plan('mensual tiene algun contrato', $cPlan2) === null);
caso('«Los turnos tienen costo extra?» / «Y los turnos cómo funcionan?» no contestan la pregunta', !wabot_comercial_contesta_turnos('Los turnos tienen costo extra?') && !wabot_comercial_contesta_turnos('Y los turnos cómo funcionan?'));

echo "\n— 30 charlas reales re-corridas (11-dic) —\n";
// 11-dic, charla 4: «Lo pienso y te escribo» → «Dale, pensalo con calma 🙂» → «👍 si»: el modelo esperó y la charla quedaba pendiente para Pablo.
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'intencion' => 'posterga', 'mensajes' => ['Dale, pensalo con calma 🙂']])]);
turno('Lo pienso y te escribo.', $c, $cfg);
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('👍 si', $c, $cfg);
caso('11-dic: «👍 si» a «pensalo con calma» → nada, sin formulario y sin dejarle nada a Pablo', $r === [] && !con_form($r) && empty($c['link_form_enviado']) && empty($c['handoff_pendiente']),
    json_encode([$r, $c['handoff_pendiente'] ?? null], JSON_UNESCAPED_UNICODE));
// 11-dic, charla 7: «sería para más adelante pero quiero el contacto» → «podés guardar este contacto…» → «❤️ si».
$c = cv();
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Claro, podés guardar este contacto y escribirnos cuando quieras avanzar']])]);
turno('Hola sería para más adelante pero quiero el contacto. Soy profe de yoga y quisiera vender clases online', $c, $cfg);
oa([dc(['accion' => 'esperar'])]);
$r = turno('❤️ si', $c, $cfg);
caso('11-dic: «❤️ si» a «podés guardar este contacto» → nada y nada pendiente', $r === [] && empty($c['handoff_pendiente']), json_encode([$r, $c['handoff_pendiente'] ?? null], JSON_UNESCAPED_UNICODE));
// El mismo «si» cuando lo último nuestro le preguntó algo sí queda para Pablo si el modelo no contestó nada.
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['Las clases son presenciales o virtuales?']])]);
turno('Doy clases de yoga', $c, $cfg);
oa([dc(['accion' => 'esperar'])]);
$r = turno('si', $c, $cfg);
caso('11-dic: un «si» que contesta una pregunta nuestra y quedó sin respuesta sigue pendiente para Pablo', $r === [] && !empty($c['handoff_pendiente']));
// 11-dic, charla 11: le dijimos que publicidad no hacemos y se despidió; quedaba pendiente para Pablo.
caso('11-dic: «me vuelvo a comunicar» / «cualquier cosa te escribo» postergan', wabot_comercial_texto_posterga('Bueno cualquier cosa me vuelvo a comunicar gracias')
    && wabot_comercial_texto_posterga('cualquier cosa te escribo') && wabot_comercial_texto_posterga('nos volvemos a contactar más adelante') && !wabot_comercial_texto_posterga('me vuelvo loco con las fotos'));
$c = cv();
oa([dc(['accion' => 'responder', 'mensajes' => ['Esa parte de publicidad y difusión no la hacemos']])]);
turno('Quiero que mis talleres se den a publicidad en internet y me contacten por WhatsApp', $c, $cfg);
oa([dc(['accion' => 'esperar'])]);
$r = turno('Bueno cualquier cosa me vuelvo a comunicar gracias', $c, $cfg);
caso('11-dic: la despedida «cualquier cosa me vuelvo a comunicar» no queda pendiente para Pablo', $r === [] && empty($c['handoff_pendiente']), json_encode([$r, $c['handoff_pendiente'] ?? null], JSON_UNESCAPED_UNICODE));
$c = cv_cotizada();
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Lo pienso, el dominio va aparte?', $c, $cfg);
caso('11-dic: si posterga pero pregunta algo y no se le contestó, sigue pendiente', $r === [] && !empty($c['handoff_pendiente']));
// 11-dic, charla 28: después de la oferta le aclaramos lo de las fotos caseras y contestó «Decime»: quedaba en silencio y para Pablo.
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['No hay problema si las fotos que publicás son caseras, podemos usarlas igual']])]);
turno('La q público son muy caseras', $c, $cfg);
oa([dc(['accion' => 'esperar', 'solucion' => 'tienda'])]);
$r = turno('Decime', $c, $cfg);
caso('11-dic: «Decime» con la oferta de la demo abierta es aceptarla', con_form($r) && in_array('si_claro_formulario', (array)($c['comercial_ultimo']['ajustes'] ?? []), true),
    json_encode([$r, $c['comercial_ultimo']['ajustes'] ?? null], JSON_UNESCAPED_UNICODE));
// 11-dic, charla 11: flyers + publicidad en Facebook → no_hacemos y marketing en dos mensajes que decían lo mismo.
$c = cv();
oa([dc(['accion' => 'responder', 'info_claves' => ['no_hacemos', 'marketing'], 'mensajes' => ['Podemos armarte una web para mostrar tus masajes y tus talleres']])]);
$r = turno('Quiero armar flyers para mis talleres y que se publiquen en Facebook', $c, $cfg);
$todo11 = implode("\n", $r);
caso('11-dic: no_hacemos y marketing juntos → sale uno solo', mb_substr_count($todo11, 'nos dedicamos a la web') === 1 && mb_strpos($todo11, 'Eso no lo hacemos') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
// 11-dic, charla 27: el revisor no conocía la pregunta «grabadas o en vivo» del asistente y la marcaba hasta derivar a Pablo.
// 11-dic, charla 29: «Esto es lo que no entendí. ¿La web queda permanente o no?» → solo «Gracias por el logo…»: la respuesta
// oficial del mensual ya había salido y el filtro de repetidas la sacaba porque el modelo además agradecía el material.
$c = cv_cotizada('informativa');
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'info_claves' => ['mensual']])]);
turno('Pagaría por mes, 20 todos los meses, les parece?', $c, $cfg);
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'mensajes' => ['Gracias por el logo, lo usamos para armar la demo'], 'info_claves' => ['mensual']])]);
$r = turno("[foto] Mandó el logo de su marca\n[audio] Esto es lo que no entendí. ¿La web queda permanente o no?", $c, $cfg);
caso('11-dic: si dice que no entendió, la respuesta oficial va aunque ya haya salido', in_array($cfg['info']['mensual'], $r, true) || mb_strpos(implode("\n", $r), (string)$cfg['info']['mensual']) !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'mensajes' => ['Gracias por el logo, lo usamos para armar la demo'], 'info_claves' => ['mensual']])]);
$r = turno('[foto] Mandó otra foto del local', $c, $cfg);
caso('11-dic: sin eso, la misma respuesta oficial no se repite al toque', mb_strpos(implode("\n", $r), (string)$cfg['info']['mensual']) === false, json_encode($r, JSON_UNESCAPED_UNICODE));
// 11-dic, charla 15: dejo_de_pagar («…Después de 18 meses con el plan activo podés pedir la titularidad del código») y
// titularidad («…con el mensual a los 18 meses») salían juntas en el mismo mensaje.
$c = cv_cotizada('informativa');
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'info_claves' => ['dejo_de_pagar', 'titularidad']])]);
$r = turno('Si en algún momento dejo de pagar el mensual, qué pasa con la web? Queda a mi nombre?', $c, $cfg);
$todo15 = implode("\n", $r);
caso('11-dic: dejo_de_pagar y titularidad juntas → sale dejo_de_pagar sola', mb_strpos($todo15, (string)$cfg['info']['dejo_de_pagar']) !== false && mb_strpos($todo15, (string)$cfg['info']['titularidad']) === false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('informativa');
oa([dc(['accion' => 'responder', 'solucion' => 'informativa', 'info_claves' => ['dejo_de_pagar', 'titularidad']])]);
$r = turno('Qué pasa si dejo de pagar? Y con el pago único la web es mía?', $c, $cfg);
caso('11-dic: si además pregunta por el pago único, van las dos', mb_strpos(implode("\n", $r), (string)$cfg['info']['titularidad']) !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
// 11-dic, charla 9: la academia de artes marciales que quería «subir el ranking de los chicos» iba a Pablo como función no aprobada
// (en las dos corridas reales): es contenido que carga él desde el panel. La anécdota del pastor se acortó para no agrandar el prompt.
caso('11-dic: rankings o resultados que carga él van con el plan con panel, no a Pablo', mb_stripos(wabot_comercial_instrucciones_comportamiento(), 'rankings o resultados que carga él') !== false
    && mb_strlen(wabot_comercial_instrucciones($cfg)) < 61500, (string)mb_strlen(wabot_comercial_instrucciones($cfg)));   // 12-dic: +230 por cómo contestar al que no entiende los precios (Pablo: «lo que más me preocupa es que la gente no entiende los precios»)
$resumen11 = wabot_comercial_reglas_resumen();
caso('11-dic: el resumen de reglas del revisor incluye la pregunta de cursos grabados o clases en vivo', mb_stripos($resumen11, 'cursos grabados') !== false && mb_stripos($resumen11, 'en vivo') !== false);

echo "— 12-dic: los precios que no se entienden —\n";
// La psicóloga de 5491123669430: a «WhatsApp o reservar desde la página?» contestó «Ambas cosas» y le llegaron los dos precios mezclados.
foreach (['Ambas cosas' => true, 'las dos' => true, 'Ambas' => true, 'Las dos cosas' => true, 'Ambas opciones son buenas' => false,
          'Cualquiera de las dos' => false, 'Las dos me dan igual' => false, 'Las dos están bien' => false] as $m => $esperado) {
    caso("12-dic: ¿quiere las dos cosas (WhatsApp y reservas)? «{$m}» → " . ($esperado ? 'sí' : 'no'), wabot_comercial_quiere_las_dos_cosas($m) === $esperado);
}
$c = cv_masajista();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
$r = turno('Ambas cosas', $c, $cfg);
$todoR = implode("\n", $r);
caso('12-dic: «Ambas cosas» a la pregunta de los turnos → reservas, con un solo precio (el del plan con panel) y la oferta',
    ($c['comercial_solucion'] ?? '') === 'reservas' && empty($c['comercial_dos_planes_ts']) && strpos($todoR, '$190.000') !== false && strpos($todoR, '$140.000') === false
    && mb_stripos((string)end($r), 'demo gratis') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_masajista();
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => ['Perfecto, entonces'], 'ficha' => ['rubro' => 'tu actividad como masajista']])]);
$r = turno('Ambas opciones son buenas', $c, $cfg);
caso('12-dic: «Ambas opciones son buenas» sigue dando los dos precios', !empty($c['comercial_dos_planes_ts']) && strpos(implode("\n", $r), '$140.000') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));

// Roller Aura: el mantenimiento salía antes del precio («con el pago único es opcional, por $15.000 por mes») y al otro día
// «Hay un precio que es 15mil mensuales y otro 30mil me explicas esto?».
$c = cv('5491100009031TEST');
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'info_claves' => ['mantenimiento'], 'mensajes' => ['Podemos armarte una tienda online de rollers'],
        'ficha' => ['que_vende' => 'rollers']])]);
$r = turno('Vendo rollers, cuánto sale la página?', $c, $cfg);
caso('12-dic: el mantenimiento que el modelo suma solo no sale junto con el precio (el bloque ya lo dice)', mb_strpos(implode("\n", $r), (string)$cfg['info']['mantenimiento']) === false
    && strpos(implode("\n", $r), '$15.000') === false, json_encode($r, JSON_UNESCAPED_UNICODE));

// La oferta de la demo que no llegó a salir (5491158252813, Amarte): el cliente escribió en el medio y se descartó.
$c = cv_cotizada('tienda');
$c['transcript'] = array_values(array_filter($c['transcript'], fn($f) => !wabot_comercial_texto_es_oferta((string)($f['t'] ?? ''), $cfg)));
foreach (['comercial_oferta_ts', 'comercial_reoferta_ts', 'oferta_diseno_ts', 'cta_muestra'] as $k) unset($c[$k]);
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Sí, hacemos envíos a todo el país']])]);
$r = turno('Hacen envíos?', $c, $cfg);
caso('12-dic: si la oferta quedó sin salir detrás del precio, va al final del turno siguiente', count($r) === 2 && mb_stripos((string)$r[1], 'demo') !== false
    && !empty($c['comercial_oferta_ts']), json_encode($r, JSON_UNESCAPED_UNICODE));
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Perfecto']])]);
$r = turno('ok', $c, $cfg);
caso('12-dic: y no se repite', mb_stripos(implode("\n", $r), 'demo gratis') === false, json_encode($r, JSON_UNESCAPED_UNICODE));
$c = cv_cotizada('tienda');
$c['transcript'] = array_values(array_filter($c['transcript'], fn($f) => !wabot_comercial_texto_es_oferta((string)($f['t'] ?? ''), $cfg)));
foreach (['comercial_oferta_ts', 'comercial_reoferta_ts', 'oferta_diseno_ts', 'cta_muestra'] as $k) unset($c[$k]);
oa([dc(['accion' => 'responder', 'solucion' => 'tienda', 'mensajes' => ['Sí, hacemos envíos. Los productos los cargás vos o te los cargamos?']])]);
$r = turno('Hacen envíos?', $c, $cfg);
caso('12-dic: con otra pregunta nuestra en el turno, la oferta espera', mb_stripos(implode("\n", $r), 'demo gratis') === false, json_encode($r, JSON_UNESCAPED_UNICODE));

// Los textos de la prueba a2 (todas las charlas): sin «Sí:» que confirme lo que entendió, sin el monto del mantenimiento, sin «¿».
$a2 = (array)($cfg['ab_precios']['modelos']['a2']['info'] ?? []);
caso('12-dic: a2 trae primer_pago, diferencia_unico_suscripcion y alternativas', !empty($a2['primer_pago']) && !empty($a2['diferencia_unico_suscripcion']) && !empty($a2['alternativas']));
caso('12-dic: primer_pago es el texto de Pablo', str_starts_with((string)($a2['primer_pago'] ?? ''), 'Si elegís el plan mensual, pagás {mensualidad} para empezar y después {mensualidad} una vez por mes'));
caso('12-dic: un_solo_pago no arranca con «Sí» y diferencia_unico_suscripcion arranca con «No es lo mismo»', !preg_match('/^s[ií]\b/iu', (string)($a2['un_solo_pago'] ?? ''))
    && str_starts_with((string)($a2['diferencia_unico_suscripcion'] ?? ''), 'No es lo mismo'));
caso('12-dic: el mantenimiento de a2 no da un monto y dice que en el mensual y el anual ya está incluido', strpos((string)($a2['mantenimiento'] ?? ''), '$') === false
    && mb_stripos((string)($a2['mantenimiento'] ?? ''), 'ya está incluido') !== false);
caso('12-dic: ningún texto de precios nuevo usa «¿» ni «¡»', (function () use ($a2, $cfg) {
    foreach (['primer_pago', 'diferencia_unico_suscripcion', 'alternativas', 'un_solo_pago', 'mantenimiento', 'plan_es_servicio'] as $k) if (preg_match('/[¿¡]/u', (string)($a2[$k] ?? ''))) return false;
    foreach ((array)($cfg['comercial']['planes_mensual'] ?? []) as $t) if (preg_match('/[¿¡]/u', (string)$t)) return false;
    return !preg_match('/[¿¡]/u', (string)($cfg['info']['renovacion_pago_unico'] ?? ''));
})());

todo_ok();
