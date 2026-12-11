<?php
require_once __DIR__ . '/respuestas-rapidas-03oct.php';
require_once __DIR__ . '/comercial.php';
/**
 * Respuestas manuales del panel. Se guardan fuera del código para poder
 * administrarlas desde Wabot sin publicar archivos de nuevo.
 */

/**
 * El bloque de las tres opciones, el mismo que manda el bot (`dos_formas` de
 * textos.php), con los tres montos de lista de ese tipo. Hasta el 26-sep el
 * anual y el mensual iban escritos acá a mano: con el test de precios de ese
 * día el panel siguió mostrando $120.000 / $20.000 mientras el bot ya decía
 * $160.000 / $30.000. Ahora un cambio de precio se toca solo en textos.php.
 */
function wabot_respuestas_rapidas_planes_texto($tipo) {
    require_once __DIR__ . '/textos.php';
    $t = (array)(wabot_textos_default()['tipos'][$tipo] ?? []);
    return str_replace(['{precio}', '{mensualidad}', '{precio_unico}'],
        [(string)($t['precio'] ?? ''), (string)($t['mensualidad'] ?? ''), (string)($t['precio_unico'] ?? '')],
        wabot_servicio_texto_plantilla($tipo));
}

function wabot_respuestas_rapidas_default() {
    return [
        ['ico' => '🟢', 'titulo' => 'Primer contacto', 'items' => [
            'Hola, ¿cómo estás? Contame a qué te dedicás o para qué tipo de negocio sería la web, así te recomiendo la opción adecuada.',
            'Para orientarte bien, contame qué necesitás que pueda hacer la web. Por ejemplo: mostrar servicios, vender productos, recibir consultas, tomar turnos, ofrecer cursos o gestionar reservas.',
            'Podés ver todos nuestros trabajos terminados y funcionando en: gokywebs.com/portfolio',
            'También tenemos algunos modelos de estructura para que veas distintos estilos y formas de organizar una web: gokywebs.com/modelos/',
            '¿Te gustó alguno? Si querés arrancamos, decime y te paso el formulario.',
        ]],
        // Los dos planes del 19-sep (Pablo): el mismo bloque que manda el bot.
        ['ico' => '💰', 'titulo' => 'Presupuesto y planes', 'items' => [
            "Para lo que me contás, te serviría un sitio profesional para mostrar tu negocio, tus servicios o trabajos y recibir consultas por WhatsApp.\n\n" . wabot_respuestas_rapidas_planes_texto('landing'),
            "Para lo que me contás, te serviría una tienda online para mostrar tus productos, recibir pedidos y cobrar con Mercado Pago. Desde tu panel administrás productos, precios y pedidos.\n\n" . wabot_respuestas_rapidas_planes_texto('ecommerce'),
            "Para lo que me contás, te serviría una web inmobiliaria para publicar propiedades con fotos y filtros. Desde tu panel las cargás, editás y das de baja.\n\n" . wabot_respuestas_rapidas_planes_texto('inmobiliaria'),
            "Para lo que me contás, te serviría una plataforma para vender cursos, organizar videos, dar acceso a alumnos y cobrar online. Desde tu panel administrás cursos y alumnos.\n\n" . wabot_respuestas_rapidas_planes_texto('elearning'),
            WABOT_RR_ANUAL_SENA,
            WABOT_RR_PAGO_UNICO,
            'Los dos planes incluyen hosting, dominio, soporte técnico y mantenimiento de la web. No incluyen administrar tus productos o pedidos: eso lo manejás vos desde tu panel.',
            'Antes de arrancar dejamos definido el valor y qué incluye el desarrollo, así sabés desde el principio cuánto vas a pagar.',
        ]],
        ['ico' => '💳', 'titulo' => 'Pagos', 'items' => [
            "Te paso los datos para la seña. En cuanto se acredite arrancamos con el desarrollo:\n\nEDITAR DATOS DE PAGO",
            'Te mando el link de Mercado Pago para activar el plan mensual del sitio profesional ($20.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual20000',
            'Te mando el link de Mercado Pago para activar el plan mensual de la tienda, los cursos o la inmobiliaria ($30.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual30000',
            'Sí, podés pagar con tarjeta. Te paso el link de Mercado Pago y ahí elegís las cuotas.',
            '¡Recibido! Ya arrancamos con tu web. En unos días te muestro los primeros avances.',
            'La web ya está lista para publicarse. Antes de subirla queda abonar el saldo restante de EDITAR IMPORTE. Una vez acreditado el pago la dejamos online y funcionando.',
            'Hola, ¿cómo estás? Te escribo porque quedó pendiente el pago de EDITAR IMPORTE. Cuando puedas avisame y continuamos.',
            "Hola, ¿cómo estás? Se cumple el año de tu web y toca renovar el plan anual: son EDITAR IMPORTE. Te paso los datos para el pago:\n\nEDITAR DATOS DE PAGO",
        ]],
        ['ico' => '✅', 'titulo' => 'Cliente confirmado', 'items' => [
            'Dale, te paso el formulario para arrancar: gokywebs.com/form/. Con esa información podemos empezar a preparar la web y después vamos ajustando juntos los detalles.',
            'Para arrancar necesito el logo si tenés, unas 5 o 6 fotos del negocio o productos, los textos que quieras incluir y, si tenés preferencia, colores o estilo visual.',
            'No hay problema si todavía no tenés logo. Podemos arrancar y sumarlo más adelante.',
            'Perfecto, ya tengo el formulario completo. Con esto podemos arrancar con tu web. Si necesito algún dato adicional te escribo por acá.',
            'Ahora preparo la primera versión con toda la información que me pasaste. Después te la envío para que la revises y vamos haciendo los ajustes necesarios.',
            'En unos días te muestro la primera versión. El tiempo final depende del material y de los ajustes que vayamos haciendo.',
        ]],
        ['ico' => '🎨', 'titulo' => 'Diseño y cambios', 'items' => [
            'Sí, se puede ajustar. Decime qué te gustaría cambiar —colores, textos, imágenes, orden o estructura— y lo vemos.',
            'No hay problema, lo podemos replantear. Contame qué fue lo que no te cerró y, si tenés alguna referencia de lo que buscás, mandámela así orientamos mejor el próximo diseño.',
            '¿Tenés alguna web que te guste como referencia de estilo? Me sirve para entender mejor qué estética buscás.',
            'El diseño principal se puede replantear hasta 2 veces. Una vez definido el estilo, tenés hasta 3 rondas de ajustes para terminar de pulir textos, imágenes, colores y detalles.',
            'Sí, se puede hacer. Si podés, marcame sobre una captura qué parte querés modificar o mandame un ejemplo de cómo te gustaría que quede.',
        ]],
        ['ico' => '🛡️', 'titulo' => 'Objeciones', 'items' => [
            'Obvio, no hay problema. Si te quedó alguna duda sobre el precio, cómo funciona la web o qué incluye el servicio, decime y te la aclaro.',
            'El mantenimiento no es por cargar productos ni administrar la página; eso lo hacés vos desde tu panel. Los dos planes cubren hosting, dominio, soporte técnico y el mantenimiento necesario para que la web siga funcionando correctamente.',
            'Tiendanube es una buena alternativa si preferís trabajar dentro de una plataforma y configurar vos mismo la tienda. Nosotros desarrollamos la web por vos y nos ocupamos de la parte técnica, el diseño, la configuración y el soporte.',
            'Entiendo. Tené en cuenta que no estás pagando solamente el diseño: incluye el desarrollo, la configuración, la adaptación a celulares y computadoras y la puesta en funcionamiento de la web.',
            'Puede ser, hay muchas formas de desarrollar una web y distintos servicios. Lo importante es comparar qué incluye cada propuesta, cómo se administra después y qué soporte vas a tener una vez publicada.',
            'Dale, ningún problema. La propuesta queda disponible y, cuando quieras retomarla, escribime por acá.',
            'Se puede trabajar sobre una web existente o hacer una nueva, dependiendo de cómo esté armada actualmente. Si me pasás el link la reviso y te digo qué opciones tenés.',
            'Sí. La idea es que lo cotidiano lo puedas manejar vos. Según el tipo de web, podés tener un panel para gestionar productos, precios, stock, pedidos, imágenes o contenido.',
        ]],
        ['ico' => '⚙️', 'titulo' => 'Funciones y web', 'items' => [
            'Sí. Tenés un panel administrativo para cargar y editar productos, precios, imágenes y demás contenido que necesites gestionar.',
            'Sí, podemos integrar Mercado Pago para que tus clientes paguen directamente desde la web.',
            'Sí. La web se adapta automáticamente a celulares, tablets y computadoras.',
            'Sí, la página puede funcionar con tu propio dominio, por ejemplo tunegocio.com.ar o tunegocio.com.',
            'La web queda preparada para ser indexada por Google. La posición en los resultados depende de distintos factores y se trabaja con el tiempo; no se puede garantizar una posición específica.',
            'Con el plan anual o el mensual, el hosting, el dominio, el soporte y el mantenimiento están incluidos mientras el plan esté activo.',
            'Con el pago único (la web propia, en tu hosting), el hosting, el dominio, el mantenimiento y el soporte corren por tu cuenta: no están incluidos.',
            'Sí, podemos conectar la web con WhatsApp, Instagram, Facebook y tus demás redes.',
            'Los productos los administrás vos desde el panel: podés agregar, modificar o sacar productos sin depender de nosotros.',
        ]],
        ['ico' => '🔄', 'titulo' => 'Seguimiento', 'items' => [
            'Hola, ¿cómo andás? ¿Pudiste revisar la propuesta? Si te quedó alguna duda decime y la vemos.',
            'Hola, ¿cómo estás? Retomo por la web que habíamos hablado. ¿Seguís con la idea de avanzar?',
            'Hola, ¿cómo andás? ¿Pudiste revisar el presupuesto que te pasé? Si tenés alguna duda sobre lo que incluye, decime y te explico.',
            'Hola, ¿cómo estás? Te escribo por la web que habíamos hablado. ¿Pudiste definir si querías avanzar?',
            'Hola, ¿cómo estás? Te escribo una última vez por la página que habíamos hablado. Si más adelante querés retomarla, escribime por acá y continuamos.',
        ]],
        ['ico' => '🧑‍💻', 'titulo' => 'Clientes y postventa', 'items' => [
            'La web ya está terminada y funcionando. Ahora podemos seguir puliendo detalles para que quede exactamente como querés.',
            'Ya está lista para publicarse. Una vez confirmado el saldo final la subimos al dominio y queda funcionando.',
            'Listo, la web ya está publicada y funcionando correctamente. Ya podés compartir el dominio con tus clientes.',
            'Dale. Pasame qué querés modificar y en qué parte de la web. Si podés acompañarlo con una captura, mejor.',
            'Pasame una captura o video del problema y decime desde qué dispositivo lo estás viendo, así puedo revisarlo.',
        ]],
    ];
}

/**
 * Migra una sola vez la lista anterior a la organización por etapa comercial.
 * El mensaje de la seña puede contener datos bancarios reales editados desde
 * el panel, por eso se conserva literalmente en lugar de reemplazarlo.
 */
function wabot_respuestas_rapidas_migrar_legacy($categorias) {
    $titulos = array_map(static fn($cat) => mb_strtolower(trim((string)($cat['titulo'] ?? ''))), $categorias);
    $esLegacy = in_array('precio y pago', $titulos, true)
        || in_array('ya dijo que sí', $titulos, true)
        || in_array('preguntas técnicas', $titulos, true);
    if (!$esLegacy || in_array('presupuesto y planes', $titulos, true)) return $categorias;

    $mensajeSena = '';
    foreach ($categorias as $categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'precio y pago') continue;
        foreach ((array)($categoria['items'] ?? []) as $mensaje) {
            $texto = (string)$mensaje;
            if (mb_stripos($texto, 'seña') !== false
                && (mb_stripos($texto, 'alias') !== false || mb_stripos($texto, 'cbu') !== false)) {
                $mensajeSena = $texto;
                break 2;
            }
        }
    }

    $nuevas = wabot_respuestas_rapidas_default();
    if ($mensajeSena !== '') {
        foreach ($nuevas as &$categoria) {
            if ($categoria['titulo'] === 'Pagos') {
                $categoria['items'][0] = $mensajeSena;
                break;
            }
        }
        unset($categoria);
    }
    return $nuevas;
}

/**
 * La primera versión de la nueva organización tenía un único bloque de precio
 * ($290.000 / $25.000). Completa esa categoría sin tocar el resto de las
 * respuestas que ya se hayan editado desde el panel.
 */
