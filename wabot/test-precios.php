<?php
/**
 * wabot/test-precios.php — el modelo comercial de las modalidades (solo CLI).
 *
 * Desde el 3-oct el bot ofrece 2 modalidades: plan mensual (Mercado Pago, sin
 * pago inicial) y plan anual (seña, el resto al entregar y después una vez por
 * año). El pago único (seña y el resto al entregar, con el hosting y el dominio
 * del primer año y el mantenimiento aparte; del 26-sep al 3-oct era la tercera
 * modalidad) queda solo para el que pide el código propio. Esta suite fija lo
 * que eso tiene que garantizar:
 *  1. La lista de precios de los cuatro tipos, y que las páginas de pago/ (y las
 *     imágenes del panel) muestren esos montos.
 *  2. El turno del precio (29-sep): la propuesta con las 2 modalidades y su monto
 *     y la oferta del primer diseño, sin link del formulario. Los links al detalle
 *     de cada modalidad ya no van en ese turno (2-oct): salen solo si el cliente
 *     pregunta (y solo si las páginas cobran los montos de la charla).
 *  3. El link del formulario sale recién con el sí del cliente.
 *  4. El precio se congela en la charla: no cambia si la lista sube, y si baja vale la lista.
 *  5. Las respuestas fijas de pago (seña, saldo, cuál conviene, devolución…).
 *  6. Ningún texto sale con {precio} o {mensualidad} crudos.
 *  7. El que no quiere pagar por mes, quiere pagar una sola vez o quiere la web propia.
 *  8. Tienda + cursos se cotiza, no se deriva.
 *  9. El precio de otro tipo y la alternativa cotizada (upgrade).
 * 10. Los textos de venta en el formato de Pablo.
 */

require_once __DIR__ . '/test-lib.php';

$cfg = wabot_config_load();
// Flujo anterior con la función desactivada; test-postprecio cubre el flujo nuevo.
$cfg['postprecio_activo'] = false;
$cfg['form_activo'] = true;
$TIPOS = ['landing', 'ecommerce', 'elearning', 'inmobiliaria'];

/** Charla ya cotizada, esperando el sí a la demo. */
function conv_cotizada($tipo, $cfg, $clave = '5491177770000TEST') {
    $c = conv_nueva($clave);
    $c['tipo'] = $tipo; $c['fase'] = 'prediseno';
    $c['precio_dado'] = true; $c['cta_muestra'] = true;
    wabot_precio_congelar($c, $tipo, $cfg);
    return $c;
}

/**
 * Charla cotizada en la que Pablo volvió a prender el bot (18-sep): después
 * del precio la charla queda derivada, y con el bot prendido de nuevo siguen
 * valiendo las respuestas de la alternativa cotizada y el sí con formulario.
 */
function conv_reactivada($tipo, $cfg, $clave = '5491177770000TEST') {
    $c = conv_cotizada($tipo, $cfg, $clave);
    $c['fase'] = 'derivado';
    return $c;
}

echo "— 1. La lista de precios —\n";

/* 26-sep a la noche (plan mensual, plan anual con seña, pago único y el
 * mantenimiento aparte del pago único); montos del 3-oct. El pago único sigue
 * en la lista para el que pide el código propio, aunque ya no se ofrece. El
 * plan con cambios ya no existe. */
foreach (['landing' => ['$20.000', '$140.000', '$240.000', '$60.000', '$15.000'],
          'ecommerce' => ['$30.000', '$190.000', '$330.000', '$60.000', '$15.000'],
          'elearning' => ['$30.000', '$190.000', '$330.000', '$60.000', '$15.000'],
          'inmobiliaria' => ['$30.000', '$190.000', '$330.000', '$60.000', '$15.000']] as $t => [$mensual, $anual, $unico, $sena, $mant]) {
    caso("$t: plan mensual $mensual, plan anual $anual con seña de $sena, pago único $unico y mantenimiento aparte $mant (26-sep a la noche; montos del 3-oct)",
        ($cfg['tipos'][$t]['mensualidad'] ?? '') === $mensual && ($cfg['tipos'][$t]['precio'] ?? '') === $anual
        && ($cfg['tipos'][$t]['sena'] ?? '') === $sena && ($cfg['tipos'][$t]['precio_unico'] ?? '') === $unico
        && ($cfg['tipos'][$t]['mantenimiento'] ?? '') === $mant);
    caso("$t: sin montos de cuota guardados ni el plan con cambios", empty($cfg['tipos'][$t]['cuotas']) && empty($cfg['tipos'][$t]['pagos3'])
        && !array_key_exists('mensualidad_cambios', $cfg['tipos'][$t]));
}
caso('los tipos son exactamente esos cuatro', array_keys($cfg['tipos']) === $TIPOS);
caso('la config es los textos del código más los ajustes de bot-config.json',
    $cfg['menu'] === wabot_textos_default()['menu'] && isset($cfg['activo']));
$v = wabot_precio_vigente(null, $cfg, 'ecommerce');
caso('el precio vigente sin charla es el de lista, modelo anual, con la seña, el resto calculado y el pago único (26-sep)',
    $v['modelo'] === 'anual' && $v['precio'] === '$190.000' && $v['sena'] === '$60.000' && $v['saldo'] === '$130.000'
    && $v['mensualidad'] === '$30.000' && $v['precio_unico'] === '$330.000', json_encode($v, JSON_UNESCAPED_UNICODE));
caso('la tabla de precios agrupa por tipo, con las 2 modalidades que se ofrecen (mensual y anual, 3-oct)',
    wabot_tabla_precios_texto($cfg) === 'Sitio profesional: plan mensual de $20.000 o plan anual de $140.000. '
        . 'Tienda online, plataforma de cursos o inmobiliaria: plan mensual de $30.000 o plan anual de $190.000.',
    wabot_tabla_precios_texto($cfg));
caso('wabot_precio_frase dice el mensual y el anual, con o sin pago único guardado (3-oct)',
    wabot_precio_frase(wabot_precio_vigente(null, $cfg, 'landing')) === 'plan mensual de $20.000 o plan anual de $140.000'
    && wabot_precio_frase(['precio' => '$140.000', 'mensualidad' => '$20.000', 'precio_unico' => '', 'modelo' => 'anual']) === 'plan mensual de $20.000 o plan anual de $140.000'
    && wabot_precio_frase(['precio' => '$290.000', 'mensualidad' => '$19.000', 'modelo' => 'doble']) === '$290.000 en un pago único o $19.000 por mes');
caso('los planes mensuales para copiar son los de la lista', $cfg['mantenimiento_planes']['landing']['precio'] === $cfg['tipos']['landing']['mensualidad']
    && $cfg['mantenimiento_planes']['otros']['precio'] === $cfg['tipos']['ecommerce']['mensualidad']);
/* Las imágenes anteriores se conservan para el historial pero se bloquean con precios nuevos. */
foreach ($TIPOS as $t) {
    $img = wabot_precio_imagenes()[$t] ?? [];
    caso("$t: imagen histórica existe pero no corresponde a la nueva cotización",
        is_file(__DIR__ . '/' . ($img['archivo'] ?? '')) && !wabot_precio_imagen_corresponde($t, null, $cfg));
}
caso('el sitio profesional tiene la suya y tienda, cursos e inmobiliaria comparten otra',
    wabot_precio_imagen_archivo('landing') === 'sitio-profesional-diseno-06.png' && wabot_precio_imagen_archivo('ecommerce') === 'cursostiendainmo.png'
    && wabot_precio_imagen_archivo('elearning') === 'cursostiendainmo.png' && wabot_precio_imagen_archivo('inmobiliaria') === 'cursostiendainmo.png'
    && wabot_precio_imagen_archivo('turnos') === '' && wabot_precio_imagen_marcador('turnos') === null);
/* La fila que queda en la charla cuando sale la imagen (27-sep, Pablo: "no veo
 * qué imagen manda"): el tipo y el orden en el texto, y el archivo como
 * adjunto, que el panel muestra. */
caso('la fila de la imagen dice el tipo y el orden, y lleva el archivo para el panel',
    wabot_respuesta_texto_transcript(wabot_precio_imagen_marcador('ecommerce')) === '[Imagen: modalidades de pago · tienda, cursos o inmobiliaria · 1 mensual, 2 anual, 3 pago único]'
    && wabot_precio_imagen_media('landing') === ['clase' => 'imagen', 'precio' => 'sitio-profesional-diseno-06.png']
    && wabot_precio_imagen_media('turnos') === null);

/* Las páginas de detalle de cada modalidad (29-sep; montos y nombres del
 * 3-oct). Cada una existe, cobra el monto de la lista y el del registro del bot
 * (wabot_planes_paginas). El mensual y el anual tienen arriba las pestañas
 * Mensual y Anual; la del pago único (solo para el que pide el código propio)
 * conserva las tres. */
$paginasTipo = ['landing' => ['mensual20000', 'anual140', 'unico240'], 'ecommerce' => ['mensual30000', 'anual190', 'unico330'],
                'elearning' => ['mensual30000', 'anual190', 'unico330'], 'inmobiliaria' => ['mensual30000', 'anual190', 'unico330']];
$htmlPagina = static fn($slug) => (string)@file_get_contents(__DIR__ . '/../pago/' . $slug . '/index.html');
foreach ($TIPOS as $t) {
    $reg = wabot_planes_paginas()[$t] ?? [];
    $montos = ['mensual' => $cfg['tipos'][$t]['mensualidad'], 'anual' => $cfg['tipos'][$t]['precio'], 'unico' => $cfg['tipos'][$t]['precio_unico']];
    foreach (array_combine(['mensual', 'anual', 'unico'], $paginasTipo[$t]) as $modalidad => $slug) {
        $monto = $montos[$modalidad];
        caso("$t: la página gokywebs.com/pago/$slug existe y cobra $monto, lo mismo que la lista y que el registro del bot",
            ($reg[$modalidad]['pagina'] ?? '') === $slug && ($reg[$modalidad]['monto'] ?? '') === $monto
            && mb_strpos($htmlPagina($slug), '<strong class="plan-price">' . $monto . '</strong>') !== false);
    }
}
caso('sin registro para un tipo que no se cotiza, no hay links', !wabot_planes_paginas_corresponde('turnos', null, $cfg));
foreach (['anual140' => ['landing', '$80.000'], 'anual190' => ['ecommerce', '$130.000'], 'unico240' => ['landing', '$160.000'], 'unico330' => ['ecommerce', '$230.000']] as $slug => [$t, $resto]) {
    $total = str_starts_with($slug, 'anual') ? $cfg['tipos'][$t]['precio'] : $cfg['tipos'][$t]['precio_unico'];
    // 26-oct: la seña del pago único es otra ($80.000 el sitio, $100.000 el resto); la del anual sigue en $60.000.
    $sena = str_starts_with($slug, 'anual') ? $cfg['tipos'][$t]['sena'] : ['landing' => '$80.000', 'ecommerce' => '$100.000'][$t];
    caso("pago/$slug: la seña de $sena y el resto de $resto suman $total, y la condición nombra los dos",
        wabot_monto_a_numero($sena) + wabot_monto_a_numero($resto) === wabot_monto_a_numero($total)
        && mb_strpos($htmlPagina($slug), '<strong>' . $sena . '</strong>') !== false && mb_strpos($htmlPagina($slug), '<strong>' . $resto . '</strong>') !== false
        && mb_strpos($htmlPagina($slug), "seña de $sena y el resto, $resto,") !== false);
}
// 24-oct: el anual del resto subió a $190.000; la página de $190.000 sigue en línea y es la que recibe
// una charla cotizada antes (wabot_planes_paginas_de), con su seña y su resto.
caso('pago/anual190 sigue en línea: $190.000, seña de $60.000 y el resto de $130.000',
    mb_strpos($htmlPagina('anual190'), '<strong class="plan-price">$190.000</strong>') !== false
    && mb_strpos($htmlPagina('anual190'), 'seña de $60.000 y el resto, $130.000,') !== false);
$cViejo = ['tipo' => 'ecommerce', 'precio_cotizado' => '$190.000', 'sena_cotizada' => '$60.000', 'mensualidad_cotizada' => '$30.000', 'precio_unico_cotizado' => '$330.000', 'precio_modelo' => 'anual'];
caso('una tienda cotizada en $190.000 recibe pago/anual190 y sus links salen; una nueva, pago/anual190',
    (wabot_planes_paginas_de('ecommerce', $cViejo, $cfg)['anual']['pagina'] ?? '') === 'anual190'
    && wabot_planes_paginas_corresponde('ecommerce', $cViejo, $cfg)
    && (wabot_planes_paginas_de('ecommerce', ['tipo' => 'ecommerce'], $cfg)['anual']['pagina'] ?? '') === 'anual190',
    json_encode(wabot_planes_paginas_de('ecommerce', $cViejo, $cfg), JSON_UNESCAPED_UNICODE));
caso('un monto congelado sin página propia no inventa una: queda la de lista y los links no salen',
    (wabot_planes_paginas_de('ecommerce', ['precio_cotizado' => '$197.000'] + $cViejo, $cfg)['anual']['pagina'] ?? '') === 'anual190'
    && !wabot_planes_paginas_corresponde('ecommerce', ['precio_cotizado' => '$197.000'] + $cViejo, $cfg));// 26-oct (Pablo): "en pago único sacá lo del mantenimiento"; unico220 ($220.000) sigue en línea para los que ya lo tenían.
caso('pago único: la página dice que la web queda tuya y ya no ofrece el mantenimiento aparte; unico220 sigue en línea',
    mb_strpos($htmlPagina('unico240'), 'La web queda 100% tuya') !== false && mb_strpos($htmlPagina('unico330'), 'La web queda 100% tuya') !== false
    && mb_strpos($htmlPagina('unico240'), 'el mantenimiento no viene incluido') === false && mb_strpos($htmlPagina('unico330'), 'el mantenimiento no viene incluido') === false
    && mb_strpos($htmlPagina('unico220'), '<strong class="plan-price">$220.000</strong>') !== false);
foreach ($paginasTipo as $t => $slugs) {
    if ($t === 'elearning' || $t === 'inmobiliaria') continue;   // comparten las páginas de la tienda
    foreach ($slugs as $slug) {
        $html = $htmlPagina($slug);
        preg_match_all('#<a href="\.\./([a-z0-9]+)/"( aria-current="page")?>([^<]+)</a>#u', $html, $m, PREG_SET_ORDER);
        $marcadas = array_values(array_column(array_filter($m, fn($x) => !empty($x[2])), 1));
        // 26-oct: las tres páginas tienen las tres pestañas, en el orden de los precios: pago único, anual, mensual.
        // 3-nov (Pablo: anual y mensual, nada más): el mensual y el anual ya no muestran la del pago único.
        // 14-nov (Pablo: vuelve el pago único junto con la suscripción): las tres pestañas otra vez en las tres.
        $pestanas = [$slugs[2], $slugs[1], $slugs[0]];
        $nombres = ['Pago único', 'Anual', 'Mensual'];
        // Del 31-oct al 2-nov (prueba de precios, grupo A) las otras dos no mostraban el anual; volvió con el grupo A2.
        caso("pago/$slug: arriba tiene las pestañas " . implode(', ', $nombres) . " del mismo tipo de web, con la suya marcada",
            array_column($m, 1) === $pestanas && array_column($m, 3) === $nombres && $marcadas === [$slug],
            json_encode($m, JSON_UNESCAPED_UNICODE));
        caso("pago/$slug: carga planes.js y no queda ningún script suelto en la página",
            strpos($html, '<script src="../planes.js?v=') !== false && strpos($html, 'id="plan"') !== false
            && !preg_match('#<script>#', $html));
    }
}

