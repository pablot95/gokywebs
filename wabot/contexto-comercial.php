<?php
/**
 * wabot/contexto-comercial.php — el contexto de la charla manda sobre el guion (2-dic-2026).
 *
 * Sale de la revisión de las charlas de diciembre (analisis_formulario_chat/diciembre):
 *   - «Te escribo por última vez…» a la que había dicho «cuando tenga el dinero lo trabajamos»;
 *   - «Pudiste juntar los datos?» una hora después de «no puedo con los costos»;
 *   - el pedido de los datos de la demo a un «👍 si» que contestaba «háblenlo con calma»;
 *   - «no tengo confirmado que hayamos hecho una de lencería» con dos en el portfolio.
 *
 * Cuatro piezas, todas por código (no dependen de lo que entienda el modelo):
 *   1. Señales que deja cada mensaje (wabot_ctx_anotar, desde wabot_conv_transcript): rechazo,
 *      evaluación con otra persona, pedido de atención humana, intervención de Pablo.
 *   2. El freno de los seguimientos (wabot_seguimiento_freno): lo consulta cada `*_corresponde`
 *      del cron y otra vez wabot_seguimiento_validar_envio justo antes de mandar.
 *   3. El estado comercial de la charla (wabot_estado_comercial), calculado con lo que la charla
 *      ya guarda: sin migrar nada.
 *   4. Los ejemplos por rubro (wabot_ejemplos_*), leídos del catálogo del portfolio
 *      (portfolio/data.js): los trabajos publicados son los únicos que se comparten.
 */

/* ───────────────────────────── 1. Señales de cada mensaje ───────────────────────────── */

function wabot_ctx_norm($texto) {
    $t = mb_strtolower(trim((string)$texto));
    $t = strtr($t, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']);
    $t = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $t);
    return trim(preg_replace('/\s+/', ' ', (string)$t));
}

/**
 * Lo que escribió el cliente, sin la descripción automática de lo que mandó («[foto] … (Mandó una
 * imagen con el texto "lo hablo con mis amigas")»): ese texto es de la imagen, no suyo.
 */
function wabot_ctx_texto_propio($texto) {
    return trim((string)preg_replace('/\((Mand[oó]|Envi[oó]) (una|un|el|la) (imagen|foto|captura|archivo|video|sticker|documento)\b.*$/su', '', (string)$texto));
}

/** Lo último que le escribimos (bot o Pablo), normalizado. */
function wabot_ctx_ultimo_nuestro($conv) {
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if (in_array((string)($f['q'] ?? ''), ['bot', 'humano'], true)) return wabot_ctx_norm((string)($f['t'] ?? ''));
    }
    return '';
}

/** Excluye citas y consignas sobre el contenido del sitio antes de interpretar un pedido. */
function wabot_ctx_frases_propias($texto) {
    $texto = preg_replace('/«[^»]*»|“[^”]*”|"[^"]*"|‘[^’]*’|(?<!\w)\'[^\'\n]+\'(?!\w)/u', ' ', wabot_ctx_texto_propio($texto));
    $frases = preg_split('/[.!?;,\n]+|\bpero\b/iu', $texto);
    return array_filter($frases, static function ($frase) {
        return !preg_match('/\b(?:que (?:en (?:la (?:web|pagina)|el boton) )?(?:diga|digan|aparezca)|texto del boton|me dijo|dice que|la frase|mis clientes|los clientes|puedan hablar)\b/u', wabot_ctx_norm($frase));
    });
}

function wabot_ctx_no_contactar($texto) {
    foreach (wabot_ctx_frases_propias($texto) as $frase) {
        $t = wabot_ctx_norm($frase);
        if (preg_match('/^(?:(?:hola|por favor) )*no (?:me|nos) (?:escribas|escriban|contactes|contacten)(?: mas)?(?: por favor| gracias)?$/u', $t)) return true;
        if (preg_match('/\b(?:no (?:me |nos )?(?:escribas|escriban|contactes|contacten|molestes|molesten) mas(?! (?:tarde|temprano))|no (?:quiero|queremos) que (?:me|nos) (?:escriban|escribas|contacten|contactes)(?: mas)?|no (?:vuelvas|vuelvan) a (?:contactarme|contactarnos|escribirme|escribirnos)|(?:deja|dejen) de (?:escribirme|mandarme mensajes|contactarme))\b/u', $t)
            || preg_match('/\bno (?:me |nos )?(?:mandes|manden|envies|envien) (?:mas )?(?:mensajes|seguimientos)\b|\bno (?:quiero|queremos) (?:recibir )?mas (?:mensajes|seguimientos)\b/u', $t)) return true;
    }
    return false;
}

/**
 * ¿Dice que no? Devuelve 'dinero' (no puede pagarla ahora), 'no_interesa' o ''.
 * Angosto a propósito: «es caro?» o «y en cuotas?» son objeciones que se contestan, no un no.
 */
