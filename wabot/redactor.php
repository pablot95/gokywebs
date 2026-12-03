<?php
/**
 * wabot/redactor.php — el borde común por donde entra cada mensaje del cliente.
 *
 * Acá viven los cortes deterministas que valen en cualquier fase (la charla
 * dada de baja, el pedido de una persona, las dudas de pago con respuesta
 * fija, el post-demo, el formulario ya mandado…). Lo que no se resuelve acá
 * sigue, antes del precio y en modo openai, a OpenAI (wabot_ia_turno en ia.php:
 * conversa y decide cuándo cotizar); si no le toca o no pudo, al motor de reglas
 * (wabot_engine), que clasifica el mensaje y contesta con los textos fijos de
 * textos.php. Todo lo que sale al cliente pasa después por wabot_salida_preparar().
 */

require_once __DIR__ . '/engine.php';   // engine.php ya trae lib.php
require_once __DIR__ . '/postprecio.php';
// El flujo comercial unificado y el modo de sugerencias (plan del 9-oct-2026).
require_once __DIR__ . '/sugerencias.php';   // trae comercial.php
require_once __DIR__ . '/onboarding.php';    // después del pago: el bot pide lo que falta para la web (1-nov)

/* ── Después del precio: una sola respuesta (Pablo, 18-sep) ──────────────────
 *
 * El turno del precio termina con la oferta del primer diseño ("Querés que lo
 * armemos?"). Lo que el cliente conteste ahí es lo último que maneja el bot:
 *   - un sí → el formulario, y se calla;
 *   - cualquier otra cosa (una pregunta, un "no", un "lo pienso", una foto)
 *     → silencio: la contesta Pablo, que ve el chat como pendiente.
 * Antes el bot mandaba el formulario pegado al precio y se apagaba en el mismo
 * turno: el cliente recibía el monto y una tarea al mismo tiempo. */

/** ¿La respuesta trae una pregunta? Sin "?" también: "cómo sigo", "cuánto tarda". */
function wabot_oferta_diseno_pregunta($texto) {
    $crudo = trim((string)$texto);
    if (mb_strpos($crudo, '?') !== false || mb_strpos($crudo, '¿') !== false) return true;
    // "Cuando quieras" y "como te parezca" aceptan, no preguntan.
    $t = preg_replace('/\b(cuando|como) (quieras|quieran|puedas|puedan|gustes|gusten|te parezca|les parezca|sea)\b/u', ' ',
        wabot_normalizar_frase($crudo));
    return (bool)(
        preg_match('/\b(como|cuanto|cuanta|cuantos|cuantas|cuando|donde|cual|cuales|quien|por que)\b/u', $t)
        // "Que diferencia hay entre el anual y el pago único" y la "q" abreviada (2-oct).
        || preg_match('/\b(que|q)\s+(precio|valor|costo|incluye|incluyen|necesito|necesitas|necesitan|tengo que|hay que|datos|pasa|diferencia|diferencias)\b/u', $t)
        || preg_match('/\b(se puede|se pueden|puedo|podes|podria|podrian|hay forma|es posible|me decis|me podes decir'
            . '|queria saber|quisiera saber|necesito saber|una consulta|una pregunta|una duda|tengo dudas)\b/u', $t)
    );
}

/**
 * ¿Dijo que sí al primer diseño? Un sí limpio: sin pregunta, sin condición y
 * sin postergar. Elegir una forma de pago en afirmativo ("vamos con el
 * mensual") también es avanzar. Lo dudoso NO es un sí: va a Pablo, que es
 * quien cierra; mandarle el formulario a alguien que no lo pidió es peor que
 * hacerlo esperar unos minutos.
 *
 * 2-oct, charlas del 11-sep al 2-oct: de 90 síes reales, 31 se quedaban sin el
 * formulario ("Sería bueno", "Si porfavor", "Diseño y construcción // Dale",
 * "Si te paso el logo", "Mi tienda se llama… // Dale!"). Ninguna respuesta que
 * no era un sí pasaba, y eso se mantiene: lo que se suma son formas de decir
 * que sí, nunca un "no", un "lo pienso" o una pregunta de verdad.
 */
function wabot_oferta_diseno_aceptada($texto) {
    if (trim((string)$texto) === '') return false;
    $crudo = wabot_oferta_diseno_limpiar($texto);
    if ($crudo === '') return false;   // solo un adjunto sin texto
    if (wabot_oferta_diseno_aceptada_frase($crudo)) return true;
    $t = wabot_normalizar_frase($crudo);
    if ($t === '' || wabot_oferta_diseno_frena($t)) return false;
    if (wabot_handoff_causa_explicita($crudo) === 'pide_humano' || wabot_pide_llamada($crudo)) return false;
    // "Ok // Gracias" en dos mensajes sigue siendo agradecer, no aceptar.
    if (preg_match('/\bgracias\b/u', $t)
        && !preg_match('/\b(si+|dale|quiero|queremos|arm\w+|avancemos|me interesa|de una|obvio|por ?favor|porfa)\b/u', $t)) return false;
    /* Lo que sigue no tiene ningún "no", "lo pienso", "mañana" ni pedido de
     * una persona en todo el texto (2-oct, charlas del 11-sep al 2-oct). */
    // Un sí que arranca la frase y después cuenta el plan: "Si por ahora mensual, la idea es…".
    if (mb_strlen($t) > 160) return preg_match('/^(si+|dale)\b/u', $t) && !wabot_oferta_diseno_pregunta_real($crudo);
    // "Que necesitás para hacerlo", "si porfavor // que datos necesitas te paso": el formulario lo contesta.
    if (wabot_oferta_diseno_pide_requisitos($crudo)) return true;
    if (wabot_oferta_diseno_pregunta_real($crudo)) return false;
    if (wabot_oferta_diseno_si_corto($t)) return true;
    // Renglón por renglón: el rubro o el nombre en uno y el sí en otro ("Diseño y construcción // Dale").
    $renglones = array_values(array_filter(preg_split('/\R/u', $crudo), fn($r) => wabot_normalizar_frase($r) !== ''));
    if (count($renglones) > 1) {
        foreach ($renglones as $r) {
            if (wabot_oferta_diseno_aceptada_frase($r) || wabot_oferta_diseno_si_corto(wabot_normalizar_frase($r))) return true;
        }
    }
    // Termina en un sí pelado: "Gracias por la atención ❤️ si", "[sticker] 👍🏻 si". "Y si", "depende si" no.
    return mb_strlen($t) <= 60 && (bool)preg_match('/(^|\s)(si+|dale)$/u', $t)
        && !preg_match('/\b(y|o|ver|depende|solo|sino|que|q|como|igual|capaz|quizas)\s+si+$/u', $t);
}

/**
 * El texto listo para leer el sí (2-oct, charlas del 11-sep al 2-oct). Saca lo
 * que parece pregunta o freno y no lo es: el "?" de un link de Instagram, las
 * marcas de adjunto, "si no es molestia", "sí, cómo no", "y puedo pagar por
 * mes", "podría ser…", "mi tienda se llama…" (que el freno de "llamada"
 * leía como pedir que lo llamen) y "para ver cómo sería".
 */
function wabot_oferta_diseno_limpiar($texto) {
    $x = trim((string)$texto);
    $x = preg_replace('~https?://\S+|www\.\S+~iu', ' ', $x);
    $x = preg_replace('/\[(audio|video|imagen|foto|sticker|documento|archivo)\]|\[adjunto:[^\]]*\]/iu', ' ', $x);
    $x = preg_replace('/\bs[ií] no es (mucha )?molestia\b/iu', ' ', $x);
    $x = preg_replace('/\bc[oó]mo no\b(?=\s*([!.,…]|$))/imu', 'claro', $x);
    $x = preg_replace('/\by puedo pagar\b/iu', 'y pago', $x);
    $x = preg_replace('/\bpodr[ií]a ser\b(?=\s*([!.,…]|$))/imu', ' ', $x);
    $x = preg_replace('/\b(se llama|se llaman|me llamo|nos llamamos)\b/iu', 'es', $x);
    return trim(preg_replace('/[ \t]+/u', ' ', $x));
}