function wabot_respuestas_rapidas_completar_precios($categorias) {
    foreach ($categorias as &$categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'presupuesto y planes') continue;
        /* Desde el 26-sep "Presupuesto y planes" queda oculta y sin los bloques
         * (pasaron a "Precios"): sin ellos, el "$290.000" del pago único de los
         * cursos alcanzaba para confundirla con esta primera versión y le
         * volvían a entrar los bloques de fábrica. Esa versión nunca tuvo
         * categorías ocultas. */
        if (!empty($categoria['oculta'])) break;
        $contenido = implode("\n", (array)($categoria['items'] ?? []));
        /* Solo esa primera versión: el bloque de $290.000 sin los montos de los
         * otros tipos (ni los del 15-sep ni los planes del 19-sep). Una
         * categoría que Pablo ya editó no se vuelve a pisar. */
        if (mb_strpos($contenido, '$290.000') === false) break;
        foreach (['$180.000', '$240.000', '$140.000', '$190.000', '$230.000'] as $otroMonto) {
            if (mb_strpos($contenido, $otroMonto) !== false) break 2;
        }
        foreach (wabot_respuestas_rapidas_default() as $predeterminada) {
            if ($predeterminada['titulo'] === 'Presupuesto y planes') {
                $categoria['items'] = $predeterminada['items'];
                break 2;
            }
        }
    }
    unset($categoria);
    return $categorias;
}

/**
 * Los dos planes (Pablo, 19-sep): plan anual (seña, el resto al entregar y el
 * cobro cada año) o plan mensual; el pago único queda para la web propia.
 * Corre mientras las respuestas guardadas conserven el modelo anterior (pago
 * único con mantenimiento el primer año o suscripción mensual): cambia las que
 * siguen tal cual venían de fábrica —las de precio se reconocen también por
 * "Son alternativas"— y suma las nuevas. Lo que Pablo reescribió a mano no se
 * toca, y una vez migradas ya no vuelve a correr.
 */
function wabot_respuestas_rapidas_planes_19sep($categorias) {
    $reemplazos = [
        'El plan mensual incluye hosting, dominio, soporte técnico y mantenimiento de la web. No incluye administrar tus productos o pedidos: eso lo manejás vos desde tu panel.'
            => 'Los dos planes incluyen hosting, dominio, soporte técnico y mantenimiento de la web. No incluyen administrar tus productos o pedidos: eso lo manejás vos desde tu panel.',
        'Te mando el link de Mercado Pago para activar la suscripción mensual. Una vez realizado el pago queda activo el servicio: EDITAR LINK'
            => 'Te mando el link de Mercado Pago para activar el plan mensual. Una vez realizado el pago queda activo el servicio: EDITAR LINK',
        'El mantenimiento no es por cargar productos ni administrar la página; eso lo hacés vos desde tu panel. El plan mensual cubre hosting, dominio, soporte técnico y el mantenimiento necesario para que la web siga funcionando correctamente.'
            => 'El mantenimiento no es por cargar productos ni administrar la página; eso lo hacés vos desde tu panel. Los dos planes cubren hosting, dominio, soporte técnico y el mantenimiento necesario para que la web siga funcionando correctamente.',
        'Con el pago único, el hosting, el dominio y el mantenimiento están incluidos durante el primer año.'
            => 'Con el plan anual o el mensual, el hosting, el dominio, el soporte y el mantenimiento están incluidos mientras el plan esté activo.',
        'Con la suscripción, el hosting, el dominio, el soporte y el mantenimiento están incluidos mientras el plan mensual esté activo.'
            => 'Con el pago único (la web propia, en tu hosting), el hosting, el dominio, el mantenimiento y el soporte corren por tu cuenta: no están incluidos.',
    ];
    $precioViejo = 'Son alternativas, no se abonan las dos';
    $hayViejas = false;
    foreach ($categorias as $categoria) {
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            if (isset($reemplazos[$texto]) || mb_strpos((string)$texto, $precioViejo) !== false) { $hayViejas = true; break 2; }
        }
    }
    if (!$hayViejas) return $categorias;

    // Las nuevas salen de fábrica: los cuatro precios, la seña del anual, la web propia, el panel del sitio y la renovación.
    $fabrica = [];
    foreach (wabot_respuestas_rapidas_default() as $predeterminada) $fabrica[$predeterminada['titulo']] = $predeterminada['items'];
    $precios = array_slice($fabrica['Presupuesto y planes'], 0, 4);   // sitio, tienda, inmobiliaria, cursos
    $sumarPlanes = array_slice($fabrica['Presupuesto y planes'], 4, 3);
    $renovacion = end($fabrica['Pagos']);

    foreach ($categorias as &$categoria) {
        $titulo = mb_strtolower(trim((string)($categoria['titulo'] ?? '')));
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $texto = (string)$texto;
            if (isset($reemplazos[$texto])) {
                $texto = $reemplazos[$texto];
            } elseif (mb_strpos($texto, $precioViejo) !== false) {
                // El bloque de precio viejo, por el monto del pago único que nombra.
                if (mb_strpos($texto, '$180.000') !== false) $texto = $precios[0];
                elseif (mb_strpos($texto, '$240.000') !== false) $texto = $precios[2];
                elseif (mb_stripos($texto, 'curso') !== false) $texto = $precios[3];
                else $texto = $precios[1];
            }
            $items[] = $texto;
        }
        if ($titulo === 'presupuesto y planes') $items = array_merge($items, $sumarPlanes);
        if ($titulo === 'pagos') $items[] = $renovacion;
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

function wabot_respuestas_rapidas_normalizar($valor) {
    if (!is_array($valor)) return null;
    $salida = [];
    foreach (array_slice($valor, 0, 30) as $categoria) {
        if (!is_array($categoria)) continue;
        $titulo = trim(mb_substr((string)($categoria['titulo'] ?? ''), 0, 80));
        if ($titulo === '') $titulo = 'Sin nombre';
        $ico = trim(mb_substr((string)($categoria['ico'] ?? ''), 0, 8));
        if ($ico === '') $ico = '💬';
        $items = [];
        foreach (array_slice((array)($categoria['items'] ?? []), 0, 80) as $texto) {
            $texto = trim(mb_substr((string)$texto, 0, 2000));
            if ($texto !== '') $items[] = $texto;
        }
        $cat = ['ico' => $ico, 'titulo' => $titulo, 'items' => $items];
        // Oculta (26-sep): queda en la pestaña Respuestas pero no en el chat.
        if (!empty($categoria['oculta'])) $cat['oculta'] = true;
        $salida[] = $cat;
    }
    return $salida;
}

/** Arranque del bloque de planes, el mismo que manda el bot. */
const WABOT_RR_BLOQUE_PLANES = 'Podés elegir una de estas 2 modalidades de pago:';
/* Los arranques que tuvo antes, para reconocer los bloques guardados y
   pasarlos al texto de hoy: "dos planes" hasta el 21-sep, "tres opciones"
   hasta el 24-sep, "3 modalidades" (con el pago único) hasta el 3-oct. */
const WABOT_RR_BLOQUES_PLANES_ANTERIORES = ['Podés elegir una de estas 3 modalidades de pago:', 'Podés elegir entre tres opciones:', 'Podés elegir entre dos planes:'];

/* Sin montos escritos a mano (26-sep a la noche): {sena} y {precio_unico} los
   completa wabot_respuestas_rapidas_montos() con los de cada charla. */
const WABOT_RR_ANUAL_SENA = 'Con el plan anual arrancás con una seña de {sena} y el resto se paga al entregar la web. Después se renueva una vez por año, contado desde la seña, sin suscripción.';
const WABOT_RR_PAGO_UNICO = 'Con el pago único, la web queda abonada en su totalidad: son {precio_unico}. Incluye el hosting y el dominio el primer año; el mantenimiento no está incluido y se contrata aparte.';
/* El plan con cambios dejó de existir el 26-sep a la noche: sus montos,
   $25.000 y $35.000, pasaron a ser el plan mensual. */
/* Los links al detalle de cada modalidad (2-oct, Pablo: que el bot no los
 * mande en el turno del precio, sino si el cliente pregunta, y que estén en
 * las respuestas rápidas). Los marcadores los completa
 * wabot_respuestas_rapidas_montos() con las páginas de pago/ del tipo de la charla. */
const WABOT_RR_DETALLE_MODALIDADES = "Acá podés ver el detalle de cada modalidad:\n\nMensual: {link_mensual}\nAnual: {link_anual}";
// Hasta el 3-oct traía también el pago único, que dejó de ofrecerse.
const WABOT_RR_DETALLE_MODALIDADES_ANTES = "Acá podés ver el detalle de cada modalidad:\n\nMensual: {link_mensual}\nAnual: {link_anual}\nPago único: {link_unico}";
const WABOT_RR_CAMBIOS_PLAN = 'El plan mensual y el anual incluyen un cambio por mes en la web. Con el pago único, un cambio que pidas después de entregada la web se cotiza aparte.';

/** Las recomendaciones de fábrica anteriores, por tipo de web. */
function wabot_respuestas_rapidas_intros_viejas() {
    return [
        'landing' => ['Para lo que me contás, te serviría un sitio profesional donde puedas mostrar tus servicios, trabajos e información de contacto, pensado para transmitir confianza y recibir consultas.'],
        'ecommerce' => ['Para lo que me contás, te serviría una web para vender online, con catálogo, carrito, integración de cobros con Mercado Pago y un panel administrativo para cargar productos y gestionar pedidos.'],
        'inmobiliaria' => ['Para tu inmobiliaria te serviría una web para publicar propiedades con fotos y fichas completas, buscador por zona, tipo y precio, y un panel administrativo para cargar, editar y dar de baja propiedades.'],
        'elearning' => ['Para tus cursos te serviría una plataforma con los videos subidos, acceso propio para cada alumno y cobro online.'],
    ];
}

/** Qué tipo de web recomienda un bloque de precio, por lo que dice arriba. */
function wabot_respuestas_rapidas_tipo_de($intro, $bloque = '') {
    $t = mb_strtolower($intro);
    if (mb_strpos($t, 'inmobiliaria') !== false || mb_strpos($t, 'propiedades') !== false) return 'inmobiliaria';
    if (mb_strpos($t, 'curso') !== false || mb_strpos($t, 'alumno') !== false) return 'elearning';
    if (mb_strpos($t, 'tienda') !== false || mb_strpos($t, 'vender online') !== false
        || mb_strpos($t, 'carrito') !== false || mb_strpos($t, 'productos') !== false) return 'ecommerce';
    if (mb_strpos($t, 'sitio profesional') !== false) return 'landing';
    /* Sin pistas arriba, por los montos del bloque. Primero el plan anual de
     * hoy de cada tipo: desde el 26-sep el bloque se rearma con los montos de
     * textos.php, y con el test de precios el sitio pasó a $30.000 por mes,
     * la mensualidad que antes era de la tienda. Después, la de antes:
     * $20.000 por mes era el sitio. */
    require_once __DIR__ . '/textos.php';
    $tipos = (array)(wabot_textos_default()['tipos'] ?? []);
    foreach (['landing', 'inmobiliaria', 'elearning', 'ecommerce'] as $tipo) {
        $anual = trim((string)($tipos[$tipo]['precio'] ?? ''));
        if ($anual !== '' && preg_match('/Plan anual:\s*' . preg_quote($anual, '/') . '(?![\d.])/u', $bloque)) return $tipo;
    }
    return mb_strpos($bloque, '$20.000') !== false ? 'landing' : 'ecommerce';
}

/**
 * Los bloques de precio del panel se rearman en CADA carga con los montos y el
 * texto que manda hoy el bot (Pablo, 21-sep: "las respuestas rápidas tienen los
 * precios y mensajes viejos"). La migración del 20-sep no los alcanzó: buscaba
 * el arranque del texto de fábrica y ese mismo día se habían acortado las
 * recomendaciones, así que no coincidía ninguno y en el panel seguían los
 * $140.000 / $230.000 con las viñetas viejas.
 *
 * Solo se toca lo que genera el bot: el bloque de los planes, y únicamente si
 * conserva su forma ("Podés elegir entre dos planes:" con las dos viñetas). La
 * recomendación de arriba se respeta si Pablo la reescribió; si es una de
 * fábrica, pasa a la de ahora.
 */
