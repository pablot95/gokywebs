<?php
/**
 * wabot/datos-demo.php — los datos de la demo se piden por el chat (Pablo, 9-nov-2026).
 *
 * «No se envía más el link del formulario. El bot en lugar de dar form, pide los
 * datos … y el bot arma el prospecto, obvio.»
 *
 * Cómo encaja en lo que ya había:
 *  - El pedido reemplaza al link de /form/ en el mismo lugar: wabot_oferta_diseno_form_texto()
 *    (engine.php), que usan el flujo comercial (accion `formulario`), el borde viejo
 *    (redactor.php, postprecio.php) y el botón «form» del panel. El texto es el de Pablo
 *    (`datos_demo_pedido`) con la lista de lo que pedía el formulario (`datos_demo_lista`).
 *  - La charla queda en el mismo estado que con el link mandado (`link_form_enviado`,
 *    `form_link_mandado_ts`, estado `formulario`): el embudo («Aceptaron la demo»), la
 *    columna del panel y las reglas de después del link siguen iguales. La marca propia
 *    es `datos_pedidos_ts`, que pone wabot_conv_transcript() al anotar el mensaje (también
 *    si lo manda Pablo desde el panel).
 *  - Lo que el cliente contesta lo lee GPT con un JSON estricto (wabot_datos_demo_extraer):
 *    ¿son los datos o es otra cosa?, y cada campo del formulario por separado. Con los datos
 *    se completa la charla igual que wabot_form_lead_procesar() (nombre_negocio, descripcion,
 *    colores, instagram, referencia, incluir) y se crea la MISMA ficha de `propuestas` con
 *    wabot_firestore_lead(): Copiar 10, la demo automática y Presentar no cambian.
 *  - Después, lo mismo que el formulario completo: `form_completado_ts`, el bot se apaga
 *    en el chat (salvo «Bot después de la demo») y la ficha queda para Pablo. La
 *    confirmación sale en el mismo turno, no a los 5 minutos.
 *  - Con los datos leídos NO contesta (10-nov, Pablo: «seguro se toman un tiempo para buscar
 *    la info»): anota lo leído y espera a que el cliente lleve datos_demo_espera_min minutos sin
 *    escribir; recién ahí el cron arma la ficha o le pide lo esencial que falta
 *    (wabot_datos_demo_espera_correr, cada 5 min). Un «listo» o «eso es todo» la arma en el
 *    turno. Con 0 minutos se arma en el mismo turno, como el 9-nov.
 *  - Lo que no son los datos (una duda, un «ok», «después te paso») sigue el camino de
 *    siempre: el flujo comercial contesta lo simple y lo demás lo ve Pablo.
 *  - `datos_por_chat` false (Ajustes → IA) vuelve al link del formulario. Las suites viejas
 *    corren con el link (WABOT_TEST_FORM_LINK en test-lib.php); test-datos-demo.php prueba esto.
 */

/** ¿Pedimos los datos por el chat en vez de mandar el link del formulario? */
function wabot_datos_por_chat($cfg) {
    if (!empty($GLOBALS['WABOT_TEST_FORM_LINK'])) return false;
    if (!is_array($cfg) || !array_key_exists('datos_por_chat', $cfg)) return true;
    return !empty($cfg['datos_por_chat']);
}

/** Minúsculas sin tildes ni puntuación, para comparar textos. */
function wabot_datos_demo_norm($texto) {
    $t = mb_strtolower(trim((string)$texto));
    $t = strtr($t, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']);
    $t = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $t);
    return trim(preg_replace('/\s+/u', ' ', $t));
}

/**
 * Las líneas del pedido: lo mismo que pedía el formulario, en su orden. En
 * Instagram se suma el WhatsApp: del IGSID no sale ningún teléfono y sin él la
 * demo no tiene a dónde ir (lo mismo que exigía wabot_cerrar_o_pedir_whatsapp).
 */
function wabot_datos_demo_lista($conv, $cfg) {
    $lista = (array)($cfg['datos_demo_lista'] ?? []);
    if (wabot_canal($conv) === 'instagram') $lista = array_merge($lista, (array)($cfg['datos_demo_lista_instagram'] ?? []));
    /* 2-dic (Pablo: «No repetir lo que ya dio»): lo que la charla ya sabe no se vuelve a pedir. */
    $sabe = wabot_datos_demo_sabido($conv);
    $out = [];
    foreach ($lista as $l) {
        $l = trim(ltrim(trim((string)$l), "-–• "));
        if ($l === '') continue;
        $n = wabot_datos_demo_norm($l);
        if ($sabe['nombre'] && preg_match('/\bnombre\b/u', $n) && !preg_match('/\bwhatsapp\b/u', $n)) continue;
        if ($sabe['rubro'] && preg_match('/\b(que ofreces|ofreces|productos o servicios|a que te dedicas|rubro)\b/u', $n)) continue;
        if ($sabe['instagram'] && preg_match('/\binstagram\b/u', $n) && !preg_match('/\bwhatsapp\b/u', $n)) continue;
        $out[] = $l;
    }
    return $out;
}

/**
 * Lo que la charla ya sabe antes de pedir los datos: el nombre del negocio, qué ofrece (la
 * descripción o la ficha del precio) y su Instagram. Lo usan el pedido (para no volver a pedirlo)
 * y wabot_datos_demo_faltan.
 */
function wabot_datos_demo_sabido($conv) {
    $nombre = trim((string)($conv['nombre_negocio'] ?? ''));
    if ($nombre === '' && !empty($conv['brief']['marca'])) $nombre = trim((string)$conv['brief']['marca']);
    $f = function_exists('wabot_ficha') ? wabot_ficha($conv) : [];
    $descripcion = trim((string)($conv['descripcion'] ?? ''));
    $rubro = ($descripcion !== '' && !(function_exists('wabot_descripcion_generica') && wabot_descripcion_generica($descripcion)))
        || trim((string)($f['que_vende'] ?? '')) !== '' || trim((string)($f['rubro'] ?? '')) !== ''
        || wabot_datos_demo_respuesta_rubro($conv) !== '';
    return ['nombre' => $nombre !== '', 'rubro' => $rubro, 'instagram' => wabot_datos_demo_instagram_charla($conv) !== ''];
}

/**
 * Lo que contestó el cliente a «a qué te dedicás» (la bienvenida o la pregunta del precio), si dice
 * algo concreto. 12-dic (Ale, 5493548507641): contestó «Tengo un bar conedor», la ficha del precio
 * quedó sin rubro y el pedido de datos y su recordatorio le preguntaron «qué ofrecés». Solo esa
 * respuesta: un «Ok, ahí te paso» suelto de más adelante no es un rubro.
 */
function wabot_datos_demo_respuesta_rubro($conv) {
    if (!function_exists('wabot_descripcion_desde_contexto')) return '';
    $preguntamos = false;
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        $q = (string)($fila['q'] ?? '');
        $t = trim((string)($fila['t'] ?? ''));
        if ($q === 'bot' || $q === 'humano') {
            $preguntamos = (bool)preg_match('/\b(a que te dedicas|que vendes|para que necesitarias una web)\b/u', wabot_datos_demo_norm($t));
            continue;
        }
        if ($q !== 'cliente' || !$preguntamos) continue;
        $desc = wabot_descripcion_desde_contexto(['transcript' => [$fila]]);
        if ($desc !== '') return $desc;
    }
    return '';
}

/**
 * El mensaje que va en lugar del link del formulario. Vacío si ya tenemos los
 * datos (formulario completo o ficha creada: al que ya los dio nunca se le
 * vuelven a pedir) o si la charla no tiene canal.
 */
function wabot_datos_demo_texto($conv, $cfg) {
    if ((int)($conv['form_completado_ts'] ?? 0) > 0 || !empty($conv['lead_creado'])) return '';
    if (wabot_channel_user_id($conv) === '') return '';
    $intro = trim((string)($cfg['datos_demo_pedido'] ?? ''));
    if ($intro === '') return '';
    $lineas = wabot_datos_demo_lista($conv, $cfg);
    // Ya sabe todo lo de la lista (2-dic): nada que pedir, solo lo opcional y un «listo».
    if (!$lineas) {
        $sabido = trim((string)($cfg['datos_demo_pedido_sabido'] ?? ''));
        if ($sabido !== '') return trim(function_exists('wabot_personalizar') ? wabot_personalizar($sabido, $conv) : $sabido);
    }
    $lista = implode("\n", array_map(function ($l) { return '- ' . $l; }, $lineas));
    $texto = strpos($intro, '{lista}') !== false ? str_replace('{lista}', $lista, $intro) : rtrim($intro) . "\n" . $lista;
    return trim(function_exists('wabot_personalizar') ? wabot_personalizar($texto, $conv) : $texto);
}

/**
 * ¿Este texto es el pedido de datos? Se reconoce por la primera línea del
 * texto configurado (y por la de fábrica, por si Pablo lo editó en Ajustes):
 * así el panel y el embudo lo cuentan igual si lo mandó el bot o Pablo a mano.
 */
function wabot_texto_pide_datos_demo($texto, $cfg = null) {
    $t = wabot_datos_demo_norm($texto);
    if ($t === '') return false;
    $candidatos = [];
    $def = function_exists('wabot_textos_default') ? wabot_textos_default() : [];
    // El pedido de siempre y el de «ya sé todo» (2-dic), el configurado y el de fábrica.
    $intros = [(string)($cfg['datos_demo_pedido'] ?? ''), (string)($def['datos_demo_pedido'] ?? ''),
               (string)($cfg['datos_demo_pedido_sabido'] ?? ''), (string)($def['datos_demo_pedido_sabido'] ?? '')];
    foreach ($intros as $intro) {
        $primera = trim((string)(explode("\n", str_replace('{lista}', '', $intro))[0] ?? ''));
        $n = wabot_datos_demo_norm($primera);
        // Con la mitad de la primera línea alcanza: una coma o un punto cambiados no lo esconden.
        if ($n !== '') $candidatos[] = mb_substr($n, 0, max(24, (int)floor(mb_strlen($n) * 0.6)));
    }
    foreach (array_unique($candidatos) as $c) {
        if ($c !== '' && mb_strpos($t, $c) !== false) return true;
    }
    return false;
}

/** ¿Le pedimos los datos y todavía no los mandó? */
function wabot_datos_demo_pendiente($conv) {
    return (int)($conv['datos_pedidos_ts'] ?? 0) > 0
        && (int)($conv['form_completado_ts'] ?? 0) <= 0
        && empty($conv['lead_creado']);
}

/**
 * Todo lo que escribió el cliente desde que se le pidieron los datos, en orden.
 * Lo que manda de a varios mensajes («Pelu Mari», «hago cortes y color», «negro
 * y dorado») se lee junto. La descripción automática de una foto no es un dato
 * suyo y se saltea; el epígrafe de la foto y la transcripción de un audio sí.
 */
function wabot_datos_demo_texto_cliente($conv, $desdeFila = null) {
    $t = (array)($conv['transcript'] ?? []);
    $desde = (int)($conv['datos_pedidos_ts'] ?? 0);
    // Desde el renglón del pedido (por si varios mensajes comparten el segundo).
    $inicio = 0;
    if ($desdeFila !== null) {
        $inicio = max(0, (int)$desdeFila);   // lo que mandó después de armada la ficha (wabot_datos_demo_tardios); 0 = todo lo que hay desde el pedido
    } else {
        foreach ($t as $i => $fila) {
            // El pedido de esta sesión: uno de una charla anterior (antes del reinicio de los 7 días) no cuenta.
            if ((int)($fila['ts'] ?? 0) < $desde - 5) continue;
            if (in_array(($fila['q'] ?? ''), ['bot', 'humano'], true) && wabot_texto_pide_datos_demo((string)($fila['t'] ?? ''))) { $inicio = $i + 1; break; }
        }
    }
    $partes = [];
    foreach ($t as $i => $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        if ($inicio > 0 ? $i < $inicio : (int)($fila['ts'] ?? 0) < $desde) continue;
        $texto = trim((string)($fila['t'] ?? ''));
        if ($texto === '') continue;
        if (preg_match('/^\[(foto|imagen|documento|video|sticker)\]\s*/iu', $texto)) {
            $texto = trim((string)preg_replace('/^\[(foto|imagen|documento|video|sticker)\]\s*/iu', '', $texto));
            // «epígrafe\n(descripción)»: queda el epígrafe. Sin epígrafe es solo la descripción: afuera.
            if (strpos($texto, "\n(") === false) continue;
            $texto = trim((string)substr($texto, 0, strpos($texto, "\n(")));
        } elseif (preg_match('/^\[[a-záéíóú]+\]$/iu', $texto)) {
            continue;   // «[audio]», «[documento]»: nada que leer
        } else {
            $texto = trim((string)preg_replace('/^\[audio\]\s*/iu', '', $texto));
        }
        if ($texto !== '') $partes[] = $texto;
    }
    return trim(implode("\n", $partes));
}

/**
 * Lo que se ve en las fotos y archivos que mandó desde el pedido (la descripción automática).
 * No es texto suyo, pero el nombre en su logo o los servicios escritos en su flyer son sus
 * datos: el 11-nov un carpintero mandó 7 fotos y una imagen con el logo y los servicios, sin
 * escribir el nombre, y la ficha no se armó.
 */
function wabot_datos_demo_fotos_texto($conv) {
    $t = (array)($conv['transcript'] ?? []);
    $desde = (int)($conv['datos_pedidos_ts'] ?? 0);
    $inicio = 0;
    foreach ($t as $i => $fila) {
        if ((int)($fila['ts'] ?? 0) < $desde - 5) continue;
        if (in_array(($fila['q'] ?? ''), ['bot', 'humano'], true) && wabot_texto_pide_datos_demo((string)($fila['t'] ?? ''))) { $inicio = $i + 1; break; }
    }
    $partes = [];
    foreach ($t as $i => $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        if ($inicio > 0 ? $i < $inicio : (int)($fila['ts'] ?? 0) < $desde) continue;
        $texto = trim((string)($fila['t'] ?? ''));
        if (!preg_match('/^\[(foto|imagen|documento)\]\s*/iu', $texto)) continue;
        $texto = trim((string)preg_replace('/^\[(foto|imagen|documento)\]\s*/iu', '', $texto));
        // «epígrafe\n(descripción)»: el epígrafe ya lo lee wabot_datos_demo_texto_cliente; acá va la descripción.
        if (preg_match('/\n\((.*)\)\s*$/su', $texto, $m)) $texto = trim($m[1]);
        $texto = trim((string)preg_replace('/\s*\[adjunto:[^\]]*\]\s*$/u', '', $texto));
        if (mb_strlen($texto) < 12) continue;   // «Mandó» solo: nada que leer
        $partes[] = '- ' . $texto;
    }
    return mb_substr(implode("\n", $partes), 0, 3000);
}

/** El esquema estricto con el que GPT devuelve los datos: uno por campo del formulario. */
function wabot_datos_demo_esquema() {
    $s = function ($d) { return ['type' => 'string', 'description' => $d]; };
    return ['type' => 'json_schema', 'name' => 'datos_demo_v1', 'strict' => true, 'schema' => [
        'type' => 'object', 'additionalProperties' => false,
        'required' => ['es_datos', 'pide_ejemplo', 'nombre_negocio', 'resumen', 'instagram', 'colores', 'referencia', 'incluir', 'whatsapp'],
        'properties' => [
            'es_datos'       => ['type' => 'boolean', 'description' => 'true si el cliente está pasando al menos uno de los datos pedidos para la demo (nombre del negocio, qué ofrece, Instagram, colores, referencia, qué incluir, WhatsApp). false si es una pregunta, un acuse (ok, dale, gracias), una postergación (después te paso, mañana te mando) o cualquier otra cosa.'],
            'pide_ejemplo'   => ['type' => 'boolean', 'description' => 'true si pide que armemos la demo con contenido o datos de ejemplo en vez de los suyos ("armala con otros datos", "poné cualquier cosa, es para ver cómo queda", "todavía no tengo nombre, inventá uno"). Una postergación ("después te paso") es false.'],
            'nombre_negocio' => $s('El nombre comercial o la marca, corto: es también el enlace de su demo (gokywebs.com/demo/<nombre>/). Solo la marca, como la escribió o como se lee en su logo, flyer o cartel: sin "mi negocio se llama", sin el rubro de más, sin "by" + la dueña, sin S.A./SRL, sin la ciudad. Ej.: "Primadonna Estética by Cintia Gómez" → "Primadonna Estética"; "este Iglesia Evangélica Visión Celestial Argentina" → "Visión Celestial"; "Jorge Martínez coach ontológico profesional" → "Jorge Martínez Coach"; "tiene un consultorio odontológico en Almagro" no es un nombre → vacío. Vacío si no lo dijo.'),
            'resumen'        => $s('Qué ofrece: productos o servicios, rubro, zona, a quién le vende. Con sus palabras, corregidas solo en ortografía. Vacío si no lo dijo.'),
            'instagram'      => $s('El usuario de Instagram sin @ ni link (de "@pelumari" o "instagram.com/pelumari" queda "pelumari"). Vacío si no lo dio.'),
            'colores'        => $s('Los colores de la marca como los dijo ("negro y dorado", "#2563EB y blanco"). Vacío si no los dijo o dijo que los elijamos nosotros.'),
            'referencia'     => $s('La web o el estilo que le gusta como referencia (link o nombre). Vacío si no dio ninguna o dijo que no tiene.'),
            'incluir'        => $s('Lo que quiere sí o sí en la web (galería, mapa, horarios, turnos…). Vacío si no pidió nada.'),
            'whatsapp'       => $s('El número de WhatsApp que dio para que le mandemos la demo, con los dígitos tal cual. Vacío si no dio ninguno.'),
        ],
    ]];
}