echo "— 2. El turno del precio: la propuesta con las modalidades y la oferta del primer diseño, sin los links al detalle (29-sep; 2-oct) —\n";

$c = conv_nueva('5491177770001TEST');
$r = wabot_pitch('landing', $c, $cfg);
$r0 = wabot_personalizar($r[0] ?? '', $c);
caso('son dos mensajes: la propuesta con las modalidades y, aparte, la oferta del primer diseño; los links al detalle ya no van (2-oct)', count($r) === 2);
caso('arranca "Para lo que me contás, te podemos armar", sin "Lo mejor para" ni link (18-sep)',
    str_starts_with($r0, 'Para lo que me contás, te podemos armar un sitio profesional completo')
    && mb_stripos($r0, 'Lo mejor para') === false && strpos($r0, 'presupuestos/') === false, $r0);
caso('termina con "Podés elegir 1 de estas 2 modalidades:" y los dos montos de la lista, sin el pago único ni la versión larga de lo que incluye cada una (29-sep; 3-oct)',
    str_ends_with($r0, modalidades_de_precio('$20.000', '$140.000'))
    && mb_strpos($r0, "\n\nPodés elegir 1 de estas 2 modalidades:\n\n1. Mensual: ") !== false
    && strpos($r0, 'Las 2 incluyen la web completa:') === false && mb_stripos($r0, 'seña') === false
    && mb_stripos($r0, 'pago único') === false && strpos($r0, '$240.000') === false, $r0);
caso('los links a las páginas del sitio profesional no van en el turno del precio (2-oct)',
    !in_array(links_de_precio('landing'), $r, true) && strpos(implode("\n", $r), 'gokywebs.com/pago/') === false,
    json_encode($r, JSON_UNESCAPED_UNICODE));
$cTiendaPanel = conv_nueva('5491177770006TEST');
$rTiendaPanel = wabot_pitch('ecommerce', $cTiendaPanel, $cfg);
caso('la tienda tampoco manda los links de sus páginas en el turno del precio (2-oct)',
    count($rTiendaPanel) === 2 && !in_array(links_de_precio('ecommerce'), $rTiendaPanel, true)
    && strpos(implode("\n", $rTiendaPanel), 'gokywebs.com/pago/') === false,
    json_encode($rTiendaPanel, JSON_UNESCAPED_UNICODE));
caso('sin "son alternativas, no se abonan las dos"', mb_stripos($r0, 'alternativas') === false && mb_stripos($r0, 'no se abonan') === false);
caso('el segundo mensaje ofrece el primer diseño sin cargo y pregunta',
    ($r[1] ?? '') === wabot_tres_pasos_texto($c, $cfg) && mb_stripos($r[1], 'sin cargo un primer diseño') !== false
    && str_ends_with($r[1], 'Querés que lo armemos?') && strpos($r[1], '$') === false, $r[1] ?? '');
caso('la oferta ya no dice "demo gratis"', mb_stripos($r[1] ?? '', 'demo') === false && mb_stripos($r[1] ?? '', 'gratis') === false);
caso('y sin el link del formulario', strpos(implode("\n", $r), 'gokywebs.com/form/') === false);
caso('el precio queda congelado en la charla: plan anual con su seña, mensual y pago único, modelo anual (19-sep; el pago único desde el 26-sep, aunque desde el 3-oct no se ofrezca)',
    ($c['precio_cotizado'] ?? '') === '$140.000' && ($c['sena_cotizada'] ?? '') === '$60.000' && ($c['mensualidad_cotizada'] ?? '') === '$20.000'
    && ($c['precio_unico_cotizado'] ?? '') === '$240.000' && ($c['precio_modelo'] ?? '') === 'anual' && (int)($c['precio_cotizado_ts'] ?? 0) > 0);
$cSinSena = $c; $cSinSena['sena_cotizada'] = '';
caso('una charla cotizada el 19-sep a la mañana, sin seña congelada, toma la de lista',
    wabot_precio_vigente($cSinSena, $cfg)['sena'] === '$60.000' && wabot_precio_vigente($cSinSena, $cfg)['saldo'] === '$80.000');
$cSinUnico = $c; unset($cSinUnico['precio_unico_cotizado']);
caso('una charla cotizada antes del 26-sep a la noche, sin pago único congelado, toma el de lista',
    wabot_precio_vigente($cSinUnico, $cfg)['precio_unico'] === '$240.000');
caso('el link todavía no se marcó como enviado', empty($c['link_form_enviado']));
caso('el bot queda esperando la respuesta a la oferta', $c['fase'] === 'prediseno' && !empty($c['oferta_diseno_ts']) && empty($c['bot_off']));
caso('el contador para el sí corto empieza en cero', ($c['precio_turnos_desde'] ?? null) === 0);
caso('la oferta sale con la demora fija de 2 segundos', wabot_demora_tipeo($r[1], $cfg) === 2.0);
caso('pasa entero por el punto único de salida: propuesta con las modalidades y oferta, sin links (2-oct)',
    (function () use ($cfg, $r, $c) { $out = wabot_salida_preparar($r, $c, $cfg);
        return count($out) === 2 && str_ends_with($out[0], modalidades_de_precio('$20.000', '$140.000'))
            && !in_array(links_de_precio('landing'), $out, true) && mb_stripos($out[1], 'primer diseño') !== false; })());
caso('y en ninguno de los dos aparece la línea vieja de "si te cierra"',
    preg_match('/si te cierra|si va por ah|si te gusta la idea/iu', implode(' ', $r)) === 0);

foreach (['ecommerce' => 'una tienda online completa', 'inmobiliaria' => 'una web inmobiliaria completa',
          'elearning' => 'una plataforma de cursos completa'] as $tipo => $arranque) {
    $c = conv_nueva('5491177770003TEST');
    $r = wabot_pitch($tipo, $c, $cfg);
    $t = wabot_personalizar($r[0] ?? '', $c);
    caso("$tipo: la frase fija de su tipo y las 2 modalidades con su monto, sin los links de las páginas de la tienda (2-oct; 3-oct)",
        strpos($t, 'Para lo que me contás, te podemos armar ' . $arranque) === 0
        && str_ends_with($t, modalidades_de_precio('$30.000', '$190.000'))
        && count($r) === 2 && !in_array(links_de_precio($tipo), $r, true), $t);
}
$c = conv_nueva('5491177770002TEST');
$c['rubro_pitch'] = 'tu centro de estética';
$r = wabot_pitch('landing', $c, $cfg);
caso('con el rubro sabido, la propuesta lo nombra: "Para tu centro de estética, te podemos armar…"',
    strpos(wabot_personalizar($r[0], $c), 'Para tu centro de estética, te podemos armar un sitio profesional completo') === 0,
    wabot_personalizar($r[0], $c));
caso('"pago inicial", nunca "primer pago" (14-sep)', mb_stripos(implode(' ', $r), 'primer pago') === false);

$c = conv_nueva('5491177770004TEST');
$c['pidio_precio'] = true;
$c['rubro_pitch'] = 'tu pastelería';
$r = wabot_precio('ecommerce', $c, $cfg);
caso('el que pidió el precio de entrada recibe el mismo formato',
    strpos(wabot_personalizar($r[0], $c), 'Para tu pastelería, te podemos armar una tienda online') === 0
    && mb_stripos($r[0], 'para lo tuyo va') === false, $r[0]);
caso('con la oferta del primer diseño en su propio mensaje, detrás del precio (sin links, 2-oct)', count($r) === 2 && mb_stripos($r[1], 'primer diseño') !== false
    && !in_array(links_de_precio('ecommerce'), $r, true));

$c = conv_nueva('5491177770005TEST'); $c['demo_pedida_entrada'] = true;
$r = wabot_precio('landing', $c, $cfg);
caso('el anuncio viejo de demo también ve primero el precio y la oferta, sin los links ni el formulario pegado',
    count($r) === 2 && mb_stripos($r[1], 'primer diseño') !== false && !tiene_form($r) && !in_array(links_de_precio('landing'), $r, true),
    json_encode($r, JSON_UNESCAPED_UNICODE));

/* Rubro y precio en un solo turno (15-sep): el que dice a qué se dedica y
 * pregunta cuánto sale recibe el precio, sin repregunta. */
foreach (['Soy electricista, cuánto sale la web?' => ['rubro_landing', 'landing'],
          'Tengo una inmobiliaria, qué precio tiene?' => ['rubro_inmobiliaria', 'inmobiliaria'],
          'Vendo ropa para bebés, cuánto sale una tienda con carrito?' => ['rubro_ecommerce', 'ecommerce']] as $m => $par) {
    $c = conv_nueva('QATESTREGLOGICA15'); wabot_conv_transcript($c, 'cliente', $m); $c['ultimo_cliente_ts'] = time();
    clasifica([$par[0]]);
    $out = wabot_salida_preparar(wabot_responder($m, $c, $cfg), $c, $cfg) ?? [];
    $txt = implode("\n", $out);
    caso('rubro y precio en un turno: ' . $par[1], $c['tipo'] === $par[1] && !empty($c['precio_dado']), $txt);
    caso('los links a las modalidades no van en el turno del precio (2-oct): ' . $par[1], !in_array(links_de_precio($par[1]), $out, true), $txt);
    caso('sin repregunta ni marcadores: ' . $par[1], !preg_match('/a qu[eé] te dedic|\{\w+\}/iu', $txt), $txt);
}
foreach (['Cuánto sale una web?', 'Cuánto sale una web para mostrar mis servicios y cuánto una tienda online?'] as $m) {
    $c = conv_nueva('QATESTREGLOGICA15'); wabot_conv_transcript($c, 'cliente', $m); $c['ultimo_cliente_ts'] = time();
    clasifica(['pregunta_info'], ['info_keys' => ['precio_sin_rubro']]);
    $txt = implode("\n", wabot_salida_preparar(wabot_responder($m, $c, $cfg), $c, $cfg) ?? []);
    caso('sin actividad no inventa precio: ' . $m, empty($c['precio_dado']) && strpos($txt, '$') === false && strpos($txt, 'Te consulto, a qué te dedicás') !== false, $txt);
}

echo "— 2b. Con otros montos y por Instagram (29-sep) —\n";

/* Las 2 modalidades (3-oct) van con su monto en el mismo mensaje que la propuesta, con
 * los montos de ESTA charla y en cualquier canal (wabot_servicio_texto). Los
 * links al detalle salen solo si las páginas de pago/ cobran esos montos
 * (wabot_planes_paginas_corresponde): a una charla cotizada con los montos de
 * antes le mostrarían en la página otros precios. */
// La versión larga (dos_formas), que sigue saliendo cuando vuelve a pedir el precio: desde el 3-oct, mensual y anual.
$lineas3 = static fn($m, $a) => "1. Plan mensual: $m por mes, incluye mantenimiento\n2. Plan anual: $a por año, incluye mantenimiento\n\n";
$cWa = conv_cotizada('landing', $cfg, '5491177770200TEST');
caso('WhatsApp con los montos de la lista: las páginas corresponden y el texto son las 2 modalidades con su monto',
    wabot_planes_paginas_corresponde('landing', $cWa, $cfg)
    && wabot_servicio_texto('landing', $cWa, $cfg) === modalidades_de_precio('$20.000', '$140.000'));
$cIgPrecio = conv_nueva('ig5491177770201TEST', ['canal' => 'instagram']);
$rIgPrecio = wabot_pitch('ecommerce', $cIgPrecio, $cfg);
caso('por Instagram sale igual que por WhatsApp: la propuesta con las modalidades y la oferta, en dos mensajes, sin los links (2-oct)',
    count($rIgPrecio) === 2 && !in_array(links_de_precio('ecommerce'), $rIgPrecio, true)
    && mb_stripos($rIgPrecio[1] ?? '', 'primer diseño') !== false,
    json_encode($rIgPrecio, JSON_UNESCAPED_UNICODE));
$rIg0 = wabot_personalizar($rIgPrecio[0] ?? '', $cIgPrecio);
caso('y la propuesta cierra con las 2 modalidades y sus montos de la lista, sin la versión larga y sin marcadores',
    str_ends_with($rIg0, modalidades_de_precio('$30.000', '$190.000'))
    && mb_strpos($rIg0, 'Las 2 incluyen la web completa:') === false
    && mb_strpos($rIg0, 'Y también el mantenimiento:') === false
    && strpos($rIg0, '{') === false, $rIg0);
/* Cotizada con el test de precios del 26-sep (tienda $40.000 por mes y
 * $179.000 por año; el pago único no se congelaba). Desde el 9-oct (plan de
 * traspaso: "si el cliente ya recibió una cotización, se mantiene el precio
 * anterior incluso si la tarifa actual es menor") vale lo suyo, mensual y
 * anual; el pago único, que no se congeló, sale de lista. Con
 * cotizacion_conservar=false vuelve la regla del 26-sep (vale la lista si
 * bajó). La página del plan anual dice $240.000: van las modalidades con sus
 * montos y no los links. */
$cfgLista = $cfg; $cfgLista['cotizacion_conservar'] = false;
$cTest = array_merge(conv_nueva('5491177770202TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true, 'fase' => 'prediseno',
    'precio_cotizado' => '$179.000', 'sena_cotizada' => '$60.000', 'mensualidad_cotizada' => '$40.000', 'precio_modelo' => 'anual',
    'precio_cotizado_ts' => strtotime('2026-09-26 12:00:00 -03:00')]);
$vTest = wabot_precio_vigente($cTest, $cfg);
caso('la cotizada con el test de precios mantiene mensual $40.000 y anual $179.000 (9-oct) y el pago único de lista',
    $vTest['mensualidad'] === '$40.000' && $vTest['precio'] === '$179.000' && $vTest['precio_unico'] === '$330.000'
    && $vTest['sena'] === '$60.000' && $vTest['saldo'] === '$119.000', json_encode($vTest, JSON_UNESCAPED_UNICODE));
$vTestLista = wabot_precio_vigente($cTest, $cfgLista);
caso('con cotizacion_conservar apagado vale lo que bajó en la lista (regla del 26-sep): mensual $30.000',
    $vTestLista['mensualidad'] === '$30.000' && $vTestLista['precio'] === '$179.000', json_encode($vTestLista, JSON_UNESCAPED_UNICODE));
$servTest = wabot_servicio_texto('ecommerce', $cTest, $cfg);
caso('a esa charla las páginas no le corresponden: las 2 modalidades con sus montos y sin links',
    !wabot_planes_paginas_corresponde('ecommerce', $cTest, $cfg) && wabot_planes_links_texto('ecommerce', $cTest, $cfg) === ''
    && $servTest === modalidades_de_precio('$40.000', '$179.000'), $servTest);
$cCierre = $cTest;
$cierreTest = wabot_precio_cierre(wabot_pitch_precio_texto('ecommerce', $cfg, $cCierre), 'ecommerce', $cCierre, $cfg);
caso('y el turno del precio sale sin el mensaje de links: la propuesta con esos montos y la oferta, en dos mensajes',
    count($cierreTest) === 2 && !in_array(links_de_precio('ecommerce'), $cierreTest, true)
    && str_ends_with(trim($cierreTest[0]), modalidades_de_precio('$40.000', '$179.000')) && mb_stripos($cierreTest[1], 'primer diseño') !== false,
    json_encode($cierreTest, JSON_UNESCAPED_UNICODE));