function wabot_respuestas_rapidas_precios_al_dia($categorias) {
    $fabrica = [];
    foreach (wabot_respuestas_rapidas_default() as $predeterminada) {
        if ($predeterminada['titulo'] === 'Presupuesto y planes') $fabrica = array_slice($predeterminada['items'], 0, 4);
    }
    if (count($fabrica) !== 4) return $categorias;
    $porTipo = array_combine(['landing', 'ecommerce', 'inmobiliaria', 'elearning'], $fabrica);
    $viejas = wabot_respuestas_rapidas_intros_viejas();

    foreach ($categorias as &$categoria) {
        // "Precios" es donde quedaron los bloques al ordenar el panel el 26-sep.
        if (!in_array(mb_strtolower(trim((string)($categoria['titulo'] ?? ''))), ['presupuesto y planes', 'precios'], true)) continue;
        foreach ((array)($categoria['items'] ?? []) as $i => $texto) {
            $texto = (string)$texto;
            $corte = mb_strpos($texto, WABOT_RR_BLOQUE_PLANES);
            foreach (WABOT_RR_BLOQUES_PLANES_ANTERIORES as $anterior) {
                if ($corte === false) $corte = mb_strpos($texto, $anterior);
            }
            if ($corte === false) continue;
            $bloque = mb_substr($texto, $corte);
            // Las dos líneas del bloque, como las escribió el bot en cualquier
            // versión: con viñeta hasta el 21-sep y numeradas desde entonces.
            if (!preg_match('/(?:•|\d[.)])\s*Plan anual:/u', $bloque)
                || !preg_match('/(?:•|\d[.)])\s*Plan mensual:/u', $bloque)) continue;
            $intro = rtrim(mb_substr($texto, 0, $corte));
            $tipo = wabot_respuestas_rapidas_tipo_de($intro, $bloque);
            $nuevo = (string)($porTipo[$tipo] ?? '');
            $corteNuevo = $nuevo === '' ? false : mb_strpos($nuevo, WABOT_RR_BLOQUE_PLANES);
            if ($corteNuevo === false) continue;
            $categoria['items'][$i] = ($intro === '' || in_array($intro, $viejas[$tipo] ?? [], true))
                ? $nuevo
                : $intro . "\n\n" . mb_substr($nuevo, $corteNuevo);
        }
    }
    unset($categoria);
    return $categorias;
}

/**
 * Respuestas escritas a mano que quedaron con el modelo viejo: la suscripción
 * de $25.000, el pago único como una de las dos opciones y el código a los dos
 * años. Se cambian una sola vez y por texto exacto, así lo que Pablo reescriba
 * después no se vuelve a pisar.
 */
function wabot_respuestas_rapidas_textos_21sep($categorias) {
    require_once __DIR__ . '/textos.php';
    $tipos = (array)(wabot_textos_default()['tipos'] ?? []);
    $monto = static fn($tipo, $clave) => (string)($tipos[$tipo][$clave] ?? '');
    $reemplazos = [
        'En el sitio profesional los cambios los hacemos nosotros. Si querés cambiar vos los textos y las imágenes, le sumamos un panel de administración y el plan mensual pasa a $25.000.'
            => WABOT_RR_CAMBIOS_PLAN,
        'Luego de los 2 años, si deseas continuar con otra persona, te entregamos el código de la página'
            => 'El código de la web pasa a ser tuyo según el plan: con el pago único, cuando abonás el total; con el plan anual, con el tercer pago (a los 2 años de contratar); con el plan mensual, a los 18 meses. Hasta ese momento el código es nuestro.',
        'La suscripción no tiene una duración fija. Es mensual y se mantiene activa mientras quieras seguir usando el servicio. Abonás $25.000 por mes e incluye la web, hosting, dominio, mantenimiento y soporte'
            => 'El plan mensual no tiene permanencia: se mantiene activo mientras quieras seguir usando el servicio. Son '
                . $monto('landing', 'mensualidad') . ' por mes el sitio profesional y ' . $monto('ecommerce', 'mensualidad')
                . ' la tienda, los cursos o la inmobiliaria, e incluye la web, hosting, dominio, mantenimiento y soporte.',
        "Si elegís el pago único, se abona una seña para comenzar y el resto cuando la web está lista para publicarse. Si elegís la suscripción, se abona la primera cuota mensual para iniciar.\nDespués te paso un formulario cortito donde cargás el nombre del negocio, todos los datos, productos y la información de la tienda, elegis el modelo de web que te gustaría y con eso empezamos a armarla."
            => "Si elegís el plan anual, se abona una seña para comenzar y el resto cuando la web está lista para publicarse. Si elegís el plan mensual, se abona la primera mensualidad para iniciar.\nDespués te paso un formulario cortito donde cargás el nombre del negocio, todos los datos, productos y la información de la tienda, elegís el modelo de web que te gustaría y con eso empezamos a armarla.",
        'Perfecto. Para arrancar primero decime cuál de las dos opciones preferís: pago único de $290.000 o suscripción de $25.000 por mes.'
            => 'Perfecto. Para arrancar primero decime qué plan preferís: el anual o el mensual.',
    ];
    foreach ($categorias as &$categoria) {
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $texto = (string)$texto;
            $items[] = $reemplazos[$texto] ?? $texto;
        }
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

/**
 * El botón único de Pagos ("Te mando el link... EDITAR LINK", Pablo lo
 * completaba a mano en cada conversación) se separa en dos, uno por cada
 * plan mensual base, ya con el link real de la página de suscripción
 * correspondiente. Solo reemplaza el texto exacto de fábrica (incluida la
 * variante "suscripción mensual" de antes del 19-sep, que ya llega
 * normalizada por wabot_respuestas_rapidas_planes_19sep); lo que Pablo haya
 * editado a mano no se toca.
 */
function wabot_respuestas_rapidas_links_mensuales_25sep($categorias) {
    $viejo = 'Te mando el link de Mercado Pago para activar el plan mensual. Una vez realizado el pago queda activo el servicio: EDITAR LINK';
    $nuevos = [
        'Te mando el link de Mercado Pago para activar el plan mensual del sitio profesional ($20.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual20',
        'Te mando el link de Mercado Pago para activar el plan mensual de la tienda, los cursos o la inmobiliaria ($30.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual30',
    ];
    foreach ($categorias as &$categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'pagos') continue;
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            if ((string)$texto === $viejo) {
                array_push($items, ...$nuevos);
            } else {
                $items[] = $texto;
            }
        }
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

/**
 * Test de precios (26-sep): tienda/cursos/inmobiliaria pasa de $30.000 a
 * $40.000 por mes, con una página de suscripción nueva. Reemplaza por texto
 * exacto, igual que wabot_respuestas_rapidas_links_mensuales_25sep; lo que
 * Pablo haya editado a mano no se toca.
 */
function wabot_respuestas_rapidas_plan_otros_40k_26sep($categorias) {
    $viejo = 'Te mando el link de Mercado Pago para activar el plan mensual de la tienda, los cursos o la inmobiliaria ($30.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual30';
    $nuevo = 'Te mando el link de Mercado Pago para activar el plan mensual de la tienda, los cursos o la inmobiliaria ($40.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual40';
    foreach ($categorias as &$categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'pagos') continue;
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $items[] = (string)$texto === $viejo ? $nuevo : $texto;
        }
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

/**
 * Test de precios (26-sep): el sitio profesional pasa de $20.000 a $30.000
 * por mes, reutilizando la página y el link de Mercado Pago que hasta ahora
 * eran de tienda/cursos/inmobiliaria (ese grupo se mudó a mensual40). Mismo
 * criterio que las otras migraciones de esta familia: texto exacto, lo que
 * Pablo haya editado a mano no se toca.
 */
function wabot_respuestas_rapidas_plan_landing_30k_26sep($categorias) {
    $viejo = 'Te mando el link de Mercado Pago para activar el plan mensual del sitio profesional ($20.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual20';
    $nuevo = 'Te mando el link de Mercado Pago para activar el plan mensual del sitio profesional ($30.000 por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/mensual30';
    foreach ($categorias as &$categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'pagos') continue;
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $items[] = (string)$texto === $viejo ? $nuevo : $texto;
        }
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

/**
 * Los precios del 26-sep a la noche (Pablo): el plan mensual baja a $25.000 el
 * sitio profesional y $35.000 el resto, con los planes de Mercado Pago que ya
 * existían (páginas pago/mensual25 y pago/mensual35); el plan con cambios deja
 * de existir, y los montos escritos a mano pasan a marcadores. Por texto
 * exacto, como las otras migraciones de esta familia: lo que Pablo haya
 * reescrito no se toca. Va después de las del test de precios, que dejan los
 * links en $30.000 y $40.000.
 */
function wabot_respuestas_rapidas_precios_26sep_noche($categorias) {
    require_once __DIR__ . '/textos.php';
    $tipos = (array)(wabot_textos_default()['tipos'] ?? []);
    $monto = static fn($tipo, $clave) => (string)($tipos[$tipo][$clave] ?? '');
    $link = static fn($que, $precio, $pagina) => 'Te mando el link de Mercado Pago para activar el plan mensual ' . $que . ' (' . $precio
        . ' por mes). Una vez realizado el pago queda activo el servicio: gokywebs.com/pago/' . $pagina;
    $sitio = 'del sitio profesional';
    $tienda = 'de la tienda, los cursos o la inmobiliaria';
    // El texto del 21-sep se guardó con los montos del día en que migró.
    $sinPermanencia = static fn($sitioMes, $tiendaMes) => 'El plan mensual no tiene permanencia: se mantiene activo mientras quieras seguir usando el servicio. Son '
        . $sitioMes . ' por mes el sitio profesional y ' . $tiendaMes . ' la tienda, los cursos o la inmobiliaria, e incluye la web, hosting, dominio, mantenimiento y soporte.';
    $hoy = $sinPermanencia($monto('landing', 'mensualidad'), $monto('ecommerce', 'mensualidad'));
    $reemplazos = [
        $link($sitio, '$30.000', 'mensual30') => $link($sitio, '$25.000', 'mensual25'),
        $link($tienda, '$40.000', 'mensual40') => $link($tienda, '$35.000', 'mensual35'),
        'Los dos planes incluyen un cambio por mes en la web. Si vas a necesitar cambios más seguido, está el plan mensual con cambios: $25.000 el sitio profesional y $35.000 la tienda, los cursos o la inmobiliaria.'
            => WABOT_RR_CAMBIOS_PLAN,
        'Con el plan anual arrancás con una seña de $40.000 (sitio profesional) o $60.000 (tienda, cursos o inmobiliaria) y el resto se paga al entregar la web. Después se renueva una vez por año, contado desde la seña, sin suscripción.'
            => WABOT_RR_ANUAL_SENA,
        'Con el pago único, la web queda abonada en su totalidad. Son $200.000 el sitio profesional, $300.000 la tienda, $290.000 los cursos y $260.000 la inmobiliaria. No incluye mantenimiento ni renovaciones.'
            => WABOT_RR_PAGO_UNICO,
    ];
    foreach ([['$20.000', '$30.000'], ['$30.000', '$40.000'], ['$25.000', '$35.000']] as [$sitioMes, $tiendaMes]) {
        $viejo = $sinPermanencia($sitioMes, $tiendaMes);
        if ($viejo !== $hoy) $reemplazos[$viejo] = $hoy;
    }
    foreach ($categorias as &$categoria) {
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $texto = (string)$texto;
            $items[] = $reemplazos[$texto] ?? $texto;
        }
        $categoria['items'] = array_values(array_unique($items));
    }
    unset($categoria);
    return $categorias;
}

/**
 * Las respuestas que Pablo escribe a mano después del precio y la oferta de la
 * muestra gratis, sacadas de sus chats reales del 14 al 26-sep (122 charlas,
 * unos 360 mensajes suyos) y unificadas: las que decían lo mismo quedaron en
 * una sola, con su forma de decirlo y sin los errores de tipeo. Lo muy
 * puntual de una charla (nombres de dominio, el kiosco, un "dale") no entró.
 *
 * Los montos van como marcadores —{precio}, {mensualidad}, {sena}, {saldo},
 * {precio_unico}, {mantenimiento_mes}, {carga_producto}— y se completan al
 * abrir cada charla (wabot_respuestas_rapidas_montos). Los datos para la seña
 * no están acá: se mudan los que Pablo ya tenía cargados (con su alias y su
 * CVU), ver wabot_respuestas_rapidas_chats_26sep().
 */