/** Las instrucciones de la extracción. Fijas: con la misma clave de caché, OpenAI las cobra como caché. */
function wabot_datos_demo_instrucciones() {
    return "Sos el asistente de Gokywebs, una agencia argentina que hace páginas web. Le pedimos a un cliente por WhatsApp los datos para armarle la demo gratis de su web: nombre del negocio o marca, qué ofrece, Instagram, colores de la marca, una web de referencia, qué quiere incluir sí o sí, logo y fotos (y, si la charla es por Instagram, su número de WhatsApp).\n"
        . "Te paso lo que ya sabemos de la charla y lo que escribió desde que se lo pedimos. Devolvé el JSON del esquema:\n"
        . "- es_datos: true solo si está pasando al menos uno de esos datos. Una pregunta, un acuse (\"ok\", \"dale\", \"gracias\"), una postergación (\"después te paso\", \"mañana te mando los datos\") o un comentario que no aporta datos es false.\n"
        . "- Cada campo con lo que dijo, sin inventar ni completar con lo que ya sabíamos: lo que no dijo en estos mensajes va vacío. No deduzcas el nombre del negocio del rubro.\n"
        . "- nombre_negocio: con ese nombre armamos el enlace de su demo (gokywebs.com/demo/<nombre>/), así que tiene que ser corto y quedar bien como dirección (2 o 3 palabras, rara vez más): solo la marca, sin lo que hace, el rubro de más, la dueña, la ciudad ni la sociedad. Una descripción de lo que hace (\"tiene un consultorio…\", \"vendo libros\") no es un nombre: va vacío.\n"
        . "- resumen: lo que ofrece con sus palabras; podés juntar varios mensajes en un párrafo. Sin colores, Instagram, referencia ni pedidos de funciones: esos van en su campo.\n"
        . "- Si dice que los colores los elijamos nosotros o que no tiene, colores vacío. Si dice que no tiene Instagram o referencia, vacío.\n"
        . "- LO QUE SE VE EN SUS FOTOS lo describimos nosotros: tomá de ahí el nombre del negocio solo si se lee en SU logo, flyer o cartel, y qué ofrece si está escrito en una imagen suya con sus servicios o productos. Una captura de otra web o de otra cuenta es una referencia, no su nombre. Si su logo o flyer trae el nombre o los servicios, es_datos es true.\n"
        . "- Si cambia de negocio a mitad (\"mejor hacé la de este otro que ya está funcionando\"), todos los campos son del último: no mezcles el nombre de uno con el Instagram o el rubro del otro. Si del último solo pasó el Instagram, el nombre puede salir de ese usuario (\"@reinonatural21\" → \"Reino Natural\").\n"
        . "- pide_ejemplo: true si pide que la demo se arme con contenido de ejemplo o inventado en vez de sus datos.\n"
        . "- Si nos deja elegir a nosotros (\"elijan ustedes\", \"como quieran\") o nos manda a su Instagram o su web (\"en el ig está todo\"), es_datos es true; si el Instagram ya lo pasó en la charla, va en instagram.";
}

/** Lo que ya sabemos, para que el extractor no lo pida de nuevo ni lo invente. */
function wabot_datos_demo_contexto_conocido($conv) {
    $f = function_exists('wabot_ficha') ? wabot_ficha($conv) : [];
    $lineas = [];
    $negocio = trim((string)($conv['nombre_negocio'] ?? ''));
    if ($negocio !== '') $lineas[] = 'Nombre del negocio que ya dijo: ' . $negocio;
    $rubro = trim((string)($f['que_vende'] ?? '')) ?: trim((string)($f['rubro'] ?? ''));
    if ($rubro !== '') $lineas[] = 'A qué se dedica, según la charla: ' . $rubro;
    $ig = wabot_datos_demo_instagram_charla($conv);
    if ($ig !== '') $lineas[] = 'Instagram que ya pasó en la charla: ' . $ig;
    $canal = wabot_canal($conv) === 'instagram' ? 'Instagram (hace falta su WhatsApp)' : 'WhatsApp (el número ya lo tenemos)';
    $lineas[] = 'Canal: ' . $canal;
    return implode("\n", $lineas);
}

/**
 * GPT lee lo que mandó. Devuelve el JSON del esquema o null si la API no
 * contestó (ahí decide wabot_datos_demo_extraer_reglas).
 */
function wabot_datos_demo_extraer($textoCliente, &$conv, $cfg) {
    if (!function_exists('wabot_openai_llamar')) return null;
    $entrada = "LO QUE YA SABEMOS\n" . wabot_datos_demo_contexto_conocido($conv)
        . "\n\nLO QUE ESCRIBIÓ DESDE QUE LE PEDIMOS LOS DATOS\n" . (trim((string)$textoCliente) !== '' ? mb_substr((string)$textoCliente, 0, 6000) : '(nada escrito)');
    $fotos = wabot_datos_demo_fotos_texto($conv);
    if ($fotos !== '') $entrada .= "\n\nLO QUE SE VE EN SUS FOTOS (descripción nuestra, no texto suyo)\n" . $fotos;
    $esfuerzo = function_exists('wabot_openai_esfuerzo') && wabot_openai_esfuerzo($cfg) === 'none' ? 'none' : 'low';
    $r = wabot_openai_llamar('datos_demo', wabot_datos_demo_instrucciones(), $entrada, wabot_datos_demo_esquema(), $cfg,
        ['usuario' => wabot_conversation_key($conv), 'max_tokens' => 900, 'esfuerzo' => $esfuerzo]);
    if (empty($r['ok']) || !is_array($r['datos'])) {
        wabot_log('datos_demo_extraer_fallo', ['tel' => $conv['tel'] ?? '', 'error' => (string)($r['error'] ?? ''), 'http' => (int)($r['http'] ?? 0)]);
        return null;
    }
    // Las fotos que entraron en esta lectura: el cron no vuelve a pagarla por las mismas (wabot_datos_demo_espera_atender).
    $conv['datos_demo_fotos_leidas'] = $fotos !== '' ? md5($fotos) : '';
    return wabot_datos_demo_aplicar_delega(wabot_datos_demo_normalizar($r['datos']), $textoCliente, $conv);
}

/** El JSON con todos los campos, como strings recortados. */
function wabot_datos_demo_normalizar($d) {
    $out = ['es_datos' => !empty($d['es_datos']), 'pide_ejemplo' => !empty($d['pide_ejemplo'])];
    foreach (['nombre_negocio' => 80, 'resumen' => 2000, 'instagram' => 100, 'colores' => 200, 'referencia' => 300, 'incluir' => 2000, 'whatsapp' => 40] as $k => $max) {
        $v = is_scalar($d[$k] ?? null) ? trim((string)$d[$k]) : '';
        $v = trim((string)preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v));
        $out[$k] = mb_substr($v, 0, $max);
    }
    return $out;
}

/**
 * «Dale aguantame», «esperame un toque», «bancame que busco el logo»: está juntando
 * los datos, no terminó (10-nov, GREY: mandó el logo, escribió «Dale aguantame», el
 * «dale» se leyó como «listo» y la ficha se armó con el nombre solo; el brief
 * completo llegó a los 15 minutos y quedó afuera).
 */
function wabot_datos_demo_pide_tiempo($texto) {
    $t = wabot_datos_demo_norm($texto);
    /* Solo formas que piden tiempo sin duda. «Un toque», «espera» o «banca» sueltos quedaron
     * afuera: aparecen en los datos («negro con un toque de dorado», «La Espera Bar»,
     * «Banca Digital») y hacían que no se leyeran (revisión del 10-nov). */
    return preg_match('/\b(aguant\w*|aguard\w*|esperame|esperen|esperate|bancame|bancate|(dame|deme|esperame|aguantame|bancame) (un|1) (toque|segundo|momento|momentito|ratito|rato|cachito|minuto)|ya vuelvo|ya te (paso|mando|envio)|ahora te (paso|mando|envio|busco)|ahi te (paso|mando|envio)|voy a buscar)\b/u', $t) === 1;
}

/** Un «ok», «dale», «gracias», «después te paso»: no son los datos. */
function wabot_datos_demo_es_acuse_o_posterga($texto) {
    /* Se mira mensaje por mensaje (lo escrito desde el pedido llega junto, un renglón por
     * mensaje): no hay datos si ninguno los trae. Antes se miraba todo junto, y un «te paso»
     * o un «mañana» en cualquier parte escondía los datos de los otros renglones. */
    $lineas = array_values(array_filter(array_map('trim', (array)preg_split('/\R/u', (string)$texto)), 'strlen'));
    if (count($lineas) > 6) return false;   // tantos renglones ya es una lista: se lee
    foreach ($lineas as $linea) {
        if (!wabot_datos_demo_linea_sin_datos($linea)) return false;
    }
    return true;
}

/**
 * «Elijan ustedes», «como quieran», «en el ig encontrarán todo»: no manda los datos porque nos
 * deja elegir a nosotros o nos manda a su Instagram. El 12-nov dos charlas quedaron sin ficha
 * así (juri, ventanas: «¿Pueden elegir ustedes?» + «Bien entonces así»; una librería: «en el ig
 * encontraran todo», con el Instagram pasado antes del pedido): GPT las leía como «no son datos»,
 * el flujo les decía que sí y nadie armaba nada. Devuelve el renglón que lo dice, o ''.
 */
function wabot_datos_demo_delega($texto) {
    foreach ((array)preg_split('/\R/u', (string)$texto) as $linea) {
        $t = wabot_datos_demo_norm($linea);
        if ($t === '' || mb_strlen($t) > 160) continue;
        // Nos deja elegir: «elijan ustedes», «pueden elegir ustedes», «como quieran», «a criterio de ustedes».
        if (preg_match('/\b(elij\w*|eleg\w*|decid\w*)\b.{0,25}\b(ustedes|uds|vos)\b/u', $t)
            || preg_match('/\b(pong\w*|hag\w*|arm\w*)\b.{0,25}\b(ustedes|uds)\b/u', $t)
            || preg_match('/\b(ustedes|uds|vos)\b.{0,12}\b(elij\w*|eleg\w*|decid\w*)\b/u', $t)
            || preg_match('/\bcomo (ustedes )?(quieran|quieras|les parezca|te parezca|vean|veas|gusten|prefieran)\b/u', $t)
            || preg_match('/\b(lo que|a) (ustedes )?(quieran|les parezca|te parezca)\b/u', $t)
            || preg_match('/\ba (su |tu )?(criterio|eleccion|gusto)( de ustedes| del disenador| tuyo| suyo)?$/u', $t)
            || preg_match('/\b(criterio|eleccion|gusto) (de ustedes|del disenador|tuyo|suyo)\b/u', $t)) {
            return trim((string)$linea);
        }
        // Nos manda a su Instagram / Facebook / web: «en el ig encontrarán todo», «sacalo de mi insta».
        $red = '(ig|insta|instagram|face|facebook|fb|perfil|pagina|web|redes|tiktok)';
        if (preg_match('/\b(en|del|de) (el |la |mi |mis |las )?' . $red . '\b.{0,40}\b(todo|esta\w*|encontr\w*|tiene\w*|hay|fij\w*|mir\w*|vean|ver|sac\w*|tom\w*|us\w*|info\w*)\b/u', $t)
            || preg_match('/\b(todo|toda la info\w*|la info\w*|los datos)\b.{0,25}\b(en|del|de) (el |la |mi |mis |las )?' . $red . '\b/u', $t)
            || preg_match('/\b(sac\w*|saq\w*|tom\w*|us\w*|fij\w*|mir\w*)\b.{0,20}\b(de|del|en) (el |la |mi |mis |las )?' . $red . '\b/u', $t)) {
            return trim((string)$linea);
        }
    }
    return '';
}

/**
 * «No hay nombre todavía», «todavía no tengo nombre», «sin nombre por ahora»: el negocio no tiene
 * nombre. El 3-dic (El Ángel Libros: «Los libros son jurídicos… No hay nombre todavía ni
 * Instagram») el bot le volvió a pedir el nombre que acababa de decir que no tiene, y la ficha no
 * se armó. Devuelve el renglón que lo dice, o ''.
 */
function wabot_datos_demo_sin_nombre($texto) {
    foreach ((array)preg_split('/\R|(?<=[.;])\s+/u', (string)$texto) as $linea) {
        $t = wabot_datos_demo_norm($linea);
        if ($t === '' || mb_strlen($t) > 160) continue;
        if (preg_match('/\b(no|todavia no|aun no|tampoco)\b (hay|tengo|tiene|tenemos|tiene|lleva) (un |el |ningun |ningun )?nombre\b/u', $t)
            || preg_match('/\bsin (un )?nombre\b/u', $t)
            || preg_match('/\bnombre\b.{0,25}\b(todavia no|aun no|no (tengo|tiene|tenemos|hay|lo tengo|lo tenemos|defini\w*|decidi\w*|eleg\w*|pens\w*))\b/u', $t)
            || preg_match('/\bnombre\b (no|todavia|aun)\b.{0,12}$/u', $t)
            || preg_match('/\b(no|todavia no|aun no)\b (le )?(puse|pusimos|pense|pensamos|elegi|elegimos|defini|definimos|decidi|decidimos|tengo pensado)\b.{0,12}\bnombre\b/u', $t)
            || preg_match('/\bno se (que nombre|como (llamarlo|llamarla|ponerle))\b/u', $t)) {
            return trim((string)$linea);
        }
    }
    return '';
}

/** El Instagram que pasó en cualquier parte de la charla (antes o después del pedido), o ''. */
function wabot_datos_demo_instagram_charla($conv) {
    $ig = wabot_datos_demo_instagram_usuario((string)($conv['instagram'] ?? ''));
    if ($ig !== '') return $ig;
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        if (preg_match('~instagram\.com/([A-Za-z0-9._]{2,30})~i', (string)($fila['t'] ?? ''), $m)) {
            $ig = wabot_datos_demo_instagram_usuario($m[1]);
            if ($ig !== '') return $ig;
        }
    }
    return '';
}

/**
 * Lo leído (por GPT o por reglas) + «elijan ustedes» / «está todo en mi ig»: cuenta como los
 * datos (la espera y la ficha siguen su camino) aunque no haya escrito ninguno, y sin el
 * nombre se arma igual (wabot_datos_demo_faltan). El Instagram que pasó antes del pedido entra.
 */
function wabot_datos_demo_aplicar_delega(array $d, $textoCliente, $conv) {
    // «No hay nombre todavía» (3-dic): sin nombre se arma igual (wabot_datos_demo_faltan).
    $sinNombre = wabot_datos_demo_sin_nombre($textoCliente);
    if ($sinNombre !== '' && $d['nombre_negocio'] === '') $d['_sin_nombre'] = mb_substr($sinNombre, 0, 200);
    $linea = wabot_datos_demo_delega($textoCliente);
    if ($linea === '') return $d;
    $d['es_datos'] = true;
    $d['_delega'] = mb_substr($linea, 0, 200);
    if ($d['instagram'] === '') $d['instagram'] = wabot_datos_demo_instagram_charla($conv);
    return $d;
}

