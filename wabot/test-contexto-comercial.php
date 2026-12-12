<?php
/**
 * wabot/test-contexto-comercial.php — el contexto manda sobre el guion (2-dic-2026), sin red.
 *
 *   php wabot/test-contexto-comercial.php
 *
 * Sale de la revisión de las charlas de diciembre. GPT Sol se simula (cada caso carga la decisión
 * que daría el modelo, muchas veces la EQUIVOCADA que dio en la charla real) y WhatsApp también:
 * lo que «sale» queda en $GLOBALS['WABOT_TEST_ENVIADOS']. No se manda nada a ningún cliente.
 *
 * Los doce casos pedidos: 1 rechazo por falta de dinero · 2 retomar el viernes · 3 hablar con el
 * socio · 4 reacción o gracias que no acepta la demo · 5 precio con rubro ya informado · 6 consulta
 * comercial con el pedido de datos pendiente · 7 modelo elegido sin confirmar la compra · 8 pago
 * confirmado con mensajes en cola · 9 pedido de atención humana · 10 mensaje de Pablo que cambia
 * lo acordado · 11 datos de la demo ya dados · 12 presupuesto especial que se conserva.
 */

// Esta suite prueba lo de producción: los datos por el chat y el bloque con el mensual primero.
$GLOBALS['WABOT_TEST_FORM_LINK'] = false;
$GLOBALS['WABOT_TEST_PLANES_ORDEN'] = 'mensual';

require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/push.php';

$cfg = wabot_config_load();
$cfg['activo'] = true;
$cfg['form_activo'] = true;
foreach (['demora_primer_mensaje', 'demora_segundos', 'demora_entre_mensajes', 'demora_minima', 'demora_bienvenida'] as $k) $cfg[$k] = 0;
$cfg['demora_por_longitud'] = false;
$cfg['ultima_llamada_activa'] = true;
$cfg['datos_demo_espera_min'] = 60;
$cfg['seguimiento_hora_desde'] = 0;
$cfg['seguimiento_hora_hasta'] = 24;

$tmp = sys_get_temp_dir() . '/wabot-test-contexto-' . getmypid();
@mkdir($tmp, 0755, true);
$GLOBALS['WABOT_TEST_IA_USO_DIR'] = $tmp . '/uso';
$GLOBALS['WABOT_TEST_OPENAI_KEY'] = 'sk-test-no-es-una-key-real';
$GLOBALS['WABOT_TEST_IA_PROVEEDOR'] = 'openai';
$GLOBALS['WABOT_TEST_FLUJO_COMERCIAL'] = 'auto';
$GLOBALS['TC_DICE_RUBRO'] = true;
$GLOBALS['WABOT_TEST_DATOS_DEMO_ESPERA_ARCHIVO'] = $tmp . '/datos-demo-espera.json';
@unlink($GLOBALS['WABOT_TEST_DATOS_DEMO_ESPERA_ARCHIVO']);

// El catálogo del portfolio, de prueba: mismo formato que portfolio/data.js.
$catalogo = $tmp . '/data.js';
file_put_contents($catalogo, "const GW_TIPOS = [ { id: 'ecommerce', label: 'Ecommerce' } ];\nconst GW_TRABAJOS = [\n"
    . "    { id: 'intimatebycelina', nombre: 'Intima by Celina', url: 'https://intimatebycelina.com.ar/', tipo: 'ecommerce', rubro: 'moda',\n      que: 'Lencería y masajes estéticos', zona: '', tags: 'lencería ropa interior', estado: 'online' },\n"
    . "    { id: 'esbelt', nombre: 'Esbelt', url: 'https://esbelt.com.ar/', tipo: ['ecommerce', 'landing'], rubro: 'moda',\n      que: 'Fajas modeladoras, reductoras y lencería', zona: '', tags: 'fajas', estado: 'online' },\n"
    . "    { id: 'sparrow', nombre: 'Sparrow', url: 'https://www.sparrow.com.ar/', tipo: 'ecommerce', rubro: 'moda',\n      que: 'Zapatillas y medias de estilo urbano', zona: '', tags: 'calzado', estado: 'online' },\n"
    . "    { id: 'muestra', nombre: 'Muestra propia', url: 'https://gokywebs.com/demo/veterinaria/', tipo: 'landing', rubro: 'salud',\n      que: 'Veterinaria', zona: '', tags: 'mascotas', estado: 'demo' },\n"
    . "    { id: 'moksha', nombre: 'Moksha', url: 'https://wa.me/5491100000000', tipo: 'landing', rubro: 'gastronomia',\n      que: 'Bar', zona: '', tags: '', estado: 'online' },\n];\n");
define('WABOT_EJEMPLOS_ARCHIVO', $catalogo);

function dc(array $d = []) {
    $base = ['accion' => 'responder', 'solucion' => 'sin_definir', 'intencion' => 'ninguna', 'pago_unico' => false, 'mensajes' => [],
             'info_claves' => [], 'motivo' => null,
             'ficha' => ['nombre' => null, 'negocio' => null, 'rubro' => null, 'que_vende' => null, 'objetivo' => null,
                         'necesidad' => null, 'funciones' => [], 'observaciones' => null]];
    if (isset($d['ficha'])) $d['ficha'] = array_merge($base['ficha'], $d['ficha']);
    return array_merge($base, $d);
}
function dd(array $d = []) {
    return array_merge(['es_datos' => true, 'nombre_negocio' => '', 'resumen' => '', 'instagram' => '', 'colores' => '',
                        'referencia' => '', 'incluir' => '', 'whatsapp' => ''], $d);
}
function oa(array $cola, array $datos = []) {
    $GLOBALS['OA_COLA'] = $cola;
    $GLOBALS['OA_PEDIDOS'] = [];
    $GLOBALS['OA_DATOS'] = $datos;
    $GLOBALS['OA_DATOS_PEDIDOS'] = [];
    $GLOBALS['WABOT_TEST_OPENAI_HTTP'] = function ($payload) {
        $tarea = (string)($payload['prompt_cache_key'] ?? '');
        $ok = function ($datos) {
            return [200, json_encode(['id' => 'resp_test', 'model' => 'gpt-6-sol', 'status' => 'completed',
                'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode($datos, JSON_UNESCAPED_UNICODE)]]]],
                'usage' => ['input_tokens' => 2000, 'input_tokens_details' => ['cached_tokens' => 1500], 'output_tokens' => 120,
                            'output_tokens_details' => ['reasoning_tokens' => 10], 'total_tokens' => 2120]], JSON_UNESCAPED_UNICODE)];
        };
        if (str_ends_with($tarea, 'comercial_revisor_sombra') || str_ends_with($tarea, 'comercial_revisor')) return $ok(['ok' => true, 'problemas' => [], 'falta_contestar' => []]);
        if (str_ends_with($tarea, 'bienvenida_rubro')) return $ok(['ya_dice_rubro' => !empty($GLOBALS['TC_DICE_RUBRO'])]);
        if (str_ends_with($tarea, 'datos_demo')) {
            $GLOBALS['OA_DATOS_PEDIDOS'][] = $payload;
            $sig = array_shift($GLOBALS['OA_DATOS']);
            if ($sig === null) return [500, '{"error":{"message":"simulada"}}', 0];
            return $ok($sig);
        }
        $GLOBALS['OA_PEDIDOS'][] = $payload;
        $sig = array_shift($GLOBALS['OA_COLA']);
        if ($sig === null) return [0, ''];
        return $ok($sig);
    };
}
function pedidos() { return (array)($GLOBALS['OA_PEDIDOS'] ?? []); }
function pedidos_datos() { return (array)($GLOBALS['OA_DATOS_PEDIDOS'] ?? []); }
function cv($clave = '5491100009101TEST', array $extra = []) { return conv_nueva($clave, array_merge(['nombre' => 'Marta'], $extra)); }
function cv_cotizada(array $extra = [], $solucion = 'tienda', $dice = 'Vendo zapatillas', array $ficha = ['rubro' => 'tu local de zapatillas', 'que_vende' => 'zapatillas']) {
    global $cfg;
    $c = cv('5491100009102TEST', $extra);
    oa([dc(['accion' => 'cotizar', 'solucion' => $solucion, 'mensajes' => ['Perfecto, te podemos armar una tienda online para que vendas desde la web.'], 'ficha' => $ficha])]);
    turno($dice, $c, $cfg);
    return $c;
}
function cv_con_pedido(array $extra = []) {
    global $cfg;
    $c = cv_cotizada($extra);
    oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
    turno('Dale, armala', $c, $cfg);
    return $c;
}
function ajustes($c) { return (array)($c['comercial_ultimo']['ajustes'] ?? []); }
function pide_datos($r) { return strpos(implode("\n", (array)$r), 'Para armar la demo necesito') !== false || strpos(implode("\n", (array)$r), 'ya tengo lo necesario para armar la demo') !== false; }
function enviados() { return array_column((array)($GLOBALS['WABOT_TEST_ENVIADOS'] ?? []), 1); }
/** Corre el cron de la espera de los datos sobre una charla en memoria, $horas después; devuelve lo que salió. */
$GLOBALS['WABOT_TEST_NOCHE'] = false;   // 12-dic: el pedido de lo que falta no sale de 23 a 8; acá, siempre «de día»
function cron_datos(&$c, $cfg, $horas) {
    $GLOBALS['WABOT_TEST_ENVIADOS'] = [];
    $convs = [$c];
    wabot_datos_demo_espera_correr($cfg, time() + (int)($horas * 3600), $convs);
    $c = $convs[0];
    return enviados();
}
$J = function ($x) { return json_encode($x, JSON_UNESCAPED_UNICODE); };
$cfg0 = array_merge($cfg, ['seguimiento_min_horas' => 0]);

echo "— 0. Configuración y textos —\n";
caso('los plazos son ajustes del panel (seguimiento_min_horas, seguimiento_evaluando_dias)', in_array('seguimiento_min_horas', wabot_ajustes_claves(), true) && in_array('seguimiento_evaluando_dias', wabot_ajustes_claves(), true));
$panel = (string)file_get_contents(__DIR__ . '/admin.php');
caso('y el panel los muestra y los guarda', strpos($panel, 'name="seguimiento_min_horas"') !== false && strpos($panel, 'name="seguimiento_evaluando_dias"') !== false
    && strpos($panel, "\$cfg['seguimiento_min_horas'] = max(24, min(720") !== false && strpos($panel, 'wabot_estado_comercial_nombre(wabot_estado_comercial($conv, $cfg))') !== false);