function wabot_respuestas_rapidas_chats_26sep_categorias() {
    return [
        ['ico' => '🖼️', 'titulo' => 'Muestra gratis', 'items' => [
            'La muestra es sin cargo y sin compromiso: es para que veas cómo quedaría tu web antes de decidir. No tenés que abonar nada, solo completar el formulario.',
            'Una vez que completes el formulario, en menos de 24 hs tenés la muestra lista.',
            '¡Perfecto, ya me llegó! Hoy a la tarde te mando la muestra por acá.',
            '¡Perfecto, ya me llegó! Mañana te mando la muestra por acá.',
            'Mejor que un video: la muestra gratis es tu propia página, todavía sin terminar, para que veas cómo quedaría. Y si querés ver webs ya terminadas y funcionando, están en gokywebs.com/portfolio',
            'En la parte de arriba de la muestra podés cambiar entre el modelo 1 y el modelo 2, para que elijas el que más te guste.',
            '¡Buenísimo! Avisame cuál de los dos modelos te gustó más.',
            '¡Buenísimo, avanzamos con ese modelo! ¿Qué cambios te gustaría hacerle? Pasame todo lo que quieras modificar: textos, fotos, colores o secciones.',
            'Es una primera muestra: los textos, las fotos, los colores y las secciones se ajustan a tu negocio, y se le puede agregar lo que quieras. La idea es ir puliéndola juntos hasta que quede como te guste.',
            'Es una primera muestra del diseño, por eso todavía no tiene la compra funcionando. Cuando arrancamos hacemos el desarrollo completo: carrito, cobros con Mercado Pago, panel administrativo y la publicación en tu dominio.',
            'De tu rubro exacto todavía no tenemos una web publicada, pero te recomiendo mirar las de otros rubros en gokywebs.com/portfolio: lo importante es que veas el diseño, cómo se muestran los productos y la experiencia de compra. La muestra igual te la armamos adaptada a tu negocio y a tu marca.',
        ]],
        ['ico' => '💬', 'titulo' => 'Dudas de planes', 'items' => [
            'No, son alternativas: elegís una sola de las tres modalidades, no se suman. En el plan anual y en el mensual ya está incluido el mantenimiento. En el pago único la web queda abonada por completo, pero el mantenimiento y las renovaciones no están incluidos.',
            "La web es la misma en las tres modalidades: mismo diseño, mismas funciones y el mismo panel. Lo que cambia es la forma de pago y el mantenimiento:\n\n• Plan mensual: {mensualidad} por mes, con suscripción de Mercado Pago. Incluye el mantenimiento y no tiene permanencia.\n• Plan anual: {precio} por año, con el mantenimiento incluido.\n• Pago único: {precio_unico} una sola vez. La web queda paga en su totalidad, pero el mantenimiento no está incluido: después del primer año, el hosting y el dominio se renuevan aparte.",
            'Por lo que me contás, te recomendaría el plan anual: tenés la web completa con el mantenimiento incluido y, en el año, termina siendo más económico que pagar mes a mes. El mensual te conviene si preferís arrancar con una inversión más baja, y el pago único si querés pagar la web completa de una vez y después manejar el mantenimiento y las renovaciones aparte.',
            'Sí, las tres modalidades incluyen el armado completo de la web; lo único que cambia es cómo la pagás. Eso lo elegís vos.',
            'Correcto, no hay que abonar nada más: el plan incluye todo lo que figura en la lista. No solo armamos la web, también están incluidos el mantenimiento, el soporte y la renovación del hosting y el dominio.',
            'El mantenimiento es todo lo técnico para que la web siga funcionando bien: la renovación del hosting y el dominio, las actualizaciones de SDK y plugins, el arreglo de errores, el soporte técnico y las copias de seguridad. No es cargar productos ni administrar la página: eso lo manejás vos desde tu panel.',
            'Es en pesos. El plan mensual es de {mensualidad} por mes; el anual es de {precio} y se paga una vez por año, no por mes.',
            'El plan mensual no tiene permanencia ni una duración fija: es mes a mes y la web se mantiene activa mientras quieras seguir con el servicio. Incluye la web, el hosting, el dominio, el mantenimiento y el soporte.',
            'El valor del plan se actualiza una vez por año, según la inflación.',
            'El plan mensual no funciona como cuotas de la web sino como un servicio mes a mes, por eso los meses abonados no se descuentan del pago único. Si en algún momento preferís pasarte al pago único, podés hacerlo, y desde ahí dejás de pagar el plan mensual.',
            'Le decimos sitio profesional a una web para mostrar tus servicios o productos y recibir consultas por WhatsApp, sin venta online. Si querés que los clientes armen el carrito y paguen desde la web, lo que corresponde es la tienda online.',
            'Veo que te pasaron el valor de un sitio profesional. ¿Vos buscás vender a través de la web, que el cliente arme el carrito y pague ahí mismo? Si es así, te corresponde la tienda online y te paso ese valor.',
            'Te consulto, ¿qué modalidad preferís: el plan mensual, el anual o el pago único? Así te paso los datos para arrancar.',
        ]],
        ['ico' => '🚀', 'titulo' => 'Arranque y pagos', 'items' => [
            'Para el plan mensual nos manejamos con una suscripción de Mercado Pago, así ninguno de los dos tiene que estar pendiente del pago: el cobro se hace solo cada mes y la podés dar de baja cuando quieras desde el mismo Mercado Pago. Con el primer pago avanzamos con los cambios, definimos juntos el dominio y en menos de 7 días la web queda terminada.',
            '¡Buenísimo! Para avanzar con el plan anual trabajamos con una seña de {sena}: con ese pago empezamos con los cambios y el desarrollo de la web. Cuando esté terminada y lista para publicar, se abona el saldo de {saldo}.',
            // Acá entran los datos para la seña que Pablo ya tenía cargados.
            'Con el pago único también arrancamos con una seña de {sena}, para empezar a trabajar y dejar la web completamente terminada y funcionando. El resto se abona cuando la página está lista, con todos los cambios acordados hechos y antes de publicarla. En total son {precio_unico}, y se puede pagar en cuotas con intereses.',
            "Te cuento cómo se paga cada modalidad:\n\n• Plan mensual: con suscripción de Mercado Pago. Se abona al comenzar: con el primer pago arrancamos y en menos de 7 días la web queda funcionando.\n• Plan anual: arrancamos con una seña de {sena} y el saldo se abona cuando la web está terminada, antes de publicarla. Después se renueva una vez por año.\n• Pago único: también con una seña para arrancar y el resto al terminar la web. Se puede pagar en cuotas con intereses.\n\nEl plan anual y el pago único se pueden abonar por transferencia o con tarjeta de crédito.",
            'Perfecto, anoté todos los cambios que me pasaste 👍 Antes de avanzar con las modificaciones, confirmame qué modalidad elegiste: el plan mensual, el anual o el pago único. Así te paso los datos para continuar y empezamos con todos los ajustes.',
            'Perfecto, entendí los cambios, se pueden hacer sin problema. Como elegiste el plan mensual, para avanzar primero se abona el primer mes: una vez acreditado, hacemos todos los cambios y seguimos trabajando sobre la propuesta hasta dejarla terminada.',
            'Una vez que arrancamos, en menos de 7 días la web queda terminada y funcionando, y desde ahí ya podés usar tu panel para cargar y cambiar lo que quieras.',
            'No te preocupes: no hay ninguna suscripción activa ni se te va a hacer ningún cobro. El link de Mercado Pago te lo mandé solo para que lo tengas si querés avanzar; la suscripción recién se activa cuando entrás al link y hacés el primer pago.',
            'La suscripción la cancelás cuando quieras desde Mercado Pago, en la sección Suscripciones. No hay permanencia.',
            '¡Genial, ya me llegó el pago! Te escribo desde mi otro número, 1125068578, que es el que uso con los clientes: por ahí me pasás el logo, las imágenes y todo lo que quieras cambiar, y seguimos avanzando.',
            'Para hacerte la factura, ¿me pasás el nombre o la razón social, el CUIT o CUIL y la condición frente al IVA? Facturamos con Factura C.',
        ]],
        ['ico' => '🛒', 'titulo' => 'Tienda y panel', 'items' => [
            'Sí, nosotros nos encargamos de toda la parte técnica: que la web funcione bien, esté actualizada, segura y sin errores. La gestión del negocio (cargar o modificar productos, precios, fotos y stock) la manejás vos desde tu panel, cuando quieras y sin costo extra. Igual, si necesitás ayuda con algo, te damos soporte.',
            'El panel es el mismo en las tres modalidades: desde ahí manejás productos, precios, fotos, stock y pedidos. Es bastante intuitivo, y cuando la web esté terminada podemos hacer una videollamada para verlo juntos.',
            'Podés tener todos los productos que quieras, no hay límite de productos ni de fotos. Nosotros cargamos los primeros 10 para dejar la tienda configurada, probar que todo funcione y publicarla; el resto lo cargás vos desde el panel cuando quieras. Si preferís que carguemos el catálogo completo nosotros, son {carga_producto} por producto.',
            'Sí, tus clientes hacen toda la compra desde la página: eligen los productos, los agregan al carrito, completan sus datos y pagan online con Mercado Pago. Una vez hecho el pago, te queda registrado el pedido para que lo prepares y lo envíes.',
            'El stock se descuenta solo con cada compra. Cuando te entra mercadería nueva, lo actualizás desde el panel.',
            "La tienda online incluye:\n\n• Catálogo con precios y stock\n• Carrito de compras y compra directa\n• Cobros con Mercado Pago\n• Gestión de pedidos\n• Control de stock\n• Envíos y retiro en el local\n• Categorías, buscador y filtros\n• Promociones y productos destacados\n• WhatsApp, ubicación, horarios y mapa\n• Diseño adaptado a la identidad de tu negocio\n• Panel para administrar todo vos",
            'Los cobros de la web los integramos con Mercado Pago. Si usás otra billetera, por ejemplo PayPal para cobrar en dólares, también la podemos integrar.',
            'Sí, sumamos WhatsApp a la web: un botón de contacto general y también la opción de consultar por cada producto.',
            'Los envíos se pueden calcular de dos maneras: conectando tu cuenta de Correo Argentino o Andreani, que calcula el costo según el código postal de origen y de destino, el peso y las medidas del paquete; o fijando vos los precios por zona o provincia desde el panel. También se puede ofrecer retiro en el local. El despacho de los paquetes lo hacés vos.',
            'Para arrancar te recomiendo fijar un precio de envío por zona, por ejemplo uno para tu ciudad y otro para el resto del país. Antes de definirlos, fijate en Correo Argentino o Andreani cuánto sale en promedio un envío como los tuyos.',
            'Los envíos internacionales los gestionás vos con la empresa de correo o logística que elijas. En la web mostramos las opciones, los costos y las condiciones de envío, y si trabajás con una empresa que tenga integración (como DHL o FedEx), vemos de conectarla.',
        ]],
        ['ico' => '🌐', 'titulo' => 'Dominio y hosting', 'items' => [
            'El dominio es la dirección de tu web, por ejemplo www.tumarca.com.ar: es lo que compartís con tus clientes y lo que aparece en Google. Está incluido en el plan y el nombre lo elegís vos.',
            'El dominio lo definimos juntos: pasame 2 o 3 nombres que te gusten y me fijo cuáles están disponibles, porque son únicos y puede que alguno ya esté registrado.',
            'Revisé esas opciones y ya están registradas. Te paso alternativas que sí están disponibles:',
            '¡Perfecto, vamos con ese dominio! Para comenzar solo falta el primer pago (la seña o la primera mensualidad, según la modalidad que elegiste). Una vez acreditado, registramos el dominio y arrancamos con los cambios y el armado de la web. En menos de 7 días ya estaría terminada.',
            'Si ya tenés un dominio, usamos ese, no hay problema: lo conectamos a la web nueva.',
            'El plan incluye un dominio .com.ar. Si preferís un .com, tiene un adicional de $15.000 y se renueva cada año con un adicional de $40.000.',
            'Sí, el dominio puede quedar a tu nombre: lo podés registrar vos, o lo registramos nosotros y cuando la web esté terminada te pasamos la titularidad. Para transferir un .com.ar tenés que tener el alta en TAD (Trámites a Distancia) de ARCA, y la transferencia tiene un costo de $8.500.',
            'Con el pago único, el código y el dominio de la web quedan a tu nombre, y el primer año de hosting y dominio está incluido. Después se renuevan una vez por año (hoy ronda los $60.000 anuales), o contratás el mantenimiento por {mantenimiento_mes}, que ya incluye esa renovación. Si no contratás el mantenimiento y surge algún error o un cambio, se cotiza ese trabajo aparte.',
            'Si preferís el hosting a tu nombre, te mando una invitación por mail: te creás la cuenta en Hostinger, contratás el plan y yo quedo con acceso para subir la web. En ese caso, el total de la web se abona cuando esté lista, antes de subirla al servidor.',
            'Trabajamos con desarrollo propio (no WordPress ni WooCommerce) y hosting en Hostinger, con copias de seguridad automáticas. La web no depende de licencias ni de plugins pagos, así que no hay servicios con costo aparte.',
            'Sí, podemos pasar los textos y las imágenes de tu web actual a la nueva, que armamos de cero con un diseño más moderno, y mantener el mismo dominio. ¿Sabés dónde está subida hoy (qué hosting usan)?',
        ]],
        ['ico' => '📣', 'titulo' => 'Redes y Google', 'items' => [
            'Sí, la web queda vinculada con tu WhatsApp y tus redes (Instagram, Facebook, YouTube), y el link lo podés compartir en todas para que tus clientes entren directo. Lo que no está incluido es la publicidad: nosotros hacemos y mantenemos la web, y las campañas en Instagram, Facebook o Google se manejan aparte, con Meta Ads, Google Ads o la persona que maneje tu publicidad.',
            'Te comento que nosotros no manejamos redes sociales: hacemos la página web, para que tengas todo lo que ofrecés en un solo lugar, bien presentado, y los clientes puedan ver el detalle y escribirte por WhatsApp.',
            'Para vender más, lo que suma es la publicidad. La tienda online te ayuda a vender de forma automática: no tenés que pasarle el catálogo y los precios a cada cliente ni cobrarle a mano; arman el carrito, pagan, y vos te enterás cuando te entra la plata.',
            'Sí, la web aparece en Google: sale preparada con lo básico de SEO y la damos de alta en Google Search Console. Los primeros puestos no se pueden garantizar: se ganan con el tiempo, a medida que la web suma visitas, o pagando publicidad en Google.',
        ]],
        ['ico' => '⏳', 'titulo' => 'Sin apuro', 'items' => [
            'Claro, te entiendo. Igual te cuento que con el plan mensual son {mensualidad} por mes: no necesitás abonar el valor total de la web de una vez, y mientras mantengas el plan tenés la web activa con el mantenimiento y el soporte incluidos.',
            'Dale, no hay drama, lo dejamos para cuando puedas. Si te sirve, también podemos arrancar con el plan mensual.',
            'Dale, no hay apuro. Cualquier duda que te vaya surgiendo, escribime por acá, y avisame cuando estés para arrancar.',
            'Si todavía no tenés las fotos o los textos, no hay problema: podemos ir avanzando con la web mientras tanto y los sumás cuando los tengas.',
            'Hola, ¿cómo estás? ¿Pudiste ver la muestra al final? Contame cuál de los dos modelos te gustó más.',
            'Hola, ¿cómo estás? ¿Pudiste revisar el link para activar el plan mensual? Con el primer pago arrancamos con los cambios.',
            'Hola, ¿cómo estás? Te consulto si seguís con ganas de avanzar con el plan anual. Apenas se acredite la seña arrancamos con los cambios y el desarrollo de la web.',
        ]],
        ['ico' => '❓', 'titulo' => 'Otras consultas', 'items' => [
            'No usamos Tiendanube: hacemos la web a medida, de principio a fin, con carrito, cobros con Mercado Pago y tu propio panel para manejar todo. Las funciones son parecidas a las de Tiendanube, pero la web te la armamos nosotros.',
            'Podemos armar la web para que muestre tus productos de Mercado Libre, pero la compra se terminaría en Mercado Libre. Otra opción es que, en lugar de llevar a Mercado Libre, cada producto lleve a tu WhatsApp para que te consulten directo.',
            'Para una app o un sistema a medida el presupuesto es personalizado. Contame qué necesitás que haga (por ejemplo, reservar turnos, registrar clientes o llevar el stock) y lo vemos; si preferís, lo charlamos por videollamada.',
            'Dale, podemos hacer una videollamada por Meet o Zoom. Me queda cómodo al mediodía o después de las 18 hs. ¿Qué día y horario te sirve? Pasame tu mail así te mando la invitación.',
            'Este número no acepta llamadas. Te escribo desde el 1125068578 y coordinamos un horario.',
            'Somos de Tigre, Buenos Aires. Trabajamos todo online, así que no importa desde dónde estés.',
            'Perdón, hasta recién te contestaba el bot automático. Ahora te escribo yo, Pablo.',
        ]],
    ];
}