// El sitio profesional del test de precios (mensual $30.000, con un anual más bajo que el de la lista de hoy, $160.000) y el de la lista del 19 al 25-sep ($20.000 / $89.000): se mantienen los suyos (9-oct).
foreach ([['$30.000', '$109.000', '$30.000'], ['$20.000', '$89.000', '$20.000']] as [$mesCongelado, $anualCongelado, $mesVigente]) {
    $cSitio = array_merge(conv_nueva('5491177770203TEST'), ['tipo' => 'landing', 'precio_dado' => true, 'precio_cotizado' => $anualCongelado,
        'sena_cotizada' => '$40.000', 'mensualidad_cotizada' => $mesCongelado, 'precio_modelo' => 'anual']);
    $servSitio = wabot_servicio_texto('landing', $cSitio, $cfg);
    caso("sitio cotizado con $mesCongelado / $anualCongelado: sin links, con $mesVigente por mes y su anual",
        !wabot_planes_paginas_corresponde('landing', $cSitio, $cfg) && $servSitio === modalidades_de_precio($mesVigente, $anualCongelado), $servSitio);
}
// 3-oct: el detalle lista mensual y anual, así que un pago único congelado distinto no frena los links;
// la página del pago único se compara solo cuando es la elegida.
$cUnicoBajo = conv_cotizada('ecommerce', $cfg, '5491177770204TEST');
$cUnicoBajo['precio_unico_cotizado'] = '$279.000';
caso('con solo el pago único distinto, los links del mensual y el anual van igual',
    wabot_planes_paginas_corresponde('ecommerce', $cUnicoBajo, $cfg)
    && !wabot_planes_paginas_corresponde('ecommerce', $cUnicoBajo, $cfg, ['unico'])
    && wabot_servicio_texto('ecommerce', $cUnicoBajo, $cfg) === modalidades_de_precio('$30.000', '$190.000'));
// El caso de todos los días: los tres montos son los de la lista.
$cIgualLista = conv_cotizada('landing', $cfg, '5491177770205TEST');
caso('con los tres montos de la lista, las páginas están y los links (mensual y anual) salen tal cual',
    wabot_planes_links_texto('landing', $cIgualLista, $cfg) === links_de_precio('landing')
    && wabot_planes_links_texto('elearning', conv_cotizada('elearning', $cfg, '5491177770206TEST'), $cfg) === links_de_precio('elearning'));

echo "— 3. El link del formulario sale con el sí —\n";

foreach (['dale', 'si, quiero la demo', 'ok', 'me interesa'] as $i => $si) {
    $c = conv_nueva('549117777002' . $i . 'TEST');
    clasifica(['rubro_landing']);
    wabot_engine('soy abogado', $c, $cfg);
    clasifica(['otro']);
    $r = wabot_engine($si, $c, $cfg);
    caso("\"$si\" después de los tres pasos recibe el formulario", tiene_form($r), json_encode($r, JSON_UNESCAPED_UNICODE));
}
$c = conv_nueva('5491177770030TEST');
clasifica(['rubro_landing']); wabot_engine('soy abogado', $c, $cfg);
clasifica(['otro']);          wabot_engine('dale', $c, $cfg);
clasifica(['otro']);          $r = wabot_engine('gracias', $c, $cfg);
caso('una vez mandado, el acuse siguiente no lo repite', !tiene_form($r));
$c = conv_nueva('5491177770034TEST');
wabot_pitch('landing', $c, $cfg);
clasifica(['pregunta_info'], ['info_keys' => ['plazos']]);
$r = wabot_engine('dale, cuánto tarda la demo?', $c, $cfg);
caso('pero una pregunta no cuenta como sí: se le contesta en lugar de mandarle el formulario',
    !tiene_form($r) && !empty($r), json_encode($r, JSON_UNESCAPED_UNICODE));

echo "— 4. El precio congelado no cambia si sube la lista; y desde el 9-oct tampoco si baja (con cotizacion_conservar apagado, vale la lista) —\n";

$c = conv_nueva('5491177770040TEST');
wabot_pitch('ecommerce', $c, $cfg);
$cfgSube = $cfg;
$cfgSube['tipos']['ecommerce']['precio'] = '$395.000';
$cfgSube['tipos']['ecommerce']['mensualidad'] = '$43.000';
$cfgSube['tipos']['ecommerce']['precio_unico'] = '$450.000';
$res = wabot_precio_resumen($c, $cfgSube);
caso('el resumen repite el precio que se le dio, no el de la lista nueva',
    mb_strpos($res, $lineas3('$30.000', '$190.000')) !== false
    && strpos($res, '$395.000') === false && strpos($res, '$43.000') === false && strpos($res, '$450.000') === false, $res);
caso('lo mismo la respuesta de pago',
    strpos(wabot_texto_pago($c, $cfgSube), '$30.000') !== false && strpos(wabot_texto_pago($c, $cfgSube), '$43.000') === false
    && strpos(wabot_texto_pago($c, $cfgSube), 'anual de $190.000') !== false && strpos(wabot_texto_pago($c, $cfgSube), '$395.000') === false,
    wabot_texto_pago($c, $cfgSube));
// 2-oct: la del mantenimiento ya no repite la mensualidad (respuestas cortas); igual no toma la de la lista nueva.
caso('y la del mantenimiento no toma la mensualidad nueva', strpos(wabot_texto_mantenimiento($c, $cfgSube), '$43.000') === false,
    wabot_texto_mantenimiento($c, $cfgSube));
caso('un cliente nuevo sí recibe la lista nueva',
    strpos(wabot_msg_precio_texto('ecommerce', $cfgSube, conv_nueva('5491177770041TEST')), '$43.000') !== false);
caso('wabot_precio_vigente devuelve lo congelado aunque la lista suba',
    wabot_precio_vigente($c, $cfgSube) === wabot_precio_vigente($c, $cfg));
/* Si la lista baja: desde el 9-oct (plan de traspaso) se mantiene lo cotizado
 * igual; la regla del 26-sep (vale la lista, wabot_monto_menor, monto por
 * monto) queda detrás de cotizacion_conservar=false. */
$cfgBaja = $cfg;
$cfgBaja['tipos']['ecommerce']['mensualidad'] = '$24.900';
$cfgBaja['tipos']['ecommerce']['precio_unico'] = '$279.000';
$cfgBaja['tipos']['ecommerce']['sena'] = '$50.000';
$cfgBaja['tipos']['ecommerce']['precio'] = '$270.000';   // este sube: queda el congelado ($190.000)
$vConserva = wabot_precio_vigente($c, $cfgBaja);
caso('si la lista baja, lo cotizado se mantiene igual (9-oct): mensual, pago único, seña y anual congelados',
    $vConserva['mensualidad'] === '$30.000' && $vConserva['precio_unico'] === '$330.000' && $vConserva['sena'] === '$60.000'
    && $vConserva['precio'] === '$190.000' && $vConserva['saldo'] === '$130.000', json_encode($vConserva, JSON_UNESCAPED_UNICODE));
caso('y el resumen repite los montos cotizados', mb_strpos(wabot_precio_resumen($c, $cfgBaja), $lineas3('$30.000', '$190.000')) !== false, wabot_precio_resumen($c, $cfgBaja));
$cfgBaja['cotizacion_conservar'] = false;
$vBaja = wabot_precio_vigente($c, $cfgBaja);
caso('con cotizacion_conservar apagado, si la lista baja vale la lista: el mensual, el pago único y la seña bajan, y el anual que subió queda congelado',
    $vBaja['mensualidad'] === '$24.900' && $vBaja['precio_unico'] === '$279.000' && $vBaja['sena'] === '$50.000'
    && $vBaja['precio'] === '$190.000' && $vBaja['saldo'] === '$140.000', json_encode($vBaja, JSON_UNESCAPED_UNICODE));
caso('y el resumen dice los montos que bajaron (el mensual; el pago único ya no va en el resumen)',
    mb_strpos(wabot_precio_resumen($c, $cfgBaja), $lineas3('$24.900', '$190.000')) !== false, wabot_precio_resumen($c, $cfgBaja));
caso('wabot_monto_menor: el congelado, salvo que la lista sea más baja; si falta uno, el otro',
    wabot_monto_menor('$40.000', '$29.000') === '$29.000' && wabot_monto_menor('$190.000', '$190.000') === '$190.000'
    && wabot_monto_menor('$29.000', '$29.000') === '$29.000' && wabot_monto_menor('', '$29.000') === '$29.000'
    && wabot_monto_menor('$40.000', '') === '$40.000' && wabot_monto_menor('$40.000', '$0') === '$40.000');
/* El caso de esa noche: una tienda congelada con el test de precios (mensual
 * $40.000, anual $180.000, pago único $390.000). Desde el 9-oct vale lo suyo
 * entero; con cotizacion_conservar apagado valía mensual $30.000 y pago único
 * $330.000 (que bajaron) y conservaba el anual de $180.000 (la lista subió). */
$cCongTest = array_merge(conv_nueva('5491177770042TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true, 'precio_cotizado' => '$180.000',
    'sena_cotizada' => '$60.000', 'mensualidad_cotizada' => '$40.000', 'precio_unico_cotizado' => '$390.000', 'precio_modelo' => 'anual']);
$vCongTest = wabot_precio_vigente($cCongTest, $cfg);
caso('la tienda congelada con $40.000 / $180.000 / $390.000 hoy vale eso mismo (9-oct)',
    $vCongTest['mensualidad'] === '$40.000' && $vCongTest['precio'] === '$180.000' && $vCongTest['precio_unico'] === '$390.000',
    json_encode($vCongTest, JSON_UNESCAPED_UNICODE));
// 3-oct: la frase del cliente dice el mensual y el anual; el boceto (para Pablo) sigue anotando el pago único.
caso('y la frase del precio y el boceto dicen esos montos',
    wabot_precio_frase($vCongTest) === 'plan mensual de $40.000 o plan anual de $180.000'
    && wabot_lead_cotizado($cCongTest, $cfg) === 'Plan mensual $40.000, plan anual $180.000 (seña $60.000) o pago único $390.000',
    wabot_lead_cotizado($cCongTest, $cfg));
$vCongLista = wabot_precio_vigente($cCongTest, $cfgLista);
caso('con cotizacion_conservar apagado valía $30.000 / $180.000 / $330.000 (regla del 26-sep)',
    $vCongLista['mensualidad'] === '$30.000' && $vCongLista['precio'] === '$180.000' && $vCongLista['precio_unico'] === '$330.000',
    json_encode($vCongLista, JSON_UNESCAPED_UNICODE));
$cR = $c; $cR['ultimo_ts'] = time() - 30 * 86400;
wabot_conv_reset_si_vieja($cR, $cfg, time());
caso('el reset de sesión libera el precio congelado', empty($cR['precio_cotizado']) && empty($cR['mensualidad_cotizada']));
// Sin precio congelado, un pago único guardado de antes ya no vale: la charla nueva cotiza con la lista.
caso('y sin precio congelado tampoco vale el pago único guardado: vale la lista',
    wabot_precio_vigente(array_merge($cR, ['tipo' => 'ecommerce']), $cfgSube)['precio_unico'] === '$450.000');

/* Cotizada del 10 al 14-sep, con la mensualidad sola (snapshot 'mensual'):
 * conserva SU mensualidad y se le ofrece también el plan anual de lista. */
$cM = array_merge(conv_nueva('5491177770050TEST'), ['tipo' => 'landing', 'precio_dado' => true, 'fase' => 'prediseno',
    'cta_muestra' => true, 'precio_cotizado' => '$40.000', 'mensualidad_cotizada' => '$15.000', 'precio_modelo' => 'mensual']);
$vM = wabot_precio_vigente($cM, $cfg);
caso('el snapshot mensual conserva su mensualidad y toma el plan anual y el pago único de lista (19-sep)',
    $vM['modelo'] === 'anual' && $vM['mensualidad'] === '$15.000' && $vM['precio'] === '$140.000' && $vM['sena'] === '$60.000'
    && $vM['precio_unico'] === '$240.000', json_encode($vM, JSON_UNESCAPED_UNICODE));
caso('y la respuesta de pago dice las 2 modalidades con esos montos, sin el pago único (3-oct)',
    strpos(wabot_texto_pago($cM, $cfg), 'mensual de $15.000 por mes, por Mercado Pago y sin permanencia, o anual de $140.000') !== false
    && mb_stripos(wabot_texto_pago($cM, $cfg), 'pago único') === false,
    wabot_texto_pago($cM, $cfg));
$cV = array_merge(conv_nueva('5491177770051TEST'), ['tipo' => 'landing', 'precio_dado' => true]);
caso('sin snapshot (charla anterior al 10-sep) vale la lista de hoy, modelo anual',
    wabot_precio_vigente($cV, $cfg)['precio'] === '$140.000' && wabot_precio_vigente($cV, $cfg)['modelo'] === 'anual');

echo "— 5. Las respuestas fijas de pago (batería del 15-sep) —\n";

$c21 = conv_cotizada('landing', $cfg, '997FPTEST');
$v21 = wabot_precio_vigente($c21, $cfg);
$sena21 = $v21['sena']; $mens21 = $v21['mensualidad'];
$anualMil = (int)(wabot_monto_a_numero($v21['precio']) / 1000);
$mensMil = str_replace('.', '', $mens21);

$rCostos = wabot_respuesta_pago_fija('Con el plan anual despues tengo que pagar algo mas?', $c21, $cfg);
// 26-sep a la noche: sin el plan con cambios, los dos planes incluyen un cambio por mes.
caso('lo que queda para después: nada aparte con los planes, que incluyen un cambio por mes, sin la demo (19-sep)',
    is_array($rCostos) && mb_stripos($rCostos[0], 'no hay costos aparte') !== false && mb_stripos($rCostos[0], 'un cambio por mes') !== false
    && mb_stripos($rCostos[0], 'con cambios') === false && mb_stripos($rCostos[0], 'demo') === false,
    json_encode($rCostos, JSON_UNESCAPED_UNICODE));
$rCostosPropia = wabot_respuesta_pago_fija('Con el pago unico despues tengo que pagar algo mas?', $c21, $cfg);
caso('la misma duda sobre el pago único queda para la respuesta de la web propia (19-sep)', $rCostosPropia === null
    && wabot_info_por_palabras('Con el pago unico despues tengo que pagar algo mas?', 'prediseno') === 'web_propia',
    json_encode($rCostosPropia, JSON_UNESCAPED_UNICODE));
$c21b = $c21;
$rDev = wabot_respuesta_pago_fija('Si pago y despues no me gusta, me devuelven la plata?', $c21b, $cfg);
caso('la devolución: primero el diseño sin cargo y las dos oportunidades de rediseño, y la sigue Pablo (19-sep)',
    is_array($rDev) && mb_stripos($rDev[0], 'primer diseño sin cargo') !== false && mb_stripos($rDev[0], 'dos veces') !== false
    && !empty($c21b['handoff_pendiente']), json_encode($rDev, JSON_UNESCAPED_UNICODE));
$fCambio = 'Si arranco con el mensual y despues me quiero pasar al pago unico se puede?';
$rCambio = wabot_respuesta_pago_fija($fCambio, $c21, $cfg);
caso('pasarse de forma: sin prometer que se puede',
    is_array($rCambio) && mb_stripos($rCambio[0], 'se puede') === false && mb_stripos($rCambio[0], 'desarrollador') !== false,
    json_encode($rCambio, JSON_UNESCAPED_UNICODE));