function wabot_ctx_rechazo($texto, $conv = null) {
    $texto = wabot_ctx_texto_propio($texto);
    $t = wabot_ctx_norm(implode(' ', wabot_ctx_frases_propias($texto)));
    if (wabot_ctx_no_contactar($texto)) return 'no_contactar';
    if ($t === '' || mb_strlen($t) > 400 || wabot_ctx_autorespuesta($t)) return '';
    // Rechazar una modalidad no cierra la venta. Seguí evaluando el resto de la frase.
    $t = preg_replace('/\bno (?:(?:me|nos) interesa|(?:quiero|queremos)(?: seguir con| contratar| elegir| pagar)?) (?:el |la |un |una )?(?:plan |pago |suscripcion )?(?:mensual|anual|unic[oa]|suscripcion|cuotas)\b/u', '', $t);
    $plata = '(costo|costos|gasto|gastos|pagar\w*|afrontar\w*|plata|dinero|presupuesto|precio|precios|valor|valores|inversion|bolsillo|economicamente)';
    /* Por plata: nunca una pregunta («no puedo pagar con Mercado Pago?») ni un problema con el medio
     * de pago («no puedo pagar, el link me da error»): eso se contesta. */
    $esPregunta = mb_strpos((string)$texto, '?') !== false;
    $medioDePago = (bool)preg_match('/\b(mercado ?pago|mp|link|tarjeta|transferencia|transferir|cbu|cvu|alias|error|no me deja|me rechaza|rechazo|rechazado)\b/u', $t);
    if (!$esPregunta && !$medioDePago
        && (preg_match('/\bno (puedo|podemos|podria|llego|llegamos|me alcanza|nos alcanza|me da|nos da|tengo|tenemos|cuento|contamos|estoy en condiciones)\b.{0,45}\b' . $plata . '\b/u', $t)
        || preg_match('/\b(se me va|se nos va|esta fuera|queda fuera|fuera) de (mi |nuestro |el )?presupuesto\b/u', $t)
        || preg_match('/\bno esta a mi alcance\b|\bno me dan los numeros\b|\bno me da el (bolsillo|presupuesto)\b/u', $t)
        || preg_match('/\bcuando (tenga|tengamos|junte|juntemos|consiga|cobre) (el dinero|la plata|los fondos|el presupuesto|plata|dinero)\b/u', $t)
        // «Ahora no puedo» a secas o con «avanzar / hacerla»: no «ahora no puedo abrir el link» ni «ahora no tengo fotos».
        || preg_match('/\b(ahora|hoy|por ahora|x ahora|por el momento|x el momento|en este momento) no (puedo|podemos|llego|llegamos)( (avanzar|hacerl[oa]|encarar\w*|contratar\w*|invertir|seguir|arrancar|empezar))?( (muchas |igual |pero |mil )?gracias)?$/u', $t))) {
        return 'dinero';
    }
    /* 10-dic: «No me interesa vender online» y «Dale, armala. No quiero nada muy complicado» cuentan cómo
     * quiere la web; no son un no. Lo mismo «por ahora no» cuando contesta una pregunta nuestra sobre
     * una función («Vas a tomar turnos online?»). */
    $noInteresaFuncion = '(?! (vender\b|tener (una? |el |la |los |las )?(tienda|carrito|turnos?|pagos?|envios?|blog|catalogo|reservas?|agenda|stock|panel|venta)\b|que (tenga|tengan|se pueda|puedan|vendan|compren|paguen|reserven)\b|(poner|mostrar|cobrar|sumar|agregar|usar)\b (el |la |los |las |un |una )?(tienda|carrito|turnos?|pagos?|envios?|reservas?|blog|catalogo|precios?|stock)\b|(lo|eso) de (los |las |la |el )?(turnos?|carrito|tienda|pagos?|envios?|reservas?|venta)\b|(el|la|los|las|un|una) (tienda|carrito|turnos?|pagos?|envios?|blog|catalogo|pasarela|reservas?|agenda|chat|ecommerce|venta)\b|la venta\b))';
    $nadaCalificado = '(?! (muy|tan|demasiado|super|re|raro|rara|complicad[oa]|elaborad[oa]|cargad[oa]|recargad[oa]|especial|grande|car[oa]|lujos[oa]|formal|llamativ[oa]|extravagante|sofisticad[oa]|rebuscad[oa]|que sea|de otro mundo|del otro mundo|fuera de lo comun|con (muchas?|muchos|tantas?|tantos)|en particular|por el estilo)\b)';
    /* Frase por frase: unidas, «No me interesa. Que tengas buen día» pasaba el filtro de arriba. */
    $noRotundo = false;
    foreach (wabot_ctx_frases_propias($texto) as $frase) {
        $tf = preg_replace('/\bno (?:(?:me|nos) interesa|(?:quiero|queremos)(?: seguir con| contratar| elegir| pagar)?) (?:el |la |un |una )?(?:plan |pago |suscripcion )?(?:mensual|anual|unic[oa]|suscripcion|cuotas)\b/u', '', wabot_ctx_norm($frase));
        if (preg_match('/\bno (me|nos) interesa\b' . $noInteresaFuncion . '|\bno estoy interesad[oa]\b|\bno (quiero|queremos) (avanzar|seguir|continuar|contratar(?:la|lo)?|arrancar|empezar|la web|nada\b' . $nadaCalificado . '|hacerla|hacerlo)\b/u', $tf)) { $noRotundo = true; break; }
    }
    $ultCrudo = '';
    if (is_array($conv)) {
        foreach (array_reverse((array)($conv['transcript'] ?? [])) as $filaU) {
            if (in_array((string)($filaU['q'] ?? ''), ['bot', 'humano'], true)) { $ultCrudo = (string)($filaU['t'] ?? ''); break; }
        }
    }
    $ultN = wabot_ctx_norm($ultCrudo);
    $respondeFuncion = $ultCrudo !== '' && mb_strpos($ultCrudo, '?') !== false
        && preg_match('/\b(turnos?|reservas?|agenda|pagos? online|cobrar|carrito|vender (online|por)|venta online|ventas online|catalogo|envios?|stock|blog|dominio|logo|fotos?|instagram|redes|facebook|sucursal\w*)\b/u', $ultN)
        && !preg_match('/\b(demo|muestra|boceto|prediseno|avanz\w+|arranc\w+|armamos|armo|armemos|contrat\w+|seguimos|te interesa)\b/u', $ultN);
    if ($noRotundo
        || preg_match('/\bno voy a (avanzar|seguir|continuar|hacerla|hacerlo|contratar)\b|\bno vamos a (avanzar|seguir|continuar|hacerla|hacerlo|contratar)\b/u', $t)
        || preg_match('/\b(lo|la) (dejo|dejamos) (ahi|asi|por ahora)\b|\bdejalo (ahi|asi)\b|\bdejemoslo (ahi|asi)\b/u', $t)
        || preg_match('/\bya (la |lo )?(hice|hicimos|contrate|contratamos|resolvi|resolvimos|consegui|conseguimos) (con|por) (otro|otra)\b/u', $t)
        // «Por ahora no» como respuesta, no «por el momento no lo tengo registrado» (está contestando otra cosa).
        || (!$esPregunta && !$respondeFuncion && (preg_match('/\b(por ahora|x ahora|por el momento|x el momento|de momento) no( (muchas |igual |pero |mil )?gracias)?$/u', $t)
            || preg_match('/\b(por ahora|x ahora|por el momento|x el momento|de momento) no (gracias|me interesa|nos interesa|voy a|vamos a|quiero|queremos)\b/u', $t)
            || preg_match('/\bno (por ahora|x ahora|por el momento|x el momento|de momento)\b/u', $t)))) {
        return 'no_interesa';
    }
    // «No gracias» corto: un no, salvo que conteste «si tenés algo más para sumar…» o «alguna otra duda?».
    if (preg_match('/^no+ (muchas )?gracias\b/u', $t) && mb_strlen($t) <= 60) {
        $ult = is_array($conv) ? wabot_ctx_ultimo_nuestro($conv) : '';
        if ($ult !== '' && preg_match('/\b(algo mas|sumar|agregar|otra duda|alguna duda|otra consulta|necesitas algo)\b/u', $ult)) return '';
        return 'no_interesa';
    }
    return '';
}

/**
 * ¿Pide con todas las letras que le armemos la demo? («armala», «dale, hacela», «mandame la muestra»).
 * No «antes de que la armen…» ni «no la armes todavía».
 */