/** Los datos para la seña que Pablo cargó a mano (alias y CVU): van tal cual. */
function wabot_respuestas_rapidas_es_datos_sena($texto) {
    $t = mb_strtolower((string)$texto);
    if (mb_strpos($t, 'datos para la seña') !== false) return true;
    return mb_strpos($t, 'seña') !== false
        && (mb_strpos($t, 'alias') !== false || mb_strpos($t, 'cvu') !== false || mb_strpos($t, 'cbu') !== false);
}

/** Uno de los bloques de precio que genera el bot (con el arranque de hoy o uno anterior). */
function wabot_respuestas_rapidas_es_bloque_precio($texto) {
    foreach (array_merge([WABOT_RR_BLOQUE_PLANES], WABOT_RR_BLOQUES_PLANES_ANTERIORES) as $arranque) {
        if (mb_strpos((string)$texto, $arranque) !== false) return true;
    }
    return false;
}

/**
 * El panel ordenado con las respuestas de los chats (Pablo, 26-sep: "las
 * respuestas rápidas que están ahora escondelas, excepto las de los precios").
 * Una sola vez:
 * - las categorías de antes quedan ocultas, no borradas: siguen en la pestaña
 *   Respuestas y se vuelven a mostrar con un tilde;
 * - los bloques de precio pasan a "Precios", visible, donde precios_al_dia los
 *   sigue rearmando con los montos de textos.php;
 * - los datos para la seña (su alias y su CVU) se mudan tal cual a "Arranque
 *   y pagos";
 * - se suman las categorías nuevas, con los bloques de precio en segundo lugar.
 * Si el panel ya tiene alguna categoría oculta o alguna de las nuevas, se
 * considera ordenado y no se toca (además de la marca en data/migrated/ que
 * pone el load(): lo que Pablo borre o vuelva a mostrar después no se pisa).
 */
function wabot_respuestas_rapidas_chats_26sep($categorias) {
    $nuevas = wabot_respuestas_rapidas_chats_26sep_categorias();
    $titulosNuevos = array_merge(['precios'], array_map(static fn($cat) => mb_strtolower($cat['titulo']), $nuevas));
    foreach ($categorias as $categoria) {
        if (!empty($categoria['oculta'])
            || in_array(mb_strtolower(trim((string)($categoria['titulo'] ?? ''))), $titulosNuevos, true)) return $categorias;
    }

    $bloques = [];
    $sena = '';
    $ocultas = [];
    foreach ($categorias as $categoria) {
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            $texto = (string)$texto;
            if (wabot_respuestas_rapidas_es_bloque_precio($texto)) { $bloques[] = $texto; continue; }
            if ($sena === '' && wabot_respuestas_rapidas_es_datos_sena($texto)) { $sena = $texto; continue; }
            $items[] = $texto;
        }
        if (!$items) continue;
        $categoria['items'] = $items;
        $categoria['oculta'] = true;
        $ocultas[] = $categoria;
    }
    if ($sena === '') $sena = "Te paso los datos para la seña, en cuanto se acredite arrancamos:\n\nEDITAR DATOS DE PAGO";

    $visibles = [];
    foreach ($nuevas as $categoria) {
        // Los datos para la seña, justo debajo de la explicación del plan anual.
        if ($categoria['titulo'] === 'Arranque y pagos') array_splice($categoria['items'], 2, 0, [$sena]);
        $visibles[] = $categoria;
        if ($categoria['titulo'] === 'Muestra gratis' && $bloques) {
            $visibles[] = ['ico' => '💰', 'titulo' => 'Precios', 'items' => array_values(array_unique($bloques))];
        }
    }
    return array_merge($visibles, $ocultas);
}

/**
 * "$30.000 (sitio profesional) o $40.000 (tienda, cursos o inmobiliaria)": el
 * monto de lista de cada grupo de tipos, para una charla que todavía no tiene
 * tipo. $campo es un campo de `tipos` (precio, mensualidad, sena…) o 'saldo'.
 */
function wabot_respuestas_rapidas_monto_por_tipo($cfg, $campo) {
    $nombres = ['landing' => 'sitio profesional', 'ecommerce' => 'tienda', 'elearning' => 'cursos', 'inmobiliaria' => 'inmobiliaria'];
    $porMonto = [];
    foreach ($nombres as $tipo => $nombre) {
        $t = (array)($cfg['tipos'][$tipo] ?? []);
        if ($campo === 'saldo') {
            $precio = wabot_monto_a_numero($t['precio'] ?? '');
            $sena = wabot_monto_a_numero($t['sena'] ?? '');
            $monto = ($precio > 0 && $sena > 0) ? wabot_moneda(max(0, $precio - $sena)) : '';
        } else {
            $monto = trim((string)($t[$campo] ?? ''));
        }
        if ($monto === '' || wabot_monto_a_numero($monto) <= 0) continue;
        $porMonto[$monto][] = $nombre;
    }
    if (count($porMonto) <= 1) return (string)(array_key_first($porMonto) ?? '');
    uksort($porMonto, static fn($a, $b) => wabot_monto_a_numero($a) <=> wabot_monto_a_numero($b));
    $partes = [];
    foreach ($porMonto as $monto => $grupo) $partes[] = $monto . ' (' . wabot_lista_o($grupo) . ')';
    return wabot_lista_o($partes);
}

/**
 * Completa los montos de una respuesta rápida para ESTA charla. Con tipo, los
 * de esa charla: el precio congelado si ya se le cotizó (wabot_precio_vigente:
 * a quien se le dijo $30.000 por mes antes del test de precios, le sigue
 * saliendo $30.000), la lista si no. Sin tipo, un monto por grupo de tipos.
 * Lo que no se puede completar queda como EDITAR IMPORTE, igual que en las
 * respuestas que se completan a mano.
 */
function wabot_respuestas_rapidas_montos($texto, $conv, $cfg) {
    $texto = (string)$texto;
    if (strpos($texto, '{') === false) return $texto;
    $tipos = (array)($cfg['tipos'] ?? []);
    $tipo = is_array($conv) ? (string)($conv['tipo'] ?? '') : '';
    $porMes = static fn($monto) => $monto !== '' ? $monto . ' por mes' : '';
    if ($tipo !== '' && isset($tipos[$tipo])) {
        $v = wabot_precio_vigente($conv, $cfg, $tipo);
        if (($v['modelo'] ?? '') === 'doble') {
            // Cotizada del 15 al 18-sep: su "precio" es el pago único de entonces, no un plan anual.
            $v['precio'] = trim((string)($tipos[$tipo]['precio'] ?? ''));
            $v['saldo'] = ($v['precio'] !== '' && $v['sena'] !== '')
                ? wabot_moneda(max(0, wabot_monto_a_numero($v['precio']) - wabot_monto_a_numero($v['sena']))) : '';
        }
        $montos = [
            '{precio}' => (string)$v['precio'], '{mensualidad}' => (string)$v['mensualidad'],
            '{sena}' => (string)$v['sena'], '{saldo}' => (string)$v['saldo'],
            // El pago único de ESTA charla: el congelado desde el 26-sep a la noche, o el de lista.
            '{precio_unico}' => wabot_precio_unico_vigente($v, $cfg),
            '{mantenimiento_mes}' => $porMes(trim((string)($v['mantenimiento'] ?? ''))),
        ];
    } else {
        $montos = [];
        foreach (['precio', 'mensualidad', 'sena', 'saldo', 'precio_unico'] as $campo) {
            $montos['{' . $campo . '}'] = wabot_respuestas_rapidas_monto_por_tipo($cfg, $campo);
        }
        $montos['{mantenimiento_mes}'] = $porMes(wabot_respuestas_rapidas_monto_por_tipo($cfg, 'mantenimiento'));
    }
    $montos['{carga_producto}'] = trim((string)($cfg['carga_producto'] ?? '')) ?: '$500';
    // Tarifas indicadas por Pablo el 3-oct, también para chats cotizados antes.
    foreach (wabot_rr_03oct_montos() as $tipoLista => $plan) {
        $montos['{' . $tipoLista . '_anual}'] = $plan['anual'];
        $montos['{' . $tipoLista . '_mensual}'] = $plan['mensual'];
        $montos['{' . $tipoLista . '_unico}'] = $plan['unico'];
    }
    // El anual de una charla a la que ya se le pasó precio queda como estaba (Pablo, 24-oct: el de la
    // tienda subió de $190.000 a $210.000, "a los que ya se les pasó precio que sigan con ese").
    if (isset($v) && ($v['modelo'] ?? '') !== 'doble' && !empty($conv['precio_cotizado']) && isset($montos['{' . $tipo . '_anual}'])
        && wabot_monto_a_numero($v['precio']) > 0) {
        $montos['{' . $tipo . '_anual}'] = (string)$v['precio'];
        // Lo mismo con el pago único (26-oct: el del sitio subió de $220.000 a $240.000).
        $unicoCharla = wabot_precio_unico_vigente($v, $cfg);
        if (wabot_monto_a_numero($unicoCharla) > 0 && !empty($conv['precio_unico_cotizado'])) $montos['{' . $tipo . '_unico}'] = $unicoCharla;
    }
    foreach (['mensual', 'anual', 'unico'] as $modalidad) {
        $montos['{link_' . $modalidad . '}'] = wabot_respuestas_rapidas_link_modalidad($modalidad, $tipo, $cfg, $conv);
    }
    foreach ($montos as $marcador => $monto) {
        if ($monto === '') $montos[$marcador] = 'EDITAR IMPORTE';
    }
    return strtr($texto, $montos);
}