$rCual = wabot_respuesta_pago_fija('Cual me conviene mas, pagar una vez o por mes?', $c21, $cfg);
caso('"cuál conviene": las dos formas con los montos de la charla, sin elegir por él',
    is_array($rCual) && mb_strpos($rCual[0], $v21['precio']) !== false && mb_strpos($rCual[0], $v21['mensualidad']) !== false
    && mb_stripos($rCual[0], 'entonces te conviene') === false, json_encode($rCual, JSON_UNESCAPED_UNICODE));
$cSin = conv_nueva('996FPTEST');
wabot_conv_transcript($cSin, 'cliente', 'Doy clases de yoga y quiero vender mis cursos grabados');
$rCualSin = wabot_respuesta_pago_fija('Cual me conviene mas, pagar una vez o por mes?', $cSin, $cfg);
caso('"cuál conviene" sin tipo: sin montos y sin volver a pedir el rubro ya dicho',
    is_array($rCualSin) && mb_strpos($rCualSin[0], '$') === false && mb_stripos($rCualSin[0], 'a qué te dedicás') === false,
    json_encode($rCualSin, JSON_UNESCAPED_UNICODE));

$rSena = wabot_respuesta_pago_fija("Entonces pago $anualMil mil por mes?", $c21, $cfg);
caso('el plan anual leído como mensualidad se corrige con un no (19-sep)',
    is_array($rSena) && mb_strpos($rSena[0], 'No: los ' . $v21['precio'] . ' son el plan anual') === 0 && mb_strpos($rSena[0], $mens21) !== false,
    json_encode($rSena, JSON_UNESCAPED_UNICODE));
$rMens = wabot_respuesta_pago_fija("Ah o sea que son $mensMil y listo, pago una sola vez?", $c21, $cfg);
caso('la mensualidad leída como un pago solo también',
    is_array($rMens) && mb_strpos($rMens[0], 'No: los ' . $mens21 . ' son por mes') === 0 && mb_strpos($rMens[0], $v21['precio']) !== false,
    json_encode($rMens, JSON_UNESCAPED_UNICODE));
caso('entenderlo bien no dispara la corrección', wabot_texto_confusion_montos("Los $mensMil por mes incluyen el hosting?", $c21, $cfg) === null);
$rInicio = wabot_respuesta_pago_fija('Y si elijo el mensual cuánto pago al principio?', $c21, $cfg);
caso('"con el mensual cuánto pago al principio?": no hay pago inicial, con la mensualidad',
    is_array($rInicio) && mb_strpos($rInicio[0], 'no hay pago inicial') !== false && mb_strpos($rInicio[0], $mens21) !== false
    && mb_strpos($rInicio[0], $v21['precio']) === false, json_encode($rInicio, JSON_UNESCAPED_UNICODE));
$rSaldoAnual = wabot_respuesta_pago_fija('el saldo cuando se paga?', $c21, $cfg);
caso('plan anual (19-sep): "¿el saldo cuándo se paga?" al entregar, con la seña y el resto',
    is_array($rSaldoAnual) && mb_strpos($rSaldoAnual[0], 'Con el plan anual') === 0 && mb_strpos($rSaldoAnual[0], $v21['sena']) !== false
    && mb_strpos($rSaldoAnual[0], $v21['saldo']) !== false && mb_stripos($rSaldoAnual[0], 'una vez por año') !== false, json_encode($rSaldoAnual, JSON_UNESCAPED_UNICODE));
$rSenaAnual = wabot_respuesta_pago_fija('cuanto es la seña?', $c21, $cfg);
caso('plan anual: "¿cuánto es la seña?" con su monto y el resto al entregar',
    is_array($rSenaAnual) && mb_strpos($rSenaAnual[0], 'Con el plan anual arrancás con una seña de ' . $v21['sena']) === 0
    && mb_strpos($rSenaAnual[0], $v21['saldo']) !== false, json_encode($rSenaAnual, JSON_UNESCAPED_UNICODE));
$rSenaMes = wabot_respuesta_pago_fija('Entonces pago ' . (int)(wabot_monto_a_numero($v21['sena']) / 1000) . ' mil por mes?', $c21, $cfg);
caso('plan anual: la seña leída como mensualidad se corrige con un no',
    is_array($rSenaMes) && mb_strpos($rSenaMes[0], 'No: los ' . $v21['sena'] . ' son la seña del plan anual') === 0
    && mb_strpos($rSenaMes[0], $mens21) !== false, json_encode($rSenaMes, JSON_UNESCAPED_UNICODE));
$cDoble = array_merge(conv_nueva('5491177770052TEST'), ['tipo' => 'landing', 'precio_dado' => true, 'fase' => 'derivado',
    'precio_cotizado' => '$149.000', 'sena_cotizada' => '$40.000', 'mensualidad_cotizada' => '$15.000', 'precio_modelo' => 'doble']);
$rSaldo = wabot_respuesta_pago_fija('el saldo cuando se paga?', $cDoble, $cfg);
// El saldo del pago único congelado: $149.000 menos la seña de $40.000, no el precio nuevo.
caso('la charla cotizada con seña (15 al 18-sep) sí: al entregar, con el monto', is_array($rSaldo) && mb_strpos($rSaldo[0], '$109.000') !== false,
    json_encode($rSaldo, JSON_UNESCAPED_UNICODE));
/* Esa charla conserva sus condiciones, pero el plan con cambios dejó de
 * existir el 26-sep a la noche (ningún texto lo nombra) y su monto ya no está
 * en la lista. */
$rDifDoble = wabot_respuesta_pago_fija('Cual es la diferencia entre las dos formas?', $cDoble, $cfg);
caso('a la charla del 15 al 18-sep, la diferencia entre las formas no le nombra el plan con cambios, que ya no existe',
    is_array($rDifDoble) && mb_stripos($rDifDoble[0], 'con cambios') === false && mb_stripos($rDifDoble[0], 'un monto mensual aparte') === false,
    json_encode($rDifDoble, JSON_UNESCAPED_UNICODE));
$rCostosDoble = wabot_respuesta_pago_fija('Con el mensual despues tengo que pagar algo mas?', $cDoble, $cfg);
caso('y lo que queda para después, tampoco', is_array($rCostosDoble) && mb_stripos($rCostosDoble[0], 'con cambios') === false,
    json_encode($rCostosDoble, JSON_UNESCAPED_UNICODE));
$rAntes = wabot_respuesta_pago_fija('Pasame el link de mercado pago para suscribirme al mensual', $c21, $cfg);
caso('pedir el link de pago antes del formulario: primero el formulario', is_array($rAntes) && mb_strpos($rAntes[0], 'Antes de pagar') === 0,
    json_encode($rAntes, JSON_UNESCAPED_UNICODE));
$rRechMens = wabot_respuesta_pago_fija('No me interesa el mensual', $c21, $cfg);
caso('rechazar el mensual ofrece el plan anual (19-sep)', is_array($rRechMens) && mb_stripos($rRechMens[0], 'te conviene el anual') !== false,
    json_encode($rRechMens, JSON_UNESCAPED_UNICODE));
$rRechUnico = wabot_respuesta_pago_fija('no me interesa el plan anual', $c21, $cfg);
caso('rechazar el plan anual ofrece el mensual con su monto', is_array($rRechUnico) && mb_strpos($rRechUnico[0], $mens21) !== false,
    json_encode($rRechUnico, JSON_UNESCAPED_UNICODE));
caso('"el anual no es la mensualidad": la pregunta al revés se contesta con los dos montos',
    (function () use ($c21, $cfg, $v21) { $txt = implode(' ', wabot_respuesta_pago_fija('La mensualidad es de ' . $v21['precio'] . '?', $c21, $cfg) ?? []);
        return strpos($txt, $v21['mensualidad']) !== false && strpos($txt, 'plan anual') !== false; })());

$c21d = $c21;
$rDesc = wabot_regateo_responder('Con transferencia hay descuento?', $c21d, $cfg);
caso('"¿hay descuento?" se contesta con el no y las dos formas, no con el texto de caro',
    is_array($rDesc) && mb_strpos($rDesc[0], 'No manejamos descuentos') === 0 && mb_strpos($rDesc[0], $v21['precio']) !== false
    && mb_strpos($rDesc[0], $mens21) !== false, json_encode($rDesc, JSON_UNESCAPED_UNICODE));
wabot_regateo_responder('Dejamelo en 150 mil y cerramos', $c21d, $cfg);
caso('y si después regatea con un número, lo toma el desarrollador', ($c21d['fase'] ?? '') === 'derivado');

/* Por el borde común, como llega en producción (18-sep): después del precio
 * y la oferta del primer diseño, una duda de pago NO se contesta sola. La
 * contesta Pablo, que ve el chat pendiente (las respuestas fijas de arriba
 * siguen sirviendo antes del precio y si Pablo vuelve a prender el bot). */
foreach (['Con el pago unico despues tengo que pagar algo mas?', 'Cual es la diferencia entre las dos formas?',
          'Y si elijo el mensual cuánto pago al principio?', 'Los 25 mil son la seña?',
          'Si elijo el pago único, cuánto pongo para empezar y cuánto al entregar?'] as $m) {
    $c = conv_nueva('5491177770033TEST');
    wabot_pitch('ecommerce', $c, $cfg);
    wabot_conv_transcript($c, 'cliente', $m); $c['ultimo_cliente_ts'] = time();
    clasifica(['otro']);
    $out = wabot_salida_preparar(wabot_responder($m, $c, $cfg), $c, $cfg);
    caso('después de la oferta, por el borde, la duda queda para Pablo: ' . $m,
        $out === [] && !empty($c['bot_off']) && !empty($c['handoff_pendiente']), json_encode($out, JSON_UNESCAPED_UNICODE));
}

/* "¿Es obligatorio?" después del plan: no, es una de las 2 modalidades (3-oct; 3 desde el 26-sep; antes, de las dos formas). */
$cObl = ['transcript' => [['q' => 'bot', 't' => wabot_texto_mantenimiento(['tipo' => 'landing'], $cfg), 'ts' => time()]]];
caso('"es obligatorio?" después del plan: no, es una de las 2 modalidades, con el anual y sin ofrecer el pago único (15-sep, 26-sep, 3-oct)',
    ($ro = wabot_respuesta_obligatorio($cObl, $cfg, 'es obligatorio?')) !== null
    && mb_strpos($ro, 'No: el plan mensual es una de las 2 modalidades') === 0 && mb_stripos($ro, 'una vez por año') !== false
    && mb_stripos($ro, 'pago único') === false, (string)$ro);
$cP = conv_nueva('5491177770060TEST');
$rPitch = wabot_pitch('landing', $cP, $cfg);
$cOblig = ['tipo' => 'landing', 'precio_dado' => true, 'precio_cotizado' => '$89.000', 'mensualidad_cotizada' => '$15.000',
    'precio_modelo' => 'anual', 'transcript' => [
        ['q' => 'cliente', 't' => 'Soy psicóloga y quiero una web'],
        ['q' => 'bot', 't' => $rPitch[0]], ['q' => 'bot', 't' => $rPitch[1]],
        ['q' => 'cliente', 't' => 'Es obligatorio pagar todos los meses?']]];
caso('"¿es obligatorio pagar todos los meses?" con el precio en dos mensajes: contesta el texto del servicio',
    wabot_texto_pregunta_si_es_obligatorio('Es obligatorio pagar todos los meses?')
    && ($rOblig = wabot_respuesta_obligatorio($cOblig, $cfg, 'Es obligatorio pagar todos los meses?')) !== null
    && mb_strpos($rOblig, 'No: el plan mensual es una de las 2 modalidades') === 0);
$cObl2 = $c21;
$cObl2['transcript'] = [['q' => 'cliente', 't' => 'Es obligatorio pagar todos los meses?'],
    ['q' => 'bot', 't' => (string)$cfg['respuesta_plan_obligatorio']], ['q' => 'cliente', 't' => 'O sea que no es obligatorio?']];
caso('"¿o sea que no es obligatorio?" después de la respuesta también se contesta fijo',
    wabot_respuesta_obligatorio($cObl2, $cfg, 'O sea que no es obligatorio?') !== null);
$cOblM = conv_cotizada('landing', $cfg);
wabot_conv_transcript($cOblM, 'bot', wabot_texto_mantenimiento($cOblM, $cfg));
wabot_conv_transcript($cOblM, 'cliente', 'es obligatorio?'); $cOblM['ultimo_cliente_ts'] = time();
clasifica(['otro']);
caso('y por el motor entero sale la respuesta corta',
    wabot_engine('es obligatorio?', $cOblM, $cfg) === [trim((string)$cfg['respuesta_plan_obligatorio'])]);

echo "— 6. Ningún texto sale con un marcador crudo ni con el modelo viejo —\n";

$cLanding = conv_nueva('5491177770061TEST');
wabot_pitch('landing', $cLanding, $cfg);
$cCopia = $cLanding;
$sinTipo = conv_nueva('5491177770062TEST');
foreach ([
    'caro (con tipo)'        => wabot_texto_caro($cLanding, $cfg),
    'caro (sin tipo)'        => wabot_texto_caro($sinTipo, $cfg),
    'objeción caro'          => wabot_objecion_texto('caro', $cfg['caro'], $cCopia, $cfg),
    'pago'                   => wabot_texto_pago($cLanding, $cfg),
    'pago sin tipo'          => wabot_texto_pago($sinTipo, $cfg),
    'mantenimiento'          => wabot_texto_mantenimiento($cLanding, $cfg),
    'mantenimiento sin tipo' => wabot_texto_mantenimiento($sinTipo, $cfg),
    'resumen'                => wabot_precio_resumen($cLanding, $cfg),
    'rangos'                 => wabot_texto_rangos($cfg),
    'precio_sin_rubro'       => wabot_texto_info('precio_sin_rubro', $cfg),
    'hosting'                => wabot_texto_hosting($cLanding, $cfg),
    'cuenta_mercado_pago'    => wabot_texto_info('cuenta_mercado_pago', $cfg),
    'que_incluye'            => wabot_texto_info('que_incluye', $cfg),
    'desempate de cursos'    => (string)wabot_desempate_precios_texto('desempate_cursos', $cfg),
    'upgrade a tienda'       => (string)wabot_upgrade_texto('ecommerce', $cLanding, $cfg),
    'precio de otro tipo'    => (string)wabot_precio_de_tipo_texto('ecommerce', $cLanding, $cfg),
    'pago genérico'          => wabot_texto_pago_generico($cfg),
    'proceso'                => wabot_texto_info('proceso', $cfg),
    'plan_es_servicio'       => wabot_texto_info('plan_es_servicio', $cfg),
    'un_solo_pago'           => wabot_texto_info('un_solo_pago', $cfg, $cLanding),
    'web propia'             => wabot_texto_info('web_propia', $cfg, $cLanding),
    'diferencia de planes'   => wabot_diferencia_pagos_texto($cLanding, $cfg),
    'costos después'         => wabot_texto_costos_despues('despues tengo que pagar algo mas?', $cLanding, $cfg),
    'cambios del plan'       => wabot_texto_cambios_plan($cLanding, $cfg),
    'cambios sin tipo'       => wabot_texto_cambios_plan($sinTipo, $cfg),
] as $nombre => $texto) {
    // Tampoco el plan con cambios, que dejó de existir el 26-sep a la noche.
    caso("$nombre: sin marcadores crudos ni modelo viejo",
        trim($texto) !== '' && strpos($texto, '{') === false
        && !preg_match('/primer pago|No es un mantenimiento aparte|No hay un pago inicial aparte|12 cuotas|con cambios|un monto mensual aparte/iu', $texto),
        $texto);
}
caso('el pago genérico nombra las 2 modalidades sin montos y pide el rubro (19-sep; 3 desde el 26-sep; corto desde el 2-oct; 2 desde el 3-oct)',
    stripos(wabot_texto_pago_generico($cfg), 'Hay 2 modalidades') !== false && strpos(wabot_texto_pago_generico($cfg), '$') === false
    && mb_stripos(wabot_texto_pago_generico($cfg), 'mensual o anual') !== false && mb_stripos(wabot_texto_pago_generico($cfg), 'pago único') === false
    && mb_stripos(wabot_texto_pago_generico($cfg), 'a qué te dedicás') !== false, wabot_texto_pago_generico($cfg));