function wabot_ctx_pide_demo($texto) {
    $t = wabot_ctx_norm(implode(' ', wabot_ctx_frases_propias($texto)));
    if ($t === '' || preg_match('/\b(no|todavia no|aun no) (me |nos )?(la |lo )(arm|hag|hac|mand|prepar)\w+|\bno (me |nos )?(armes|hagas|mandes|prepares|armen|hagan|manden|preparen)\b|\bantes (de )?que (me |nos )?(la |lo )?(arm|hag|hac|mand|prepar)\w+/u', $t)) return false;
    return (bool)preg_match('/\b(armala|armalo|armamela|armamelo|armenla|armenlo|armenmela|hacela|hacelo|hacemela|haganla|haganmela|mandamela|mandala|preparala|preparamela|hagamosla|armemosla)\b'
        . '|(?<!quien |me |te |se |le )\b(arma|armen|hace|hagan|manda|manden|prepara|preparen)(me|nos)? (la|una|el|un) (demo|muestra|diseno|boceto|prediseno)\b/u', $t);
}

/**
 * ¿Lo va a pensar, mirar o hablar con otra persona antes de decidir? («lo hablo con mi colega y
 * decidimos y te avisamos», «hablo con mi marido y te aviso», «primero lo miro y después te sigo
 * hablando».) Una pregunta no cuenta.
 */
function wabot_ctx_evalua($texto) {
    // 10-dic: «Dale, armala y la miro y te digo» pide la demo; lo que va a mirar es la demo, no la propuesta.
    if (wabot_ctx_pide_demo($texto)) return false;
    $frases = preg_split('/(?<=[.!?…])\s+|\R+/u', wabot_ctx_texto_propio($texto)) ?: [];
    $personas = '(socio|socia|socios|socias|marido|esposo|esposa|mujer|pareja|novio|novia|colega|colegas|jefe|jefa|hermano|hermana|papa|mama|padre|madre|hijo|hija|familia|equipo|contador|contadora|dueno|duena|duenos|companero|companera|companeros|gente|chicos|chicas)';
    foreach ($frases as $f) {
        if (mb_strpos($f, '?') !== false || mb_strpos($f, '¿') !== false) continue;
        $t = wabot_ctx_norm($f);
        if ($t === '') continue;
        if (preg_match('/\bno (?:necesito|necesitamos|tengo que|tenemos que|hace falta) (?:hablar|charlar|consultar|pensar|ver|evaluar)(?:lo|la)?\b/u', $t)) continue;
        // «Ya lo pudimos ver con mi pareja, quedó re bien»: ya lo vio, no lo está por ver.
        if (preg_match('/\bya (lo |la |los |las )?(vi|vimos|hable|hablamos|charle|charlamos|consulte|consultamos|pude|pudimos|estuve|estuvimos)\b/u', $t)) continue;
        if (preg_match('/\b(lo|la|los|las) (hablo|ablo|hablamos|ablamos|charlo|charlamos|consulto|consultamos|converso|conversamos|pienso|pensamos|analizo|analizamos|evaluo|evaluamos|decido|decidimos|medito|veo con|vemos con|miro y|miramos y|veo y|vemos y|reviso y|revisamos y)\b/u', $t)
            || preg_match('/\b(hablo|ablo|hablar|hablarlo|hablamos|charlo|charlar|charlarlo|consulto|consultar|consultarlo|converso|conversarlo|veo|ver|verlo|decido|decidir|decidirlo)\b.{0,25}\bcon (mi|mis|el|la|los|las|un|una) ' . $personas . '\b/u', $t)
            || preg_match('/\btengo que (pensarlo|pensar|verlo|hablarlo|consultarlo|decidir|decidirlo|analizarlo|evaluarlo)\b|\b(dejame|dejeme|dejenme) (pensarlo|verlo|analizarlo|consultarlo|que lo)\b/u', $t)
            || preg_match('/\b(decidimos|decido|lo vemos|lo veo|lo miro|lo pienso) y (te|les) \w+\b/u', $t)
            || preg_match('/\b(despues|luego|mas tarde|cualquier cosa) (te|les) (sigo hablando|escribo|aviso|hablo|confirmo|digo|cuento)\b/u', $t)
            || preg_match('/\b(te|les) (aviso|avisamos|confirmo|confirmamos|sigo hablando) (cuando|si|despues|luego|cualquier cosa|apenas|ni bien)\b/u', $t)
            || preg_match('/\by (te|les) (aviso|avisamos|confirmo|confirmamos)\b/u', $t)) {
            return true;
        }
    }
    return false;
}

/** Fórmulas de ausencia con una señal de respuesta diferida. Un agradecimiento solo no alcanza. */
function wabot_ctx_autorespuesta($t) {
    return (bool)preg_match('/\b(respuesta automatica|mensaje automatico|no (?:podemos|estamos disponibles para) (?:responder|atender|contestar)|(?:te|le) responderemos|te respondemos a la brevedad)\b/u', $t);
}

function wabot_ctx_pide_humano($texto) {
    $persona = '(?:una? |la |el |algun[a]? )?(?:persona|human[oa]|alguien|asesor[a]?|vendedor[a]?|desarrollador|duen[oa]|encargad[oa]|responsable|representante|agente|operador[a]?|pablo)';
    foreach (wabot_ctx_frases_propias($texto) as $frase) {
        $t = wabot_ctx_norm($frase);
        if (preg_match('/\bno (?:me gusta|quiero|queremos|deseo) (?:hablar|seguir|chatear|tratar) con (?:un |una |el |la )?(?:bot|robot|maquina|ia|inteligencia artificial|contestador)\b/u', $t)) return true;
        if (preg_match('/\b(?:no (?:necesito|hace falta|quiero|queremos|preciso|prefiero|me llames|me llamen)|sin necesidad de)\b/u', $t)) continue;
        if (preg_match('/\b(?:pasame|pasenme|pasarme|pasarme por favor|derivame|derivenme|comunicame|me pasas|me comunicas|me podes pasar|me pueden pasar) (?:con |a )?' . $persona . '\b/u', $t)
            || preg_match('/(?:^(?:hola )?|\b(?:quiero|queremos|necesito|queria|quisiera|preferiria|prefiero|puedo|podria|me gustaria|se puede) )(?:hablar(?:lo|la)?|charlar|comunicarme|contactarme) con ' . $persona . '\b/u', $t)
            || preg_match('/\b(?:que me (?:atienda|llame|contacte|escriba)|me puede atender|me atiende|puede atenderme) ' . $persona . '\b/u', $t)
            || preg_match('/^(?:hola )?(?:quiero|necesito|dame) (?:un|una) (?:persona|humano|agente|operador|representante|encargado)(?: por favor)?$/u', $t)
            || preg_match('/\b(?:quiero|necesito|prefiero|me gustaria) que me llamen\b(?! (?:(?:mas|nuevos|mis|los|las) )?(?:clientes|pacientes|personas|gente|compradores|alumnos)\b| para (?:pedir|reservar|comprar|turnos|presupuesto)\b| (?:por|desde) (?:la|el) (?:web|pagina|sitio|anuncio|publicidad|boton)\b)|\bhay alguien que (?:me pueda atender|pueda atenderme)\b/u', $t)
            || preg_match('/(?:^|\b(?:quiero|necesito|prefiero) )(?:atencion (?:humana|personalizada)|una persona real)(?: por favor)?$/u', $t)
            || preg_match('/\b(?:me|nos) (?:pueden|podes|podrian|podrias|puede|podria) llamar\b|^(?:hola |por favor )*(?:llamame|llamenme)\b|\b(?:quiero|prefiero|necesito) (?:una? )?(?:llamada|llamado|videollamada|hablar por telefono)\b/u', $t)) return true;
    }
    return false;
}