/**
 * ¿Pregunta de verdad? "Así veo cómo queda" no pregunta nada (28-sep,
 * simulación: el corralón que pidió "armame el diseño así veo cómo queda" se
 * quedó sin el link); "para ver cómo sería" tampoco (2-oct).
 */
function wabot_oferta_diseno_pregunta_real($crudo) {
    return wabot_oferta_diseno_pregunta(preg_replace('/\b(ver|veo|vea|verlo|verla|mirar|miro)\s+(c[oó]mo)\s+(queda|quedaria|quedar[ií]a|quedan'
        . '|quedarian|quedar[ií]an|sale|saldria|saldr[ií]a|seria|ser[ií]a|es)\b/iu', ' ', (string)$crudo));
}

/**
 * ¿Posterga, pone un pero o pide una persona? Vale para todo el texto: con
 * cualquiera de estas en algún renglón, el sí no es limpio y va a Pablo. Se
 * suman (2-oct, charlas del 11-sep al 2-oct) los "lo converso con mi equipo",
 * "déjame analizar", "ahora veo y me comunico", "cuando junte el dinero", "lo
 * decidimos con mi esposa".
 */
function wabot_oferta_diseno_frena($t) {
    return (bool)(
        preg_match('/\b(no|nop|todavia|aun no|mas adelante|pensar\w*|pienso|consult\w*|hablarlo|charlarlo|despues|luego'
            . '|te aviso|le aviso|les aviso|te confirmo|te digo|lo veo|ahora veo|dejame ver|a ver|caro|pero|aunque|primero'
            . '|convers\w*|analiz\w*|hablo|hablamos|charlo|charlamos|cuando (tenga|tengamos|pueda|podamos|cobre|junte)|una vez que'
            . '|socio|socia|socios|esposa|esposo|pareja|mi equipo|mi gente|me contacto|los contacto|te vuelvo|vuelvo a)\b/u', $t)
        // "Dale, te vuelvo a escribir más tarde / mañana" posterga, no acepta (28-sep, Ale).
        || preg_match('/\b(mas tarde|manana|pasado manana|otro dia|otro momento|la semana que viene|el finde|vuelvo a escribir|te escribo|les escribo'
            . '|me vuelvo a comunicar|me comunico|te hablo|les hablo|te contacto|vuelvo a contactar)\b/u', $t)
        // Pedir una persona o una llamada no es aceptar el diseño. "Se llama" ya lo sacó wabot_oferta_diseno_limpiar().
        || preg_match('/\b(hablar|charlar|llam(?!a\b|an\b)\w+|persona|humano|asesor)\b/u', $t)
    );
}

/**
 * Lo único que pregunta es qué hace falta para el diseño (2-oct, charlas del
 * 11-sep al 2-oct): "Que necesitas para realizar el diseño de prueba", "Sii //
 * Q necesitan". El formulario es justamente esa respuesta. Si además pregunta
 * otra cosa (el precio, la diferencia entre planes) o lo que necesita es para
 * pagar o contratar, no: va a Pablo.
 */
function wabot_oferta_diseno_pide_requisitos($crudo) {
    $patron = '/\b(que|q)\s+((datos|info\w*|informacion|requisitos|material|cosas)\s+)?(necesit\w+|tengo que (pasar|mandar|enviar)\w*'
        . '|tendria que (pasar|mandar|enviar)\w*|hay que (pasar|mandar|enviar))\b[^?\n]*\??/iu';
    if (!preg_match_all($patron, $crudo, $m)) return false;
    foreach ($m[0] as $pedido) {
        if (preg_match('/\b(pag\w*|precio|cost\w*|sale|cuota\w*|plan|abon\w*|contrat\w*|factur\w*)\b/u', wabot_normalizar_frase($pedido))) return false;
    }
    $resto = preg_replace($patron, ' ', $crudo);
    if (wabot_normalizar_frase($resto) === '') return true;
    if (wabot_oferta_diseno_pregunta_real($resto)) return false;
    foreach (preg_split('/\R/u', $resto) as $r) {
        $tr = wabot_normalizar_frase($r);
        if ($tr !== '' && (wabot_oferta_diseno_aceptada_frase($r) || wabot_oferta_diseno_si_corto($tr))) return true;
    }
    return false;
}

/** Formas cortas del sí que el resto no tomaba (2-oct, charlas del 11-sep al 2-oct). Recibe la frase normalizada. */
function wabot_oferta_diseno_si_corto($t) {
    return (bool)preg_match(
        '/^(si+ )*(por ?favor|porfa|por fa)$'                       // "Por favor .", "Si porfavor"
        . '|^si+$|^sip$|^(si+ )?claro$'                              // "Siiii"
        . '|^(si+ )?seria (bueno|genial|ideal|buenisimo|excelente)$' // "Si sería bueno"
        . '|\bme parece (perfecto|genial|excelente|buenisimo|bien)\b|^si+ me parece\b'
        . '|^(si+ )?(te|les) (paso|mando|envio) (el logo|los datos|fotos|las fotos|info|la info|el ig)\b'
        . '|\bsin (cargo|compromiso) si+$'                          // "Sisi es sin compromiso si"
        . '|^(si+ )?(seria|va a ser|prefiero|elijo) (el |un |con )?(plan )?(anual|mensual|pago unico)$'
        . '|\bme (gustaria|guataria) ver (de )?(que|q) se trata\b'
        . '|^(si+ |dale |ok )*mostrame( x favor| por favor| porfa)?$/u', $t);
}

/** El sí de una frase ya limpia: el detector de siempre (18 al 28-sep). */
function wabot_oferta_diseno_aceptada_frase($crudo) {
    $crudo = trim((string)$crudo);
    if ($crudo === '') return false;
    if (wabot_oferta_diseno_pregunta_real($crudo)) return false;
    $t = wabot_normalizar_frase($crudo);
    // Sin letras: un 👍 o un 👌 solos son un sí; cualquier otro emoji, no.
    if ($t === '') return wabot_acepta_demo($crudo);
    if (mb_strlen($t) > 160) return false;
    /* Pedir ver el diseño con todas las letras es aceptarlo, aunque deje el
     * plan para después (28-sep: "me interesa ver el primer diseño, después
     * elegiría el plan mensual", "quería ver cómo quedaría y el viernes te
     * confirmo"). Lo que posterga es el pago, no el diseño. Un no, una duda
     * o un "es caro" siguen yendo a Pablo. */
    if (wabot_oferta_diseno_pide_verlo($t)
        && !preg_match('/\b(no|nop|pensar\w*|pienso|consult\w*|hablarlo|charlarlo|caro|aunque)\b/u', $t)) return true;
    // "Sí me interesa, pero recién cobro el viernes": el diseño es gratis, lo que espera es el pago.
    if (preg_match('/^(si+|dale|si dale|si me interesa|me interesa)\b/u', $t)
        && preg_match('/\b(cobro|cobre|cobrar|me pagan|me depositan|sueldo|plata|pagar|pago|pague|abonar|abono)\b/u', $t)
        && !preg_match('/\b(no|nop|pensar\w*|pienso|consult\w*|hablarlo|charlarlo|caro|aunque)\b/u', $t)) return true;
    // Un no, un "lo pienso", un "mañana" o pedir una persona: va a Pablo.
    if (wabot_oferta_diseno_frena($t)) return false;
    // Agradecer no es aceptar: "ok gracias", "perfecto, gracias".
    if (preg_match('/\bgracias\b/u', $t)
        && !preg_match('/\b(si+|dale|quiero|queremos|arm\w+|avancemos|me interesa|de una|obvio|por favor|porfa)\b/u', $t)) return false;
    if (wabot_handoff_causa_explicita($crudo) === 'pide_humano' || wabot_pide_llamada($crudo)) return false;
    if (wabot_modalidad_elegida_en($crudo, true) !== null && wabot_texto_rechaza_una_forma($crudo) === null) return true;
    if (wabot_acepta_demo($crudo)) return true;
    return (bool)preg_match('/^(si+ )?(dale )?(quiero|queremos)( (eso|el diseno|el primer diseno|verlo|verla|avanzar|arrancar|empezar))?$'
        . '|^(si+ )?(dale )?(armalo|armenlo|armala|armenla|hacelo|haganlo|preparalo|preparenlo|mandalo|mandamelo)\b'
        . '|\b(el|un|mi) (primer )?diseno\b|\bsi+ (quiero|dale|claro|obvio|por favor|porfa|me interesa)\b'
        . '|\b(me interesa|me encanta|me encantaria|me gustaria|me cierra|me sirve|me parece bien|quiero avanzar|queremos avanzar'
        . '|avancemos|arranquemos|empecemos|hagamoslo|vamos con eso|vamos adelante)\b/u', $t);
}