caso('el resumen del precio dice las 2 modalidades con el bloque único, sin seña ni pago único (19-sep; 26-sep; 3-oct)',
    strpos((string)$cfg['precio_resumen'], '{dos_formas}') !== false && strpos((string)$cfg['precio_resumen'], '{sena}') === false
    && mb_strpos(wabot_precio_resumen($cLanding, $cfg), $lineas3('$20.000', '$140.000')) !== false
    && mb_stripos(wabot_precio_resumen($cLanding, $cfg), 'pago único') === false
    && mb_stripos(wabot_precio_resumen($cLanding, $cfg), 'seña') === false, wabot_precio_resumen($cLanding, $cfg));
caso('el resumen conserva el portfolio filtrado',
    strpos(wabot_precio_resumen(['tipo' => 'ecommerce', 'precio_dado' => true], $cfg), 'gokywebs.com/portfolio/?tipo=ecommerce') !== false);
$pagoLanding = wabot_texto_pago(conv_cotizada('landing', $cfg), $cfg);
caso('info.pago explica las 2 modalidades con sus montos y la seña sin su monto (19-sep; 26-sep; corto desde el 2-oct; 2 desde el 3-oct)',
    strpos($pagoLanding, 'mensual de $20.000 por mes, por Mercado Pago y sin permanencia, o anual de $140.000') !== false
    && strpos($cfg['info']['pago'], '{sena}') === false && mb_stripos($pagoLanding, 'pago único') === false
    && mb_stripos($pagoLanding, 'anual de $140.000, que arranca con una seña y el resto va al entregar') !== false
    && strpos($pagoLanding, '$60.000') === false, $pagoLanding);
caso('el proceso explica el valor, el primer diseño sin cargo y la entrega, sin demo gratis ni montos (corto desde el 2-oct)',
    mb_stripos($cfg['info']['proceso'], 'sin cargo un primer diseño') !== false && mb_stripos($cfg['info']['proceso'], '7 días') !== false
    && stripos($cfg['info']['proceso'], 'demo gratis') === false && strpos(wabot_texto_info('proceso', $cfg), '$') === false,
    wabot_texto_info('proceso', $cfg));
caso('la renovación del hosting: no hay con el mensual o el anual, y ya no nombra el pago único (26-sep; 3-oct)',
    mb_stripos((string)$cfg['hosting_renovacion'], 'Con el plan mensual o el anual no hay renovación aparte') === 0
    && mb_stripos((string)$cfg['hosting_renovacion'], 'pago único') === false,
    (string)$cfg['hosting_renovacion']);
caso('"es caro" no menciona cuotas sin interés', stripos($cfg['caro'], 'sin interés') === false && stripos($cfg['caro'], 'cuotas') === false);
$infoLargas = array_filter(array_map(fn($t) => mb_strlen((string)$t), wabot_textos_default()['info']), fn($n) => $n > 260);
caso("las respuestas de info son cortas, de 260 caracteres como mucho (Pablo, 2-oct: 'tiene que ser mucho más simple todo')",
    $infoLargas === [], json_encode($infoLargas, JSON_UNESCAPED_UNICODE));

echo "— 7. El código, la propiedad y la baja no los dice el bot (19-sep) —\n";

$salenSolos = [$cfg['tipos']['landing']['precio_ideal'], $cfg['msg_precio'], $cfg['caro'], $cfg['plataformas'],
    $cfg['info']['que_incluye'], $cfg['info']['mantenimiento'], $cfg['info']['pago'],
    $cfg['msg_tres_pasos'], $cfg['prediseno_link']];
caso('ningún texto que sale solo nombra cuándo se reclama el código',
    count(array_filter($salenSolos, function ($t) { return preg_match('/12 meses|2 años|reclamar el código/iu', (string)$t); })) === 0);
caso('si preguntan, la propiedad del código se contesta con sus plazos (20-sep)',
    mb_stripos($cfg['info']['entrega_codigo'], 'con el tercer pago (a los 2 años de contratar)') !== false
    && mb_stripos($cfg['info']['entrega_codigo'], 'a los 18 meses') !== false
    && mb_stripos($cfg['info']['entrega_codigo'], 'al abonar el total') !== false, $cfg['info']['entrega_codigo']);
$cuentaMp = wabot_texto_info('cuenta_mercado_pago', $cfg);
caso('"¿necesito cuenta de Mercado Pago?": no hace falta, con cualquier tarjeta, y nada de la baja',
    mb_stripos($cuentaMp, 'No hace falta') === 0 && mb_stripos($cuentaMp, 'cualquier tarjeta') !== false
    && !preg_match('/baja|permanencia|desactiva|dejás de pagar/iu', $cuentaMp), $cuentaMp);
// 2-oct: lo de la cuenta de Mercado Pago salió de info.pago (respuestas cortas); lo contesta cuenta_mercado_pago si lo preguntan.
caso('cómo se paga nombra Mercado Pago; lo de pagar sin cuenta queda para cuando lo preguntan',
    mb_stripos(wabot_texto_pago(conv_cotizada('landing', $cfg), $cfg), 'Mercado Pago') !== false
    && mb_stripos($cuentaMp, 'cualquier tarjeta') !== false);
foreach (['como doy de baja el plan?', 'se puede cancelar la suscripcion?', 'hay permanencia?', 'que pasa si dejo de pagar?'] as $p) {
    caso("\"$p\" → baja_del_plan, con su respuesta", wabot_info_por_palabras($p, 'prediseno') === 'baja_del_plan'
        && trim(wabot_texto_info('baja_del_plan', $cfg)) !== '', (string)wabot_info_por_palabras($p, 'prediseno'));
}
foreach (['necesito cuenta de mercado pago?', 'no tengo mercado pago, puedo pagar igual?'] as $p) {
    caso("\"$p\" → cuenta_mercado_pago, no la baja", wabot_info_por_palabras($p, 'prediseno') === 'cuenta_mercado_pago',
        (string)wabot_info_por_palabras($p, 'prediseno'));
}
caso('"con el mensual a los cuántos meses la web es mía?" va a titularidad',
    wabot_info_por_palabras('con el mensual a los cuantos meses la web es mia?', 'prediseno') === 'titularidad');
caso('"¿tienen factura?" va a facturación', wabot_info_por_palabras('tienen factura?', 'prediseno') === 'facturacion');

echo "— 8. El que no quiere el plan todos los meses, o quiere pagar una sola vez (Pablo, 14-sep) —\n";

$realRechazo = 'Déjame que consulte... No me interesa el mantenimiento. Si poder hacerlo de vez en cuando si es necesario pero no creo que sea necesario mensualmente. Son 4 productos solamente';
$realUnaVez  = 'Y si quisiera hacerlo en un solo pago para ls creación y encargarme yo de mantenerla?';
foreach ([$realRechazo, 'no creo que sea necesario pagar todos los meses', 'el mantenimiento lo quiero solo cuando lo necesite',
          'no necesito un plan mensual', 'no me hace falta todos los meses'] as $p) {
    $k = wabot_info_por_palabras($p, 'prediseno');
    caso('"' . mb_substr($p, 0, 48) . '" → plan_es_servicio', $k === 'plan_es_servicio', (string)$k);
}
foreach (['puedo pagar la web de una sola vez sin el plan mensual?', 'tienen plan anual?'] as $p) {
    $k = wabot_info_por_palabras($p, 'prediseno');
    caso('"' . mb_substr($p, 0, 48) . '" → un_solo_pago', $k === 'un_solo_pago', (string)$k);
}
/* Pagar la creación una vez y encargarse él (14-sep) es, desde el 19-sep, la
 * web propia: el pago único, sin hosting, dominio ni mantenimiento. */
foreach ([$realUnaVez, 'se puede hacer en un solo pago y yo me encargo del hosting?'] as $p) {
    $k = wabot_info_por_palabras($p, 'prediseno');
    caso('"' . mb_substr($p, 0, 48) . '" → web_propia', $k === 'web_propia', (string)$k);
}
foreach (['el mantenimiento es obligatorio?', 'hay algo mensual?', 'cuanto es por mes?'] as $p) {
    $k = wabot_info_por_palabras($p, 'prediseno');
    caso("\"$p\" sigue siendo mantenimiento", $k === 'mantenimiento', (string)$k);
}
foreach (['no puedo pagar todo junto, se puede en cuotas?', 'como doy de baja el plan?', 'hay permanencia?'] as $p) {
    $k = wabot_info_por_palabras($p, 'prediseno');
    caso("\"$p\" no es ninguna de las dos", !in_array($k, ['plan_es_servicio', 'un_solo_pago'], true), (string)$k);
}
$serv = wabot_texto_info('plan_es_servicio', $cfg);
caso('al que no quiere pagar por mes le ofrece el plan anual, una vez por año (19-sep)',
    mb_stripos($serv, 'te conviene el anual') !== false && mb_stripos($serv, 'una vez por año') !== false, $serv);
caso('sin plataformas de streaming y sin el detalle de los cambios extra',
    mb_stripos($serv, 'netflix') === false && strpos($serv, '$10.000') === false);
caso('y aclara que incluye lo mismo que el mensual (19-sep)', mb_stripos($serv, 'Incluye lo mismo que el mensual') !== false);
$cU = conv_cotizada('ecommerce', $cfg, '5491177770090TEST');
$u = wabot_texto_info('un_solo_pago', $cfg, $cU);
caso('la tienda con el plan anual sale $190.000 por año, con seña sin su monto (19-sep; 26-sep; 3-oct)',
    strpos($u, '$190.000') !== false && mb_stripos($u, 'plan anual') !== false && mb_stripos($u, 'arrancás con una seña') !== false
    && strpos($u, '$60.000') === false, $u);
foreach (['landing' => '$140.000', 'inmobiliaria' => '$190.000', 'elearning' => '$190.000'] as $t => $p) {
    $cU = conv_cotizada($t, $cfg, '5491177770090TEST');
    caso("$t con el plan anual sale $p", strpos(wabot_texto_info('un_solo_pago', $cfg, $cU), $p) !== false);
}
$uSin = wabot_texto_info('un_solo_pago', $cfg);
caso('sin tipo cotizado no da montos: pregunta a qué se dedica (15-sep)',
    strpos($uSin, '$') === false && mb_stripos($uSin, 'Contame a qué te dedicás') !== false, $uSin);
echo "— 8b. La web propia: el pago único, con el hosting del primer año y el mantenimiento aparte (Pablo, 19-sep; 26-sep) —\n";

foreach (['landing' => '$240.000', 'ecommerce' => '$330.000', 'elearning' => '$330.000', 'inmobiliaria' => '$330.000'] as $t => $p) {
    $wp = wabot_texto_info('web_propia', $cfg, conv_cotizada($t, $cfg, '5491177770093TEST'));
    // 26-sep a la noche: incluye el hosting y el dominio el primer año; el mantenimiento se suma aparte.
    caso("$t: la web propia es el pago único de $p, con el hosting y el dominio del primer año y el mantenimiento aparte",
        strpos($wp, 'pago único, de ' . $p . ',') !== false
        && mb_stripos($wp, 'Incluye hosting y dominio el primer año') !== false
        && mb_stripos($wp, 'el mantenimiento es aparte') !== false && mb_stripos($wp, 'No incluye hosting ni dominio') === false, $wp);
}
// El pago único de ESTA charla: el congelado, si la lista subió después.
$cfgSubeUnico = $cfg;
$cfgSubeUnico['tipos']['ecommerce']['precio_unico'] = '$420.000';
$wpCongelada = wabot_texto_info('web_propia', $cfgSubeUnico, conv_cotizada('ecommerce', $cfg, '5491177770093TEST'));
caso('a la tienda ya cotizada le dice su pago único aunque la lista suba', strpos($wpCongelada, 'pago único, de $330.000') !== false
    && strpos($wpCongelada, '$420.000') === false, $wpCongelada);
$wpSin = wabot_texto_info('web_propia', $cfg);
caso('sin tipo, la web propia no da el precio de la página y pregunta a qué se dedica',
    mb_stripos($wpSin, 'pago único, de $') === false && mb_stripos($wpSin, 'Contame a qué te dedicás') !== false
    && mb_stripos($wpSin, '$15.000 por mes') !== false, $wpSin);
foreach (['Quiero que la web sea mía', 'Tengo mi propio hosting', 'Ya tengo hosting y dominio', 'Quiero comprar la web',
          'Tienen pago único?', 'Prefiero que quede a mi nombre', 'Quiero tener el código', 'Cuánto sale sin mantenimiento?',
          'El mantenimiento lo hago yo'] as $p) {
    caso("pide la web propia: \"$p\"", wabot_pide_web_propia($p));
}
foreach (['Quiero mi propia web', 'Quiero una web propia para mi negocio', 'No tengo hosting ni dominio', 'Tengo que pagar el hosting aparte?',
          'La web queda a mi nombre?', 'Quiero el código de descuento', 'Tienen plan anual?', 'No me interesa el pago único',
          'Vendo mi propiedad en Palermo', $realRechazo] as $p) {
    caso('no pide la web propia: "' . mb_substr($p, 0, 48) . '"', !wabot_pide_web_propia($p));
}
caso('"¿la web queda a mi nombre?" va a la titularidad, que se contesta con los plazos (20-sep)',
    wabot_info_por_palabras('la web queda a mi nombre?', 'prediseno') === 'titularidad'
    && mb_stripos(wabot_texto_info('titularidad', $cfg, conv_cotizada('landing', $cfg, '5491177770093TEST')), 'a los 18 meses') !== false);
foreach (['landing' => '$15.000', 'ecommerce' => '$15.000'] as $t => $mant) {
    $wp = wabot_texto_info('web_propia', $cfg, conv_cotizada($t, $cfg, '5491177770093TEST'));
    caso("$t: con el pago único el código queda suyo al abonar el total, y el mantenimiento opcional es de $mant",
        mb_stripos($wp, 'el código queda tuyo') !== false && strpos($wp, $mant . ' por mes') !== false, $wp);
}

// Por el borde: sin rubro, contesta el pago único y pregunta a qué se dedica.
$cW = conv_nueva('5491177770094TEST'); $cW['fase'] = 'menu';
clasifica(['otro']);
$rW = turno('Quiero la web a mi nombre, en mi propio hosting', $cW, $cfg);
caso('sin rubro, la web propia se contesta y queda anotada', count($rW) === 1 && mb_stripos($rW[0], 'pago único') !== false
    && mb_stripos($rW[0], 'Contame a qué te dedicás') !== false && !empty($cW['quiere_web_propia']), json_encode($rW, JSON_UNESCAPED_UNICODE));