/** ¿Es solo un acuse? Un «ok», un «gracias», un pulgar o un «sí» suelto: no acepta ni rechaza nada por sí mismo. */
function wabot_ctx_es_acuse($texto) {
    $t = wabot_ctx_norm($texto);
    if ($t === '') return true;   // una reacción, un emoji, un sticker
    if (preg_match('/^(?:(?:bueno|dale|perfecto|buenisimo|muchas|mil) )*(?:gracias|te agradezco(?: mucho)?)(?: por (?:tod[oa] )?(?:la (?:info|informacion|respuesta|ayuda)|(?:tu|su) (?:mensaje|tiempo|respuesta)|todo)| igual)?(?: (?:saludos|(?:un )?abrazo))?$/u', $t)) return true;
    if (mb_strlen($t) > 40 || mb_strpos((string)$texto, '?') !== false) return false;
    return (bool)preg_match('/^((ok|oka|okey|okay|okis|dale|listo|gracias|muchas gracias|mil gracias|genial|perfecto|perfe|buenisimo|barbaro|joya|excelente|bueno|bien|esta bien|de nada|saludos|un saludo|abrazo|un abrazo|igualmente|si+|sip|sisi|claro|entendido|copado|de una|va|vale)\s?)+$/u', $t);
}

/** ¿Pablo le dijo que no hay apuro o que espera su aviso? Eso también es un acuerdo: nada automático encima. */
function wabot_ctx_pablo_espera($texto) {
    $t = wabot_ctx_norm($texto);
    if ($t === '') return false;
    /* Angosto (frases reales de la primera semana de diciembre): «podés darlo de baja cuando quieras» o
     * «vas a poder cambiar los precios cuando quieras» describen el servicio, no le dicen que lo espera. */
    $avisa = '(avisame|avisanos|me avisas|nos avisas|escribime|escribinos|me escribis|nos escribis|hablame|me hablas|me decis|decime|me contas|contame|me confirmas|confirmame|retomamos|seguimos|lo vemos|arrancamos|empezamos|consultar|consultame)';
    if (preg_match('/\b(sin apuro|no hay apuro|sin ningun apuro|con calma|tomate (tu|el) tiempo|quedo (atento|atenta|a disposicion)|quedamos (atentos|a disposicion))\b/u', $t)) return true;
    if (preg_match('/\b(mira|miral[oa]|miralas|revisa|revisal[oa]|pensal[oa]|hablal[oa]|hablenlo|vel[oa]|chequeal[oa]|fijate)\b.{0,20}\b(tranqui\w*|con tiempo|sin apuro)\b/u', $t)) return true;
    if (preg_match('/\bcuando (puedas|pueda|puedan|lo tengas|lo tengan|lo decidas|te decidas|decidan|lo definas|definan)\b/u', $t)) return true;
    if (preg_match('/\b' . $avisa . '\b.{0,25}\bcuando (quieras|gustes|quieran)\b|\bcuando (quieras|gustes|quieran)\b.{0,15}\b' . $avisa . '\b/u', $t)) return true;
    if (preg_match('/\b(avisame|avisanos|me avisas|nos avisas)\b|\bcualquier (cosa|duda|consulta) (me |nos )?(escrib\w+|avis\w+|dec\w+|habl\w+)\b/u', $t)) return true;
    // «Nono, tranqui», «dale tranqui»: solo, sin nada más.
    return count(explode(' ', $t)) <= 4 && (bool)preg_match('/\btranqui\w*\b/u', $t);
}

function wabot_ctx_reabrir_rechazo(&$conv) {
    unset($conv['rechazo_ts'], $conv['rechazo_motivo'], $conv['rechazo_texto']);
    if (($conv['comercial_pausa'] ?? '') === 'rechazo' && ($conv['cierre'] ?? '') === 'rechazo') {
        unset($conv['comercial_pausa'], $conv['comercial_pausa_ts'], $conv['cierre']);
        if (empty($conv['control_manual']) && empty($conv['bot_off'])) $conv['seguimiento_bloqueado'] = false;
    }
}

/**
 * Lo que deja anotado cada mensaje, apenas entra a la charla (wabot_conv_transcript). Un mensaje
 * nuevo del cliente o de Pablo obliga a mirar de nuevo todo lo que estaba por salir.
 */