caso('de fábrica: 24 h sin fecha acordada y 3 días para «lo hablo con mi socio»', wabot_seguimiento_min_horas(wabot_textos_default()) === 24.0 && wabot_seguimiento_evaluando_dias(wabot_textos_default()) === 3.0);
caso('el texto «te escribo por última vez» ya no existe en los textos', stripos(json_encode(wabot_textos_default(), JSON_UNESCAPED_UNICODE), 'por última vez') === false);
$nuevos = [$cfg['comercial']['planes_mensual']['mensual'], $cfg['comercial']['planes_mensual']['anual'], $cfg['comercial']['pregunta_negocio_alcance'],
           $cfg['comercial']['precio_referencia'], $cfg['comercial']['ejemplos_rubro'], $cfg['comercial']['ejemplos_sin_rubro']];
caso('los textos nuevos no llevan «¿» ni «¡»', strpos(implode(' ', $nuevos), '¿') === false && strpos(implode(' ', $nuevos), '¡') === false);
caso('el estado de evaluación vencida se distingue en el panel', isset(wabot_estados_comerciales()['evaluacion_vencida']) && wabot_estado_comercial_nombre('retomar_fecha') === 'Retomar en fecha acordada');

echo "— 1. Rechazo por falta de dinero —\n";
caso('«No gracias no puedo afrontar los costos» es un no por plata', wabot_ctx_rechazo('No gracias no puedo afrontar los costos') === 'dinero');
caso('«no puedo con los costos» también', wabot_ctx_rechazo('La verdad no puedo con los costos ahora') === 'dinero');
caso('«No x el momento está bien así, cuando tenga el dinero ya lo trabajamos» también (Nanchu)', wabot_ctx_rechazo('No x el momento está bien así muchas gracias, cuando tenga el dinero ya lo trabajamos') === 'dinero');
caso('«no me interesa» es un no', wabot_ctx_rechazo('Gracias, no me interesa') === 'no_interesa');
caso('una objeción no es un no («es caro? se puede en cuotas?»)', wabot_ctx_rechazo('Es caro? se puede pagar en cuotas?') === '' && wabot_ctx_rechazo('No tengo logo, igual se puede?') === '');
caso('«Por ahora no» y «x ahora no puedo enfrentar el gasto» también', wabot_ctx_rechazo('Por ahora no') === 'no_interesa' && wabot_ctx_rechazo('bueno. x ahora no puedo enfrentar el gasto.gracias') === 'dinero');
// Falsos positivos que aparecieron al pasar los detectores por las charlas reales de la semana.
caso('la respuesta automática de WhatsApp Business no es un no', wabot_ctx_rechazo('Gracias por tu mensaje. En este momento no podemos responder, pero lo haremos lo antes posible.') === '');
caso('«por el momento no lo tengo registrada» contesta otra cosa', wabot_ctx_rechazo('Por el momento no lo tengo registrada') === '');
caso('«ahora no tengo ninguna foto» o «ahora no puedo abrir el link» tampoco', wabot_ctx_rechazo('La semana entrante les paso las fotos porque ahora no tengo ninguna') === '' && wabot_ctx_rechazo('Ahora no puedo abrir el link') === '');
caso('un problema con el medio de pago no es un no por plata', wabot_ctx_rechazo('Consulta por mercado pago no puedo pagar?') === '' && wabot_ctx_rechazo('No puedo pagar, el link me da error') === '');
caso('«no gracias» a «si tenés algo más para sumar…» no es un no', wabot_ctx_rechazo('No gracias', ['transcript' => [['q' => 'bot', 't' => 'Anotado! Si tenés algo más para sumar (logo, fotos, colores), mandalo por acá.', 'ts' => 1]]]) === '');
// Carmen: aceptó la demo, «en un rato te paso», y después dijo que no podía con los costos. A la hora le salió «Pudiste juntar los datos?».
$c = cv_con_pedido();
oa([dc(['accion' => 'esperar'])]);
turno('Ok en un rato te paso todo', $c, $cfg);
caso('con «en un rato te paso» queda la espera que después pide los datos', !empty($c['datos_demo_espera_ts']));
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Gracias a vos! Cuando quieras retomamos']])]);
$r = turno('No gracias no puedo afrontar los costos', $c, $cfg);
caso('al decir que no, queda anotado el rechazo y su motivo', (int)($c['rechazo_ts'] ?? 0) > 0 && ($c['rechazo_motivo'] ?? '') === 'dinero', $J([$c['rechazo_ts'] ?? null, $c['rechazo_motivo'] ?? null]));
caso('no se le contesta con el pedido de datos ni se gasta una lectura de datos', !pide_datos($r) && pedidos_datos() === [], $J($r));
caso('la espera de los datos se cancela en el momento', empty($c['datos_demo_espera_ts']) && empty($c['datos_demo_parcial']));
caso('a las 2 h el cron no le manda «Pudiste juntar los datos?»', cron_datos($c, $cfg, 2) === [], $J(enviados()));
caso('el freno dice por qué: rechazo (texto, plantilla y datos)', wabot_seguimiento_freno($c, $cfg, time() + 30 * 3600, 'texto') === 'rechazo'
    && wabot_seguimiento_freno($c, $cfg, time() + 5 * 86400, 'plantilla') === 'rechazo' && wabot_seguimiento_freno($c, $cfg, time() + 7200, 'datos_demo') === 'rechazo');
caso('ni última llamada ni plantillas', !wabot_ultima_llamada_corresponde($c, $cfg0, time() + 23 * 3600) && !wabot_plantillas_auto_contacto_ok($c, time() + 5 * 86400));
caso('estado: No interesado', wabot_estado_comercial($c, $cfg) === 'no_interesado');
oa([dc(['accion' => 'responder', 'info_claves' => ['cuotas']])]);
turno('Che y se puede pagar en cuotas con tarjeta?', $c, $cfg);
caso('si vuelve con una consulta concreta, el rechazo se levanta', empty($c['rechazo_ts']));

echo "— 2. Pide retomar el viernes —\n";
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Dale, hablamos el viernes']])]);
$r = turno('Ahora estoy complicada, te escribo el viernes y lo vemos', $c, $cfg);
caso('queda la fecha anotada', wabot_retomar_activo($c, time()) && !empty($c['retomar_dia']), $J([$c['retomar_dia'] ?? null]));
caso('hasta esa fecha el freno es «retomar», para todo', wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'texto') === 'retomar' && wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'plantilla') === 'retomar');
caso('no sale la última llamada ni las plantillas', !wabot_ultima_llamada_corresponde($c, $cfg0, time() + 23 * 3600) && !wabot_plantillas_auto_contacto_ok($c, time() + 3600));
caso('estado: Retomar en fecha acordada', wabot_estado_comercial($c, $cfg) === 'retomar_fecha');
$cv = $c;
caso('la validación de justo antes de mandar lo frena y deja anotado por qué', !wabot_seguimiento_validar_envio($cv, $cfg0, time() + 3600, 'texto', 'sin_precio')
    && ($cv['seguimiento_frenado']['motivo'] ?? '') === 'retomar');
caso('pasada la fecha (y sus dos días) ya no frena por «retomar»', wabot_seguimiento_freno($c, $cfg0, (int)$c['retomar_ts'] + 60, 'plantilla') !== 'retomar');

$c = cv_con_pedido();
oa([dc(['accion' => 'esperar'])]);
turno('Dale, el viernes te paso todo', $c, $cfg);
caso('con los datos pedidos, «el viernes te paso todo»: el recordatorio no sale antes de esa fecha', wabot_retomar_activo($c, time()) && cron_datos($c, $cfg, 2) === [] && cron_datos($c, $cfg, 20) === [], $J(enviados()));
caso('y el pedido no se pierde: queda en espera para después de la fecha', wabot_datos_demo_espera_sigue($c) && !wabot_datos_demo_espera_vencida($c, $cfg, time() + 7200));

echo "— 3. Necesita hablar con su socio —\n";
foreach (['Gracias perfecto lo ablo con mi colega y decidimos y te avisamos', 'Hablo con mi marido y te aviso', 'Primero lo miro y después te sigo hablando',
          'Lo consulto con mi socia y te confirmo', 'Tengo que pensarlo', 'Dejame que lo charlamos con los chicos'] as $f) {
    caso("«{$f}» = lo está evaluando", wabot_ctx_evalua($f));
}
caso('lo que ya hizo no es evaluar («ya lo pudimos ver con mi pareja, quedó re bien»)', !wabot_ctx_evalua('Ya lo pudimos ver bien con mi pareja quedo re bien'));
caso('el texto de una foto que mandó no es suyo', !wabot_ctx_evalua('[foto] Este rosa, colores medios pasteles (Mandó una imagen con texto publicitario: "Cuando tengo un problema, lo hablo con mis amigas".)'));
caso('una pregunta no es evaluar («lo puedo ver con mi socio antes de pagar?»)', !wabot_ctx_evalua('Lo puedo ver con mi socio antes de pagar?'));
caso('ni los datos de la demo («Vendo ropa, te paso el Instagram»)', !wabot_ctx_evalua('Vendo ropa de mujer, ahora te paso el Instagram'));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Dale, háblenlo con calma']])]);
$r = turno('Gracias perfecto lo ablo con mi colega y decidimos y te avisamos', $c, $cfg);
caso('queda anotado que lo está evaluando y no se le piden los datos', (int)($c['evaluando_ts'] ?? 0) > 0 && !pide_datos($r) && empty($c['link_form_enviado']), $J($r));
// David, 130: «👍 si» al «háblenlo con calma», y el modelo lo leyó como aceptar la demo.
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('👍 si', $c, $cfg);
caso('el «👍 si» que sigue no arranca el pedido de datos', $r === [] && empty($c['link_form_enviado']) && empty($c['datos_pedidos_ts']), $J([$r, ajustes($c)]));
caso('y lo frena una regla, no el modelo', (bool)array_intersect(['acuse_en_evaluacion', 'acuse_tras_postergar'], ajustes($c)), $J(ajustes($c)));
caso('durante los días de evaluación no sale ningún seguimiento', wabot_seguimiento_freno($c, $cfg0, time() + 86400, 'texto') === 'evaluando' && wabot_seguimiento_freno($c, $cfg0, time() + 2 * 86400, 'plantilla') === 'evaluando');
caso('pasados los días (configurable) ya no frena por eso', wabot_seguimiento_freno($c, $cfg0, time() + 4 * 86400, 'plantilla') === ''
    && wabot_seguimiento_freno($c, array_merge($cfg0, ['seguimiento_evaluando_dias' => 10]), time() + 4 * 86400, 'plantilla') === 'evaluando');