/** Un renglón que seguro no trae datos: un acuse, un pedido de tiempo, una postergación o una pregunta corta. */
function wabot_datos_demo_linea_sin_datos($linea) {
    if (preg_match('/^(?:(?:ok|dale|bueno) )?(?:ya )?(?:junto|juntamos|preparo|preparamos) (?:todo|los datos) y (?:te|les) (?:lo |los )?(?:mando|paso|envio)(?: gracias)?$/u', wabot_ctx_norm($linea))) return true;
    $t = wabot_datos_demo_norm($linea);
    if ($t === '') return true;
    if (mb_strlen($t) <= 14 && preg_match('/^(ok|oka|okey|dale|si|sip|listo|genial|buenisimo|perfecto|gracias|muchas gracias|joya|bueno|va|ya|ahi va|ahora|ahi te paso|ya te paso)( ' . wabot_datos_demo_acuse_cola() . ')?$/u', $t)) return true;
    /* Con coma, dos puntos o arroba está pasando datos aunque diga «te paso» o «mañana»:
     * «Te paso los datos: Pelu Mari, cortes y color», «Kiosco El Sol, abierto de mañana y
     * tarde», «Pelu Mari, ahora te paso el logo» no se leían nunca (revisión del 10-nov).
     * «Ok, mañana te mando todo»: la coma después del «ok» no cuenta. */
    $sinAcuse = (string)preg_replace('/^\s*(ok|oka|okey|dale|si|sip|listo|genial|buen[ií]simo|perfecto|gracias|bueno|joya)\s*[,.!]+\s*/iu', '', trim((string)$linea));
    if (preg_match('/[,:@]/u', $sinAcuse)) return false;
    // Una pregunta corta la contesta el flujo: no gasta una lectura ni queda sin respuesta durante la espera.
    if (mb_strlen($t) <= 80 && (mb_strpos((string)$linea, '?') !== false || mb_strpos((string)$linea, '¿') !== false)) return true;
    if (mb_strlen($t) <= 40 && wabot_datos_demo_pide_tiempo($t)) return true;
    // 2-dic: «Ahí te hablo aguardame que estoy en el laburo».
    return preg_match('/\b(despues|mas tarde|manana|a la noche|a la tarde|en un rato|cuando pueda|cuando llegue|te paso|te mando|te envio|lo veo|lo hablo|lo consulto'
            . '|te hablo|te escribo|estoy (en el )?(laburo|trabajo)|estoy trabajando|ahora no puedo)\b/u', $t) === 1
        && mb_strlen($t) <= 90;
}

/**
 * La palabra que puede acompañar a un «dale» o un «ok» sin que deje de ser un acuse
 * («dale gracias», «ok perfecto», «listo amigo»). Antes valía cualquier palabra, y un
 * negocio que se llama «Joya Mística» o «Dale Gas» se leía como un «ok».
 */
function wabot_datos_demo_acuse_cola() {
    return '(gracias|genial|dale|listo|perfecto|si|ok|oka|okey|joya|bueno|claro|buenisimo|barbaro|entonces|igual|igualmente|ya|va|eso|todo|amigo|amiga|che|capo|crack|genio|pablo)';
}

/**
 * Sin OpenAI (caída, sin key, proveedor Gemini): reglas. Un texto con cuerpo y sin
 * pregunta se toma como los datos, todo en el resumen; el nombre, si la charla
 * ya lo tenía. Lo demás no se toca y sigue el camino de siempre.
 */
function wabot_datos_demo_extraer_reglas($textoCliente, $conv) {
    $texto = trim((string)$textoCliente);
    $vacio = wabot_datos_demo_normalizar(['es_datos' => false]);
    if ($texto === '' || mb_strpos($texto, '?') !== false || mb_strpos($texto, '¿') !== false) return wabot_datos_demo_aplicar_delega($vacio, $texto, $conv);
    if (wabot_datos_demo_es_acuse_o_posterga($texto)) return wabot_datos_demo_aplicar_delega($vacio, $texto, $conv);
    if (mb_strlen(wabot_datos_demo_norm($texto)) < 25 && substr_count($texto, "\n") < 1) return wabot_datos_demo_aplicar_delega($vacio, $texto, $conv);
    $d = $vacio;
    $d['es_datos'] = true;
    $d['resumen'] = $texto;
    if (preg_match('~(?:instagram\.com/|@)([A-Za-z0-9._]{2,30})~u', $texto, $m)) $d['instagram'] = $m[1];
    $d['_reglas'] = true;
    return wabot_datos_demo_aplicar_delega($d, $texto, $conv);
}

/** El usuario de Instagram de lo que haya escrito: «@pelumari», «instagram.com/pelumari», «pelumari». */
function wabot_datos_demo_instagram_usuario($texto) {
    $t = trim((string)$texto);
    if (preg_match('~instagram\.com/([A-Za-z0-9._]{1,30})~i', $t, $m)) $t = $m[1];
    $t = ltrim($t, '@ ');
    $t = trim((string)preg_replace('/[\s,.;]+$/u', '', $t));
    return preg_match('/^[A-Za-z0-9._]{1,30}$/', $t) && !in_array(strtolower($t), ['p', 'reel', 'reels', 'stories', 'explore', 'no', 'no tengo'], true) ? $t : '';
}

/**
 * El nombre que escribió junto a su Instagram, cuando el extractor no lo tomó. 12-dic (El Taller de
 * Hernán, 5491140412639): a «Nombre de tu negocio o marca» contestó «El taller de Hernán pizzas
 * listas\n@eltallerdehernan» y la ficha quedó «Negocio: (no lo dijo)». Solo si las primeras palabras
 * de una línea suya forman exactamente su usuario de Instagram: el nombre son esas palabras, como las
 * escribió. Si no calza justo, '' (no se adivina).
 */
function wabot_datos_demo_nombre_por_instagram($texto, $usuario = '') {
    $plano = function ($s) { return preg_replace('/[^a-z0-9]+/', '', str_replace(' ', '', wabot_datos_demo_norm((string)$s))); };
    $usuarios = [];
    $u = wabot_datos_demo_instagram_usuario((string)$usuario);
    if ($u !== '') $usuarios[] = $plano($u);
    if (preg_match_all('~(?:instagram\.com/|(?<![\w.])@)([A-Za-z0-9._]{3,30})~i', (string)$texto, $m)) {
        foreach ($m[1] as $h) $usuarios[] = $plano($h);
    }
    $usuarios = array_values(array_unique(array_filter($usuarios, function ($h) { return strlen($h) >= 4; })));
    if (!$usuarios) return '';
    foreach (preg_split('/\R/u', (string)$texto) as $linea) {
        $linea = trim($linea);
        if ($linea === '' || strpos($linea, '?') !== false || preg_match('~@|instagram\.com|https?://~i', $linea)) continue;
        $palabras = preg_split('/\s+/u', $linea);
        $acum = '';
        foreach ($palabras as $i => $p) {
            $acum .= $plano($p);
            if ($i >= 6) break;
            if (in_array($acum, $usuarios, true)) return trim(implode(' ', array_slice($palabras, 0, $i + 1)), " \t,.;:-");
        }
    }
    return '';
}

/** Lo que falta para arrancar: el nombre y qué ofrece (lo mismo que exigía el formulario). */
function wabot_datos_demo_faltan($conv, array $d) {
    // Leído por reglas (sin IA) el texto entero ya quedó como resumen: pedirle «el nombre» que acaba de escribir sería absurdo; lo ve Pablo en la ficha.
    if (!empty($d['_reglas'])) return [];
    $faltan = [];
    $sabe = wabot_datos_demo_sabido($conv);
    // Pidió la demo con contenido de ejemplo (11-nov, Mica: «podrías prepararla con otros datos»)
    // o nos dejó elegir / nos mandó a su Instagram (12-nov): sin su nombre se arma igual.
    // Y si dijo que todavía no tiene nombre (3-dic, El Ángel Libros), tampoco se le vuelve a pedir.
    if ($d['nombre_negocio'] === '' && !$sabe['nombre'] && empty($d['_ejemplo']) && empty($d['_delega']) && empty($d['_sin_nombre'])) $faltan[] = 'el nombre de tu negocio o marca';
    if ($d['resumen'] === '' && !$sabe['rubro']) $faltan[] = 'un resumen de lo que ofrecés';
    return $faltan;
}

/**
 * Los datos ya están: se completa la charla como lo hacía el formulario y se
 * crea la ficha. Devuelve el texto de confirmación.
 */
function wabot_datos_demo_completar(&$conv, array $d, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    $negocio = $d['nombre_negocio'] !== '' && function_exists('wabot_nombre_negocio_limpiar') ? wabot_nombre_negocio_limpiar($d['nombre_negocio']) : $d['nombre_negocio'];
    if ($negocio === '' && trim((string)($conv['nombre_negocio'] ?? '')) === '') {
        $negocio = wabot_datos_demo_nombre_por_instagram(wabot_datos_demo_texto_cliente($conv), (string)$d['instagram'] ?: wabot_datos_demo_instagram_charla($conv));
    }
    if ($negocio !== '') $conv['nombre_negocio'] = $negocio;
    if ($d['resumen'] !== '') {
        $conv['descripcion'] = $d['resumen'];
    } elseif (trim((string)($conv['descripcion'] ?? '')) === '') {
        // No contó qué ofrece en estos mensajes, pero la charla ya lo sabe (la ficha del precio).
        $f = function_exists('wabot_ficha') ? wabot_ficha($conv) : [];
        $desde = trim((string)($f['que_vende'] ?? '')) ?: trim((string)($f['rubro'] ?? '')) ?: wabot_datos_demo_respuesta_rubro($conv);
        if ($desde !== '') $conv['descripcion'] = $desde;
    }
    $ig = wabot_datos_demo_instagram_usuario($d['instagram']);
    if ($ig !== '') $conv['instagram'] = $ig;
    $sacados = null;
    if ($d['colores'] !== '') {
        $conv['colores'] = $d['colores'];
    } elseif (trim((string)($conv['colores'] ?? '')) === '') {
        // No los dijo (Pablo, 12-nov): de su logo, su Instagram o su Facebook; si no hay de dónde, como el formulario sin colores (2-oct).
        $sacados = wabot_datos_demo_colores_sacados($conv);
        if ($sacados) {
            $conv['colores'] = 'Sacados de su ' . $sacados['origen'] . ' (no los eligió): ' . $sacados['texto'];
            $conv['colores_hex'] = $sacados['hex'];
        } else {
            $conv['colores'] = 'A elección del diseñador';
        }
    }
    if ($d['referencia'] !== '' && (!function_exists('wabot_referencia_utilizable') || wabot_referencia_utilizable($d['referencia']))) {
        $conv['referencia'] = $d['referencia'];
    }
    $conv['referencia_preguntada'] = true;   // ya se la pedimos en la lista: el chat no la vuelve a pedir
    if ($d['incluir'] !== '') $conv['incluir'] = $d['incluir'];
    if (!empty($d['_ejemplo']) && trim((string)($conv['incluir'] ?? '')) === '') {
        $conv['incluir'] = 'Contenido de ejemplo: pidió ver la demo sin pasar sus datos';
    }
    if (!empty($d['_delega']) && trim((string)($conv['incluir'] ?? '')) === '') {
        $conv['incluir'] = 'Lo elegimos nosotros: dijo «' . $d['_delega'] . '»' . ($ig !== '' ? ' (su Instagram: instagram.com/' . $ig . ')' : '');
    }
    if (!empty($d['_sin_nombre']) && trim((string)($conv['nombre_negocio'] ?? '')) === '' && trim((string)($conv['incluir'] ?? '')) === '') {
        $conv['incluir'] = 'Todavía no tiene nombre: dijo «' . $d['_sin_nombre'] . '»';
    }
    if ($d['whatsapp'] !== '' && function_exists('wabot_extraer_celular')) {
        $num = wabot_extraer_celular($d['whatsapp']);
        if ($num !== null) $conv['telefono_wsp'] = $num;
    }
    $conv['esProspecto'] = true;
    $conv['precio_cta_pendiente'] = false;

    // Lo que se anota en el transcript, como la línea «[Formulario web] …»: lo lee Pablo y el brief.
    $partes = ['Negocio: ' . (trim((string)($conv['nombre_negocio'] ?? '')) ?: '(no lo dijo)'),
               'Resumen: ' . (trim((string)($conv['descripcion'] ?? '')) ?: '(no lo dijo)'),
               'Colores: ' . ($d['colores'] !== '' ? $d['colores'] : ($sacados ? 'no eligió; de su ' . $sacados['origen'] . ': ' . $sacados['texto'] : 'no eligió'))];
    if ($ig !== '') $partes[] = 'Instagram: instagram.com/' . $ig;
    if (($conv['referencia'] ?? '') !== '' && $d['referencia'] !== '') $partes[] = 'Referencia: ' . $conv['referencia'];
    if ($d['incluir'] !== '') $partes[] = 'Incluir sí o sí: ' . $d['incluir'];
    if (!empty($conv['telefono_wsp']) && $d['whatsapp'] !== '') $partes[] = 'WhatsApp: ' . $conv['telefono_wsp'];
    if (!empty($d['_reglas'])) $partes[] = '(leído sin IA: el texto entero quedó como resumen)';
    if (!empty($d['_ejemplo'])) $partes[] = '(pidió la demo con contenido de ejemplo)';
    if (!empty($d['_delega'])) $partes[] = '(dejó que elijamos nosotros: «' . $d['_delega'] . '»)';
    if (!empty($d['_sin_nombre']) && trim((string)($conv['nombre_negocio'] ?? '')) === '') $partes[] = '(todavía no tiene nombre: «' . $d['_sin_nombre'] . '»)';
    wabot_conv_transcript($conv, 'sistema', '[Datos de la demo por chat] ' . implode(' · ', $partes));

    $conv['form_completado_ts'] = $ahora;
    $conv['datos_recibidos_ts'] = $ahora;
    $conv['datos_demo_tarde_firma'] = wabot_datos_demo_ultima_firma_cliente($conv);   // lo que mande después: wabot_datos_demo_tardios
    $conv['origen_prediseno'] = ($conv['origen_prediseno'] ?? '') ?: 'chat';

    /* La ficha, igual que en wabot_form_lead_procesar(): si la charla dice tener
     * una que Pablo ya borró (la pasó a Seguimiento), se crea de nuevo. El brief
     * lo arma la IA con toda la charla al crear la ficha (wabot_firestore_lead). */
    $fichaPerdida = !empty($conv['lead_creado']) && function_exists('wabot_lead_doc_existe') && !wabot_lead_doc_existe($conv);
    if ($fichaPerdida) $conv['brief'] = null;
    if (empty($conv['lead_creado']) || $fichaPerdida) {
        if ($fichaPerdida) {
            $conv['lead_recreado_ts'] = $ahora;
            wabot_log('lead_recreado', ['clave' => wabot_conversation_key($conv), 'doc_anterior' => (string)($conv['lead_doc'] ?? '')]);
        }
        $conv['lead_creado'] = wabot_firestore_lead($conv, $cfg);
        /* Firestore no creó la ficha (cuota agotada del 4 al 7-nov, un 5xx, sin red). Antes igual
         * se le confirmaba «con eso armamos la demo», el bot se apagaba y nadie reintentaba: la demo
         * no arrancaba nunca. Ahora no se confirma nada: la charla sigue pendiente con lo leído y el
         * cron de la espera lo vuelve a intentar; a la sexta lo ve Pablo. */
        if (empty($conv['lead_creado'])) {
            $fallos = (int)($conv['datos_demo_ficha_fallos'] ?? 0) + 1;
            $conv['datos_demo_ficha_fallos'] = $fallos;
            $conv['form_completado_ts'] = 0;
            unset($conv['datos_recibidos_ts'], $conv['datos_demo_tarde_firma']);
            // La línea «[Datos de la demo por chat]» se vuelve a anotar cuando la ficha entre.
            $filas = (array)($conv['transcript'] ?? []);
            $ultima = end($filas);
            if (is_array($ultima) && ($ultima['q'] ?? '') === 'sistema' && strpos((string)($ultima['t'] ?? ''), '[Datos de la demo por chat]') === 0) {
                array_pop($filas);
                $conv['transcript'] = $filas;
            }
            $conv['handoff_pendiente'] = true;
            if ($fallos < 6) {
                $conv['datos_demo_parcial'] = $d;
                $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
                $conv['datos_demo_espera_ts'] = $ahora;
                wabot_datos_demo_espera_marcar($conv, $ahora);
            } else {
                unset($conv['datos_demo_parcial'], $conv['datos_demo_espera_ts'], $conv['datos_demo_leido_filas']);
                wabot_datos_demo_espera_quitar(wabot_conversation_key($conv));
            }
            wabot_datos_demo_anotar_turno($conv, 'humano', 'No se pudo crear la ficha de la demo (intento ' . $fallos . ')' . ($fallos < 6 ? ': se reintenta sola' : ': armala a mano'), 'datos_demo_ficha_fallo');
            wabot_log('datos_demo_ficha_fallo', ['tel' => $conv['tel'] ?? '', 'intento' => $fallos]);
            return '';
        }
        unset($conv['datos_demo_ficha_fallos']);
        if (function_exists('wabot_capi_evento')) wabot_capi_evento($conv, 'LeadSubmitted', $cfg);
    }
    if (function_exists('wabot_prospecto_sincronizar')) wabot_prospecto_sincronizar($conv);

    /* Con los datos recibidos el bot sigue en el chat hasta la demo (Pablo,
     * 11-nov): acusa lo que manda y contesta lo simple, y el chat no le queda a
     * Pablo como sin leer. Con «Seguir hasta la demo» apagado, como el 10-oct:
     * el bot se apaga y de ahí en adelante contesta él. */
    wabot_prediseno_cerrar($conv, $cfg, 'chat');
    // La confirmación sale ahora: la del cron de los 5 minutos ya no corresponde.
    $conv['form_recibido_confirmado'] = true;
    $conv['form_confirmacion_auto_ts'] = $ahora;
    $conv['comercial_pausa'] = 'formulario';
    $conv['comercial_pausa_ts'] = $ahora;
    unset($conv['datos_demo_faltan_n'], $conv['datos_demo_espera_wsp'], $conv['datos_demo_parcial'],
          $conv['datos_demo_espera_ts'], $conv['datos_demo_leido_filas']);
    wabot_datos_demo_espera_quitar(wabot_conversation_key($conv));
    if (function_exists('wabot_evento_sesion')) {
        wabot_evento_sesion($conv, 'datos_demo_recibidos', [
            'campos' => array_keys(array_filter($d, function ($v, $k) { return $k !== 'es_datos' && substr((string)$k, 0, 1) !== '_' && $v !== '' && $v !== false; }, ARRAY_FILTER_USE_BOTH)),
            'reglas' => !empty($d['_reglas']),
        ]);
    }
    wabot_log('datos_demo_completo', ['tel' => $conv['tel'] ?? '', 'negocio' => (string)($conv['nombre_negocio'] ?? ''), 'reglas' => !empty($d['_reglas'])]);
    return wabot_datos_demo_confirmacion_texto($conv, $cfg, $ahora);
}