function wabot_ctx_anotar(&$conv, $quien, $texto, $ts) {
    $texto = trim((string)$texto);
    $ts = (int)$ts;
    if ($quien === 'cliente') {
        $conv['ctx_reevaluar_ts'] = $ts;
        if (empty($conv['no_contactar_ts']) && !empty($conv['rechazo_ts']) && wabot_ctx_rechazo($conv['rechazo_texto'] ?? '') === 'no_contactar') {
            $conv['no_contactar_ts'] = $conv['rechazo_ts'];
        }
        $propio = wabot_ctx_norm(implode(' ', wabot_ctx_frases_propias($texto)));
        $rechazo = wabot_ctx_rechazo($texto, $conv);
        if ($texto === '' || ($rechazo !== 'no_contactar' && wabot_ctx_autorespuesta(wabot_ctx_norm($texto)))) return;
        if (!wabot_ctx_es_acuse($texto) && !preg_match('/^(?:hola|buen dia|buenas(?: tardes| noches)?)$/u', wabot_ctx_norm($texto))) unset($conv['pablo_espera_ts']);
        if (wabot_ctx_pide_humano($texto)) {
            $conv['humano_pedido_ts'] = $ts;
            $conv['humano_pedido_texto'] = mb_substr($texto, 0, 160);
        }
        if ($rechazo === 'no_contactar') $conv['no_contactar_ts'] = $ts;
        if ($rechazo !== '') {
            $conv['rechazo_ts'] = $ts;
            $conv['rechazo_motivo'] = $rechazo;
            $conv['rechazo_texto'] = mb_substr($texto, 0, 160);
            unset($conv['evaluando_ts'], $conv['evaluando_texto']);
            wabot_ctx_cancelar_espera_datos($conv, 'rechazo');
        } elseif (wabot_ctx_evalua($texto)) {
            $conv['evaluando_ts'] = $ts;
            $conv['evaluando_texto'] = mb_substr($texto, 0, 160);
            wabot_ctx_cancelar_espera_datos($conv, 'evaluando');
        } elseif (preg_match('/\b(?:quiero|queremos|decidi|decidimos|vamos a) (?:avanzar|contratar|arrancar|empezar)|\b(?:armala|hagamosla|ya lo decidimos)\b/u', $propio)) {
            wabot_ctx_reabrir_rechazo($conv);
            unset($conv['evaluando_ts'], $conv['evaluando_texto']);
        } elseif (str_contains($texto, '?') && preg_match('/\b(?:precio|pagar|pago|cuotas|plan|demo|web|cuanto|mensual|anual)\b/u', $propio)) {
            // Una consulta comercial reabre el diálogo, incluso mientras evalúa.
            wabot_ctx_reabrir_rechazo($conv);
        }
        return;
    }
    if ($quien === 'humano') {
        $conv['ctx_reevaluar_ts'] = $ts;
        $conv['pablo_ultimo_ts'] = $ts;
        // Pablo ya lo está atendiendo: el pedido de una persona quedó cumplido.
        unset($conv['humano_pedido_ts'], $conv['humano_pedido_texto']);
        if ($texto !== '' && wabot_ctx_pablo_espera($texto)) $conv['pablo_espera_ts'] = $ts;
    }
}

/**
 * Las señales que tendría la charla si se hubieran anotado desde el principio: relee el transcript
 * en orden. Para las charlas de antes del cambio (contexto-repaso.php). No toca la charla ni cancela
 * nada: devuelve solo los campos (rechazo_*, evaluando_*, humano_pedido_*, pablo_*, ctx_reevaluar_ts).
 */
function wabot_ctx_senales_de_transcript($conv) {
    $tmp = ['transcript' => []];
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        $q = (string)($fila['q'] ?? '');
        if ($q === 'cliente' || $q === 'humano') wabot_ctx_anotar($tmp, $q, (string)($fila['t'] ?? ''), (int)($fila['ts'] ?? 0));
        $tmp['transcript'][] = $fila;   // «no gracias» depende de qué fue lo último que le dijimos
    }
    unset($tmp['transcript']);
    return $tmp;
}

/** El recordatorio de los datos de la demo que estaba por salir ya no corresponde (dijo que no, o lo va a pensar). */
function wabot_ctx_cancelar_espera_datos(&$conv, $motivo) {
    if (empty($conv['datos_demo_espera_ts']) && empty($conv['datos_demo_anotado_pend'])) return;
    $soloRecordatorio = !empty($conv['datos_demo_parcial']['_sin_datos']) || !is_array($conv['datos_demo_parcial'] ?? null);
    unset($conv['datos_demo_anotado_pend']);
    // Con datos ya mandados la ficha se arma igual, en silencio (wabot_datos_demo_espera_atender); el recordatorio, no.
    if ($soloRecordatorio || $motivo === 'rechazo') {
        unset($conv['datos_demo_espera_ts'], $conv['datos_demo_espera_hasta_ts'], $conv['datos_demo_leido_filas'], $conv['datos_demo_parcial']);
        if (function_exists('wabot_datos_demo_espera_quitar') && function_exists('wabot_conversation_key')) {
            wabot_datos_demo_espera_quitar(wabot_conversation_key($conv));
        }
    }
    if (function_exists('wabot_log')) wabot_log('seguimiento_frenado', ['tel' => $conv['tel'] ?? '', 'cual' => 'datos_demo', 'motivo' => $motivo, 'al' => 'entrar_el_mensaje']);
}

/* ───────────────────────────── 2. El freno de los seguimientos ───────────────────────────── */

/** Horas mínimas desde el último mensaje del cliente antes de un seguimiento sin fecha acordada (Ajustes: seguimiento_min_horas). */
function wabot_seguimiento_min_horas($cfg) {
    $h = is_array($cfg) && array_key_exists('seguimiento_min_horas', $cfg) ? (float)$cfg['seguimiento_min_horas'] : 24.0;
    return max(24.0, min(720.0, $h));
}

/** Días que se respeta un «lo hablo con mi socio y te aviso» antes de volver a escribirle (Ajustes: seguimiento_evaluando_dias). */
function wabot_seguimiento_evaluando_dias($cfg) {
    $d = is_array($cfg) && array_key_exists('seguimiento_evaluando_dias', $cfg) ? (float)$cfg['seguimiento_evaluando_dias'] : 3.0;
    return max(0.0, min(60.0, $d));
}

function wabot_ctx_ultimo_ts($conv, $quien) {
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if ((string)($f['q'] ?? '') === $quien) return (int)($f['ts'] ?? 0);
    }
    return 0;
}

function wabot_ctx_evaluacion_activa($conv, $cfg, $ahora) {
    $ts = (int)($conv['evaluando_ts'] ?? 0);
    // Una fecha acordada en ese turno o después ya tiene su propio vencimiento.
    if ($ts <= 0 || ((int)($conv['retomar_ts'] ?? 0) > 0 && (int)($conv['retomar_marcado_ts'] ?? 0) >= $ts)) return false;
    return $ahora - $ts < wabot_seguimiento_evaluando_dias($cfg) * 86400;
}

/**
 * ¿Algo del contexto frena un seguimiento automático? Devuelve el motivo o '' si puede salir.
 * $tipo: 'texto' (un mensaje libre del bot antes de la demo), 'oferta' (el seguimiento de la oferta
 * que mandó Pablo), 'plantilla' (las de Meta de las 18 h) o 'datos_demo' (el recordatorio de los
 * datos que el cliente quedó en pasar). 'entrega' confirma material recibido o entrega una demo solicitada.
 * 'datos_falta' es el pedido de lo que falta pasada la espera de los datos (12-dic): como 'datos_demo',
 * pero sin el mínimo de horas.
 *
 *   pago       ya pagó (o avisó que pagó): deja de ser un prospecto;
 *   rechazo    dijo que no (plata, no le interesa): nada comercial hasta que vuelva a escribir;
 *   humano     pidió que lo atienda una persona y Pablo todavía no le contestó;
 *   retomar    pidió seguir en una fecha: hasta ese día, nada;
 *   evaluando  lo está viendo con otra persona: se respeta seguimiento_evaluando_dias;
 *   pablo      Pablo escribió después del último mensaje del cliente: lo acordado es lo de él;
 *   min_horas  todavía no pasaron seguimiento_min_horas desde su último mensaje.
 */