caso('pero la demo que pidió (entrega) sale igual mientras lo evalúa', wabot_seguimiento_freno($c, $cfg0, time() + 86400, 'entrega') === '');
caso('estado: Evaluación por el cliente', wabot_estado_comercial($c, $cfg) === 'evaluando');
caso('el modelo también lo sabe: su contexto dice que no pida datos ni mande links', mb_stripos(wabot_comercial_contexto('👍 si', $c, $cfg), 'lo va a pensar o a ver con otra persona') !== false);
// El modelo quiere pedir los datos en el mismo mensaje en que avisa que lo va a hablar: tampoco.
$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta', 'mensajes' => []])]);
$r = turno('Si me interesa, lo hablo con mi socio y te aviso', $c, $cfg);
caso('«me interesa, lo hablo con mi socio y te aviso» no recibe el pedido de datos', !pide_datos($r) && empty($c['link_form_enviado']), $J([$r, ajustes($c)]));
// Con los datos pedidos: «lo consulto con mi socia» no deja armado el recordatorio.
$c = cv_con_pedido();
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Dale, sin problema']])]);
turno('Lo consulto con mi socia y te confirmo', $c, $cfg);
caso('con los datos pedidos, «lo consulto con mi socia» no arma el recordatorio ni gasta una lectura', empty($c['datos_demo_espera_ts']) && pedidos_datos() === [] && cron_datos($c, $cfg, 2) === []);

echo "— 4. Reacción o agradecimiento que no acepta una demo —\n";
caso('un pulgar, «gracias», «ok», «si» son acuses', wabot_ctx_es_acuse('👍') && wabot_ctx_es_acuse('Gracias') && wabot_ctx_es_acuse('ok dale') && wabot_ctx_es_acuse('si'));
caso('«si, quiero la demo» o una pregunta no son un acuse', !wabot_ctx_es_acuse('si, quiero que me armen la demo') && !wabot_ctx_es_acuse('ok, y cuánto tarda?'));
// Maximiliano, 92: pidió ver un ejemplo antes; «primero lo miro» → «Dale, miralo con calma» → «👍🏻 si».
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'info_claves' => ['ejemplos']])]);
turno('Antes me mostrás algún ejemplo?', $c, $cfg);
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Dale, miralo con calma']])]);
turno('Primero lo miro y después te sigo hablando', $c, $cfg);
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('👍🏻 si', $c, $cfg);
caso('quiere ver ejemplos antes: el pulgar posterior no arranca la recolección de datos', $r === [] && empty($c['datos_pedidos_ts']) && empty($c['link_form_enviado']), $J([$r, ajustes($c)]));
// Un «gracias» con la oferta abierta tampoco es un sí.
$c = cv_cotizada();
oa([dc(['accion' => 'esperar'])]);
$r = turno('Gracias', $c, $cfg);
caso('«Gracias» después de la oferta no es aceptarla', $r === [] && empty($c['datos_pedidos_ts']));
// Elizabeth, 64: después de la oferta preguntó otro precio; su «Si si» era al precio.
$c = cv_cotizada([], 'reservas', 'Soy manicura, atiendo con turnos', ['rubro' => 'manicura', 'que_vende' => 'servicio de uñas']);
oa([dc(['accion' => 'cotizar', 'solucion' => 'informativa', 'mensajes' => []])]);
$r = turno('Y con solo el botón de WhatsApp cuánto sería?', $c, $cfg);
caso('preguntó el precio de otro alcance: se le contesta ese precio', strpos(implode("\n", $r), '$20.000') !== false, $J($r));
oa([dc(['accion' => 'esperar'])]);
$r = turno('Si si', $c, $cfg);
caso('el «Si si» que sigue no arranca el pedido de datos: se le pregunta si quiere la demo', !pide_datos($r) && empty($c['datos_pedidos_ts'])
    && count($r) === 1 && strpos($r[0], 'demo') !== false && strpos($r[0], '?') !== false, $J([$r, ajustes($c)]));
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('Si, dale', $c, $cfg);
caso('y con el sí a esa pregunta, ahí sí van los datos', pide_datos($r), $J($r));
// El sí claro a la oferta recién hecha sigue funcionando.
$c = cv_cotizada();
oa([dc(['accion' => 'esperar'])]);
$r = turno('Dale', $c, $cfg);
caso('un «Dale» justo después de la oferta sigue siendo aceptarla (no se rompió)', pide_datos($r), $J([$r, ajustes($c)]));

echo "— 5. Consulta de precio con el rubro ya informado, o con el alcance nombrado —\n";
// Con el rubro sabido: el precio del alcance, mensual primero, anual y pago único en el mismo mensaje.
$c = cv('5491100009105TEST');
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => ['Perfecto, te podemos armar una tienda online para tus zapatillas.'],
        'ficha' => ['rubro' => 'zapatillas', 'que_vende' => 'zapatillas'], 'info_claves' => []])]);
$r = turno('Vendo zapatillas, cuánto sale la página?', $c, $cfg);
$bloque = (string)($r[1] ?? '');
caso('sale la propuesta, UN bloque de precios y la oferta (tres mensajes, sin repetir explicaciones)', count($r) === 3 && strpos($r[2], 'demo gratis') !== false, $J($r));
caso('el bloque arranca por el mensual del alcance', str_starts_with($bloque, 'Tu tienda online sale $30.000 por mes'), $bloque);
caso('dice qué incluye y que no hay cargo aparte ni permanencia', strpos($bloque, 'sin permanencia mínima') !== false && strpos($bloque, 'hosting, dominio, mantenimiento, soporte y un cambio por mes') !== false
    && strpos($bloque, 'No hay un cargo aparte por crearla') !== false && strpos($bloque, 'con el primer pago arrancamos') !== false);
caso('y no esconde el anual ni el pago único, con sus montos de lista', strpos($bloque, '$190.000 por año') !== false && strpos($bloque, 'Pago único: $330.000') !== false
    && strpos($bloque, 'primer año de hosting y dominio') !== false && strpos($bloque, 'mantenimiento con nosotros es opcional') !== false
    && strpos($bloque, 'no se suman') !== false && strpos($bloque, '$70.000') !== false);   // 12-dic: las otras dos en viñetas, «no se suman» y la renovación
$m = wabot_comercial_montos_de_texto($bloque);
caso('el sistema lee del bloque los mismos montos que congela', $m['mensual'] === '$30.000' && $m['anual'] === '$190.000' && $m['unico'] === '$330.000'
    && ($c['comercial_cotizacion']['mensual'] ?? '') === '$30.000' && ($c['comercial_cotizacion']['anual'] ?? '') === '$190.000' && ($c['comercial_cotizacion']['unico'] ?? '') === '$330.000', $J([$m, $c['comercial_cotizacion'] ?? null]));
caso('no promete ventas ni puestos en Google', !preg_match('/garantiz|primer(os)? (puesto|lugar)|vas a vender/iu', $bloque));
caso('sin panel: web profesional $20.000 / $140.000 / $240.000', (function () use ($cfg) {
    $t = wabot_comercial_planes_texto('informativa', wabot_comercial_cotizacion_nueva('informativa', $cfg), $cfg, false, 'mensual');
    return str_starts_with($t, 'Tu sitio profesional sale $20.000 por mes') && strpos($t, '$140.000 por año') !== false && strpos($t, 'Pago único: $240.000') !== false && strpos($t, 'panel') === false;
})());
caso('si pregunta por el anual, el anual va primero', str_starts_with(wabot_comercial_planes_texto('tienda', wabot_comercial_cotizacion_nueva('panel', $cfg), $cfg, false, wabot_comercial_planes_primero(dc(), 'y el plan anual cuánto sale?', [])), 'Tu tienda online con el plan anual sale $190.000 por año'));
caso('si pregunta por el pago único, va el bloque que lo trae primero (el del 14-nov)', (function () use ($cfg) {
    $t = wabot_comercial_planes_texto('tienda', wabot_comercial_cotizacion_nueva('panel', $cfg), $cfg, true, wabot_comercial_planes_primero(dc(), 'se puede hacer un solo pago?', []));
    return strpos($t, '1) Pago único: $330.000') !== false && strpos($t, '1) Pago único') < strpos($t, 'Plan mensual: $30.000');
})());
caso('con planes_orden = unico vuelve entero el bloque del 14-nov', (function () use ($cfg) {
    $GLOBALS['WABOT_TEST_PLANES_ORDEN'] = 'unico';
    $t = wabot_comercial_planes_texto('tienda', wabot_comercial_cotizacion_nueva('panel', $cfg), $cfg, false, 'mensual');
    $GLOBALS['WABOT_TEST_PLANES_ORDEN'] = 'mensual';
    return !str_starts_with($t, 'Tu tienda online');
})());
oa([dc(['accion' => 'esperar'])]);
$r = turno('la 1', $c, $cfg);
caso('«la 1» con el bloque sin numerar no elige ningún plan', empty($c['modalidad_elegida']) && !pide_datos($r), $J([$r, $c['modalidad_elegida'] ?? null]));
// Yenny, 47: pidió el precio de una tienda autogestionable sin contar qué vende; el bot le preguntó a qué se dedicaba, sin precio.
$c = cv('5491100009106TEST');
oa([dc(['accion' => 'responder', 'info_claves' => ['precio_sin_rubro']])]);
$r = turno('Hola que precio sale una tienda on line autogestionable', $c, $cfg);
$todo = implode("\n", $r);
caso('nombra el alcance: recibe el precio de ese alcance', strpos($todo, '$30.000 por mes') !== false && in_array('precio_por_alcance', ajustes($c), true), $J([$r, ajustes($c)]));
caso('y DESPUÉS la pregunta de qué vende, con el porqué; sin la oferta de la demo todavía', str_contains((string)end($r), 'qué vendés') && str_contains((string)end($r), 'Así ')
    && strpos($todo, 'demo gratis') === false && strpos($todo, 'Con gusto te paso los valores') === false, $J($r));
caso('«solo con el botón de WhatsApp» es la web sin panel; «tienda» o «autogestionable», la tienda', wabot_comercial_alcance_nombrado('una pagina solo con whatsapp cuanto sale') === 'informativa'
    && wabot_comercial_alcance_nombrado('una tienda online autogestionable') === 'tienda' && wabot_comercial_alcance_nombrado('cuánto sale una página?') === '');
// Rick, 10: ya había contado su proyecto; a «Cuáles son los valores» el bot le repitió «a qué te dedicás o qué vendés?».
$c = cv('5491100009107TEST');
oa([dc(['accion' => 'responder', 'mensajes' => ['Buenísimo. Y cuál sería la temática de tus comunidades?']])]);
turno('Tengo comunidades en redes sociales con muchos seguidores y me gustaría una página web para monetizar eso', $c, $cfg);
oa([dc(['accion' => 'responder', 'info_claves' => ['precio_sin_rubro']])]);
$r = turno('Cuáles son los valores', $c, $cfg);
$todo = implode("\n", $r);
caso('ya contó su proyecto: no se le repite «a qué te dedicás»', stripos($todo, 'a qué te dedicás') === false, $J($r));
caso('recibe los valores de referencia de los dos alcances (los de la lista) y una sola pregunta concreta', strpos($todo, '$20.000 por mes') !== false && strpos($todo, '$30.000 por mes') !== false
    && substr_count($todo, '?') === 1 && strpos($todo, 'plan anual y pago único') !== false, $J($r));