clasifica(['rubro_landing']);
$rW = turno('Soy electricista', $cW, $cfg);
// 3-oct: la lista trae el mensual y el anual; al que pidió la web propia se le suma abajo, una sola vez, el renglón del pago único.
caso('el pago único no se repite en texto: va una sola vez, en el renglón de la web propia debajo de las 2 modalidades, sin los links de sus páginas (2-oct; 3-oct)',
    substr_count(mb_strtolower($rW[0] ?? ''), 'pago único') === 1
    && mb_strpos($rW[0] ?? '', modalidades_de_precio('$20.000', '$140.000') . "\n\nY si la querés a tu nombre, está el pago único: $240.000.") !== false
    && !in_array(links_de_precio('landing'), $rW, true) && strpos(implode("\n", $rW), 'gokywebs.com/pago/') === false,
    json_encode($rW, JSON_UNESCAPED_UNICODE));
caso('el boceto lo lleva en el precio cotizado, con las 3 en el orden de la imagen, y en la ficha (26-sep)',
    wabot_lead_cotizado($cW, $cfg) === 'Plan mensual $20.000, plan anual $140.000 (seña $60.000) o pago único $240.000'
    && mb_stripos(wabot_ficha_resumen($cW, $cfg), 'Web propia: le interesa el pago único') !== false, wabot_lead_cotizado($cW, $cfg));
$cN = conv_nueva('5491177770095TEST'); $cN['fase'] = 'menu';
clasifica(['rubro_landing']);
$rN = turno('Soy electricista', $cN, $cfg);
// 3-oct (cambia el sentido del caso): sin pedirlo, el pago único ya no se ofrece.
caso('sin pedirlo, el precio trae solo el mensual y el anual, sin el pago único ni los links (2-oct; 3-oct)',
    !empty($cN['precio_dado']) && str_ends_with(wabot_personalizar($rN[0] ?? '', $cN), modalidades_de_precio('$20.000', '$140.000'))
    && mb_stripos(implode("\n", $rN), 'pago único') === false && strpos(implode("\n", $rN), '$240.000') === false
    && !in_array(links_de_precio('landing'), $rN, true) && strpos(implode("\n", $rN), 'gokywebs.com/pago/') === false,
    json_encode($rN, JSON_UNESCAPED_UNICODE));
$cW2 = conv_nueva('5491177770096TEST'); $cW2['fase'] = 'menu';
clasifica(['rubro_comercio']);
$rW2 = turno('Vendo ropa de mujer y la quiero en mi propio hosting', $cW2, $cfg);
caso('rubro y pedido en el mismo mensaje: la tienda trae el pago único de $330.000 en el renglón de la web propia, sin los links de sus páginas (2-oct; 3-oct)', !empty($cW2['precio_dado'])
    && mb_strpos($rW2[0] ?? '', 'Y si la querés a tu nombre, está el pago único: $330.000.') !== false
    && substr_count(mb_strtolower($rW2[0] ?? ''), 'pago único') === 1
    && !in_array(links_de_precio('ecommerce'), $rW2, true), json_encode($rW2, JSON_UNESCAPED_UNICODE));
$cW3 = conv_nueva('5491177770097TEST'); $cW3['fase'] = 'menu';
clasifica(['pregunta_info'], ['info_keys' => ['hosting']]);
$rW3 = turno('Tengo mi propio hosting, la pueden subir ahí?', $cW3, $cfg);
caso('el clasificador dice hosting: igual va la web propia, sin "el hosting va incluido"', count($rW3) === 1
    && mb_stripos($rW3[0], 'pago único') !== false && mb_stripos($rW3[0], 'van incluidos') === false, json_encode($rW3, JSON_UNESCAPED_UNICODE));
$cW4 = conv_nueva('5491177770098TEST'); $cW4['fase'] = 'menu';
clasifica(['rubro_inmobiliaria']);
turno('Tengo una inmobiliaria', $cW4, $cfg);
clasifica(['otro']);
$rW4 = turno('Y si la quiero en mi hosting?', $cW4, $cfg);
caso('después del precio, la web propia queda para Pablo y anotada en la ficha', $rW4 === [] && !empty($cW4['quiere_web_propia'])
    && mb_stripos(wabot_ficha_resumen($cW4, $cfg), 'Web propia') !== false);
$cW5 = conv_nueva('5491177770099TEST'); $cW5['fase'] = 'menu';
clasifica(['rubro_landing']);
turno('Soy electricista', $cW5, $cfg);
clasifica(['otro']);
$rW5 = turno('Sí, vamos con el pago único', $cW5, $cfg);
caso('elegir el pago único en la oferta manda el formulario y anota la tercera opción', tiene_form($rW5)
    && ($cW5['modalidad_elegida'] ?? '') === 'propia' && !empty($cW5['quiere_web_propia']), json_encode($rW5, JSON_UNESCAPED_UNICODE));
$cWd = array_merge(conv_nueva('5491177770100TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true, 'fase' => 'derivado',
    'precio_cotizado' => '$290.000', 'sena_cotizada' => '$40.000', 'mensualidad_cotizada' => '$19.000', 'precio_modelo' => 'doble']);
$wpd = wabot_texto_info('web_propia', $cfg, $cWd);
caso('la charla del pago único de antes (15 al 18-sep) recibe sus condiciones, no las de la web propia nueva',
    mb_stripos($wpd, 'Incluye mantenimiento el primer año') !== false && mb_stripos($wpd, 'no incluye hosting') === false, $wpd);
$cWd2 = $cWd;
wabot_web_propia_anotar($cWd2, 'Quiero la web en mi hosting', $cfg);
caso('y no se le anota la web propia', empty($cWd2['quiere_web_propia']));
$cR3 = array_merge($cW, ['ultimo_ts' => time() - 30 * 86400]);
wabot_conv_reset_si_vieja($cR3, $cfg, time());
caso('el reset de sesión olvida el pedido de la web propia', empty($cR3['quiere_web_propia']));

/* Los dos casos reales llegaron DESPUÉS del precio: desde el 18-sep esa
 * respuesta la da Pablo (el bot solo contesta el sí al primer diseño). */
foreach ([$realUnaVez, $realRechazo] as $m) {
    $cA = conv_nueva('5491177770091TEST');
    wabot_pitch('ecommerce', $cA, $cfg);
    wabot_conv_transcript($cA, 'cliente', $m); $cA['ultimo_cliente_ts'] = time();
    clasifica(['otro']);
    $sA = wabot_salida_preparar(wabot_responder($m, $cA, $cfg), $cA, $cfg);
    caso('el caso real después del precio queda para Pablo: ' . mb_substr($m, 0, 40),
        $sA === [] && !empty($cA['handoff_pendiente']) && !empty($cA['bot_off']), json_encode($sA, JSON_UNESCAPED_UNICODE));
}
$cA = conv_nueva('5491177770092TEST');
wabot_pitch('ecommerce', $cA, $cfg);
turno('No me interesa el mensual', $cA, $cfg);
/* 26-sep a la noche: quedan dos (el plan anual o el pago único), así que no se
 * anota ninguna; el chat queda para Pablo como cualquier otra respuesta. */
caso('el que rechaza el mensual después del precio no queda con una forma anotada: la sigue Pablo',
    empty($cA['modalidad_elegida']) && !empty($cA['bot_off']) && !empty($cA['handoff_pendiente']), (string)($cA['modalidad_elegida'] ?? ''));
foreach (['Prefiero pagarla una sola vez' => 'propia', 'Vamos con el pago unico, me pasas el CBU?' => 'propia',
          'No me interesa el mensual' => null, 'Quiero avanzar con el pago mensual' => 'mensual',
          'quiero el mensual' => 'mensual', 'No quiero pagar todo junto, prefiero por mes' => 'mensual',
          'No me interesa el plan anual' => 'mensual'] as $f => $esperada) {
    caso(($esperada === null ? 'no elige nada (quedan el anual y el pago único)' : "elige $esperada") . ": \"$f\"",
        wabot_modalidad_elegida_en($f) === $esperada, (string)wabot_modalidad_elegida_en($f));
}
foreach (['Puedo pagarla una sola vez?', 'Y si no quiero pagar todo junto?', 'Quiero saber del pago unico',
          'Cual me conviene mas, pagar una vez o por mes?', 'dale vamos de una'] as $f) {
    caso('no elige nada: "' . $f . '"', wabot_modalidad_elegida_en($f) === null, (string)wabot_modalidad_elegida_en($f));
}
$cMod = $c21;
$cMod['modalidad_elegida'] = ''; $cMod['modalidad_sincronizada'] = ''; $cMod['lead_creado'] = false; $cMod['lead_doc'] = null;
caso('anota el pago único como tercera opción', wabot_modalidad_anotar('Prefiero pagarla una sola vez', $cMod, $cfg) === true && $cMod['modalidad_elegida'] === 'propia');
caso('y el boceto la lleva en modalidad', strpos(json_encode(wabot_lead_campos($cMod, $cfg)), '"modalidad":{"stringValue":"propia"}') !== false);
$cMod['lead_creado'] = true; $cMod['lead_doc'] = 'projects/demo/databases/(default)/documents/propuestas/abc'; $cMod['modalidad_sincronizada'] = 'unico';
caso('si después cambia de idea, se completa en el boceto que ya existe',
    wabot_modalidad_anotar('Mejor quiero el mensual', $cMod, $cfg) === true
    && $cMod['modalidad_elegida'] === 'mensual' && $cMod['modalidad_sincronizada'] === 'mensual');

echo "— 9. El paso 2 del formulario llega al brief del boceto —\n";

$cL = array_merge(conv_cotizada('landing', $cfg, '5491177770080TEST'), [
    'descripcion' => 'estudio contable', 'colores' => 'azul y blanco', 'nombre' => 'Ana',
    'estilo' => 'Minimalista', 'incluir' => 'mapa con la ubicación', 'referencia' => 'sparrow.com.ar']);
$campos = wabot_lead_campos($cL, $cfg, false);
$val = function ($k) use ($campos) { $v = $campos[$k] ?? null; return $v ? (string)reset($v) : null; };
caso('el estilo viaja en su campo', $val('estilo_pagina') === 'Minimalista');
caso('lo que quiere sí o sí también', $val('incluir_si_o_si') === 'mapa con la ubicación');
/* 27-sep: el admin los muestra y los copia en sus filas; repetirlos en el
 * bloque que se lee al diseñar los duplicaba. La referencia sigue ahí. */
caso('y ya no se repiten en el bloque que se lee al diseñar, donde sigue la referencia',
    mb_stripos((string)$val('objetivo_web'), 'Minimalista') === false
    && mb_stripos((string)$val('objetivo_web'), 'mapa con la ubicación') === false
    && mb_stripos((string)$val('objetivo_web'), 'sparrow.com.ar') !== false, (string)$val('objetivo_web'));
// El boceto es para Pablo: sigue anotando el pago único aunque desde el 3-oct no se ofrezca.
caso('el precio del boceto nombra las 3 modalidades, en el orden de la imagen (26-sep)',
    (string)$val('presupuesto_cotizado') === 'Plan mensual $20.000, plan anual $140.000 (seña $60.000) o pago único $240.000', (string)$val('presupuesto_cotizado'));
// wabot_lead_cotizado: los montos de ESTA charla, en cualquier tipo y modelo.
caso('la tienda: plan mensual, plan anual con su seña y pago único',
    wabot_lead_cotizado(conv_cotizada('ecommerce', $cfg, '5491177770081TEST'), $cfg) === 'Plan mensual $30.000, plan anual $190.000 (seña $60.000) o pago único $330.000',
    wabot_lead_cotizado(conv_cotizada('ecommerce', $cfg, '5491177770081TEST'), $cfg));
$cCatalogo = array_merge(conv_cotizada('landing', $cfg, '5491177770082TEST'), ['catalogo' => true]);
caso('el catálogo sin cobro online suma la carga de productos al final',
    wabot_lead_cotizado($cCatalogo, $cfg) === 'Plan mensual $20.000, plan anual $140.000 (seña $60.000) o pago único $240.000 + carga de productos $500 c/u',
    wabot_lead_cotizado($cCatalogo, $cfg));
$cDobleLead = array_merge(conv_nueva('5491177770083TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true,
    'precio_cotizado' => '$290.000', 'sena_cotizada' => '$40.000', 'mensualidad_cotizada' => '$19.000', 'precio_modelo' => 'doble']);
caso('la charla del pago único con seña (15 al 18-sep) conserva su modelo',
    wabot_lead_cotizado($cDobleLead, $cfg) === 'Pago único $290.000 (seña $40.000) o $19.000 por mes', wabot_lead_cotizado($cDobleLead, $cfg));
$cL['estilo'] = 'No lo sé';
$campos2 = wabot_lead_campos($cL, $cfg, false);
$objetivo2 = (string)reset($campos2['objetivo_web']);
caso('"No lo sé" no ensucia el brief', mb_stripos($objetivo2, 'No lo sé') === false, $objetivo2);
$cR2 = array_merge($cL, ['ultimo_ts' => time() - 30 * 86400]);
wabot_conv_reset_si_vieja($cR2, $cfg, time());
caso('el reset de sesión limpia el estilo y lo que quería incluir', empty($cR2['estilo']) && empty($cR2['incluir']));

echo "— 10. Tienda + cursos se cotiza, no se deriva (Pablo, 14-sep) —\n";

$msgTaller = "Tengo un taller donde se dictan clases de artesanias\n.. velas\n. Yeso ceramico..m macrame... etc...\nEs para hacer una página online para ve der.insumos.. y mas adelante cargar cursos online tambien";
$cTM = conv_nueva('5491177770095TEST');
wabot_conv_transcript($cTM, 'cliente', $msgTaller);
clasifica(['productos_y_cursos']);
$rTM = wabot_engine($msgTaller, $cTM, $cfg);
caso('el motor cotiza tienda + cursos en vez de derivar',
    ($cTM['fase'] ?? '') !== 'derivado' && empty($cTM['bot_off']) && ($cTM['tipo'] ?? '') === 'ecommerce' && !empty($cTM['combo_cursos'])
    && strpos(implode("\n", (array)$rTM), 'una tienda online completa, con tus cursos') !== false
    && !in_array(links_de_precio('ecommerce'), (array)$rTM, true), json_encode($rTM, JSON_UNESCAPED_UNICODE));
caso('con la frase del combinado y sin el aviso de "el precio no sale de la lista"',
    mb_stripos(implode("\n", (array)$rTM), 'una tienda online completa, con tus cursos') !== false
    && mb_stripos(implode("\n", (array)$rTM), 'no sale de la lista') === false);
caso('el resumen del precio no manda link de presupuesto', strpos(wabot_precio_resumen($cTM, $cfg), 'presupuestos/') === false);
caso('y el boceto dice que es tienda + cursos',
    mb_stripos((string)reset(wabot_lead_campos($cTM, $cfg, false)['tipoDetectadoLabel']), 'cursos') !== false);