/** «Perfecto, con eso armamos la demo. Estará lista para {entrega}…», con la entrega como la confirmación del formulario. */
function wabot_datos_demo_confirmacion_texto($conv, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    $plantilla = (string)($cfg['datos_demo_recibidos'] ?? (function_exists('wabot_textos_default') ? wabot_textos_default()['datos_demo_recibidos'] ?? '' : ''));
    if (trim($plantilla) === '') $plantilla = 'Perfecto, con eso armamos la demo. Estará lista para {entrega}. Si querés sumar fotos, el logo o algún dato más, mandámelo por acá.';
    $entrega = function_exists('wabot_form_entrega_frase') ? wabot_form_entrega_frase($conv, $ahora) : 'en menos de 24 hs';
    $texto = strtr($plantilla, ['{entrega}' => $entrega, '{saludo}' => function_exists('wabot_saludo_hora') ? wabot_saludo_hora($ahora) : 'Hola']);
    return trim(function_exists('wabot_personalizar') ? wabot_personalizar($texto, $conv) : $texto);
}

/** Anota en comercial_ultimo lo que hizo este turno, para el panel. */
function wabot_datos_demo_anotar_turno(&$conv, $accion, $motivo, $ajuste) {
    $conv['comercial_ultimo'] = ['ts' => time(), 'accion' => $accion, 'motivo' => $motivo, 'ajustes' => [$ajuste],
                                 'revision' => ['estado' => 'sin_revisar', 'problemas' => [], 'falta' => [], 'pendientes' => []]];
}

/* ──────────── La espera antes de armar la ficha (Pablo, 10-nov) ────────────
 *
 * «Seguro se toman un tiempo para buscar la info»: el que manda el nombre y se va a
 * buscar el Instagram y las fotos no tiene que quedar con la ficha armada con el
 * nombre solo. Con los datos leídos el bot no contesta: anota lo leído y espera a que
 * el cliente lleve datos_demo_espera_min minutos sin escribir. Recién ahí el cron
 * (cada 5 min con cron-prospectos-chatgpt.php; a las y media con seguimiento.php) arma
 * la ficha y le confirma, o le pide lo esencial que falta. Si en el medio escribe
 * «listo» o «eso es todo», se arma en ese turno. Con 0 minutos vuelve a armarse en el
 * mismo turno, como del 9-nov.
 */
/* 2 h desde el 11-nov (Pablo: «la gente sigue mandando info, el bot tiene que esperar 2 hs para
 * armar la ficha»): el 10 y 11-nov, 3 de 20 fichas armadas a los 5 min recibieron datos después. */
const WABOT_DATOS_DEMO_ESPERA_MIN_DEFAULT = 120;
/** Desde cuántos minutos la espera es «larga»: acuse de recibo y solo un cierre explícito arma antes. */
const WABOT_DATOS_DEMO_ESPERA_LARGA_MIN = 30;
/** Cuánto se espera al que pidió tiempo («aguantame», «ahora te paso») antes de armar con lo que haya. */
const WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN = 30;
/** Minutos sin escribir antes del «Anotado!…» de la espera larga: que termine de mandar (2-dic). */
const WABOT_DATOS_DEMO_ANOTADO_MIN = 10;

/** Minutos de silencio del cliente antes de armar la ficha (Ajustes → IA); 0 = en el mismo turno. */
function wabot_datos_demo_espera_min($cfg) {
    if (!is_array($cfg) || !array_key_exists('datos_demo_espera_min', $cfg)) return WABOT_DATOS_DEMO_ESPERA_MIN_DEFAULT;
    $m = (int)$cfg['datos_demo_espera_min'];
    return ($m >= 0 && $m <= 120) ? $m : WABOT_DATOS_DEMO_ESPERA_MIN_DEFAULT;
}

/** Las charlas que están mandando los datos ({clave: ts}), para que el cron no recorra todas. */
function wabot_datos_demo_espera_archivo() {
    return $GLOBALS['WABOT_TEST_DATOS_DEMO_ESPERA_ARCHIVO'] ?? (WABOT_DATA . '/datos-demo-espera.json');
}
function wabot_datos_demo_espera_indice() {
    $f = wabot_datos_demo_espera_archivo();
    $idx = is_file($f) ? json_decode((string)@file_get_contents($f), true) : null;
    return is_array($idx) ? $idx : [];
}
function wabot_datos_demo_espera_marcar($conv, $ts) {
    return wabot_datos_demo_espera_actualizar(wabot_conversation_key($conv), (int)$ts);
}
function wabot_datos_demo_espera_quitar($clave) {
    return wabot_datos_demo_espera_actualizar($clave, null);
}
function wabot_datos_demo_espera_actualizar($clave, $ts) {
    $archivo = wabot_datos_demo_espera_archivo();
    wabot_ensure_dirs();
    $lock = @fopen($archivo . '.lock', 'c');
    if (!$lock) return false;
    try {
        if (!flock($lock, LOCK_EX)) return false;
        clearstatcache(true, $archivo);
        $idx = is_file($archivo) ? json_decode((string)@file_get_contents($archivo), true) : [];
        if (!is_array($idx)) {
            wabot_log('error', ['donde' => 'datos_demo_indice', 'msg' => 'Índice de esperas ilegible']);
            return false;
        }
        if ($ts === null) {
            if (!array_key_exists($clave, $idx)) return true;
            unset($idx[$clave]);
        } else {
            $idx[$clave] = $ts;
        }
        return wabot_json_guardar_atomico($archivo, $idx);
    } finally {
        wabot_lock_soltar($lock);
    }
}

/** El último mensaje del cliente: el silencio se cuenta desde ahí. */
function wabot_datos_demo_ultimo_cliente_ts($conv) {
    $ts = 0;
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if (($f['q'] ?? '') === 'cliente') { $ts = (int)($f['ts'] ?? 0); break; }
    }
    return max($ts, (int)($conv['ultimo_cliente_ts'] ?? 0));
}

/** Lo último que escribió el cliente (sin la descripción de una foto ni el «[audio]»): para distinguir un «listo» de más datos. */
function wabot_datos_demo_ultimo_texto_cliente($conv) {
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if (($f['q'] ?? '') !== 'cliente') continue;
        $t = trim((string)preg_replace('/\n\(.*$/su', '', trim((string)($f['t'] ?? ''))));
        return trim((string)preg_replace('/^\[(foto|imagen|documento|video|sticker|audio)\]\s*/iu', '', $t));
    }
    return '';
}

/** Cuántas cosas escribió el cliente en la charla: si crece, hay algo nuevo que leer. */
function wabot_datos_demo_cliente_filas($conv) {
    $n = 0;
    foreach ((array)($conv['transcript'] ?? []) as $f) if (($f['q'] ?? '') === 'cliente') $n++;
    return $n;
}

/** Cuántas fotos o archivos mandó desde que se le pidieron los datos. */
function wabot_datos_demo_material_recibido($conv) {
    $t = (array)($conv['transcript'] ?? []);
    $desde = (int)($conv['datos_pedidos_ts'] ?? 0);
    $inicio = 0;
    foreach ($t as $i => $fila) {
        if ((int)($fila['ts'] ?? 0) < $desde - 5) continue;
        if (in_array(($fila['q'] ?? ''), ['bot', 'humano'], true) && wabot_texto_pide_datos_demo((string)($fila['t'] ?? ''))) { $inicio = $i + 1; break; }
    }
    $n = 0;
    foreach ($t as $i => $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        if ($inicio > 0 ? $i < $inicio : (int)($fila['ts'] ?? 0) < $desde) continue;
        if (in_array((string)($fila['media']['clase'] ?? ''), ['imagen', 'documento'], true)) $n++;
    }
    return $n;
}

/**
 * ¿Terminó de mandar? Un «listo», «ok», «eso es todo» con datos ya leídos (una postergación, no).
 * $estricto (la espera larga, 11-nov): solo un cierre explícito («eso es todo», «nada más», «ya te
 * mandé todo»). Un «ok» o un «gracias» al acuse del bot no cierra: la gente sigue mandando cosas.
 */
function wabot_datos_demo_es_acuse($texto, $estricto = false) {
    $t = wabot_datos_demo_norm($texto);
    if ($t === '' || mb_strlen($t) > 40) return false;
    if (preg_match('/\b(despues|mas tarde|manana|en un rato|cuando pueda|cuando llegue|te paso|te mando|te envio)\b/u', $t)) return false;
    if (wabot_datos_demo_pide_tiempo($t)) return false;   // «Dale aguantame» no es un «listo»
    if ($estricto) {
        if (preg_match('/\b(no|todavia|aun|falta\w*)\b/u', $t)) return false;
        return preg_match('/\b(eso es todo|es todo|seria todo|eso seria|nada mas|ya esta todo|ya (te )?(mande|pase|envie) todo|con eso (alcanza|basta|esta|estamos))\b/u', $t) === 1;
    }
    if (preg_match('/^(ok|oka|okey|dale|si|sip|listo|genial|buenisimo|perfecto|gracias|muchas gracias|joya|bueno|va|ya)( ' . wabot_datos_demo_acuse_cola() . ')?$/u', $t)) return true;
    // «Todavía no está listo el logo» no es un «listo».
    if (preg_match('/\b(no|todavia|aun|falta\w*)\b.{0,20}\blisto\b/u', $t)) return false;
    return preg_match('/\b(eso es todo|es todo|seria todo|ya esta|nada mas|con eso|listo)\b/u', $t) === 1;
}

/**
 * 2-dic (Pablo: «pasada la hora, si el bot no tiene lo suficiente para armar el prospecto, que
 * pida más datos»). Contestó el pedido con algo que no son los datos («ok, en un rato te envío
 * todo», «aguardame que estoy en el laburo», una pregunta) y no hay espera anotada: se anota una
 * en blanco. Si en la hora no manda nada más, el cron arma la ficha con lo que la charla ya sabe
 * o le pide lo que falta (wabot_datos_demo_resolver). Antes esas charlas quedaban sin ficha y
 * sin que nadie volviera a pedirle nada.
 */
function wabot_datos_demo_espera_sin_datos(&$conv, $ahora = null) {
    if (wabot_datos_demo_espera_sigue($conv) || !empty($conv['datos_demo_espera_wsp'])) return false;
    $ahora = $ahora ?? time();
    /* 2-dic (Carmen: «no puedo con los costos» y a la hora «Pudiste juntar los datos?»): si dijo
     * que no, lo va a ver con otra persona, pidió una fecha o una persona, no se anota la espera
     * que después le pide los datos (contexto-comercial.php). */
    $frenoCtx = function_exists('wabot_seguimiento_freno') ? wabot_seguimiento_freno($conv, null, $ahora, 'datos_demo') : '';
    // Una fecha («en un rato», «el viernes te paso todo») no cancela el pedido: lo corre hasta esa fecha (wabot_datos_demo_espera_vencida).
    if (!in_array($frenoCtx, ['', 'retomar', 'min_horas'], true)) return false;
    $conv['datos_demo_parcial'] = ['_sin_datos' => true] + wabot_datos_demo_normalizar(['es_datos' => true]);
    $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
    $conv['datos_demo_espera_ts'] = $ahora;
    if (wabot_datos_demo_pide_tiempo(wabot_datos_demo_ultimo_texto_cliente($conv))) {
        $conv['datos_demo_espera_hasta_ts'] = $ahora + WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN * 60;
    }
    wabot_datos_demo_espera_marcar($conv, $ahora);
    wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'sin_datos']);
    return true;
}

/** Hace cuánto escribió Pablo en la charla (segundos; PHP_INT_MAX si nunca). */
function wabot_datos_demo_pablo_hace($conv, $ahora) {
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if (($f['q'] ?? '') === 'humano') return max(0, $ahora - (int)($f['ts'] ?? 0));
    }
    return PHP_INT_MAX;
}

/** ¿Está esperando el silencio para armar? (datos leídos, sin estar pidiendo el WhatsApp) */
function wabot_datos_demo_espera_sigue($conv) {
    return wabot_datos_demo_pendiente($conv) && (int)($conv['datos_demo_espera_ts'] ?? 0) > 0
        && is_array($conv['datos_demo_parcial'] ?? null) && empty($conv['datos_demo_espera_wsp']);
}

/** ¿Ya pasó el silencio que esperábamos? */
function wabot_datos_demo_espera_vencida($conv, $cfg, $ahora) {
    if (!wabot_datos_demo_espera_sigue($conv)) return false;
    // Pidió tiempo («aguantame», «ahora te paso»): hasta esa hora no se arma nada.
    if ((int)($conv['datos_demo_espera_hasta_ts'] ?? 0) > $ahora) return false;
    // Dio una fecha para seguir («el viernes te paso todo», o Pablo: «lo vemos el lunes»): hasta esa fecha no se le pide nada (2-dic).
    if (function_exists('wabot_retomar_activo') && wabot_retomar_activo($conv, $ahora)
        && (!empty($conv['datos_demo_parcial']['_sin_datos']) || wabot_datos_demo_faltan($conv, $conv['datos_demo_parcial']))) return false;
    $desde = max((int)$conv['datos_demo_espera_ts'], wabot_datos_demo_ultimo_cliente_ts($conv));
    return $ahora - $desde >= wabot_datos_demo_espera_min($cfg) * 60;
}