// El que no contó nada sigue recibiendo la pregunta del rubro (una vez).
$c = cv('5491100009108TEST');
oa([dc(['accion' => 'responder', 'info_claves' => ['precio_sin_rubro']])]);
$r = turno('Hola, precio?', $c, $cfg);
caso('sin haber contado nada ni nombrar el alcance, se le pregunta el rubro explicando para qué', stripos(implode("\n", $r), 'a qué te dedicás') !== false && stripos(implode("\n", $r), 'Así te digo cuál te corresponde') !== false, $J($r));

echo "— 6. Consulta comercial con el pedido de datos pendiente —\n";
$c = cv_con_pedido();
oa([dc(['accion' => 'responder', 'info_claves' => ['hosting']])], [dd(['es_datos' => false])]);
$r = turno('Una consulta, el hosting y el dominio están incluidos?', $c, $cfg);
caso('se contesta la consulta (hosting), no se repite la lista de datos', count($r) >= 1 && stripos(implode("\n", $r), 'hosting') !== false && !pide_datos($r), $J($r));
caso('estado: Datos pendientes', wabot_estado_comercial($c, $cfg) === 'datos_pendientes');
oa([dc(['accion' => 'responder', 'info_claves' => ['titularidad']])], [dd(['es_datos' => false])]);
$r = turno('Y la web después es mía?', $c, $cfg);
caso('la titularidad se contesta con la respuesta vigente, sin cambiarla', stripos(implode("\n", $r), 'El código pasa a ser tuyo') !== false && !pide_datos($r), $J($r));

echo "— 7. Elección de modelo sin confirmación de compra —\n";
$convDemo = ['presentado_ts' => time() - 3600, 'modelo_elegido' => '', 'transcript' => []];
[$d7, $aj7] = wabot_comercial_validar_postdemo(dc(['quiere_avanzar' => true, 'modelo_elegido' => '1', 'mensajes' => ['Avanzamos entonces con el modelo 1']]) + ['pide_pago' => false],
    'El modelo 1 es el que más me gusta', $convDemo, $cfg, []);
caso('«el modelo 1 es el que más me gusta»: se anota el modelo', ($d7['modelo_elegido'] ?? '') === '1');
caso('pero no es querer avanzar ni pedir el pago: no sale el link', empty($d7['quiere_avanzar']) && empty($d7['pide_pago']) && !empty($d7['_modelo_sin_compra']) && in_array('postdemo_modelo_sin_compra', $aj7, true), $J($aj7));
[$d7b] = wabot_comercial_validar_postdemo(dc(['quiere_avanzar' => true, 'modelo_elegido' => '2']) + ['pide_pago' => false], 'Me quedo con el modelo 2, cómo seguimos?', $convDemo, $cfg, []);
caso('con una confirmación clara («cómo seguimos?») sí avanza', !empty($d7b['quiere_avanzar']) && empty($d7b['_modelo_sin_compra']));
[$d7c] = wabot_comercial_validar_postdemo(dc(['quiere_avanzar' => true, 'modelo_elegido' => '1']) + ['pide_pago' => true], 'Me gusta el 1. Hablo con mi marido y te aviso', $convDemo, $cfg, []);
caso('«me gusta el 1, hablo con mi marido y te aviso» (Kimu): ni avanzar ni link', empty($d7c['quiere_avanzar']) && empty($d7c['pide_pago']) && !empty($d7c['sin_link_por_mirar']));

echo "— 8. Pago confirmado con mensajes comerciales en cola —\n";
$c = cv_con_pedido();
oa([dc(['accion' => 'esperar'])]);
turno('Ok ya junto todo y te lo mando. Gracias', $c, $cfg);
caso('hay un recordatorio de datos en cola', !empty($c['datos_demo_espera_ts']) && empty($c['retomar_ts']));
$copia = $c;
// 12-dic: el recordatorio de los datos sale pasada la espera (Pablo, 2-dic), salvo de 23 a 8.
$r8 = cron_datos($copia, $cfg, 2);
caso('sin pago, a las dos horas le pide lo que falta, una vez', count($r8) === 1 && str_contains($J($r8), 'Pudiste juntar los datos'), $J($r8));
$c['pago_confirmado_ts'] = time();   // lo que deja wabot_pago_confirmar (pagos.php) o el botón del panel
caso('con el pago confirmado, el recordatorio en cola no sale', cron_datos($c, $cfg, 2) === [] && empty($c['datos_demo_espera_ts']), $J(enviados()));
caso('y queda anotado que se frenó por el pago', ($c['seguimiento_frenado']['motivo'] ?? '') === 'pago', $J($c['seguimiento_frenado'] ?? null));
caso('ni última llamada, ni plantilla de las 72 h, ni la de interesados', !wabot_ultima_llamada_corresponde($c, $cfg0, time() + 23 * 3600) && !wabot_plantillas_auto_contacto_ok($c, time() + 4 * 86400)
    && wabot_seguimiento_freno($c, $cfg0, time() + 4 * 86400, 'plantilla') === 'pago');
caso('estado: Pago confirmado / desarrollo', wabot_estado_comercial($c, $cfg) === 'pago_confirmado');
$sin = cv('5491100009109TEST', ['ultimo_cliente_ts' => time() - 23.2 * 3600, 'fase' => 'menu', 'transcript' => [
    ['q' => 'cliente', 't' => 'Hola, quiero una página web', 'ts' => time() - 23.2 * 3600], ['q' => 'bot', 't' => 'Te consulto, a qué te dedicás?', 'ts' => time() - 23.2 * 3600 + 30]]]);
caso('una configuración vieja con mínimo 0 tampoco habilita el aviso', !wabot_ultima_llamada_corresponde($sin, $cfg0, time()));
caso('con las 24 h de fábrica no sale nada antes de las 24 h', !wabot_ultima_llamada_corresponde($sin, $cfg, time()) && wabot_seguimiento_freno($sin, $cfg, time(), 'texto') === 'min_horas');
$sin['pago_avisado_ts'] = time() - 3600;
caso('y si avisó que pagó, tampoco', !wabot_ultima_llamada_corresponde($sin, $cfg0, time()));

echo "— 9. Solicitud de atención humana —\n";
foreach (['No me gusta hablar con bot, valoro la atención humana', 'Quiero hablar con una persona', 'Me pueden llamar? Prefiero hablarlo por teléfono', 'Pasame con un asesor por favor'] as $f) {
    caso("«{$f}» pide una persona", wabot_ctx_pide_humano($f));
}
caso('«sos un bot?» o «quiero una web para una persona que vende» no', !wabot_ctx_pide_humano('Sos un bot?') && !wabot_ctx_pide_humano('Quiero una web para mi mamá que vende tortas'));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'info_claves' => ['soy_bot']])]);
$r = turno('No me gusta hablar con bot, valoro la atención humana', $c, $cfg);
caso('el guion comercial se corta: no contesta nada y no se llama al modelo', $r === [] && pedidos() === [], $J($r));
caso('queda derivada por el mecanismo de siempre (pausa humano + pendiente para Pablo)', ($c['comercial_pausa'] ?? '') === 'humano' && !empty($c['handoff_pendiente']) && !empty($c['seguimiento_bloqueado'])
    && ($c['comercial_motivo'] ?? '') === 'Pidió que lo atienda una persona' && empty($c['control_manual']));
caso('estado: Atención humana pendiente; ningún seguimiento', wabot_estado_comercial($c, $cfg) === 'atencion_humana' && wabot_seguimiento_freno($c, $cfg0, time() + 30 * 3600, 'plantilla') === 'humano');
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda'])]);
$r = turno('Hola? hay alguien?', $c, $cfg);
caso('si vuelve a escribir, el bot sigue callado hasta que conteste Pablo', $r === [] && pedidos() === [] && !empty($c['handoff_pendiente']));
wabot_conv_transcript($c, 'humano', 'Hola! Soy Pablo, contame');
caso('cuando Pablo le escribe, el pedido queda cumplido', empty($c['humano_pedido_ts']) && (int)($c['pablo_ultimo_ts'] ?? 0) > 0);

echo "— 10. Mensaje de Pablo que cambia lo acordado —\n";
$c = cv('5491100009110TEST', ['fase' => 'menu', 'ultimo_cliente_ts' => time() - 23.2 * 3600, 'transcript' => [
    ['q' => 'cliente', 't' => 'Hola, quiero una página web', 'ts' => time() - 23.2 * 3600], ['q' => 'bot', 't' => 'Te consulto, a qué te dedicás?', 'ts' => time() - 23.2 * 3600 + 30]]]);
caso('antes de que Pablo escriba, el aviso también está apagado', !wabot_ultima_llamada_corresponde($c, $cfg0, time()));
wabot_conv_transcript($c, 'humano', 'Hola! Quedate tranquila, sin apuro, avisame cuando quieras y lo vemos');
caso('Pablo le dijo «sin apuro, avisame»: queda anotado como lo acordado', (int)($c['pablo_espera_ts'] ?? 0) > 0 && (int)($c['ctx_reevaluar_ts'] ?? 0) > 0);
caso('lo que estaba por salir ya no sale (texto y plantilla)', !wabot_ultima_llamada_corresponde($c, $cfg0, time() + 600)
    && wabot_seguimiento_freno($c, $cfg0, time() + 600, 'texto') === 'pablo' && wabot_seguimiento_freno($c, $cfg0, time() + 86400, 'plantilla') === 'pablo');
foreach (['Buenas! Dale perfecto, no hay apuro.', 'Si, podes consultar cuando quieras', 'nono tranqui', 'Dale, revisalo con tranquilidad y cualquier duda me decís',
          'Perfecto, hablalo tranquila con tu marido y cuando decidan avanzar me escribís'] as $f) {
    caso("Pablo: «{$f}» = lo espera", wabot_ctx_pablo_espera($f));
}
caso('describir el servicio no es decirle que lo espera («podés darlo de baja cuando quieras»)', !wabot_ctx_pablo_espera('Sii, con el plan mensual podés darlo de baja cuando quieras, no tiene permanencia mínima')
    && !wabot_ctx_pablo_espera('Vas a poder modificarlos también, cambiar precios cuando quieras, sin límite') && !wabot_ctx_pablo_espera('Si tranqui el numero lo cambiamos, hay que hacer todas las modificaciones para dejarla terminada'));