function wabot_seguimiento_freno($cv, $cfg, $ahora = null, $tipo = 'texto') {
    $ahora = $ahora ?? time();
    if (!is_array($cfg)) {
        static $cfgDefecto = null;
        if ($cfgDefecto === null) $cfgDefecto = function_exists('wabot_config_load') ? (array)wabot_config_load() : [];
        $cfg = $cfgDefecto;
    }
    if (!empty($cv['pago_confirmado_ts']) || !empty($cv['pago_recibido_ts']) || !empty($cv['pago_avisado_ts'])) return 'pago';
    if (!empty($cv['no_contactar_ts'])) return 'no_contactar';
    if ((int)($cv['rechazo_ts'] ?? 0) > 0 || (string)($cv['comercial_pausa'] ?? '') === 'rechazo'
        || in_array((string)($cv['cierre'] ?? ''), ['sin_interes', 'baja', 'rechazo'], true)) return 'rechazo';
    if ((int)($cv['humano_pedido_ts'] ?? 0) > 0) return 'humano';
    if (function_exists('wabot_retomar_activo') && wabot_retomar_activo($cv, $ahora)) {
        /* 10-dic: «Zapas Lanús, vendo zapatillas. Mañana te mando el logo» es una fecha para que ÉL
         * mande material, no para que nosotros esperemos: frenaba el acuse, la confirmación y hasta
         * la presentación de la demo, que salía de la ventana de 2 días y no se entregaba nunca. Con
         * los datos pedidos, la fecha que puso el cliente no frena lo que él mismo pidió. */
        $materialSuyo = $tipo === 'entrega' && (string)($cv['retomar_origen'] ?? '') === 'cliente'
            && (int)($cv['datos_pedidos_ts'] ?? 0) > 0 && (int)($cv['retomar_marcado_ts'] ?? 0) >= (int)$cv['datos_pedidos_ts'];
        if (!$materialSuyo) return 'retomar';
    }
    // «Lo consulto con mi socio» frena los seguimientos, no lo que el cliente mismo pidió (4-dic, Pablo:
    // Ceballes y Nany & co pidieron la demo y quedaron sin entregar): una 'entrega' sale igual.
    if ($tipo !== 'entrega' && wabot_ctx_evaluacion_activa($cv, $cfg, $ahora)) return 'evaluando';
    $cliente = function_exists('wabot_ultimo_cliente_ts') ? (int)wabot_ultimo_cliente_ts($cv) : (int)($cv['ultimo_cliente_ts'] ?? 0);
    // 'oferta' es el seguimiento de la oferta que mandó el propio Pablo: su mensaje no lo frena.
    if ($tipo === 'texto') {
        $pablo = max((int)($cv['pablo_ultimo_ts'] ?? 0), wabot_ctx_ultimo_ts($cv, 'humano'));
        if ($pablo > 0 && $pablo >= $cliente) return 'pablo';
    }
    $espera = (int)($cv['pablo_espera_ts'] ?? 0);
    if ($espera > 0 && $ahora - $espera < wabot_seguimiento_evaluando_dias($cfg) * 86400) return 'pablo';
    /* 12-dic: el pedido de los datos que faltan ('datos_falta') no espera las 24 h. Su plazo es la espera de
     * datos_demo_espera_min (Pablo, 2-dic: «pasada la hora, si el bot no tiene lo suficiente para armar
     * el prospecto, que pida más datos»). Con las 24 h no salía nunca: a esa altura WhatsApp ya no deja
     * escribir (2254 frenos «min_horas» del 1 al 12-dic, ni un recordatorio enviado; MAJO, Ale). */
    if (!in_array($tipo, ['entrega', 'datos_falta'], true) && $cliente > 0 && $ahora - $cliente < wabot_seguimiento_min_horas($cfg) * 3600) return 'min_horas';
    return '';
}

/**
 * La validación de justo antes de mandar: la llama cada cron con la charla recién releída y el
 * candado tomado. true = puede salir. Si no, deja anotado por qué (panel y log) y no se manda.
 */
function wabot_seguimiento_validar_envio(&$cv, $cfg, $ahora, $tipo, $cual) {
    $freno = wabot_cola_tiene(wabot_conversation_key($cv)) ? 'mensaje_pendiente' : wabot_seguimiento_freno($cv, $cfg, $ahora, $tipo);
    if ($freno === '') return true;
    $cv['seguimiento_frenado'] = ['ts' => (int)$ahora, 'cual' => (string)$cual, 'motivo' => $freno];
    if (function_exists('wabot_log')) wabot_log('seguimiento_frenado', ['tel' => $cv['tel'] ?? '', 'cual' => (string)$cual, 'motivo' => $freno]);
    return false;
}

/* ───────────────────────────── 3. El estado comercial ───────────────────────────── */

function wabot_estados_comerciales() {
    return [
        'pendiente_calificar' => 'Consulta pendiente de calificar',
        'pendiente_respuesta' => 'Consulta comercial pendiente de respuesta',
        'interes_demo'        => 'Interés en demo',
        'datos_pendientes'    => 'Datos pendientes',
        'demo_preparacion'    => 'Demo en preparación',
        'demo_entregada'      => 'Demo entregada',
        'evaluacion_vencida'  => 'Evaluación pendiente de retomar',
        'evaluando'           => 'Evaluación por el cliente',
        'retomar_fecha'       => 'Retomar en fecha acordada',
        'atencion_humana'     => 'Atención humana pendiente',
        'presupuesto_especial' => 'Presupuesto especial',
        'no_interesado'       => 'No interesado',
        'pago_confirmado'     => 'Pago confirmado / desarrollo',
    ];
}

/** ¿La charla tiene un presupuesto que no es el de lista? (lo cotizó Pablo a mano, o las dos webs juntas) */
function wabot_presupuesto_especial($conv, $cfg = null) {
    if (!empty($conv['comercial_dos_webs'])) return true;
    $c = $conv['comercial_cotizacion'] ?? null;
    // Solo lo que pasó una persona (Pablo, o el equipo en la charla): lo del bot es siempre de lista, la de ese día.
    if (!is_array($c) || !in_array((string)($c['origen'] ?? ''), ['pablo', 'chat', 'historico'], true)) return false;
    $campos = ['mensual', 'anual', 'unico', 'inicial'];
    $oferta = array_filter(array_intersect_key($c, array_flip($campos)));
    if (!$oferta) return false;
    if (isset($c['sena']) && in_array($c['origen'], ['pablo', 'chat'], true)) return true;
    if (!function_exists('wabot_comercial_montos_lista') || empty($c['plan'])) return true;
    if (!is_array($cfg)) $cfg = wabot_config_load();
    $lista = wabot_comercial_montos_lista($c['plan'], $cfg);
    foreach ($campos as $campo) {
        if (wabot_monto_a_numero($c[$campo] ?? '') !== wabot_monto_a_numero($lista[$campo] ?? '')) return true;
    }
    return false;
}