/**
 * Con los datos leídos, qué toca: pedir lo esencial que falta (una vez), pedir el
 * WhatsApp (Instagram) o armar la ficha y confirmar. Devuelve los mensajes para el
 * cliente; [] cuando lo ve Pablo en silencio.
 */
function wabot_datos_demo_resolver(array $d, &$conv, $cfg, $ahora = null) {
    unset($conv['datos_demo_espera_ts'], $conv['datos_demo_leido_filas'], $conv['datos_demo_espera_hasta_ts']);
    wabot_datos_demo_espera_quitar(wabot_conversation_key($conv));
    // El nombre escrito junto a su Instagram que el extractor no tomó (12-dic): no se le vuelve a pedir.
    if ($d['nombre_negocio'] === '' && trim((string)($conv['nombre_negocio'] ?? '')) === '') {
        $d['nombre_negocio'] = wabot_datos_demo_nombre_por_instagram(wabot_datos_demo_texto_cliente($conv), (string)$d['instagram'] ?: wabot_datos_demo_instagram_charla($conv));
    }

    $faltan = wabot_datos_demo_faltan($conv, $d);
    if ($faltan) {
        $n = (int)($conv['datos_demo_faltan_n'] ?? 0);
        $tieneAlgo = $d['nombre_negocio'] !== '' || $d['resumen'] !== '' || trim((string)($conv['nombre_negocio'] ?? '')) !== ''
            || trim((string)($conv['descripcion'] ?? '')) !== '';
        if ($n === 0 || !$tieneAlgo) {
            unset($conv['datos_demo_parcial']);
            if ($n >= 1) {
                // Dos veces sin lo esencial: lo ve Pablo, con todo lo que escribió.
                $conv['handoff_pendiente'] = true;
                wabot_datos_demo_anotar_turno($conv, 'humano', 'Mandó datos para la demo pero falta ' . implode(' y ', $faltan), 'datos_demo_incompletos');
                wabot_log('datos_demo_incompletos', ['tel' => $conv['tel'] ?? '', 'faltan' => $faltan]);
                return [];
            }
            $conv['datos_demo_faltan_n'] = $n + 1;
            // No mandó nada en la hora (2-dic): el «Dale, anotado» no va, no hay nada anotado.
            $clave = !empty($d['_sin_datos']) ? 'datos_demo_faltan_recordatorio' : 'datos_demo_faltan';
            $plantilla = trim((string)($cfg[$clave] ?? ''));
            if ($plantilla === '') $plantilla = !empty($d['_sin_datos']) ? 'Pudiste juntar los datos? Para arrancar con la demo me falta {faltan}.' : 'Dale, anotado. Para arrancar me falta {faltan}.';
            wabot_datos_demo_anotar_turno($conv, 'responder', 'Mandó parte de los datos: se le pide lo que falta', 'datos_demo_faltan');
            $conv['_comercial_salida'] = true;
            return [trim(wabot_personalizar(strtr($plantilla, ['{faltan}' => implode(' y ', $faltan)]), $conv))];
        }
        // Ya se lo pedimos una vez y mandó algo más: se arma con lo que hay (la ficha completa lo que falte).
    }

    // Instagram sin WhatsApp: se le pide el número antes de cerrar (sin él la demo no tiene a dónde ir).
    if (wabot_canal($conv) === 'instagram' && empty($conv['telefono_wsp'])
        && ($d['whatsapp'] === '' || !function_exists('wabot_extraer_celular') || wabot_extraer_celular($d['whatsapp']) === null)) {
        $conv['datos_demo_parcial'] = $d;
        $conv['datos_demo_espera_wsp'] = 1;
        wabot_datos_demo_anotar_turno($conv, 'responder', 'Datos de la demo recibidos por Instagram: falta el WhatsApp', 'datos_demo_pide_wsp');
        $conv['_comercial_salida'] = true;
        return [(string)($cfg['prediseno_whatsapp'] ?? 'Última cosa y ya te lo preparamos: pasame tu número de WhatsApp, que por ahí te mandamos la demo cuando esté lista.')];
    }

    wabot_datos_demo_anotar_turno($conv, 'responder', 'Datos de la demo recibidos por el chat', 'datos_demo_completo');
    $conv['_comercial_salida'] = true;
    $confirmacion = wabot_datos_demo_completar($conv, $d, $cfg, $ahora);
    return $confirmacion === '' ? [] : [$confirmacion];   // '' = la ficha no se pudo crear: no se confirma
}

/**
 * El turno con los datos pedidos y sin recibir. Devuelve los mensajes a mandar
 * ([] cuando lo tomó y no contesta: está esperando el silencio), o null cuando el
 * mensaje no son los datos (una duda, un acuse): ahí sigue el flujo de siempre.
 * $texto es la tanda del cliente (lo que no se contestó aún).
 */
function wabot_datos_demo_turno($texto, &$conv, $cfg) {
    if (!wabot_datos_por_chat($cfg) || !wabot_datos_demo_pendiente($conv)) return null;
    $texto = trim((string)$texto);
    if ($texto === '') return null;
    /* 2-dic: un no («no puedo afrontar los costos») o un «lo hablo con mi socio y te aviso» con los
     * datos pedidos no son los datos ni se leen como tales: contesta el flujo, sin gastar una
     * lectura y sin dejar armado el recordatorio (lo canceló wabot_ctx_anotar al entrar el mensaje). */
    if (function_exists('wabot_ctx_rechazo') && (wabot_ctx_rechazo($texto, $conv) !== '' || wabot_ctx_evalua($texto))) return null;

    // Instagram, con los datos ya tomados y a la espera del WhatsApp: solo el número.
    if (!empty($conv['datos_demo_espera_wsp'])) {
        $num = function_exists('wabot_extraer_celular') ? wabot_extraer_celular($texto) : null;
        if ($num !== null) {
            $conv['telefono_wsp'] = $num;
            $d = is_array($conv['datos_demo_parcial'] ?? null) ? $conv['datos_demo_parcial'] : wabot_datos_demo_normalizar([]);
            $d['whatsapp'] = $num;
            unset($conv['datos_demo_parcial']);
            wabot_datos_demo_anotar_turno($conv, 'responder', 'Datos de la demo recibidos por el chat (con el WhatsApp)', 'datos_demo_completo');
            $conv['_comercial_salida'] = true;
            $confirmacion = wabot_datos_demo_completar($conv, $d, $cfg);
            return $confirmacion === '' ? [] : [$confirmacion];
        }
        if (mb_strpos($texto, '?') !== false || wabot_datos_demo_es_acuse_o_posterga($texto)) return null;
        /* 10-dic: «Ese número no me cierra» solo a lo que parece un número. «También hacemos envíos a
         * todo el país» o «no uso WhatsApp, mandámela por acá» no son un número mal escrito: los
         * contesta el flujo (o los ve Pablo), sin gastar uno de los dos pedidos del número. */
        if (preg_match_all('/\d/', (string)$texto) < 6) return null;
        if ((int)($conv['datos_demo_espera_wsp'] ?? 0) >= 2) {
            // Ya se lo pedimos dos veces y no llega un número: lo ve Pablo.
            $conv['handoff_pendiente'] = true;
            wabot_datos_demo_anotar_turno($conv, 'humano', 'No pasó un WhatsApp válido para mandarle la demo', 'datos_demo_wsp_invalido');
            return [];
        }
        $conv['datos_demo_espera_wsp'] = (int)$conv['datos_demo_espera_wsp'] + 1;
        $conv['_comercial_salida'] = true;
        return [(string)($cfg['prediseno_whatsapp_invalido'] ?? 'Ese número no me cierra. Pasámelo con característica, por ejemplo 11 2506-8578.')];
    }

    $esperando = wabot_datos_demo_espera_sigue($conv);
    /* Mandó fotos o un flyer y ningún dato escrito (10-nov, Walter: el flyer de la cabaña,
     * «Usamos las fotos y la información del flyer para armar la demo» y la charla quedó
     * sin ficha y sin que nadie le pidiera el nombre). El material cuenta como haber
     * empezado a mandar: se anota la espera con los datos en blanco y, cuando deja de
     * escribir, se arma la ficha con lo que la charla ya sabe o se le pide lo esencial
     * que falta. En este turno no cambia nada: el flujo agradece el material como siempre. */
    /* Una vez por tanda de material: `datos_demo_material_n` recuerda cuántas fotos había al
     * anotarla. Sin eso, cada mensaje posterior (una pregunta, un «ok») volvía a armar la
     * espera y pagaba dos lecturas de GPT, la del turno y la del cron (revisión del 10-nov).
     * Lo escrito hasta acá lo lee este turno: el cron solo relee si después llega algo más. */
    $material = wabot_datos_demo_material_recibido($conv);
    // La espera en blanco de «ya te paso» (2-dic) la reemplaza el material que llega.
    $enBlanco = $esperando && !empty($conv['datos_demo_parcial']['_sin_datos']);
    if ($material > (int)($conv['datos_demo_material_n'] ?? 0)) {
        if ($enBlanco) $esperando = false;
        $ahoraM = time();
        $conv['datos_demo_material_n'] = $material;
        $conv['datos_demo_parcial'] = ['_material' => true] + (array)($conv['datos_demo_parcial'] ?? []) + wabot_datos_demo_normalizar(['es_datos' => true]);
        unset($conv['datos_demo_parcial']['_sin_datos']);
        $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
        $conv['datos_demo_espera_ts'] = $ahoraM;
        wabot_datos_demo_espera_marcar($conv, $ahoraM);
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'material']);
    }
    /* «Dale aguantame» con algo ya anotado: no alcanza con no armar la ficha en este turno,
     * porque el cron la armaba igual a los 5 minutos de silencio (el brief de GREY llegó a
     * los 15). Se le da WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN; si sigue mandando datos, vuelve a
     * contar el silencio de siempre, y un «listo» la arma en el momento. */
    if (wabot_datos_demo_espera_sigue($conv) && wabot_datos_demo_pide_tiempo(wabot_datos_demo_ultimo_texto_cliente($conv))) {
        $conv['datos_demo_espera_hasta_ts'] = time() + WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN * 60;
    }

    // Solo fotos o un audio sin transcripción: no hay nada que leer (el flujo agradece el material).
    $todo = wabot_datos_demo_texto_cliente($conv);
    if ($todo === '') return null;

    /* $texto trae la tanda sin contestar (con los datos ya leídos, porque el turno que los
     * leyó no contestó): lo nuevo es lo último que escribió. */
    $ultimo = $esperando ? wabot_datos_demo_ultimo_texto_cliente($conv) : '';
    $min = wabot_datos_demo_espera_min($cfg);
    // Ya leímos datos y está esperando el silencio: «listo», «eso es todo» → se arma ya, sin otra lectura.
    // Con la espera larga, solo un cierre explícito: el «ok» o el «gracias» al acuse no cuentan.
    if ($esperando && wabot_datos_demo_es_acuse($ultimo, $min >= WABOT_DATOS_DEMO_ESPERA_LARGA_MIN)) {
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'acuse']);
        return wabot_datos_demo_resolver($conv['datos_demo_parcial'], $conv, $cfg);
    }
    /* 2-dic: el pedido salió sin nada que pedir (la charla ya sabía nombre, qué ofrece e
     * Instagram: «decime "listo" y arrancamos») y contesta «dale» / «listo»: se arma con lo sabido. */
    if (!$esperando && !wabot_datos_demo_lista($conv, $cfg) && wabot_datos_demo_es_acuse($todo)) {
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'sabido']);
        return wabot_datos_demo_resolver(wabot_datos_demo_normalizar(['es_datos' => true]), $conv, $cfg);
    }
    // Lo obvio sin gastar una llamada: una pregunta corta o un «dale» no son los datos.
    if (wabot_datos_demo_es_acuse_o_posterga($esperando ? $ultimo : $todo)) {
        /* «¿Pueden elegir ustedes?» (12-nov, juri): la pregunta la contesta el flujo, pero ya nos
         * dejó elegir: se anota la espera sin gastar una lectura, y si no escribe más la ficha se
         * arma igual. Antes el flujo le decía que sí, ella contestaba «Bien entonces así» y nadie
         * armaba nada. */
        if (!$esperando && wabot_datos_demo_delega($todo) !== '') {
            $ahoraD = time();
            $conv['datos_demo_parcial'] = wabot_datos_demo_aplicar_delega(wabot_datos_demo_normalizar(['es_datos' => true]), $todo, $conv);
            $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
            $conv['datos_demo_espera_ts'] = $ahoraD;
            wabot_datos_demo_espera_marcar($conv, $ahoraD);
            wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'delega']);
        }
        // «Ok, en un rato te paso todo»: si en la hora no llega nada, se le pide lo que falta (2-dic).
        if (!$esperando) wabot_datos_demo_espera_sin_datos($conv);
        // La pregunta corta la ve el flujo ahora: los datos que lleguen después no se la vuelven a pasar (10-dic).
        wabot_datos_demo_preguntas_nuevas($conv, $texto);
        return null;
    }

    $d = wabot_datos_demo_extraer($todo, $conv, $cfg);
    if ($d === null) $d = wabot_datos_demo_extraer_reglas($todo, $conv);
    if (!empty($d['pide_ejemplo'])) $d['_ejemplo'] = true;
    /* «Podrías preparar la demo con otros datos, es para ver cómo sería» (11-nov, Mica): no va a
     * mandar nada más. Antes el flujo le decía que sí y la charla quedaba sin ficha. Con el rubro
     * sabido se arma ya, sin la espera; sin rubro se le pide qué ofrece. */
    if (empty($d['es_datos']) && !empty($d['_ejemplo'])) {
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'ejemplo']);
        return wabot_datos_demo_resolver($d, $conv, $cfg);
    }
    if (empty($d['es_datos'])) {
        // Una pregunta o algo que no son los datos: lo contesta el flujo, y la hora empieza a correr (2-dic).
        if (!$esperando) wabot_datos_demo_espera_sin_datos($conv);
        return null;
    }

    if ($min <= 0) return wabot_datos_demo_resolver($d, $conv, $cfg);

    // Se anota lo leído y se espera a que termine de mandar: lo arma el cron (wabot_datos_demo_espera_correr).
    $ahora = time();
    $conv['datos_demo_parcial'] = $d;
    $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
    if (empty($conv['datos_demo_espera_ts'])) $conv['datos_demo_espera_ts'] = $ahora;
    // «GREY INOVACION» + «Dale aguantame» en la misma tanda: más tiempo; si mandó más datos, el silencio de siempre.
    if (wabot_datos_demo_pide_tiempo(wabot_datos_demo_ultimo_texto_cliente($conv))) {
        $conv['datos_demo_espera_hasta_ts'] = $ahora + WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN * 60;
    } else {
        unset($conv['datos_demo_espera_hasta_ts']);
    }
    wabot_datos_demo_espera_marcar($conv, $ahora);
    wabot_datos_demo_anotar_turno($conv, 'esperar', 'Está mandando los datos de la demo: la ficha se arma a los ' . $min . ' min sin que escriba', 'datos_demo_espera');
    $conv['_comercial_salida'] = true;
    /* Con la espera larga (2 h, Pablo 11-nov: «la gente sigue mandando info») no puede quedar
     * callado todo ese rato: se le acusa recibo una vez y se lo invita a mandar el resto. Lo que
     * manda después se lee en silencio; la confirmación sale cuando se arma la ficha.
     * 2-dic (Pablo: «tiene que darle tiempo para pasar las cosas!!!»): el acuse salía a los 3
     * segundos del nombre («Ch jeans» → «¡Anotado!…»), en medio de lo que estaba mandando. Ahora
     * no sale en el turno: lo manda el cron cuando lleva WABOT_DATOS_DEMO_ANOTADO_MIN sin escribir
     * (wabot_datos_demo_anotado_correr). */
    if ($min >= WABOT_DATOS_DEMO_ESPERA_LARGA_MIN && empty($conv['datos_demo_anotado_ts'])) {
        $conv['datos_demo_anotado_pend'] = $ahora;
    }
    /* 10-dic (Rodrigo Sea: «la marca es…, tonos azules. ¿Más o menos en cuánto tiempo la tenés?»):
     * los datos venían con una pregunta y la espera la tapaba. Salió contestada 16 minutos después,
     * detrás del acuse y de un «Ok». La espera queda anotada igual (la ficha se arma como siempre),
     * pero el turno sigue por el flujo, que contesta la pregunta ahora. Una misma pregunta se le
     * pasa al flujo una sola vez: si decidió callar, los datos que sigan llegando no la reabren. */
    if (wabot_datos_demo_preguntas_nuevas($conv, $texto)) {
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'datos_con_pregunta']);
        return null;
    }
    return [];
}