$c2 = cv_cotizada();
wabot_conv_transcript($c2, 'humano', 'Dale, te escribo el lunes y lo vemos');
caso('si Pablo pone una fecha («te escribo el lunes»), hasta ese día nada', wabot_retomar_activo($c2, time()) && ($c2['retomar_origen'] ?? '') === 'humano' && wabot_seguimiento_freno($c2, $cfg0, time() + 3600, 'plantilla') === 'retomar');
$c3 = cv_con_pedido();
oa([dc(['accion' => 'esperar'])]);
turno('Ok ya junto todo y te lo mando. Gracias', $c3, $cfg);
$copia = $c3;
$r9 = cron_datos($copia, $cfg, 1.1);
caso('el recordatorio de datos espera la hora de la espera, no las 24 h de los seguimientos', count($r9) === 1, $J($r9));
wabot_conv_transcript($c3, 'humano', 'Tranqui, sin apuro, mandalo cuando puedas');
caso('si Pablo le dijo «sin apuro, mandalo cuando puedas», el bot no le escribe encima a la hora', cron_datos($c3, $cfg, 1.1) === [] && ($c3['seguimiento_frenado']['motivo'] ?? '') === 'pablo', $J([enviados(), $c3['seguimiento_frenado'] ?? null]));
$c4 = cv_cotizada();
wabot_conv_transcript($c4, 'cliente', 'Dale gracias');
caso('un mensaje nuevo del cliente también obliga a mirar de nuevo lo pendiente', (int)($c4['ctx_reevaluar_ts'] ?? 0) > 0);

echo "— 11. Datos de la demo ya proporcionados —\n";
$c = cv_cotizada(['nombre_negocio' => 'Pisada Urbana', 'instagram' => '@pisadaurbana']);
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('Dale, armala', $c, $cfg);
$pedido = implode("\n", $r);
caso('ya dio el nombre, qué vende y el Instagram: no se le vuelven a pedir', strpos($pedido, 'Nombre de tu negocio') === false && strpos($pedido, 'Qué ofrecés') === false && strpos($pedido, 'Instagram del negocio') === false, $pedido);
caso('se le dice que con eso alcanza; logo y fotos, opcionales', strpos($pedido, 'ya tengo lo necesario para armar la demo') !== false && strpos($pedido, 'Si querés') !== false, $pedido);
$c = cv_cotizada(['nombre_negocio' => 'Pisada Urbana']);
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('Dale, armala', $c, $cfg);
$pedido = implode("\n", $r);
caso('si falta un dato, se pide solo ese (el Instagram, «si tenés»)', strpos($pedido, 'Instagram del negocio, si tenés') !== false && strpos($pedido, 'Nombre de tu negocio') === false && strpos($pedido, 'Qué ofrecés') === false, $pedido);
$c = cv_cotizada();
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('Dale, armala', $c, $cfg);
$pedido = implode("\n", $r);
caso('sin nada dado: el pedido corto, primero el nombre y el Instagram; logo y fotos opcionales; sin link obligatorio', strpos($pedido, '- Nombre de tu negocio o marca') !== false
    && strpos($pedido, 'Instagram del negocio, si tenés') !== false && strpos($pedido, 'No es obligatorio') !== false && strpos($pedido, 'gokywebs.com/form') === false, $pedido);

echo "— 12. Presupuesto especial que debe conservarse —\n";
$c = cv('5491100009112TEST');
wabot_conv_transcript($c, 'cliente', 'Tengo una ferretería y quiero una tienda con muchos productos');
wabot_conv_transcript($c, 'humano', "Te la dejo en un precio especial:\n\n1) Plan anual: \$250.000\n2) Plan mensual: \$25.000");
if (function_exists('wabot_comercial_cotizacion_de_pablo')) wabot_comercial_cotizacion_de_pablo($c, "Te la dejo en un precio especial:\n\n1) Plan anual: \$250.000\n2) Plan mensual: \$25.000", $cfg);
$cot = wabot_comercial_cotizacion($c, $cfg);
caso('lo que cotizó Pablo a mano queda como la cotización de la charla', ($cot['mensual'] ?? '') === '$25.000' && ($cot['anual'] ?? '') === '$250.000' && ($cot['origen'] ?? '') === 'pablo', $J($cot));
caso('el pago único que Pablo no nombró no se completa con el de lista', ($cot['unico'] ?? '') === '', $J($cot));
caso('y se reconoce como presupuesto especial', wabot_presupuesto_especial($c, $cfg));
caso('el modelo lo ve en su contexto, con la orden de no pasar el de lista', mb_stripos(wabot_comercial_contexto('Me repetís los precios?', $c, $cfg), 'presupuesto especial que le pasó Pablo') !== false);
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda', 'mensajes' => [], 'ficha' => ['rubro' => 'ferretería', 'que_vende' => 'herramientas']])]);
$r = turno('Me repetís los precios?', $c, $cfg);
$todo = implode("\n", $r);
caso('al repetir el precio salen SUS montos, no los de lista', strpos($todo, '$25.000') !== false && strpos($todo, '$250.000') !== false && strpos($todo, '$30.000') === false && strpos($todo, '$190.000') === false, $J($r));
caso('la cotización congelada sigue siendo la de Pablo', ($c['comercial_cotizacion']['origen'] ?? '') === 'pablo' && ($c['comercial_cotizacion']['mensual'] ?? '') === '$25.000', $J($c['comercial_cotizacion'] ?? null));
caso('estado: Presupuesto especial', wabot_estado_comercial($c, $cfg) === 'presupuesto_especial', wabot_estado_comercial($c, $cfg));
oa([dc(['accion' => 'cotizar', 'solucion' => 'reservas', 'mensajes' => ['Perfecto, con turnos sería otro plan']])]);
$r = turno('Y si le sumo turnos online a la tienda?', $c, $cfg);
caso('si pide otra cotización, no se le pasa el de lista: lo ve Pablo', $r === [] && !empty($c['handoff_pendiente']) && in_array('presupuesto_especial_humano', ajustes($c), true)
    && ($c['comercial_cotizacion']['mensual'] ?? '') === '$25.000', $J([$r, ajustes($c)]));
$cl = cv('5491100009113TEST');
wabot_conv_transcript($cl, 'cliente', 'Vendo ropa');
wabot_comercial_cotizacion_de_pablo($cl, "Podés elegir entre dos planes:\n\n1) Plan anual: \$190.000\n2) Plan mensual: \$30.000", $cfg);
caso('si Pablo ofrece dos modalidades de lista no se agrega una tercera', wabot_presupuesto_especial($cl, $cfg) && $cl['comercial_cotizacion']['unico'] === '', $J($cl['comercial_cotizacion'] ?? null));
caso('las dos webs juntas también son un presupuesto especial', wabot_presupuesto_especial(['comercial_dos_webs' => ['anual' => '$280.000', 'mensual' => '$40.000']], $cfg));
caso('el precio de lista no lo es', !wabot_presupuesto_especial(['comercial_cotizacion' => wabot_comercial_cotizacion_nueva('panel', $cfg)], $cfg));

echo "— 13. Ejemplos por rubro, desde el catálogo del portfolio —\n";
$cat = wabot_ejemplos_catalogo();
caso('lee el catálogo del portfolio (formato de portfolio/data.js) y descarta lo que no es una web', count($cat) === 4 && !in_array('moksha', array_column($cat, 'id'), true), $J(array_column($cat, 'id')));
caso('con tipo doble también lo lee', (array_column($cat, 'tipo', 'id')['esbelt'] ?? '') === 'ecommerce,landing');
$lenc = wabot_ejemplos_buscar('vendo lencería por mayor');
caso('lencería: encuentra los dos trabajos publicados', array_column($lenc, 'id') === ['intimatebycelina', 'esbelt'], $J(array_column($lenc, 'id')));
caso('una muestra propia (demo) no se pasa como web terminada', wabot_ejemplos_buscar('veterinaria') === [] && count(wabot_ejemplos_buscar('veterinaria', 2, true)) === 1);
// 12-dic (5491158252813, «Donde puedo ver sus trabajos»): nombró bernalfleetconsulting.com.ar, en pausa desde el 1-dic (da 503).
$GLOBALS['WABOT_TEST_BAJAS_ARCHIVO'] = $tmp . '/webs-bajas.json';
file_put_contents($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO'], json_encode(['bajas' => [['web' => 'Esbelt', 'dominio' => 'esbelt.com.ar', 'tipo' => 'pausa', 'fecha' => '2026-12-01'],
    ['web' => 'Sparrow', 'dominio' => 'sparrow.com.ar', 'fecha' => '2026-11-01', 'reactivada' => '2026-11-20']]]));
caso('12-dic: una web en pausa o de baja (Mantenimiento → Bajas) no sale como ejemplo; una reactivada sí', array_column(wabot_ejemplos_buscar('vendo lencería por mayor'), 'id') === ['intimatebycelina']
    && array_column(wabot_ejemplos_buscar('zapatillas'), 'id') === ['sparrow'], $J([wabot_ejemplos_buscar('vendo lencería por mayor'), wabot_ejemplos_apagadas()]));
unset($GLOBALS['WABOT_TEST_BAJAS_ARCHIVO']);
caso('12-dic: sin la lista de bajas, todos los publicados', count(wabot_ejemplos_buscar('vendo lencería por mayor')) === 2);
caso('«no veo de lencería» pide un ejemplo de su rubro; «tenés ejemplos?» no', wabot_ejemplos_pide_de_rubro('no veo de lenceria') && wabot_ejemplos_pide_de_rubro('Tenés algún ejemplo del mismo rubro?') && !wabot_ejemplos_pide_de_rubro('Tenés ejemplos?'));
// Morena, 43: «no tengo confirmado que hayamos hecho una de lencería antes».
$c = cv_cotizada([], 'tienda', 'Vendo lencería por mayor', ['rubro' => 'lencería mayorista', 'que_vende' => 'lencería']);
oa([dc(['accion' => 'responder', 'mensajes' => ['No tengo confirmado que hayamos hecho una de lencería antes']])]);
$r = turno('No veo de lenceria, hicieron alguna?', $c, $cfg);
$todo = implode("\n", $r);
caso('contesta con los trabajos reales de ese rubro y sus links', strpos($todo, 'intimatebycelina.com.ar') !== false && strpos($todo, 'esbelt.com.ar') !== false && in_array('ejemplos_rubro', ajustes($c), true), $J($r));
caso('y lo que el modelo afirmaba («no tengo confirmado que hayamos hecho…») no sale', stripos($todo, 'confirmado') === false, $J($r));
caso('ver ejemplos no es aceptar la demo', empty($c['datos_pedidos_ts']) && !pide_datos($r));
$c = cv_cotizada([], 'informativa', 'Soy apicultor, vendo miel', ['rubro' => 'apicultura', 'que_vende' => 'miel']);
oa([dc(['accion' => 'responder', 'mensajes' => ['Nunca hicimos una web de apicultura']])]);
$r = turno('Tenés algún ejemplo de mi rubro?', $c, $cfg);
$todo = implode("\n", $r);
caso('sin un trabajo de ese rubro: lo dice claro, sin afirmar que nunca se hizo, y ofrece el portfolio y la demo', stripos($todo, 'no tengo un ejemplo a mano') !== false && stripos($todo, 'nunca') === false
    && strpos($todo, 'gokywebs.com/portfolio') !== false && stripos($todo, 'demo') !== false, $J($r));