/**
 * ¿Pide ver el diseño con todas las letras? "Armame el diseño", "me interesa
 * verlo", "quiero ver cómo queda", "hacelo así lo veo", "mandame la muestra"
 * (28-sep). Recibe la frase ya normalizada; tolera "keria" y "kiero".
 */
function wabot_oferta_diseno_pide_verlo($t) {
    $quiere = '(quiero|quisiera|queria|kiero|keria|kisiera|me gustaria|me interesa|me encantaria|necesito|dale|si)';
    $cosa = '(diseno|disenio|demo|muestra|boceto|modelo|prediseno)';
    return (bool)(
        preg_match('/\b' . $quiere . ' (ver|verlo|verla|mirarlo|mirarla)\b/u', $t)
        || preg_match('/\bver (el |la |un |una )?(primer |primera )?' . $cosa . '\b/u', $t)
        || preg_match('/\bver como (queda|quedaria|quedan|quedarian)\b/u', $t)
        || preg_match('/\b(arma|armame|armanos|armen|armenme|arme|hace|haceme|haganme|manda|mandame|mandanos|pasame|pasanos|prepara|preparame|preparen|preparenme)'
            . ' (el |la |un |una |me |nos )?(primer |primera )?' . $cosa . '\b/u', $t)
        || preg_match('/\b(armalo|armala|armenlo|armenla|hacelo|hacela|haganlo|haganla|mandalo|mandala|mandamelo|mandamela|preparalo|preparala)\b.{0,12}\basi (lo |la )?veo\b/u', $t)
        || (preg_match('/\b(asi|para) (lo |la )?(veo|vemos|ver)\b/u', $t) && preg_match('/\b(arm|hac|mand|prepar)\w*/u', $t))
    );
}

/** Cierra la espera sin contestar: el chat queda pendiente para Pablo. */
function wabot_oferta_diseno_cerrar(&$conv, $motivo = 'respuesta') {
    $conv['oferta_diseno_ts'] = 0;
    $conv['oferta_diseno_cerrada_ts'] = time();
    wabot_evento_sesion($conv, 'post_precio_para_pablo', ['motivo' => $motivo]);
    wabot_cotizacion_finalizar($conv);
}

/**
 * El sí que llega un mensaje tarde (28-sep, simulación del pintor): preguntó
 * "puedo ver el diseño primero?", la espera se cerró para Pablo, y lo
 * siguiente fue "quería ver cómo quedaría y el viernes te confirmo". Si Pablo
 * todavía no escribió, ese sí también se lleva el formulario: reabre la
 * espera y la contesta wabot_oferta_diseno_responder(). Lo llaman el webhook
 * (antes del corte por bot_off) y wabot_responder().
 */
function wabot_oferta_diseno_reabrir(&$conv, $texto) {
    $cerrada = (int)($conv['oferta_diseno_cerrada_ts'] ?? 0);
    if ($cerrada <= 0 || time() - $cerrada > 72 * 3600) return false;
    if (empty($conv['bot_off']) || ($conv['cierre'] ?? '') !== 'cotizacion_final' || !empty($conv['control_manual'])) return false;
    if (!empty($conv['link_form_enviado']) || !empty($conv['lead_creado'])
        || (int)($conv['form_completado_ts'] ?? 0) > 0 || !empty($conv['presentado_ts'])) return false;
    // Si Pablo ya contestó, la charla es suya.
    foreach ((array)($conv['transcript'] ?? []) as $t) {
        if (($t['q'] ?? '') === 'humano' && (int)($t['ts'] ?? 0) >= $cerrada) return false;
    }
    if (!wabot_oferta_diseno_aceptada($texto)) return false;
    $conv['bot_off'] = false;
    $conv['cierre'] = null;
    $conv['oferta_diseno_ts'] = time();
    $conv['oferta_diseno_cerrada_ts'] = 0;
    wabot_evento_sesion($conv, 'primer_diseno_aceptado_tarde');
    return true;
}

/** La respuesta a la oferta del primer diseño, o null si no se está esperando. */
function wabot_oferta_diseno_responder($texto, &$conv, $cfg) {
    if (empty($conv['oferta_diseno_ts'])) return null;
    // Con el formulario ya mandado o completado, la oferta quedó atrás.
    if (!empty($conv['link_form_enviado']) || !empty($conv['lead_creado'])
        || (int)($conv['form_completado_ts'] ?? 0) > 0 || !empty($conv['presentado_ts'])) {
        $conv['oferta_diseno_ts'] = 0;
        return null;
    }
    // Si eligió cómo pagar, queda anotado igual: viaja al boceto.
    wabot_modalidad_anotar($texto, $conv, $cfg);
    /* "Son 2 tiendas, la mía y la de mi esposo" (28-sep, Ponte Bella): se
     * cotizan las dos con el descuento y se sigue esperando el sí. */
    $segunda = empty($conv['dos_webs']) ? wabot_pide_segunda_web($texto, $conv) : null;
    if ($segunda !== null && !empty($conv['tipo'])) return wabot_precio_dos((string)$conv['tipo'], $segunda, $conv, $cfg);
    if (wabot_oferta_diseno_aceptada($texto)) {
        $form = wabot_oferta_diseno_form_texto($conv, $cfg);
        if ($form !== '') {
            $conv['oferta_diseno_ts'] = 0;
            $conv['link_form_enviado'] = true;
            $conv['esProspecto'] = true;
            wabot_evento_sesion($conv, 'primer_diseno_aceptado');
            wabot_cotizacion_finalizar($conv);
            wabot_prospecto_sincronizar($conv);
            return [$form];
        }
    }
    wabot_oferta_diseno_cerrar($conv);
    return [];
}

function wabot_prospecto_acepta($texto, $conv) {
    if (empty($conv['precio_dado']) || !empty($conv['presentado_ts']) || !empty($conv['form_completado_ts'])) return false;
    /* La misma limpieza que la oferta del primer diseño (2-oct, charlas del
     * 11-sep al 2-oct): el "?" de un link, "si no es molestia" o "se llama"
     * no son preguntas ni frenos. Los frenos de acá siguen siendo los suyos. */
    $texto = wabot_oferta_diseno_limpiar($texto);
    $t = wabot_normalizar_frase((string)$texto);
    if ($t === '' || mb_strlen($t) > 240) return false;
    if (preg_match('/\b(no|todavia no|lo voy a pensar|lo tengo que pensar|no me cierra|es caro|mas adelante)\b/u', $t)) return false;
    if (wabot_modalidad_elegida_en($texto, true) !== null && wabot_texto_rechaza_una_forma($texto) === null) return true;
    if (strpos((string)$texto, '?') !== false || strpos((string)$texto, '¿') !== false) return false;
    if (preg_match('/\b(me cierra|me sirve|estoy conforme|me parece bien|me interesa avanzar|quiero avanzar|queremos avanzar|quiero (hacerlo|arrancar|empezar)|quiero (la )?(demo|muestra)|quiero verla|armemos la (web|pagina|demo|muestra)|armala|armalo|hagamoslo|hagamosla|vamos a (hacerla|hacerlo|arrancar|empezar)|vamos adelante|arranquemos|empecemos|pasame el formulario|mandame el formulario|pasa el form)\b/u', $t)) return true;
    return !empty($conv['precio_cta_pendiente']) && (int)($conv['precio_turnos_desde'] ?? 0) === 1
        // El sí pelado solo en el turno que sigue al precio; "Siiii", "Si porfavor", "Sería bueno" (2-oct).
        && (bool)preg_match('/^(si+|si+ si+|sip|si+ dale|dale|ok|okay|bueno|de una|perfecto|listo|vamos|si+ claro|claro'
            . '|(si+ )?(por ?favor|porfa)|(si+ )?seria (bueno|genial|ideal|buenisimo))$/u', $t);
}