/** Las preguntas de $texto que el flujo todavía no vio en esta charla; las deja anotadas como vistas. */
function wabot_datos_demo_preguntas_nuevas(&$conv, $texto) {
    $vistas = (array)($conv['datos_demo_preguntas_vistas'] ?? []);
    $nuevas = array_values(array_unique(array_diff(array_map('wabot_datos_demo_norm', wabot_datos_demo_preguntas($texto)), $vistas)));
    if ($nuevas) $conv['datos_demo_preguntas_vistas'] = array_slice(array_merge($vistas, $nuevas), -20);
    return $nuevas;
}

/**
 * Las preguntas que trae lo que escribió: cada frase que termina en «?» (sola, sin los datos que
 * la rodean, para reconocerla aunque llegue pegada a otro mensaje), o el renglón que arranca
 * preguntando cuánto o cuándo («cuanto tardan», «para cuando estaría»). Angosto a propósito:
 * «Como referencia me gusta…» o «Donde estamos: Av. Mitre 100» son datos, no preguntas.
 */
function wabot_datos_demo_preguntas($texto) {
    $out = [];
    /* Un link no pregunta nada: los que se comparten desde Instagram traen «?igsh=…» casi siempre
     * («instagram.com/zapaslanus?igsh=MWx1»), y sin esto cada Instagram pasado contaba como pregunta. */
    $texto = (string)preg_replace('~(?:https?://|www\.)[^\s?]*(?:\?\S+)?|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|ar|net|org|me|ee|be|io|ly|app|co|site|store|shop|online|link|page|info|tv|uy|cl|es|mx|br)\b(?:/[^\s?]*)?(?:\?\S+)?~iu', ' ', (string)$texto);
    foreach ((array)preg_split('/\R/u', $texto) as $linea) {
        $linea = trim((string)$linea);
        if ($linea === '') continue;
        if (preg_match_all('/[^.!?¿]*\?/u', $linea, $m)) {
            foreach ($m[0] as $frase) {
                $frase = trim((string)$frase);
                if (wabot_datos_demo_norm($frase) !== '') $out[] = $frase;
            }
            continue;
        }
        // Sin signo: oración por oración («La marca es Sea, tonos azules. cuanto tardan»).
        foreach ((array)preg_split('/(?<=[.!;])\s+/u', $linea) as $oracion) {
            $t = wabot_datos_demo_norm($oracion);
            if (preg_match('/^(y |pero |ah |che |una (consulta|pregunta|duda) )?((en|por|para|de|a|hasta|mas o menos en) )?(cuanto|cuanta|cuantos|cuantas)\b/u', $t)
                || preg_match('/^(y |pero |ah |che |una (consulta|pregunta|duda) )?(para |hasta )?cuando (la|lo|me|te|estaria|esta|estara|tendr\w*|podr\w*|empez\w*|arranc\w*|seria|queda\w*)\b/u', $t)) {
                $out[] = trim((string)$oracion);
            }
        }
    }
    return $out;
}

/** ¿El bot no tiene que escribirle a este cliente? (Pablo tomó la charla, bot apagado en el chat o apagado del todo) */
function wabot_datos_demo_bot_callado($conv, $cfg) {
    return !empty($conv['control_manual']) || !empty($conv['bot_off'])
        || (is_array($cfg) && array_key_exists('activo', $cfg) && empty($cfg['activo']));
}

/**
 * El pedido de los datos lo mandó Pablo desde el panel (o tomó la charla después de pedirlos):
 * el bot queda apagado en ese chat y lo que el cliente contesta ya no pasa por el turno, así que
 * nadie armaba la ficha (con el link del formulario se armaba sola). Acá se lee lo que mandó, sin
 * contestarle nada: queda anotado con la misma espera, y cuando deja de escribir el cron arma la
 * ficha en silencio (wabot_datos_demo_espera_atender). Se llama en cada mensaje entrante.
 * Devuelve true si leyó datos.
 */
function wabot_datos_demo_en_silencio(&$conv, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    if (!wabot_datos_por_chat($cfg) || !wabot_datos_demo_pendiente($conv)) return false;
    if (empty($conv['control_manual']) && empty($conv['bot_off'])) return false;   // con el bot atendiendo lo hace el turno
    if (!empty($conv['datos_demo_espera_wsp'])) return false;
    // Nada nuevo desde la última lectura.
    $firma = wabot_datos_demo_ultima_firma_cliente($conv);
    if ($firma === '' || $firma === (string)($conv['datos_demo_silencio_firma'] ?? '')) return false;
    $todo = wabot_datos_demo_texto_cliente($conv);
    if ($todo === '' || mb_strlen(wabot_datos_demo_norm($todo)) < 8 || wabot_datos_demo_es_acuse_o_posterga($todo)) {
        // Contestó sin los datos: la hora corre igual (2-dic), sin gastar una lectura.
        if ($todo !== '') { $conv['datos_demo_silencio_firma'] = $firma; wabot_datos_demo_espera_sin_datos($conv, $ahora); }
        return false;
    }
    $conv['datos_demo_silencio_firma'] = $firma;
    $d = wabot_datos_demo_extraer($todo, $conv, $cfg);
    if ($d === null || empty($d['es_datos'])) {
        if ($d !== null) wabot_datos_demo_espera_sin_datos($conv, $ahora);
        return false;
    }
    $conv['datos_demo_parcial'] = $d;
    $conv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($conv);
    if (empty($conv['datos_demo_espera_ts'])) $conv['datos_demo_espera_ts'] = $ahora;
    if (wabot_datos_demo_pide_tiempo(wabot_datos_demo_ultimo_texto_cliente($conv))) {
        $conv['datos_demo_espera_hasta_ts'] = $ahora + WABOT_DATOS_DEMO_PIDE_TIEMPO_MIN * 60;
    } else {
        unset($conv['datos_demo_espera_hasta_ts']);
    }
    wabot_datos_demo_espera_marcar($conv, $ahora);
    wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($conv), 'motivo' => 'en_silencio']);
    return true;
}

/**
 * Lo que hace el cron con una charla cuya espera venció: si escribió algo después de
 * la última lectura relee todo, resuelve (ficha / lo que falta / WhatsApp) y manda.
 * Devuelve los mensajes que salieron.
 */
function wabot_datos_demo_espera_atender(&$cv, $cfg, $ahora) {
    if (wabot_cola_tiene(wabot_conversation_key($cv))) return [];
    $d = $cv['datos_demo_parcial'];
    /* La validación de justo antes de mandar (2-dic): con un no, un pago, un pedido de fecha o de
     * una persona, o «lo hablo con mi socio», el recordatorio de los datos no sale. Si no había
     * mandado nada se cancela la espera; si había mandado datos, la ficha se arma en silencio. */
    $frenoCtx = function_exists('wabot_seguimiento_freno') ? wabot_seguimiento_freno($cv, $cfg, $ahora, 'datos_demo') : '';
    if ($frenoCtx === 'retomar' && (!empty($d['_sin_datos']) || wabot_datos_demo_faltan($cv, $d))) {
        // Hay una fecha acordada: la espera queda como está y se vuelve a mirar pasada esa fecha.
        wabot_seguimiento_validar_envio($cv, $cfg, $ahora, 'datos_demo', 'datos_demo');
        return [];
    }
    if ($frenoCtx !== '' && $frenoCtx !== 'min_horas' && (!empty($d['_sin_datos']) || in_array($frenoCtx, ['rechazo', 'no_contactar', 'pago'], true))) {
        unset($cv['datos_demo_espera_ts'], $cv['datos_demo_leido_filas'], $cv['datos_demo_espera_hasta_ts'], $cv['datos_demo_parcial'], $cv['datos_demo_anotado_pend']);
        wabot_datos_demo_espera_quitar(wabot_conversation_key($cv));
        wabot_seguimiento_validar_envio($cv, $cfg, $ahora, 'datos_demo', 'datos_demo');
        return [];
    }
    $releido = false;
    // Solo si falta lo esencial: con el nombre y el rubro ya sabidos, leer las fotos no suma nada.
    $fotos = !empty($d['_material']) && wabot_datos_demo_faltan($cv, $d) ? wabot_datos_demo_fotos_texto($cv) : '';
    if ($fotos !== '' && md5($fotos) === (string)($cv['datos_demo_fotos_leidas'] ?? '')) $fotos = '';   // ya leídas
    if (wabot_datos_demo_cliente_filas($cv) > (int)($cv['datos_demo_leido_filas'] ?? 0) || $fotos !== '') {
        $todo = wabot_datos_demo_texto_cliente($cv);
        // Con solo material anotado, un «ok» o una pregunta suelta no gastan una lectura.
        if (!empty($d['_material']) && (wabot_datos_demo_es_acuse_o_posterga($todo) || mb_strlen(wabot_datos_demo_norm($todo)) < 12)) $todo = '';
        /* Solo material, pero lo que se ve en las fotos puede traer el nombre o los servicios (un
         * logo, un flyer): se lee una vez antes de pedirle lo que falta. */
        if ($todo !== '' || $fotos !== '') {
            $nuevo = wabot_datos_demo_extraer($todo, $cv, $cfg) ?? wabot_datos_demo_extraer_reglas($todo, $cv);
            if (!empty($nuevo['es_datos'])) { $d = $nuevo; $releido = true; }
        }
    }
    $desde = (int)($cv['datos_demo_espera_ts'] ?? 0);
    /* La charla la tomó Pablo (o el bot está apagado en ese chat): la ficha se arma igual, pero al
     * cliente no se le escribe nada. Antes salía «Para arrancar me falta…» o «Perfecto, con eso
     * armamos la demo» encima de lo que Pablo estaba contestando a mano (revisión del 10-nov). */
    $callado = wabot_datos_demo_bot_callado($cv, $cfg);
    // La extracción puede llevar tiempo. La próxima pasada leerá también la nueva tanda.
    if (wabot_cola_tiene(wabot_conversation_key($cv))) return [];
    $faltaWsp = wabot_canal($cv) === 'instagram' && empty($cv['telefono_wsp']) && !wabot_extraer_celular($d['whatsapp'] ?? '');
    $faltan = wabot_datos_demo_faltan($cv, $d);
    $faltaContacto = $faltan || $faltaWsp;
    // Confirmar una ficha que se acaba de completar con datos recibidos es parte de esa entrega.
    // 12-dic: 'datos_falta' = como 'datos_demo' pero sin las 24 h (ver wabot_seguimiento_freno).
    $tipoSalida = !$faltaContacto && empty($d['_sin_datos']) ? 'entrega' : 'datos_falta';
    $frenoCtx = wabot_seguimiento_freno($cv, $cfg, $ahora, $tipoSalida);
    /* 12-dic: el pedido de lo que falta ya no espera 24 h (ver wabot_seguimiento_freno), así que puede
     * vencer de noche. De 23 a 8 (hora argentina) se espera a la mañana: la ventana de 24 h de WhatsApp
     * sigue abierta a esa hora, porque el cliente escribió hace menos de un día. */
    if ($faltaContacto && $frenoCtx === '' && wabot_datos_demo_es_de_noche($ahora)) return [];
    if ($faltaContacto && ($frenoCtx !== '' || wabot_ventana_restante($cv, $ahora) <= 0)) {
        // Un pedido que no salió no debe contar como enviado. Conservá el material para el próximo turno.
        $cv['datos_demo_parcial'] = $d;
        $cv['datos_demo_leido_filas'] = wabot_datos_demo_cliente_filas($cv);
        if ($faltaWsp && !$faltan) {
            // Si manda el número espontáneamente, se puede completar la ficha en ese turno.
            $cv['datos_demo_espera_wsp'] = 1;
            $cv['handoff_pendiente'] = true;
            wabot_datos_demo_espera_quitar(wabot_conversation_key($cv));
        }
        if ($frenoCtx !== '') wabot_seguimiento_validar_envio($cv, $cfg, $ahora, $tipoSalida, 'datos_demo');
        if (wabot_ventana_restante($cv, $ahora) <= 0) {
            unset($cv['datos_demo_espera_ts'], $cv['datos_demo_anotado_pend']);
            wabot_datos_demo_espera_quitar(wabot_conversation_key($cv));
            $cv['handoff_pendiente'] = true;
        }
        return [];
    }
    $msgs = wabot_datos_demo_resolver($d, $cv, $cfg, $ahora);
    if ($frenoCtx !== '') {
        // Había mandado datos: la ficha queda armada, pero no se le escribe encima de lo que dijo.
        wabot_seguimiento_validar_envio($cv, $cfg, $ahora, $tipoSalida, 'datos_demo');
        $msgs = [];
    }
    /* 2-dic (Pablo: «pasada la hora, si no tiene lo suficiente para armar el prospecto, que pida
     * más datos»): en la charla que tomó Pablo, el pedido de lo que falta sale igual si él no
     * escribió en la última hora (no pisa nada de lo que está contestando). Lo demás (la
     * confirmación de la ficha) sigue en silencio, y con el bot apagado del todo no sale nada. */
    $pideFalta = $msgs && empty($cv['lead_creado']) && empty($cv['datos_demo_espera_wsp']);
    if ($callado && $pideFalta && !(is_array($cfg) && array_key_exists('activo', $cfg) && empty($cfg['activo']))
        && wabot_datos_demo_pablo_hace($cv, $ahora) >= wabot_datos_demo_espera_min($cfg) * 60) {
        $callado = false;
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($cv), 'motivo' => 'pide_falta_con_pablo']);
    }
    if ($callado) {
        if ($msgs && empty($cv['lead_creado']) && empty($cv['control_manual'])) $cv['handoff_pendiente'] = true;
        wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($cv), 'motivo' => 'callado', 'ficha' => !empty($cv['lead_creado']), 'sin_mandar' => count($msgs)]);
        $msgs = [];
    }
    $enviados = [];
    foreach ($msgs as $m) {
        $m = trim((string)$m);
        if ($m === '') continue;
        if (!wabot_seguimiento_validar_envio($cv, $cfg, $ahora, $tipoSalida, 'datos_demo') || wabot_ventana_restante($cv, $ahora) <= 0) break;
        if (wabot_enviar($cv, $m)) {
            $enviados[] = $m;
            $cv['auto_ultimo_ts'] = $ahora;
            wabot_conv_transcript($cv, 'bot', $m);
        }
    }
    wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($cv), 'minutos' => $desde > 0 ? round(($ahora - $desde) / 60) : null,
                                    'releido' => $releido, 'mensajes' => count($enviados), 'ficha' => !empty($cv['lead_creado'])]);
    unset($cv['datos_demo_anotado_pend']);   // la confirmación (o el pedido de lo que falta) ya reemplaza el acuse
    return $enviados;
}

/** De 23 a 8, hora argentina: el pedido de lo que falta no sale (12-dic). */
function wabot_datos_demo_es_de_noche($ahora) {
    // Las pruebas fijan el resultado (si no, dependerían de la hora en que se corren).
    if (isset($GLOBALS['WABOT_TEST_NOCHE'])) return (bool)$GLOBALS['WABOT_TEST_NOCHE'];
    $h = wabot_hora_local((int)$ahora);
    return $h >= 23 || $h < 8;
}

/** ¿Le toca el «Anotado!…»? Mandó datos, sigue la espera larga y ya lleva WABOT_DATOS_DEMO_ANOTADO_MIN sin escribir (2-dic). */
function wabot_datos_demo_anotado_toca($cv, $cfg, $ahora) {
    if (empty($cv['datos_demo_anotado_pend']) || !empty($cv['datos_demo_anotado_ts'])) return false;
    if (!wabot_datos_demo_espera_sigue($cv) || wabot_datos_demo_bot_callado($cv, $cfg)) return false;
    if (function_exists('wabot_seguimiento_freno') && wabot_seguimiento_freno($cv, $cfg, $ahora, 'entrega') !== '') return false;
    return $ahora - wabot_datos_demo_ultimo_cliente_ts($cv) >= WABOT_DATOS_DEMO_ANOTADO_MIN * 60;
}

