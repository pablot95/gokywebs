<?php
/**
 * wabot/test-turno.php — Pablo escribiendo, «Frenar», el eco del celular y los audios (10-dic-2026), sin red.
 *
 *   php wabot/test-turno.php
 *
 * Pablo, 10-dic: «si yo empiezo a escribir, que el bot no conteste, pero yo tendría que poder ver
 * si el bot está por contestar» y «quiero que el bot transcriba todos los audios así yo los puedo
 * leer». Prueba las marcas de turno.php, el turno del webhook de punta a punta (con el modo solo
 * bienvenida y OpenAI simulado: la bienvenida es lo que el bot «tenía preparado»), los audios
 * (bajada y Gemini simulados) y el orden de la tanda con un proceso PHP de verdad que lee un audio
 * mientras llega el texto de después. Usa claves con TEST y las borra al terminar.
 */
$GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'] = true;
require_once __DIR__ . '/test-lib.php';

/* ── Rol hijo: el webhook de un audio que tarda en transcribirse (lo lanza el caso del orden) ── */
if (($argv[1] ?? '') === 'audio-lento') {
    [, , $tel, $marca, $llegada] = $argv;
    usleep(1200000);   // Gemini «pensando» el audio
    wabot_cola_encolar($tel, '[audio] Primero te cuento que tengo una panadería', 'Primero te cuento que tengo una panadería',
                       '', null, 'wamid.audioLento', '', null, (float)$llegada);
    @unlink($marca);   // terminó de leerse: el turno ya no lo espera
    exit(0);
}

$cfg = wabot_config_load();
$cfg['activo'] = true;
foreach (['demora_primer_mensaje', 'demora_segundos', 'demora_entre_mensajes', 'demora_minima', 'demora_bienvenida'] as $k) $cfg[$k] = 0;
$cfg['demora_por_longitud'] = false;

$src = (string)file_get_contents(__DIR__ . '/webhook.php');
$desde = strpos($src, 'function wabot_conv_identidad_entrante');
$hasta = strpos($src, '/* ── Instagram: otro formato');
eval(substr($src, $desde, $hasta - $desde));

$tmp = sys_get_temp_dir() . '/wabot-test-turno-' . getmypid();
@mkdir($tmp, 0755, true);
$GLOBALS['WABOT_TEST_IA_USO_DIR'] = $tmp . '/uso';
$GLOBALS['WABOT_TEST_OPENAI_KEY'] = 'sk-test-no-es-una-key-real';
/* OpenAI simulado: solo la pregunta de la bienvenida («ya dice el rubro?», siempre que no). $GLOBALS['TT_MIENTRAS']
 * corre mientras el bot «piensa»: ahí Pablo empieza a escribir, toca «Frenar» o contesta desde el celular. */