caso('no inventa links: todo link que sale está en el catálogo o es el portfolio', (function () use ($todo, $cat) {
    preg_match_all('~[a-z0-9.-]+\.(?:com\.ar|com|studio)(?:/[a-z]+)?~i', $todo, $m);
    foreach ($m[0] as $u) if (stripos($u, 'gokywebs.com/portfolio') === false && !array_filter($cat, fn($e) => stripos($e['url'], $u) !== false)) return false;
    return true;
})());
$real = dirname(__DIR__) . '/portfolio/data.js';
if (is_file($real)) {
    $n = count(wabot_ejemplos_catalogo($real));
    caso('el catálogo real del sitio se lee entero (más de 100 trabajos) y trae lencería', $n > 100 && count(wabot_ejemplos_buscar('lencería', 2, false, $real)) >= 1, (string)$n);
} else {
    echo "  · (portfolio/data.js no está en esta copia: el catálogo real se prueba donde esté el sitio completo)\n";
}

echo "— 13b. Repaso de las charlas que ya estaban en curso (contexto-repaso.php) —\n";
$vieja = ['tel' => '5491100009120TEST', 'datos_demo_espera_ts' => time() - 600, 'transcript' => [
    ['q' => 'cliente', 't' => 'Vendo ropa, cuánto sale?', 'ts' => 100], ['q' => 'bot', 't' => 'Tu tienda online sale $30.000 por mes', 'ts' => 110],
    ['q' => 'cliente', 't' => 'Dale', 'ts' => 120], ['q' => 'bot', 't' => 'Para armar la demo necesito…', 'ts' => 130],
    ['q' => 'cliente', 't' => 'No gracias no puedo afrontar los costos', 'ts' => 140]]];
$antes = $vieja;
$s = wabot_ctx_senales_de_transcript($vieja);
caso('una charla de antes del cambio: releyéndola aparece el no y su motivo', (int)($s['rechazo_ts'] ?? 0) === 140 && ($s['rechazo_motivo'] ?? '') === 'dinero');
caso('releer no toca la charla ni cancela nada', $vieja === $antes && !isset($s['transcript']));
caso('con esas señales anotadas, lo que estaba por salir queda frenado', wabot_seguimiento_freno(array_merge($vieja, $s), $cfg, time(), 'datos_demo') === 'rechazo');
$vieja['transcript'][] = ['q' => 'cliente', 't' => 'Che, y si lo pago en cuotas con tarjeta se puede?', 'ts' => 150];
caso('si después volvió con una consulta, el no ya no cuenta', !isset(wabot_ctx_senales_de_transcript($vieja)['rechazo_ts']));
$vieja['transcript'][] = ['q' => 'cliente', 't' => 'Quiero hablar con una persona', 'ts' => 160];
$vieja['transcript'][] = ['q' => 'humano', 't' => 'Hola, soy Pablo. Sin apuro, avisame', 'ts' => 170];
$s = wabot_ctx_senales_de_transcript($vieja);
caso('el pedido de una persona queda cumplido cuando Pablo le escribió, y queda su «sin apuro»', !isset($s['humano_pedido_ts']) && (int)($s['pablo_espera_ts'] ?? 0) === 170 && (int)($s['pablo_ultimo_ts'] ?? 0) === 170);
$repaso = (string)file_get_contents(__DIR__ . '/contexto-repaso.php');
caso('el repaso es de consola, en seco si no se le dice «aplicar», y no manda nada', strpos($repaso, "php_sapi_name() !== 'cli'") !== false && strpos($repaso, "in_array('aplicar', \$args, true)") !== false
    && strpos($repaso, 'wabot_enviar') === false && strpos($repaso, 'wabot_template') === false);

echo "— 14. Estados y otros alcances —\n";
caso('consulta sin calificar', wabot_estado_comercial(cv('5491100009114TEST', ['transcript' => [['q' => 'cliente', 't' => 'Hola', 'ts' => time()]]]), $cfg) === 'pendiente_calificar');
caso('consulta comercial pendiente de respuesta', wabot_estado_comercial(cv('5491100009114TEST', ['handoff_pendiente' => true, 'precio_dado' => true, 'transcript' => [['q' => 'bot', 't' => 'x', 'ts' => 1], ['q' => 'cliente', 't' => 'Y se puede integrar con mi sistema de stock?', 'ts' => 2]]]), $cfg) === 'pendiente_respuesta');
caso('interés en demo (oferta hecha, esperando)', wabot_estado_comercial(cv_cotizada(), $cfg) === 'interes_demo');
caso('demo en preparación y demo entregada', wabot_estado_comercial(['lead_creado' => true, 'link_form_enviado' => true], $cfg) === 'demo_preparacion' && wabot_estado_comercial(['presentado_ts' => time(), 'lead_creado' => true], $cfg) === 'demo_entregada');
$ins = wabot_comercial_instrucciones_comportamiento();
caso('las instrucciones ya no asumen que «clases virtuales» es una plataforma de cursos grabados', mb_stripos($ins, 'asumí que quiere darlas desde la web') === false && mb_stripos($ins, 'cursos grabados') !== false);
caso('el precio es por web salvo el bloque conjunto', mb_stripos($ins, 'El precio de lista es por web') !== false && strpos((string)$cfg['comercial']['dos_webs_planes'], 'por las dos') !== false);
caso('las integraciones con sistemas externos no se confirman: se derivan', mb_stripos($ins, 'no prometas sincronización') !== false);
caso('los servicios que no hacemos siguen con su respuesta (publicidad, redes, logo, fotos)', stripos((string)$cfg['info']['marketing'], 'no hacemos') !== false && stripos((string)$cfg['info']['logo'], 'Logos no hacemos') !== false && stripos((string)$cfg['info']['no_hacemos'], 'no lo hacemos') !== false);

foreach (['Mi negocio ofrece atención personalizada', 'No necesito hablar con una persona, podemos seguir por acá',
          'Quiero que en la web diga: llamame', 'Mi socio dijo «pasame con Pablo»', 'Quiero que mis clientes puedan hablar con una persona'] as $texto) {
    caso($texto . ' no deriva la charla', !wabot_ctx_pide_humano($texto));
}
$c = cv();
oa([]);
caso('«Pasame con Pablo» deja el chat pendiente sin llamar al modelo ni contestar', turno('Pasame con Pablo', $c, $cfg) === [] && !empty($c['handoff_pendiente']) && pedidos() === []);
$ts = time() - 4 * 86400;
$c = cv();
wabot_ctx_anotar($c, 'cliente', 'Lo hablo con mi socio', $ts);
foreach (['Gracias por la info', 'Mil gracias por tu tiempo', 'Buen día', 'Gracias por tu mensaje, te responderemos lo antes posible'] as $texto) {
    wabot_ctx_anotar($c, 'cliente', $texto, $ts + 3600);
    caso($texto . ' conserva la evaluación original', ($c['evaluando_ts'] ?? 0) === $ts);
}
caso('al día tres queda pendiente de retomar sin habilitar por sí solo una plantilla', wabot_estado_comercial($c, $cfg, $ts + 3*86400) === 'evaluacion_vencida'
    && wabot_seguimiento_freno($c, $cfg, $ts + 3*86400, 'plantilla') === '' && !wabot_seguimiento_interesado_corresponde($c, $cfg, $ts + 3*86400));
$c['retomar_ts'] = $ts + 86400;
$c['retomar_marcado_ts'] = $ts;
caso('el plazo explícito sustituye los tres días', wabot_seguimiento_freno($c, $cfg, $ts + 3600) === 'retomar' && wabot_seguimiento_freno($c, $cfg, $ts + 86401) === '');
wabot_ctx_anotar($c, 'cliente', 'No me escriban más', $ts);
foreach (['Buen día', 'Cuánto cuesta la web?', 'Ya decidimos avanzar'] as $texto) {
    wabot_ctx_anotar($c, 'cliente', $texto, time());
    caso($texto . ' respeta el pedido de no recibir seguimientos', wabot_seguimiento_freno($c, $cfg, time(), 'plantilla') === 'no_contactar');
}
caso('rechazar el mensual no rechaza la web', wabot_ctx_rechazo('No me interesa el mensual, quiero pago único') === '');
caso('un agradecimiento junto a un rechazo por dinero no es autorespuesta', wabot_ctx_rechazo('No tengo plata, gracias por tu mensaje') === 'dinero');
foreach (['pago único de $240.000' => 'unico', 'mensual de $23.000' => 'mensual', 'anual de $150.000' => 'anual'] as $texto => $k) {
    $c = cv();
    $c['transcript'][] = ['q' => 'humano', 't' => 'Para vos ' . $texto, 'ts' => $ts];
    $fallback = wabot_comercial_cotizacion($c, $cfg);
    $ok = wabot_comercial_cotizacion_de_pablo($c, 'Para vos ' . $texto, $cfg);
    $cot = wabot_comercial_cotizacion($c, $cfg);
    $bloque = wabot_comercial_planes_texto('tienda', $cot, $cfg);
    caso($texto . ' se recupera, se guarda y sale solo', $ok && wabot_comercial_cotizacion_valida($cot) && wabot_presupuesto_especial($c, $cfg)
        && $cot[$k] === $fallback[$k] && substr_count($bloque, '$') === 1 && str_contains($bloque, $cot[$k]));
}
$c = cv();
$c['comercial_cotizacion'] = wabot_comercial_cotizacion_nueva('panel', $cfg);
$c['transcript'][] = ['q' => 'humano', 't' => 'Para vos pago único de $240.000', 'ts' => $c['comercial_cotizacion']['ts'] + 1];
$recuperada = wabot_comercial_cotizacion($c, $cfg);
caso('la oferta humana posterior se recupera sobre una cotización vieja del bot', $recuperada['unico'] === '$240.000' && $recuperada['mensual'] === '');
caso('un cambio extra con abono no reemplaza el precio de la web', !wabot_comercial_cotizacion_de_pablo($c, 'Los cambios extra salen $10.000 por mes', $cfg));
$dos = 'Plan mensual: $30.000. Plan anual: $190.000. Pago único de ';
wabot_comercial_cotizacion_de_pablo($c, $dos . '$330.000', $cfg);
caso('actualizar solo el pago único reemplaza el valor y repetirlo es idempotente', wabot_comercial_cotizacion_de_pablo($c, $dos . '$240.000', $cfg)
    && !wabot_comercial_cotizacion_de_pablo($c, $dos . '$240.000', $cfg) && $c['precio_unico_cotizado'] === '$240.000');