/** Lo que va al costado del chat y al buscador /: sin las ocultas y con los montos de esa charla. */
function wabot_respuestas_rapidas_visibles($categorias, $conv, $cfg) {
    $salida = [];
    /* Prueba de precios (31-oct, ab-precios.php): arriba, el precio del grupo de
     * esta charla; y en A y B las guardadas que nombran el plan anual no se
     * muestran (ahí no se ofrece; en A2 sí). Lo guardado no se toca: sin la
     * prueba, todo vuelve. */
    $ab = function_exists('wabot_ab_rr_categoria') ? wabot_ab_rr_categoria($conv, $cfg) : null;
    $cot = is_array($conv) && function_exists('wabot_comercial_cotizacion') ? wabot_comercial_cotizacion($conv, $cfg) : null;
    $conjunto = $conv['comercial_dos_webs'] ?? null;
    $especial = $conjunto || wabot_presupuesto_especial(['comercial_cotizacion' => $cot], $cfg);
    if ($especial) {
        $nombre = $conjunto ? 'El presupuesto por las dos webs es ' : 'El presupuesto que te pasamos es ';
        $salida[] = ['ico' => '💰', 'titulo' => 'Presupuesto acordado', 'items' => [$nombre . wabot_comercial_cotizacion_resumen($conjunto ?: $cot) . '.']];
    } elseif ($ab) {
        $salida[] = $ab;
    }
    $sinAnual = $ab && is_array($conv) && wabot_ab_sin_anual($conv, $cfg);
    /* 4-nov: en una charla del A2 (todas las nuevas desde el 3-nov) el precio de arriba ya es el bloque
     * del bot con sus montos; los dos bloques guardados de "Respuestas" lo repetían (y con otro texto). */
    $sinBloques = $ab && is_array($conv) && wabot_ab_grupo($conv, $cfg) === 'a2';
    foreach ((array)$categorias as $categoria) {
        if (!empty($categoria['oculta'])) continue;
        if (($categoria['titulo'] ?? '') === 'Propiedad absoluta del código'
            && !wabot_rr_03oct_pidio_codigo($conv)) continue;
        $items = [];
        foreach ((array)($categoria['items'] ?? []) as $texto) {
            if ($especial && (wabot_rr_bloque_precio_grupo($texto) !== null
                || array_filter(wabot_comercial_montos_ofrecidos($texto))
                || preg_match('~\{(?:link_|precio|sena|saldo|mensualidad|(?:landing|ecommerce|elearning|inmobiliaria)_)|/pago/(?:mensual|unico|inicial|anual)\d|gokywebs\.com/(?:sitioweb|webcompleta|webpro)\b|mpago\.la/~iu', $texto))) continue;
            if ($sinAnual && wabot_ab_rr_menciona_anual($texto)) continue;
            if ($sinBloques && wabot_rr_bloque_precio_grupo($texto) !== null) continue;
            $items[] = wabot_respuestas_rapidas_montos($texto, $conv, $cfg);
        }
        if (!$items) continue;
        $salida[] = ['ico' => (string)($categoria['ico'] ?? '💬'), 'titulo' => (string)($categoria['titulo'] ?? ''), 'items' => $items];
    }
    return $salida;
}

/** El atajo de pago único aparece solo en un chat donde el cliente lo pidió explícitamente. */
function wabot_rr_03oct_pidio_codigo($conv) {
    foreach ((array)($conv['transcript'] ?? []) as $fila) {
        if (($fila['q'] ?? '') !== 'cliente') continue;
        $texto = (string)($fila['t'] ?? '');
        if (!preg_match('/c[oó]digo|source code|repositorio/iu', $texto)) continue;
        if (preg_match('/\bno (quiero|necesito|busco|pido)\b.{0,65}\b(propiedad|c[oó]digo)\b/iu', $texto)) continue;
        if (preg_match('/propiedad (absoluta|total)|100\s*%|completamente m[ií]o|ser dueñ[oa]|quede a mi nombre/iu', $texto)) return true;
    }
    return false;
}

/**
 * En Precios había cuatro bloques y tres eran idénticos ($30.000 / $220.000 de
 * tienda, cursos e inmobiliaria). Pablo, 4-oct: "dejá solo 1" de esos — quedan
 * el del sitio profesional y el de la tienda. Corre una sola vez (marca en
 * data/migrated/): si después él vuelve a cargar alguno, queda.
 */
function wabot_rr_precios_sin_repetir_04oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-precios-04oct';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        $items = (array)($categoria['items'] ?? []);
        $hayTienda = false;
        foreach ($items as $texto) if (strpos((string)$texto, '{ecommerce_mensual}') !== false) $hayTienda = true;
        if (!$hayTienda) continue;
        $quedan = array_values(array_filter($items, function ($texto) {
            return strpos((string)$texto, '{elearning_mensual}') === false && strpos((string)$texto, '{inmobiliaria_mensual}') === false;
        }));
        if (count($quedan) !== count($items)) { $categoria['items'] = $quedan; $cambio = true; }
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/**
 * Pablo, 16-oct: "las únicas respuestas rápidas que uso son las dos de los precios y" estas
 * cinco, "así que dejá solo un botón con estas respuestas". Queda una sola categoría visible
 * con sus textos tal cual (los dos bloques de precio salen de los que ya están, con sus
 * marcadores); las demás se OCULTAN, no se borran (siguen en la pestaña Respuestas). Corre una
 * sola vez (marca en data/migrated/): lo que él cambie después queda.
 */
const WABOT_RR_16OCT = [
    'Si te interesa, te preparamos una demo gratis para que veas cómo quedaría tu web antes de decidir. Querés que la armemos?',
    'Genial, recibido. Ahora te escribo desde otro numero ( 1125068578 ) , desde ahora seguimos el desarrollo por ese número',
    'Buenas, todos nuestros trabajos terminados y funcionando están en gokywebs.com/portfolio',
    'Que bueno que te haya gustado, cual de los dos modelos te gustó más?',
    "Te paso los datos para la seña, en cuanto se acredite arrancamos: \nAlias: gokywebs\nCVU: 0000003100053462800156\nNombre: Pablo Travi",
];

function wabot_rr_solo_las_que_usa_16oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-solo-16oct';
    if (is_file($marca)) return $categorias;
    $precios = [];
    foreach (['{landing_mensual}', '{ecommerce_mensual}'] as $marcador) {
        foreach ($categorias as $categoria) {
            foreach ((array)($categoria['items'] ?? []) as $texto) {
                if (strpos((string)$texto, $marcador) !== false) { $precios[] = (string)$texto; continue 3; }
            }
        }
    }
    $nueva = ['ico' => '💬', 'titulo' => 'Respuestas', 'items' => array_values(array_unique(array_merge($precios, WABOT_RR_16OCT)))];
    $resto = [];
    foreach ($categorias as $categoria) {
        $categoria['oculta'] = true;
        $resto[] = $categoria;
    }
    $salida = array_merge([$nueva], $resto);
    $json = json_encode($salida, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    @file_put_contents($marca, date('c') . "\n");
    return $salida;
}

/**
 * Pablo, 17-oct: los botones "Plan $20.000 / $30.000 / Anual $140.000 / $190.000" (desde el 24-oct, $210.000) del
 * encabezado del chat pasaron a respuestas rápidas, y editables. Se agrega una vez (marca en
 * data/migrated/) la categoría "Planes" al principio con los mismos textos; después lo que
 * él edite o borre desde la pestaña Respuestas queda como lo dejó.
 */
const WABOT_RR_PLANES_17OCT = [
    'Te dejo el link de Mercado Pago para activar el plan mensual de la web. En ese enlace podés ver todos los detalles del servicio. Una vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: gokywebs.com/pago/mensual20000',
    'Te dejo el link de Mercado Pago para activar el plan mensual de la web. En ese enlace podés ver todos los detalles del servicio. Una vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: gokywebs.com/pago/mensual30000',
    'Te paso el plan anual del sitio profesional, con todas las condiciones y los datos para la transferencia. Para arrancar con todas las modificaciones son $60.000 y el resto ($80.000) se paga al finalizar la web, que demora menos de 7 días: gokywebs.com/pago/anual140',
    'Te paso el plan anual con todas las condiciones y los datos para la transferencia. Para arrancar con todas las modificaciones son $60.000 y el resto ($150.000) se paga al finalizar la web, que demora menos de 7 días: gokywebs.com/pago/anual210',
];

/* 24-oct (Pablo): el anual de la tienda, cursos e inmobiliaria sube de $190.000 a $210.000. El texto de
   fábrica de "Planes" pasa al nuevo una sola vez; si Pablo lo había editado, queda como lo dejó. La página
   de $190.000 (pago/anual190) sigue en línea para los que ya tenían ese precio. */
const WABOT_RR_ANUAL_24OCT = [
    'Te paso el plan anual con todas las condiciones y los datos para la transferencia. Para arrancar con todas las modificaciones son $60.000 y el resto ($130.000) se paga al finalizar la web, que demora menos de 7 días: gokywebs.com/pago/anual190'
        => WABOT_RR_PLANES_17OCT[3],
];

function wabot_rr_anual_24oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-anual-24oct';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            if (isset(WABOT_RR_ANUAL_24OCT[$texto])) { $texto = WABOT_RR_ANUAL_24OCT[$texto]; $cambio = true; }
        }
        unset($texto);
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 26-oct (Pablo): el precio va con el pago único primero y después la suscripción con los dos
   planes, en el bot y en las respuestas rápidas. Una sola vez (marca en data/migrated/): los dos
   bloques de precio "Podés elegir entre dos planes" con sus marcadores pasan al texto nuevo (con
   las mismas líneas de "incluyen" que tenía cada uno) y a "Planes" se suman los dos mensajes del
   pago único con su página, seña ($80.000 / $100.000) y resto. Lo que Pablo cambie después queda. */
const WABOT_RR_PAGO_UNICO_26OCT = [
    "Te paso el pago único del sitio profesional, con todas las condiciones y los datos para la transferencia. \n\nPara arrancar con todas las modificaciones son \$80.000 y el resto (\$160.000) se paga al finalizar la web, que demora menos de 7 días: https://gokywebs.com/pago/unico240",
    "Te paso el pago único con todas las condiciones y los datos para la transferencia. \n\nPara arrancar con todas las modificaciones son \$100.000 y el resto (\$230.000) se paga al finalizar la web, que demora menos de 7 días: https://gokywebs.com/pago/unico330",
];

/** "Podés elegir entre dos planes: 1) Plan anual: {landing_anual}…" → el bloque del 26-oct, o null si no es uno de esos. */
function wabot_rr_bloque_precio_26oct($texto) {
    $texto = (string)$texto;
    if (!str_starts_with($texto, 'Podés elegir entre dos planes:')) return null;
    if (!preg_match('/\{(landing|ecommerce|elearning|inmobiliaria)_anual\}/u', $texto, $m)) return null;
    $g = $m[1];
    $corte = mb_strpos($texto, 'Ambos incluyen todo:');
    if ($corte === false) return null;
    return "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n"
        . '1) Pago único: {' . $g . "_unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\n"
        . "Por suscripción, con dos opciones:\n"
        . '2) Plan anual: {' . $g . "_anual}\n"
        . '3) Plan mensual: {' . $g . "_mensual}\n\n"
        . 'Los dos planes incluyen todo:' . mb_substr($texto, $corte + mb_strlen('Ambos incluyen todo:'));
}