$GLOBALS['TT_PEDIDOS'] = [];
$GLOBALS['WABOT_TEST_OPENAI_HTTP'] = function ($payload) {
    $GLOBALS['TT_PEDIDOS'][] = $payload;
    if (isset($GLOBALS['TT_MIENTRAS'])) { $f = $GLOBALS['TT_MIENTRAS']; unset($GLOBALS['TT_MIENTRAS']); $f(); }
    return [200, json_encode(['model' => 'gpt-6-sol', 'status' => 'completed', 'usage' => ['input_tokens' => 300, 'output_tokens' => 10],
        'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode(['ya_dice_rubro' => false])]]]]])];
};

$claves = [];
function tt_limpiar($tel) {
    @unlink(wabot_conv_path($tel)); @unlink(wabot_cola_path($tel)); @unlink(wabot_historial_path($tel));
    foreach (glob(wabot_turno_base($tel) . '.*') ?: [] as $r) @unlink($r);
    @unlink(WABOT_DATA . '/media/' . $tel . '/.htaccess');
    foreach (glob(WABOT_DATA . '/media/' . $tel . '/*') ?: [] as $r) @unlink($r);
    @rmdir(WABOT_DATA . '/media/' . $tel);
}
function tt_tel($n) {
    global $claves;
    $tel = '54911777710' . str_pad((string)$n, 2, '0', STR_PAD_LEFT) . 'TEST';
    tt_limpiar($tel);
    $claves[] = $tel;
    return $tel;
}
function tt_entra($tel, $texto, $cfg, $media = null) {
    $GLOBALS['WABOT_TEST_ENVIADOS'] = [];
    $GLOBALS['TT_PEDIDOS'] = [];
    wabot_procesar_entrante(['channel_user_id' => $tel, 'conversation_key' => $tel, 'id' => uniqid('wamid.tt'),
        'canal' => 'whatsapp', 'texto' => $texto, 'nombre' => 'Ana', 'media' => $media, 'referral' => null], $cfg);
    return wabot_conv_load($tel);
}
/** Borra el latido del todo (las pruebas no esperan los 10 s de gracia de «parar»). */
function tt_soltar($tel) { @unlink(wabot_turno_base($tel) . '.escribiendo'); }
/** Algún pedido a OpenAI (simulado) llevó todas estas frases juntas. */
function tt_pedido_con(...$frases) {
    foreach ($GLOBALS['TT_PEDIDOS'] as $pedido) {
        $txt = json_encode($pedido, JSON_UNESCAPED_UNICODE);
        $todas = true;
        foreach ($frases as $f) if (strpos($txt, $f) === false) $todas = false;
        if ($todas) return true;
    }
    return false;
}
function tt_filas($cv, $q) {
    return array_values(array_filter((array)($cv['transcript'] ?? []), fn($l) => ($l['q'] ?? '') === $q));
}

echo "— 1. Las marcas de Pablo (turno.php) —\n";
$t = tt_tel(1);
$ahora = time();
caso('sin nada, el bot tiene la palabra', wabot_pablo_ocupa($t) === '');
wabot_pablo_escribiendo($t);
caso('Pablo escribiendo en el panel frena al bot', wabot_pablo_ocupa($t) === 'escribiendo');
caso('el latido vence solo un minuto después de la última tecla', wabot_pablo_ocupa($t, null, $ahora + 61) === ''
    && wabot_pablo_ocupa($t, null, $ahora + 50) === 'escribiendo');
wabot_pablo_escribiendo($t, false);
// 10-dic: «parar» (borró todo) deja 10 s de gracia por si vuelve a escribir; después el bot sigue.
caso('si borró todo, el latido vence a los 10 s (no al minuto)', wabot_pablo_ocupa($t) === 'escribiendo'
    && wabot_pablo_ocupa($t, null, time() + 11) === '' && wabot_pablo_ocupa($t, null, time() + 8) === 'escribiendo');
wabot_pablo_escribiendo($t, false);
caso('y un segundo «parar» no lo estira', wabot_pablo_ocupa($t, null, time() + 11) === '');
tt_soltar($t);
wabot_pablo_escribiendo($t);
wabot_pablo_frenar($t);
caso('«Frenar» manda sobre el latido', wabot_pablo_ocupa($t) === 'frenado');
caso('«Frenar» vale 3 minutos para el turno que arranque', wabot_pablo_ocupa($t, null, $ahora + 170) === 'frenado'
    && wabot_pablo_ocupa($t, null, $ahora + 181) === '');
$cvM = conv_nueva($t);
wabot_turno_ceder($cvM, $t, 'frenado');
caso('al ceder por «Frenar» queda para Pablo y el freno se consume', !empty($cvM['handoff_pendiente']) && wabot_pablo_ocupa($t) === 'escribiendo');
tt_soltar($t);

$cvBot = conv_nueva($t);
wabot_conv_transcript($cvBot, 'bot', 'Hola cómo estás? Para poder asesorarte y darte un precio adecuado, contanos a qué te dedicás');
$ecoBot = wabot_pablo_eco_marcar($t, 'Hola cómo estás? Para poder asesorarte y darte un precio adecuado, contanos a qué te dedicás', 'wamid.e1');
caso('un eco sin la charla a mano cuenta como Pablo', wabot_pablo_ocupa($t) === 'eco');
caso('el eco de lo que el bot acaba de mandar no frena al bot', wabot_pablo_ocupa($t, $cvBot) === '');
@unlink($ecoBot);
$ecoParte = wabot_pablo_eco_marcar($t, 'darte un precio adecuado, contanos a qué te dedicás', 'wamid.e2');
caso('un pedazo de un mensaje largo del bot (Instagram lo parte) tampoco', wabot_pablo_ocupa($t, $cvBot) === '');
@unlink($ecoParte);
$ecoPablo = wabot_pablo_eco_marcar($t, 'Hola Ana, soy Pablo. Te llamo en un rato', 'wamid.e3');
caso('un eco con otro texto es Pablo contestando desde el celular', wabot_pablo_ocupa($t, $cvBot) === 'eco');
caso('el eco vence a los 2 minutos (el webhook espera el candado uno)', wabot_pablo_ocupa($t, $cvBot, time() + 121) === '');
$cvE = conv_nueva($t);
wabot_turno_ceder($cvE, $t, 'eco');
caso('al ceder por el eco no queda «para Pablo»: ya contestó él', empty($cvE['handoff_pendiente']));
@unlink($ecoPablo);
$cvC = conv_nueva($t, ['control_manual' => true]);
wabot_turno_ceder($cvC, $t, 'escribiendo');
caso('con el chat ya en manos de Pablo tampoco', empty($cvC['handoff_pendiente']));
$marcaT = new WabotMarcaTemporal(wabot_pablo_eco_marcar($t, 'algo de Pablo'));
caso('la marca temporal está mientras vive', wabot_pablo_ocupa($t) === 'eco');
unset($marcaT);
caso('y se borra sola al salir de la función que la tomó', wabot_pablo_ocupa($t) === '');

echo "— 2. Audios y fotos que se están leyendo, y el orden de la tanda —\n";
$m1 = wabot_media_pendiente_marcar($t, 'wamid.a1');
$m2 = wabot_media_pendiente_marcar($t, 'wamid.a2');
caso('dos audios leyéndose a la vez se cuentan los dos', wabot_media_pendientes($t) === 2);
caso('una lectura de hace más de 150 s se da por perdida', wabot_media_pendientes($t, time() + 151) === 0);
wabot_media_pendiente_soltar($m1);
caso('al encolarlo se suelta', wabot_media_pendientes($t) === 1);
$t0 = microtime(true);
$esperado = wabot_media_pendiente_esperar($t, 5, fn() => true, 50000);
caso('si Pablo empieza a escribir, el turno deja de esperar el audio', $esperado < 0.5 && microtime(true) - $t0 < 0.5, (string)$esperado);
$esperado = wabot_media_pendiente_esperar($t, 0.3, null, 50000);
caso('y nunca espera más que el tope', $esperado >= 0.3 && $esperado < 1.5, (string)$esperado);
wabot_media_pendiente_soltar($m2);
$tanda = wabot_cola_ordenar([
    ['t' => 'texto de después', 'ts' => 1000, 'll' => 1000.5],
    ['t' => '[audio] lo primero', 'ts' => 1003, 'll' => 999.9],
    ['t' => 'sin hora de llegada', 'ts' => 1001],
    ['t' => 'misma hora, segundo', 'ts' => 1002, 'll' => 1001.0],
    ['t' => 'misma hora, tercero', 'ts' => 1002, 'll' => 1001.0],
]);
caso('la tanda va en el orden en que llegó cada mensaje, no en el que se encoló',
    array_column($tanda, 't') === ['[audio] lo primero', 'texto de después', 'sin hora de llegada', 'misma hora, segundo', 'misma hora, tercero'],
    json_encode(array_column($tanda, 't'), JSON_UNESCAPED_UNICODE));
// 10-dic: el `ts` va en segundos enteros; mezclado con `ll` daba vuelta dos mensajes del mismo segundo (test-ia).
$tanda = wabot_cola_ordenar([
    ['t' => 'Quiero vender ropa', 'ts' => 1000, 'll' => 1000.7],
    ['t' => 'pero únicamente mayorista', 'ts' => 1000],
]);
caso('una fila sin hora de llegada queda en su lugar (no se compara su ts entero con la hora exacta)',
    array_column($tanda, 't') === ['Quiero vender ropa', 'pero únicamente mayorista'], json_encode(array_column($tanda, 't'), JSON_UNESCAPED_UNICODE));
wabot_cola_encolar($t, 'hola', 'hola', '', null, 'wamid.ll', '', null, 1234.56789);
$filaCola = wabot_cola_drenar($t)[0] ?? [];
caso('la cola guarda la hora de llegada', ($filaCola['ll'] ?? null) === 1234.568, json_encode($filaCola));
wabot_cola_encolar($t, 'hola', 'hola');
caso('sin hora de llegada, la fila queda como siempre', !array_key_exists('ll', wabot_cola_drenar($t)[0] ?? ['ll' => 1]));

echo "— 3. El turno a la vista del panel —\n";
caso('sin nada en marcha no hay barra', wabot_turno_panel($t, $cfg) === null);
wabot_turno_estado_poner($t, 'enviando', ['proximo' => str_repeat('Hola Ana, ', 40), 'n' => 1, 'de' => 2, 'sale_ts' => time() + 4]);
$p = wabot_turno_panel($t, $cfg);
caso('el bot escribiendo se ve con lo que va a salir y cuándo', ($p['estado'] ?? '') === 'enviando' && ($p['n'] ?? 0) === 1 && ($p['de'] ?? 0) === 2
    && mb_strlen((string)($p['proximo'] ?? '')) === 220 && ($p['bot'] ?? null) === true && ($p['pablo'] ?? 'x') === '', json_encode($p, JSON_UNESCAPED_UNICODE));
caso('con la hora del servidor para contar los segundos', is_int($p['ahora'] ?? null));
caso('un estado de hace más de 4 minutos es de un proceso que murió', wabot_turno_panel($t, $cfg, time() + 241) === null);
$activos = wabot_turnos_activos($cfg);
caso('la lista de chats lo trae', ($activos[$t]['estado'] ?? '') === 'enviando', json_encode($activos));
$jsonLista = json_encode(['turnos' => (object)$activos]);
caso('y con la clave como texto aunque sea un número (JSON de objeto)', strpos($jsonLista, '{"turnos":{') === 0);
wabot_pablo_escribiendo($t);
$p = wabot_turno_panel($t, $cfg);
caso('Pablo escribiendo se ve en la barra', ($p['pablo'] ?? '') === 'escribiendo');
wabot_turno_estado_quitar($t);
$p = wabot_turno_panel($t, $cfg);
caso('solo Pablo escribiendo, sin turno del bot: viene sin estado (el panel no muestra barra)', ($p['estado'] ?? 'x') === '' && ($p['pablo'] ?? '') === 'escribiendo');
caso('y la lista no lo muestra como turno del bot', !isset(wabot_turnos_activos($cfg)[$t]));
tt_soltar($t);
$tMan = tt_tel(2);
wabot_conv_save(conv_nueva($tMan, ['control_manual' => true]));
wabot_turno_estado_poner($tMan, 'esperando');
caso('en un chat que lleva Pablo no hay turno del bot que mostrar', wabot_turno_panel($tMan, $cfg) === null);
wabot_turno_estado_quitar($tMan);
$mMan = wabot_media_pendiente_marcar($tMan, 'wamid.x');
$p = wabot_turno_panel($tMan, $cfg);
caso('pero sí el audio que se está transcribiendo', ($p['estado'] ?? '') === 'transcribiendo' && ($p['bot'] ?? null) === false && ($p['media'] ?? 0) === 1);
wabot_media_pendiente_soltar($mMan);
$viejo = wabot_turno_base($tMan) . '.escribiendo';
touch($viejo, time() - 700);
wabot_turnos_activos($cfg);
caso('la lista de chats borra las marcas viejas de paso', !file_exists($viejo));

echo "— 4. El turno del webhook: Pablo escribiendo, «Frenar» y el eco del celular —\n";
$bienvenida = trim((string)$cfg['bienvenida']);
$t = tt_tel(3);
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
caso('sin Pablo, el bot contesta (la bienvenida)', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && count(tt_filas($cv, 'bot')) === 1,
    json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
$saludo = (string)($GLOBALS['WABOT_TEST_ENVIADOS'][0][1] ?? '');
caso('y al terminar el panel ya no muestra turno', wabot_turno_panel($t, $cfg) === null);

/* 10-dic (Pablo: «si no mando nada, que después siga contestando el bot»): escribir solo POSTERGA. */
$t = tt_tel(4);
wabot_pablo_escribiendo($t);
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
caso('Pablo escribiendo antes del turno: el bot ni piensa', count($GLOBALS['TT_PEDIDOS']) === 0);
caso('ni manda nada', $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && tt_filas($cv, 'bot') === []);
caso('el mensaje del cliente queda en la charla (Pablo lo ve) y en espera para el bot, no «para Pablo»',
    count(tt_filas($cv, 'cliente')) === 1 && empty($cv['handoff_pendiente']) && ($cv['bot_postergado']['usables'] ?? null) === ['Hola, quiero una web'],
    json_encode($cv['bot_postergado'] ?? null, JSON_UNESCAPED_UNICODE));
caso('y no se pierde de la cola', wabot_cola_cuantos($t) === 0 && !wabot_cola_tiene($t));
$p = wabot_turno_panel($t, $cfg);
caso('la barra lo muestra: en espera mientras Pablo escribe', ($p['estado'] ?? '') === 'postergado' && ($p['pablo'] ?? '') === 'escribiendo');
caso('mientras sigue escribiendo, retomar no hace nada', wabot_turno_retomar($t, $cfg) === 'sigue' && $GLOBALS['WABOT_TEST_ENVIADOS'] === []);
$cv = tt_entra($t, 'Es para mi panadería', $cfg);
caso('lo que el cliente sigue escribiendo se suma a la espera', ($cv['bot_postergado']['usables'] ?? null) === ['Hola, quiero una web', 'Es para mi panadería']
    && $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && count(tt_filas($cv, 'cliente')) === 2);
caso('la lista también lo trae (con Pablo escribiendo no pide retomar)', (wabot_turnos_activos($cfg)[$t]['estado'] ?? '') === 'postergado'
    && (wabot_turnos_activos($cfg)[$t]['pablo'] ?? '') === 'escribiendo');
tt_soltar($t);   // vence el latido sin que Pablo mande nada
$p = wabot_turno_panel($t, $cfg);
caso('vencido el latido, la barra pide que conteste el bot', ($p['estado'] ?? '') === 'postergado' && ($p['pablo'] ?? 'x') === '');
$GLOBALS['WABOT_TEST_ENVIADOS'] = []; $GLOBALS['TT_PEDIDOS'] = [];
$r = wabot_turno_retomar($t, $cfg);
$cv = wabot_conv_load($t);
caso('si Pablo no mandó nada, el bot contesta lo que quedó en espera (la bienvenida incluida)', $r === 'enviado'
    && count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && $saludo !== '' && ($GLOBALS['WABOT_TEST_ENVIADOS'][0][1] ?? '') === $saludo && count(tt_filas($cv, 'bot')) === 1,
    json_encode([$r, $GLOBALS['WABOT_TEST_ENVIADOS']], JSON_UNESCAPED_UNICODE));
caso('con todo lo que escribió el cliente, junto', tt_pedido_con('Hola, quiero una web', 'Es para mi panadería'),
    json_encode($GLOBALS['TT_PEDIDOS'], JSON_UNESCAPED_UNICODE));
caso('y no queda nada en espera', !isset($cv['bot_postergado']) && !is_file(wabot_turno_postergado_ruta($t)) && wabot_turno_panel($t, $cfg) === null);
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
caso('pedirlo de nuevo (otra pestaña, el cron) no lo repite', wabot_turno_retomar($t, $cfg) === 'nada' && $GLOBALS['WABOT_TEST_ENVIADOS'] === []);

$t = tt_tel(5);
$GLOBALS['TT_MIENTRAS'] = function () use ($t) { wabot_pablo_escribiendo($t); };
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
caso('Pablo empieza a escribir mientras el bot piensa: lo preparado no sale', count($GLOBALS['TT_PEDIDOS']) === 1
    && $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && tt_filas($cv, 'bot') === [], json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
caso('queda en espera como si el bot no hubiera pensado (sin la bienvenida dada)', empty($cv['handoff_pendiente']) && empty($cv['bienvenida_ts'])
    && ($cv['bot_postergado']['usables'] ?? null) === ['Hola, quiero una web'] && count(tt_filas($cv, 'cliente')) === 1);
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
/* El cron de cada 5 minutos (seguimiento.php → wabot_cola_barrer → wabot_turno_postergados_correr). Acá se
 * llama directo: wabot_cola_barrer recorre toda data/cola y no se corre en pruebas. */
$libSrc = (string)file_get_contents(__DIR__ . '/lib.php');
$iBarrer = strpos($libSrc, 'function wabot_cola_barrer');
caso('el barrido de la cola del cron corre lo que quedó en espera', $iBarrer !== false
    && strpos(substr($libSrc, $iBarrer, 4000), 'wabot_turno_postergados_correr(') !== false);
$res = wabot_turno_postergados_correr($cfg);
caso('con Pablo escribiendo, el cron tampoco la toca', ($res['retomados'] ?? -1) === 0 && !isset($res['detalle'][$t]) && $GLOBALS['WABOT_TEST_ENVIADOS'] === []);
tt_soltar($t);
$res = wabot_turno_postergados_correr($cfg);
$cv = wabot_conv_load($t);
caso('vencido el latido y sin nadie en el panel, el cron hace que el bot conteste (no queda colgado)',
    ($res['detalle'][$t] ?? '') === 'enviado' && count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && count(tt_filas($cv, 'bot')) === 1,
    json_encode([$res, $GLOBALS['WABOT_TEST_ENVIADOS']], JSON_UNESCAPED_UNICODE));
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
$res = wabot_turno_postergados_correr($cfg);
caso('y otra pasada no lo repite', !isset($res['detalle'][$t]) && $GLOBALS['WABOT_TEST_ENVIADOS'] === []);

$t = tt_tel(14);
wabot_pablo_escribiendo($t);
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
// Pablo manda su mensaje desde el panel (acción responder: toma el chat y suelta el latido).
$cv = wabot_conv_load($t);
wabot_conv_tomar_control($cv);
wabot_conv_transcript($cv, 'humano', 'Hola! Soy Pablo, contame a qué te dedicás');
wabot_conv_save($cv);
wabot_pablo_escribiendo($t, false);
tt_soltar($t);
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
$r = wabot_turno_retomar($t, $cfg);
caso('si Pablo mandó un mensaje en ese rato, el bot no contesta lo pendiente (contestó él)', in_array($r, ['nada', 'sin_bot'], true)
    && $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && !isset(wabot_conv_load($t)['bot_postergado']) && !is_file(wabot_turno_postergado_ruta($t)), $r);
caso('al tomar el chat, lo que esperaba al bot se descarta', !isset($cv['bot_postergado']));

$t = tt_tel(15);
wabot_pablo_escribiendo($t);
tt_entra($t, 'Hola, quiero una web', $cfg);
wabot_pablo_frenar($t);
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
$r = wabot_turno_retomar($t, $cfg);
$cv = wabot_conv_load($t);
caso('«Frenar» con algo en espera: no sale nada y queda para Pablo', $r === 'cede' && $GLOBALS['WABOT_TEST_ENVIADOS'] === []
    && !empty($cv['handoff_pendiente']) && !isset($cv['bot_postergado']) && wabot_pablo_ocupa($t) === 'escribiendo', $r);
tt_soltar($t);

$t = tt_tel(16);
wabot_pablo_escribiendo($t);
tt_entra($t, 'Hola, quiero una web', $cfg);
tt_soltar($t);
$cv = tt_entra($t, 'Sigo esperando', $cfg);
caso('si el cliente escribe de nuevo con el latido vencido, el bot contesta todo junto en ese turno', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1
    && !isset($cv['bot_postergado']) && tt_pedido_con('Hola, quiero una web', 'Sigo esperando'),
    json_encode([$GLOBALS['WABOT_TEST_ENVIADOS'], $GLOBALS['TT_PEDIDOS']], JSON_UNESCAPED_UNICODE));

$t = tt_tel(17);
wabot_pablo_escribiendo($t);
tt_entra($t, 'Hola, quiero una web', $cfg);
tt_soltar($t);
$GLOBALS['TT_MIENTRAS'] = function () use ($t) { wabot_pablo_escribiendo($t); };
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
$r = wabot_turno_retomar($t, $cfg);
$cv = wabot_conv_load($t);
caso('si Pablo vuelve a escribir mientras el bot retoma, vuelve a quedar en espera sin mandar nada', $r === 'de_nuevo'
    && $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && ($cv['bot_postergado']['usables'] ?? null) === ['Hola, quiero una web'] && empty($cv['bienvenida_ts']), $r);
tt_soltar($t);

$t = tt_tel(18);
wabot_pablo_escribiendo($t);
tt_entra($t, 'Hola, quiero una web', $cfg);
tt_soltar($t);
$mLee = wabot_media_pendiente_marcar($t, 'wamid.audioEnCamino');
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
caso('con un audio del cliente todavía leyéndose, retomar lo deja a su webhook (todo junto y en orden)',
    wabot_turno_retomar($t, $cfg) === 'ocupado' && $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && !empty(wabot_conv_load($t)['bot_postergado']));
wabot_media_pendiente_soltar($mLee);
$GLOBALS['TT_MIENTRAS'] = function () use ($t) {
    wabot_cola_encolar($t, 'Es para mi verdulería', 'Es para mi verdulería', 'Ana', null, 'wamid.mientras', '', null, microtime(true));
};
$GLOBALS['TT_PEDIDOS'] = [];
$r = wabot_turno_retomar($t, $cfg);
$cv = wabot_conv_load($t);
caso('si el cliente escribe mientras el bot retoma, se piensa de nuevo con todo y sale una sola vez', $r === 'enviado'
    && count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && count($GLOBALS['TT_PEDIDOS']) === 2 && tt_pedido_con('Hola, quiero una web', 'Es para mi verdulería')
    && !wabot_cola_tiene($t) && count(tt_filas($cv, 'cliente')) === 2 && count(tt_filas($cv, 'bot')) === 1,
    json_encode([$r, $GLOBALS['WABOT_TEST_ENVIADOS'], count($GLOBALS['TT_PEDIDOS'])], JSON_UNESCAPED_UNICODE));

$t = tt_tel(19);
wabot_pablo_escribiendo($t);
tt_entra($t, 'Hola, quiero una web', $cfg);
$cv = wabot_conv_load($t);
$cv['bot_off'] = true;   // Pablo apagó el bot en este chat sin mandar nada
wabot_conv_save($cv);
tt_soltar($t);
caso('con el bot apagado en el chat, la barra no dice que va a contestar', wabot_turno_panel($t, $cfg) === null);
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
$r = wabot_turno_postergados_correr($cfg)['detalle'][$t] ?? '';
caso('y no contesta: lo pendiente se descarta', $r === 'sin_bot' && array_filter($GLOBALS['WABOT_TEST_ENVIADOS'], fn($e) => ($e[0] ?? '') === $t) === []
    && !isset(wabot_conv_load($t)['bot_postergado']) && !is_file(wabot_turno_postergado_ruta($t)), $r);

// El rescate de la cola del webhook (lo que llegó mientras otro tenía el candado) también posterga.
$t = tt_tel(21);
wabot_pablo_escribiendo($t);
wabot_cola_encolar($t, 'Hola, quiero una web', 'Hola, quiero una web', 'Ana', null, 'wamid.r21', '', null, microtime(true));
$GLOBALS['WABOT_TEST_ENVIADOS'] = [];
wabot_procesar_entrante_reintento($t, $t, 'whatsapp', $cfg, 'wamid.r21');
$cv = wabot_conv_load($t);
caso('el rescate de la cola con Pablo escribiendo deja todo en espera (no «para Pablo»)', $GLOBALS['WABOT_TEST_ENVIADOS'] === []
    && ($cv['bot_postergado']['usables'] ?? null) === ['Hola, quiero una web'] && empty($cv['handoff_pendiente']) && !wabot_cola_tiene($t));
tt_soltar($t);
wabot_cola_encolar($t, 'Es para mi kiosco', 'Es para mi kiosco', 'Ana', null, 'wamid.r21b', '', null, microtime(true));
$GLOBALS['TT_PEDIDOS'] = [];
wabot_procesar_entrante_reintento($t, $t, 'whatsapp', $cfg, 'wamid.r21b');
$cv = wabot_conv_load($t);
caso('y sin Pablo, el rescate contesta lo nuevo junto con lo que esperaba', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1
    && tt_pedido_con('Hola, quiero una web', 'Es para mi kiosco') && !isset($cv['bot_postergado']));

$adminSrc = (string)file_get_contents(__DIR__ . '/admin.php');
caso('el panel tiene la acción que retoma lo que quedó en espera (y responde antes de que el bot piense)', strpos($adminSrc, "\$a === 'bot_retomar'") !== false
    && strpos($adminSrc, 'wabot_turno_retomar($claveTurno, $cfg);') !== false && strpos($adminSrc, "accion: 'bot_retomar'") !== false);
caso('la barra dice que el bot espera y contesta él si Pablo no manda nada', strpos($adminSrc, 'Estás escribiendo: el bot espera; si no mandás nada, contesta él') !== false
    && strpos($adminSrc, 'lo del cliente queda para vos (hasta un minuto') === false);
caso('«Frenar» también mientras Pablo escribe con algo en espera', strpos($adminSrc, "(!tu.pablo || tu.pablo === 'escribiendo') && tu.bot") !== false
    && strpos($adminSrc, "'enviando', 'postergado'].includes(tu.estado)") !== false);
caso('al mandar desde el panel se borra lo que esperaba al bot', strpos($adminSrc, '@unlink(wabot_turno_postergado_ruta($claveEnvio));') !== false
    && strpos($libSrc, 'unset($cv[\'bot_postergado\']);') !== false);

$t = tt_tel(6);
$GLOBALS['TT_MIENTRAS'] = function () use ($t) { wabot_pablo_frenar($t); };
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
caso('«Frenar» mientras el bot piensa: no sale nada', $GLOBALS['WABOT_TEST_ENVIADOS'] === [] && tt_filas($cv, 'bot') === []);
caso('queda para Pablo y el freno se consumió', !empty($cv['handoff_pendiente']) && wabot_pablo_ocupa($t) === '');

$t = tt_tel(7);
$ecoTexto = 'Hola Ana! Soy Pablo, te paso los precios ahora';
$GLOBALS['TT_MIENTRAS'] = function () use ($t, $ecoTexto) { $GLOBALS['TT_ECO'] = wabot_pablo_eco_marcar($t, $ecoTexto, 'wamid.ecoTT'); };
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
caso('Pablo contesta desde el celular mientras el bot piensa: el bot no manda lo que tenía', $GLOBALS['WABOT_TEST_ENVIADOS'] === []
    && tt_filas($cv, 'bot') === [], json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
caso('ni la marca «para Pablo»: ya contestó él', empty($cv['handoff_pendiente']));
@unlink($GLOBALS['TT_ECO']);
caso('después el eco se anota como mensaje de Pablo', wabot_eco_humano($t, 'whatsapp', $t, $ecoTexto, 'wamid.ecoTT', '', $cfg, 1) === true);
$cv = wabot_conv_load($t);
$hum = tt_filas($cv, 'humano');
caso('y Pablo toma el chat', !empty($cv['control_manual']) && count($hum) === 1 && ($hum[0]['t'] ?? '') === $ecoTexto && ($hum[0]['id'] ?? '') === 'wamid.ecoTT');
caso('sin dejar marcas colgadas', glob(wabot_turno_base($t) . '.eco-*') === []);

$t = tt_tel(8);
$cv = tt_entra($t, 'Hola, quiero una web', $cfg);
$enviada = (string)(tt_filas($cv, 'bot')[0]['t'] ?? '');
caso('el eco de lo que mandó el bot no es Pablo', $enviada !== '' && wabot_eco_humano($t, 'whatsapp', $t, $enviada, 'wamid.ecoBot', '', $cfg, 1) === false
    && empty(wabot_conv_load($t)['control_manual']));
$lockAjeno = wabot_lock_tomar($t);
caso('con el candado tomado todo el rato, el eco se rinde sin anotar nada', wabot_eco_humano($t, 'whatsapp', $t, 'Otro texto de Pablo', 'wamid.ecoX', '', $cfg, 1) === false
    && glob(wabot_turno_base($t) . '.eco-*') === []);
wabot_lock_soltar($lockAjeno);

echo "— 5. Audios: siempre transcriptos, y en orden —\n";
$GLOBALS['WABOT_TEST_BAJAR_MEDIA'] = fn($canal, $media) => ['bytes' => 'OGG-' . $media['ref'], 'mime' => 'audio/ogg'];
$GLOBALS['TT_GEMINI'] = [];
$GLOBALS['WABOT_TEST_MEDIA'] = function ($bytes, $mime, $tipo, $caption = '') {
    $GLOBALS['TT_GEMINI'][] = $tipo;
    return array_shift($GLOBALS['TT_AUDIO']);
};
$audio = fn($ref) => ['clase' => 'audio', 'ref' => $ref, 'caption' => '', 'etiqueta' => 'audio'];

/* 10-dic (Pablo: «que conteste los audios como si fueran texto»): sin depender de «Escuchar los audios». */
$cfgSin = $cfg; $cfgSin['escuchar_audios'] = false;   // el interruptor viejo apagado ya no cambia nada
$t = tt_tel(9);
$GLOBALS['TT_AUDIO'] = ['Hola, quería consultar por una web para mi panadería'];
$cv = tt_entra($t, '', $cfgSin, $audio('A1'));
$fila = tt_filas($cv, 'cliente')[0] ?? [];
caso('el audio se transcribe y queda en la charla para Pablo',
    ($fila['t'] ?? '') === '[audio] Hola, quería consultar por una web para mi panadería' && !empty($fila['media']['archivo']), json_encode($fila, JSON_UNESCAPED_UNICODE));
caso('y el bot contesta lo que dice, como un texto, aunque el interruptor viejo esté apagado',
    strpos(json_encode($GLOBALS['TT_PEDIDOS'], JSON_UNESCAPED_UNICODE), 'panadería') !== false && count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1);

$t = tt_tel(10);
$GLOBALS['TT_AUDIO'] = ['Hola, quería consultar por una web para mi panadería'];
$cv = tt_entra($t, '', array_merge($cfg, ['escuchar_audios' => true]), $audio('A2'));
caso('prendido, igual', strpos(json_encode($GLOBALS['TT_PEDIDOS'], JSON_UNESCAPED_UNICODE), 'panadería') !== false
    && (tt_filas($cv, 'cliente')[0]['t'] ?? '') === '[audio] Hola, quería consultar por una web para mi panadería');
$adminSrc = (string)file_get_contents(__DIR__ . '/admin.php');
caso('el panel ya no tiene el interruptor «Escuchar los audios» ni lo guarda', strpos($adminSrc, 'name="escuchar_audios"') === false
    && strpos($adminSrc, "\$cfg['escuchar_audios']") === false && strpos($adminSrc, 'Escuchar los audios') === false);

// 10-dic: un audio que llega mientras Pablo escribe queda en espera ya transcripto, y el bot lo contesta como texto.
$t = tt_tel(20);
wabot_pablo_escribiendo($t);
$GLOBALS['TT_AUDIO'] = ['Hola, tengo una ferretería y quiero una web'];
$cv = tt_entra($t, '', $cfg, $audio('P1'));
caso('un audio mientras Pablo escribe también espera, con su transcripción', ($cv['bot_postergado']['usables'] ?? null) === ['Hola, tengo una ferretería y quiero una web']
    && !empty($cv['bot_postergado']['media']) && $GLOBALS['WABOT_TEST_ENVIADOS'] === [], json_encode($cv['bot_postergado'] ?? null, JSON_UNESCAPED_UNICODE));
tt_soltar($t);
$GLOBALS['TT_PEDIDOS'] = [];
caso('y vencido el latido el bot lo contesta como texto', wabot_turno_retomar($t, $cfg) === 'enviado' && count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1
    && tt_pedido_con('ferretería'));

$t = tt_tel(11);
$GLOBALS['TT_GEMINI'] = [];
$GLOBALS['TT_AUDIO'] = [null, 'Te cuento que vendo ropa'];   // al llegar Gemini no contesta; al reintentar, sí
$cv = tt_entra($t, '', $cfgSin, $audio('A3'));
$cv = wabot_conv_load($t);
caso('si Gemini no lo pudo leer al llegar, se reintenta solo al terminar el turno',
    count($GLOBALS['TT_GEMINI']) === 2 && (tt_filas($cv, 'cliente')[0]['t'] ?? '') === '[audio] Te cuento que vendo ropa',
    json_encode([$GLOBALS['TT_GEMINI'], tt_filas($cv, 'cliente')], JSON_UNESCAPED_UNICODE));
$t = tt_tel(12);
$GLOBALS['TT_GEMINI'] = [];
$GLOBALS['TT_AUDIO'] = [null, null];
$cv = wabot_conv_load($t);
$cv = tt_entra($t, '', $cfgSin, $audio('A4'));
caso('si tampoco sale, queda «[audio]» para el «Transcribir» del panel (una sola vuelta de más)',
    count($GLOBALS['TT_GEMINI']) === 2 && (tt_filas($cv, 'cliente')[0]['t'] ?? '') === '[audio]');
caso('y no quedan lecturas colgadas', wabot_media_pendientes($t) === 0);

$t = tt_tel(13);
$marca = wabot_media_pendiente_marcar($t, 'wamid.audioLento');
$hijo = proc_open([PHP_BINARY, __FILE__, 'audio-lento', $t, $marca, sprintf('%.3f', microtime(true) - 3)], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipesHijo);
$t0 = microtime(true);
$cv = tt_entra($t, 'y quiero vender online', $cfg);
$tardo = microtime(true) - $t0;
$salidaHijo = stream_get_contents($pipesHijo[1]) . stream_get_contents($pipesHijo[2]);
proc_close($hijo);
$cli = array_column(tt_filas($cv, 'cliente'), 't');
caso('un audio largo que llegó antes no queda para después del texto: el turno lo espera y va en orden',
    $cli === ['[audio] Primero te cuento que tengo una panadería', 'y quiero vender online'], json_encode([$cli, $salidaHijo], JSON_UNESCAPED_UNICODE));
caso('y se contesta todo junto en un solo turno', count($GLOBALS['WABOT_TEST_ENVIADOS']) === 1 && count($GLOBALS['TT_PEDIDOS']) === 1
    && strpos(json_encode($GLOBALS['TT_PEDIDOS'], JSON_UNESCAPED_UNICODE), 'panadería') !== false, json_encode($GLOBALS['WABOT_TEST_ENVIADOS'], JSON_UNESCAPED_UNICODE));
caso('esperando lo justo (no los 90 s del tope)', $tardo > 0.8 && $tardo < 30, (string)round($tardo, 2));
unset($GLOBALS['WABOT_TEST_BAJAR_MEDIA'], $GLOBALS['WABOT_TEST_MEDIA']);

echo "— 6. El panel —\n";
$admin = (string)file_get_contents(__DIR__ . '/admin.php');
caso('el latido de «estoy escribiendo» y «Frenar» tienen su acción', strpos($admin, "\$a === 'escribiendo'") !== false
    && strpos($admin, "wabot_pablo_escribiendo(\$claveTurno, empty(\$_POST['parar']))") !== false
    && strpos($admin, "\$a === 'bot_frenar'") !== false && strpos($admin, 'wabot_pablo_frenar($claveTurno)') !== false);
caso('el chat trae su turno y la lista los de todos', strpos($admin, "'turno'      => wabot_turno_panel(") !== false
    && strpos($admin, "'turnos' => (object)wabot_turnos_activos(\$cfg)") !== false);
caso('la firma del chat no cambia con la hora del servidor (si no, se repinta cada 3 s)', strpos($admin, "unset(\$paraFirma['turno']['ahora'])") !== false);
caso('solo cuenta lo que tipea Pablo: el borrador que vuelve al abrir el chat no frena al bot',
    strpos($admin, "txt.addEventListener('input', ev => { if (ev.isTrusted) latidoEscribiendo(") !== false);
caso('grabar una nota de voz o elegir un archivo también es estar escribiendo', substr_count($admin, 'latidoEscribiendo(false);') >= 3);
caso('al mandar desde el panel se suelta el latido', strpos($admin, 'wabot_pablo_escribiendo($claveEnvio, false);') !== false);
$i0 = strpos($admin, '── El turno del bot, antes de que salga (10-dic)');
$i1 = strpos($admin, 'if (txt) txt.addEventListener(\'input\', ev => { if (ev.isTrusted)');
$bloque = $i0 !== false && $i1 !== false ? substr($admin, $i0, $i1 - $i0) : '';
caso('la barra del turno tiene sus textos y «Frenar»', $bloque !== '' && strpos($bloque, 'El bot va a contestar') !== false
    && strpos($bloque, "accion: 'bot_frenar'") !== false && strpos($bloque, 'Transcribiendo') !== false);
caso('sin «¿» ni «¡» en los textos nuevos', $bloque !== '' && strpos($bloque, '¿') === false && strpos($bloque, '¡') === false);
caso('la transcripción va abajo del audio, también la de los audios viejos', strpos($admin, "trans.className = 'media-trans'") !== false
    && strpos($admin, "const MARCA_AUDIO = /^\\[(audio|nota de voz)\\]\\s*/;") !== false);
caso('los audios sin transcribir se piden solos, de a uno', strpos($admin, 'function audioAutoEstado(t)') !== false
    && strpos($admin, 'audiosAutoCola = audiosAutoCola.then(') !== false);
caso('la fila de la lista dice cuando el bot está por contestar', strpos($admin, "marca.className = 'conv-item-turno'") !== false);

echo "— 7. Revisión del 10-dic —\n";
/* 1) Workers de PHP (Hostinger tiene límite): con Gemini caído, el audio que no es dueño del turno no se
 *    queda esperando para reintentar, y el dueño mira antes de dormir. */
$GLOBALS['WABOT_TEST_BAJAR_MEDIA'] = fn($canal, $media) => ['bytes' => 'OGG-' . $media['ref'], 'mime' => 'audio/ogg'];
$GLOBALS['WABOT_TEST_MEDIA'] = function ($bytes, $mime, $tipo, $caption = '') {
    $GLOBALS['TT_GEMINI'][] = $tipo;
    return array_shift($GLOBALS['TT_AUDIO']);
};
$GLOBALS['WABOT_TEST_AUDIO_PAUSA_SEG'] = 3;   // la pausa real, chica: si alguien duerme, se nota
$t = tt_tel(20);
$lockAjeno = wabot_lock_tomar($t);   // otro proceso es dueño del turno
$GLOBALS['TT_GEMINI'] = []; $GLOBALS['TT_AUDIO'] = [null, 'no se tendría que pedir'];
$t0 = microtime(true);
tt_entra($t, '', $cfgSin, $audio('R1'));
$tardo = microtime(true) - $t0;
caso('el audio que no es dueño del turno no reintenta Gemini ni se queda esperando', $GLOBALS['TT_GEMINI'] === ['audio'] && $tardo < 1.5,
    json_encode([$GLOBALS['TT_GEMINI'], round($tardo, 2)]));
caso('su mensaje queda en la cola para el dueño del turno', wabot_cola_cuantos($t) === 1);
$iSin = strpos($src, '$lock = wabot_lock_tomar($clave);');
$ramaSinLock = $iSin !== false ? substr($src, $iSin, strpos($src, 'return;', $iSin) - $iSin) : '';
caso('la rama sin candado ni siquiera llama al reintento (lo hace solo el dueño del turno)', $ramaSinLock !== ''
    && strpos($ramaSinLock, 'if (!$lock)') !== false && strpos($ramaSinLock, 'wabot_audio_reintentar(') === false);
wabot_lock_soltar($lockAjeno);
wabot_cola_drenar($t);

$t = tt_tel(21);
$cvR = conv_nueva($t);
wabot_conv_transcript($cvR, 'cliente', '[audio] ya lo transcribió el panel', ['clase' => 'audio', 'archivo' => 'r2.ogg']);
wabot_conv_save($cvR);
$GLOBALS['TT_GEMINI'] = []; $GLOBALS['TT_AUDIO'] = ['otra vez'];
$t0 = microtime(true);
$okR = wabot_audio_reintentar($t, $t, 'whatsapp', ['r2.ogg', 'OGG', 'audio/ogg', microtime(true)]);
caso('si el renglón ya tiene texto, el reintento se va sin dormir ni llamar a Gemini', $okR === false && $GLOBALS['TT_GEMINI'] === []
    && microtime(true) - $t0 < 1, (string)round(microtime(true) - $t0, 2));
$t0 = microtime(true);
$okR = wabot_audio_reintentar($t, $t, 'whatsapp', ['no-esta.ogg', 'OGG', 'audio/ogg', microtime(true)]);
caso('si el renglón no está, tampoco espera', $okR === false && $GLOBALS['TT_GEMINI'] === [] && microtime(true) - $t0 < 1);
$cvR = conv_nueva($t);
wabot_conv_transcript($cvR, 'cliente', '[audio]', ['clase' => 'audio', 'archivo' => 'r3.ogg']);
wabot_conv_save($cvR);
$GLOBALS['TT_AUDIO'] = ['Te cuento que hago tortas'];
$t0 = microtime(true);
$okR = wabot_audio_reintentar($t, $t, 'whatsapp', ['r3.ogg', 'OGG', 'audio/ogg', microtime(true) - 2]);
$tardo = microtime(true) - $t0;
caso('si hay que reintentar, espera solo lo que falta desde que falló y lee una sola vez', $okR === true && count($GLOBALS['TT_GEMINI']) === 1
    && $tardo > 0.5 && $tardo < 2.5 && (tt_filas(wabot_conv_load($t), 'cliente')[0]['t'] ?? '') === '[audio] Te cuento que hago tortas', (string)round($tardo, 2));
$GLOBALS['WABOT_TEST_AUDIO_PAUSA_SEG'] = 15;
$ahoraP = microtime(true);
caso('la pausa es lo que falta para 15 s desde la falla (el turno ya suele haberlos esperado)',
    abs(wabot_audio_reintento_pausa($ahoraP - 5, $ahoraP) - 10) < 0.01 && wabot_audio_reintento_pausa($ahoraP - 20, $ahoraP) === 0.0);
unset($GLOBALS['WABOT_TEST_AUDIO_PAUSA_SEG'], $GLOBALS['WABOT_TEST_BAJAR_MEDIA'], $GLOBALS['WABOT_TEST_MEDIA']);

/* 2) El eco de Instagram de una imagen del bot llega como «[mensaje]» y cortaba su propio turno. */
caso('el eco «[mensaje]» de Instagram no frena el turno antes del candado', !wabot_eco_marcable('instagram', '[mensaje]')
    && wabot_eco_marcable('instagram', 'Hola, soy Pablo') && wabot_eco_marcable('whatsapp', '[mensaje]'));
$tIg = 'ig5491177771099TEST';
tt_limpiar($tIg); $claves[] = $tIg;
wabot_conv_save(conv_nueva($tIg, ['canal' => 'instagram', 'tel' => '5491177771099TEST', 'channel_user_id' => '5491177771099TEST']));
$midBot = 'mid.ttBot' . getmypid();
wabot_salida_bot_marcar($midBot);
$cvIg = wabot_conv_load($tIg);
caso('con el candado vuelve a mirar si el id es del bot: no toma el chat', wabot_eco_humano($tIg, 'instagram', '5491177771099TEST', '[mensaje]', $midBot, '', $cfg, 1) === false
    && empty(wabot_conv_load($tIg)['control_manual']) && tt_filas(wabot_conv_load($tIg), 'humano') === []);
caso('el turno mira la charla también antes de esperar (el eco de lo ya mandado no lo apura)',
    strpos($src, '$pabloAntes = wabot_pablo_ocupa($clave, $conv);') !== false
    && strpos($src, 'function () use ($clave, $conv) { return wabot_pablo_ocupa($clave, $conv) !== \'\'; });') !== false);

/* 3) Al mandar desde el panel el servidor borra la marca de «escribiendo»: el panel vuelve a avisar enseguida. */
$admin = (string)file_get_contents(__DIR__ . '/admin.php');
$iOk = strpos($admin, "est.textContent = 'Enviado. El bot queda en silencio en este chat.'");
caso('después de mandar, el próximo latido sale con la primera tecla', $iOk !== false && strpos(substr($admin, $iOk, 400), 'latidoReiniciar();') !== false
    && strpos($admin, 'function latidoReiniciar() { latidoUltimo = 0; latidoActivo = false; }') !== false);

foreach ($claves as $c) tt_limpiar($c);
@unlink(WABOT_DATA . '/log/test-turno.jsonl');
todo_ok();