foreach (['tienda', 'informativa_panel', 'informativa'] as $sol) {
    $c = cv_cotizada([], $sol);
    oa([dc(['accion' => 'responder', 'mensajes' => ['Respuesta genérica']])]);
    $r = implode(' ', turno('Y yo te tendría que compartir las fotos que quiero que estén? Porque tengo algunas fotos de lo que hice.', $c, $cfg));
    caso($sol . ' acepta las fotos y describe solo sus funciones', str_contains($r, 'agregamos') && str_contains($r, 'panel') === ($sol !== 'informativa') && str_contains($r, 'stock') === ($sol === 'tienda'), $r);
    if ($sol === 'informativa') {
        oa([dc(['accion' => 'responder', 'mensajes' => ['Te enseño personalmente a usar tu panel']])]);
        $r = implode(' ', turno('Vos me explicás entonces', $c, $cfg));
        caso('en la web sin panel los cambios los hace el equipo', str_contains($r, 'los cambios los hacemos nosotros') && !str_contains($r, 'tutorial'), $r);
        continue;
    }
    oa([dc(['accion' => 'responder', 'mensajes' => ['Te doy una capacitación personal']])]);
    $r = implode(' ', turno('Ah buenísimo. Vos me explicás entonces', $c, $cfg));
    caso($sol . ' explica el tutorial y soporte mensual', str_contains($r, 'video tutorial') && str_contains($r, 'mensual incluye soporte') && !preg_match('~https?:|capacitación~u', $r), $r);
}

// El cron tiene el candado. Otro proceso ejecuta las dos operaciones del webhook: encola y no logra tomarlo.
$c = cv_con_pedido(['nombre_negocio' => 'Pisada Urbana']);
oa([dc(['accion' => 'esperar'])]);
turno('Dale, después te paso fotos', $c, $cfg);
$r10 = cron_datos($c, $cfg, 1.1);
caso('a la hora arma con los datos sabidos y lo confirma, sin pedir nada', !empty($c['lead_creado']) && count($r10) === 1 && str_starts_with((string)$r10[0], 'Perfecto'), $J($r10));
$clave = 'TESTCOLADIC' . getmypid();
$c = cv($clave);
$lock = wabot_lock_tomar($clave);
try {
    $codigo = 'require $argv[1]; wabot_cola_encolar($argv[2], "No me escriban más", "No me escriban más"); exit(wabot_lock_tomar($argv[2]) ? 1 : 0);';
    $p = proc_open([PHP_BINARY, '-r', $codigo, __DIR__ . '/lib.php', $clave], [], $pipes);
    caso('el proceso entrante deja el rechazo en cola mientras el cron tiene el candado', is_resource($p) && proc_close($p) === 0 && wabot_cola_tiene($clave));
    foreach (['datos_demo', 'plantilla', 'oferta', 'entrega'] as $tipo) {
        caso('cola bloquea ' . $tipo . ' antes de enviar y conserva el mensaje', !wabot_seguimiento_validar_envio($c, $cfg, time(), $tipo, $tipo)
            && $c['seguimiento_frenado']['motivo'] === 'mensaje_pendiente' && wabot_cola_tiene($clave));
    }
    $tanda = wabot_cola_drenar($clave);
    wabot_ctx_anotar($c, 'cliente', $tanda[0]['t'], time());
    caso('una vez drenado, el rechazo frena por su contenido', !wabot_seguimiento_validar_envio($c, $cfg, time(), 'plantilla', 'demo') && $c['seguimiento_frenado']['motivo'] === 'no_contactar');
} finally {
    wabot_lock_soltar($lock);
    @unlink(wabot_cola_path($clave));
}
foreach (['No quiero que me escriban más', 'Por favor no vuelvan a contactarme',
          'No quiero más mensajes automáticos', str_repeat('Te cuento mi situación. ', 30) . 'No me contacten más'] as $mensaje) {
    $cv = cv();
    oa([]);
    $salio = turno($mensaje, $cv, $cfg);
    caso('baja explícita incluso con contexto: ' . mb_substr($mensaje, -28),
        $salio === [] && pedidos() === [] && !empty($cv['no_contactar_ts']));
}
foreach (['Que el botón diga «no me escriban más»', 'No me manden más fotos, pasame el precio'] as $mensaje) {
    caso('el contenido o un límite a las fotos no es una baja: ' . $mensaje, wabot_ctx_rechazo($mensaje) === '');
}
foreach (['No necesito presupuesto, pasame con Pablo', 'Hay alguien que me pueda atender?', 'Me gustaría que me llame Pablo'] as $mensaje) {
    caso('pedido de atención directa: ' . $mensaje, wabot_ctx_pide_humano($mensaje) && wabot_handoff_causa_explicita($mensaje) === 'pide_humano');
}
foreach (['No necesito hablar con una persona', 'Quiero que en la web diga: llamame', 'Mi socio dijo «pasame con Pablo»'] as $mensaje) {
    caso('el motor alternativo también respeta la negación o la cita', wabot_handoff_causa_explicita($mensaje) !== 'pide_humano' && !wabot_pide_llamada($mensaje));
}
$cv = cv();
$ts = time() - 48 * 3600;
wabot_ctx_anotar($cv, 'humano', 'Sin apuro, avisame', $ts);
wabot_ctx_anotar($cv, 'cliente', 'Muchas gracias por la info', $ts + 60);
$cv['ultimo_cliente_ts'] = $ts + 60;
caso('el agradecimiento respeta también la espera acordada por Pablo', wabot_seguimiento_freno($cv, $cfg, time(), 'plantilla') === 'pablo');
wabot_ctx_anotar($cv, 'cliente', 'Ya decidimos avanzar', time());
caso('una decisión nueva permite retomar', empty($cv['pablo_espera_ts']));
$cv = cv_cotizada();
$cv['ultimo_ts'] = time() - 10 * 86400;
$cv['retomar_ts'] = time() + 7 * 86400;
caso('una fecha futura conserva el proyecto y su cotización tras diez días', !wabot_conv_reset_si_vieja($cv, ['reset_dias' => 7]) && !empty($cv['comercial_cotizacion']));
$cv = cv();
$cv['session_started_ts'] = time();
$cv['transcript'][] = ['q' => 'humano', 'ts' => time() - 300, 't' => 'Para vos pago único de $240.000'];
caso('un proyecto nuevo no hereda una oferta de otra sesión', wabot_comercial_cotizacion($cv, $cfg) === null);

$cv = cv_cotizada();
$cv['comercial_dos_webs'] = ['soluciones' => ['informativa', 'tienda'], 'mensual' => '$37.000', 'anual' => '$279.000'];
oa([dc(['accion' => 'cotizar', 'solucion' => 'tienda'])]);
$salio = implode(' ', turno('Cuánto era por las dos webs?', $cv, $cfg));
caso('repite el presupuesto conjunto histórico aunque el modelo elija solo tienda',
    str_contains($salio, '$37.000') && str_contains($salio, '$279.000') && !str_contains($salio, '$30.000'), $salio);
caso('el pago de dos webs no usa el enlace de una sola', wabot_comercial_postdemo_pago($cv, $cfg, 'mensual') === null);
$cv = cv_cotizada();
caso('un comentario de mantenimiento no reemplaza el presupuesto', !wabot_comercial_cotizacion_de_pablo($cv, 'El mantenimiento cuesta $10.000 por mes', $cfg));
$m = wabot_comercial_montos_ofrecidos('Para vos pago único de $240.000, la mensualidad sigue en $23.000 y el mantenimiento opcional sale $10.000 por mes');
caso('reconoce las dos modalidades ofrecidas y separa el extra', $m['unico'] === '$240.000' && $m['mensual'] === '$23.000');
caso('la consulta directa por el tutorial de la web sin panel explica quién hace los cambios', str_contains(wabot_texto_info('video_panel', $cfg, ['tipo' => 'landing']), 'los cambios los hacemos nosotros'));