function wabot_rr_pago_unico_26oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-pago-unico-26oct';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            $nuevo = wabot_rr_bloque_precio_26oct($texto);
            if ($nuevo !== null) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
        if (($categoria['titulo'] ?? '') === 'Planes' && empty($categoria['oculta'])) {
            $faltan = array_diff(WABOT_RR_PAGO_UNICO_26OCT, $categoria['items']);
            if ($faltan) { $categoria['items'] = array_merge($categoria['items'], array_values($faltan)); $cambio = true; }
        }
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 26-oct noche (Pablo): "O por suscripción, con dos planes:" pasa a "Por suscripción, con dos
   opciones:", también en los bloques que la migración de arriba ya haya convertido. Una sola vez. */
function wabot_rr_dos_opciones_26oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-dos-opciones-26oct';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            $nuevo = str_replace("\nO por suscripción, con dos planes:\n", "\nPor suscripción, con dos opciones:\n", $texto);
            if ($nuevo !== $texto) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

function wabot_rr_planes_17oct(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-planes-17oct';
    if (is_file($marca)) return $categorias;
    $salida = array_merge([['ico' => '💳', 'titulo' => 'Planes', 'items' => WABOT_RR_PLANES_17OCT]], $categorias);
    $json = json_encode($salida, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    @file_put_contents($marca, date('c') . "\n");
    return $salida;
}

/** Migra solamente textos estándar; conserva las respuestas personalizadas. */
function wabot_respuestas_rapidas_precios_1oct($categorias) {
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            if (str_starts_with($texto, 'Te mando el link de Mercado Pago para activar el plan mensual ')) {
                // 2-oct: los planes de MP bajaron a $19.000 / $29.000 (mismos links); 3-oct: $20.000 / $30.000;
                // 5-oct: $22.000 / $32.000 (páginas mensual22000 y mensual32000); 6-oct: de nuevo $20.000 / $30.000.
                // Por la página, no por el monto: el sitio llegó a cobrar $30.000 en el test de precios.
                foreach (['/pago\/mensual(25|19900|19000|20000|22000)\b/u' => ['mensual20000', '$20.000'],
                        '/pago\/mensual(35|29900|29000|30000|32000)\b/u' => ['mensual30000', '$30.000']] as $viejas => [$pagina, $monto]) {
                    if (!preg_match($viejas, $texto)) continue;
                    $texto = preg_replace($viejas, 'pago/' . $pagina, $texto);
                    $texto = preg_replace_callback('/\(\$[\d.]+ por mes\)/u', static fn() => '(' . $monto . ' por mes)', $texto, 1);
                }
            }
            // 6-oct: el mensual sin permanencia que haya quedado con los montos del 5-oct.
            if (str_starts_with($texto, 'El plan mensual no tiene permanencia: se mantiene activo mientras quieras seguir usando el servicio. Son $22.000 por mes el sitio profesional y $32.000 la tienda,')) {
                $texto = str_replace(['Son $22.000 por mes', 'y $32.000 la tienda'], ['Son $20.000 por mes', 'y $30.000 la tienda'], $texto);
            }
            // 3-oct: el detalle de las modalidades ya no trae el pago único.
            if ($texto === WABOT_RR_DETALLE_MODALIDADES_ANTES) $texto = WABOT_RR_DETALLE_MODALIDADES;
        }
        unset($texto);
        $categoria['items'] = array_values(array_unique($categoria['items']));
    }
    unset($categoria);
    return $categorias;
}

/**
 * La página de pago/ de una modalidad ('mensual', 'anual', 'unico'): la del
 * tipo de la charla, o una por grupo de tipos si todavía no tiene tipo.
 */
function wabot_respuestas_rapidas_link_modalidad($modalidad, $tipo, $cfg, $conv = null) {
    $paginas = wabot_planes_paginas();
    // Con tipo, la página de su precio (la vieja si se le cotizó antes de un aumento: wabot_planes_paginas_de).
    if ($tipo !== '' && isset($paginas[$tipo]) && is_array($conv)) $paginas[$tipo] = wabot_planes_paginas_de($tipo, $conv, $cfg);
    // Con el código corto de la charla (el del formulario) la página de pago manda a MP la referencia
    // GKY-<código> y el bot ata el pago al chat solo (pagos.php, 1-nov). Sin código, el link de siempre.
    $sufijo = is_array($conv) && preg_match('/^[A-Z0-9]{1,12}$/', (string)($conv['codigo'] ?? '')) ? '?c=' . $conv['codigo'] : '';
    $link = static fn($t) => isset($paginas[$t][$modalidad]) ? 'gokywebs.com/pago/' . $paginas[$t][$modalidad]['pagina'] . $sufijo : '';
    if ($tipo !== '' && array_key_exists($tipo, $paginas)) return $link($tipo);
    $nombres = ['landing' => 'sitio profesional', 'ecommerce' => 'tienda', 'elearning' => 'cursos', 'inmobiliaria' => 'inmobiliaria'];
    $porLink = [];
    foreach ($nombres as $t => $nombre) {
        $l = $link($t);
        if ($l !== '') $porLink[$l][] = $nombre;
    }
    if (count($porLink) <= 1) return (string)(array_key_first($porLink) ?? '');
    $partes = [];
    foreach ($porLink as $l => $grupo) $partes[] = $l . ' (' . wabot_lista_o($grupo) . ')';
    return wabot_lista_o($partes);
}

/** Suma el detalle de las modalidades al final de "Precios", si no está en ninguna categoría. */
function wabot_respuestas_rapidas_detalle_2oct($categorias) {
    foreach ($categorias as $categoria) {
        if (in_array(WABOT_RR_DETALLE_MODALIDADES, (array)($categoria['items'] ?? []), true)) return $categorias;
    }
    foreach ($categorias as &$categoria) {
        if (mb_strtolower(trim((string)($categoria['titulo'] ?? ''))) !== 'precios') continue;
        $categoria['items'][] = WABOT_RR_DETALLE_MODALIDADES;
        break;
    }
    unset($categoria);
    return $categorias;
}

/* 2-nov (Pablo): todos los mensajes con link de pago arrancan igual, «Te paso el enlace donde
   están todos los detalles del servicio y los datos para el pago». En las guardadas se cambia
   una sola vez (marca en data/migrated/) solo el comienzo; el resto (montos, link, renglones
   que Pablo haya editado) queda como estaba. */
const WABOT_RR_ENLACE_PAGO = 'Te paso el enlace donde están todos los detalles del servicio y los datos para el pago';

/** El texto de un mensaje de pago con el comienzo del 2-nov; los demás, igual. */
function wabot_rr_enlace_pago_texto($texto) {
    $abre = WABOT_RR_ENLACE_PAGO . "\n\n";
    return (string)preg_replace([
        '/^Te dejo el link de Mercado Pago para activar el plan mensual de la web\.\s*En ese enlace podés ver todos los detalles del servicio\.\s*/u',
        '/^Te paso el (plan anual|pago único)( del sitio profesional)?,? con todas las condiciones y los datos para la transferencia\.\s*/u',
        '/^Te paso el detalle con todas las condiciones y los datos para la transferencia del pago inicial:\s*/u',
    ], [$abre, $abre, $abre . 'Una vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: '], (string)$texto);
}

function wabot_rr_enlace_pago_2nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-enlace-pago-2nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            $nuevo = wabot_rr_enlace_pago_texto($texto);
            if ($nuevo !== $texto) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 3-nov (Pablo): «en Planes no están los planes iniciales». Los dos links del pago inicial del
   grupo B (sitio profesional $80.000, el resto $100.000) se suman al final de "Planes", con el
   mismo comienzo que los demás links de pago. Una sola vez: si después los borra, no vuelven. */
const WABOT_RR_INICIAL_3NOV = [
    "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: https://gokywebs.com/pago/inicial80",
    "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: https://gokywebs.com/pago/inicial100",
];

function wabot_rr_inicial_3nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-inicial-3nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        if (($categoria['titulo'] ?? '') !== 'Planes' || !empty($categoria['oculta'])) continue;
        $faltan = array_filter(WABOT_RR_INICIAL_3NOV, function ($t) use ($categoria) {
            // Ya está si algún mensaje lleva ese link (aunque Pablo le haya cambiado el texto).
            $link = substr($t, strrpos($t, 'https://'));
            foreach ($categoria['items'] as $item) if (strpos((string)$item, substr($link, 8)) !== false) return false;
            return true;
        });
        if ($faltan) { $categoria['items'] = array_merge($categoria['items'], array_values($faltan)); $cambio = true; }
        break;
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 3-nov (Pablo): «volvemos a lo que más resultó: plan anual y mensual, nada más; sitio profesional
   $140.000 y $20.000, tienda $190.000 y $30.000». A "Planes" se suma el anual de $190.000
   (pago/anual190, seña $60.000 y $130.000 al entregar), al lado del de $210.000. Los del pago único,
   el inicial y el anual de $210.000 quedan: «todavía no me los saques, hay clientes a los que se les
   ofreció el plan A y B». Una sola vez: lo que Pablo cambie después queda. */
function wabot_rr_un_plan_3nov_texto($texto) {
    if (strpos((string)$texto, 'gokywebs.com/pago/anual210') === false) return (string)$texto;
    return str_replace(['gokywebs.com/pago/anual210', '($150.000)', '$150.000'], ['gokywebs.com/pago/anual190', '($130.000)', '$130.000'], (string)$texto);
}

function wabot_rr_un_plan_3nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-un-plan-3nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        if (($categoria['titulo'] ?? '') !== 'Planes') continue;
        $ya = false;
        foreach ($categoria['items'] as $texto) if (strpos((string)$texto, 'gokywebs.com/pago/anual190') !== false) $ya = true;
        if ($ya) continue;
        // El de $190.000 va justo después del de $210.000 (el mismo texto con el link y el resto nuevos).
        $items = [];
        foreach ($categoria['items'] as $texto) {
            $items[] = $texto;
            $nuevo = wabot_rr_un_plan_3nov_texto($texto);
            if ($nuevo !== $texto && !$cambio) { $items[] = $nuevo; $cambio = true; }
        }
        $categoria['items'] = $items;
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 4-nov (Pablo): «las respuestas rápidas están mal los precios y los textos». Los dos bloques de precio
   guardados seguían con «Tenemos distintas modalidades… 1) Plan anual» y el anual de la tienda en
   $210.000, mientras el bot da desde el 3-nov el texto del A2, tal cual («Tenemos dos modalidades…»,
   1. y 2., sin renglón antes de «Mantenimiento:») y $190.000. Una sola vez:
   - los bloques de precio pasan al texto del A2, con sus marcadores ({landing_*} / {ecommerce_*});
   - en "Planes" quedan solo los cuatro vigentes, en orden (mensual $20.000 y $30.000, anual $140.000 y
     $190.000); los links de la prueba A/B (anual $210.000, pago único, pago inicial) pasan a su propia
     categoría, visible y al final: «todavía no me los saques» (3-nov).
   Lo que Pablo cambie después desde la pestaña Respuestas queda. */
const WABOT_RR_A2_INFORMATIVA_4NOV = "Tenemos dos modalidades de pago para que elijas la que mejor se adapte a vos\n\n1. Plan anual: {landing_anual}\n2. Plan mensual: {landing_mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Adaptada para celular\n✓ Preparada para Google\n✓ Un cambio por mes en la web\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico";
const WABOT_RR_A2_PANEL_4NOV = "Tenemos dos modalidades de pago para que elijas la que mejor se adapte a vos\n\n1. Plan anual: {ecommerce_anual}\n2. Plan mensual: {ecommerce_mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Preparada para Google\n✓ Un cambio por mes en la web\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico";
const WABOT_RR_PLANES_VIGENTES_4NOV = ['pago/mensual20000', 'pago/mensual30000', 'pago/anual140', 'pago/anual190'];
const WABOT_RR_PLANES_AB_4NOV = ['pago/anual210', 'pago/unico', 'pago/inicial'];
const WABOT_RR_TITULO_PLANES_AB = 'Planes de la prueba A/B (solo a quien se le ofrecieron)';