function wabot_upgrade_aplicar(&$conv, $pendiente) {
    if (!is_array($pendiente) || empty($pendiente['tipo'])) return false;
    $conv['tipo'] = $pendiente['tipo'];
    $conv['precio_cotizado'] = $pendiente['precio'];
    $conv['sena_cotizada'] = $pendiente['sena'] ?? '';
    $conv['mensualidad_cotizada'] = $pendiente['mensualidad'];
    // El pago único del tipo nuevo (26-sep a la noche): si no, quedaba el del tipo anterior.
    $conv['precio_unico_cotizado'] = $pendiente['precio_unico'] ?? '';
    $conv['precio_modelo'] = $pendiente['modelo'];
    $conv['precio_cotizado_ts'] = time();
    $conv['pitch_tipo'] = $pendiente['tipo'];
    unset($conv['upgrade_pendiente'], $conv['pitch_para_que'], $conv['pitch_para_que_tipo']);
    wabot_evento_sesion($conv, 'upgrade_aceptado', ['tipo' => $conv['tipo']]);
    return true;
}

/** Devuelve la respuesta final para el cliente (lista de mensajes). */
/** ¿El bot está en modo "solo bienvenida" (3-oct)? Se cambia en el panel. */
function wabot_solo_bienvenida($cfg) {
    if (isset($GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'])) return (bool)$GLOBALS['WABOT_TEST_SOLO_BIENVENIDA'];
    /* En el modo de sugerencias (9-oct) el bot tampoco conversa: saluda y lo
     * demás lo prepara como sugerencia para Pablo (sugerencias.php). */
    if (wabot_flujo_comercial($cfg) === 'sugerencias') return true;
    return !empty($cfg['solo_bienvenida']);
}

/**
 * ¿El primer mensaje ya dice a qué se dedica? (Pablo, 4-oct: "en WhatsApp
 * también evitá la bienvenida si ya dice el rubro"). La bienvenida pregunta
 * justamente eso, así que repetirla queda mal. Lo decide OpenAI: las reglas por
 * palabras fallan con "¿Puedo obtener más información sobre esto?presio soy
 * pintor de obra". Corre dentro de la espera de la bienvenida, así que no suma
 * demora. Devuelve true/false, o null si no se pudo preguntar (entonces va la
 * bienvenida, como siempre).
 */
function wabot_bienvenida_ya_dice_rubro($texto, $conv, $cfg) {
    $texto = trim((string)$texto);
    if ($texto === '' || !function_exists('wabot_openai_disponible') || !wabot_openai_disponible()) return null;
    $instrucciones = 'Sos parte del WhatsApp de Gokywebs, que hace páginas web. Te paso el primer mensaje de alguien que nos escribe. '
        . 'Decí si ese mensaje ya cuenta a qué se dedica: su rubro, su profesión, su negocio o qué vende o qué servicio ofrece '
        . '(por ejemplo «tengo una pastelería», «soy pintor de obra», «vendo ropa de mujer», «somos una asociación de pastores», «doy clases de yoga»). ' . "\n"
        . 'No alcanza con pedir información, precio o una web, ni con decir el tipo de web sin el rubro '
        . '(«Hola. ¿Puedo obtener más información sobre esto?», «quiero una página web», «cuánto sale?», «una tienda online para vender productos»: todos son false).';
    $schema = ['type' => 'object', 'properties' => ['ya_dice_rubro' => ['type' => 'boolean']],
               'required' => ['ya_dice_rubro'], 'additionalProperties' => false];
    $r = wabot_openai_llamar('bienvenida_rubro', $instrucciones, [['role' => 'user', 'content' => mb_substr($texto, 0, 1200)]],
        ['type' => 'json_schema', 'name' => 'wabot_bienvenida_rubro', 'strict' => true, 'schema' => $schema], $cfg,
        ['usuario' => wabot_conversation_key($conv), 'max_tokens' => 400, 'esfuerzo' => 'low']);
    if (!$r['ok'] || !is_bool($r['datos']['ya_dice_rubro'] ?? null)) return null;
    return $r['datos']['ya_dice_rubro'];
}

/**
 * Solo bienvenida (Pablo, 3-oct): en la charla el bot solo saluda al que
 * escribe por primera vez, con el texto de Pablo; todo lo demás lo contesta
 * él. Los formularios, las demos, las plantillas y los avisos automáticos
 * siguen como siempre (no pasan por acá). Lo que el cliente cuenta se sigue
 * anotando en la ficha.
 */
function wabot_solo_bienvenida_turno($texto, &$conv, $cfg) {
    wabot_turno_preparar($conv, $cfg, time());
    if (trim((string)$texto) !== '') {
        wabot_ficha_actualizar($conv, $texto);
        wabot_web_propia_anotar($conv, $texto, $cfg);
    }
    if (!empty($conv['bot_off'])) return [];
    // Con cualquier mensaje nuestro en la charla (del bot o de Pablo), ya no es nuevo.
    $hablamos = false;
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        if (in_array(($fila['q'] ?? ''), ['bot', 'humano'], true)) { $hablamos = true; break; }
    }
    // Un audio o una foto que no se pudo leer llega vacío: se saluda igual.
    if (!$hablamos && empty($conv['bienvenida_ts']) && trim((string)$texto) !== '') {
        // Ni al proveedor con su promo ni al que no viene a comprar (conocido, laboral, cliente).
        if (wabot_texto_es_proveedor($texto)) return wabot_cerrar_proveedor($conv);
        $contexto = wabot_contexto_consulta($texto, $conv);
        if ($contexto !== null) {
            $conv['contexto_consulta'] = $contexto;
            $conv['seguimiento_bloqueado'] = true;
            $hablamos = true;
        }
    }
    /* Instagram ya le pregunta a qué se dedica con su mensaje automático
     * (Pablo, 4-oct), y ese mensaje no llega al bot: lo primero que entra suele
     * ser la respuesta. Repetir la pregunta queda mal, así que ahí no hay
     * bienvenida y el chat pasa directo a Pablo. */
    if (!$hablamos && empty($conv['bienvenida_ts']) && wabot_canal($conv) === 'instagram') {
        $conv['bienvenida_omitida'] = 'instagram';
        $hablamos = true;
    }
    // Si ya contó a qué se dedica, la bienvenida le preguntaría lo mismo: pasa a Pablo.
    if (!$hablamos && empty($conv['bienvenida_ts']) && wabot_bienvenida_ya_dice_rubro($texto, $conv, $cfg) === true) {
        $conv['bienvenida_omitida'] = 'ya_dijo_rubro';
        wabot_log('bienvenida_omitida', ['tel' => $conv['tel'] ?? '', 'motivo' => 'ya_dijo_rubro', 'msg' => mb_substr((string)$texto, 0, 90)]);
        $hablamos = true;
    }
    if ($hablamos || !empty($conv['bienvenida_ts'])) {
        $conv['handoff_pendiente'] = true;
        $conv['ultimo_ts'] = time();
        return [];
    }
    $conv['bienvenida_ts'] = time();
    $conv['fase'] = 'menu';
    $conv['ultimo_ts'] = time();
    wabot_evento_sesion($conv, 'bienvenida');
    return [trim((string)$cfg['bienvenida'])];
}

function wabot_responder($texto, &$conv, $cfg) {
    /* Lo primero de todo: si este cliente ya venía hablando por el otro canal,
     * se trae lo que dejó allá ANTES de que nadie lea el estado. Si no, el
     * mismo cliente arranca de cero acá —le preguntan lo que ya contó y le
     * ofrecen el formulario que ya completó— que es lo que le pasó a Natalia
     * el 3-sep. Ver wabot_conv_adoptar_hermana(). */
    wabot_conv_adoptar_hermana($conv, $cfg);

    // Una intervención humana nunca vence por reloj ni por un mensaje nuevo.
    if (!empty($conv['control_manual'])) return [];
    if (!empty($conv['humano_pedido_ts'])) {
        if (wabot_flujo_comercial($cfg) !== 'auto') {
            // El flujo anterior usa estas marcas para la bandeja y el control de Pablo.
            wabot_conv_tomar_control($conv);
            wabot_handoff_marcar($conv, 'pide_humano');
        }
        wabot_comercial_derivar_pedido_humano($conv);
        return [];
    }
    if (!empty($conv['no_contactar_ts']) && wabot_ctx_no_contactar($texto)) return [];
    // Pagó y el bot le pide lo que falta (onboarding.php, 1-nov). En automático lo hace wabot_comercial_turno.
    if (wabot_flujo_comercial($cfg) !== 'auto' && wabot_onboarding_activo($conv, $cfg)) {
        wabot_turno_preparar($conv, $cfg, time());
        return wabot_onboarding_turno($conv, $texto, $cfg);
    }
    /* El flujo comercial unificado en automático (plan del 9-oct): un solo
     * criterio antes y después del precio, hasta el formulario. Se activa
     * desde Ajustes recién después de las pruebas; mientras, off. */
    if (wabot_flujo_comercial($cfg) === 'auto') return wabot_comercial_turno($texto, $conv, $cfg);
    if (wabot_solo_bienvenida($cfg)) return wabot_solo_bienvenida_turno($texto, $conv, $cfg);
    $postprecio = wabot_postprecio_turno($texto, $conv, $cfg);
    if ($postprecio !== null) {
        $conv['ultimo_ts'] = time();
        return $postprecio;
    }

    // El reset pertenece al borde común, antes de actualizar ultimo_ts.
    wabot_turno_preparar($conv, $cfg, time());

    // La ficha se actualiza con cada mensaje y antes de cualquier respuesta
    // (18-sep): lo que contó queda anotado aunque después conteste Pablo.
    wabot_ficha_actualizar($conv, $texto);
    // Lo mismo con el pedido de la web propia (19-sep): suma el pago único.
    wabot_web_propia_anotar($conv, $texto, $cfg);

    // La cotización cerrada es el último mensaje automático. Desde acá sigue
    // una persona; también se respeta en llamadas directas fuera del webhook.
    if (!empty($conv['bot_off']) && ($conv['cierre'] ?? '') === 'cotizacion_final'
        && !wabot_oferta_diseno_reabrir($conv, $texto)) return [];
    // La respuesta a la oferta del primer diseño: el sí se lleva el
    // formulario y cualquier otra cosa queda para Pablo (18-sep). Va antes que
    // todo lo demás: ni una pregunta de pago ni un pedido de llamada tienen
    // respuesta automática en este punto.
    /* Atención posterior al precio apagada (2-oct): una charla que había
     * quedado en esa etapa vuelve al corte de siempre. Si todavía no tiene el
     * formulario, se reabre la espera del sí: el sí a la demo se lleva el
     * formulario y cualquier otra cosa queda para Pablo. */
    if (!empty($conv['postprecio_auto']) && !wabot_postprecio_encendido($cfg)) {
        $conv['postprecio_auto'] = false;
        if (!empty($conv['precio_dado']) && empty($conv['oferta_diseno_ts']) && empty($conv['presentado_ts'])
            && empty($conv['link_form_enviado']) && empty($conv['lead_creado']) && (int)($conv['form_completado_ts'] ?? 0) <= 0) {
            $conv['oferta_diseno_ts'] = time();
        }
    }
    $trasElPrecio = wabot_oferta_diseno_responder($texto, $conv, $cfg);
    if ($trasElPrecio !== null) return $trasElPrecio;
    // Conversaciones que ya habían recibido el precio con la versión anterior
    // también se detienen acá: no continúan hacia modelos, formulario o demo.
    if (!empty($conv['precio_dado']) && !empty($conv['cta_muestra'])
        && empty($conv['lead_creado']) && empty($conv['form_completado_ts'])
        && empty($conv['presentado_ts'])
        && in_array(($conv['fase'] ?? ''), ['precio', 'prediseno', 'confirma_cambio'], true)) {
        wabot_cotizacion_finalizar($conv);
        return [];
    }

    // Transitoria de UN turno (ver wabot_postdemo_responder): si un corte de
    // más abajo terminó el turno anterior sin consumirla, no puede aparecer
    // adelante de la respuesta de hoy.
    unset($conv['_postdemo_prefijo']);

    /* Con la demo ya entregada, ESTE mensaje es la respuesta del cliente: se
     * marca acá, antes de cualquier corte, porque de ese flag dependen el
     * archivado y la columna del panel. Va después
     * del reset de sesión (si la charla era vieja, presentado_ts ya quedó en
     * cero y no hay nada que marcar). Ver wabot_presentado_marcar_respuesta(). */
    wabot_presentado_marcar_respuesta($conv);

    if (!empty($conv['esProspecto']) && !empty($conv['link_form_enviado'])) return [];

    if (!empty($conv['demo_texto_pendiente'])) {
        $conv['demo_texto_pendiente'] = false;
        return wabot_muestra_presentar_textos((string)($conv['presentado_slug'] ?? ''), $cfg, $conv);
    }

    /* Baja pedida: no se le escribe más, en ningún modo de redacción. El motor
     * ya lo respetaba, pero en modo agente el modelo agarraba el turno primero
     * y a un "sacame de la lista" le contestó una derivación con promesa de
     * contacto (D09, 1-sep) — lo contrario exacto de lo pedido. Pedir una web
     * de nuevo sí la reabre: la baja es del contacto comercial, no del cliente. */
    if (($conv['cierre'] ?? '') === 'baja') {
        if ((wabot_reabre_consulta($texto) || wabot_texto_pide_web($texto)) && empty($conv['control_manual'])) {
            $conv['cierre'] = null;
            $conv['seguimiento_bloqueado'] = false;
            $conv['seguimiento_estado'] = null;
            $conv['bot_off'] = false;
        } else {
            return [];
        }
    }

    // El pedido de una persona precede a cualquier aceptación de demo:
    // "me gustaría hablar por acá con un asesor" no autoriza el formulario.
    if (!in_array(($conv['fase'] ?? ''), ['derivado', 'postdemo'], true)
        && wabot_handoff_causa_explicita($texto) === 'pide_humano'
        && !wabot_pide_llamada($texto)) {
        return wabot_derivar($conv, $cfg, 'pide_humano');
    }

    // AUD11A05: preguntar cuánto pagar PARA VER la demo no debe recibir el
    // primer pago del desarrollo. Vale en todos los modos, antes del modelo.
    if (empty($conv['presentado_ts']) && wabot_texto_pregunta_pago_demo($texto)) {
        wabot_evento_sesion($conv, 'pago_demo_aclarado');
        return [(string)$cfg['pago_antes_o_despues']];
    }

    /* Dudas de pago con respuesta fija (batería del 15-sep), en todos los modos
     * y antes del modelo: montos confundidos, lo que queda para pagar después,
     * la devolución de la seña, pasarse de una forma a la otra y cuál de las
     * dos conviene. Cada una se llevaba otra respuesta. Ver engine.php. */
    // Con una alternativa recién cotizada, primero se resuelve a qué precio
    // apunta la pregunta. Usar acá el tipo anterior mezclaba las modalidades.
    if (empty($conv['upgrade_pendiente'])) {
        $pagoFijo = wabot_respuesta_pago_fija($texto, $conv, $cfg);
        if ($pagoFijo !== null) {
            if (!empty($conv['precio_dado'])) {
                $conv['precio_turnos_desde'] = (int)($conv['precio_turnos_desde'] ?? 0) + 1;
                $conv['precio_cta_pendiente'] = false;
            }
            return $pagoFijo;
        }
    }

    /* Primero se contestan las dudas de pago; después se evalúa si eligió.
     * Así "si elijo el pago único, ¿cuánto pongo?" no se toma como cierre. */
    wabot_modalidad_anotar($texto, $conv, $cfg);
    if (!empty($conv['precio_dado'])) {
        $conv['precio_turnos_desde'] = (int)($conv['precio_turnos_desde'] ?? 0) + 1;
        if (wabot_prospecto_acepta($texto, $conv)) {
            if (is_array($conv['upgrade_pendiente'] ?? null)) wabot_upgrade_aplicar($conv, $conv['upgrade_pendiente']);
            // El formulario con el código de la charla: el link pelado llegaba
            // al formulario sin saber de qué chat venía. Si ya lo tiene, no se
            // repite: se marca el prospecto y el bot se calla.
            $form = empty($conv['link_form_enviado']) ? wabot_oferta_diseno_form_texto($conv, $cfg) : '';
            $conv['esProspecto'] = true;
            $conv['link_form_enviado'] = true;
            $conv['precio_cta_pendiente'] = false;
            $conv['seguimiento_bloqueado'] = true;
            wabot_handoff_marcar($conv, 'prospecto');
            wabot_prospecto_sincronizar($conv);
            $conv['bot_off'] = true;
            wabot_evento_sesion($conv, 'prospecto_form_enviado');
            return $form !== '' ? [$form] : [];
        }
        if ((int)$conv['precio_turnos_desde'] >= 1) $conv['precio_cta_pendiente'] = false;
    }

    /* Parte 2 de la venta: la cierra el desarrollador, no el bot. El texto no
     * es fijo: wabot_postdemo_responder() contesta lo que el cliente dijo
     * —elogio, pedido de cambio, "no me cerró", que la va a mirar— (Pablo,
     * 28-ago: "que el mensaje dependa de lo que envía el cliente").
     *
     * Y desde el 5-sep el aviso de que sigue el desarrollador sale SOLO con
     * interés real. Mientras no lo haya, esto puede devolver null: ahí el
     * turno sigue de largo y lo contesta el agente con sus palabras, que es lo
     * que pidió Pablo ("que siga contestando dudas, no venda, más natural").
     * El agente en esta fase no tiene herramientas de cobro. */
    if (($conv['fase'] ?? '') === 'postdemo' && !empty($conv['presentado_ts'])) {
        $postdemo = wabot_postdemo_responder($texto, $conv, $cfg);
        if ($postdemo !== null) return $postdemo;
    }

    /* Ya avisado que sigue el desarrollador: el AVISO no se repite nunca más.
     *
     * La primera respuesta pasa la fase a 'derivado', y todo lo que el cliente
     * mandaba después caía en el agente o en wabot_cerrada() y volvía a recibir
     * alguna versión de "te escribe a la brevedad", una y otra vez. En la
     * charla de Silvana salió cinco veces seguidas (Pablo, 28-ago: "malísimo
     * que sea tan reiterativo, que lo diga una vez y ya deje de contestar").
     *
     * Lo que NO se repite es el aviso; una PREGUNTA sí se contesta (Pablo,
     * 5-sep: "la idea es que siga contestando dudas, no venda"). Por eso las
     * preguntas siguen de largo hasta el agente, que en fase derivado solo
     * tiene consultar_info —informa, no vende— y tiene prohibido reprometer el
     * contacto. Lo que no es pregunta (un "dale", "gracias", una foto) se
     * guarda en el transcript, le aparece al desarrollador en el panel y no se
     * contesta: ahí no hay nada que agregar. */
    if (!empty($conv['presentado_ts']) && !empty($conv['postdemo_avisado'])) {
        /* El silencio no puede tragarse el AVISO DE PAGO. "Ya te transferí la
         * seña" durante esta etapa quedaba sin marcar: pago_avisado_ts en 0, el
         * chat nunca entraba a la columna "Pagaron" —la más urgente del panel—
         * y sin push (D01, 1-sep). Acusar recibo de un pago no es vender: es lo
         * mismo que ya hace wabot_postdemo_responder() cuando la fase sigue en
         * postdemo. Una sola vez; si ya está marcado, silencio como siempre. */
        if (empty($conv['pago_avisado_ts']) && wabot_dice_que_pago($texto)) {
            $conv['pago_avisado_ts'] = time();
            $conv['presentado_confirmado'] = true;
            wabot_evento_sesion($conv, 'pago_avisado', ['origen' => 'postdemo_silencio']);
            return [(string)($cfg['postdemo_pago_avisado'] ?? '')];
        }
        /* Un pedido de cambios se ANOTA siempre: el desarrollador tiene que
         * verlo junto al boceto, no perdido en el transcript. */
        if (wabot_postdemo_pide_cambios($texto)) {
            wabot_cambios_anotar($conv, $texto, 'postdemo_silencio');
            return [(string)($cfg['postdemo_cambios'] ?? '')];
        }
        /* Una PREGUNTA se contesta: sigue de largo hasta el agente, que en fase
         * derivado solo informa. Lo que no pregunta nada, silencio. */
        $preguntaAlgo = function_exists('wabot_mensaje_pregunta_algo')
            ? wabot_mensaje_pregunta_algo($texto)
            : (mb_strpos((string)$texto, '?') !== false);
        if (!$preguntaAlgo) return [];
    }

    /* El aviso que manda el propio formulario, con el formulario ya recibido.
     * No hay nada que preguntar: los datos están. Se acusa recibo con el texto
     * de siempre —que trae {entrega}, la única fecha de entrega del sistema— y
     * se sigue. Determinista porque acá el modelo hizo las dos cosas mal el
     * mismo día: a Natalia le arrancó el embudo de cero (le preguntó qué era su
     * negocio con el resumen ya escrito) y a Mayra le inventó "hoy a la tarde"
     * un minuto antes de que el texto oficial dijera "mañana".
     *
     * Va detrás de la adopción de la hermana, así que también cubre al que
     * completó el formulario desde Instagram y aparece por WhatsApp; y detrás
     * de los cortes de baja y postdemo, para no contestarle "la demo te llega
     * mañana" a alguien que ya la recibió o que pidió que no le escribamos. */
    if (wabot_texto_es_aviso_de_formulario($texto) && (int)($conv['form_completado_ts'] ?? 0) > 0) {
        if (empty($conv['form_aviso_respondido'])) {
            $conv['form_aviso_respondido'] = true;
            wabot_evento_sesion($conv, 'form_aviso_recibido');
            $espera = trim((string)($cfg['espera_prediseno'] ?? ''));
            if ($espera !== '') return [wabot_personalizar($espera, $conv)];
        }
        return [];
    }

    /* "Sale lo mismo con carrito?" / "si lo agendo yo cuál es la diferencia":
     * la respuesta son dos precios que el bot ya tiene, y se contesta sin
     * pasar por el modelo. En la batería del 27-ago el agente falló las dos
     * veces de formas distintas —en una contestó el detalle de cuotas, en la
     * otra ofreció la demo sin contestar nada— y las dos preguntas habían
     * costado, en producción, una hora y diez minutos de espera hasta que
     * Pablo las contestó a mano. Es determinista: no puede depender del
     * modelo. Vale en los tres modos de redacción. */
    if (!empty($conv['precio_dado'])) {
        $tipoAlterno = wabot_texto_pregunta_comparacion_tipo($texto);
        if ($tipoAlterno !== null && ($conv['tipo'] ?? '') === $tipoAlterno) {
            $comparacion = wabot_comparacion_tipo_texto($tipoAlterno, $conv, $cfg);
            if ($comparacion !== null) {
                wabot_evento_sesion($conv, 'comparacion_tipo_respondida', ['tipo' => $tipoAlterno]);
                return [$comparacion];
            }
        }
    }

    /* La consulta no cambia el tipo contratado. Conservamos la alternativa
     * cotizada y la aplicamos recién cuando acepta, antes de mandar el form. */
    $pendiente = $conv['upgrade_pendiente'] ?? null;
    if (is_array($pendiente) && !empty($conv['precio_dado']) && empty($conv['presentado_ts'])
        && empty($conv['lead_creado']) && isset($cfg['tipos'][$pendiente['tipo'] ?? ''])) {
        $normal = wabot_normalizar_frase($texto);
        if (preg_match('/\b(prefiero|me quedo con|quiero|mejor)\b.{0,20}\b(sitio profesional|sin tienda|solo servicios|web anterior)\b/u', $normal)) {
            unset($conv['upgrade_pendiente']);
        } elseif (!wabot_mensaje_pregunta_algo($texto) && wabot_acepta_demo($texto)
            && !preg_match('/\b(inmobiliaria|sistema de gestion)\b/u', $normal)
            && (!preg_match('/\bcursos\b/u', $normal) || $pendiente['tipo'] === 'elearning')) {
            wabot_upgrade_aplicar($conv, $pendiente);
            return [wabot_prediseno_texto($conv, $cfg)];
        } elseif (wabot_mensaje_pregunta_algo($texto)
            && preg_match('/\b(sena|senia|anticipo|adelanto|para arrancar|pago inicial|como (se )?(paga|abona)|formas? de pago|cuotas?)\b/u', $normal)
            && (preg_match('/\b(entonces|seria|serian|la tienda|con (la )?tienda|con (el )?carrito|asi)\b/u', $normal)
                || wabot_ultimo_bot_es_upgrade($conv))) {
            /* "Y la seña cuánto sería entonces?" después de la tienda (Q01,
             * 15-sep): se llevaba otra vez el texto del upgrade. Se contesta
             * con los montos de la tienda, no con los del sitio cotizado. */
            return [wabot_upgrade_pago_texto($pendiente, $conv, $cfg)];
        } elseif (wabot_mensaje_pregunta_algo($texto)
            && preg_match('/\b(entonces|total|dos planes|juntos|serian|suman|sumar|adicional|mas)\b/u', $normal)
            && preg_match('/\b(pago|planes|por mes|precio|cuanto|mil)\b|\$/u', $normal)) {
            // "No es un adicional" contesta justo esto: si se suman los dos.
            return [wabot_upgrade_texto($pendiente['tipo'], $conv, $cfg)];
        } elseif (wabot_texto_pide_precio($texto)) {
            return [wabot_upgrade_texto($pendiente['tipo'], $conv, $cfg)];
        }
        // Las dudas de pago posteriores corresponden a la última alternativa,
        // sin confirmar el cambio ni sobrescribir la cotización anterior.
        if (isset($conv['upgrade_pendiente'])
            && !preg_match('/\b(sitio profesional|precio anterior|sin tienda|sin cursos)\b/u', $normal)) {
            $consulta = $conv;
            $consulta['tipo'] = $pendiente['tipo'];
            foreach (['precio' => 'precio_cotizado', 'sena' => 'sena_cotizada', 'mensualidad' => 'mensualidad_cotizada',
                      'precio_unico' => 'precio_unico_cotizado', 'modelo' => 'precio_modelo'] as $origen => $campo) {
                $consulta[$campo] = $pendiente[$origen] ?? '';
            }
            $pagoAlternativa = wabot_respuesta_pago_fija($texto, $consulta, $cfg);
            if ($pagoAlternativa !== null) {
                if (!empty($consulta['handoff_pendiente'])) $conv['handoff_pendiente'] = true;
                return $pagoAlternativa;
            }
        }
    }

    if (!empty($pendiente)) {
        $pagoFijo = wabot_respuesta_pago_fija($texto, $conv, $cfg);
        if ($pagoFijo !== null) return $pagoFijo;
    }

    /* "Cuánto cuesta agregar venta y cobro online?" con una landing ya
     * cotizada: la respuesta son dos precios que el bot ya tiene. A Aberturas
     * le preguntó si era el mismo proyecto y le repitió el precio de la
     * landing (27-ago) — le contestó el producto anterior. Determinista, igual
     * que la comparación de arriba: no puede depender del modelo. */
    if (!empty($conv['precio_dado'])) {
        $destino = wabot_texto_pregunta_upgrade($texto, (string)($conv['tipo'] ?? ''));
        if ($destino !== null) {
            $upgrade = wabot_upgrade_texto($destino, $conv, $cfg);
            if ($upgrade !== null) {
                /* La misma consulta otra vez ("y si agrego una tienda para
                 * vender libros?", O08, 15-sep): el texto idéntico lo callaba
                 * el anti-repetición y el cliente se quedaba sin respuesta. */
                $yaConsultado = is_array($conv['upgrade_pendiente'] ?? null)
                    && ($conv['upgrade_pendiente']['tipo'] ?? '') === $destino;
                if (empty($conv['presentado_ts']) && empty($conv['lead_creado'])
                    && ($conv['upgrade_pendiente']['tipo'] ?? '') !== $destino) {
                    $conv['upgrade_pendiente'] = wabot_precio_vigente(null, $cfg, $destino);
                }
                wabot_evento_sesion($conv, 'upgrade_consultado', ['de' => (string)$conv['tipo'], 'a' => $destino]);
                return [$yaConsultado ? wabot_upgrade_confirmacion_texto($conv['upgrade_pendiente'], $conv, $cfg) : $upgrade];
            }
        }
    }

    // El listado de datos se pide UNA vez. Después, a un "ok" / "listo
    // gracias" / "si" se le contesta una sola línea corta y, si sigue
    // acusando recibo, silencio: repetirle tres veces "cuando los tengas me
    // avisás" es lo que hizo el bot con una clienta de cosméticos el 27-ago.
    if (wabot_prediseno_acuse($texto, $conv)) {
        if (!empty($conv['prediseno_acuse_respondido'])) return [];
        $conv['prediseno_acuse_respondido'] = true;
        // Con el link del formulario ya mandado, "cuando los tengas mandámelos
        // por acá" contradice al link: el acuse remite al formulario.
        if (!empty($conv['link_form_enviado']) && trim((string)($cfg['prediseno_espera'] ?? '')) !== '') {
            return [(string)$cfg['prediseno_espera']];
        }
        return [(string)$cfg['prediseno_espera_datos']];
    }

    /* "Me pueden hacer una página en Wix?" — la objeción de plataforma no
     * puede depender de que el modelo la reconozca, sobre todo cuando viene
     * junto con el rubro en el mismo mensaje (ver wabot_texto_pide_armar_en_
     * plataforma). No corre en derivado/postdemo: esas fases ya tienen su
     * propio manejo cerrado y este atajo las pisaría. */
    if (!in_array(($conv['fase'] ?? ''), ['derivado', 'postdemo'], true)
        && wabot_texto_pide_armar_en_plataforma($texto)) {
        wabot_evento_sesion($conv, 'objecion_plataforma_forzada');
        $plataforma = wabot_objecion_texto('plataforma', (string)$cfg['plataformas'], $conv, $cfg);
        /* "¿Me pueden hacer una página en Wix para mi negocio de tortas?"
         * recibía el "no trabajamos en Wix" y nada más: la charla quedaba sin
         * próximo paso (V06, batería del 10-sep). Sin precio dado, se le
         * pregunta el rubro en el mismo turno. */
        if (!empty($conv['precio_dado'])) return [$plataforma];
        return [$plataforma, (string)$cfg['contame']];
    }

    /* Pedir una llamada, o hablar con una persona, deriva a Pablo SIEMPRE.
     *
     * Va acá arriba, antes del agente y del motor, porque es lo único que no se
     * puede delegar: el bot que contesta "no solemos hacer llamadas" pierde la
     * venta en ese mismo mensaje (caso Marcelo, 28-ago). Post-demo no aplica —
     * ahí ya está derivado y el corte de arriba lo maneja. */
    if (!in_array(($conv['fase'] ?? ''), ['derivado', 'postdemo'], true)
        && wabot_pide_llamada($texto)) {
        wabot_evento_sesion($conv, 'pidio_llamada');
        return wabot_derivar_llamada($conv, $cfg);
    }

    // Otro proveedor mandando SU promo no es un lead: no se le contesta nada,
    // en ningún modo. Va antes de la apertura porque el volante suele llegar
    // como primer mensaje, justo donde el bot saludaba y preguntaba el rubro.
    if (wabot_texto_es_proveedor($texto)) {
        wabot_log('proveedor_ignorado', ['tel' => $conv['tel'] ?? '', 'msg' => mb_substr((string)$texto, 0, 90)]);
        return wabot_cerrar_proveedor($conv);
    }

    /* Ni todo el que escribe viene a comprar. Al que ya es cliente o al que
     * manda un CV, arrancarle el embudo con "contame qué vendés" le confirma
     * que no lo leyó nadie. Va acá, en el borde común de los tres modos y
     * antes de la apertura, por el mismo motivo que el volante del proveedor:
     * suele ser el primer mensaje. */
    if (!empty($conv['contexto_consulta'])) {
        // Ya se lo dijimos y lo tomó Pablo: no se le vende ni se le repite.
        // Salvo que ahora sí pida una web, y ahí la charla se reabre normal.
        if (!wabot_texto_pide_web($texto)) return [];
        $conv['contexto_consulta'] = null;
    }
    $contextoNoVenta = wabot_contexto_consulta($texto, $conv);
    if ($contextoNoVenta !== null) {
        $conv['contexto_consulta'] = $contextoNoVenta;
        $conv['handoff_pendiente'] = true;
        $conv['seguimiento_bloqueado'] = true;
        wabot_log('contexto_no_venta', ['tel' => $conv['tel'] ?? '', 'contexto' => $contextoNoVenta]);
        wabot_evento_sesion($conv, 'contexto_no_venta', ['contexto' => $contextoNoVenta]);
        return [wabot_texto_contexto_no_venta($contextoNoVenta, $cfg)];
    }

    // El saludo de apertura es SIEMPRE el mismo texto fijo, en los tres modos.
    // Si el bot todavía no habló y el cliente no dijo nada de su negocio no hay
    // nada que razonar: dejarlo en manos de la IA solo hacía que cada cliente
    // recibiera una presentación distinta y más larga. Corta antes del motor
    // también, porque el clasificador manda algunos openers a "contame" y otros
    // al saludo — acá tienen que salir todos iguales. Y de paso ahorra la
    // llamada a Gemini, que en el primer mensaje no aporta nada.
    $apertura = wabot_apertura($conv, $cfg);
    if ($apertura !== $cfg['contame'] && wabot_apertura_generica($texto)
        && in_array(($conv['fase'] ?? 'nuevo'), ['nuevo', 'menu'], true)) {
        $conv['fase'] = 'menu';
        return wabot_apertura_mensajes($conv, $cfg);
    }

    // "Lo veo con mi socia y te aviso": el cliente tomó el control de los
    // tiempos. Queda anotado para que el seguimiento automático no lo persiga
    // ese mismo día (casos Oscar y "veo el enlace con mi socia", 21-ago).
    if (wabot_dijo_te_aviso($texto)) {
        $conv['aviso_prometido_ts'] = time();
    }

    // "Quiero mi demo gratis" de entrada: cuando llegue el precio no se le
    // vuelve a ofrecer la demo — se pasa directo a pedirle los datos.
    if (wabot_pidio_demo_explicita($texto)) {
        $conv['demo_pedida_entrada'] = true;
    }

    // Charla cerrada + acuse de recibo ("ok", "gracias", "igualmente", 👍) =
    // silencio. Va acá, antes del agente, porque el que encadenaba tres
    // despedidas seguidas era el modelo, no el motor: una regla de prompt no
    // alcanzaba. Ver wabot_es_acuse().
    if (($conv['fase'] ?? '') === 'derivado' && wabot_es_acuse($texto)) {
        $conv['espera_avisada'] = true;
        return [];
    }

    // Lo mismo cuando la charla se cerró sin presión y el bot no dejó ninguna
    // pregunta abierta: un "👍 si" después de "quedo a disposición" es un
    // acuse, no un "sí, armala" — contestarlo con otra oferta de demo obligaba
    // al cliente a frenar al bot ("Déjame hablarlo", 21-ago).
    if (!empty($conv['cierre']) && (wabot_es_acuse($texto) || wabot_es_afirmativa($texto))) {
        $ultimaDelBot = '';
        foreach (array_reverse((array)($conv['transcript'] ?? [])) as $linea) {
            if (($linea['q'] ?? '') === 'bot') { $ultimaDelBot = (string)($linea['t'] ?? ''); break; }
        }
        if (strpos($ultimaDelBot, '?') === false) return [];
    }

    /* El listado de datos lo armó el bot, así que leer la respuesta que sigue
     * ese formato no puede depender del modelo (caso Whitesoul, 27-ago). Anota
     * y NO contesta: el flujo sigue igual, pero ya con la ficha completa. */
    wabot_prediseno_lista_posicional($texto, $conv);

    /* "No tengo ninguna referencia": una negativa también contesta la pregunta.
     * Va acá, en el borde común, por el mismo motivo que la lista posicional:
     * la pregunta la hizo el bot, así que leer la respuesta no puede depender
     * de que el modelo llame la herramienta con el argumento justo. */
    wabot_prediseno_referencia_negada($texto, $conv);

    /* Con el link del formulario ya mandado: el "sí" repetido, los datos por
     * chat y el "ya lo completé" se contestan acá, sin modelo (V07 y V08 de la
     * batería del 10-sep). Va después de la lista posicional, que es la que
     * anota "Malena - IndumentariaMale - negro y dorado". */
    $conFormulario = wabot_form_enviado_responder($texto, $conv, $cfg);
    if ($conFormulario !== null) return $conFormulario;

    /* "Está todo en lo que te mandé". El cliente sostiene que ya pasó los
     * datos y el bot se los sigue pidiendo por partes (Clínica de Mar,
     * 27-ago). Si después de releer lo que hay todavía faltan, el bot ya
     * demostró que no los puede sacar solo: insistir es la fricción que
     * costó esa charla. Lo toma Pablo con todo lo que el cliente escribió,
     * que es lo único que no pierde la venta. Solo en el chat sin link: con
     * el formulario mandado, "ya está todo arriba" quiere decir que lo llenó
     * y lo contesta wabot_form_enviado_responder() mirando si llegó. */
    if (in_array(($conv['fase'] ?? ''), ['prediseno', 'prediseno_ref'], true)
        && empty($conv['link_form_enviado'])
        && wabot_apunta_a_lo_ya_dicho($texto)
        && wabot_prediseno_faltan($conv, false)) {
        wabot_evento_sesion($conv, 'prediseno_datos_no_extraibles');
        return wabot_derivar($conv, $cfg, 'datos_ya_dados');
    }

    /* Antes del precio, en modo openai, conversa OpenAI (27-sep): entiende el
     * negocio, contesta y decide cuándo cotizar; el precio sale igual por
     * wabot_precio(). Todos los cortes fijos de arriba siguen primero. Devuelve
     * null si el turno no le toca, si está en shadow o si OpenAI no pudo: ahí
     * contesta el motor de siempre. Ver ia.php. */
    $conOpenai = wabot_ia_turno($texto, $conv, $cfg);
    if ($conOpenai !== null) return $conOpenai;

    return wabot_engine($texto, $conv, $cfg);
}