/**
 * En qué estado comercial está la charla, con lo que ya guarda (sin campos nuevos obligatorios).
 * El orden es de más definitivo a menos: un pago tapa todo; un no tapa la demo; etc.
 */
function wabot_estado_comercial($conv, $cfg = null, $ahora = null) {
    $ahora = $ahora ?? time();
    if (!empty($conv['pago_confirmado_ts']) || !empty($conv['pago_recibido_ts'])) return 'pago_confirmado';
    if (!empty($conv['no_contactar_ts']) || (int)($conv['rechazo_ts'] ?? 0) > 0 || (string)($conv['comercial_pausa'] ?? '') === 'rechazo'
        || in_array((string)($conv['cierre'] ?? ''), ['sin_interes', 'baja', 'rechazo'], true)) return 'no_interesado';
    if ((int)($conv['humano_pedido_ts'] ?? 0) > 0 || (string)($conv['comercial_pausa'] ?? '') === 'humano') return 'atencion_humana';
    if (function_exists('wabot_retomar_activo') && wabot_retomar_activo($conv, $ahora)) return 'retomar_fecha';
    if ((int)($conv['evaluando_ts'] ?? 0) > 0) return wabot_ctx_evaluacion_activa($conv, $cfg, $ahora) ? 'evaluando' : 'evaluacion_vencida';
    if (!empty($conv['presentado_ts'])) return 'demo_entregada';
    if ((int)($conv['form_completado_ts'] ?? 0) > 0 || !empty($conv['lead_creado'])) return 'demo_preparacion';
    if (!empty($conv['link_form_enviado']) || !empty($conv['datos_pedidos_ts']) || (int)($conv['form_link_mandado_ts'] ?? 0) > 0) return 'datos_pendientes';
    $filas = (array)($conv['transcript'] ?? []);
    $ult = $filas ? (string)(end($filas)['q'] ?? '') : '';
    if (!empty($conv['handoff_pendiente'])) return 'pendiente_respuesta';
    if (wabot_presupuesto_especial($conv, $cfg)) return 'presupuesto_especial';
    if (!empty($conv['comercial_oferta_ts']) || !empty($conv['cta_muestra'])) return $ult === 'cliente' ? 'pendiente_respuesta' : 'interes_demo';
    if (!empty($conv['precio_dado'])) return $ult === 'cliente' ? 'pendiente_respuesta' : 'evaluando';
    return $ult === 'cliente' && count($filas) > 1 ? 'pendiente_respuesta' : 'pendiente_calificar';
}

function wabot_estado_comercial_nombre($clave) {
    return wabot_estados_comerciales()[(string)$clave] ?? '';
}

/* ───────────────────────────── 4. Ejemplos por rubro ───────────────────────────── */

/**
 * Los trabajos del portfolio (portfolio/data.js, el catálogo único del sitio): id, nombre, url,
 * tipo, rubro, que, tags, estado (online = cliente real publicado; demo = muestra propia).
 * Se lee el archivo tal cual, sin copiarlo: un trabajo que se suma o se saca del portfolio queda
 * sumado o sacado acá. Si el archivo no está o cambia de formato, devuelve [] y el bot contesta
 * con el link del portfolio, sin nombrar ningún trabajo.
 */
function wabot_ejemplos_catalogo($archivo = null) {
    static $cache = [];
    $archivo = $archivo ?? (defined('WABOT_EJEMPLOS_ARCHIVO') ? WABOT_EJEMPLOS_ARCHIVO : dirname(__DIR__) . '/portfolio/data.js');
    if (isset($cache[$archivo])) return $cache[$archivo];
    $js = @file_get_contents($archivo);
    $out = [];
    if (is_string($js) && ($p = strpos($js, 'GW_TRABAJOS')) !== false
        && preg_match_all('/\{\s*id:\s*\'[^\']+\'.*?\}/su', substr($js, $p), $objs)) {
        foreach ($objs[0] as $o) {
            $e = [];
            if (preg_match_all('/(\w+):\s*\'((?:[^\'\\\\]|\\\\.)*)\'/u', $o, $campos, PREG_SET_ORDER)) {
                foreach ($campos as $c) $e[$c[1]] = stripslashes($c[2]);
            }
            if (preg_match('/tipo:\s*\[([^\]]*)\]/u', $o, $m) && preg_match_all('/\'([^\']+)\'/u', $m[1], $tipos)) $e['tipo'] = implode(',', $tipos[1]);
            if (empty($e['id']) || empty($e['url']) || !preg_match('~^https://[a-z0-9.-]+\.[a-z]{2,}(/[^\s]*)?$~i', $e['url'])) continue;
            if (strpos($e['url'], 'wa.me') !== false) continue;
            $out[] = $e + ['nombre' => '', 'tipo' => '', 'rubro' => '', 'que' => '', 'tags' => '', 'estado' => ''];
        }
    }
    return $cache[$archivo] = $out;
}

/**
 * Los dominios que hoy muestran la página de mantenimiento: las bajas y las pausas de Mantenimiento →
 * Bajas que no se reactivaron. 12-dic: a «Dónde puedo ver sus trabajos» el bot nombró
 * bernalfleetconsulting.com.ar, que está en pausa desde el 1-dic (una pausa no sale del portfolio,
 * pero tampoco se muestra como ejemplo: hoy da 503).
 */
function wabot_ejemplos_apagadas() {
    static $cache = [];
    if (!function_exists('wabot_bajas_dominios_activos') && is_file(__DIR__ . '/webs-bajas.php')) require_once __DIR__ . '/webs-bajas.php';
    if (!function_exists('wabot_bajas_dominios_activos') || !function_exists('wabot_bajas_archivo')) return [];
    $archivo = (string)wabot_bajas_archivo();
    if (!isset($cache[$archivo])) {
        try {
            $cache[$archivo] = (array)wabot_bajas_dominios_activos();
        } catch (Throwable $e) {
            $cache[$archivo] = [];
        }
    }
    return $cache[$archivo];
}