/** Manda el acuse una sola vez. Devuelve los mensajes que salieron. */
function wabot_datos_demo_anotado_mandar(&$cv, $cfg, $ahora) {
    if (!wabot_seguimiento_validar_envio($cv, $cfg, $ahora, 'entrega', 'acuse_datos') || wabot_ventana_restante($cv, $ahora) <= 0) return [];
    $texto = trim((string)($cfg['datos_demo_anotado'] ?? ''));
    if ($texto === '') $texto = 'Anotado! Si tenés algo más para sumar (logo, fotos, colores), mandalo por acá. Te confirmo cuando arrancamos con la demo.';
    $texto = trim(wabot_personalizar($texto, $cv));
    if (!wabot_enviar($cv, $texto)) return [];
    unset($cv['datos_demo_anotado_pend']);
    $cv['datos_demo_anotado_ts'] = $ahora;
    $cv['auto_ultimo_ts'] = $ahora;
    wabot_conv_transcript($cv, 'bot', $texto);
    wabot_log('datos_demo_espera', ['clave' => wabot_conversation_key($cv), 'motivo' => 'anotado']);
    return [$texto];
}

/**
 * El cron: a las charlas anotadas (wabot_datos_demo_espera_marcar) cuyo cliente lleva
 * datos_demo_espera_min minutos sin escribir, les arma la ficha o les pide lo que
 * falta. Con $convs (pruebas) trabaja sobre esas charlas en memoria, sin lock ni disco.
 */
function wabot_datos_demo_espera_correr($cfg = null, $ahora = null, &$convs = null) {
    $cfg = $cfg ?? wabot_config_load();
    $ahora = $ahora ?? time();
    $res = ['revisadas' => 0, 'atendidas' => 0, 'detalle' => []];
    if (!wabot_datos_por_chat($cfg)) return $res + ['motivo' => 'apagado'];

    if ($convs !== null) {
        foreach ($convs as &$cv) {
            if (!wabot_datos_demo_espera_vencida($cv, $cfg, $ahora)) {
                if (wabot_datos_demo_anotado_toca($cv, $cfg, $ahora)) $res['detalle'][wabot_conversation_key($cv)] = wabot_datos_demo_anotado_mandar($cv, $cfg, $ahora);
                continue;
            }
            $res['revisadas']++;
            $res['detalle'][wabot_conversation_key($cv)] = wabot_datos_demo_espera_atender($cv, $cfg, $ahora);
            $res['atendidas']++;
        }
        unset($cv);
        return $res;
    }

    foreach (wabot_datos_demo_espera_indice() as $clave => $ts) {
        $clave = (string)$clave;
        if (stripos($clave, 'TEST') !== false && empty($GLOBALS['WABOT_TEST_SIN_RED'])) { wabot_datos_demo_espera_quitar($clave); continue; }
        $cv = wabot_conv_load($clave);
        if (!wabot_datos_demo_espera_sigue($cv)) {
            $lock = wabot_lock_tomar($clave);
            if (!$lock) continue;
            try {
                if (!wabot_datos_demo_espera_sigue(wabot_conv_load($clave))) wabot_datos_demo_espera_quitar($clave);
            } finally {
                wabot_lock_soltar($lock);
            }
            continue;
        }
        if (!wabot_datos_demo_espera_vencida($cv, $cfg, $ahora)) {
            if (!wabot_datos_demo_anotado_toca($cv, $cfg, $ahora)) continue;
            $lock = wabot_lock_tomar($clave);
            if (!$lock) continue;
            try {
                $cv = wabot_conv_load($clave);
                if (wabot_datos_demo_anotado_toca($cv, $cfg, $ahora) && !wabot_datos_demo_espera_vencida($cv, $cfg, $ahora)) {
                    $res['detalle'][$clave] = wabot_datos_demo_anotado_mandar($cv, $cfg, $ahora);
                    wabot_conv_save($cv);
                }
            } finally {
                wabot_lock_soltar($lock);
            }
            continue;
        }
        $res['revisadas']++;

        $lock = wabot_lock_tomar($clave);
        if (!$lock) continue;
        try {
            $cv = wabot_conv_load($clave);
            if (!wabot_datos_demo_espera_vencida($cv, $cfg, $ahora)) continue;
            $res['detalle'][$clave] = wabot_datos_demo_espera_atender($cv, $cfg, $ahora);
            wabot_conv_save($cv);
            $res['atendidas']++;
        } finally {
            wabot_lock_soltar($lock);
        }
    }
    return $res;
}

/* ──────────── Lo que manda después de armada la ficha (10-nov) ────────────
 *
 * GREY mandó el logo y la ficha se armó; a los 15 minutos llegó el brief entero (qué
 * ofrece de verdad, los colores, lo que quiere sí o sí) y quedó solo en el chat: la
 * demo iba a salir con «mis miniapp, mis libros» y «Colores: no eligió». Hasta que la
 * demo se entrega (y por WABOT_DATOS_DEMO_TARDE_HORAS), un mensaje con cuerpo que llega
 * después de la ficha se lee igual que los datos: lo que trae pisa lo anterior en la
 * charla, se anota «[Datos de la demo por chat: actualización]» y se completa la ficha
 * de `propuestas`. El bot no contesta (después de la ficha contesta Pablo): queda
 * pendiente para él. Un «ok», una pregunta corta o una foto no gastan una lectura.
 */
const WABOT_DATOS_DEMO_TARDE_HORAS = 72;

/**
 * Qué renglón del cliente es: su id de WhatsApp/Instagram o, si no lo trae, la hora y el
 * texto. No se cuentan renglones: el archivo de la charla guarda solo los últimos
 * WABOT_TRANSCRIPT_VIVO y, al recortarse, un contador dejaba de ver los mensajes nuevos.
 */
function wabot_datos_demo_fila_firma($fila) {
    $id = trim((string)($fila['id'] ?? ''));
    return $id !== '' ? 'id:' . $id : 'h:' . md5((int)($fila['ts'] ?? 0) . '|' . (string)($fila['t'] ?? ''));
}

/** La firma de lo último que escribió el cliente ('' si no escribió nada). */
function wabot_datos_demo_ultima_firma_cliente($conv) {
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $fila) {
        if (($fila['q'] ?? '') === 'cliente') return wabot_datos_demo_fila_firma($fila);
    }
    return '';
}

/** Fila del transcript desde la que hay que leer lo tardío: después de lo ya leído. */
function wabot_datos_demo_tarde_desde($conv) {
    $t = array_values((array)($conv['transcript'] ?? []));
    $firma = (string)($conv['datos_demo_tarde_firma'] ?? '');
    if ($firma !== '') {
        for ($i = count($t) - 1; $i >= 0; $i--) {
            if (($t[$i]['q'] ?? '') === 'cliente' && wabot_datos_demo_fila_firma($t[$i]) === $firma) return $i + 1;
        }
    }
    // Sin firma (fichas de antes) o con ese renglón ya fuera del archivo: desde la línea que anotó la ficha.
    $ultima = -1;
    foreach ($t as $i => $fila) {
        if (($fila['q'] ?? '') === 'sistema' && strpos((string)($fila['t'] ?? ''), '[Datos de la demo por chat') === 0) $ultima = $i;
    }
    // Si tampoco está, todo lo que queda en el archivo es posterior.
    return $ultima >= 0 ? $ultima + 1 : 0;
}

/**
 * ¿El nombre de la ficha ya no se puede cambiar? De ese nombre sale la carpeta de la demo
 * (wabot_slug_demo) y la presentación automática la busca por ahí: si la demo ya está publicada
 * y el cliente después escribe su marca de otra forma («GREY INOVACION» → «GREY INNOVACIÓN»), el
 * cambio dejaba a la presentación buscando una carpeta que no existe. Un nombre nuevo que da la
 * misma carpeta sí se acepta.
 */
function wabot_datos_demo_nombre_fijo($conv, $nuevo) {
    $actual = trim((string)($conv['nombre_negocio'] ?? ''));
    if ($actual === '' || !function_exists('wabot_slug_demo')) return false;
    $slug = (string)wabot_slug_demo($actual);
    if ($slug === '' || $slug === (string)wabot_slug_demo((string)$nuevo)) return false;
    if (isset($GLOBALS['WABOT_TEST_DEMO_PUBLICADA'])) return in_array($slug, (array)$GLOBALS['WABOT_TEST_DEMO_PUBLICADA'], true);
    return is_file(dirname(__DIR__) . '/demo/' . $slug . '/index.html');
}

/**
 * Lee lo que mandó después de la ficha y, si son datos, actualiza la charla y la
 * ficha. Devuelve true si cambió algo. Se llama en cada mensaje entrante (webhook),
 * con el bot prendido o apagado.
 */
function wabot_datos_demo_tardios(&$conv, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    if (!wabot_datos_por_chat($cfg)) return false;
    $recibido = (int)($conv['datos_recibidos_ts'] ?? 0);
    if ($recibido <= 0 || ($conv['origen_prediseno'] ?? '') !== 'chat' || empty($conv['lead_creado'])) return false;
    if ((int)($conv['presentado_ts'] ?? 0) > 0 || $ahora - $recibido > WABOT_DATOS_DEMO_TARDE_HORAS * 3600) return false;
    // Nada nuevo desde la última lectura (se compara el último renglón del cliente, no una cuenta).
    $firma = wabot_datos_demo_ultima_firma_cliente($conv);
    if ($firma === '' || $firma === (string)($conv['datos_demo_tarde_firma'] ?? '')) return false;

    $nuevo = wabot_datos_demo_texto_cliente($conv, wabot_datos_demo_tarde_desde($conv));
    // Sin cuerpo no hay datos que leer: se sigue juntando hasta que lo haya.
    if (mb_strlen(wabot_datos_demo_norm($nuevo)) < 40 && substr_count($nuevo, "\n") < 2) return false;
    $conv['datos_demo_tarde_firma'] = $firma;
    if (wabot_datos_demo_es_acuse_o_posterga($nuevo)) return false;

    $d = wabot_datos_demo_extraer($nuevo, $conv, $cfg);
    if ($d === null || empty($d['es_datos'])) return false;

    $cambios = [];
    $negocio = $d['nombre_negocio'] !== '' && function_exists('wabot_nombre_negocio_limpiar') ? wabot_nombre_negocio_limpiar($d['nombre_negocio']) : $d['nombre_negocio'];
    if ($negocio !== '' && $negocio !== trim((string)($conv['nombre_negocio'] ?? ''))) {
        if (wabot_datos_demo_nombre_fijo($conv, $negocio)) {
            $cambios[] = 'Nombre que escribió después: ' . $negocio . ' (la ficha conserva el anterior: su demo ya está publicada con ese nombre)';
        } else {
            $conv['nombre_negocio'] = $negocio;
            $cambios[] = 'Negocio: ' . $negocio;
        }
    }
    if ($d['resumen'] !== '' && $d['resumen'] !== trim((string)($conv['descripcion'] ?? ''))) { $conv['descripcion'] = $d['resumen']; $cambios[] = 'Resumen: ' . $d['resumen']; }
    if ($d['colores'] !== '' && $d['colores'] !== trim((string)($conv['colores'] ?? ''))) {
        $conv['colores'] = $d['colores'];
        $conv['colores_hex'] = function_exists('wabot_colores_a_hex') ? wabot_colores_a_hex($d['colores']) : null;
        $cambios[] = 'Colores: ' . $d['colores'];
    }
    $ig = wabot_datos_demo_instagram_usuario($d['instagram']);
    if ($ig !== '' && $ig !== trim((string)($conv['instagram'] ?? ''))) { $conv['instagram'] = $ig; $cambios[] = 'Instagram: instagram.com/' . $ig; }
    if ($d['referencia'] !== '' && $d['referencia'] !== trim((string)($conv['referencia'] ?? ''))
        && (!function_exists('wabot_referencia_utilizable') || wabot_referencia_utilizable($d['referencia']))) {
        $conv['referencia'] = $d['referencia']; $cambios[] = 'Referencia: ' . $d['referencia'];
    }
    if ($d['incluir'] !== '' && $d['incluir'] !== trim((string)($conv['incluir'] ?? ''))) { $conv['incluir'] = $d['incluir']; $cambios[] = 'Incluir sí o sí: ' . $d['incluir']; }
    if (!$cambios) return false;

    wabot_conv_transcript($conv, 'sistema', '[Datos de la demo por chat: actualización] ' . implode(' · ', $cambios));
    $conv['datos_demo_tarde_ts'] = $ahora;
    // El brief era de la charla de antes: se rearma con todo (si la IA no contesta, queda el anterior).
    if (function_exists('wabot_resumen_negocio')) {
        $brief = wabot_resumen_negocio($conv, $cfg);
        if (is_array($brief) && $brief) $conv['brief'] = $brief;
    }
    $ok = wabot_datos_demo_ficha_actualizar($conv, $cfg, $d);
    /* Con el bot siguiendo hasta la demo (11-nov) lo acusa el bot y la ficha ya quedó
     * al día: no es algo que Pablo tenga que contestar. Con el bot apagado, lo ve él. */
    if (empty($conv['control_manual']) && !empty($conv['bot_off'])) $conv['handoff_pendiente'] = true;
    wabot_log('datos_demo_tarde', ['clave' => wabot_conversation_key($conv), 'campos' => count($cambios), 'ficha' => $ok]);
    return true;
}

/**
 * Completa la ficha que ya existe con lo que llegó después. Sin login, las reglas de
 * `propuestas` solo dejan tocar algunos campos: el nombre, el rubro, los colores, el
 * Instagram y `objetivos` («Objetivos de la web»), que es donde va lo que no tiene
 * campo editable (qué ofrece, qué quiere incluir, la referencia). Con
 * currentDocument.exists: una ficha que Pablo ya procesó no se resucita.
 */
function wabot_datos_demo_ficha_actualizar(&$conv, $cfg, array $d) {
    $doc = trim((string)($conv['lead_doc'] ?? ''));
    if ($doc === '' || $doc === (string)($conv['lead_doc_borrado'] ?? '')) return false;
    $brief = is_array($conv['brief'] ?? null) ? $conv['brief'] : [];
    $rubro = trim((string)($brief['negocio'] ?? '')) ?: trim((string)($conv['descripcion'] ?? ''));
    $nota = ['Actualizó los datos por el chat después de armada la ficha.'];
    $ofrece = $d['resumen'] !== '' ? $d['resumen'] : trim((string)($brief['ofrece'] ?? ''));
    if ($ofrece !== '') $nota[] = 'Qué ofrece: ' . $ofrece;
    if (trim((string)($conv['incluir'] ?? '')) !== '') $nota[] = 'Incluir sí o sí: ' . trim((string)$conv['incluir']);
    if ($d['referencia'] !== '') $nota[] = 'Referencia: ' . $d['referencia'];
    $campos = [
        'nombre_negocio'   => ['stringValue' => (string)($conv['nombre_negocio'] ?? '')],
        'rubro'            => ['stringValue' => $rubro],
        'negocio_rubro'    => ['stringValue' => $rubro],
        'colores'          => ['stringValue' => (string)($conv['colores'] ?? '')],
        'color_principal'  => ['stringValue' => (string)($conv['colores_hex']['principal'] ?? '')],
        'color_secundario' => ['stringValue' => (string)($conv['colores_hex']['secundario'] ?? '')],
        'color_fondos'     => ['stringValue' => (string)($conv['colores_hex']['fondos'] ?? '')],
        'instagram'        => ['stringValue' => (string)($conv['instagram'] ?? '')],
        'objetivos'        => ['stringValue' => mb_substr(implode("\n", $nota), 0, 4000)],
        'updatedAt'        => ['timestampValue' => gmdate('Y-m-d\TH:i:s\Z')],
    ];
    $clave = wabot_conversation_key($conv);
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED']) || stripos($clave, 'TEST') !== false) {
        $GLOBALS['WABOT_TEST_DATOS_TARDE_PATCH'] = $campos;
        return true;
    }
    $mask = '';
    foreach (array_keys($campos) as $k) $mask .= '&updateMask.fieldPaths=' . $k;
    $ch = curl_init('https://firestore.googleapis.com/v1/' . $doc . '?key=' . WABOT_FIREBASE_API_KEY . $mask . '&currentDocument.exists=true');
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => 'PATCH',
        CURLOPT_POSTFIELDS => json_encode(['fields' => $campos], JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
    ]);
    $res  = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code >= 200 && $code < 300) return true;
    wabot_log('error', ['donde' => 'firestore_datos_tarde', 'clave' => $clave, 'doc' => $doc, 'http' => $code, 'res' => substr((string)$res, 0, 300)]);
    return false;
}