$cTS = conv_nueva('5491177770098TEST');
clasifica(['rubro_ecommerce']);
$rTS = wabot_engine('Tengo una tienda de ropa y quiero vender online', $cTS, $cfg);
caso('una tienda sin cursos se cotiza como tienda sola', empty($cTS['combo_cursos'])
    && salio_precio($rTS, 'ecommerce') && strpos($rTS[0], 'una tienda online completa, con tus cursos') === false,
    json_encode($rTS, JSON_UNESCAPED_UNICODE));
$cCombo = conv_nueva('998FPTEST'); $cCombo['fase'] = 'nuevo';
$msjCombo = 'Buenas, tengo un taller de artesanias. Quiero vender insumos online y mas adelante subir cursos';
wabot_conv_transcript($cCombo, 'cliente', $msjCombo); $cCombo['ultimo_cliente_ts'] = time();
clasifica(['productos_y_cursos']);
$rCombo = wabot_salida_preparar(wabot_responder($msjCombo, $cCombo, $cfg), $cCombo, $cfg);
caso('por el borde común: el taller de artesanías recibe la cotización de tienda + cursos, no el texto de carga',
    strpos(implode("\n", $rCombo), 'una tienda online completa, con tus cursos') !== false
    && strpos(implode("\n", $rCombo), (string)wabot_texto_info('carga', $cfg)) === false, json_encode($rCombo, JSON_UNESCAPED_UNICODE));
caso('combinar tienda y cursos conserva el alcance especial',
    wabot_texto_pregunta_upgrade('Quiero agregar una tienda y cursos grabados, cuánto sale todo junto?', 'landing') === null);
caso('"cuánto sale todo eso?" pregunta por el combinado, "cuánto sale?" no',
    wabot_texto_pregunta_precio_combinado('cuanto sale todo eso?') === true
    && wabot_texto_pregunta_precio_combinado('cuanto seria todo junto?') === true
    && wabot_texto_pregunta_precio_combinado('cuanto sale?') === false);

echo "— 11. El precio de otro tipo y la alternativa cotizada —\n";

$convVeg = conv_cotizada('ecommerce', $cfg);
caso('"y la página común que precio tiene?" pregunta por la landing',
    wabot_texto_pregunta_precio_de_tipo('Y la página común que precio tiene ?', $cfg, 'ecommerce') === 'landing');
$textoOtro = wabot_precio_de_tipo_texto('landing', $convVeg, $cfg);
caso('y la respuesta trae el precio de la landing y el ya cotizado, con las 2 modalidades de cada uno (3-oct)',
    strpos($textoOtro, 'plan mensual de $20.000 o plan anual de $140.000') !== false
    && strpos($textoOtro, 'plan mensual de $30.000 o plan anual de $190.000') !== false
    && mb_stripos($textoOtro, 'pago único') === false, $textoOtro);
caso('preguntar por el tipo que YA tiene cotizado no dispara nada',
    wabot_texto_pregunta_precio_de_tipo('cuanto sale la tienda online?', $cfg, 'ecommerce') === null);
caso('y contar el rubro sin preguntar precio tampoco',
    wabot_texto_pregunta_precio_de_tipo('vendo ropa en una tienda del centro', $cfg, 'landing') === null);
caso('"Y una que sea solo landing?" con ecommerce cotizado pide el precio de la landing',
    wabot_texto_pregunta_precio_de_tipo('Y una que sea solo landing?', $cfg, 'ecommerce') === 'landing');
caso('un tipo que no existe no se cotiza',
    wabot_texto_pregunta_precio_de_tipo('cuanto sale una web institucional?', $cfg, 'landing') === null
    && wabot_precio_de_tipo_texto('turnos', conv_nueva(), $cfg) === null);
$cOtro = conv_cotizada('ecommerce', $cfg); wabot_conv_transcript($cOtro, 'cliente', 'Y la página común que precio tiene?');
clasifica(['otro']);
caso('por el motor entero contesta el precio del otro tipo',
    wabot_engine('Y la página común que precio tiene?', $cOtro, $cfg) === [$textoOtro]);

caso('"cuánto cuesta agregar venta y cobro online" con una landing cotizada → ecommerce',
    wabot_texto_pregunta_upgrade('Cuánto cuesta agregar venta y cobro online?', 'landing') === 'ecommerce');
caso('un "cuánto sale" pelado NO recotiza por su cuenta', wabot_texto_pregunta_upgrade('Cuánto sale?', 'landing') === null);
caso('con un ecommerce ya cotizado la pregunta no aplica', wabot_texto_pregunta_upgrade('Puedo agregar cobro online?', 'ecommerce') === null);
$cUp = conv_cotizada('landing', $cfg);
$up = wabot_upgrade_texto('ecommerce', $cUp, $cfg);
caso('la respuesta trae el precio del ecommerce y aclara que no es un adicional',
    is_string($up) && strpos($up, 'tienda online: plan mensual de $30.000 o plan anual de $190.000') !== false
    && strpos($up, 'No es un adicional sobre lo que te coticé (plan mensual de $20.000 o plan anual de $140.000)') !== false, (string)$up);