$c = cv_con_pedido();
$c['retomar_ts'] = time() + 4 * 86400;
$c['datos_demo_parcial'] = dd(['nombre_negocio' => 'Peluquería Sol', 'resumen' => 'Cortes y color']);
$c['datos_demo_espera_ts'] = time();
$c['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($c);
caso('si la ficha está completa, la fecha futura frena el mensaje y permite prepararla', cron_datos($c, $cfg, 2) === [] && !empty($c['lead_creado']));

require_once __DIR__ . '/respuestas-rapidas.php';
$cv = cv_cotizada();
wabot_comercial_cotizacion_de_pablo($cv, 'Para vos pago único de $245.000', $cfg);
$catalogo = [['titulo' => 'Planes', 'items' => ['Plan mensual: {ecommerce_mensual}', 'Activá con gokywebs.com/pago/unico330', 'Contame sobre tu negocio']]];
$vista = json_encode(wabot_respuestas_rapidas_visibles($catalogo, $cv, $cfg), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
caso('el panel ofrece el importe especial y conserva las respuestas sin precios', str_contains($vista, '$245.000') && str_contains($vista, 'Contame sobre tu negocio')
    && !str_contains($vista, 'unico330') && !str_contains($vista, '$30.000'));

foreach (['Gracias por toda la info', 'Te agradezco mucho por toda la información'] as $agradecimiento) {
    $cv = cv();
    wabot_ctx_anotar($cv, 'humano', 'Sin apuro, avisame', 100);
    wabot_ctx_anotar($cv, 'cliente', $agradecimiento, 110);
    caso('el mensaje de cortesía conserva la espera acordada: ' . $agradecimiento, ($cv['pablo_espera_ts'] ?? 0) === 100);
}
caso('descartar la consulta al socio no abre una espera', !wabot_ctx_evalua('No necesito hablarlo con mi socio, quiero avanzar'));
$extras = [['titulo' => 'Otros', 'items' => ['El dominio extra cuesta $18.000', 'Elegí acá: gokywebs.com/webcompleta']]];
$especial = ['tipo' => 'ecommerce', 'comercial_cotizacion' => ['origen' => 'pablo', 'plan' => 'panel', 'unico' => '$245.000']];
$vista = json_encode(wabot_respuestas_rapidas_visibles($extras, $especial, $cfg), JSON_UNESCAPED_SLASHES);
caso('un presupuesto especial conserva el extra guardado y oculta el checkout estándar', str_contains($vista, '$18.000') && !str_contains($vista, 'webcompleta'));

caso('una petición directa de no escribir alcanza sin decir «más»', wabot_ctx_rechazo('Por favor no me escriban') === 'no_contactar');
caso('pedir que no escriban más tarde no cancela todo contacto', wabot_ctx_rechazo('No me escriban más tarde, ahora puedo hablar') !== 'no_contactar');
caso('rechazar contratar una modalidad permite elegir otra', wabot_ctx_rechazo('No quiero contratar el mensual, quiero el pago único') === '');
caso('rechazar la contratación no reactiva la venta', wabot_ctx_rechazo('No quiero contratar') === 'no_interesa');
$cv = cv();
wabot_ctx_anotar($cv, 'cliente', 'No me interesa', 100);
wabot_ctx_anotar($cv, 'cliente', "Mi socio dijo 'quiero avanzar'", 110);
caso('citar la decisión de otro no reabre el rechazo', ($cv['rechazo_ts'] ?? 0) === 100);

$cv = cv_cotizada();
wabot_comercial_cotizacion_de_pablo($cv, 'Para la tienda, pago único de $240.000', $cfg);
caso('el descuento de la tienda no dirige al checkout de la web sin panel aunque coincida el total',
    wabot_comercial_postdemo_pago($cv, $cfg, 'propia') === null && !wabot_planes_paginas_corresponde('ecommerce', $cv, $cfg, ['unico']));
wabot_comercial_cotizacion_de_pablo($cv, 'Para la tienda, plan anual de $245.000', $cfg);
caso('un anual a medida no hereda la seña de lista', wabot_precio_vigente($cv, $cfg)['sena'] === '' && $cv['sena_cotizada'] === '');

wabot_comercial_cotizacion_de_pablo($cv, 'Para vos plan anual de $190.000, seña de $35.000', $cfg);
caso('una seña explícita distinta queda en la charla y frena el checkout que cobra más', wabot_precio_vigente($cv, $cfg)['sena'] === '$35.000'
    && wabot_comercial_postdemo_pago($cv, $cfg, 'unico') === null && !wabot_planes_paginas_corresponde('ecommerce', $cv, $cfg, ['anual']));

wabot_comercial_cotizacion_de_pablo($cv, 'Para la tienda, mensual de $30.000', $cfg);
$pago = wabot_comercial_postdemo_pago($cv, $cfg);
caso('si la única modalidad coincide con el alcance y el cobro, conserva su enlace', ($pago['pagina'] ?? '') === 'mensual30000'
    && wabot_planes_paginas_corresponde('ecommerce', $cv, $cfg, ['mensual']) && !wabot_planes_paginas_corresponde('ecommerce', $cv, $cfg, ['anual']));

echo "\n— «Mañana te mando el logo» con los datos pedidos no frena la entrega (10-dic) —\n";
$c = cv_con_pedido();
wabot_conv_transcript($c, 'cliente', 'Zapas Lanús, vendo zapatillas. Mañana te mando el logo');
caso('la fecha queda anotada, puesta por el cliente', wabot_retomar_activo($c, time()) && ($c['retomar_origen'] ?? '') === 'cliente', $J([$c['retomar_dia'] ?? null, $c['retomar_origen'] ?? null]));
caso('no frena el acuse, la confirmación ni la demo que pidió', wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'entrega') === '', wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'entrega'));
caso('pero sí los seguimientos y las plantillas', wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'plantilla') === 'retomar' && wabot_seguimiento_freno($c, $cfg0, time() + 3600, 'texto') === 'retomar');
$c2 = cv_con_pedido();
wabot_retomar_fijar($c2, gmdate('Y-m-d', time() + 3 * 86400), 'humano', 'lo vemos el lunes');
caso('la fecha que puso Pablo sigue frenando también la entrega', wabot_seguimiento_freno($c2, $cfg0, time() + 3600, 'entrega') === 'retomar');
$c3 = cv_cotizada();
wabot_conv_transcript($c3, 'cliente', 'El viernes te confirmo si la quiero');
caso('y una fecha del cliente sin los datos pedidos, también', wabot_seguimiento_freno($c3, $cfg0, time() + 3600, 'entrega') === 'retomar', $J([$c3['retomar_dia'] ?? null]));

echo "\n— Contar cómo quiere la web no es decir que no (10-dic) —\n";
$conPregunta = function ($pregunta) { $c = cv_cotizada(); wabot_conv_transcript($c, 'bot', $pregunta); return $c; };
caso('«Dale, armala. No quiero nada muy complicado» no es un rechazo', wabot_ctx_rechazo('Dale, armala. No quiero nada muy complicado') === '');
caso('«No me interesa vender online, solo mostrar los trabajos» tampoco', wabot_ctx_rechazo('No me interesa vender online, solo mostrar los trabajos') === '');
caso('«no me interesa el carrito» / «no me interesa que tenga pagos» tampoco', wabot_ctx_rechazo('no me interesa el carrito') === '' && wabot_ctx_rechazo('No me interesa que tenga pagos online') === '');
caso('«por ahora no» a «Vas a tomar turnos online?» es una respuesta', wabot_ctx_rechazo('por ahora no', $conPregunta('Genial! Vas a tomar turnos online desde la web?')) === '');
caso('«por ahora no» a la oferta de la demo sí es un no', wabot_ctx_rechazo('por ahora no', $conPregunta('Querés que te armemos una demo sin compromiso?')) === 'no_interesa');
caso('los no de verdad siguen siendo no', wabot_ctx_rechazo('No me interesa, gracias') === 'no_interesa' && wabot_ctx_rechazo('no me interesa') === 'no_interesa'
    && wabot_ctx_rechazo('No quiero nada, gracias') === 'no_interesa' && wabot_ctx_rechazo('no quiero nada') === 'no_interesa'
    && wabot_ctx_rechazo('Por ahora no, gracias') === 'no_interesa' && wabot_ctx_rechazo('no me interesa la web') === 'no_interesa'
    && wabot_ctx_rechazo('No me interesa tener una página') === 'no_interesa',
    json_encode([wabot_ctx_rechazo('No me interesa, gracias'), wabot_ctx_rechazo('no me interesa'), wabot_ctx_rechazo('No quiero nada, gracias'), wabot_ctx_rechazo('no quiero nada'), wabot_ctx_rechazo('Por ahora no, gracias'), wabot_ctx_rechazo('no me interesa la web'), wabot_ctx_rechazo('No me interesa tener una página')]));

echo "\n— Pedir la demo con todas las letras es aceptar, aunque después «la mire y avise» (10-dic) —\n";
caso('«Dale, armala y la miro y te digo» pide la demo, no la está evaluando', wabot_ctx_pide_demo('Dale, armala y la miro y te digo') && !wabot_ctx_evalua('Dale, armala y la miro y te digo'));
caso('«Sí, hacela y te aviso» / «mandame la muestra y lo vemos» también', !wabot_ctx_evalua('Sí, hacela y te aviso') && wabot_ctx_pide_demo('Mandame la muestra y lo vemos'));
caso('«antes de que la armen lo hablo con mi socio» sigue siendo evaluar', !wabot_ctx_pide_demo('Antes de que la armen lo hablo con mi socio') && wabot_ctx_evalua('Antes de que la armen lo hablo con mi socio'));
caso('«no la armes todavía, lo hablo con mi marido y te aviso» también', !wabot_ctx_pide_demo('No la armes todavía, lo hablo con mi marido y te aviso') && wabot_ctx_evalua('No la armes todavía, lo hablo con mi marido y te aviso'));
caso('«quiero que me llamen más clientes» no pide una persona', !wabot_ctx_pide_humano('Quiero que me llamen más clientes') && !wabot_ctx_pide_humano('quiero que me llamen para pedir presupuesto desde la web'));
caso('«prefiero que me llamen» / «quiero que me llamen por favor» sí', wabot_ctx_pide_humano('Prefiero que me llamen') && wabot_ctx_pide_humano('quiero que me llamen por favor'));
$c = cv_cotizada();
oa([dc(['accion' => 'responder', 'intencion' => 'posterga', 'mensajes' => ['Dale, pensalo tranquilo']])]);
turno('Lo pienso y te aviso', $c, $cfg);
oa([dc(['accion' => 'formulario', 'intencion' => 'acepta'])]);
$r = turno('Armala', $c, $cfg);
caso('«Armala» después de «lo pienso y te aviso»: arranca el pedido de los datos', $r !== [] && !array_intersect(['acuse_tras_postergar', 'acuse_en_evaluacion'], ajustes($c)), $J([$r, ajustes($c)]));

echo "\n— Revisión del diff (10-dic): los no de verdad, el pedido de una persona y el de la demo —\n";
foreach (['No me interesa. Que tengas buen día', 'Gracias pero no me interesa, que sigas bien', 'No quiero nada, que tengas buen día', 'No quiero nada, de verdad', 'No quiero nada de eso, gracias',
          'No me interesa lo de la página, gracias', 'No me interesa el plan', 'No me interesa, usaré Instagram nomás', 'No me interesa sumarme'] as $m) caso("«{$m}» es un no", wabot_ctx_rechazo($m) === 'no_interesa', wabot_ctx_rechazo($m));
foreach (['No me interesa tener una tienda', 'No me interesa tener el carrito', 'No me interesa vender en la web', 'No me interesa la venta online', 'Dale, armala. No quiero nada muy complicado'] as $m) caso("«{$m}» no es un no", wabot_ctx_rechazo($m) === '', wabot_ctx_rechazo($m));
foreach (['Prefiero que me llamen más tarde', 'Quiero que me llamen por la tarde', 'Quiero que me llamen para consultar unas dudas', 'Quiero que me llamen los de ventas'] as $m) caso("«{$m}» pide una persona", wabot_ctx_pide_humano($m));
caso('«que me llamen más clientes» / «desde la web» no', !wabot_ctx_pide_humano('Quiero que me llamen más clientes') && !wabot_ctx_pide_humano('quiero que me llamen desde la web'));
caso('«Mi sobrino me hace el diseño, lo hablo con él y te aviso» no pide la demo (evalúa)', !wabot_ctx_pide_demo('Mi sobrino me hace el diseño, lo hablo con él y te aviso') && wabot_ctx_evalua('Mi sobrino me hace el diseño, lo hablo con él y te aviso') && !wabot_ctx_pide_demo('Quién hace el diseño?'));
caso('«No, armala nomás» y «No mandé el logo todavía, armala igual» la piden', wabot_ctx_pide_demo('No, armala nomás') && wabot_ctx_pide_demo('No mandé el logo todavía, armala igual'));

todo_ok();