/** Las palabras del rubro que sirven para buscar (sin lo genérico: «venta», «tienda», «productos»…). */
function wabot_ejemplos_palabras($texto) {
    $vacias = ['para', 'como', 'pero', 'sobre', 'entre', 'tengo', 'tenes', 'tienen', 'quiero', 'quisiera', 'necesito', 'venta', 'ventas', 'vendo', 'vendemos',
        'vende', 'tienda', 'negocio', 'local', 'pagina', 'paginas', 'sitio', 'online', 'productos', 'producto', 'servicio', 'servicios', 'marca', 'emprendimiento',
        'mayorista', 'minorista', 'ejemplo', 'ejemplos', 'rubro', 'mismo', 'misma', 'alguna', 'alguno', 'algun', 'hicieron', 'hacen', 'hecho', 'hechas', 'tipo',
        'parecida', 'parecido', 'similar', 'similares', 'esta', 'este', 'esto', 'esas', 'esos', 'veo', 'ver', 'mostrar', 'muestra', 'trabajo', 'trabajos', 'webs',
        'dedico', 'dedicamos', 'hago', 'hacemos', 'ofrezco', 'ofrecemos', 'todo', 'toda', 'todos', 'cosas', 'varios', 'varias', 'mujer', 'hombre', 'gracias'];
    $palabras = [];
    foreach (explode(' ', wabot_ctx_norm($texto)) as $p) {
        if (mb_strlen($p) < 4 || in_array($p, $vacias, true)) continue;
        $palabras[mb_substr($p, 0, 7)] = true;   // «zapatillas» y «zapatilla», «peluquería» y «peluquero»
    }
    return array_keys($palabras);
}

/** Lo que la charla sabe del rubro del cliente, en una línea. */
function wabot_ejemplos_rubro_de_charla($conv) {
    $f = function_exists('wabot_ficha') ? (array)wabot_ficha($conv) : [];
    return trim(implode(' ', array_filter([(string)($f['rubro'] ?? ''), (string)($f['que_vende'] ?? ''), (string)($conv['descripcion'] ?? '')])));
}

/**
 * Hasta $max trabajos publicados cuyo rubro coincide con lo que busca. Solo «online» (webs de
 * clientes, terminadas y funcionando); con $conDemos, también las muestras propias, marcadas.
 */
function wabot_ejemplos_buscar($rubroTexto, $max = 2, $conDemos = false, $archivo = null) {
    $palabras = wabot_ejemplos_palabras($rubroTexto);
    if (!$palabras) return [];
    $hallados = [];
    $apagadas = wabot_ejemplos_apagadas();
    foreach (wabot_ejemplos_catalogo($archivo) as $i => $e) {
        if ($e['estado'] !== 'online' && !($conDemos && $e['estado'] === 'demo')) continue;
        if ($apagadas && function_exists('wabot_bajas_dominio') && isset($apagadas[wabot_bajas_dominio($e['url'])])) continue;
        $donde = ' ' . wabot_ctx_norm($e['que'] . ' ' . $e['tags'] . ' ' . $e['nombre']);
        $puntos = 0;
        foreach ($palabras as $p) if (mb_strpos($donde, ' ' . $p) !== false) $puntos += mb_strpos(' ' . wabot_ctx_norm($e['que']), ' ' . $p) !== false ? 2 : 1;
        if ($puntos > 0) $hallados[] = [$puntos, -$i, $e];
    }
    rsort($hallados);
    return array_map(function ($h) { return $h[2]; }, array_slice($hallados, 0, max(1, (int)$max)));
}

/** ¿Pide un ejemplo de SU rubro (no «tenés ejemplos?» a secas)? */
function wabot_ejemplos_pide_de_rubro($texto) {
    $t = wabot_ctx_norm($texto);
    return $t !== '' && (bool)preg_match('/\b(ejemplo|ejemplos|muestra|muestras|trabajo|trabajos|pagina|paginas|web|webs|tienda|tiendas|algo|alguna|alguno)\b.{0,60}\b(del? (mi|mismo|este|ese|nuestro) rubro|del rubro|parecid[ao]s?|similar(es)?|como la mia|como el mio|de lo mio|de mi rubro)\b/u', $t)
        || (bool)preg_match('/\bno (veo|encuentro|hay|aparece|vi) (ningun[ao]? |algun[ao]? )?(de|del|sobre|ejemplos? de|paginas? de|tiendas? de|webs? de)\b/u', $t)
        || (bool)preg_match('/\b(hicieron|hacen|tienen|tenes|tendras|tendrian) (algun[ao]? |alguna web |alguna pagina |alguna tienda |un ejemplo |ejemplos? )?(de|del) \p{L}{4,}/u', $t) && (bool)preg_match('/\b(ejemplo|ejemplos|hicieron|hecha|hecho|rubro)\b/u', $t);
}

/**
 * La respuesta a «tenés un ejemplo de mi rubro?»: con trabajos publicados de ese rubro, los
 * nombra con su link; si no encuentra, lo dice sin afirmar que nunca se hizo y ofrece la demo.
 * Devuelve '' cuando no pidió su rubro ni hay coincidencia: ahí va la respuesta oficial de siempre.
 */
function wabot_ejemplos_respuesta($conv, $texto, $cfg, $archivo = null) {
    $pideRubro = wabot_ejemplos_pide_de_rubro($texto);
    $busca = trim($texto . ' ' . wabot_ejemplos_rubro_de_charla($conv));
    // Primero lo que nombra en este mensaje («no veo de lencería»); si no nombra nada, el rubro de la charla.
    $hallados = wabot_ejemplos_buscar($texto, 2, false, $archivo);
    if (!$hallados) $hallados = wabot_ejemplos_buscar($busca, 2, false, $archivo);
    if ($hallados) {
        $partes = [];
        foreach ($hallados as $e) {
            $url = preg_replace('~^https://(www\.)?~', '', rtrim($e['url'], '/'));
            $partes[] = $url . ($e['que'] !== '' ? ' (' . mb_strtolower(mb_substr($e['que'], 0, 1)) . mb_substr($e['que'], 1) . ')' : '');
        }
        $plantilla = trim((string)($cfg['comercial']['ejemplos_rubro'] ?? 'Sí, mirá: {ejemplos}. Son trabajos que entregamos. Hay más en gokywebs.com/portfolio'));
        return strtr($plantilla, ['{ejemplos}' => implode(' y ', $partes)]);
    }
    if (!$pideRubro) return '';
    return trim((string)($cfg['comercial']['ejemplos_sin_rubro'] ?? 'De ese rubro puntual no tengo un ejemplo a mano para pasarte ahora. En gokywebs.com/portfolio hay webs que ya entregamos, y si querés te armamos sin cargo una demo para tu negocio, así ves cómo quedaría.'));
}