/* ──────────── Colores que no dijo (Pablo, 12-nov) ────────────
 *
 * «Si no pasa colores, que los saque del logo / instagram / facebook.» Antes quedaba
 * «A elección del diseñador» y la ficha se llenaba con un azul y un verde agua que la
 * IA inventaba a partir de ese texto (wabot_colores_a_hex): en 15 demos de octubre y
 * noviembre la paleta se terminó sacando a mano del logo. Ahora, en este orden: el
 * logo que mandó por el chat, la foto de perfil de su Instagram y la de su Facebook
 * (las dos suelen ser el logo). La imagen la mira Gemini; si no es de la marca (una
 * foto de la persona, un paisaje) se pasa a la siguiente, y si ninguna sirve queda
 * como antes. El texto dice de dónde salieron, así nadie los toma por elegidos.
 */
const WABOT_COLORES_IMAGEN_MAX_BYTES = 4000000;

/** Las imágenes que mandó y que son su logo (lo dijo él o la descripción lo ve), la última primero. */
function wabot_datos_demo_logos($conv) {
    $out = [];
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        $archivo = (string)($fila['media']['archivo'] ?? '');
        $clase = (string)($fila['media']['clase'] ?? '');
        if ($archivo === '' || !in_array($clase, ['imagen', 'documento'], true)) continue;
        if (!preg_match('/\blogos?\b/iu', (string)($fila['t'] ?? ''))) continue;
        $out[] = ['archivo' => $archivo, 'mime' => (string)($fila['media']['mime'] ?? '')];
    }
    return array_reverse($out);
}

/** El Facebook que pasó en la charla (facebook.com/… o fb.com/…), o ''. */
function wabot_datos_demo_facebook($conv) {
    $url = '';
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        if (preg_match('~(?:https?://)?(?:www\.|m\.|web\.)?(?:facebook|fb)\.com/[^\s"<>]+~i', (string)($fila['t'] ?? ''), $m)) $url = $m[0];
    }
    if ($url === '') return '';
    $url = rtrim($url, '.,;)');
    return preg_match('~^https?://~i', $url) ? $url : 'https://' . $url;
}

/**
 * La imagen de perfil de una página pública (og:image de Instagram o Facebook): [bytes, mime] o null.
 * A un navegador común Instagram le pide iniciar sesión; al lector de vistas previas de Meta le da
 * la foto de perfil.
 */
function wabot_datos_demo_imagen_perfil($url) {
    if (isset($GLOBALS['WABOT_TEST_IMAGEN_PERFIL'])) return call_user_func($GLOBALS['WABOT_TEST_IMAGEN_PERFIL'], $url);
    if (!empty($GLOBALS['WABOT_TEST_SIN_RED'])) return null;
    $get = function ($u) {
        $ch = curl_init($u);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 4,
            CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_TIMEOUT => 12,
            CURLOPT_USERAGENT => 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        ]);
        $res = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $tipo = (string)curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
        curl_close($ch);
        return [$code, (string)$res, $tipo];
    };
    [$code, $html] = $get($url);
    if ($code < 200 || $code >= 300 || !preg_match('~<meta[^>]+property="og:image"[^>]+content="([^"]+)"~i', $html, $m)) {
        wabot_log('colores_perfil', ['url' => mb_substr($url, 0, 120), 'http' => $code, 'og' => false]);
        return null;
    }
    [$code, $bytes, $tipo] = $get(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5));
    $mime = trim(explode(';', $tipo)[0]);
    if ($code < 200 || $code >= 300 || $bytes === '' || strlen($bytes) > WABOT_COLORES_IMAGEN_MAX_BYTES || strpos($mime, 'image/') !== 0) return null;
    return [$bytes, $mime];
}

/**
 * Los colores de la marca en una imagen (logo, foto de perfil), con Gemini:
 * ['texto' => 'bordó y dorado sobre crema', 'hex' => [principal, secundario, fondos]] o null
 * si no es una imagen de la marca o no se pudo.
 */
function wabot_colores_de_imagen($bytes, $mime, $origen) {
    if (isset($GLOBALS['WABOT_TEST_COLORES_IMAGEN'])) {
        $out = call_user_func($GLOBALS['WABOT_TEST_COLORES_IMAGEN'], $bytes, $mime, $origen);
    } else {
        $mime = trim(explode(';', (string)$mime)[0]);
        if (!$bytes || $mime === '' || !wabot_ia_disponible() || WABOT_GEMINI_KEY === 'COMPLETAR') return null;
        $prompt = "Sos diseñador web. Esta imagen es " . ($origen === 'logo' ? 'el logo que mandó un cliente' : "la foto de perfil de su $origen")
            . " y de acá salen los colores de su marca para armarle la web.\n"
            . "Devolvé SOLO este JSON:\n"
            . "{\"es_marca\":true,\"colores\":\"…\",\"principal\":\"#RRGGBB\",\"secundario\":\"#RRGGBB\",\"fondos\":\"#RRGGBB\"}\n"
            . "- es_marca: true si es un logo, un isotipo o una pieza gráfica de la marca; false si es una foto de una persona, un paisaje, un producto suelto o algo sin identidad de marca.\n"
            . "- colores: los colores de la marca en palabras, cortos (por ejemplo \"bordó y dorado sobre crema\"). No cuentes el fondo de la foto ni sombras.\n"
            . "- principal: el color más característico de la marca. secundario: el que lo acompaña (si hay uno solo, uno que combine).\n"
            . "- fondos: el fondo de la web, un neutro muy claro que combine; oscuro solo si la marca es claramente sobre negro.";
        $body = json_encode([
            'contents' => [['parts' => [['text' => $prompt], ['inlineData' => ['mimeType' => $mime, 'data' => base64_encode($bytes)]]]]],
            'generationConfig' => ['temperature' => 0, 'responseMimeType' => 'application/json', 'maxOutputTokens' => 2000],
        ], JSON_UNESCAPED_UNICODE);
        [$code, $res] = wabot_gemini_post(wabot_gemini_modelo(), $body, 30);
        if ($code < 200 || $code >= 300 || !$res) {
            wabot_log('error', ['donde' => 'colores_imagen', 'origen' => $origen, 'http' => $code]);
            wabot_ia_reportar_error('colores_imagen', $code);
            return null;
        }
        wabot_ia_reportar_ok();
        $j = json_decode((string)$res, true);
        $txt = '';
        foreach ((array)($j['candidates'][0]['content']['parts'] ?? []) as $parte) {
            if (empty($parte['thought'])) $txt .= (string)($parte['text'] ?? '');
        }
        $out = json_decode(trim($txt), true);
    }
    if (!is_array($out) || empty($out['es_marca'])) return null;
    $texto = trim((string)preg_replace('/\s+/u', ' ', (string)($out['colores'] ?? '')));
    $hex = [];
    foreach (['principal', 'secundario', 'fondos'] as $k) {
        $v = strtoupper(trim((string)($out[$k] ?? '')));
        if (!preg_match('/^#[0-9A-F]{6}$/', $v)) return null;
        $hex[$k] = $v;
    }
    if ($texto === '') return null;
    return ['texto' => mb_substr($texto, 0, 160), 'hex' => $hex];
}

/** Los bytes de una imagen que mandó el cliente (wabot/data/media/<clave>/<archivo>), o null. */
function wabot_datos_demo_media_bytes($clave, $archivo) {
    if (isset($GLOBALS['WABOT_TEST_MEDIA_BYTES'])) return call_user_func($GLOBALS['WABOT_TEST_MEDIA_BYTES'], $clave, $archivo);
    $ruta = WABOT_DATA . '/media/' . preg_replace('/[^0-9A-Za-z]/', '', (string)$clave) . '/' . basename((string)$archivo);
    if (!is_file($ruta) || filesize($ruta) > WABOT_COLORES_IMAGEN_MAX_BYTES) return null;
    $b = @file_get_contents($ruta);
    return $b === false || $b === '' ? null : $b;
}

/** Los colores que no dijo, del logo, su Instagram o su Facebook: ['origen', 'texto', 'hex'] o null. */
function wabot_datos_demo_colores_sacados($conv) {
    $clave = wabot_conversation_key($conv);
    $mimes = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'pdf' => 'application/pdf'];
    foreach (array_slice(wabot_datos_demo_logos($conv), 0, 2) as $l) {
        $ext = strtolower(pathinfo($l['archivo'], PATHINFO_EXTENSION));
        $mime = $mimes[$ext] ?? '';
        if ($mime === '') continue;
        $bytes = wabot_datos_demo_media_bytes($clave, $l['archivo']);
        $c = $bytes ? wabot_colores_de_imagen($bytes, $mime, 'logo') : null;
        if ($c) { wabot_log('colores_sacados', ['clave' => $clave, 'origen' => 'logo', 'colores' => $c['texto']]); return ['origen' => 'logo'] + $c; }
    }
    $redes = [];
    $ig = trim((string)($conv['instagram'] ?? ''));
    if ($ig !== '') $redes['Instagram'] = 'https://www.instagram.com/' . rawurlencode($ig) . '/';
    $fb = wabot_datos_demo_facebook($conv);
    if ($fb !== '') $redes['Facebook'] = $fb;
    foreach ($redes as $origen => $url) {
        $img = wabot_datos_demo_imagen_perfil($url);
        $c = $img ? wabot_colores_de_imagen($img[0], $img[1], $origen) : null;
        if ($c) { wabot_log('colores_sacados', ['clave' => $clave, 'origen' => $origen, 'colores' => $c['texto']]); return ['origen' => $origen] + $c; }
    }
    return null;
}

/* ──────────── Fichas que quedaron sin armar (Pablo, 12-nov) ────────────
 *
 * Dos charlas dieron lo suyo antes de los arreglos del 11-nov y quedaron sin ficha:
 * Carpintería IAN mandó fotos y un flyer con el nombre y los servicios, pero la
 * descripción del flyer salió cortada y el nombre no se leyó; Mica pidió la demo con
 * contenido de ejemplo y eso todavía no armaba ficha. Pablo: «quiero que armes vos
 * esas fichas». Los datos los leí de la charla y del flyer (no son de la IA); el
 * cron los pasa por wabot_datos_demo_completar() una sola vez, como cuando el bot
 * arma una ficha, y al cliente no se le escribe nada. Ya armadas, la lista puede
 * vaciarse: con la ficha creada o la marca `datos_demo_rehecho_ts` no se repite.
 */
const WABOT_DATOS_DEMO_REHACER = [
    '5491178242382' => [
        'nombre_negocio' => 'Carpintería IAN',
        'resumen' => 'Carpintería que está por abrir: muebles a medida, muebles de pino, reparaciones, placares y estanterías, mesas y sillas, muebles para el hogar. Lema de su flyer: «Calidad, diseño y compromiso en cada trabajo» y «Hacemos realidad tus proyectos».',
        'referencia' => '',
        'incluir' => 'Datos de su flyer: WhatsApp 11 7824-2382, llamadas 11 2356-0595, dirección Av. Francia y Madame Curie 5034. Mandó 7 imágenes: el flyer con el logo (sello «Carpintería IAN» con dos martillos cruzados) y fotos de sus muebles; una es una captura de la cuenta de Instagram taller.baum (mesa con enfriador de bebidas), de referencia, no es suya. No tiene Instagram.',
    ],
    '5493416422669' => [
        'pide_ejemplo' => true,
        'resumen' => 'Emprendimiento de macramé: tienda online para mostrar y vender sus productos.',
    ],
    /* 12-nov, las dos que nos dejaron elegir (wabot_datos_demo_delega): juri, ventanas, y la
     * librería que mandó a su Instagram. Pablo: «Sí, armalas». */
    '5493885907688' => [
        'resumen' => 'Emprendimiento de ventanas: tienda online para mostrar las ventanas con fotos, modelos y precios.',
        '_delega' => 'Pueden elegir a lazsr ustedes? / Bien entonces asi',
    ],
    '5493874597107' => [
        'resumen' => 'Venta de libros: quiere una tienda online para empezar a extenderse más allá de Instagram.',
        'instagram' => 'fueradecontexto.26',
        '_delega' => 'pero en el ig encontraran todo',
    ],
    /* 3-dic, las dos del export del 1 al 3-dic que dieron lo suyo y quedaron sin ficha (Pablo:
     * «fijate en admin si está creado el prospecto… arreglá lo que haya que arreglar»).
     * El Ángel Libros dijo que todavía no tiene nombre (wabot_datos_demo_sin_nombre); Laura
     * Frattari quiere una demo de ejemplo para mostrarle al marido, que es el interesado. */
    '5491150129526' => [
        'resumen' => 'Venta de libros: jurídicos, derecho, historia, religión y en general. Tienda online para vender libros con carrito y pago desde la web.',
        'colores' => 'Morado de fondo (lo eligió él)',
        'incluir' => 'Todavía no tiene nombre ni Instagram: dijo «No hay nombre todavía ni Instagram». Su perfil de WhatsApp dice «El Angel Libros Francisco».',
        '_sin_nombre' => 'No hay nombre todavía ni Instagram',
    ],
    '5493512045818' => [
        'pide_ejemplo' => true,
        'resumen' => 'Construcción, remodelaciones e impermeabilización: web para ofrecer los trabajos, con fotos y contacto por WhatsApp.',
        'incluir' => 'Escribió Laura, la esposa: «Si podés armarme algo así vemos y lo confirmo con mi marido». El interesado es el marido (351 642-4252): pasó su contacto y dijo que él manda fotos y lo que haga falta. Sin nombre del negocio todavía: contenido de ejemplo.',
    ],
];

/** Arma la ficha de una charla con datos ya leídos, sin escribirle al cliente. true si quedó creada. */
function wabot_datos_demo_rehacer(&$conv, array $datos, $cfg, $ahora = null) {
    $ahora = $ahora ?? time();
    if (!empty($conv['lead_creado']) || !empty($conv['datos_demo_rehecho_ts']) || !empty($conv['presentado_ts'])) return false;
    if ((int)($conv['datos_demo_ficha_fallos'] ?? 0) >= 6) return false;
    $d = wabot_datos_demo_normalizar(['es_datos' => true] + $datos);
    if ($d['pide_ejemplo']) $d['_ejemplo'] = true;
    if (!empty($datos['_delega'])) $d['_delega'] = (string)$datos['_delega'];
    if (!empty($datos['_sin_nombre'])) $d['_sin_nombre'] = (string)$datos['_sin_nombre'];
    wabot_datos_demo_completar($conv, $d, $cfg, $ahora);   // la confirmación no se manda
    if (empty($conv['lead_creado'])) {
        // Firestore no la creó: la reintenta este mismo cron, no el de la espera (ese le escribiría).
        unset($conv['datos_demo_parcial'], $conv['datos_demo_espera_ts'], $conv['datos_demo_leido_filas']);
        wabot_datos_demo_espera_quitar(wabot_conversation_key($conv));
        return false;
    }
    $conv['datos_demo_rehecho_ts'] = $ahora;
    wabot_log('datos_demo_rehecha', ['clave' => wabot_conversation_key($conv), 'negocio' => (string)($conv['nombre_negocio'] ?? ''), 'doc' => (string)($conv['lead_doc'] ?? '')]);
    return true;
}

function wabot_datos_demo_rehacer_correr($cfg = null, $ahora = null) {
    $res = [];
    foreach (WABOT_DATOS_DEMO_REHACER as $clave => $datos) {
        $clave = (string)$clave;
        $cv = wabot_conv_load($clave);
        if (!empty($cv['lead_creado']) || !empty($cv['datos_demo_rehecho_ts']) || empty($cv['transcript'])) continue;
        $cfg = $cfg ?? wabot_config_load();
        $lock = wabot_lock_tomar($clave);
        if (!$lock) continue;
        try {
            $cv = wabot_conv_load($clave);
            $res[$clave] = wabot_datos_demo_rehacer($cv, $datos, $cfg, $ahora);
            wabot_conv_save($cv);
        } finally {
            wabot_lock_soltar($lock);
        }
    }
    return $res;
}