/** ¿Es uno de los bloques de precio con «Plan anual» y «Plan mensual» y sus marcadores? → 'landing' / 'ecommerce' / null. */
function wabot_rr_bloque_precio_grupo($texto) {
    $texto = (string)$texto;
    if (mb_stripos($texto, 'plan mensual') === false || mb_stripos($texto, 'plan anual') === false) return null;
    if (mb_stripos($texto, 'pago único') !== false) return null;   // el del modelo A (pago único + mensual) no se toca
    if (strpos($texto, '{landing_anual}') !== false) return 'landing';
    foreach (['ecommerce', 'elearning', 'inmobiliaria'] as $g) if (strpos($texto, '{' . $g . '_anual}') !== false) return 'ecommerce';
    return null;
}

function wabot_rr_precios_a2_4nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-a2-4nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    $ab = [];
    foreach ($categorias as &$categoria) {
        if (!empty($categoria['oculta'])) continue;
        foreach ($categoria['items'] as &$texto) {
            $g = wabot_rr_bloque_precio_grupo($texto);
            $nuevo = $g === 'landing' ? WABOT_RR_A2_INFORMATIVA_4NOV : ($g === 'ecommerce' ? WABOT_RR_A2_PANEL_4NOV : $texto);
            if ($nuevo !== $texto) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
        $categoria['items'] = array_values(array_unique($categoria['items']));
        if (($categoria['titulo'] ?? '') !== 'Planes') continue;
        $vigentes = array_fill(0, count(WABOT_RR_PLANES_VIGENTES_4NOV), null);
        $otros = [];
        foreach ($categoria['items'] as $texto) {
            foreach (WABOT_RR_PLANES_VIGENTES_4NOV as $i => $link) {
                if (preg_match('#' . preg_quote($link, '#') . '(?!\d)#', $texto) && $vigentes[$i] === null) { $vigentes[$i] = $texto; continue 2; }
            }
            foreach (WABOT_RR_PLANES_AB_4NOV as $link) {
                if (strpos($texto, $link) !== false) { $ab[] = $texto; continue 2; }
            }
            $otros[] = $texto;
        }
        $ordenados = array_merge(array_values(array_filter($vigentes, 'is_string')), $otros);
        if ($ordenados !== $categoria['items']) { $categoria['items'] = $ordenados; $cambio = true; }
    }
    unset($categoria);
    if ($ab) {
        $categorias[] = ['ico' => '🗂️', 'titulo' => WABOT_RR_TITULO_PLANES_AB, 'items' => array_values(array_unique($ab))];
        $cambio = true;
    }
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 11-nov (Pablo): «quiero un link … y otro gokywebs.com/sitioweb… así no tengo que estar preguntando a
   cada uno cuál prefieren, y mando ese link y eligen». gokywebs.com/webcompleta (era /webpro hasta el 12-nov) es el de $190.000 / $30.000
   (no /ecommerce: «ese plan va para otras webs también»: tienda, cursos, inmobiliaria, todas las que
   llevan panel) y gokywebs.com/sitioweb el de $140.000 / $20.000. Las dos páginas tienen el
   plan anual y el mensual juntos; sus dos mensajes van al principio de "Planes", con el mismo comienzo
   que los otros links de pago. Una sola vez: si después los cambia o los borra, queda como lo dejó. */
const WABOT_RR_ELEGIR_PLAN_11NOV = [
    "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago. Ahí elegís el plan que prefieras, anual o mensual\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: https://gokywebs.com/sitioweb",
    "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago. Ahí elegís el plan que prefieras, anual o mensual\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: https://gokywebs.com/webcompleta",
];

function wabot_rr_elegir_plan_11nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-elegir-plan-11nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    $hayPlanes = false;
    foreach ($categorias as &$categoria) {
        if (($categoria['titulo'] ?? '') !== 'Planes') continue;
        $hayPlanes = true;
        $faltan = array_values(array_filter(WABOT_RR_ELEGIR_PLAN_11NOV, function ($t) use ($categoria) {
            // Ya está si algún mensaje lleva ese link (aunque le haya cambiado el texto).
            $link = substr($t, strrpos($t, 'gokywebs.com/'));
            foreach ($categoria['items'] as $item) if (preg_match('#' . preg_quote($link, '#') . '(?![\w-])#', (string)$item)) return false;
            return true;
        }));
        if ($faltan) { $categoria['items'] = array_merge($faltan, $categoria['items']); $cambio = true; }
        if (!empty($categoria['oculta'])) { unset($categoria['oculta']); $cambio = true; }
        break;
    }
    unset($categoria);
    if (!$hayPlanes) {
        array_unshift($categorias, ['ico' => '💳', 'titulo' => 'Planes', 'items' => WABOT_RR_ELEGIR_PLAN_11NOV]);
        $cambio = true;
    }
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 12-nov (Pablo): «webpro no me gusta, que sea webcompleta». Una sola vez: en las respuestas guardadas
   gokywebs.com/webpro pasa a gokywebs.com/webcompleta (/webpro sigue redirigiendo por los links ya mandados). */
function wabot_rr_webcompleta_12nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-webcompleta-12nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$item) {
            $nuevo = preg_replace('#gokywebs\.com/webpro(?![\w-])#', 'gokywebs.com/webcompleta', (string)$item);
            if ($nuevo !== null && $nuevo !== $item) { $item = $nuevo; $cambio = true; }
        }
        unset($item);
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "
");
    return $categorias;
}

/* 14-nov (Pablo): vuelve el pago único, junto con la suscripción mensual o anual, en el bot, las
   respuestas rápidas y las páginas de pago. Una sola vez:
   - los bloques de precio del A2 («1. Plan anual / 2. Plan mensual», wabot_rr_bloque_precio_grupo) pasan
     al texto de Pablo, tal cual (el del sitio profesional es el mismo sin el panel), con sus marcadores;
   - los mensajes de /sitioweb y /webcompleta dicen que ahí se elige entre el pago único y la suscripción.
   Lo que Pablo cambie después desde la pestaña Respuestas queda. */
const WABOT_RR_INFORMATIVA_14NOV = "Tenemos dos modalidades para que elijas la que mejor se adapte a vos\n\n1. Pago único de {landing_unico}\n\nIncluye desarrollo completo y el primer año de hosting y dominio\nLuego se renuevan el hosting y el dominio. El mantenimiento con nosotros es opcional.\n\n2. Suscripción de {landing_mensual} por mes o {landing_anual} por año\n\nIncluye desarrollo completo, hosting, dominio, mantenimiento, actualizaciones, soporte y un cambio por mes en la web.\nCon cualquiera de las dos modalidades, la web queda adaptada para celulares y preparada para Google.";
const WABOT_RR_PANEL_14NOV = "Tenemos dos modalidades para que elijas la que mejor se adapte a vos\n\n1. Pago único de {ecommerce_unico}\n\nIncluye desarrollo completo, panel para autogestionar contenido y el primer año de hosting y dominio\nLuego se renuevan el hosting y el dominio. El mantenimiento con nosotros es opcional.\n\n2. Suscripción de {ecommerce_mensual} por mes o {ecommerce_anual} por año\n\nIncluye desarrollo completo, panel para autogestionar contenido, hosting, dominio, mantenimiento, actualizaciones, soporte y un cambio por mes en la web.\nCon cualquiera de las dos modalidades, la web queda adaptada para celulares y preparada para Google.";
const WABOT_RR_ELEGIR_ANTES_14NOV = 'Ahí elegís el plan que prefieras, anual o mensual';
const WABOT_RR_ELEGIR_14NOV = 'Ahí elegís la modalidad que prefieras: pago único o suscripción, mensual o anual';

function wabot_rr_pago_unico_14nov(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-pago-unico-14nov';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            $g = wabot_rr_bloque_precio_grupo($texto);
            $nuevo = $g === 'landing' ? WABOT_RR_INFORMATIVA_14NOV : ($g === 'ecommerce' ? WABOT_RR_PANEL_14NOV : (string)$texto);
            if (preg_match('#gokywebs\.com/(sitioweb|webcompleta)(?![\w-])#', $nuevo)) $nuevo = str_replace(WABOT_RR_ELEGIR_ANTES_14NOV, WABOT_RR_ELEGIR_14NOV, $nuevo);
            if ($nuevo !== $texto) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
        $categoria['items'] = array_values(array_unique($categoria['items']));
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

/* 11-dic (Pablo: «Tiene que decir siempre menos de 7 días»; el .com, «un adicional de $15.000 y al año
   renovación adicional de $40.000»). En las guardadas se cambia una sola vez (marca en data/migrated/)
   solo esa frase; el resto de cada respuesta queda como Pablo la dejó. Corre sola la primera vez que se
   cargan las respuestas después del deploy. */
const WABOT_RR_PLAZO_11DIC = [
    'que no demora más de 7 días' => 'que demora menos de 7 días',
    'en unos 7 días' => 'en menos de 7 días',
    'En unos 7 días' => 'En menos de 7 días',
    'tiene un adicional de $15.000 y se renueva cada año.' => 'tiene un adicional de $15.000 y se renueva cada año con un adicional de $40.000.',
];

function wabot_rr_plazo_11dic(array $categorias, $ruta) {
    $marca = WABOT_DATA . '/migrated/respuestas-rapidas-plazo-11dic';
    if (is_file($marca)) return $categorias;
    $cambio = false;
    foreach ($categorias as &$categoria) {
        foreach ($categoria['items'] as &$texto) {
            $nuevo = strtr((string)$texto, WABOT_RR_PLAZO_11DIC);
            if ($nuevo !== $texto) { $texto = $nuevo; $cambio = true; }
        }
        unset($texto);
    }
    unset($categoria);
    if ($cambio) {
        $json = json_encode($categorias, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (!is_string($json) || !wabot_json_guardar_atomico($ruta, $json)) return $categorias;
    }
    @file_put_contents($marca, date('c') . "\n");
    return $categorias;
}

function wabot_rr_catalogo_al_dia($categorias, $ruta) {
    $categorias = wabot_rr_precios_sin_repetir_04oct($categorias, $ruta);
    $categorias = wabot_rr_solo_las_que_usa_16oct($categorias, $ruta);
    $categorias = wabot_rr_planes_17oct($categorias, $ruta);
    $categorias = wabot_rr_anual_24oct($categorias, $ruta);
    $categorias = wabot_rr_pago_unico_26oct($categorias, $ruta);
    $categorias = wabot_rr_dos_opciones_26oct($categorias, $ruta);
    $categorias = wabot_rr_enlace_pago_2nov($categorias, $ruta);
    $categorias = wabot_rr_inicial_3nov($categorias, $ruta);
    $categorias = wabot_rr_un_plan_3nov($categorias, $ruta);
    $categorias = wabot_rr_precios_a2_4nov($categorias, $ruta);
    $categorias = wabot_rr_elegir_plan_11nov($categorias, $ruta);
    $categorias = wabot_rr_webcompleta_12nov($categorias, $ruta);
    $categorias = wabot_rr_pago_unico_14nov($categorias, $ruta);
    $categorias = wabot_rr_plazo_11dic($categorias, $ruta);
    return $categorias;
}

function wabot_respuestas_rapidas_load() {
    wabot_ensure_dirs();
    $ruta = WABOT_DATA . '/respuestas-rapidas.json';
    $marcaNueva = WABOT_DATA . '/migrated/respuestas-rapidas-03oct';
    $crudo = is_file($ruta) ? (string)@file_get_contents($ruta) : '';
    $actual = $crudo !== '' ? wabot_respuestas_rapidas_normalizar(json_decode($crudo, true)) : null;
    if (is_file($marcaNueva) && $actual !== null) return wabot_rr_catalogo_al_dia($actual, $ruta);
    $nuevas = wabot_rr_03oct_catalogo($actual ?? []);
    $jsonNuevo = json_encode($nuevas, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if ($crudo !== '') {
        $respaldo = WABOT_DATA . '/migrated/respuestas-rapidas-antes-03oct.json';
        if (!is_file($respaldo) && @file_put_contents($respaldo, $crudo, LOCK_EX) === false) return $actual ?? $nuevas;
    }
    if (is_string($jsonNuevo) && wabot_json_guardar_atomico($ruta, $jsonNuevo)) {
        @file_put_contents($marcaNueva, date('c') . "\n");
        return wabot_rr_catalogo_al_dia($nuevas, $ruta);
    }
    return $actual ?? $nuevas;
}

function wabot_respuestas_rapidas_save($valor) {
    $normalizado = wabot_respuestas_rapidas_normalizar($valor);
    if ($normalizado === null) return false;
    $json = json_encode($normalizado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return is_string($json) && wabot_json_guardar_atomico(WABOT_DATA . '/respuestas-rapidas.json', $json);
}
