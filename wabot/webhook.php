<?php
/**
 * wabot/webhook.php — endpoint del webhook de la WhatsApp Cloud API.
 * GET: verificación de Meta (hub.challenge). POST: mensajes entrantes.
 * URL a configurar en developers.facebook.com: https://gokywebs.com/wabot/webhook.php
 */

require_once __DIR__ . '/redactor.php';
require_once __DIR__ . '/push.php';

/* ── Verificación del webhook (la hace Meta una sola vez al configurarlo) ── */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $modo  = $_GET['hub_mode']         ?? ($_GET['hub.mode'] ?? '');
    $token = $_GET['hub_verify_token'] ?? ($_GET['hub.verify_token'] ?? '');
    $reto  = $_GET['hub_challenge']    ?? ($_GET['hub.challenge'] ?? '');
    if ($modo === 'subscribe' && hash_equals(WABOT_VERIFY_TOKEN, $token)) {
        echo $reto;
    } else {
        http_response_code(403);
        echo 'token invalido';
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$raw = file_get_contents('php://input');

/* ── Firma: si hay app secret configurado, se valida siempre ──
 *
 * Se admite más de una clave separada por coma: la app de Meta y la de
 * Instagram tienen claves distintas y cada canal firma con la suya, así que con
 * una sola quedaría un canal siempre rechazado. Alcanza con que UNA valide.
 *
 * Sin esto cualquiera que conozca la URL puede mandarle mensajes inventados al
 * bot y hacerle escribir a números arbitrarios desde el WhatsApp del negocio.
 */
if (wabot_app_secrets()) {
    $firma = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';
    if (!wabot_firma_valida($raw, $firma)) {
        wabot_log('error', ['donde' => 'webhook', 'msg' => 'firma invalida', 'objeto' => (string)(json_decode($raw, true)['object'] ?? '?')]);
        http_response_code(403);
        exit;
    }
}

/* ── Responder 200 ya mismo y seguir procesando de fondo ── */
http_response_code(200);
echo 'OK';
if (function_exists('litespeed_finish_request'))    { litespeed_finish_request(); }
elseif (function_exists('fastcgi_finish_request')) { fastcgi_finish_request(); }
ignore_user_abort(true);
// Ya respondimos a Meta: acá abajo puede haber varias llamadas a Gemini más la
// demora antes de contestar, así que le damos aire al límite de ejecución.
@set_time_limit(180);

$payload = json_decode($raw, true);
if (!is_array($payload)) exit;

$cfg = wabot_config_load();

/**
 * Un mensaje entrante, venga de donde venga.
 *
 * Los dos canales mandan payloads con formas distintas, así que cada uno lo
 * normaliza a {canal, conversation_key, channel_user_id, id, texto, nombre,
 * media} y de acá en adelante el flujo es exactamente el mismo: dedup, cola,
 * candado, motor y envío. Toda la
 * lógica difícil —una respuesta por tanda, la demora por tipeo, el "escribiendo"
 * que no se promete sin respuesta— vive una sola vez.
 */
function wabot_conv_identidad_entrante(&$conv, $conversationKey, $channelUserId, $canal) {
    // La clave de persistencia y el destinatario son datos distintos. `tel` se
    // conserva por compatibilidad con los helpers de envío existentes, pero no
    // vuelve a decidir el archivo de la conversación.
    $conv['conversation_key'] = $conversationKey;
    $conv['channel_user_id']  = $channelUserId;
    $conv['canal']            = $canal;
    $conv['tel']              = $channelUserId;
}

function wabot_procesar_entrante($ev, $cfg) {
    $de    = (string)$ev['channel_user_id'];
    $clave = (string)$ev['conversation_key'];
    $id    = $ev['id'];
    $canal = $ev['canal'];
    $texto = $ev['texto'];
    // Lo que se gaste en OpenAI durante este pedido queda anotado a nombre de esta charla.
    $GLOBALS['WABOT_IA_CLAVE'] = $clave;
    // 10-dic: la hora en que llegó, para que la tanda vaya en orden aunque este mensaje tarde en leerse.
    $llegada = microtime(true);

    // Dedup atómico: Meta reintenta el webhook si tarda.
    if (!wabot_msg_visto_marcar($id)) return;

    /* 10-dic: mientras se baja y se lee un audio, una foto o la imagen del anuncio (Gemini puede
     * tardar más de un minuto), el turno que tenga el candado lo espera. Antes contestaba primero
     * el texto que el cliente mandó después y el audio quedaba para un turno aparte. La marca se
     * suelta al encolar, o sola al salir de esta función (WabotMarcaTemporal). */
    $leyendo = ((string)($ev['media']['ref'] ?? '') !== '' || (is_array($ev['referral'] ?? null) && (string)($ev['referral']['anuncio_imagen_url'] ?? '') !== ''))
        ? new WabotMarcaTemporal(wabot_media_pendiente_marcar($clave, $id)) : null;

    $conv = wabot_conv_load($clave);
    wabot_conv_identidad_entrante($conv, $clave, $de, $canal);
    $nombreEntrante = trim((string)($ev['nombre'] ?? ''));
    if ($nombreEntrante === '') $nombreEntrante = trim((string)($conv['nombre'] ?? ''));

    // De que anuncio vino. Solo llega en el PRIMER mensaje tras el clic, asi
    // que si no se guarda ahora se pierde para siempre y esa conversacion ya
    // no se puede atribuir. OJO: no se guarda en ESTE $conv —es el de antes
    // del candado y se descarta entero unas líneas más abajo (mismo problema
    // que ya tenían las imágenes, ver el comentario de wabot_media_guardar
    // más abajo)—, se aplica recién con el $conv que sí se guarda, adentro
    // del candado.
    $ref = $ev['referral'] ?? null;
    /* Lo que se ve del anuncio (9-oct): la imagen se baja ya —el link de Meta
     * vence en unos días— y la IA dice qué ofrece, una vez por anuncio, para
     * que el bot también la "vea". Viaja con este mensaje en la cola y el panel
     * la muestra arriba, como WhatsApp. */
    $anuncioFila = null;
    if (is_array($ref)) {
        $img = ($ref['anuncio_imagen_url'] ?? '') !== '' ? wabot_anuncio_imagen_guardar($clave, $ref['anuncio_imagen_url']) : null;
        $descripcion = wabot_anuncio_descripcion($ref['anuncio_id'] ?? '', $img['bytes_crudos'] ?? null,
                                                 (string)($img['mime'] ?? ''), (string)($ref['anuncio_titular'] ?? ''));
        $anuncioFila = array_filter([
            'id'          => (string)($ref['anuncio_id'] ?? ''),
            'titular'     => (string)($ref['anuncio_titular'] ?? ''),
            'cuerpo'      => (string)($ref['anuncio_cuerpo'] ?? ''),
            'link'        => (string)($ref['anuncio_link'] ?? ''),
            'media_tipo'  => (string)($ref['anuncio_media_tipo'] ?? ''),
            'imagen'      => (string)($img['archivo'] ?? ''),
            'descripcion' => $descripcion,
        ], 'strlen');
        $ref['anuncio_fila'] = $anuncioFila;
    }

    $arranque = microtime(true);
    $primerContacto = empty($conv['lead_recibido_evento']);
    $avisado = false;
    if ($nombreEntrante === '' && $canal === 'instagram') $nombreEntrante = wabot_ig_nombre($de);

    // Fotos y audios: se convierten a texto y entran al bot como si el cliente
    // lo hubiera escrito. Se hace aunque el bot esté en pausa, así Pablo lee la
    // transcripción en el panel en vez de un "[audio]" inútil.
    $marcaMedia = '';
    $mediaGuardada = null;
    $audioReintento = null;  // 10-dic: el audio que Gemini no pudo leer al llegar se reintenta solo al final
    $media = $ev['media'];
    if ($media && $media['clase'] === 'imagen') {
        $bin = wabot_bajar_media($canal, $media);
        if ($bin) {
            // OJO: acá NO se cuenta la imagen. Este $conv es el de antes del
            // candado y se descarta entero unas líneas más abajo
            // (wabot_conv_load() de nuevo, ya con el lock tomado), así que el
            // contador se perdía siempre y wabot_texto_prediseno_completo()
            // veía 0 imágenes aunque el cliente acabara de mandar el logo: el
            // bot le pedía el logo que tenía adelante (casos Jorge y Gabriel,
            // 26-ago). Se cuenta al drenar la cola, con el $conv que sí se
            // guarda.
            $mediaGuardada = wabot_media_guardar($clave, $bin['bytes'], $bin['mime'], 'imagen');
            // El tope de LEER no es el de guardar: lo que no entra en el
            // pedido a Gemini igual queda descargable en el panel.
            if (!empty($cfg['leer_imagenes']) && strlen((string)$bin['bytes']) <= WABOT_MEDIA_MAX_LEER) {
                $desc = wabot_media_a_texto($bin['bytes'], $bin['mime'], 'imagen', $media['caption']);
                if ($desc !== null) {
                    $texto = $media['caption'] !== '' ? $media['caption'] . "\n($desc)" : $desc;
                    $marcaMedia = '[foto] ';
                }
            }
        }
    } elseif ($media && $media['clase'] === 'audio') {
        $bin = wabot_bajar_media($canal, $media);
        if ($bin) {
            $mediaGuardada = wabot_media_guardar($clave, $bin['bytes'], $bin['mime'], 'audio');
            /* 10-dic (Pablo: «quiero que el bot transcriba todos los audios así yo los puedo leer» y «que
             * conteste los audios como si fueran texto»): se transcriben siempre y el bot contesta lo que
             * dicen, sin depender de «Escuchar los audios» (ya no está en el panel). Si la transcripción
             * falla, el audio sigue como antes: sin texto. */
            $cabe = strlen((string)$bin['bytes']) <= WABOT_MEDIA_MAX_LEER;
            $trans = $cabe ? wabot_media_a_texto($bin['bytes'], $bin['mime'], 'audio') : null;
            if ($trans !== null) { $texto = $trans; $marcaMedia = '[audio] '; }
            elseif ($cabe && !empty($mediaGuardada['archivo'])) $audioReintento = [(string)$mediaGuardada['archivo'], $bin['bytes'], (string)$bin['mime'], microtime(true)];
        }
    } elseif ($media && in_array($media['clase'], ['documento', 'video', 'sticker'], true)) {
        // Se guardan siempre: lo que el cliente manda (un PDF con su logo, el
        // video de su local) tiene que quedar descargable en el panel, no como
        // un "[documento]" muerto.
        $bin = wabot_bajar_media($canal, $media);
        if ($bin) {
            $mediaGuardada = wabot_media_guardar($clave, $bin['bytes'], $bin['mime'], $media['clase'],
                (string)($media['nombre'] ?? ''));
            /* Y si es un documento que se puede leer, se lee: el brief, la
             * lista de precios o el catálogo son justo lo que sirve para armar
             * la demo, y hasta el 27-ago eran lo único que el bot tiraba a la
             * basura ("no pude abrir eso que me mandaste").
             *
             * Word, Excel y PowerPoint no se le pueden pasar a Gemini tal cual
             * —no los procesa y gasta cuota al pedo— pero son ZIP con XML
             * adentro: se les saca el texto acá y se le manda ESO, que además
             * pesa una fracción (Pablo, 28-ago). Lo demás va como viene, solo
             * en los formatos que Gemini entiende de verdad. */
            $mimeDoc = trim(explode(';', (string)$bin['mime'])[0]);
            $leibles = ['application/pdf', 'text/plain', 'text/csv', 'text/markdown', 'text/html', 'application/json'];
            $extDoc  = strtolower(pathinfo((string)($mediaGuardada['archivo'] ?? ''), PATHINFO_EXTENSION));
            if ($media['clase'] === 'documento' && !empty($cfg['leer_imagenes'])) {
                $desc = null;
                $office = wabot_office_a_texto($bin['bytes'], $extDoc);
                if ($office !== '') {
                    $desc = wabot_media_a_texto($office, 'text/plain', 'documento', $media['caption']);
                } elseif (in_array($mimeDoc, $leibles, true)
                          && strlen((string)$bin['bytes']) <= WABOT_MEDIA_MAX_LEER) {
                    $desc = wabot_media_a_texto($bin['bytes'], $bin['mime'], 'documento', $media['caption']);
                }
                if ($desc !== null) {
                    $texto = $media['caption'] !== '' ? $media['caption'] . "\n($desc)" : $desc;
                    $marcaMedia = '[archivo] ';
                }
            }
        }
    }
    /* El texto que acompaña a la foto, el audio o el archivo vale aunque
     * Gemini no haya podido leer el adjunto (IA caída, circuito abierto, foto
     * de más de 12 MB): antes solo se rescataba en la rama de documentos, y
     * "Este es mi logo, quiero estos colores" con una foto grande se
     * convertía en "[imagen]" para el bot Y para el panel (auditoría 9-sep). */
    if ($texto === '' && $media && ($media['clase'] ?? '') !== 'reaccion' && trim((string)($media['caption'] ?? '')) !== '') {
        $texto = trim((string)$media['caption']);
    }

    // Una reacción o un mensaje de solo emojis igual dice algo: un pulgar arriba
    // después de "querés la muestra?" es un sí, y antes se perdía como si el
    // cliente no hubiera escrito nada.
    if ($texto === '' && $media && $media['clase'] === 'reaccion') {
        $leido = wabot_emoji_a_texto($media['caption']);
        if ($leido !== '') { $texto = $leido; $marcaMedia = $media['caption'] . ' '; }
    }
    if ($texto !== '') {
        $util = wabot_texto_util($texto);
        if ($util !== '' && $util !== $texto) { $marcaMedia = $texto . ' '; $texto = $util; }
        elseif ($util === '') { $texto = ''; }
    }

    // El nombre del archivo dice muchísimo más que "[documento]" a secas. La
    // ubicación, el contacto y lo que WhatsApp no deja ver traen su propia
    // etiqueta en palabras (wabot_wa_adjunto, 9-oct).
    $etiquetaMedia = (string)($media['etiqueta'] ?? ($media['clase'] ?? 'sin texto'));
    if (($media['clase'] ?? '') === 'unsupported') {
        wabot_log('no_soportado', ['tel' => $clave, 'sub' => $media['sub'] ?? '', 'codigo' => $media['codigo'] ?? 0]);
        /* Varias fotos juntas (1-nov): WhatsApp manda primero el "álbum", que
         * Meta no soporta, y después cada foto por separado. Las 21 veces de la
         * última semana llegaron todas las fotos, así que el álbum solo es
         * ruido: el renglón «[un tipo de mensaje que WhatsApp no deja ver…]», un
         * turno vacío y el aviso a Pablo. No se anota ni se contesta. */
        if (wabot_wa_unsupported_ignorado((string)($media['sub'] ?? ''))) return;
    }
    if ($etiquetaMedia === 'documento' && !empty($mediaGuardada['nombre'])) {
        $etiquetaMedia = 'documento: ' . $mediaGuardada['nombre'];
    }
    $etiqueta = $texto !== '' ? $marcaMedia . $texto : '[' . $etiquetaMedia . ']';
    wabot_cola_encolar($clave, $etiqueta, $texto, $nombreEntrante, $mediaGuardada,
                       (string)$id, (string)($ev['cita'] ?? ''), $anuncioFila, $llegada);
    if ($leyendo) $leyendo->soltar();   // ya está en la cola, en su lugar

    // Un solo proceso contesta por conversación. Si el candado ya está tomado,
    // el que lo tiene se va a llevar este mensaje también.
    $lock = wabot_lock_tomar($clave);
    if (!$lock) {
        wabot_log('encolado', ['tel' => $de, 'canal' => $canal, 'msg' => mb_substr($texto, 0, 80)]);
        /* 10-dic (revisión): el audio que no se pudo leer y no es dueño del turno NO se reintenta acá:
         * con Gemini caído, cada uno retenía un worker de PHP esperando. Lo transcribe el panel solo
         * al abrir el chat (o «Transcribir»). */
        return;
    }

    $recalculos = 0;   // turnos de OpenAI descartados porque el cliente siguió escribiendo
    $sombras = [];     // modo shadow: lo que OpenAI piensa después de contestar
    try {
        do {
            // Con el bot en "solo bienvenida", el primer mensaje espera lo suyo
            // (Pablo, 4-oct: 30 s). Lo que el cliente escriba mientras tanto se
            // junta en la misma tanda, así la bienvenida sale una sola vez. En
            // Instagram no hay bienvenida (redactor.php), así que no se espera de más.
            $objetivoDemora = $primerContacto
                ? (wabot_solo_bienvenida($cfg) && $canal !== 'instagram' ? (float)($cfg['demora_bienvenida'] ?? 30) : (float)($cfg['demora_primer_mensaje'] ?? 20))
                : (float)($cfg['demora_segundos'] ?? 10);
            $espera = wabot_demora_restante($cfg, $arranque, $objetivoDemora);
            /* En los chats que lleva Pablo (o con el bot apagado) no hay nada que «pensar»: antes
             * cada mensaje del cliente tardaba 10 a 30 segundos en aparecer en el panel (10-nov).
             * Tampoco si Pablo está escribiendo en ese chat o tocó «Frenar» (10-dic): el bot no va a contestar. */
            $sinBot = function_exists('wabot_conv_sin_bot') && wabot_conv_sin_bot($clave, $cfg);
            // Con la charla (la de disco o la del turno anterior): el eco de lo que el bot ya mandó no cuenta (revisión 10-dic).
            $pabloAntes = wabot_pablo_ocupa($clave, $conv);
            if ($espera > 0 && ($sinBot || $pabloAntes !== '')) $espera = 0;
            // 10-dic: el panel muestra que el bot va a contestar y cuándo empieza a pensar.
            if (!$sinBot && $pabloAntes === '') wabot_turno_estado_poner($clave, 'esperando', ['sale_ts' => time() + (int)ceil($espera)]);
            if ($espera > 0) usleep((int)($espera * 1000000));
            /* 10-dic: un audio o una foto que llegó antes y todavía se está leyendo entra en su lugar:
             * se lo espera (hasta 90 s) y la tanda va en el orden en que llegó cada mensaje. */
            if (!$sinBot && $pabloAntes === '' && wabot_media_pendientes($clave) > 0) {
                wabot_turno_estado_poner($clave, 'transcribiendo');
                $esperado = wabot_media_pendiente_esperar($clave, WABOT_MEDIA_ESPERA_MAX,
                    function () use ($clave, $conv) { return wabot_pablo_ocupa($clave, $conv) !== ''; });
                wabot_log('espera_media', ['tel' => $de, 'canal' => $canal, 'seg' => round($esperado, 1), 'siguen' => wabot_media_pendientes($clave)]);
            }

            $tanda = wabot_cola_ordenar(wabot_cola_drenar($clave));
            if (!$tanda) break;

            $conv = wabot_conv_load($clave);   // recién ahora, con el candado tomado
            wabot_conv_identidad_entrante($conv, $clave, $de, $canal);
            // El nuevo lead de una charla vieja se abre antes de medirlo y antes
            // de anexar su primer mensaje. El reset posterior del motor queda
            // como respaldo idempotente para otros puntos de entrada.
            wabot_conv_reset_si_vieja($conv, $cfg, time());

            // Recién acá se guarda de verdad: este es el $conv que sobrevive
            // hasta wabot_conv_save() más abajo. Aplicado antes (con el
            // candado sin tomar) se perdía siempre, sin excepción, porque
            // unas líneas más abajo se pisa con un wabot_conv_load() nuevo
            // (bug real, detectado el 25-sep: el log "anuncio_referral" sí
            // salía —se arma con el $conv de antes— pero el ctwa_clid nunca
            // llegaba a disco).
            if (is_array($ref) && !empty($ref['ctwa_clid'])) {
                $conv['ctwa_clid']       = $ref['ctwa_clid'];
                $conv['ctwa_clid_ts']    = time();
                $conv['anuncio_id']      = (string)($ref['anuncio_id'] ?? '');
                $conv['anuncio_titular'] = (string)($ref['anuncio_titular'] ?? '');
                // El original o la copia de prueba (17-oct): por el id o por el mensaje predefinido.
                $primerTexto = '';
                foreach ($tanda as $item) if (trim((string)($item['t'] ?? '')) !== '') { $primerTexto = (string)$item['t']; break; }
                $conv['anuncio_variante'] = wabot_anuncio_variante($conv['anuncio_id'], $primerTexto);
                wabot_log('anuncio_referral', ['tel' => $de, 'anuncio' => $conv['anuncio_id'], 'variante' => $conv['anuncio_variante']]);
            }
            // Lo que dice el anuncio, para el contexto de la IA (ia.php, clasificador).
            if (is_array($ref) && !empty($ref['anuncio_fila'])) {
                $conv['anuncio_visto'] = array_diff_key($ref['anuncio_fila'], ['imagen' => 1, 'media_tipo' => 1]) + ['ts' => time()];
            }

            $usables = [];
            $primerContacto = empty($conv['lead_recibido_evento']);
            foreach ($tanda as $item) {
                wabot_conv_transcript($conv, 'cliente', $item['t'], $item['media'] ?? null,
                                      ['id' => $item['id'] ?? '', 'cita' => $item['cita'] ?? '', 'anuncio' => $item['anuncio'] ?? null]);
                wabot_imagenes_contar($conv, $item['media'] ?? null);
                if (trim((string)($item['u'] ?? '')) !== '') {
                    $usables[] = $item['u'];
                    wabot_nombre_negocio_actualizar($conv, $item['u']);
                }
                if (!empty($item['n']) && empty($conv['nombre_confirmado'])) $conv['nombre'] = $item['n'];
            }
            $conv['ultimo_cliente_ts'] = time();   // reabre la ventana de 24 h
            wabot_logo_sincronizar($conv);
            // Datos que llegan después de armada la ficha de la demo (10-nov): se suman a la ficha.
            if (function_exists('wabot_datos_demo_tardios')) {
                try { wabot_datos_demo_tardios($conv, $cfg); if (function_exists('wabot_datos_demo_en_silencio')) wabot_datos_demo_en_silencio($conv, $cfg); }
                catch (Throwable $err) { wabot_log('error', ['donde' => 'datos_demo_tarde', 'msg' => mb_substr($err->getMessage(), 0, 200)]); }
            }
            if ($primerContacto) $conv['lead_recibido_evento'] = true;

            /* La baja se levanta si el cliente vuelve pidiendo una web. Ese
             * camino existía en redactor.php (cierre 'baja' + pide web), pero
             * era código muerto: la baja pone bot_off y acá abajo bot_off
             * cortaba antes de llamar al motor, así que el que decía "quiero
             * una web" un mes después seguía mudo (auditoría 9-sep). Solo la
             * baja pedida por el cliente: el apagado a mano del panel no tiene
             * cierre 'baja' y se respeta. */
            $entrada = implode("\n", $usables);
            if ($usables && !empty($conv['bot_off']) && empty($conv['control_manual']) && ($conv['cierre'] ?? '') === 'baja'
                && (wabot_reabre_consulta($entrada) || wabot_texto_pide_web($entrada))) {
                $conv['bot_off'] = false;   // redactor.php limpia cierre y seguimiento
                wabot_log('baja_reabierta', ['tel' => $de, 'canal' => $canal]);
            }
            // El sí al primer diseño que llega después de una pregunta (28-sep).
            if ($usables && wabot_oferta_diseno_reabrir($conv, $entrada)) {
                wabot_log('diseno_aceptado_tarde', ['tel' => $de, 'canal' => $canal]);
            }

            $activo = !empty($cfg['activo']) && empty($conv['bot_off']) && empty($conv['control_manual']) && time() >= (int)$conv['pausado_hasta'];
            if (!$activo) {
                // 10-dic: lo que esperaba al bot ya no: contestó Pablo (o el bot quedó apagado en el chat).
                if (!empty($conv['bot_postergado'])) wabot_turno_postergado_quitar($conv, $clave);
                wabot_conv_save($conv);
                wabot_log('silencio', ['tel' => $de, 'canal' => $canal, 'motivo' => empty($cfg['activo']) ? 'global_off' : (!empty($conv['bot_off']) ? 'chat_off' : 'pausa_humano')]);
                break;
            }

            /* 10-dic (Pablo: «si yo empiezo a escribir, que el bot no conteste»): con «Frenar» tocado o su
             * respuesta desde el celular esperando el candado, el bot no piensa ni manda nada y lo del
             * cliente queda para Pablo. Si Pablo solo está escribiendo, el bot POSTERGA («si no mando
             * nada, que después siga contestando el bot»): lo del cliente queda en la charla y en espera,
             * y vencido el latido lo contesta wabot_turno_retomar() (panel o cron). */
            $pablo = wabot_pablo_ocupa($clave, $conv);
            $ultimoId = '';
            $deMedia = false;
            foreach ($tanda as $item) {
                if ((string)($item['id'] ?? '') !== '') $ultimoId = (string)$item['id'];
                if (!empty($item['media'])) $deMedia = true;
            }
            if ($pablo === 'escribiendo' && ($usables || wabot_solo_bienvenida($cfg) || !empty($conv['bot_postergado']))) {
                wabot_turno_postergar($conv, $clave, $usables, $deMedia, $ultimoId);
                wabot_conv_save($conv);
                wabot_log('bot_posterga', ['tel' => $de, 'canal' => $canal, 'mensajes' => count($tanda)]);
                continue;
            }
            if ($pablo !== '') {
                if (!empty($conv['bot_postergado'])) wabot_turno_postergado_quitar($conv, $clave);
                wabot_turno_ceder($conv, $clave, $pablo);
                wabot_conv_save($conv);
                wabot_log('bot_cede', ['tel' => $de, 'canal' => $canal, 'motivo' => $pablo, 'enviados' => 0, 'faltaban' => 0]);
                continue;
            }
            /* Lo que quedó en espera mientras Pablo escribía va con este turno, adelante (10-dic). Si
             * pasaron más de 6 horas, ya no: queda para Pablo y el bot contesta solo lo nuevo. */
            $enEspera = wabot_turno_postergado_tomar($conv, $clave);
            if ($enEspera && time() - (int)($enEspera['desde'] ?? 0) <= WABOT_POSTERGADO_MAX_SEG) {
                $usables = array_merge(array_map('strval', (array)($enEspera['usables'] ?? [])), $usables);
                if (!empty($enEspera['media'])) $deMedia = true;
            } elseif ($enEspera) {
                $conv['handoff_pendiente'] = true;
            }

            // Solo bienvenida (3-oct): un audio o una foto de entrada también se saluda; si no, lo ve Pablo.
            if (!$usables && wabot_solo_bienvenida($cfg)) $usables = [''];
            // Material para la demo con los datos ya recibidos (11-nov): ni se deriva ni se acusa.
            if (!$usables && wabot_prediseno_material_sin_texto($conv, $cfg)) {
                wabot_conv_save($conv);
                break;
            }
            if (!$usables && !empty($cfg['postprecio_activo']) && !empty($conv['precio_dado'])) {
                wabot_postprecio_derivar($conv, 'Archivo o audio sin contenido interpretable');
                wabot_conv_save($conv);
                break;
            }
            if (!$usables && !empty($conv['oferta_diseno_ts'])) {
                /* Después del precio el bot solo espera el sí al primer
                 * diseño (18-sep): un archivo que no se pudo leer no es un
                 * sí, así que no se acusa recibo. Lo ve Pablo en el panel. */
                wabot_oferta_diseno_cerrar($conv, 'archivo');
                wabot_conv_save($conv);
                break;
            }
            if (!$usables) {
                /* "No pude abrir eso que me mandaste" era mentira cuando el
                 * archivo SÍ se había guardado: queda descargable en el panel
                 * y Pablo lo ve, pero al cliente le decíamos que se perdió y
                 * que lo contara por texto. Un cliente de catering mandó el
                 * logo de su marca y se llevó esa respuesta (27-ago).
                 *
                 * Lo que no se pudo es LEERLO —un video, un .docx, una foto
                 * cuando la IA está caída—, que no es lo mismo que no
                 * recibirlo. Si quedó guardado, se acusa recibo. */
                $seGuardoAlgo = false;
                foreach ($tanda as $item) {
                    if (!empty($item['media']['archivo'])) { $seGuardoAlgo = true; break; }
                }
                $aviso = $seGuardoAlgo
                    ? (string)($cfg['media_recibida'] ?? $cfg['no_texto'])
                    : (string)$cfg['no_texto'];
                if (!$conv['no_texto_avisado'] && $conv['fase'] !== 'derivado') {
                    $conv['no_texto_avisado'] = true;
                    // Al transcript SOLO si salió de verdad: si Meta lo rechaza,
                    // anotarlo igual deja el chat diciendo que le contestamos
                    // algo que el cliente nunca recibió.
                    if (empty($conv['humano_pedido_ts']) && !wabot_cola_tiene($clave) && wabot_enviar($conv, $aviso)) {
                        wabot_conv_transcript($conv, 'bot', $aviso);
                    } else {
                        $conv['no_texto_avisado'] = false;
                        $conv['handoff_pendiente'] = true;
                    }
                } else {
                    /* Ya se lo avisamos una vez, así que no se repite — pero
                     * tampoco puede quedar en la nada. La Dra. Gascón mandó un
                     * video y no recibió absolutamente nada, ni el bot ni
                     * Pablo se enteraron (29-ago). El material de un lead no
                     * se ignora: queda marcado para que aparezca en el panel.
                     */
                    $conv['handoff_pendiente'] = true;
                    wabot_log('media_sin_leer', ['tel' => $conv['tel'] ?? '', 'guardado' => $seGuardoAlgo ? 1 : 0]);
                }
                wabot_conv_save($conv);
                break;
            }
            $conv['no_texto_avisado'] = false;

            $vinoDeMedia = $deMedia;   // la tanda y lo que estaba en espera (10-dic)
            if ($vinoDeMedia) $conv['_texto_de_media'] = true;

            $entrada    = implode("\n", $usables);
            $convAntes = $conv;   // la charla antes del turno: de acá se recupera lo que no llegue a salir (10-nov)
            wabot_turno_estado_poner($clave, 'pensando');   // 10-dic: a la vista del panel
            $respuestas = wabot_salida_preparar(wabot_responder($entrada, $conv, $cfg), $conv, $cfg);
            // La cotización (precio, imagen y oferta del diseño) sale entera una vez empezada (28-sep).
            unset($conv['_texto_de_media']);
            // Solo los turnos de OpenAI se pueden descartar sin mandar: no tocaron nada afuera.
            $recalculable = !empty($conv['_ia_recalculable']);
            unset($conv['_ia_recalculable']);
            $sombra = $GLOBALS['WABOT_IA_SOMBRA_PENDIENTE'] ?? null;
            unset($GLOBALS['WABOT_IA_SOMBRA_PENDIENTE']);

            // Cada texto va como un mensaje aparte y tarda lo que tardaría en
            // escribirse. El primero descuenta lo que ya se fue esperando y
            // pensando, para no sumar espera sobre espera.
            $descartar = false;
            $enviados = [];
            $salio = [];          // índice de la respuesta => true si se mandó
            $envioFallo = false;  // algún envío fue rechazado (no es lo mismo que descartar el resto)
            $cedio = '';          // 10-dic: Pablo escribiendo, «Frenar» o su eco desde el celular cortaron el turno
            foreach ($respuestas as $i => $mensaje) {
                // Los textos fijos también pueden usar {nombre}. Así el modo de
                // respaldo conserva la personalización sin obligar al motor a
                // repetirla en cada rama.
                $mensaje = wabot_personalizar($mensaje, $conv);
                if ($i > 0 || !$avisado) wabot_escribiendo($conv, $id);
                $avisado = false;

                $tipeo = wabot_demora_tipeo($mensaje, $cfg);
                $falta = $i === 0 ? $tipeo - (microtime(true) - $arranque) : $tipeo;
                // 10-dic: lo que va a salir, a la vista del panel antes de que salga (y el botón «Frenar»).
                wabot_turno_estado_poner($clave, 'enviando', ['proximo' => wabot_respuesta_texto_transcript((string)$mensaje),
                    'n' => $i + 1, 'de' => count($respuestas), 'sale_ts' => time() + (int)ceil(max(0, $falta))]);
                if ($falta > 0) usleep((int)($falta * 1000000));

                /* El cliente escribió mientras OpenAI pensaba o "tipeaba" (27-sep):
                 * "Quiero vender ropa" + "pero solo mayorista". Si todavía no salió
                 * nada, la respuesta se descarta y se piensa de nuevo con todo; si
                 * ya salió una parte, lo que falta no se manda (lo nuevo lo contesta
                 * el turno siguiente, que ve lo que se mandó). */
                if (wabot_cola_tiene($clave)) {
                    if ($recalculable && $i === 0 && $recalculos < 2) { $descartar = true; break; }
                    /* 10-dic: un turno de texto fijo (la confirmación de la ficha, el pedido de lo que falta,
                     * la bienvenida) ya dejó su marca en la charla y no se vuelve a pensar: su primer mensaje
                     * sale igual aunque el cliente haya escrito de nuevo. Antes se descartaba entero con la
                     * marca puesta, y «Perfecto, con eso armamos la demo» no le llegaba nunca. */
                    if ($recalculable || $i > 0) {
                        wabot_log('ia_resto_descartado', ['tel' => $de, 'canal' => $canal, 'enviados' => $i]);
                        break;
                    }
                }
                /* Pablo contestó desde el panel mientras el bot pensaba o escribía: el bot cede y no
                 * manda lo que falta encima de él (10-nov). Lo que no salió se deshace abajo. */
                if (function_exists('wabot_conv_tomada_afuera') && wabot_conv_tomada_afuera($clave, $conv)) {
                    wabot_log('bot_cede', ['tel' => $de, 'canal' => $canal, 'enviados' => $i, 'faltaban' => count($respuestas) - $i]);
                    break;
                }
                /* 10-dic: Pablo empezó a escribir en el panel, tocó «Frenar» o contestó desde el celular
                 * (su eco todavía espera el candado, así que la charla de disco no lo muestra): lo que
                 * falta no sale encima de él. Un eco de lo que el bot acaba de mandar no cuenta. */
                $pablo = wabot_pablo_ocupa($clave, $conv);
                if ($pablo !== '') {
                    $cedio = $pablo;
                    wabot_log('bot_cede', ['tel' => $de, 'canal' => $canal, 'motivo' => $pablo, 'enviados' => $i, 'faltaban' => count($respuestas) - $i]);
                    break;
                }

                if (wabot_respuesta_enviar($conv, $mensaje)) { $enviados[] = $mensaje; $salio[$i] = true; }
                // 10-dic: si un mensaje no salió, el resto del turno tampoco (la oferta de la demo suelta, sin el precio que falló).
                else { $envioFallo = true; break; }
            }

            /* 10-dic: Pablo empezó a escribir antes de que saliera nada: como si el bot no hubiera
             * pensado (la charla de antes del turno) y todo queda en espera; si Pablo no manda nada,
             * lo contesta wabot_turno_retomar() con la respuesta pensada de nuevo. */
            if ($cedio === 'escribiendo' && !$enviados && !$envioFallo && !$descartar) {
                $conv = $convAntes;
                unset($conv['_texto_de_media']);
                wabot_turno_postergar($conv, $clave, $usables, $vinoDeMedia, $ultimoId);
                wabot_conv_save($conv);
                wabot_log('bot_posterga', ['tel' => $de, 'canal' => $canal, 'mensajes' => count($tanda), 'pensado' => 1]);
                $arranque = microtime(true);
                continue;
            }

            if ($descartar) {
                // La charla no se guarda: se vuelve a cargar de disco con la tanda devuelta adelante.
                wabot_cola_devolver($clave, $tanda);
                $tanda = [];   // ya está otra vez en la cola: un error de acá en más no la tiene que rescatar
                $recalculos++;
                wabot_log('ia_recalcula', ['tel' => $de, 'canal' => $canal, 'vez' => $recalculos]);
                $arranque = microtime(true);
                continue;
            }

            /* Lo que no salió no se da por enviado (10-nov): precio, oferta de la demo o pedido de
             * datos que Meta rechazó o que se descartaron porque el cliente siguió escribiendo. */
            $faltaron = [];
            foreach ($respuestas as $i => $mensaje) if (empty($salio[$i])) $faltaron[] = (string)$mensaje;
            if ($faltaron && function_exists('wabot_comercial_deshacer_no_enviados')) {
                wabot_comercial_deshacer_no_enviados($conv, $convAntes, $enviados, $faltaron, $cfg, $envioFallo ? 'fallo' : 'descartado');
            }
            // 10-dic: con «Frenar» o el eco queda para Pablo. Si empezó a escribir con parte ya mandada, lo que faltaba no sale y listo.
            if ($cedio !== '' && $cedio !== 'escribiendo') wabot_turno_ceder($conv, $clave, $cedio);
            wabot_conv_save($conv);
            if ($sombra !== null) $sombras[] = [$sombra, $enviados];
            wabot_log('msg', ['tel' => $de, 'canal' => $canal, 'fase' => $conv['fase'], 'juntados' => count($tanda),
                              'in' => mb_substr($entrada, 0, 200),
                              'out' => $respuestas ? mb_substr(implode(' | ', $respuestas), 0, 200) : '']);

            // Lo que llegó mientras respondíamos es un turno nuevo, no pegado.
            $arranque = microtime(true);
        } while (wabot_cola_tiene($clave));
    } catch (Throwable $err) {
        /* 10-dic: sin esto, un error entre sacar los mensajes de la cola y guardar la charla los perdía
         * sin rastro: ni en el panel, ni aviso, ni respuesta. Se anotan igual y quedan para Pablo. */
        wabot_log('error', ['donde' => 'turno', 'tel' => $de, 'canal' => $canal, 'msg' => mb_substr($err->getMessage(), 0, 300),
                            'en' => basename($err->getFile()) . ':' . $err->getLine()]);
        try {
            $rescate = wabot_conv_load($clave);
            wabot_conv_identidad_entrante($rescate, $clave, $de, $canal);
            $yaEstan = [];
            foreach ((array)($rescate['transcript'] ?? []) as $fila) if (!empty($fila['id'])) $yaEstan[(string)$fila['id']] = true;
            foreach ((array)($tanda ?? []) as $item) {
                $idItem = (string)($item['id'] ?? '');
                if ($idItem !== '' && isset($yaEstan[$idItem])) continue;
                wabot_conv_transcript($rescate, 'cliente', $item['t'] ?? '', $item['media'] ?? null,
                                      ['id' => $idItem, 'cita' => $item['cita'] ?? '', 'anuncio' => $item['anuncio'] ?? null]);
            }
            $rescate['ultimo_cliente_ts'] = time();
            if (empty($rescate['control_manual'])) $rescate['handoff_pendiente'] = true;
            wabot_conv_save($rescate);
        } catch (Throwable $err2) {
            wabot_log('error', ['donde' => 'turno_rescate', 'tel' => $de, 'msg' => mb_substr($err2->getMessage(), 0, 200)]);
        }
    } finally {
        wabot_turno_estado_quitar($clave);   // 10-dic: el panel deja de mostrar el turno
        wabot_lock_soltar($lock);
    }

    /* Modo de sugerencias (9-oct): si el cliente quedó sin respuesta, se piensa
     * con el candado libre la respuesta que Pablo va a ver en el panel. Nada
     * sale por WhatsApp; un error acá no puede tumbar el webhook. */
    if (wabot_flujo_comercial($cfg) === 'sugerencias') {
        try {
            wabot_sugerencia_tras_turno($clave, $cfg);
        } catch (Throwable $err) {
            wabot_log('error', ['donde' => 'sugerencia', 'tel' => $de, 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        }
    }

    /* Modo shadow (27-sep): con el cliente ya contestado y el candado libre,
     * OpenAI piensa lo que habría contestado. No manda nada: lo anota para
     * comparar en el panel. Un error acá no puede tumbar el webhook. */
    foreach ($sombras as [$pendiente, $enviadoReal]) {
        try {
            wabot_ia_sombra_ejecutar($pendiente, $enviadoReal, $cfg);
        } catch (Throwable $err) {
            wabot_log('error', ['donde' => 'ia_sombra', 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        }
    }

    if (wabot_cola_tiene($clave)) {
        $lock2 = wabot_lock_tomar($clave);
        if ($lock2) {
            try {
                if (wabot_cola_tiene($clave)) {
                    wabot_log('cola_rescatada', ['tel' => $de, 'canal' => $canal]);
                    wabot_procesar_entrante_reintento($clave, $de, $canal, $cfg, $id);
                }
            } finally {
                wabot_turno_estado_quitar($clave);
                wabot_lock_soltar($lock2);
            }
        }
    }

    /* Terminado el turno, si el último mensaje quedó siendo del cliente —el
     * bot no le contestó, por el motivo que sea— le suena el celular a Pablo.
     * Va acá al final, leyendo de disco, para ver el estado FINAL: adentro del
     * bucle habría que repetirlo en cada punto donde se corta, y cada uno deja
     * la conversación en un estado distinto. Un aviso que falla no puede
     * tumbar el webhook. */
    try {
        $cvFinal = wabot_conv_load($clave);
        wabot_push_avisar_si_corresponde($cvFinal);
        // A su WhatsApp, solo el resumen de los sin leer (3-nov).
        if (wabot_push_debe_avisar($cvFinal)) wabot_aviso_resumen_correr();
    } catch (Throwable $err) {
        wabot_log('error', ['donde' => 'push', 'msg' => mb_substr($err->getMessage(), 0, 200)]);
    }

    if ($audioReintento) wabot_audio_reintentar($clave, $de, $canal, $audioReintento);
}

/**
 * 10-dic: el audio que Gemini no pudo leer al llegar (saturado, sin respuesta) se vuelve a probar
 * solo un rato después, con el turno ya cerrado: la línea «[audio]» pasa a «[audio] lo que dijo»
 * para que Pablo lo lea (el bot ya contestó lo que pudo). Antes quedaba así hasta que tocara
 * «Transcribir» en el panel.
 *
 * Revisión 10-dic (límite de workers de PHP de Hostinger): solo lo llama el dueño del turno, con su
 * renglón ya anotado. Primero mira; si ya tiene texto (el panel lo transcribió) o no está, se va sin
 * dormir. Si hay que reintentar, la pausa es lo que falta para 15 s desde que Gemini falló (el turno
 * ya suele haberlos esperado) y es una sola lectura más.
 */
function wabot_audio_reintentar($clave, $de, $canal, array $audio) {
    try {
        $estado = wabot_audio_fila_estado($clave, $audio[0]);
        if ($estado === 'sin_texto') {
            $pausa = wabot_audio_reintento_pausa((float)($audio[3] ?? 0));
            if ($pausa > 0) {
                usleep((int)($pausa * 1000000));
                $estado = wabot_audio_fila_estado($clave, $audio[0]);
            }
        }
        $ok = $estado === 'sin_texto' && wabot_audio_fila_transcribir($clave, $audio[0], $audio[1], $audio[2], 'cliente');
        wabot_log('audio_reintento', ['tel' => $de, 'canal' => $canal, 'ok' => $ok ? 1 : 0, 'estado' => $estado]);
        return $ok;
    } catch (Throwable $err) {
        wabot_log('error', ['donde' => 'audio_reintento', 'tel' => $de, 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        return false;
    }
}

/** 10-dic: segundos que faltan para reintentar un audio que Gemini no leyó en $fallo (15 s después; las pruebas la ajustan). */
function wabot_audio_reintento_pausa($fallo, $ahora = null) {
    $base = isset($GLOBALS['WABOT_TEST_AUDIO_PAUSA_SEG']) ? (float)$GLOBALS['WABOT_TEST_AUDIO_PAUSA_SEG']
          : (empty($GLOBALS['WABOT_TEST_SIN_RED']) ? 15.0 : 0.0);
    return max(0.0, min($base, $base - (($ahora ?? microtime(true)) - (float)$fallo)));
}

/** 10-dic: ¿la línea de ese audio ya está en la charla? 'sin_texto' («[audio]»), 'con_texto' o 'falta_anotar'. */
function wabot_audio_fila_estado($clave, $archivo) {
    $conv = wabot_conv_load($clave);
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $fila) {
        if ((string)($fila['media']['archivo'] ?? '') !== (string)$archivo) continue;
        return trim((string)($fila['t'] ?? '')) === '[audio]' ? 'sin_texto' : 'con_texto';
    }
    return 'falta_anotar';
}

function wabot_procesar_entrante_reintento($clave, $de, $canal, $cfg, $id) {
    /* En bucle, igual que el camino principal: el rescate drenaba UNA vez y
     * el mensaje que entraba mientras este proceso estaba en Gemini (su
     * webhook no conseguía el candado y se iba) quedaba varado en data/cola/
     * hasta el próximo mensaje del cliente, que veía contestado lo anterior y
     * no lo último (auditoría 9-sep). */
    do {
        $tanda = wabot_cola_ordenar(wabot_cola_drenar($clave));   // 10-dic: en el orden en que llegó
        if (!$tanda) return;
        $conv = wabot_conv_load($clave);
        wabot_conv_identidad_entrante($conv, $clave, $de, $canal);
        $usables = [];
        foreach ($tanda as $item) {
            wabot_conv_transcript($conv, 'cliente', $item['t'], $item['media'] ?? null,
                                  ['id' => $item['id'] ?? '', 'cita' => $item['cita'] ?? '', 'anuncio' => $item['anuncio'] ?? null]);
            wabot_imagenes_contar($conv, $item['media'] ?? null);
            if (trim((string)($item['u'] ?? '')) !== '') $usables[] = $item['u'];
            if (!empty($item['n']) && empty($conv['nombre_confirmado'])) $conv['nombre'] = $item['n'];
        }
        $conv['ultimo_cliente_ts'] = time();
        wabot_logo_sincronizar($conv);
        if (function_exists('wabot_datos_demo_tardios')) {
            try { wabot_datos_demo_tardios($conv, $cfg); if (function_exists('wabot_datos_demo_en_silencio')) wabot_datos_demo_en_silencio($conv, $cfg); }
            catch (Throwable $err) { wabot_log('error', ['donde' => 'datos_demo_tarde', 'msg' => mb_substr($err->getMessage(), 0, 200)]); }
        }
        if ($usables) wabot_oferta_diseno_reabrir($conv, implode("\n", $usables));
        $activo = !empty($cfg['activo']) && empty($conv['bot_off']) && empty($conv['control_manual']) && time() >= (int)$conv['pausado_hasta'];
        /* 10-dic: Pablo escribiendo posterga, como en el camino principal; si no, lo que estaba en
         * espera va con este turno. Con el bot apagado en el chat (contestó Pablo) ya no espera nada. */
        $pablo = $activo ? wabot_pablo_ocupa($clave, $conv) : '';
        $deMediaR = false;
        $ultimoIdR = '';
        foreach ($tanda as $item) {
            if (!empty($item['media'])) $deMediaR = true;
            if ((string)($item['id'] ?? '') !== '') $ultimoIdR = (string)$item['id'];
        }
        if ($pablo === 'escribiendo' && ($usables || wabot_solo_bienvenida($cfg) || !empty($conv['bot_postergado']))) {
            wabot_turno_postergar($conv, $clave, $usables, $deMediaR, $ultimoIdR);
            wabot_conv_save($conv);
            wabot_log('bot_posterga', ['tel' => $de, 'canal' => $canal, 'mensajes' => count($tanda), 'rescate' => 1]);
            continue;
        }
        if (!$activo && !empty($conv['bot_postergado'])) wabot_turno_postergado_quitar($conv, $clave);
        if ($activo && $pablo === '') {
            $enEspera = wabot_turno_postergado_tomar($conv, $clave);
            if ($enEspera && time() - (int)($enEspera['desde'] ?? 0) <= WABOT_POSTERGADO_MAX_SEG) {
                $usables = array_merge(array_map('strval', (array)($enEspera['usables'] ?? [])), $usables);
            }
        }
        if ($activo && !$usables && wabot_solo_bienvenida($cfg)) $usables = [''];
        if ($activo && !$usables && wabot_prediseno_material_sin_texto($conv, $cfg)) $activo = false;
        if ($activo && !$usables && !empty($cfg['postprecio_activo']) && !empty($conv['precio_dado'])) {
            wabot_postprecio_derivar($conv, 'Archivo o audio sin contenido interpretable');
        }
        if (!$activo || !$usables) {
            wabot_conv_save($conv);
            continue;
        }
        // 10-dic: con «Frenar» o su eco en camino, tampoco contesta el rescate: queda para Pablo.
        if ($pablo !== '') {
            if (!empty($conv['bot_postergado'])) wabot_turno_postergado_quitar($conv, $clave);
            wabot_turno_ceder($conv, $clave, $pablo);
            wabot_conv_save($conv);
            wabot_log('bot_cede', ['tel' => $de, 'canal' => $canal, 'motivo' => $pablo, 'enviados' => 0, 'rescate' => 1]);
            continue;
        }
        // Mismo pipeline que el camino principal: este rescate de la cola aplicaba
        // un solo filtro de los cuatro, así que un mensaje rescatado salía sin la
        // aclaración de que la demo es gratis y sin anti-repetición.
        $convAntes = $conv;
        wabot_turno_estado_poner($clave, 'pensando');
        $respuestas = wabot_salida_preparar(wabot_responder(implode("\n", $usables), $conv, $cfg), $conv, $cfg);
        $enviadosR = [];
        $faltaronR = [];
        $cedioR = '';
        foreach ($respuestas as $i => $mensaje) {
            $crudo = (string)$mensaje;
            $mensaje = wabot_personalizar($mensaje, $conv);
            wabot_escribiendo($conv, $id);
            wabot_turno_estado_poner($clave, 'enviando', ['proximo' => wabot_respuesta_texto_transcript((string)$mensaje), 'n' => $i + 1, 'de' => count($respuestas), 'sale_ts' => time()]);
            if ($cedioR === '') $cedioR = wabot_pablo_ocupa($clave, $conv);
            if ($cedioR === '' && !wabot_cola_tiene($clave) && wabot_respuesta_enviar($conv, $mensaje)) $enviadosR[] = $mensaje; else $faltaronR[] = $crudo;
        }
        // 10-dic: Pablo empezó a escribir antes de que saliera nada: todo queda en espera (como el camino principal).
        if ($cedioR === 'escribiendo' && !$enviadosR) {
            $conv = $convAntes;
            wabot_turno_postergar($conv, $clave, $usables, $deMediaR, $ultimoIdR);
            wabot_conv_save($conv);
            wabot_log('bot_posterga', ['tel' => $de, 'canal' => $canal, 'mensajes' => count($tanda), 'rescate' => 1, 'pensado' => 1]);
            continue;
        }
        if ($faltaronR && function_exists('wabot_comercial_deshacer_no_enviados')) {
            // 10-dic: lo que no salió porque Pablo tomó la palabra no es un envío fallido.
            wabot_comercial_deshacer_no_enviados($conv, $convAntes, $enviadosR, $faltaronR, $cfg, $cedioR !== '' ? 'descartado' : 'fallo');
        }
        if ($cedioR !== '') {
            if ($cedioR !== 'escribiendo') wabot_turno_ceder($conv, $clave, $cedioR);
            wabot_log('bot_cede', ['tel' => $de, 'canal' => $canal, 'motivo' => $cedioR, 'enviados' => count($enviadosR), 'rescate' => 1]);
        }
        wabot_conv_save($conv);
    } while (wabot_cola_tiene($clave));
}

/**
 * Pablo contestó a mano fuera del panel: desde Instagram o desde el WhatsApp del celular en
 * coexistencia (llega el eco de su mensaje). Una sola función para los dos ecos (10-dic).
 *
 * El eco tiene que esperar el candado de la charla para anotarse, y mientras tanto el turno del bot
 * podía mandar lo que tenía preparado encima de Pablo: la charla de disco todavía no decía nada.
 * Ahora, antes de esperar, deja la marca 'eco' (turno.php) y el turno la ve antes de su próximo
 * mensaje. Con el candado, el eco se anota y Pablo toma el chat; si era un mensaje del bot (mismo
 * texto), no. Devuelve true si quedó anotado como mensaje de Pablo.
 */
function wabot_eco_humano($clave, $canal, $para, $textoEco, $id, $cita, $cfg, $intentos = 60) {
    $marca = new WabotMarcaTemporal(wabot_eco_marcable($canal, $textoEco) ? wabot_pablo_eco_marcar($clave, $textoEco, (string)$id) : '');
    // Se ESPERA hasta un minuto: si Pablo contesta mientras el bot piensa, descartar el eco dejaba
    // al bot sin pausar y contestando encima de él (auditoría 9-sep). Ya se respondió 200 a Meta.
    $lockEco = wabot_lock_tomar_esperando($clave, $intentos, 1000000);
    if (!$lockEco) return false;
    try {
        /* Revisión 10-dic: mientras este eco esperaba, el turno pudo registrar el id de lo que mandó
         * (Instagram manda el eco antes de que termine el envío). Se mira de nuevo con el candado. */
        if ($canal === 'instagram' && (string)$id !== '' && wabot_salida_es_bot((string)$id)) return false;
        $conv = wabot_conv_load($clave);
        // Si el texto es uno que el bot acaba de mandar, el eco es propio (ver wabot_eco_es_propio()).
        if (wabot_eco_es_propio($conv, $textoEco)) {
            if ($canal === 'instagram') wabot_salida_bot_marcar($id);
            return false;
        }
        wabot_conv_identidad_entrante($conv, $clave, (string)$para, $canal);
        wabot_conv_tomar_control($conv);
        wabot_conv_transcript($conv, 'humano', $textoEco, null, ['id' => (string)$id, 'cita' => (string)$cita]);
        // Un precio que le pasó Pablo desde el celular queda como el de la charla (2-nov, comercial.php).
        if ($canal === 'whatsapp' && function_exists('wabot_comercial_cotizacion_de_pablo')) wabot_comercial_cotizacion_de_pablo($conv, $textoEco);
        wabot_conv_save($conv);
        wabot_log('control_humano', ['tel' => $para, 'canal' => $canal]);
        return true;
    } finally {
        wabot_lock_soltar($lockEco);
        $marca->soltar();
    }
}

/**
 * ¿El eco puede frenar al turno en marcha antes de tener el candado? (revisión 10-dic) No el de
 * Instagram sin texto: la imagen de precios que manda el bot llega como «[mensaje]», no coincide con
 * ningún renglón del bot y cortaba su propio turno. Igual se anota después, con el candado.
 */
function wabot_eco_marcable($canal, $textoEco) {
    return !($canal === 'instagram' && trim((string)$textoEco) === '[mensaje]');
}

/** Baja la media por donde corresponda: WhatsApp en dos pasos, Instagram directo. */
function wabot_bajar_media($canal, $media) {
    if (empty($media['ref'])) return null;
    // 10-dic: las pruebas simulan la bajada (un audio que llega, sin ir a Meta).
    if (isset($GLOBALS['WABOT_TEST_BAJAR_MEDIA'])) return call_user_func($GLOBALS['WABOT_TEST_BAJAR_MEDIA'], $canal, $media);
    return $canal === 'instagram'
        ? wabot_ig_media_bajar($media['ref'])
        : wabot_wa_media_bajar($media['ref']);
}

/* ── Instagram: otro formato de payload, mismo bot ──
   WhatsApp manda entry[].changes[].value.messages; Instagram manda
   entry[].messaging[] con la forma de Messenger. Se normaliza acá y de ahí en
   adelante todo el flujo es idéntico: misma cola, mismo candado, mismo motor. */
if (($payload['object'] ?? '') === 'instagram') {
    foreach (($payload['entry'] ?? []) as $entry) {
        foreach (($entry['messaging'] ?? []) as $ev) {
            $de = (string)($ev['sender']['id'] ?? '');
            $id = (string)($ev['message']['mid'] ?? '');
            if (!$de || !$id) continue;

            // Un eco puede ser nuestro bot o Pablo respondiendo desde Instagram.
            // Los mensajes del bot se reconocen por el id registrado al enviarlos;
            // cualquier otro eco pausa el bot y queda como respuesta humana.
            if (!empty($ev['message']['is_echo'])) {
                if (wabot_salida_es_bot($id)) continue;
                $para = (string)($ev['recipient']['id'] ?? '');
                if ($para === '' || in_array($para, wabot_ig_ids_propios(), true)) continue;
                $clave = 'ig' . $para;
                $textoEco = trim((string)($ev['message']['text'] ?? '[mensaje]'));

                // Si todavía no existe conversación con esta persona, este eco no
                // puede ser Pablo respondiendo a mano desde la app: no hay nada
                // que responder todavía. Es la respuesta automática de Instagram
                // al comentario en una publicación ("respuesta a comentarios"),
                // que manda el mensaje ANTES de que el cliente escriba. Tratarla
                // como si fuera Pablo pausaba el bot 24 h desde el minuto cero, y
                // el primer mensaje real del cliente caía en un chat ya pausado
                // — el síntoma que reportó Pablo: todo Instagram nuevo cae en
                // "Te esperan" aunque sea el primer mensaje.
                if (!wabot_conv_existe($clave)) continue;

                // El candado es el mismo que toma el envío: sin esto el eco podía
                // pisar la conversación mientras el bot todavía estaba mandando
                // la tanda de respuestas. La espera, la marca para el turno en
                // marcha (10-dic) y el filtro del eco propio: wabot_eco_humano().
                wabot_eco_humano($clave, 'instagram', $para, $textoEco, $id, (string)($ev['message']['reply_to']['mid'] ?? ''), $cfg);
                continue;
            }
            // Nuestra propia cuenta como emisor: mismo caso.
            if (in_array($de, wabot_ig_ids_propios(), true)) continue;

            wabot_procesar_entrante([
                'canal'            => 'instagram',
                'conversation_key' => 'ig' . $de,
                'channel_user_id'  => $de,
                'id'               => $id,
                // Respuesta a un mensaje puntual: Instagram manda el mid del citado.
                'cita'             => (string)($ev['message']['reply_to']['mid'] ?? ''),
                'texto'            => trim((string)($ev['message']['text'] ?? '')),
                'nombre'           => '',
                'media'            => wabot_ig_adjunto($ev['message']['attachments'] ?? []),
            ], $cfg);
        }
    }
    exit;
}

foreach (($payload['entry'] ?? []) as $entry) {
    /* `entry.id` es el id de la cuenta de WhatsApp Business (WABA), que la API
     * de conversiones exige en cada evento (1-nov). Se anota al pasar, así
     * nadie tiene que buscarlo en Meta: ver wabot_waba_id(). */
    if (($payload['object'] ?? '') === 'whatsapp_business_account') wabot_waba_id_guardar((string)($entry['id'] ?? ''));
    foreach (($entry['changes'] ?? []) as $cambio) {
        $campo = $cambio['field'] ?? '';
        $valor = $cambio['value'] ?? [];

        /* ── Coexistencia: Pablo contestó desde la app → pausar el bot en ese chat ── */
        if ($campo === 'smb_message_echoes') {
            foreach (($valor['message_echoes'] ?? []) as $eco) {
                $para = $eco['to'] ?? '';
                if (!$para) continue;
                $clave = preg_replace('/[^0-9]/', '', (string)$para);
                if ($clave === '') continue;
                // Un mensaje a un número de Pablo (el aviso del bot, o él mismo
                // escribiéndose) no es una charla con un cliente (1-nov).
                if (wabot_numero_propio($clave, $cfg)) continue;
                $textoEco = (string)($eco['text']['body'] ?? '[mensaje]');

                // Mismo guard que en Instagram: el eco de un mensaje que mandó el
                // bot no puede pausar al bot. Ver wabot_eco_es_propio(). Y misma
                // espera: la respuesta de Pablo desde el celular no se descarta
                // porque el bot tenga el candado (auditoría 9-sep). Mientras
                // espera, el turno del bot en marcha ya no manda lo que tenía
                // preparado (10-dic, wabot_eco_humano).
                wabot_eco_humano($clave, 'whatsapp', (string)$para, $textoEco, (string)($eco['id'] ?? ''), (string)($eco['context']['id'] ?? ''), $cfg);
            }
            continue;
        }

        if ($campo !== 'messages') continue;
        if (!empty($valor['statuses'])) {
            // Meta acepta el envío en el momento (200 + message id) y recién acá,
            // asíncrono, avisa si en verdad nunca llegó — por ejemplo, la ventana
            // de 24hs se cerró un segundo después de nuestro chequeo. Antes esto
            // se descartaba entero y el fallo quedaba invisible para Pablo.
            foreach ($valor['statuses'] as $st) {
                $estadoMeta = (string)($st['status'] ?? '');
                /* Enviado / entregado / leído (4-nov): las tildes del panel. Va a un
                 * archivo aparte por charla, sin tocar ni esperar el candado de la
                 * conversación (ver wabot_wa_estado_guardar). Solo si la charla
                 * existe con esa clave: el aviso a Pablo no se anota, y no se busca
                 * con wabot_conv_resolver(), que recorre todas las charlas, porque
                 * cada mensaje que sale trae hasta tres de estos. */
                if (wabot_wa_estado_nivel($estadoMeta) > 0) {
                    $claveEstado = preg_replace('/[^0-9]/', '', (string)($st['recipient_id'] ?? ''));
                    if ($claveEstado !== '' && !wabot_numero_propio($claveEstado, $cfg) && is_file(wabot_conv_path($claveEstado))) {
                        wabot_wa_estado_guardar($claveEstado, (string)($st['id'] ?? ''), $estadoMeta, (int)($st['timestamp'] ?? 0));
                    }
                    continue;
                }
                if ($estadoMeta !== 'failed') continue;
                $clave = preg_replace('/[^0-9]/', '', (string)($st['recipient_id'] ?? ''));
                if ($clave === '') continue;
                $err = $st['errors'][0] ?? [];
                $motivo = trim((string)($err['title'] ?? '')) ?: (trim((string)($err['message'] ?? '')) ?: 'motivo desconocido');
                wabot_log('error', ['donde' => 'whatsapp_status_failed', 'tel' => $clave,
                    'wamid' => $st['id'] ?? '', 'codigo' => $err['code'] ?? null, 'motivo' => $motivo]);
                /* El aviso a Pablo que Meta aceptó y después no entregó (1-nov):
                 * queda como fallido en la tarjeta de Estado y no se le marca a
                 * ninguna charla. Con la ventana vencida (131047) se cierra,
                 * así el próximo aviso prueba la plantilla. */
                if (wabot_numero_propio($clave, $cfg)) {
                    $estadoAviso = wabot_aviso_estado();
                    $estadoAviso['ultimo_aviso_ok'] = false;
                    $estadoAviso['ultimo_aviso_via'] = 'rechazado: ' . mb_substr($motivo, 0, 60);
                    if ((int)($err['code'] ?? 0) === 131047) $estadoAviso['entrante_ts'] = 0;
                    wabot_aviso_estado_guardar($estadoAviso);
                    continue;
                }
                /* Meta manda el recipient_id con el 549 adelante, y la charla
                 * puede estar guardada como el cliente escribió su número en el
                 * formulario (2944814198). Sin resolver, el aviso caía en una
                 * conversación fantasma —una más, con el número al revés— y en
                 * el chat de verdad no aparecía nada: fue lo que pasó el 21-sep
                 * con Pescadería Las Grutas, donde la demo figuraba enviada. */
                $claveReal = wabot_conv_resolver($clave);
                if ($claveReal === null) continue;   // sin charla no hay dónde avisar; queda en el log
                $conv = wabot_conv_load($claveReal);
                wabot_entrega_fallida_marcar($conv, $motivo);
                wabot_conv_save($conv);
                wabot_aviso_pago_no_entregado($conv, $claveReal, (string)($st['id'] ?? ''), $motivo);
            }
            continue;
        }

        // Meta manda el nombre del perfil de WhatsApp junto a los mensajes:
        // es el único nombre del cliente que tenemos, y va al boceto.
        $nombresPerfil = [];
        foreach (($valor['contacts'] ?? []) as $ct) {
            $wa = preg_replace('/[^0-9]/', '', (string)($ct['wa_id'] ?? ''));
            $nm = trim((string)($ct['profile']['name'] ?? ''));
            if ($wa !== '' && $nm !== '') $nombresPerfil[$wa] = $nm;
        }

        foreach (($valor['messages'] ?? []) as $msg) {
            $de = (string)($msg['from'] ?? '');
            $id = (string)($msg['id'] ?? '');
            if (!$de || !$id) continue;

            $clave = preg_replace('/[^0-9]/', '', $de);
            $tipo  = $msg['type'] ?? '';
            /* Pablo escribiéndole al bot desde su celular (1-nov): no es un
             * cliente, así que no abre charla ni se le contesta. Lo único que
             * hace es abrir la ventana de 24 h en la que Meta deja mandarle los
             * avisos como texto libre (push.php). */
            if (wabot_numero_propio($clave, $cfg)) {
                wabot_aviso_entrante_registrar($clave, $tipo === 'text' ? (string)($msg['text']['body'] ?? '') : '[' . $tipo . ']');
                continue;
            }
            // Un evento del sistema no es el cliente escribiendo: nada que contestar.
            if (wabot_wa_tipo_ignorado($tipo)) {
                wabot_log('tipo_ignorado', ['tel' => $clave, 'tipo' => $tipo]);
                continue;
            }

            wabot_procesar_entrante([
                'canal'            => 'whatsapp',
                'conversation_key' => $clave,
                'channel_user_id'  => $de,
                'id'               => $id,
                // "Responder" sobre un mensaje: WhatsApp manda el wamid del citado.
                // Una reacción también dice a qué mensaje va (9-oct): un 👍 a
                // "¿querés la demo?" se lee junto con esa pregunta.
                'cita'             => (string)($msg['context']['id'] ?? ($msg['reaction']['message_id'] ?? '')),
                'texto'            => $tipo === 'text' ? trim((string)($msg['text']['body'] ?? '')) : '',
                'nombre'           => $nombresPerfil[$clave] ?? '',
                'media'            => wabot_wa_adjunto($msg, $tipo),
                'referral'         => wabot_wa_referral($msg),
            ], $cfg);
        }
    }
}

/**
 * 10-dic: Meta aceptó una plantilla de pago y después avisó que no la entregó. El plazo del cobro
 * sigue corriendo como si el cliente la hubiera recibido (a la semana, «mañana se da de baja» y a
 * Pablo «dar de baja»): se le avisa a Pablo por el canal de cobros, una vez por mensaje.
 */
function wabot_aviso_pago_no_entregado($conv, $clave, $wamid, $motivo, $avisar = null) {
    static $dePago = ['renovacion_por_fuera', 'aviso_pago_48h', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'recordatorio_pago_previo',
                      'recordatorio_pago_pendiente', 'aviso_baja_manana', 'suscripcion_cancelada', 'servicio_dado_de_baja', 'pago_recibido'];
    if ($wamid === '') return false;
    $avisar = $avisar ?? (function_exists('wabot_aviso_cobro_pablo') ? 'wabot_aviso_cobro_pablo' : null);
    if (!$avisar) return false;
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $fila) {
        if ((string)($fila['id'] ?? '') !== $wamid) continue;
        $plantilla = (string)($fila['plantilla'] ?? '');
        if (!in_array($plantilla, $dePago, true)) return false;
        try {
            return (bool)$avisar('⚠️ WhatsApp no le entregó un aviso de pago', [
                'Plantilla: ' . $plantilla . '. Motivo: ' . mb_substr((string)$motivo, 0, 120) . '.',
                'El plazo del cobro sigue corriendo como si lo hubiera recibido: escribile o llamalo vos.',
            ], $clave);
        } catch (Throwable $e) {
            wabot_log('error', ['donde' => 'aviso_pago_no_entregado', 'msg' => mb_substr($e->getMessage(), 0, 200)]);
            return false;
        }
    }
    return false;
}