$c = conv_reactivada('landing', $cfg, 'QATESTREG11SEP');
$p = 'Y si además quiero vender productos de skincare y cobrarlos online, cuánto sale todo junto?';
wabot_conv_transcript($c, 'cliente', $p); $c['ultimo_cliente_ts'] = time();
clasifica(['otro']);
$r = wabot_salida_preparar(wabot_responder($p, $c, $cfg), $c, $cfg);
caso('cotiza la alternativa sin cambiar aún el tipo', $c['tipo'] === 'landing'
    && ($c['upgrade_pendiente']['tipo'] ?? '') === 'ecommerce' && strpos(implode(' ', $r ?? []), '$30.000') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
foreach ((array)$r as $m) wabot_conv_transcript($c, 'bot', $m);
$p = 'Entonces serían 90 mil de primer pago y 25 mil por mes en total, no los dos planes juntos?';
wabot_conv_transcript($c, 'cliente', $p); $c['ultimo_cliente_ts'] = time();
$r = wabot_salida_preparar(wabot_responder($p, $c, $cfg), $c, $cfg);
caso('aclara el total sin sumar planes ni volver al anterior',
    strpos(implode(' ', $r ?? []), 'tienda online: plan mensual de $30.000 o plan anual de $190.000') !== false
    && strpos(implode(' ', $r ?? []), 'No es un adicional') !== false, json_encode($r, JSON_UNESCAPED_UNICODE));
foreach ((array)$r as $m) wabot_conv_transcript($c, 'bot', $m);
$vUp = $c['upgrade_pendiente'];
$rUpSena = wabot_upgrade_pago_texto($vUp, $c, $cfg);
// Los montos después del upgrade son los de la tienda ($190.000 y $30.000),
// no los del sitio ($140.000 y $20.000). La seña, sin su monto.
caso('el pago después del upgrade es el de la tienda, no el del sitio',
    mb_strpos($rUpSena, 'anual de $190.000') !== false && mb_strpos($rUpSena, '$60.000') === false
    && mb_strpos($rUpSena, 'mensual de $30.000') !== false && mb_strpos($rUpSena, '$20.000') === false
    && mb_strpos($rUpSena, '$140.000') === false, $rUpSena);
// 26-sep a la noche el pago único era el de la tienda; desde el 3-oct no se ofrece: ni el de la tienda ni el del sitio.
caso('y después del upgrade tampoco ofrece el pago único, ni el de la tienda ni el del sitio (3-oct)',
    mb_stripos($rUpSena, 'pago único') === false && mb_strpos($rUpSena, '$330.000') === false, $rUpSena);
caso('la tienda consultada de nuevo se confirma corta, no con el mismo texto',
    wabot_upgrade_confirmacion_texto($vUp, $c, $cfg) !== wabot_upgrade_texto('ecommerce', $c, $cfg));
$p = 'Sí, quiero la demo con la tienda';
wabot_conv_transcript($c, 'cliente', $p); $c['ultimo_cliente_ts'] = time();
$r = wabot_salida_preparar(wabot_responder($p, $c, $cfg), $c, $cfg);
caso('acepta la tienda con cotización y formulario coherentes', $c['tipo'] === 'ecommerce'
    && $c['precio_cotizado'] === '$190.000' && $c['mensualidad_cotizada'] === '$30.000'
    && count($r) === 1 && tiene_form($r) && !empty($c['handoff_pendiente']), json_encode($r, JSON_UNESCAPED_UNICODE));
caso('y la tienda aceptada queda con su pago único ($330.000), no el del sitio ($220.000)',
    wabot_precio_vigente($c, $cfg)['precio_unico'] === '$330.000'
    && wabot_lead_cotizado($c, $cfg) === 'Plan mensual $30.000, plan anual $190.000 (seña $60.000) o pago único $330.000',
    'precio_unico_cotizado=' . ($c['precio_unico_cotizado'] ?? '') . ' · ' . wabot_lead_cotizado($c, $cfg));
$cRes = conv_cotizada('landing', $cfg);
$cRes['upgrade_pendiente'] = wabot_precio_vigente(null, $cfg, 'ecommerce');
$cRes['ultimo_ts'] = time() - 30 * 86400;
wabot_conv_reset_si_vieja($cRes, $cfg);
caso('el cambio de alcance pendiente no sobrevive una sesión vieja', empty($cRes['upgrade_pendiente']));

/* Cambio a cursos desde un sitio profesional cotizado (15-sep). */
$c = conv_reactivada('landing', $cfg, 'QATESTREGLOGICA15');
wabot_conv_transcript($c, 'cliente', 'Doy clases de yoga');
foreach (['Quiero vender cursos grabados y que los alumnos accedan con usuario desde la web.', 'Cuánto sale?'] as $m) {
    wabot_conv_transcript($c, 'cliente', $m); $c['ultimo_cliente_ts'] = time();
    clasifica(['otro']);
    $txt = implode("\n", wabot_salida_preparar(wabot_responder($m, $c, $cfg), $c, $cfg) ?? []);
    wabot_conv_transcript($c, 'bot', $txt);
    caso('cambio a cursos conserva su alternativa y ambos precios: ' . mb_substr($m, 0, 24), ($c['upgrade_pendiente']['tipo'] ?? '') === 'elearning'
        && strpos($txt, '$190.000') !== false && strpos($txt, '$30.000') !== false && $c['tipo'] === 'landing', $txt);
}
$m = 'Sí, quiero la demo con los cursos'; wabot_conv_transcript($c, 'cliente', $m); $c['ultimo_cliente_ts'] = time();
$txt = implode("\n", wabot_salida_preparar(wabot_responder($m, $c, $cfg), $c, $cfg) ?? []);
caso('acepta los cursos con la cotización correcta', $c['tipo'] === 'elearning'
    && $c['precio_cotizado'] === '$190.000' && $c['mensualidad_cotizada'] === '$30.000' && tiene_form([$txt]), $txt);
caso('la comparación "sin carrito" contesta que la tienda trae las dos formas',
    (string)wabot_comparacion_tipo_texto('ecommerce', conv_cotizada('ecommerce', $cfg), $cfg) === (string)$cfg['info']['las_dos_formas']);

echo "— 12. Lo incluido, solo si lo pregunta —\n";

foreach ([
    'se pueden sacar turnos online?' => 'turnos',
    'la web tiene reservas online?' => 'turnos',
    'los clientes se pueden registrar?' => 'usuarios',
    'tiene area de socios?' => 'usuarios',
    'se puede traducir la web al ingles?' => 'bilingue',
    'cuantos idiomas trae?' => 'bilingue',
    'puede ser .com?' => 'dominio_com',
    'y el dominio puede ser punto com?' => 'dominio_com',
    'tiene estadisticas?' => 'estadisticas',
    'puedo ver cuanta gente entra a la pagina?' => 'estadisticas',
    'el dominio es .com.ar?' => 'hosting',
    'me pasas el usuario y contraseña del hosting?' => 'accesos',
    'le pueden poner google analytics?' => 'pixel',
] as $pregunta => $clave) {
    $vista = wabot_info_por_palabras($pregunta, 'prediseno');
    caso("\"$pregunta\" → $clave", $vista === $clave, (string)$vista);
}
foreach (['doy clases de idiomas', 'mi web actual es www.tortasdemaru.com', 'tengo un consultorio y atiendo con turnos', 'hola, vendo ropa por instagram'] as $noPregunta) {
    $vista = wabot_info_por_palabras($noPregunta, 'prediseno');
    caso("\"$noPregunta\" no es ninguna de estas preguntas",
        !in_array($vista, ['turnos', 'usuarios', 'bilingue', 'dominio_com', 'estadisticas'], true), (string)$vista);
}
caso('turnos online y usuarios: incluidos y sin costo aparte',
    mb_stripos($cfg['info']['turnos'], 'No se paga aparte') !== false && mb_stripos($cfg['info']['usuarios'], 'No se paga aparte') !== false);
caso('idiomas: hasta 3, incluido, sin "lo confirma el desarrollador"',
    mb_stripos($cfg['info']['bilingue'], '3 idiomas') !== false && mb_stripos($cfg['info']['bilingue'], 'desarrollador') === false);
caso('el .com: .com.ar incluido, $15.000 extra en el primer pago y $40.000 por año de renovación (12-nov)',
    mb_stripos($cfg['info']['dominio_com'], '.com.ar') !== false && strpos($cfg['info']['dominio_com'], '$40.000') !== false
    && strpos($cfg['info']['dominio_com'], '$15.000') !== false && mb_stripos($cfg['info']['dominio_com'], 'primer pago') !== false && mb_strlen($cfg['info']['dominio_com']) <= 260);
caso('el hosting nombra el .com.ar y no el .com', mb_stripos($cfg['info']['hosting'], '.com.ar') !== false && strpos($cfg['info']['hosting'], '$40.000') === false);
// 10-dic (Pablo): el plazo de la web, siempre «menos de 7 días».
$plazos10 = [$cfg['info']['proceso'], $cfg['info']['plazos'], $cfg['info']['demo_tiempo'], $cfg['info']['tiempo_entrega'],
    $cfg['comercial']['postdemo']['link_anual'], $cfg['comercial']['postdemo']['link_unico']];
caso('el plazo de la web dice siempre «menos de 7 días» (10-dic)',
    count(array_filter($plazos10, fn($t) => mb_strpos((string)$t, 'menos de 7 días') !== false)) === count($plazos10)
    && !preg_match('/unos 7 días|más de 7 días/u', implode(' ', $plazos10)), json_encode($plazos10, JSON_UNESCAPED_UNICODE));
// 10-dic (Pablo): «sin permanencia es que pueden cancelar cuando quieren, luego de 18 meses pueden reclamar el código».
caso('llevarse la web: sin permanencia = cancelar cuando quiera; el código, después de 18 meses (10-dic)',
    mb_stripos($cfg['info']['trasladar_web'], 'no tiene permanencia') !== false && mb_stripos($cfg['info']['trasladar_web'], 'cuando quieras') !== false
    && mb_stripos($cfg['info']['trasladar_web'], 'después de 18 meses') !== false && mb_stripos($cfg['info']['trasladar_web'], 'permanencia de 18') === false);
caso('las preguntas frecuentes del 10-dic tienen su respuesta oficial, corta y sin «¿» ni «¡»',
    count(array_filter(['sena', 'cuotas', 'mensual_transferencia', 'mantenimiento_pago_unico', 'devolucion', 'cambio_mes', 'condiciones', 'no_renueva_anual', 'horario_atencion', 'secciones'],
        fn($k) => trim((string)($cfg['info'][$k] ?? '')) !== '' && mb_strlen($cfg['info'][$k]) <= 260 && !preg_match('/[¿¡]/u', $cfg['info'][$k]))) === 10
    && in_array('sena', wabot_comercial_info_claves($cfg), true) && in_array('no_renueva_anual', wabot_comercial_info_claves($cfg), true));
caso('la seña: la del anual con su marcador y la del pago único como en tipos (10-dic)',
    strpos($cfg['info']['sena'], '{sena}') !== false && strpos($cfg['info']['sena'], $cfg['tipos']['landing']['sena_unico']) !== false
    && strpos($cfg['info']['sena'], $cfg['tipos']['ecommerce']['sena_unico']) !== false);
// 11-dic (Pablo): «si pide transferencia, sí se hace por transferencia; solo lo sacamos del enlace».
caso('el mensual también por transferencia si la pide (11-dic)',
    mb_stripos(wabot_textos_default()['ab_precios']['modelos']['a2']['info']['medios_pago'], 'o por transferencia') !== false
    && mb_stripos($cfg['info']['medios_pago'], 'o por transferencia') !== false
    && str_starts_with($cfg['info']['mensual_transferencia'], 'Sí, el mensual también se puede pagar por transferencia')
    && mb_stripos($cfg['info']['cuotas'], 'mensual con la suscripción de Mercado Pago o por transferencia') !== false);
caso('horario, secciones y contrato, con las respuestas de Pablo (11-dic)',
    $cfg['info']['horario_atencion'] === 'Respondemos de 9 a 22 h, y los fines de semana también.'
    && str_starts_with($cfg['info']['secciones'], 'La web puede tener hasta 10 secciones')
    && str_starts_with($cfg['info']['condiciones'], 'No se firma un contrato') && mb_strlen($cfg['info']['condiciones']) <= 260);
caso('cuotas: el pago único en cuotas con intereses, sin prometer cuotas sin interés',
    mb_stripos($cfg['info']['cuotas'], 'pago único se puede pagar en cuotas con intereses') !== false && mb_stripos($cfg['info']['cuotas'], 'sin interés') === false);
caso('la devolución como respuesta oficial es el mismo texto de siempre', $cfg['info']['devolucion'] === $cfg['devolucion']);
$incluyeSitio = wabot_texto_info('que_incluye', $cfg, ['tipo' => 'landing']);
// 26-sep a la noche: un cambio por mes con el mensual o el anual. Desde el 3-oct ya no nombra el pago único.
// 9-oct (noche, Pablo): la informativa de $20.000 ya no tiene panel.
caso('el sitio profesional no habla de panel ni de cargar productos, con un cambio por mes y sin el plan con cambios (9-oct; 26-sep; 3-oct)',
    mb_stripos($incluyeSitio, 'producto') === false && mb_stripos($incluyeSitio, 'panel') === false
    && mb_stripos($incluyeSitio, 'un cambio por mes') !== false && mb_stripos($incluyeSitio, 'con cambios') === false
    && mb_stripos($incluyeSitio, 'pago único') === false
    && strpos($incluyeSitio, '{') === false, $incluyeSitio);
caso('a la tienda sí: su panel es para cargar los productos', mb_stripos(wabot_texto_info('que_incluye', $cfg, ['tipo' => 'ecommerce']), 'tu panel para cargar los productos') !== false,
    wabot_texto_info('que_incluye', $cfg, ['tipo' => 'ecommerce']));
caso('sin tipo, el general, sin marcadores ni el plan con cambios',
    wabot_texto_info('que_incluye', $cfg, ['tipo' => null]) === $cfg['info']['que_incluye'] && strpos($cfg['info']['que_incluye'], '{') === false
    && mb_stripos($cfg['info']['que_incluye'], 'con cambios') === false,
    wabot_texto_info('que_incluye', $cfg, ['tipo' => null]));
caso('las estadísticas de la tienda y los cursos son las del panel; sitio e inmobiliaria, Google Analytics',
    mb_stripos(wabot_texto_info('estadisticas', $cfg, ['tipo' => 'ecommerce']), 'panel') !== false
    && mb_stripos(wabot_texto_info('estadisticas', $cfg, ['tipo' => 'elearning']), 'panel') !== false
    && mb_stripos(wabot_texto_info('estadisticas', $cfg, ['tipo' => 'landing']), 'Google Analytics') !== false
    && mb_stripos(wabot_texto_info('estadisticas', $cfg, ['tipo' => 'inmobiliaria']), 'Google Analytics') !== false);
caso('"qué incluye" no contradice el adicional del .com',
    !preg_match('/solo dos|[úu]nico adicional/iu', $cfg['info']['que_incluye'] . $cfg['info']['que_incluye_sin_productos']));
// 2-oct: el costo de los productos extra que carguemos salió de "qué incluye" (respuestas cortas).
caso('la carga de la tienda la hace él desde el panel, sin costo extra',
    mb_stripos(wabot_texto_info('carga', $cfg, ['tipo' => 'ecommerce']), 'sin costo extra') !== false,
    wabot_texto_info('carga', $cfg, ['tipo' => 'ecommerce']));

echo "— 13. El que pregunta después del precio no está trabado —\n";

$c = conv_nueva('5491166660030TEST');
foreach (wabot_pitch('landing', $c, $cfg) as $m) wabot_conv_transcript($c, 'bot', $m);
$respuesta = ['Sí, está incluido: la web puede tener turnos online. No se paga aparte.', 'Querés que te preparemos la demo gratis?'];
$derivo = false;
foreach (['Se pueden sacar turnos online?', 'Y puede estar en ingles tambien?', 'El dominio puede ser .com?'] as $duda) {
    wabot_conv_transcript($c, 'cliente', $duda);
    $sal = wabot_salida_sin_avance($respuesta, $c, $cfg);
    if ($sal === [(string)$cfg['derivar']]) $derivo = true;
    foreach ($sal as $m) wabot_conv_transcript($c, 'bot', $m);
}
// El handoff pendiente lo pone el precio (el chat figura para Pablo desde ahí,
// 18-sep); lo que se mira acá es que las dudas no deriven solas.
caso('tres dudas seguidas después del precio no derivan', !$derivo && ($c['fase'] ?? '') !== 'derivado');
$c = conv_nueva('5491166660031TEST');
$c['fase'] = 'sistema_problema';
$repregunta = ['Y qué problema necesitás que resuelva el sistema?'];
$salidas = [];
foreach (['no se bien', 'es un marketplace', 'prefiero hablarlo con alguien tecnico'] as $noAvanza) {
    wabot_conv_transcript($c, 'cliente', $noAvanza);
    $salidas[] = wabot_salida_sin_avance($repregunta, $c, $cfg);
}
caso('el bot trabado repreguntando sigue derivando a la tercera', end($salidas) === [(string)$cfg['derivar']],
    json_encode($salidas, JSON_UNESCAPED_UNICODE));

echo "— 14. Mantenimiento y cambios (16-sep; sin el plan con cambios desde el 26-sep a la noche) —\n";

/* El plan con cambios dejó de existir: el plan mensual (desde el 3-oct
 * $20.000 / $30.000), como el anual, incluye un cambio por mes. */
foreach (['landing' => ['$20.000', '$15.000'], 'ecommerce' => ['$30.000', '$15.000'],
          'elearning' => ['$30.000', '$15.000'], 'inmobiliaria' => ['$30.000', '$15.000']] as $t => [$mes, $mant]) {
    $vT = wabot_precio_vigente(null, $cfg, $t);
    caso("$t: plan mensual $mes, mantenimiento aparte del pago único $mant y sin plan con cambios",
        $vT['mensualidad'] === $mes && $vT['mantenimiento'] === $mant && ($vT['mensualidad_cambios'] ?? '') === '');
}
$cViejo = array_merge(conv_nueva('5491177770140TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true,
    'precio_cotizado' => '$290.000', 'sena_cotizada' => '$60.000', 'mensualidad_cotizada' => '$30.000', 'precio_modelo' => 'doble']);
caso('una charla cotizada con $30.000 por mes conserva su mensualidad (19-sep: la congelada se respeta)',
    wabot_precio_vigente($cViejo, $cfg)['mensualidad'] === '$30.000');
$cViejoL = array_merge(conv_nueva('5491177770141TEST'), ['tipo' => 'landing', 'precio_dado' => true,
    'precio_cotizado' => '$149.000', 'mensualidad_cotizada' => '$20.000', 'precio_modelo' => 'doble']);
caso('y la de $20.000 del sitio profesional también', wabot_precio_vigente($cViejoL, $cfg)['mensualidad'] === '$20.000');
$cBarata = array_merge(conv_nueva('5491177770143TEST'), ['tipo' => 'ecommerce', 'precio_dado' => true,
    'precio_cotizado' => '$130.000', 'sena_cotizada' => '$60.000', 'mensualidad_cotizada' => '$19.000', 'precio_modelo' => 'anual']);
caso('la cotizada del 16 al 19-sep con $19.000 los conserva: el plan mensual de la tienda es $30.000 para los nuevos',
    wabot_precio_vigente($cBarata, $cfg)['mensualidad'] === '$19.000' && wabot_precio_vigente(null, $cfg, 'ecommerce')['mensualidad'] === '$30.000');

$cT = conv_cotizada('ecommerce', $cfg, '5491177770142TEST');
foreach (['El mensual incluye cambios?', 'Y si después quiero hacer cambios en la web?', 'los cambios se pagan aparte?',
          'el mantenimiento incluye modificaciones?'] as $p) {
    $rC = wabot_respuesta_pago_fija($p, $cT, $cfg);
    // 3-oct: ya no nombra el pago único ("se cotiza aparte").
    caso("\"$p\" → un cambio por mes con el mensual o el anual, sin nombrar el pago único",
        is_array($rC) && mb_stripos($rC[0], 'El plan mensual y el anual incluyen un cambio por mes') === 0
        && mb_stripos($rC[0], 'pago único') === false && mb_stripos($rC[0], 'se cotiza aparte') === false
        && mb_stripos($rC[0], 'con cambios') === false && strpos($rC[0], '$') === false && strpos($rC[0], '{') === false,
        json_encode($rC, JSON_UNESCAPED_UNICODE));
}
foreach (['cuantos cambios puedo pedir?', 'quiero cambiar el color de la demo', 'me puedo pasar al mensual despues?',
          'quiero hacer cambios'] as $p) {
    caso("\"$p\" no es la pregunta de los cambios del plan", !wabot_texto_pregunta_cambios_plan($p, $cT));
}
caso('en postdemo los cambios son sobre la demo, no el plan',
    !wabot_texto_pregunta_cambios_plan('los cambios se pagan aparte?', ['fase' => 'postdemo']));
$rSin = wabot_texto_cambios_plan(['tipo' => null], $cfg);
$rCambiosSitio = wabot_texto_cambios_plan(['tipo' => 'landing'], $cfg);
// 9-oct (noche, Pablo): la informativa de $20.000 no tiene panel; con panel va el plan de $30.000.
caso('en el sitio profesional los cambios los hacemos nosotros, y con panel va el plan de $30.000 (9-oct)',
    mb_stripos($rCambiosSitio, 'los hacemos nosotros') !== false && strpos($rCambiosSitio, '$30.000') !== false && mb_stripos($rCambiosSitio, 'desde tu panel') === false, $rCambiosSitio);
caso('el sitio con panel (reservas o informativa con panel) sí permite cambiar desde el panel',
    mb_stripos(wabot_texto_cambios_plan(['tipo' => 'landing', 'landing_con_panel' => true], $cfg), 'desde tu panel') !== false);
$sitio = ['tipo' => 'landing', 'precio_dado' => true];
foreach (['carga', 'manual', 'que_incluye'] as $clavePanel) {
    $tPanel = wabot_texto_info($clavePanel, $cfg, $sitio);
    caso("$clavePanel del sitio profesional: no promete un panel (9-oct)",
        (mb_stripos($tPanel, 'panel') === false || mb_stripos($tPanel, 'va con el plan de') !== false) && strpos($tPanel, '{') === false, $tPanel);
}
caso('la tienda sigue con su panel', mb_stripos(wabot_texto_info('carga', $cfg, ['tipo' => 'ecommerce']), 'desde tu panel') !== false);
foreach (['puedo cambiar yo los textos de la web?', 'la web la manejo yo?', 'los textos los cambio yo?'] as $pPanel) {
    caso("\"$pPanel\" → carga", wabot_info_por_palabras($pPanel, 'derivado') === 'carga', (string)wabot_info_por_palabras($pPanel, 'derivado'));
}
caso('a la tienda sí', mb_stripos((string)wabot_texto_cambios_plan($cT, $cfg), 'desde tu panel') !== false);
caso('sin tipo, lo mismo: un cambio por mes, sin montos ni el plan con cambios',
    mb_stripos($rSin, 'El plan mensual y el anual incluyen un cambio por mes') === 0 && strpos($rSin, '$') === false
    && mb_stripos($rSin, 'con cambios') === false, $rSin);

$hostT = wabot_texto_hosting($cT, $cfg, 'y despues del primer año cuanto sale el hosting?');
caso('después del primer año: no hay renovación aparte con los planes, y ya no nombra el pago único (19-sep; 26-sep; 3-oct)',
    mb_stripos($hostT, 'No hay renovación aparte') !== false && mb_stripos($hostT, 'pago único') === false
    && strpos($hostT, '$50.000') === false && strpos($hostT, '{') === false, $hostT);
$rT = wabot_pitch('ecommerce', $cT, $cfg);
caso('el turno del precio termina en las 2 modalidades con su monto, sin los links de la tienda (22-sep, 29-sep; 2-oct; 3-oct)',
    str_ends_with(trim((string)$rT[0]), modalidades_de_precio('$30.000', '$190.000'))
    && !in_array(links_de_precio('ecommerce'), (array)$rT, true), $rT[0]);
$todos = json_encode(wabot_textos_default(), JSON_UNESCAPED_UNICODE);
caso('ningún texto nombra el plan con cambios, que dejó de existir el 26-sep a la noche',
    !preg_match('/con cambios|\{cambios_mes\}/iu', $todos));
/* "En tu caso podemos hacer…" volvió a estar permitido (Pablo, 18-sep: "Para
 * lo que me contás, te armamos…" o "En tu caso podemos hacer…"). */
caso('ningún texto dice "servicio mensual", "abono mensual", "Lo mejor para" ni "te podemos ofrecer"',
    !preg_match('/servicio mensual|abono mensual|lo mejor para|te podemos ofrecer/iu', $todos));
caso('ningún texto promete un cambio por mes incluido en la suscripción ni los $10.000 por cambio extra',
    mb_stripos($todos, 'Con el servicio mensual, además, un cambio por mes') === false && mb_stripos($todos, '$10.000 más por mes') === false);

foreach (glob(WABOT_DATA . '/conv/54911777700*TEST.json') ?: [] as $f) @unlink($f);
foreach (glob(WABOT_DATA . '/conv/54911777701*TEST.json') ?: [] as $f) @unlink($f);
foreach (glob(WABOT_DATA . '/conv/54911777702*TEST.json') ?: [] as $f) @unlink($f);
foreach (['997FPTEST', '996FPTEST', '998FPTEST', 'QATESTREG11SEP', 'QATESTREGLOGICA15', 'ig5491177770201TEST'] as $k) @unlink(WABOT_DATA . '/conv/' . $k . '.json');
unset($GLOBALS['WABOT_TEST_CLASIFICADOR']);

todo_ok();
