<?php
/**
 * wabot/textos.php — TODOS los textos que el bot le dice al cliente, y los
 * valores por defecto de los ajustes del panel.
 *
 * Se editan acá y se publican con el deploy. Los montos NUNCA van escritos en
 * un texto: {precio}, {precio_unico}, {sena}, {saldo}, {mensualidad}, {mantenimiento_mes},
 * {cambios_mes}, {tabla_precios} y {mensualidades} los resuelve
 * wabot_precio_placeholders() desde `tipos`.
 *
 * Condiciones vigentes (Pablo, 3-oct-2026): el bot ofrece DOS modalidades,
 * 1 mensual y 2 anual. El pago único existe solo para el que pide la
 * propiedad absoluta del código (info.web_propia, titularidad…); no se ofrece
 * en el precio. Hoy el bot está en "solo bienvenida" y el precio lo pasa Pablo.
 * - Mensual (6-oct; del 5 al 6-oct fue $22.000 / $32.000): $20.000 sitio profesional; $30.000 resto.
 *   Mercado Pago: mpago.la/1pfejMG (sitio) y el plan 36a67a7e… de MP (resto). Sin pago inicial adicional.
 * - Anual (24-oct, Pablo: "solo aumenta de 190 a 210": la tienda, cursos e inmobiliaria pasan a $210.000 y el sitio profesional sigue en $140.000; a los que ya se les pasó precio les queda el congelado. Antes, 9-oct a la noche: "anual los bajamos, a como estaban antes"; a la mañana del 9-oct había subido a $160.000 / $240.000, del 7 al 9-oct fue $120.000 / $190.000, del 3 al 7-oct $140.000 / $220.000): $140.000 sitio profesional; $210.000 resto. Seña de $60.000,
 *   saldo al entregar y renovación anual desde la seña. 3-nov: el resto vuelve a $190.000 (ver `tipos`).
 * - Pago único (antes $190.000 / $290.000; el del sitio, $220.000 hasta el 26-oct): $240.000 sitio
 *   profesional; $330.000 resto. Seña propia (tipos[].sena_unico: $80.000 / $100.000, desde el 1-nov),
 *   saldo al entregar; hosting y dominio incluidos el primer año.
 * - Plazo de la web (Pablo, 10-dic): siempre «menos de 7 días».
 * - Dominio .com (Pablo, 10-dic): un adicional de $15.000 y, al año, una renovación adicional de $40.000.
 * - Mensual/anual incluyen mantenimiento y un cambio al mes. El mantenimiento
 *   del pago único se contrata aparte por tipos[].mantenimiento.
 * - Las 3 incluyen la web completa: desarrollo, adaptada a celulares, panel
 *   para autogestionar contenido, SSL y preparada para Google.
 * - La propiedad del código SÍ se contesta (Pablo, 20-sep; el 19-sep el bot se
 *   callaba y era peor): pasa a ser del cliente cuando abona el total del pago
 *   único, con el tercer pago del plan anual (a los 2 años) o a los 18 meses del
 *   mensual. Antes de eso es de Gokywebs. Lo dicen info.titularidad,
 *   info.entrega_codigo, info.licencias y info.baja_del_plan.
 * - El turno del precio son dos mensajes: la propuesta con las 3 modalidades y
 *   su monto (`precio_modalidades`) y la oferta del primer diseño. Los links al
 *   detalle de cada una (`planes_links`: las páginas gokywebs.com/pago/…, solo si
 *   cobran los montos de la charla) iban en el medio del 29-sep al 2-oct; desde
 *   ahí salen solo si el cliente los pide (regla `detalle_modalidades` de
 *   postprecio.php) y están en las respuestas rápidas. La imagen ya no sale sola; `dos_formas`, la versión larga, queda para cuando
 *   el cliente vuelve a pedir el precio.
 * - Web propia: el que la quiere a su nombre recibe el pago único; si la
 *   quiere en su propio hosting desde el arranque, lo contrata él
 *   (info.web_propia).
 * - Los montos de cada charla se congelan al cotizar (wabot_precio_vigente) y
 *   se respetan, salvo que la lista haya bajado: ahí vale la lista. Las
 *   charlas cotizadas antes (precio_modelo 'doble': pago único con seña, del
 *   15 al 18-sep) conservan sus respuestas de seña y saldo.
 * - La recomendación es "Para lo que me contás, te podemos armar…" (o "Para
 *   {rubro}, te podemos armar…" si se sabe el rubro; Pablo, 27-sep: "no es te
 *   armamos, es te podemos armar"): {para_quien} lo resuelve
 *   wabot_personalizar(). El modelo clasifica, pero nunca redacta la propuesta.
 *   Desde el 27-sep la propuesta dice qué es, qué va a poder hacer el cliente
 *   con la web y qué maneja desde el panel ("una tienda online completa, para
 *   vender directo desde la web…"): ver wabot_propuesta_texto en engine.php.
 * - Después del precio se ofrece un "primer diseño" sin cargo (ya no "demo
 *   gratis"): el sí se lleva el formulario y todo lo demás —dudas, un "no", un
 *   "lo pienso"— lo contesta Pablo con las respuestas rápidas del panel (regla
 *   del 18-sep; el 20-sep se probó contestar las dudas y Pablo la revirtió, ver
 *   wabot_oferta_diseno_responder).
 * {nombre} lo pone wabot_personalizar(); {link}, {portfolio} y {portfolio_texto}
 * salen del tipo cotizado; {entrega} es el día de entrega de la demo.
 *
 * Las claves de wabot_ajustes_claves() (tiempos, modelo, CAPI, plantilla) son
 * las únicas que el panel puede pisar desde bot-config.json.
 */

function wabot_textos_default() {
    // La seña no se devuelve (Pablo, 15-sep): el texto de siempre y, desde el 10-dic, también una
    // respuesta oficial (info.devolucion), así el flujo comercial la puede pedir. Uno solo para los dos.
    $devolucion = 'La seña no se devuelve: por eso primero te armamos un primer diseño sin cargo, así lo ves antes de pagar nada. Y una vez que arrancamos, si el diseño no te convence lo rehacemos hasta dos veces; ya elegido, tenés tres rondas para ajustar el resto.';
    $devolucionB = 'El pago inicial no se devuelve: por eso primero te armamos un primer diseño sin cargo, así lo ves antes de pagar nada. Y una vez que arrancamos, si el diseño no te convence lo rehacemos hasta dos veces; ya elegido, tenés tres rondas para ajustar el resto.';
    return [
    'aclarar_objetivo' => 'Para orientarte bien, confirmame qué parte querés resolver primero con la web: presentar tus servicios, recibir consultas o vender y cobrar online?',
    'activo' => true,
    /* Avisos a Pablo por WhatsApp (1-nov): cada mensaje que el bot no contestó
     * le llega como un WhatsApp del bot a su número personal, con el link al
     * chat. Reemplaza al push como aviso principal (Chrome en Android lo
     * demoraba y terminaba dando de baja el permiso; en el server quedaba
     * registrada solo la PC); el push sigue de respaldo. Ver push.php.
     * `numeros_propios` son los números de Pablo: lo que escriba desde ahí al
     * bot no es un cliente, solo abre la ventana de 24 h en la que Meta deja
     * mandarle texto libre. Se editan desde la pestaña Estado del panel. */
    // Apagado (Pablo, 2-nov: «me molestan los mensajes del bot a mi número»). Queda el push; se prende en Estado.
    'aviso_whatsapp_activo' => false,
    'aviso_whatsapp_tel' => '5491125068578',
    'numeros_propios' => ['5491125068578'],
    /* El resumen diario de los chats que le tocan y siguen sin respuesta (9-nov, Pablo:
     * «cada 20 hs me diga si hay chats que quedaron pendientes, quizás los abro y
     * después no me doy cuenta»). Solo sale si los avisos por WhatsApp están prendidos.
     * Ver wabot_aviso_pendientes_correr (push.php); se edita en la pestaña Estado. */
    'aviso_pendientes_activo' => true,
    'aviso_pendientes_hora' => 20,
    'adicional_bilingue' => '$30.000',
    'baja' => 'Listo, no te escribimos más. Gracias por avisar.',
    'cambio_modalidad' => 'Arrancás con el plan que más te sirva hoy. Si más adelante querés pasarte de uno al otro, las condiciones de ese cambio las coordinás con el desarrollador.',
    'capi_dataset_id' => '',
    'capi_token' => '',
    // El id de la cuenta de WhatsApp Business para la API de conversiones (1-nov). Vacío: lo anota solo el webhook. Ver wabot_waba_id().
    'capi_waba_id' => '',
    'cambios_plan' => 'El plan mensual y el anual incluyen un cambio por mes en la web.',
    // Se suma a cambios_plan en los planes con panel (Pablo, 20-sep). Desde el 9-oct (noche) la web informativa de $20.000 NO tiene panel: ahí va cambios_plan_sin_panel.
    'cambios_plan_panel' => 'Los textos y las imágenes los cambiás vos cuando quieras desde tu panel, sin costo.',
    'cambios_plan_sin_panel' => 'En la web informativa los cambios los hacemos nosotros. Si querés manejar vos los textos y las fotos desde un panel, va con el plan de {mensualidad_panel}.',
    'caro' => 'Si pagar el año entero se te hace mucho, está el plan mensual de {mensualidad}: arrancás con la primera mensualidad, y con eso armamos la web y la dejamos funcionando. En Tiendanube pagás parecido por mes y la web la armás vos; acá te la hacemos nosotros.',
    // Catálogo + WhatsApp, sin cobro online (Pablo, 18-sep): se cotiza como
    // sitio profesional y la carga de productos va aparte.
    'carga_producto' => '$500',
    // Texto de Pablo (28-sep): "va aparte" sonaba a que cargar productos siempre se paga.
    'catalogo_carga' => 'Los productos los podés cargar vos desde el panel. Si son hasta 30, los cargamos nosotros sin costo; si son más y querés que hagamos toda la carga, tiene un costo de {carga_producto} por producto.',
    'cierre_comparando' => 'Dale. Antes de que decidas, podemos mostrarte cómo podría quedar tu web, gratis: así comparás con algo concreto y no solo con números. Cuando quieras, avisame.',
    /* Lo que no entra en el precio de lista: se nombra el motivo y lo toma el
     * desarrollador (18-sep). Nunca un precio estándar para un proyecto que no
     * es estándar. */
    'complejidad' => [
        'muchos_productos' => 'Con {cantidad} productos no es una tienda estándar: hay que ver cómo se importa el catálogo y cómo se mantiene el stock, y eso lo cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
        'mercadolibre' => 'Conectar la web con tus publicaciones de Mercado Libre no entra en el precio de lista: lo cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
        'integracion' => 'Conectar la web con el sistema que ya usás no entra en el precio de lista: lo cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
        'marketplace' => 'Una web donde vendan varios vendedores no entra en el precio de lista: la cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
        'entrega_digital' => 'La entrega automática de los archivos después del pago no entra en el precio de lista: la cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
        'portal' => 'Un portal de noticias no entra en el precio de lista: depende de las secciones y de cómo se publican las notas, y lo cotiza el desarrollador. Le paso tu consulta con todo lo que me contaste y te escribe desde nuestro número de proyectos.',
    ],
    'cierre_memoria' => 'Ya queda anotado que lo tuyo sería {tipo}, así que no vas a tener que explicar todo otra vez.',
    'cierre_suave' => 'Dale, ningún problema. Si más adelante querés retomarlo, escribime por acá.',
    'confirma_cambio' => 'Antes de seguir, confirmame una cosa: esto es para el mismo proyecto que veníamos viendo, o es otra web aparte?',
    'confirma_cambio_2' => 'Decime nomás: es para el mismo proyecto que veníamos viendo (respondé "mismo") o es otra web aparte (respondé "otra")?',
    'confirma_cambio_mismo' => 'Perfecto, seguimos con lo que veníamos viendo. En gokywebs.com/modelos/ podés elegir uno o dos modelos como referencia.',
    'confirmacion_demo_horas' => 72,
    'contame' => 'Contame un poco más, qué vendés o qué servicio ofrecés?',
    'contame_2' => 'Te lo pregunto de otra forma: a qué rubro te dedicás (por ejemplo indumentaria, gastronomía, construcción, salud) o qué es lo que ofrecés en una palabra?',
    'cta_muestra' => 'Podés mirar trabajos reales y elegir uno o dos modelos en gokywebs.com/modelos/.',
    'def_tipos' => "El sitio profesional es una página para presentar tu negocio o profesión, con toda tu info, tus trabajos y contacto directo a tu WhatsApp.\nEl ecommerce es una tienda online con catálogo, carrito y cobro online, con panel propio para cargar tus productos.\nTambién hacemos plataformas de cursos, con acceso propio para cada alumno, y webs para inmobiliarias.\nCuál encaja mejor con lo tuyo?",
    'demo_es_gratis' => 'Es gratis y sin compromiso.',
    'demora_entre_mensajes' => 8,
    'demora_maxima' => 15,
    'demora_minima' => 2,
    'demora_por_longitud' => true,
    'demora_primer_mensaje' => 10,
    'demora_segundos' => 15,
    'derivar' => 'Perfecto, {nombre}. A partir de acá sigue el desarrollador: te va a escribir desde nuestro número de proyectos para avanzar con la propuesta.',
    'descuento' => 'No manejamos descuentos: el valor es el mismo por transferencia o con tarjeta.',
    // La seña no se devuelve (Pablo, 15-sep): la del plan anual y la del pago
    // único. El turno queda marcado para el desarrollador.
    'devolucion' => $devolucion,
    /* La versión larga de las 3 modalidades, con lo que incluye cada una. Desde
     * el 29-sep ya no sale en el turno del precio (ahí va `precio_modalidades`
     * y los links a cada página): sale cuando el cliente vuelve a pedir el
     * precio (`precio_resumen`) y en las respuestas rápidas del panel. */
    'dos_formas' => "Podés elegir una de estas 2 modalidades de pago:\n\n1. Plan mensual: {mensualidad} por mes, incluye mantenimiento\n2. Plan anual: {precio} por año, incluye mantenimiento\n\nLas 2 incluyen la web completa:\n✓ Desarrollo completo de la web\n✓ Adaptada a celulares\n✓ Panel para autogestionar contenido\n✓ Certificado de seguridad (SSL)\n✓ Preparada para que Google la encuentre\n\nY también el mantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones de SDK y plugins\n✓ Arreglo de errores\n✓ Soporte técnico\n✓ Copia de seguridad\n✓ Un cambio por mes",
    // Debajo de los planes, solo si el cliente pidió la web propia y el bloque no trae el pago único.
    'dos_formas_web_propia' => 'Y si la querés a tu nombre, está el pago único: {precio_unico}. El código queda tuyo cuando abonás el total, y si querés le sumás el mantenimiento por {mantenimiento_mes}.',
    /* El turno del precio (29-sep, Pablo): en el mismo mensaje que la propuesta,
     * las 3 modalidades con su monto —"Podés elegir 1 de estas 3 modalidades:
     * mensual, anual, pago único". Los links al detalle de cada una
     * (`planes_links`) salen solo si el cliente los pide (2-oct). La imagen del 25-sep quedó afuera ("puede ser confusa"). El "1",
     * "2" o "3" que contesta el cliente es el de esta lista. Los usan
     * wabot_servicio_texto() y wabot_planes_links_texto() en engine.php; las
     * páginas y sus montos, wabot_planes_paginas() en lib.php. */
    'precio_modalidades' => "Podés elegir 1 de estas 2 modalidades:\n\n1. Mensual: {mensualidad} por mes, incluye mantenimiento\n2. Anual: {precio} por año, incluye mantenimiento",
    'planes_links' => "Acá podés ver el detalle de cada modalidad:\n\nMensual: {link_mensual}\nAnual: {link_anual}",
    'ininteligible_primero' => 'Hola! No llegué a entender el mensaje. Contame a qué te dedicás o para qué sería la web y te ayudo.',
    'repregunta_suave' => 'Perdoná si no fui claro. Contame qué duda te quedó y te la respondo.',
    /* La pregunta de reconocimiento (Pablo, 21-sep): antes de cotizar una
     * TIENDA se pregunta una vez, porque con productos hay dos caminos
     * distintos —vender online o solo mostrarlos—. A los servicios no se les
     * pregunta ("si es abogado QUE va a vender por la web?"): se les cotiza el
     * sitio profesional derecho. Un tipo puede llevar su propia pregunta con
     * tipos[].reconocimiento_pregunta.
     * APAGADA desde el 24-sep (Pablo: "le damos mucha elección"): la pañalera
     * que contestó "vender, pero también como catálogo" se llevó el precio de
     * sitio profesional. Si el cliente VENDE algo, se cotiza tienda online sin
     * preguntar; si vende cursos, talleres o capacitaciones, plataforma de cursos. */
    /* Lo que copia el botón "Copiar form" del panel, para que Pablo se lo
     * mande él mismo (21-sep). El link con el código de la charla va abajo. */
    // El mensaje del botón "Copiar form" del panel, con el {link} en el medio (Pablo, 2-oct; desde el 7-oct empieza "Para hacer la demo,", antes "…la primera entrega gratuita de la web,").
    'form_link_panel' => "Para hacer la demo, solo tendrías que llenar este formulario, toma 2 minutos: {link}\nLa entregamos en menos de 24 hs.",
    'reconocimiento_activo' => false,
    'reconocimiento' => 'Te consulto, buscás vender por la web o solo mostrar {lo_tuyo}?',
    'desempate_cursos' => 'Querés vender los cursos desde la web misma, con los videos subidos ahí y acceso propio para cada alumno, o preferís solo mostrarlos y que te contacten por WhatsApp?',
    'desempate_cursos_2' => 'Te lo simplifico: querés vender los cursos desde la web con los videos y acceso para cada alumno (respondé "vender"), o solo mostrarlos y que te escriban (respondé "mostrar")?',
    'desempate_hibrido' => 'Para cotizarte bien, confirmame una cosa: la web sería principalmente para mostrar tus trabajos y que te consulten por WhatsApp, o para vender tus productos y cobrar online?',
    'desempate_hibrido_2' => 'Te lo simplifico: respondeme "trabajos" o "vender", según cuál sea el objetivo principal de la web.',
    'escuchar_audios' => true,
    'espera' => 'El desarrollador ya tiene tu consulta: te escribe a la brevedad desde nuestro número de proyectos.',
    'espera_prediseno' => 'Listo, ya quedó todo anotado: la demo te llega {entrega}. Te la manda el desarrollador, por acá — y si te escribe desde otro número, es el nuestro de proyectos.',
    'form_activo' => true,
    /* Lo que pidió y no hacemos, dicho antes de la propuesta (18-sep: "nunca
     * ignorar una parte del mensaje"). Después, cómo lo ayuda igual la web. */
    'fuera_publicidad' => 'La publicidad y el manejo de redes no los hacemos: nosotros nos encargamos de la web.',
    'fuera_publicidad_tipo' => [
        'landing' => 'Con el sitio, el que te encuentra en redes llega a toda tu información y te escribe directo.',
        'ecommerce' => 'Con la tienda, la gente que te sigue en redes te compra directo desde el link, sin tener que escribirte.',
        'elearning' => 'Con la plataforma, el que te sigue en redes compra el curso directo desde el link.',
        'inmobiliaria' => 'Con la web, el que ve tus publicaciones en redes llega a todas tus propiedades y te consulta directo.',
    ],
    // Las funciones que el cliente pidió, nombradas en la propuesta (18-sep).
    'funciones_pedidas' => [
        'turnos_whatsapp' => 'un botón para pedir turnos por WhatsApp',
        'turnos_online' => 'turnos online, para que tus clientes elijan día y horario',
        'reservas' => 'reservas online',
        'instagram' => 'el acceso a tu Instagram',
        'resenas' => 'una sección de reseñas de tus clientes',
        'mapa' => 'el mapa con tu ubicación',
        'formulario' => 'un formulario de contacto',
        'carta' => 'la carta con tus platos',
        'idiomas' => 'la web en varios idiomas (hasta 3)',
        'envios' => 'el cálculo del envío al comprar',
        'cupones' => 'cupones de descuento',
    ],
    'funciones_pedidas_intro' => 'Y lleva lo que me pediste: {lista}.',
    'gemini_modelo' => 'gemini-3.5-flash-lite',
    'hosting_renovacion' => 'Con el plan mensual o el anual no hay renovación aparte: el hosting, el dominio, el mantenimiento y el soporte van incluidos mientras el plan esté activo.',
    'imagenes_pedido_generico' => 'el logo y 3 o 4 fotos de tu negocio',
    'info' => [
        // Plazo de la web (Pablo, 10-dic): «Tiene que decir siempre menos de 7 días» (antes: «unos 7 días»).
        'proceso' => 'Te pasamos el valor y, si te interesa, te armamos sin cargo un primer diseño de tu web. Si te gusta, arrancamos y en menos de 7 días queda lista.',
        'pago' => 'Hay 2 modalidades: mensual de {mensualidad} por mes, por Mercado Pago y sin permanencia, o anual de {precio}, que arranca con una seña y el resto va al entregar.',
        'plazos' => "La web queda lista en menos de 7 días desde que arrancamos con el plan y nos pasás el contenido.",
        'hosting' => 'Sí, el hosting y el dominio .com.ar van incluidos y nos ocupamos nosotros.',
        'mantenimiento' => 'El mantenimiento es lo que mantiene la web funcionando: actualizaciones, seguridad, arreglos, soporte y un cambio por mes. Va incluido en el plan mensual y en el anual.',
        // Menos de 30 productos: la carga la hacemos nosotros (Pablo, 1-nov).
        // Sin «Sí,» adelante: a «¿se paga aparte?» le contestaba que sí (Lali, 4-nov 09:51).
        'carga' => 'Lo manejás vos desde tu panel, cuando quieras y sin costo extra. Si son hasta 30 productos los cargamos todos nosotros; si son más, los primeros, y cuando esté lista te mostramos cómo se usa.',
        /* "Se pueden cargar todos ustedes?" no es "lo puedo manejar yo?" (Pablo,
         * 9-oct: la respuesta de arriba contradecía la pregunta). Con sus palabras
         * del 22-sep: algunos los cargamos para entregarla funcionando; todos,
         * también, con un costo adicional según la cantidad. */
        'carga_nosotros' => 'Si son hasta 30 productos, los cargamos todos nosotros sin costo. Si son más, también podemos cargarlos todos, con un costo adicional según la cantidad, o cargamos algunos y el resto lo cargás vos desde el panel sin costo.',
        // La misma, cuando ya dijo cuántos son y son hasta 30 (la elige el sistema, no el modelo).
        'carga_pocos' => 'Con {cantidad} productos, los cargamos todos nosotros sin costo. Después los manejás vos desde el panel cuando quieras.',
        // La web informativa de $20.000 no tiene panel (Pablo, 9-oct a la noche). Con el límite del plan a la vista (2-nov, Caballo Crew: «los hacemos nosotros» sin el uno por mes).
        'manual_sitio' => 'No hace falta: en la web informativa los cambios los hacemos nosotros, uno por mes incluido. Vos solo nos pedís lo que quieras cambiar.',
        'carga_sitio' => 'En la web informativa los cambios los hacemos nosotros, uno por mes incluido. Si querés manejar vos el contenido desde un panel, va con el plan de {mensualidad_panel}.',
        // "Se pueden cargar miles de artículos; si van a ser miles, que avisen antes" (Pablo, 9-oct).
        'muchos_productos' => 'Sí, se pueden cargar miles de productos. Si vas a tener tantos, avisanos antes así preparamos la base de datos y la estructura para ese volumen.',
        'video_panel' => 'Cuando la web esté lista te mandamos un video que explica paso a paso todas las funciones del panel.',
        'a_pedido' => 'Sí, se puede mostrar qué está disponible y qué es a pedido, con la demora (por ejemplo 7 a 10 días). Si querés, también se puede comprar directo lo que es a pedido.',
        'instagram_sigue' => 'Tu Instagram lo seguís usando igual: la web es aparte. Las vinculamos, usamos las mismas fotos y la misma identidad, y desde Instagram mandás gente a la web.',
        'marca' => 'Tener el dominio no protege el nombre comercial: para que nadie lo use como marca hay que registrarla, que es un trámite aparte.',
        'cobros_internacionales' => 'Sí, para cobrar en el exterior se integra PayPal u otra pasarela internacional, además de Mercado Pago para Argentina.',
        // Pablo en sus chats del 9-oct ("los medios de pago te los pasaría yo?" y el nombre de fantasía al cobrar).
        'medios_pago_tienda' => 'Por lo general integramos Mercado Pago, pero también podemos integrar otra billetera virtual si tiene API para conectarla. También podés ofrecer transferencia o efectivo.',
        // 10-nov, de la respuesta de Pablo a Marie («Ok Galicia o dni» quedó sin contestar 78 minutos).
        'cobro_banco' => 'Con esa cuenta podés cobrar por transferencia y confirmar el pago vos. Si querés que se confirme automáticamente, podemos integrar Mercado Pago.',
        'mp_nombre_negocio' => 'Sí, eso depende de cómo tengas configurado Mercado Pago: ahí elegís el nombre del negocio, y cuando te pagan figura ese nombre.',
        'logo' => 'Logos no hacemos, pero no hace falta: si tenés uno lo usamos, y si no, armamos tu nombre con una tipografía que quede bien.',
        'marketing' => 'Publicidad y redes no hacemos, nos dedicamos a la web. Te la dejamos lista para compartir en tus redes y para conectar tus anuncios.',
        /* Flyers, videos, fotos, banners, Spotify, recuperar un Facebook… (9-nov): 14
         * charlas del 12-oct al 7-nov se derivaron por pedir algo que no hacemos y
         * nadie contestó la mayoría. Misma idea que marketing y logo: se dice y se
         * sigue con la web. Texto armado acá, no de Pablo: si lo quiere distinto, se
         * cambia desde Ajustes (bot-config.json) o acá. */
        'no_hacemos' => 'Eso no lo hacemos, nos dedicamos a la web: diseño, desarrollo, hosting y mantenimiento. Si tenés fotos o material propio lo usamos, y si no, la armamos igual.',
        'reuniones' => 'Sí, claro. Las llamadas las coordinamos con el desarrollador cuando avanzamos con la web, en el horario que te quede cómodo.',
        'tecnologia' => 'Trabajamos con código propio, a medida, y hosting en Hostinger. No usamos WordPress ni plantillas.',
        // Marca interna de "no sé": desde el 19-sep NO se manda (Pablo: "cuando
        // el bot no entienda, no conteste nada"). wabot_salida_sin_comodin() la
        // saca de la salida y el chat le queda pendiente a Pablo.
        'otra' => 'Esa duda te la va a poder contestar el desarrollador cuando te escriba.',
        'pago_generico' => 'Hay 2 modalidades: mensual o anual. El valor depende del tipo de web: contame a qué te dedicás y te lo paso.',
        'precio_sin_rubro' => 'Con gusto te paso los valores. Te consulto, a qué te dedicás o qué vendés? Así te digo cuál te corresponde.',
        // Pablo, 10-nov: «instagram.com/gokywebs» (el perfil existe; el gokywebs.net que enlaza el sitio da «página no disponible»).
        'instagram' => 'Nuestro Instagram es instagram.com/gokywebs',
        'ubicacion' => 'Somos de Tigre, Buenos Aires. No tenemos oficina: trabajamos de manera remota con clientes de todo el país, así que todo el proceso lo hacemos por acá.',
        /* La propiedad del código, con sus plazos (Pablo, 20-sep). El 19-sep
         * el bot se callaba con estas preguntas y era peor: cortaba la venta. */
        'accesos' => 'El hosting y el dominio los manejamos nosotros, en Hostinger: no tenés que configurar nada. Si necesitás un acceso puntual, lo vemos.',
        'titularidad' => 'El código pasa a ser tuyo con el pago único al abonar el total, con el anual con el tercer pago (a los 2 años de contratar) y con el mensual a los 18 meses. Hasta ahí es de Gokywebs.',
        'emails' => 'No incluye casillas de correo con tu dominio. Se pueden sumar aparte, contratadas a tu nombre.',
        'entrega_codigo' => 'Sí: con el pago único es tuyo al abonar el total, con el anual con el tercer pago (a los 2 años de contratar) y con el mensual a los 18 meses.',
        'licencias' => 'Las licencias de plugins y librerías son de terceros y no quedan a tu nombre. El código de tu web sí, cuando se cumple el plazo de tu plan.',
        'manual' => 'No hace falta manual: el panel es muy simple, y cuando la web esté lista te mostramos cómo se usa.',
        'bilingue' => 'Sí, está incluido: la web se puede traducir hasta a 3 idiomas, sin costo aparte.',
        'ejemplos' => 'Claro, en gokywebs.com/portfolio tenés webs que ya entregamos y están funcionando. Y si querés ver cómo quedaría la tuya, te armamos sin cargo un primer diseño.',
        'migracion' => 'Sí, pasamos nosotros los textos y las fotos de tu página actual a la nueva. Pasame el link y la reviso.',
        'formularios' => 'Sí, se pueden incluir formularios y ya vienen en el precio. Las respuestas te llegan por mail.',
        'imagenes_web' => 'Sí, la web lleva imágenes. Si tenés fotos propias las usamos, y si no, la armamos con imágenes acordes al rubro para que se vea completa desde el primer día.',
        'inscripcion' => 'Para hacerte la web no hace falta ninguna inscripción. Si tenés que estar inscripto para vender, eso conviene consultarlo con un contador.',
        'comparando' => 'Está perfecto comparar. Fijate qué incluye cada propuesta: si es a medida, si tenés tu panel y si van el hosting y el dominio.',
        'ya_tiene_plataforma' => 'Pasame el link y la reviso. No trabajamos sobre webs hechas: hacemos una nueva a medida, así que te digo si te conviene.',
        'no_se_nada' => 'No hace falta que sepas nada, de eso nos encargamos nosotros. Vos contanos de tu negocio.',
        'sin_logo' => 'No hace falta: armamos la web con el nombre de tu negocio y, si después tenés logo, se cambia.',
        'sin_fotos' => 'No hace falta: la muestra la armamos con imágenes del rubro y después las cambiamos por las tuyas.',
        'muestra_no_es_final' => 'No, la muestra es una primera versión para que veas el diseño. Si avanzamos, la terminamos con tu contenido y todas las funciones.',
        'responsive' => 'Sí, la web se adapta sola al celular, la tablet y la computadora. De hecho la diseñamos pensando primero en el celular, que es de donde entra la mayoría de la gente.',
        'seguridad' => 'Sí, la web va con certificado SSL (HTTPS) y los datos viajan cifrados.',
        'google' => 'La web queda preparada para que Google la encuentre. El puesto en que aparece depende del rubro y del tiempo, no se puede garantizar.',
        'maps' => 'Sí, si tenés local podemos sumar el mapa con tu ubicación y el acceso directo a Google Maps para que te lleguen con el GPS.',
        'ampliar_despues' => 'Sí, podés arrancar con lo que necesitás hoy y sumar funciones más adelante, sin rehacer la web.',
        // 9-nov: sin «completás un formulario», que ya no se manda (los datos se piden por el chat).
        'que_necesitan' => 'Muy poco: el nombre del negocio, qué ofrecés y, si tenés, los colores de tu marca. Nos lo pasás por acá y con eso armamos la demo. Si tenés logo y fotos, mejor, pero no hacen falta.',
        'soy_bot' => 'Soy el asistente automático de Gokywebs. Te puedo orientar con las opciones, los precios y cómo es el proceso, y cuando hace falta algo más te paso con el desarrollador.',
        /* "Su nombre?", "con quién hablo?" (26-sep): se contesta primero y
         * después sigue la pregunta comercial pendiente, en el mismo turno. */
        'quien_atiende' => 'Soy el asistente de Gokywebs. Te oriento con las opciones, los precios y cómo es el proceso, y cuando hace falta algo más te paso con el desarrollador.',
        'exclusividad' => 'Sí, es exclusivo: cada web se diseña a medida para tu negocio, así que no reciclamos el mismo diseño con otro cliente.',
        'fotos_propiedad' => 'Podés subir decenas de fotos por propiedad, y también video.',
        'impuestos_importacion' => 'No, la web no calcula impuestos de importación. Se podría sumar aparte, pero lo tiene que evaluar el desarrollador.',
        // 2-dic: Anita Marzana (09:32) «Es en pesos argentinos o dólares» quedó sin contestar, para Pablo.
        'moneda' => 'Todos los precios son en pesos argentinos.',
        'pago_sin_precio' => 'Hay 2 modalidades: mensual por Mercado Pago, sin permanencia, o anual. Las dos incluyen hosting, dominio, mantenimiento y soporte.',
        'demo_vigencia' => 'La demo queda disponible 5 días, por una cuestión de espacio en el servidor. Dentro de ese plazo mirala con tranquilidad y contame qué te parece.',
        'facturacion' => 'Facturamos con Factura C. No emitimos Factura A ni B, así que no lleva IVA discriminado.',
        'apps' => 'Sí, también desarrollamos aplicaciones para celular. No entran en la lista de precios de las webs: se cotizan aparte según lo que necesite hacer la app.',
        'las_dos_formas' => 'Van las dos juntas: la tienda tiene carrito con pago online y también botón de WhatsApp.',
        'que_es_landing' => 'Es una web de una sola página que se recorre bajando, con las secciones que necesites: presentación, servicios, trabajos y contacto.',
        'contacto_desarrollador' => 'No tenés que hacer nada: te escribe él directamente por WhatsApp, desde nuestro número de proyectos. Si preferís escribirle vos primero, decímelo y le paso tu mensaje.',
        'sin_whatsapp' => 'No hay problema, el WhatsApp no es obligatorio: podemos poner un formulario de contacto o tu mail.',
        'comisiones' => 'No cobramos comisión por venta. Solo se descuenta la del medio de pago (Mercado Pago o la tarjeta).',
        // Pablo, 9-oct (noche): por provincia, no "por zona"; Correo Argentino y Andreani ya vienen integrados.
        'envios' => 'Sí, la tienda calcula el envío por código postal con Correo Argentino o Andreani, que ya vienen integrados (solo conectás tu cuenta), o con un costo por provincia. También se adapta a tu transporte propio o expreso.',
        'como_funciona_tienda' => 'Sí, así: el cliente arma el carrito y paga desde la web, y el pedido te llega al panel.',
        'que_incluye' => 'Con el mensual o el anual está todo incluido: la web a medida, hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para cargar los productos.',
        'emprendimientos' => 'Sí, trabajamos con emprendimientos y negocios chicos, no hay tamaño mínimo. Podés ver trabajos en gokywebs.com/portfolio',
        'que_hacemos' => 'Hacemos páginas web a medida: sitios profesionales, tiendas online, plataformas de cursos e inmobiliarias. Contame qué negocio tenés y te paso el precio.',
        'internet' => 'Sí, la web funciona online. Si se corta el wifi, la podés usar desde el celular con datos.',
        'pixel' => 'Sí, se puede conectar el pixel de Meta y Google Analytics.',
        'confianza' => 'Te entiendo. En gokywebs.com/portfolio podés ver webs que entregamos a negocios reales, y la muestra la ves antes de pagar nada.',
        'rangos' => 'Con gusto te paso los valores. Te consulto, a qué te dedicás o qué vendés? Así te digo cuál te corresponde.',
        // 12-nov (Pablo): «no avisa que el primer pago tiene un valor extra de $15.000». Confirmado el 10-dic:
        // «.com es un adicional de $15.000 y al año renovación adicional de $40.000».
        'dominio_com' => 'Sí, se puede. El dominio que viene incluido es .com.ar; si preferís un .com, el primer pago tiene un adicional de $15.000 y después una renovación adicional de $40.000 por año.',
        'que_incluye_sin_productos' => 'Con el mensual o el anual está todo incluido: la web a medida, hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para editarla.',
        // La informativa de $20.000, sin panel (9-oct, noche).
        'que_incluye_sitio' => 'Con el mensual o el anual está todo incluido: la web a medida, adaptada a celular, preparada para Google, hosting, dominio, mantenimiento, soporte y un cambio por mes.',
        'cupones' => 'Sí, desde tu panel creás cupones de descuento, para toda la tienda o para productos puntuales.',
        'cobros_tienda' => 'Sí, tus clientes pueden pagar con Mercado Pago desde la tienda. El pedido te queda registrado en el panel para que lo prepares y lo despaches.',
        'turnos' => 'Sí, está incluido: la web puede tener turnos online, donde tus clientes eligen el día y el horario y la reserva te llega directo. No se paga aparte.',
        // "Sería para turnos señado?" (Pablo, 19-oct, a una masajista): la seña va en la web con reservas, que sale lo mismo que una tienda.
        'turnos_sena' => 'Sí. En esa opción la persona elige día y horario desde la web y deja una seña para confirmar el turno. Incluye el sistema de turnos, calendario, panel para administrar horarios y reservas, y Mercado Pago para cobrar la seña desde la web.',
        'usuarios' => 'Sí, está incluido: la web puede tener usuarios, así tus clientes se registran y entran con su cuenta. No se paga aparte.',
        'estadisticas' => 'Sí: la tienda y la plataforma de cursos traen estadísticas de visitas y ventas en el panel. En el sitio profesional y la inmobiliaria te conectamos Google Analytics.',
        'estadisticas_tienda' => 'Sí, tu panel trae estadísticas: cuánta gente entra por día, desde qué dispositivo y de dónde llega, qué se mira más y cuánto vendés.',
        'estadisticas_sitio' => 'Sí: te vinculamos Google Analytics, así ves cuánta gente entra a la web, de dónde llega y qué mira.',
        'baja_del_plan' => 'El mensual no tiene permanencia: lo das de baja cuando quieras desde Mercado Pago. La web funciona mientras el plan esté activo.',
        'cuenta_mercado_pago' => 'No hace falta tener cuenta de Mercado Pago: el plan mensual se paga por Mercado Pago, pero te podés suscribir con cualquier tarjeta, sin cuenta.',
        'plan_es_servicio' => 'Entonces te conviene el anual: lo pagás una vez por año{precio_un_solo_pago} e incluye lo mismo que el mensual.',
        'un_solo_pago' => 'Sí: con el plan anual pagás una vez por año{precio_un_solo_pago}, y sale menos que doce meses del plan mensual. Incluye lo mismo: hosting, dominio, mantenimiento y soporte.',
        'web_propia' => 'Con el pago único{precio_web_propia}, pagás la web una sola vez y el código queda tuyo al abonar el total. Incluye hosting y dominio el primer año; el mantenimiento es aparte y opcional, por {mantenimiento_mes}.',
        // Pablo, 9-oct (noche): "hosting incluido, pero si quiere todo a su nombre, es aparte".
        'hosting_pago_unico' => 'Con el pago único, el hosting y el dominio van incluidos el primer año y los gestionamos nosotros. Si querés tenerlos a tu nombre, se contratan aparte.',
        // Las que faltaban según las charlas del 11-sep al 2-oct (2-oct).
        // Sin «Sí,» adelante: a «el plan 2 cómo sería?» le contestaba «Sí,…» (Omar, 5-nov 13:42).
        'mensual' => 'El mensual se paga todos los meses por Mercado Pago y no tiene permanencia: la web queda activa mientras lo mantengas.',
        // Pablo, 10-nov: «se actualiza al año pero no hace falta decirlo, solo si preguntan». Antes iba pegado al final de `mensual`.
        'actualizacion_precio' => 'El valor se actualiza una vez al año.',
        /* 10-dic (Pablo: «arreglalo!», las preguntas frecuentes sin respuesta oficial): antes decía solo
         * «el mensual se paga por Mercado Pago con cualquier tarjeta» a quien preguntaba por cuotas. Lo de
         * las cuotas es lo que ya dicen sus mensajes del 26-sep (respuestas rápidas «Arranque y pagos»),
         * los términos y las páginas pago/unico*: el pago único, en cuotas con intereses; el anual, por
         * transferencia o con tarjeta; el mensual, suscripción de Mercado Pago. Cuotas sin interés → Pablo.
         * 11-dic (Pablo): el mensual también por transferencia, si la pide («solo lo sacamos del enlace»). */
        'cuotas' => 'Sí, el pago único se puede pagar en cuotas con intereses, con tarjeta. El anual se paga por transferencia o con tarjeta, y el mensual con la suscripción de Mercado Pago o por transferencia.',
        // Pablo, 9-oct (noche): se transfiere con el primer pago.
        'dominio_a_nombre' => 'Sí, el dominio puede quedar a tu nombre: te lo transferimos con el primer pago.',
        // Pablo, 10-nov: «que se puede usar ese, pero el precio no cambia (no aclarar lo del precio, solo si pregunta)».
        'dominio_propio' => 'Sí, se puede usar el dominio que ya tenés.',
        'dominio_propio_precio' => 'El precio no cambia por usar tu dominio.',
        'que_es_dominio' => 'El dominio es la dirección de tu web, por ejemplo www.tunegocio.com.ar. Va incluido y el nombre lo elegís vos.',
        // "Renovación de hosting y dominio, no sé qué vendría a ser eso" (10-oct: el bot explicaba el dominio y no el hosting, y se callaba).
        'que_es_hosting' => 'El hosting es el servidor donde se guarda tu web para que esté online todo el día, y el dominio es su dirección (por ejemplo tunegocio.com.ar). Los dos van incluidos en el plan y los renovamos nosotros.',
        'demo_gratis' => 'No tiene costo ni compromiso: es un primer diseño para que veas cómo quedaría tu web antes de decidir.',
        // "Cuánto tarda la demo?" (1-nov, charla en vivo): sin esta respuesta GPT la pasaba a Pablo y
        // el chat quedaba en control manual para siempre. Plazo de Pablo: "La entregamos en menos de 24 hs".
        'demo_tiempo' => 'La demo la entregamos en menos de 24 hs desde que nos pasás los datos, sin costo ni compromiso. Si después avanzamos, la web completa queda lista en menos de 7 días.',
        'alternativas' => 'Son alternativas, elegís una sola: no se suman. Las dos incluyen el mantenimiento.',
        'plataformas' => 'No usamos Tiendanube, Shopify ni WordPress: te hacemos tu propia web a medida, con funciones parecidas (panel, carrito, Mercado Pago), y la armamos nosotros.',
        'recomendar_plan' => 'Si querés arrancar con poca inversión, el mensual; si preferís pagar una vez por año, el anual, que sale menos que doce meses.',
        /* Las que faltaban en las dudas reales del 4 al 10-oct, con las respuestas
         * de Pablo (10-oct): cambios extra "10.000 por mes para 3 cambios
         * mensuales, y en anual 60 mil más"; el traspaso "no cuesta, puede seguir
         * pagando el mantenimiento y renovación de hosting y dominio"; pasarse al
         * pago único "se puede y no se descuenta"; el anual "transferencia,
         * tarjeta, mercadopago"; videos y horarios de entrega, sí; el logo en otra
         * versión "lo tienen que dar ellos"; publicidad en la web, con panel. */
        'cambios_extra' => 'Sí: sumando $10.000 por mes tenés 3 cambios por mes. En el plan anual son $60.000 más por año.',
        'traspaso' => 'El traspaso no tiene costo: cuando se cumple el plazo de tu plan, el código pasa a tu nombre sin pagar nada extra. Después podés seguir con el mantenimiento y la renovación del hosting y el dominio por {mantenimiento_mes}.',
        'pasar_pago_unico' => 'Sí, cuando quieras podés pasarte al pago único{precio_web_propia}. Lo que ya pagaste del plan no se descuenta.',
        // 11-dic (Pablo: «si pide transferencia, sí se hace por transferencia; solo lo sacamos del enlace»).
        'medios_pago' => 'El anual lo podés pagar por transferencia, con tarjeta o por Mercado Pago. El mensual es una suscripción de Mercado Pago, con cualquier tarjeta, o por transferencia.',
        'videos' => 'Sí, se pueden poner videos en la web.',
        // 2-dic (Pablo, a la florería de Lolo, que también preguntaba por la fecha): antes solo las franjas horarias.
        'horarios_entrega' => 'Sí, podemos incluir la elección de fecha y franja horaria de entrega, según los días y horarios que manejes.',
        /* 2-dic: la florería de Lolo (5491149480527) mandó 7 preguntas al aceptar la demo y el bot la
         * pasó a Pablo porque la renovación del pago único y la fecha de entrega no tenían respuesta
         * aprobada. Las que faltaban, con lo que le contestó Pablo, tal cual. */
        /* 12-dic: con lo que le contestó Pablo a Eneven Grey (11-dic, «A qué se refieren con "después se
         * renuevan"»), con sus palabras y corto (260 como mucho, regla del 2-oct): para qué son los
         * {precio_unico}, qué es cada servicio y cuánto sale renovarlos. */
        'renovacion_pago_unico' => 'Los {precio_unico} del pago único son por crear la web y entregártela. Incluye el primer año de hosting (donde se guarda la web) y dominio (su dirección, como tunombre.com.ar). Después se renuevan para mantenerla online: hoy unos $70.000 por año entre los dos.',
        'zonas_envio' => 'Sí, podemos configurar zonas de envío con sus respectivos costos.',
        'pedidos_aviso' => 'Los pedidos quedan registrados en tu panel y te llegan por mail.',
        /* 10-dic (Pablo): «lo de sin permanencia es que pueden cancelar cuando quieren, luego de 18 meses
         * pueden reclamar el código de la web e irse con otro». Antes chocaba «permanencia de 18 meses»
         * con el mensual «sin permanencia», y pasaba los 260 caracteres. */
        'trasladar_web' => 'Con el pago único, la web y el código quedan en tus manos y podés trasladarla a otro proveedor. El mensual no tiene permanencia: lo cancelás cuando quieras, y después de 18 meses podés reclamar el código de la web e irte con otro proveedor.',
        'logo_version' => 'La versión del logo (por ejemplo en blanco y negro) nos la tenés que pasar vos: usamos el logo tal como nos lo mandás.',
        'banners_publicidad' => 'Sí, con el plan con panel podés tener espacios de publicidad en la web y cambiar los banners vos mismo desde el panel.',
        /* Después de la demo (Pablo, 1-nov): sus respuestas de los chats del
         * 4-oct al 1-nov, tal cual. Solo las pide el flujo comercial en la etapa
         * post-demo (wabot_comercial_info_claves_postdemo); el rastro de cada una
         * está en wabot_info_clave_tiene_rastro (engine.php). */
        'google_difusion' => 'La web va a tener su propio link, que podés compartir por WhatsApp, Instagram, Facebook o donde quieras. También la dejamos preparada e indexada para Google, sin costo adicional, aunque la posición y el tiempo en aparecer dependen de Google',
        'dominio_com_ar' => 'La diferencia es que el .com.ar está orientado a Argentina, mientras que el .com es internacional. Los dos funcionan igual para tu web y ambos pueden aparecer en Google. El .com.ar está incluido en el plan sin costo adicional; el .com tiene un costo aparte',
        // Pablo, 1-nov: no es un mes de gracia; se espera hasta 15 días y la fecha de renovación no se corre.
        'dejo_de_pagar' => 'Si cancelás el plan mensual, la web deja de estar publicada al terminar el período pagado. Si un mes te atrasás, te esperamos hasta 15 días y la fecha de renovación se mantiene. Después de 18 meses con el plan activo podés pedir la titularidad del código',
        'cambios_demo' => 'Sí, por supuesto! La demo es una muestra inicial: podemos modificar las imágenes, los colores, los textos y todos los detalles para adaptarla a tu proyecto. Con el primer pago comenzamos con todas las modificaciones y el desarrollo final de la web',
        'comisiones_mp' => 'La comisión es la que cobra Mercado Pago. Si querés que se te acredite al instante cobra algo de 6%; si elegís plazos más largos, por ejemplo recibir la plata a 18 o 35 días, la comisión se reduce',
        'tiempo_entrega' => 'Con el primer pago arrancamos y en menos de 7 días dejamos la web terminada y publicada. Durante esos días vamos ajustando todos los detalles que quieras',
        'material_web' => 'Para empezar necesitaría tus datos reales para reemplazar lo de la demo: logo si tenés, fotos, WhatsApp, horarios, ubicación y lo que quieras agregar. No hace falta tener todo listo: con el primer pago arrancamos y me vas pasando el material cuando lo tengas',
        /* Las preguntas frecuentes que no tenían respuesta oficial (revisión del 10-dic; Pablo: «arreglalo!»).
         * Cada una armada SOLO con lo que ya estaba dicho; la fuente al lado. Las que no tenían dato
         * (horario de atención, cuántas secciones o páginas, si se firma contrato) las contestó Pablo el 11-dic.
         * - sena: tipos[].sena (anual, $60.000) y tipos[].sena_unico ($80.000 sitio / $100.000 resto, las
         *   páginas pago/unico240 y unico330); el mensual arranca con el primer mes (términos, «No hay pago
         *   inicial»). Si cambia sena_unico en tipos, cambiar acá también (no hay marcador {sena_unico}). */
        'sena' => 'Con el anual arrancás con una seña de {sena} y el resto se paga al terminar la web. Con el pago único, la seña es de $80.000 en el sitio profesional y de $100.000 en el resto. El mensual no lleva seña: arrancás con el primer mes.',
        // Pablo, 11-dic: «si pide transferencia, sí se hace por transferencia; solo lo sacamos del enlace» (las páginas
        // pago/mensual* son solo suscripción desde el 8-dic). El día que se renueva le llegan los datos (renovacion_por_fuera).
        'mensual_transferencia' => 'Sí, el mensual también se puede pagar por transferencia: el día que se renueva te pasamos los datos y nos mandás el comprobante por acá. Si preferís, está la suscripción de Mercado Pago, que se debita sola.',
        // Pablo, 26-sep (respuestas rápidas «Dominio y hosting»): «contratás el mantenimiento por {mantenimiento_mes},
        // que ya incluye esa renovación»; qué cubre el mantenimiento, de los términos.
        'mantenimiento_pago_unico' => 'Con el pago único, el mantenimiento es opcional, por {mantenimiento_mes}, y ya incluye la renovación del hosting y el dominio, además de las actualizaciones, el arreglo de errores y el soporte.',
        // La de siempre (Pablo, 15-sep), ahora también como respuesta oficial.
        'devolucion' => $devolucion,
        // Términos y condiciones (gokywebs.com/terminos): «1 cambio por mes, que puede ser un cambio grande y no solo
        // un retoque: textos, imágenes, modificar o agregar secciones», y no incluye «rehacer el diseño desde cero».
        'cambio_mes' => 'El cambio por mes puede ser grande y no solo un retoque: textos, imágenes, modificar una sección o sumar una nueva. Lo que no entra es rehacer el diseño de la web desde cero.',
        // Las páginas de pago: «Todas las condiciones están en los términos y condiciones» (gokywebs.com/terminos).
        // Pablo, 11-dic: «no se firma un contrato».
        'condiciones' => 'No se firma un contrato: las condiciones quedan por escrito en nuestros términos y condiciones, en gokywebs.com/terminos. Ahí está qué incluye cada modalidad, cómo se paga, la baja y de quién es la web.',
        // Términos: «o el plan anual no se renueva, la web deja de estar publicada»; la reactivación con el pago,
        // de Pablo (30-nov, plantilla web_dada_de_baja_reactivar).
        'no_renueva_anual' => 'Si no renovás el anual, la web deja de estar publicada, porque el hosting, el dominio y el mantenimiento salen del plan. Cuando quieras la reactivás haciendo el pago.',
        // Pablo, 11-dic: «de 9 a 22 h, y los fines de semana también».
        'horario_atencion' => 'Respondemos de 9 a 22 h, y los fines de semana también.',
        // Pablo, 11-dic: la web «puede tener hasta 10» secciones.
        'secciones' => 'La web puede tener hasta 10 secciones, según lo que necesites mostrar.',
    ],
    'leer_imagenes' => true,
    /* Atención automática posterior al precio (postprecio.php, 1-oct). El 2-oct
     * a la mañana se apagó ("el bot no contesta muy bien las preguntas": las
     * respuestas eran largas) y a la tarde Pablo pidió que conteste las
     * preguntas más comunes antes y después del precio: vuelve prendida, con
     * las respuestas cortas de `info` y ejemplos reales de cada consulta
     * (consultas-ejemplos.php). Lo que no es común queda para Pablo y el sí a la
     * demo manda el formulario. Con false contesta wabot_oferta_diseno_responder()
     * (redactor.php): solo el sí a la demo. Se apaga desde Ajustes del panel. */
    'postprecio_activo' => true,
    /* Bot después de la demo (Pablo, 1-nov): el flujo comercial (comercial.php)
     * sigue conversando y vendiendo después del formulario completo y después
     * de entregar la demo (etapa post-demo: modelo elegido, link de pago, datos
     * de transferencia, cambios, dudas, "ya pagué"). Con false, lo de siempre:
     * el formulario completo apaga el bot en el chat, Presentar toma el control
     * y lo que llega después lo contesta Pablo. Arranca APAGADO: se prende desde
     * Ajustes del panel. Ver wabot_postdemo_bot_activo(). */
    'bot_postdemo_activo' => false,
    /* Bot hasta la demo (Pablo, 11-nov): con los datos de la demo recibidos el
     * bot sigue en el chat (acusa lo que manda y contesta lo simple) hasta que se
     * entrega la demo. Ver wabot_bot_hasta_demo_activo(). */
    'bot_hasta_demo' => true,
    /* Solo bienvenida (Pablo, 3-oct): en la charla el bot solo saluda al que
     * escribe por primera vez y el resto lo contesta Pablo. Formularios,
     * demos, plantillas y avisos automáticos siguen. Se apaga desde Ajustes
     * del panel y vuelve todo lo de antes. Ver wabot_solo_bienvenida_turno(). */
    'solo_bienvenida' => true,
    // Texto de Pablo del 4-oct; sale a los 30 s del primer mensaje (demora_bienvenida).
    'bienvenida' => 'Hola cómo estás? Para poder asesorarte y darte un precio adecuado, por favor contanos brevemente a qué te dedicás, o para qué necesitarías una web',
    'demora_bienvenida' => 30,
    'ia_proveedor' => 'openai',
    'openai_modelo' => 'gpt-6-sol',
    /* Flujo comercial unificado (plan del 9-oct-2026, wabot/comercial.php):
     * GPT Sol interpreta la charla con contexto, redacta una propuesta breve
     * adaptada al negocio, contesta las dudas con las respuestas oficiales y
     * avanza hasta mandar el formulario. Tres modos (Ajustes → IA):
     *   - off: como hasta ahora (solo bienvenida + lo que ya había).
     *   - sugerencias: el bot NO contesta (salvo la bienvenida); por cada
     *     mensaje del cliente prepara una respuesta que solo ve Pablo en el
     *     panel, que la manda, la edita o la descarta (sugerencias.php).
     *   - auto: contesta solo con ese flujo. Se decide después de las pruebas.
     * Arranca en off: la activación no es un efecto colateral del deploy. */
    'flujo_comercial' => 'off',
    /* Una cotización ya dada se mantiene aunque la lista haya bajado (Pablo,
     * 9-oct: "si el cliente ya recibió una cotización, se mantiene el precio
     * anterior incluso si la tarifa actual es menor"). Con false vuelve la regla
     * del 26-sep (vale la lista si es más baja, wabot_monto_menor). */
    'cotizacion_conservar' => true,
    /* Los bloques aprobados por Pablo para el flujo comercial (plan del 9-oct).
     * La secuencia de la cotización son TRES mensajes separados: la propuesta
     * breve (la redacta el modelo, adaptada al negocio), los planes del bloque
     * que corresponde (anual primero) y la oferta de la demo. El sí se lleva
     * `prediseno_link` (el formulario). {anual} y {mensual} los resuelve
     * wabot_comercial_planes_texto() con los montos de ESA charla.
     * 26-oct (Pablo): el pago único va primero y después la suscripción con los
     * dos planes (1 pago único, 2 anual, 3 mensual). Una cotización congelada
     * sin pago único (las de antes, o la internacional) sale con los de
     * *_sin_unico, que son los textos de hasta hoy. */
    'comercial' => [
        'planes_informativa' => "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\nPor suscripción, con dos opciones:\n2) Plan anual: {anual}\n3) Plan mensual: {mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Adaptada para celular\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
        'planes_panel' => "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\nPor suscripción, con dos opciones:\n2) Plan anual: {anual}\n3) Plan mensual: {mensual}\n\nLos dos planes incluyen todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
        'planes_informativa_sin_unico' => "Podés elegir entre dos planes:\n\n1) Plan anual: {anual}\n2) Plan mensual: {mensual}\n\nAmbos incluyen todo:\n✓ Desarrollo completo de la web\n✓ Adaptada para celular\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
        'planes_panel_sin_unico' => "Podés elegir entre dos planes:\n\n1) Plan anual: {anual}\n2) Plan mensual: {mensual}\n\nAmbos incluyen todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
        'oferta_demo' => 'Si te interesa, te preparamos una demo gratis para que veas cómo quedaría tu web antes de decidir. Querés que la armemos?',
        /* 2-dic (revisión de las charlas de diciembre): a una consulta nueva que no nombra una modalidad,
         * primero el mensual del alcance que le corresponde con lo que incluye, y en el mismo mensaje el
         * anual y el pago único (no se esconden ni cambian de precio: los montos salen de `tipos`, como
         * siempre). Si pregunta por el pago único va el bloque del 14-nov, que lo trae primero; si
         * pregunta por el anual, `anual`. Con planes_orden = 'unico' vuelve siempre el bloque del
         * 14-nov. TEXTOS MÍOS, no de Pablo: armados con sus condiciones (sin permanencia, sin cargo
         * aparte por crearla, el primer pago arranca el desarrollo, qué incluye cada modalidad). */
        'planes_orden' => 'mensual',
        'planes_mensual' => [
            /* 12-dic (Pablo: «lo que más me preocupa es que la gente no entiende los precios»): el último
             * párrafo decía «o con un pago único de $240.000, que incluye el primer año de hosting y dominio
             * (después se renuevan y el mantenimiento es opcional)». Lo leían como un pago por la página más
             * el mensual («Entonces sería 240.000 por la página?», «hay un precio de 15 mil y otro de 30 mil»),
             * o como lo mismo que el anual («330.000 es el mismo servicio que pagar 190.000»), y preguntaban
             * qué se renueva. Ahora las otras dos van como opciones en lugar de esa, que no se suman, y el
             * pago único dice qué se renueva y cuánto, con lo que contestó Pablo a mano (11-dic). */
            'mensual' => "Tu {web} sale {mensual} por mes, sin permanencia mínima.

Incluye {incluye}. No hay un cargo aparte por crearla: con el primer pago arrancamos con la personalización y el desarrollo completo.

En lugar del mensual también podés elegir una de estas opciones (no se suman):
• Plan anual: {anual} por año, con lo mismo incluido
• Pago único: {unico} una sola vez y la web queda tuya. Incluye el primer año de hosting y dominio; después se renuevan, hoy unos $70.000 por año entre los dos, y el mantenimiento con nosotros es opcional",
            'anual' => "Tu {web} con el plan anual sale {anual} por año.

Incluye {incluye}. Con el primer pago arrancamos con la personalización y el desarrollo completo.

En lugar del anual también podés elegir una de estas opciones (no se suman):
• Plan mensual: {mensual} por mes, sin permanencia mínima, con lo mismo incluido
• Pago único: {unico} una sola vez y la web queda tuya. Incluye el primer año de hosting y dominio; después se renuevan, hoy unos $70.000 por año entre los dos, y el mantenimiento con nosotros es opcional",
            'incluye_informativa' => 'desarrollo completo, adaptada para celulares, preparada para Google, hosting, dominio, mantenimiento, soporte y un cambio por mes',
            'incluye_panel' => 'desarrollo completo, panel para autogestionar contenido, hosting, dominio, mantenimiento, soporte y un cambio por mes',
        ],
        /* Pidió el precio nombrando el alcance («una tienda online autogestionable», «solo con el botón de
         * WhatsApp») sin haber contado qué vende: se le pasa ese precio y después va esta pregunta, en
         * el lugar de la oferta de la demo (que no se ofrece sin saber el negocio). Texto mío. */
        'pregunta_negocio_alcance' => 'Te consulto, qué vendés o a qué te dedicás? Así vemos si hay algo puntual de tu rubro que haya que sumarle.',
        /* Volvió a pedir el precio y ya había contado de qué va su proyecto, pero no alcanza para saber
         * qué web le corresponde: en vez de repetirle «a qué te dedicás?», los dos valores de referencia
         * (de `tipos`) y la única pregunta que cambia el presupuesto. Texto mío. */
        'precio_referencia' => 'Como referencia: una web profesional sin panel sale {mensual_sin_panel} por mes y una completa con panel (tienda, turnos o cursos) {mensual_con_panel} por mes; también hay plan anual y pago único. Para decirte cuál te corresponde: necesitás que la gente compre o reserve desde la web, o solo que te contacte?',
        /* Ejemplos por rubro (contexto-comercial.php): {ejemplos} son trabajos del portfolio
         * (portfolio/data.js, estado online) que coinciden con el rubro. Si no hay ninguno, se dice
         * sin afirmar que nunca se hizo. Textos míos. */
        'ejemplos_rubro' => 'Sí, mirá: {ejemplos}. Son trabajos que entregamos. Hay más en gokywebs.com/portfolio',
        'ejemplos_sin_rubro' => 'De ese rubro puntual no tengo un ejemplo a mano para pasarte ahora. En gokywebs.com/portfolio hay webs que ya entregamos, y si querés te armamos sin cargo una demo para tu negocio, así ves cómo quedaría.',
        /* Proyectos que cobran a clientes del exterior (PayPal u otra pasarela):
         * $40.000 por mes (Pablo, 9-oct a la noche). El anual sale del caso que
         * Pablo cotizó así y lo confirmó el 9-oct: $240.000. Sin pago único:
         * si lo pide, lo ve Pablo. Desde el 26-oct el bot ya no lo cotiza
         * ("internacional lo sacamos de opción, eso lo doy yo"): pasa a Pablo.
         * Los montos quedan para las charlas que ya lo tenían. */
        'internacional' => ['mensual' => '$40.000', 'anual' => '$240.000'],
        'planes_internacional' => "Podés elegir entre dos planes:\n\n1) Plan anual: {anual}\n2) Plan mensual: {mensual}\n\nAmbos incluyen todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Cobros internacionales (PayPal u otra pasarela)\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
        // Debajo de los planes *_sin_unico, solo si pidió comprar la web, el código propio o no tener suscripción (plan del 9-oct).
        'pago_unico' => 'Y si preferís comprarla, está el pago único: {unico}. Pagás la web una sola vez y el código queda tuyo al abonar el total.',
        // Si el modelo no dejó una pregunta usable para saber el negocio.
        'pregunta_negocio' => 'Te consulto, a qué te dedicás o qué vendés?',
        /* La propuesta breve la redacta el modelo (adaptada al negocio, estilo
         * de los chats de Pablo). Si no pasa la red (montos, links, promesas),
         * sale la fija de la solución. */
        /* Con la web como herramienta (Pablo, 9-oct: automatizar ventas, ordenar
         * pedidos, profesionalizar y aprovechar el tráfico de redes, Google,
         * WhatsApp o publicidad, sin prometer que la web sola trae clientes). */
        'propuesta_fija' => [
            'informativa'  => 'Perfecto, te podemos armar una página web profesional para mostrar tus servicios, con toda tu información y el contacto directo a tu WhatsApp, así aprovechás mejor a la gente que te llega por redes, Google o recomendaciones',
            'informativa_panel' => 'Perfecto, te podemos armar una página web profesional para mostrar tus servicios, con un panel para que cambies vos los textos y las fotos cuando quieras y tengas tu información siempre al día',
            'tienda'       => 'Perfecto, te podemos armar una tienda online para que la gente vea tus productos, compre y pague desde la web, y los pedidos te queden ordenados en tu panel sin que estés pendiente del celular',
            'catalogo'     => 'Perfecto, te podemos armar un catálogo online con todos tus productos, con fotos y precios, donde la gente arma su pedido y te llega directo y ordenado a tu WhatsApp. Los productos los manejás vos desde un panel',
            'cursos'       => 'Perfecto, te podemos armar una web para tus cursos, con el programa, las fechas y la inscripción desde ahí, así la gente tiene toda la información sin que respondas cada consulta a mano',
            'inmobiliaria' => 'Perfecto, te podemos armar una web inmobiliaria para publicar tus propiedades con fotos y buscador, así la gente que te llega por redes o carteles ve todo y te consulta directo',
            'reservas'     => 'Perfecto, te podemos armar una web con tus servicios y la reserva de turnos online, para que tus clientes elijan día y horario solos y tengas la agenda ordenada sin coordinar cada turno por mensaje',
        ],
        /* La pregunta de los turnos queda pendiente hasta que la conteste (Pablo,
         * 9-oct): si pregunta otra cosa y el modelo igual quiere cotizar, sale
         * esto (la pregunta de Pablo en sus chats) y no los planes. */
        'pregunta_turnos' => 'Y te consulto: querés que la gente solamente te escriba por WhatsApp o también que pueda reservar turnos desde la página?',
        /* Charlas del 26/27-oct (al pasar la charla a Pablo el bot sigue en
         * silencio: Pablo, 27-oct, "que se siga callando").
         * "No puedo abrir el link" con el formulario mandado (Sabrina, Instagram): se
         * reenvía el mismo link en vez de callarse. {link} es obligatorio. */
        'link_no_abre' => 'Probá con este link; si no se abre al tocarlo, copialo y pegalo en el navegador: {link}',
        /* Eligió un plan después de los precios ("Hoy debería ser plan mensual"): es
         * aceptar la demo. Va antes del formulario; {plan} = mensual / anual / pago único. */
        'plan_elegido' => 'Perfecto, anotamos el {plan}',
        /* Si en cambio pregunta el precio sin contestarla, los dos precios, como
         * Pablo el 9-oct ("Si tiene un costo" → "Es otro plan si incluye
         * reservas" / "Sin reservas podés elegir…" / "Con reservas quedaría en:"). */
        'dos_planes_intro' => 'Es otro plan si incluye reservas',
        'sin_reservas' => 'Sin reservas',
        'con_reservas' => "Con reservas quedaría en:\n\n1) Pago único: {unico}\n2) Plan anual: {anual}\n3) Plan mensual: {mensual}",
        /* Dos webs distintas para el mismo cliente (Pablo, 10-oct): la suma de las
         * dos con $10.000 menos por mes y $50.000 menos por año (20+20 → 30,
         * 20+30 → 40, 30+30 → 50; 140+140 → 230, 140+190 → 280, 190+190 → 330). */
        'dos_webs_descuento' => ['mensual' => 10000, 'anual' => 50000],
        'dos_webs_planes' => "Por las dos webs ({webs}) quedaría en:\n\n1) Plan anual: {anual} por las dos (en vez de {anual_lista})\n2) Plan mensual: {mensual} por mes por las dos (en vez de {mensual_lista})\n\nCada una incluye todo lo de su plan: desarrollo completo, preparada para Google, un cambio por mes, renovación de hosting y dominio, actualizaciones y soporte técnico",
        // Cuántos mensajes recientes ve el modelo enteros (lo anterior va resumido) y el tope de mensajes propios por turno. 27-oct: 30 → 20 (gasto).
        'historial' => 20,
        'max_mensajes' => 2,
        // Segundos entre cada mensaje cuando Pablo manda una sugerencia de varios (9-oct: "un delay de 4 segundos entre cada uno").
        'demora_entre_sugeridos' => 4,
        /* El revisor lee cada respuesta antes de que salga (9-oct: "que pueda
         * autodarse cuenta de que está desviándose… o si se saltea respuestas").
         * Una llamada más por turno; false lo apaga. */
        'revisor' => true,
        /* Después de la demo (Pablo, 1-nov): los bloques fijos de la etapa
         * post-demo, con sus frases de los chats del 4-oct al 1-nov tal cual. Los
         * monta el código (wabot_comercial_construir): {link} es la página de
         * pago/ que cobra los montos de ESTA charla (si no hay una, el link lo
         * manda Pablo), {sena} y {saldo} salen de la cotización congelada. */
        'postdemo' => [
            'pregunta_modelo' => 'Cuál de los dos modelos te gustó más?',
            /* Desde el 2-nov el formulario no pregunta la forma de pago (Pablo): si
             * todavía no la eligió, va esto en vez del link, una vez. Cada grupo de
             * la prueba de precios tiene la suya (ab_precios); en B, ninguna. */
            // 3-nov: anual o mensual, nada más (antes también el pago único).
            'pregunta_modalidad' => 'Para pasarte el link de pago, preferís el plan anual o el plan mensual?',
            'modelo_elegido' => 'Perfecto, tomamos el modelo {modelo}',
            // Pablo, 2-nov: todos los links de pago arrancan igual («Te paso el enlace donde están…»).
            // 10-dic (Pablo: «siempre menos de 7 días»): antes «que no demora más de 7 días».
            'link_mensual' => "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: {link}",
            'link_anual' => "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nPara arrancar con todas las modificaciones son {sena} y el resto ({saldo}) se paga al finalizar la web, que demora menos de 7 días: {link}",
            'link_unico' => "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nPara arrancar con todas las modificaciones son {sena} y el resto ({saldo}) se paga al finalizar la web, que demora menos de 7 días: {link}",
            // Modelo B de la prueba de precios (31-oct): un solo pago inicial, sin seña ni saldo.
            'link_inicial' => "Te paso el enlace donde están todos los detalles del servicio y los datos para el pago\n\nUna vez realizado el pago queda activo y avanzamos con las modificaciones y el desarrollo completo: {link}",
            // Si no quiere Mercado Pago o pide el alias / CBU: los mismos datos que figuran en las páginas de pago/.
            'transferencia_cbu' => "Te paso los datos para la transferencia:
Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Una vez realizada la transferencia, mandame el comprobante por acá y arrancamos con las modificaciones",
        ],
    ],
    'mantenimiento_planes' => [
        'landing' => [
            'precio' => '$20.000',
            'link' => 'gokywebs.com/planmensual/sitioprofesional',
        ],
        'otros' => [
            'precio' => '$30.000',
            'link' => 'gokywebs.com/planmensual/tienda',
        ],
    ],
    'media_recibida' => 'Me llegó tu archivo y queda guardado en la conversación. Si querés, contame en un mensaje de qué se trata así lo tengo en cuenta.',
    'mensaje_cliente_existente' => 'Perfecto, eso lo sigue el desarrollador directamente: le paso tu mensaje ahora y te escribe por acá a la brevedad.',
    'mensaje_laboral' => 'Gracias por escribir. Las propuestas para sumarse al equipo las ve el desarrollador directamente: le paso tu mensaje y, si hay algo, te contesta por acá.',
    /* El conocido, el que trae a otro cliente, el referido (26-sep): Xavier
     * entró con "Pablo amigo, cómo va?" y "te acordás que le hicimos un sitio
     * web a Gabriela" y recibió los planes como un cliente nuevo. No se le
     * vende: se le avisa quién contesta y lo sigue Pablo (sin nombrarlo: ningún
     * texto del bot lleva nombre propio). */
    /* Nunca el precio ni el primer diseño sin saber QUÉ vende o A QUÉ se
     * dedica (Pablo, 28-sep: "ofrece la muestra gratis sin saber qué quiere el
     * cliente, eso es gravísimo"). Se pregunta una vez, según el tipo que ya
     * eligió; con la respuesta se cotiza. Ver wabot_negocio_conocido(). */
    'pide_negocio' => [
        // Sin preguntas secas (Pablo, 2-oct: "'Qué productos vendés?' es muy agresiva, tiene que ser 'Te consulto, qué productos vendés?'").
        'ecommerce'    => 'Te consulto, qué productos vendés?',
        'landing'      => 'Te consulto, a qué te dedicás o qué servicios ofrecés?',
        'elearning'    => 'Te consulto, de qué son tus cursos? Los das online o presenciales?',
        'inmobiliaria' => 'Te consulto, qué tipo de propiedades publicás?',
        'dos'          => 'Te consulto, a qué te dedicás y qué vendés? Así te paso el valor de las dos webs.',
    ],
    /* Dos webs (Pablo, 28-sep): "cuando un cliente pide 2 webs, ofrecemos 20%
     * de descuento en ambas". Se cotizan las dos juntas y cada una sola. */
    'dos_webs_descuento' => 20,
    'dos_webs' => [
        'intro'    => '{para_quien} te podemos armar las dos webs: {webs}.',
        // Las mismas palabras que el precio de una sola web (29-sep): "Podés elegir 1 de estas 2 modalidades": mensual y anual (3-oct: el pago único no se ofrece). Sin links: las páginas de pago/ cobran una sola web.
        'descuento' => "Si hacemos las dos, tenés un {descuento}% de descuento en ambas. Podés elegir 1 de estas 2 modalidades:\n\n1. Mensual: {mensual} por mes por las dos (en vez de {mensual_lista}), incluye mantenimiento\n2. Anual: {anual} por año por las dos (en vez de {anual_lista}), incluye mantenimiento",
        'una_sola' => 'Si preferís hacer una sola, {precios_una}.',
        'oferta'   => 'Si te interesa, te preparamos sin cargo un primer diseño de las dos webs, así ves cómo quedarían antes de decidir. Querés que lo armemos?',
    ],
    'mensaje_conocido' => 'Hola! Acá contesta el asistente automático de Gokywebs, que atiende las consultas nuevas. Le paso tu mensaje al desarrollador ahora y sigue él por acá.',
    /* La bienvenida va en dos mensajes (Pablo, 28-sep): el saludo y, aparte,
     * las tres opciones. Ver wabot_apertura_mensajes() y, para leer la
     * respuesta, wabot_menu_contestado(). */
    'menu' => "Hola! Gracias por contactarnos.\nEn Gokywebs hacemos páginas web adaptadas a cada negocio.",
    // Eligió "Algo diferente" sin contar qué: se le pregunta qué tiene en mente.
    'menu_algo_diferente' => 'Contame qué tenés en mente y a qué te dedicás, así te oriento.',
    'menu_opciones' => "Para orientarte mejor, contame qué tipo de web estás buscando:\n- Una web informativa para presentar tu negocio, empresa o servicios\n- Una tienda online para vender productos, cursos o servicios\n- Algo diferente",
    'menu_vuelve' => 'Hola de nuevo, {nombre}. Retomamos tu consulta: contame en qué quedaste pensando o si querés que arranquemos con la web que hablamos la vez pasada.',
    'mixto' => 'Por lo que me contás necesitarías una web que integre {lista} en un mismo lugar, con su panel para administrarlo todo. Eso se puede hacer, pero al combinar varias cosas el precio no sale de la lista: lo arma el desarrollador según lo que necesites.',
    'mixto_pregunta' => 'Lo querés todo integrado, o preferís arrancar por una sola de esas partes y sumar el resto más adelante?',
    'msg_precio' => "Para lo que me contás, te podemos armar {desc}.\n\n{dos_formas}",
    'msg_precio_tras_pitch' => '{dos_formas}',
    'msg_precio_variantes' => [
        "Para lo que me contás, te podemos armar {desc}.\n\n{dos_formas}",
        "En tu caso te podemos armar {desc}.\n\n{dos_formas}",
        "Por lo que me contás, te podemos armar {desc}.\n\n{dos_formas}",
    ],
    'msg_prediseno_oferta' => 'Si te interesa, te preparamos sin cargo un primer diseño de tu web para que veas cómo quedaría antes de decidir. Querés que lo armemos?',
    'msg_prediseno_oferta_variantes' => [
        'Si te interesa, te preparamos sin cargo un primer diseño de tu web para que veas cómo quedaría antes de decidir. Querés que lo armemos?',
    ],
    // El segundo globo del turno del precio: la oferta del primer diseño. Su
    // sí es lo único que el bot contesta después (con el formulario).
    'msg_tres_pasos' => 'Si te interesa, te preparamos sin cargo un primer diseño de tu web para que veas cómo quedaría antes de decidir. Querés que lo armemos?',
    /* La oferta atada al tipo cotizado (devolución del 26-sep): menos "acción
     * automática", más el negocio del cliente. Mismo arranque ("sin cargo un
     * primer diseño"), mismo "cómo quedaría" y mismo cierre que msg_tres_pasos:
     * es lo que reconocen los detectores. 'catalogo' es el sitio profesional
     * con catálogo. Sin la del tipo, sale msg_tres_pasos. */
    'msg_tres_pasos_por_tipo' => [
        'landing'      => 'Si te interesa, te preparamos sin cargo un primer diseño de tu web, así ves cómo quedaría y cómo se verían presentados tus servicios antes de decidir. Querés que lo armemos?',
        'catalogo'     => 'Si te interesa, te preparamos sin cargo un primer diseño de tu web, así ves cómo quedaría y cómo se vería presentado tu catálogo antes de decidir. Querés que lo armemos?',
        'ecommerce'    => 'Si te interesa, te preparamos sin cargo un primer diseño de tu tienda online, así ves cómo quedaría y cómo se verían presentados tus productos antes de decidir. Querés que lo armemos?',
        'elearning'    => 'Si te interesa, te preparamos sin cargo un primer diseño de tu plataforma de cursos, así ves cómo quedaría y cómo se verían presentados tus cursos antes de decidir. Querés que lo armemos?',
        'inmobiliaria' => 'Si te interesa, te preparamos sin cargo un primer diseño de tu web inmobiliaria, así ves cómo quedaría y cómo se verían publicadas tus propiedades antes de decidir. Querés que lo armemos?',
    ],
    /* Presentación de la demo: el texto de Pablo del 3-nov, igual para todas las
     * webs (el sistema de gestión mantiene el suyo). Los dos modelos van en un
     * mensaje aparte, muestra_presentar_modelos. */
    'muestra_presentar_por_tipo' => [
        'landing' => "Ya está lista la primera propuesta para la web de {negocio}\nPodés verla acá:\n{link}",
        'ecommerce' => "Ya está lista la primera propuesta para la web de {negocio}\nPodés verla acá:\n{link}",
        'inmobiliaria' => "Ya está lista la primera propuesta para la web de {negocio}\nPodés verla acá:\n{link}",
        'elearning' => "Ya está lista la primera propuesta para la web de {negocio}\nPodés verla acá:\n{link}",
        'sistema' => "¡Ya está lista la demo del sistema para {negocio}!\n\nPodés verla acá:\n{link}\n\nLos datos que aparecen cargados son de ejemplo, para que puedas ver cómo se vería la información y cómo se navega entre las pantallas.\n\nMirá el flujo general y cómo está organizada cada vista. Si avanzamos, lo adaptamos a tu operación real.",
        '_default' => "Ya está lista la primera propuesta para la web de {negocio}\nPodés verla acá:\n{link}",
    ],
    // Segundo mensaje de la presentación (Pablo, 3-nov), tal cual lo escribió.
    'muestra_presentar_modelos' => "Hay dos modelos, que se cambian en la parte inferior de la web\nAvisame cual de los dos modelos te gustó más",
    'no_entiendo' => 'No estoy pudiendo entender el mensaje. Cuando puedas, mandame en una línea a qué te dedicás y seguimos por acá.',
    'no_interesa' => 'Perfecto, gracias por escribirnos. Cualquier cosa estamos por acá.',
    'no_texto' => 'No pude abrir eso que me mandaste. Contámelo por mensaje de texto así te ayudo mejor.',
    'objecion_repetida' => 'Dale, sin apuro. Cuando quieras avanzar, acá estoy.',
    'pago_antes_o_despues' => 'El primer diseño es sin cargo: lo ves antes de decidir. Si después querés avanzar, elegís el plan mensual o el anual y arrancamos.',
    'pausa_horas_humano' => 12,
    'pensarlo' => 'Perfecto, tomate el tiempo que necesites. Podés mirar trabajos reales y modelos para comparar con algo concreto.',
    'pensarlo_sin_muestra' => 'Perfecto, tomate el tiempo que necesites. Cualquier duda que te surja mientras tanto, escribime.',
    'pide_llamada' => 'Dale, eso lo hablás directo con el desarrollador: te escribe desde nuestro número de proyectos para coordinar la llamada.',
    'pitch_activo' => true,
    'pitch_otra_idea_2' => 'Te lo pregunto más concreto, así te paso la opción justa: qué querés que pueda hacer la persona que entra a tu web? Escribirte por WhatsApp, reservar un turno, comprar online, o solo ver tu información y tus trabajos?',
    'pitch_otra_idea_variantes' => [
        'Contame qué tenías en mente y lo vemos.',
        'Decime qué habías pensado y lo ajustamos.',
        'Contame qué idea tenías y vemos cómo encararlo.',
    ],
    // `texto` es el cuerpo aprobado en Meta, tal cual: es lo que queda escrito
    // en el chat del panel. Sin él, la plantilla le llegaba al cliente y en el
    // chat no se veía nada (Pablo, 26-sep).
    'plantillas' => [
        'confirmacion_demo_48h' => [
            'nombre' => 'seguimiento_demo_72h',
            'idioma' => 'es_AR',
            'activa' => true,
            'automatico' => true,
            'texto' => 'Hola! Te escribo para saber si pudiste ver la demo que te enviamos. Si hay algo que quieras cambiar, lo podemos ajustar. Cuando puedas, contame qué te pareció',
        ],
        'seguimiento_interesado' => [
            'nombre' => 'seguimiento_interesado',
            'idioma' => 'es_AR',
            'categoria' => 'MARKETING',
            'activa' => true,
            'automatico' => true,
            'texto' => 'Hola, cómo estás?',
        ],
        // Utilidad (2-nov): la demo cuando la ventana de 24 h está cerrada, al
        // presentar (presentar.php): el número del formulario que nunca nos
        // escribió o el que escribió hace más de 24 h. El link
        // gokywebs.com/demo/{slug} va en el cuerpo. Apagada hasta que Meta la apruebe.
        'presentar_demo' => [
            'nombre' => 'demo_lista',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            // Elegido por Pablo (2-nov) para que Meta la acepte como Utilidad: atada al pedido del
            // formulario, sin lo promocional. {{1}} el negocio, {{2}} el slug del link. Sin botón.
            'params' => ['negocio', 'slug'],
            'boton' => [],
            'texto' => "Hola! Te enviamos la primera propuesta para la web de {negocio} que pediste en nuestro formulario.\n\nPodés verla acá:\nhttps://gokywebs.com/demo/{slug}\n\nTiene dos modelos: en la parte inferior podés cambiar de uno a otro. Cuando la veas, contanos por este chat cuál preferís.",
        ],
        // 2-dic (Pablo: «que el alias se pase así: Alias: / CVU: / Nombre:»): las cuatro de cobro
        // (renovacion_por_fuera, cobro_rechazado, cobro_rechazado_ultimo, aviso_pago_48h) son las *_datos,
        // con los datos en renglones. Se crean con plantillas-cobro-datos.php; hasta que Meta las aprueba
        // sigue la guardada con el nombre de antes (wabot_config_load, WABOT_PLANTILLAS_COBRO_VIEJAS).
        // Utilidad (25-oct): el día del cobro, a los del plan mensual que pagan por
        // afuera de Mercado Pago (renovacion.php). Apagada hasta que Meta la apruebe.
        // 11-dic (Pablo: sin «¡»): renovacion_plan_mensual_datos_v2, el mismo texto con «Gracias!». Hasta que Meta la
        // apruebe sigue renovacion_plan_mensual_datos (lib.php, WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS).
        'renovacion_por_fuera' => [
            'nombre' => 'renovacion_plan_mensual_datos_v2',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto'],
            'texto' => "Hola {nombre}, hoy se renueva el plan mensual de {negocio}: {monto}. Podés pagarlo por transferencia a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Después mandanos el comprobante por este chat. Gracias!",
        ],
        // Utilidad (12-nov): el día siguiente al primer cobro rechazado de la suscripción
        // de Mercado Pago, uno solo por cobro (cobros-rechazados.php). Creada por la API
        // el 12-nov (id 3880416228764993), con la opción de pagar por transferencia
        // (Pablo, 12-nov). La primera, cobro_rechazado_plan_mensual, quedó sin usar.
        'cobro_rechazado' => [
            'nombre' => 'cobro_rechazado_cuota_datos',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto'],
            'texto' => "Hola {nombre}, te aviso que Mercado Pago no pudo cobrar la cuota mensual de la web de {negocio} ({monto}). Revisá que la tarjeta tenga fondos o esté vigente: Mercado Pago lo vuelve a intentar en los próximos días. Si querés cambiar el medio de pago, lo hacés desde la app de Mercado Pago, en Suscripciones. Si preferís, también podés pagar por transferencia a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Y mandarnos el comprobante por este chat. Cualquier duda, escribinos por acá.",
        ],
        // Utilidad (23-nov, Pablo: «si vencen todos los intentos, dar opción de pagar con
        // transferencia; si en 48 hs no paga, se da de baja el servicio»): el último intento de
        // cobro de MP (el 4.º) de una renovación (cobros-rechazados.php). Creada por la API el
        // 23-nov (id 1122244223773229). Quedaron sin usar cobro_rechazado_ultimo_intento («hizo
        // hoy») y cobro_rechazado_ultimo_aviso (sin el plazo de 48 h).
        // 30-nov (Pablo: «cuando se hace el último intento de cobro mandar aviso de pagar por afuera y a
        // los 2 días dar aviso de 48hs»): cobro_rechazado_pagar_transferencia, sin el plazo (id
        // 1131035096482550); el de 48 h sale aparte (aviso_pago_48h). cobro_rechazado_final_48h quedó sin usar.
        'cobro_rechazado_ultimo' => [
            'nombre' => 'cobro_rechazado_transferencia_datos',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto'],
            'texto' => "Hola {nombre}, Mercado Pago hizo el último intento de cobrar la cuota mensual de la web de {negocio} ({monto}) y no pudo, así que no lo va a volver a intentar. Para seguir con el servicio, podés pagarla por transferencia a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Después mandanos el comprobante por este chat. Cualquier duda, escribinos por acá.",
        ],
        // Utilidad (23-nov): el aviso de 48 h para pagar. Pagan por afuera: 7 días después del
        // recordatorio sin pago (renovacion.php). Cancelaron la suscripción: el día que se termina
        // lo pago (cobros-rechazados.php). Id 1858750275437889.
        // 30-nov (Pablo: «"Tenés 48 hs para pagarlo…" es muy agresivo… que sea algo más amigable»):
        // pago_pendiente_plan_mensual (id 1836377207599058), mismo plazo dicho como «en los próximos 2 días
        // así la web sigue en línea» y con lugar para pedir más tiempo. aviso_pago_48h quedó sin usar.
        // 30-nov, tarde (Pablo: «7 días y que no sean 48hs si no una semana más»): pago_pendiente_una_semana
        // (id 4709080046079854), «en los próximos 7 días» (WABOT_PLAZO_AVISO_HORAS). pago_pendiente_plan_mensual
        // (2 días) salió solo a Julieta Ledesma, que tiene 48 h por pedido de Pablo.
        // 10-dic (Pablo: nunca «¿» ni «¡» en textos para clientes): pago_pendiente_semana_datos_v2, el mismo
        // texto sin los signos. Hasta que Meta la apruebe sigue pago_pendiente_semana_datos (lib.php,
        // WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS; plantillas-sin-signos.php y data/migrated/sin-signos-aprobadas.json).
        'aviso_pago_48h' => [
            'nombre' => 'pago_pendiente_semana_datos_v2',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto'],
            'texto' => "Hola {nombre}, cómo estás? Te escribimos porque todavía no nos figura el pago del plan mensual de la web de {negocio} ({monto}). Si ya lo hiciste, mandanos el comprobante por acá y lo registramos. Si no, podés transferir a estos datos en los próximos 7 días así la web sigue en línea sin cortes:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Si necesitás más tiempo o pasó algo, contanos y lo vemos juntos. Gracias!",
        ],
        // Utilidad (9-dic, Pablo: «quiero que 1 dia antes de que sea la fecha de dar de baja una web, el bot
        // le mande un mensaje avisándole que mañana se va a dar de baja el servicio»): 24 h antes de que a
        // Pablo le llegue «no pagó, dar de baja» (renovacion.php y cobros-rechazados.php, WABOT_AVISO_BAJA_MANANA_HORAS).
        // Se crea con plantillas-aviso-baja.php; sale cuando Meta la aprueba (data/migrated/aviso-baja-manana-aprobada.json).
        'aviso_baja_manana' => [
            'nombre' => 'baja_servicio_manana',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto'],
            'texto' => "Hola {nombre}, te escribimos porque todavía no nos figura el pago del plan mensual de la web de {negocio} ({monto}). Mañana se da de baja el servicio y la web deja de estar en línea. Si querés que siga, podés transferir hoy a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Y mandarnos el comprobante por este chat. Si ya lo pagaste o pasó algo, escribinos por acá y lo vemos.",
        ],
        // Utilidad (6-dic, análisis de bajas: los que pagan por transferencia se caen en la cuota 2 por
        // olvido; Pablo: «Sí, cambialo»): 2 días antes del cobro de los que pagan por afuera, con el botón
        // para pagarlo con Mercado Pago (pago/?p=<monto>-<código>: la referencia GKY-<código>-REN-… ata el
        // pago al cliente y no lo toma como venta nueva). Se crea con plantillas-recordatorio-pago.php; sale
        // cuando Meta la aprueba (data/migrated/recordatorios-pago-aprobadas.json).
        'recordatorio_pago_previo' => [
            'nombre' => 'renovacion_proxima_link_pago',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'fecha', 'negocio', 'monto'],
            'boton' => ['pago'],
            'boton_texto' => 'Pagar con Mercado Pago',
            'boton_url' => 'https://www.gokywebs.com/pago/?p={{1}}',
            'texto' => "Hola {nombre}, te recordamos que el {fecha} se renueva el plan mensual de la web de {negocio}: {monto}. Podés pagarlo con Mercado Pago desde el botón de abajo, o por transferencia a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Si pagás por transferencia, mandanos el comprobante por este chat. Y si preferís que se cobre solo todos los meses, avisanos y te pasamos el link del débito automático.",
        ],
        // Utilidad (6-dic): 2 días después del cobro, si sigue sin pagar (prometió «ya te transfiero» o no
        // contestó). Mismo botón que la de antes. Antes de esto, el siguiente aviso salía recién a los 7 días.
        // 11-dic (sin «¡»): pago_pendiente_recordatorio_link_v2, mismo texto y mismo botón; hasta que Meta la apruebe
        // sigue pago_pendiente_recordatorio_link (lib.php, WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS).
        'recordatorio_pago_pendiente' => [
            'nombre' => 'pago_pendiente_recordatorio_link_v2',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'monto', 'fecha'],
            'boton' => ['pago'],
            'boton_texto' => 'Pagar con Mercado Pago',
            'boton_url' => 'https://www.gokywebs.com/pago/?p={{1}}',
            'texto' => "Hola {nombre}, todavía no nos figura el pago del plan mensual de la web de {negocio} ({monto}), que se renovó el {fecha}. Si ya lo hiciste, mandanos el comprobante por acá y lo registramos. Si no, podés pagarlo con Mercado Pago desde el botón de abajo, o por transferencia a estos datos:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Cualquier cosa, escribinos por acá. Gracias!",
        ],
        // Utilidad: el servicio quedó dado de baja. Sale al anotar la web en Bajas (webs-bajas.php
        // agregar), con cualquier baja (30-nov, Pablo: «aclarando que la web se puede reactivar cuando
        // desee haciendo el pago»). Id 1851941805928358. La del 23-nov (servicio_dado_de_baja, «como no
        // registramos el pago…», id 1682628993246595) quedó sin usar.
        'servicio_dado_de_baja' => [
            'nombre' => 'web_dada_de_baja_reactivar',
            'idioma' => 'es_AR',
            'categoria' => 'MARKETING',   // Meta la aprobó como Marketing (30-nov)
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'negocio'],
            'texto' => 'Hola {nombre}, te avisamos que el servicio de la web de {negocio} quedó dado de baja y la web dejó de estar en línea. Podés reactivarla cuando quieras haciendo el pago del plan: escribinos por este chat y te pasamos los datos.',
        ],
        // Utilidad (23-nov): el cliente dio de baja la suscripción de MP: ¿seguir por otro medio
        // o dar de baja el servicio?, con hasta cuándo está activo (cobros-rechazados.php). Id 1604971081317123:
        // Meta la aprobó como Marketing, no como Utilidad.
        // 10-dic (sin «¿», como pide Pablo): suscripcion_baja_consulta_v2, pedida otra vez como Utilidad (Meta
        // puede volver a pasarla a Marketing: la marca guarda la que le dé). Hasta que la aprueben sigue
        // suscripcion_baja_consulta (lib.php, WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS).
        'suscripcion_cancelada' => [
            'nombre' => 'suscripcion_baja_consulta_v2',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'fecha'],
            'texto' => 'Hola {nombre}, vimos que se dio de baja la suscripción de Mercado Pago de la web de {negocio}. El servicio sigue activo hasta el {fecha}. Querés seguir con el servicio pagándolo por otro medio, como transferencia, o preferís darlo de baja? Contanos por este chat y lo dejamos resuelto.',
        ],
        // Utilidad (23-nov): se recibió el pago del mes, por suscripción (MP cobró la renovación,
        // cobros-rechazados.php) o por afuera (Pablo marcó «💵 Pagó», renovacion.php). Id 1193109920131896.
        // 11-dic (sin «¡»): pago_recibido_plan_mensual_v2; hasta que Meta la apruebe sigue pago_recibido_plan_mensual.
        'pago_recibido' => [
            'nombre' => 'pago_recibido_plan_mensual_v2',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['nombre', 'monto', 'negocio', 'fecha'],
            'texto' => 'Hola {nombre}, recibimos tu pago de {monto} del plan mensual de la web de {negocio}. El servicio queda al día hasta el {fecha}. Gracias! Cualquier cosa que necesites, escribinos por acá.',
        ],
        // Utilidad (29-oct, "hacer visible lo invisible"): desde el día 1, a cada
        // cliente con mantenimiento, el resumen del mes anterior de su web (webs.php).
        // Sin la línea de errores desde el 1-dic: el de noviembre salió con «🛠️ Errores:
        // 14 detectados, en revisión» y los clientes se asustaron. En Meta esa línea
        // estaba fija en `reporte_mensual_web`, así que es otra plantilla,
        // `resumen_mensual_web` (id 1501361901866167, creada por la API el 1-dic).
        'reporte_mensual_web' => [
            'nombre' => 'resumen_mensual_web',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'mes', 'negocio', 'disponibilidad', 'visitas'],
            'texto' => "Hola {nombre}, te paso el resumen de {mes} de la web de {negocio}:\n✅ Disponibilidad: {disponibilidad}\n👥 Visitas: {visitas}\n\nSi necesitas algo, escribime, saludos!",
        ],
        // Utilidad (10-dic): una vez por ciclo del plan mensual, a los que todavía no usaron el cambio incluido
        // (webs.php, wabot_webs_cambios_correr). Nace APAGADA: se crea en Meta con
        // `php wabot/plantillas-cambios-mes.php crear` y se prende en Ajustes → Plantillas cuando Meta la aprueba.
        'aviso_cambios_mes' => [
            'nombre' => 'aviso_cambios_mes',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio'],
            'texto' => "Hola {nombre}, este mes todavía no pediste ningún cambio en la web de {negocio}. Tu plan incluye uno por mes: textos, fotos, precios, horarios, lo que necesites. Si querés hacer alguna modificación, escribime por acá y lo vemos, saludos!",
        ],
        // 12-dic (Pablo: «que también diga si quieren poner algún diseño navideño»): la misma con la oferta del
        // diseño navideño. La usa wabot_webs_cambios_correr del 1 al WABOT_WEBS_CAMBIOS_NAVIDAD_HASTA de diciembre
        // si está activa; si no, sale la de siempre. Se crea con `php wabot/plantillas-cambios-mes.php crear navidad`.
        'aviso_cambios_navidad' => [
            'nombre' => 'aviso_cambios_navidad',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio'],
            'texto' => "Hola {nombre}, este mes todavía no pediste ningún cambio en la web de {negocio}. Tu plan incluye uno por mes: textos, fotos, precios, horarios, lo que necesites. Y si querés, para estas fiestas le podemos poner un diseño navideño 🎄. Si querés hacer alguna modificación, escribime por acá y lo vemos, saludos!",
        ],
        // Utilidad (29-oct): cuando una web que estuvo caída vuelve a responder (webs.php).
        'web_caida_resuelta' => [
            'nombre' => 'web_caida_resuelta',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => false,
            'automatico' => true,
            'params' => ['nombre', 'negocio', 'desde', 'hasta'],
            'texto' => 'Hola {nombre}, te aviso que la web de {negocio} dejó de responder {desde} y {hasta} ya estaba funcionando otra vez. Lo detectó nuestro monitoreo y quedó registrado. Si ves algo raro, escribinos por acá.',
        ],
        // Utilidad (1-nov): el aviso a Pablo cuando pasaron más de 24 h desde su
        // último mensaje al bot (push.php, wabot_aviso_whatsapp_enviar). El botón
        // es la URL del panel con `?ver={clave}` al final. Creada por la API y
        // aprobada por Meta el 9-nov (id 1108575475137265): hasta ese día no existía
        // y fuera de la ventana no salía nada (32 avisos perdidos en una tarde).
        'aviso_pablo' => [
            'nombre' => 'aviso_pablo_mensaje',
            'idioma' => 'es_AR',
            'categoria' => 'UTILITY',
            'activa' => true,
            'automatico' => true,
            'params' => ['quien', 'texto'],
            'boton' => ['clave'],
            // Va con todos los avisos (un chat sin contestar, un pago, la revisión…): {quien} es el título.
            'texto' => "Aviso del bot: {quien}\n{texto}\nAbrilo en el panel con el botón.",
        ],
        // Marketing, solo a mano desde el chat (21-oct): abre la conversación con un saludo.
        'saludo' => [
            'nombre' => 'saludo',
            'idioma' => 'es_AR',
            'categoria' => 'MARKETING',
            'activa' => true,
            'automatico' => false,
            'texto' => 'Hola, cómo estás?',
        ],
    ],
    'plataformas' => "No la armamos sobre Tiendanube, Shopify o Wix: hacemos tu propia web, a medida. El plan, anual o mensual, funciona igual que allá: es lo que mantiene la web online.\nLa diferencia es que allá la armás vos, con una plantilla, y acá te la hacemos nosotros: te queda un panel para editar los textos y las imágenes (y en la tienda, cargar tus productos) cuando quieras, y nos ocupamos del hosting, el dominio, el soporte y el mantenimiento técnico.",
    'postdemo_apertura' => 'Contame qué te pareció, y si hay algo que quieras cambiar lo ajustamos.',
    'postdemo_cambios' => 'Perfecto, anoto esos cambios para aplicarlos cuando avancemos.',
    'postdemo_derivar' => 'Para seguir con el proyecto te va a escribir el desarrollador desde nuestro número de proyectos.',
    'postdemo_derivar_pago' => 'El desarrollador te va a escribir desde nuestro número de proyectos para coordinar el pago y los cambios.',
    'postdemo_elogio' => 'Me alegro de que te haya gustado. Le cambiarías algo?',
    'postdemo_la_miro' => 'Dale, miralo tranquilo. Cualquier duda que te surja escribime por acá.',
    'postdemo_no_gusto' => 'Gracias por la sinceridad, me sirve. Contame qué es lo que no te cerró y lo revisamos.',
    'postdemo_pago_avisado' => 'Perfecto, revisamos el pago y te confirmamos por acá.',
    'postdemo_videollamada' => 'Si querés, podemos coordinar una videollamada con el desarrollador. Te muestra la web en vivo y podés sacarte cualquier duda directamente con él. Querés que coordinen?',
    'precio_resumen' => "{dos_formas}\n\nY acá podés ver {portfolio_texto}: {portfolio}",
    'prediseno' => "Para armarla necesito poco:\n{faltan}\nSi no tenés colores definidos, decime 'elegí vos' y los defino yo. Si tenés logo o fotos, mandámelas; si no, arranco con imágenes del rubro y después las cambiamos.",
    'prediseno_completo' => 'Listo {nombre}, ya tenemos los datos para preparar la demo y te la mandamos por acá {entrega}. Si tenés {imagenes}, mandámelos para personalizarla; podemos empezar igual si todavía no los tenés.',
    'prediseno_completo_con_fotos' => 'Listo {nombre}, con eso ya lo preparamos. Con las fotos que me pasaste te la dejo lista {entrega} y te la mando por acá.',
    'prediseno_completo_solo_logo' => 'Listo {nombre}, el logo ya lo tengo y te mandamos la demo por acá {entrega}. Si tenés {imagenes}, mandámelas para personalizarla; podemos empezar igual sin ellas.',
    'prediseno_espera' => 'Perfecto, cuando me pases los datos arrancamos con tu propuesta. Cualquier duda, escribime por acá.',
    'prediseno_espera_datos' => 'Perfecto, quedo atento. Cuando tengas esos datos, mandámelos por acá y seguimos.',
    'prediseno_falta_colores' => 'Perfecto, anoté la descripción. Me faltan solo los colores de tu marca.',
    'prediseno_falta_descripcion' => 'Perfecto, anoté los colores. Me falta solo una descripción breve de lo que ofrecés.',
    'prediseno_link' => "Para hacer la demo, solo tendrías que llenar este formulario, toma 2 minutos: {link}\nLa entregamos en menos de 24 hs.",
    'prediseno_link_variantes' => [
        "Para hacer la demo, solo tendrías que llenar este formulario, toma 2 minutos: {link}\nLa entregamos en menos de 24 hs.",
    ],
    'prediseno_referencia' => 'Perfecto, con eso ya arrancamos. Una última cosa que ayuda mucho: tenés alguna página que te haya gustado como referencia, o algún estilo pensado? Puede ser la web de otro rubro, no importa. Si no tenés ninguna, decime que no y lo armamos igual.',
    'prediseno_whatsapp' => 'Última cosa y ya te lo preparamos: pasame tu número de WhatsApp, que por ahí te mandamos la demo cuando esté lista.',
    'prediseno_whatsapp_invalido' => 'Ese número no me cierra. Pasámelo con característica, por ejemplo 11 2506-8578.',
    'presentadas_sin_respuesta_horas' => 48,
    // Desde cuántos productos una tienda deja de ser de lista (18-sep).
    'productos_derivar_desde' => 500,
    'reset_dias' => 7,
    'respuesta_esta_incluido' => 'Está incluido en el plan, no se paga aparte.',
    'respuesta_plan_obligatorio' => 'No: el plan mensual es una de las 2 modalidades para contratar la web. Si preferís no pagar todos los meses, está el plan anual, que pagás una vez por año.',
    'seguimiento_hora_desde' => 8,
    'seguimiento_hora_hasta' => 20,
    /* Plazos de los seguimientos según el contexto (2-dic, contexto-comercial.php). Sin una fecha
     * acordada, ningún seguimiento automático sale antes de `seguimiento_min_horas` desde el último
     * mensaje del cliente (24 = dentro de la ventana de WhatsApp no sale ningún texto libre; quedan
     * las plantillas de las 18 h, a las 72 h y a los 4 días). Con «lo hablo con mi socio y te aviso»
     * se respetan `seguimiento_evaluando_dias`. Los dos se cambian desde Ajustes (bot-config.json). */
    'seguimiento_min_horas' => 24,
    'seguimiento_evaluando_dias' => 3,
    'sistema_cierre' => 'Perfecto, {nombre}, ya tengo el panorama. Al ser un sistema a medida hay que cotizarlo según esas funciones, así que te preparamos la propuesta y te escribimos por acá con el presupuesto.',
    'sistema_pregunta' => 'Sí, también desarrollamos sistemas de gestión a medida. Contame qué necesitás que resuelva y qué problema querés ordenar.',
    'sistema_whatsapp' => 'Última cosa: pasame tu número de WhatsApp así el desarrollador te envía por ahí la propuesta del sistema.',
    'sistema_whatsapp_invalido' => 'Ese número no me cierra. Pasámelo con característica, por ejemplo 11 2506-8578.',
    'socio' => 'Perfecto, consultalo con tranquilidad. Pueden mirar los trabajos reales y elegir modelos para comparar opciones concretas.',
    'socio_sin_muestra' => 'Perfecto, consultalo con tranquilidad. Cualquier duda que les surja, escribime.',
    'tipeo_por_segundo' => 12,
    /* La lista de las imágenes del precio (Pablo, 26-sep a la noche): `precio`
     * es el plan anual, `precio_unico` el pago único, `mensualidad` el plan
     * mensual, `sena` la seña (la misma para el anual y el pago único) y
     * `mantenimiento` el mantenimiento aparte del pago único. Tienda, cursos e
     * inmobiliaria cuestan lo mismo y comparten imagen. Antes: el test de
     * precios del 26-sep (landing $160.000/$240.000/$30.000, el resto
     * $240.000/$390.000/$40.000, seña $40.000 / $60.000, plan con cambios
     * $25.000 / $35.000) y la lista del 19 al 25-sep (landing
     * $120.000/$200.000/$20.000; ecommerce $190.000/$300.000/$30.000;
     * elearning $190.000/$290.000/$30.000; inmobiliaria
     * $170.000/$260.000/$30.000). Si cambian los montos, cambian también las
     * imágenes y su lista en wabot_precio_imagenes() (lib.php). */
    'tipos' => [
        'landing' => [
            'label' => 'Sitio profesional',
            'precio' => '$140.000',
            // 26-oct (Pablo): el pago único vuelve a ofrecerse a todos y el del sitio profesional sube de $220.000 a $240.000.
            'precio_unico' => '$240.000',
            'link' => 'gokywebs.com/presupuestos/sitioprofesional',
            'desc' => 'un sitio profesional completo',
            'reconocimiento_que' => 'tus servicios',
            'imagenes_pedido' => 'el logo y 3 o 4 fotos de tus trabajos, tu local o tu equipo',
            'precio_ideal' => '{para_quien} te podemos armar {propuesta}.',
            'portfolio' => 'gokywebs.com/portfolio/?tipo=sitioprofesional',
            'portfolio_texto' => 'otros sitios que ya entregamos',
            'mensualidad' => '$20.000',
            // El mantenimiento opcional del pago único: $15.000 para todos (Pablo, 9-oct; antes $10.000 el sitio profesional).
            'mantenimiento' => '$15.000',
            'sena' => '$60.000',
            // La seña del pago único es otra (1-nov): la que cobra pago/unico240.
            'sena_unico' => '$80.000',
        ],
        'ecommerce' => [
            'label' => 'Ecommerce',
            // 3-nov (Pablo): el anual de la tienda, cursos e inmobiliaria vuelve a $190.000 (del 24-oct al 3-nov fue $210.000).
            'precio' => '$190.000',
            'precio_unico' => '$330.000',
            'link' => 'gokywebs.com/presupuestos/ecommerce',
            'desc' => 'una tienda online completa',
            'reconocimiento_que' => 'tus productos',
            'imagenes_pedido' => 'el logo y fotos de tus productos, aunque sean 4 o 5 para arrancar',
            'precio_ideal' => '{para_quien} te podemos armar {propuesta}.',
            'portfolio' => 'gokywebs.com/portfolio/?tipo=ecommerce',
            'portfolio_texto' => 'otras tiendas online que ya entregamos',
            'mensualidad' => '$30.000',
            'mantenimiento' => '$15.000',
            'sena' => '$60.000',
            'sena_unico' => '$100.000',
        ],
        'elearning' => [
            'label' => 'Plataforma de cursos',
            'precio' => '$190.000',
            'precio_unico' => '$330.000',
            'link' => 'gokywebs.com/presupuestos/elearning',
            'desc' => 'una plataforma de cursos completa',
            'reconocimiento_que' => 'tus cursos',
            'imagenes_pedido' => 'el logo y alguna foto tuya dando clase o del material de los cursos',
            'precio_ideal' => '{para_quien} te podemos armar {propuesta}.',
            'portfolio' => 'gokywebs.com/portfolio/?tipo=elearning',
            'portfolio_texto' => 'otras plataformas de cursos que ya entregamos',
            'mensualidad' => '$30.000',
            'mantenimiento' => '$15.000',
            'sena' => '$60.000',
            'sena_unico' => '$100.000',
        ],
        'inmobiliaria' => [
            'label' => 'Web inmobiliaria',
            'precio' => '$190.000',
            'precio_unico' => '$330.000',
            'link' => 'gokywebs.com/presupuestos/inmobiliaria',
            'desc' => 'una web inmobiliaria completa',
            'reconocimiento_que' => 'tus propiedades',
            'imagenes_pedido' => 'el logo y fotos de un par de propiedades que tengas publicadas',
            'precio_ideal' => '{para_quien} te podemos armar {propuesta}.',
            'portfolio' => 'gokywebs.com/portfolio/?tipo=inmobiliaria',
            'portfolio_texto' => 'otras webs de inmobiliarias que ya entregamos',
            'mensualidad' => '$30.000',
            'mantenimiento' => '$15.000',
            'sena' => '$60.000',
            'sena_unico' => '$100.000',
        ],
    ],
    /* Prueba A/B de precios (Pablo, 31-oct-2026; ver ab-precios.php). Cada
     * modelo pisa, solo para las charlas de su grupo, los textos y montos de
     * arriba. Los textos de B que dictó Pablo van tal cual (planes_*). Desde
     * el 2-nov los pares van al A2: el plan anual o el mensual con los mismos
     * bloques de antes del 26-oct (los *_sin_unico de arriba); las respuestas
     * oficiales de arriba ya son las de esas charlas. El A (sin anual) queda
     * para las charlas que ya lo recibieron. */
    /* 3-nov (Pablo): «estos distintos precios traen muchas complicaciones, con el bot y a mí me
     * cuesta diferenciar. Volvemos a lo que más resultó: plan anual y mensual, nada más». La prueba
     * queda apagada: toda charla sin precio va al A2. Las que ya recibieron el A o el B siguen con
     * lo que se les dijo (wabot_ab_grupo mira lo congelado primero). */
    'ab_precios' => [
        'activo' => false,
        'modelos' => [
            'a2' => [
                'comercial' => [
                    /* 14-nov (Pablo): vuelve el pago único, ofrecido junto con la suscripción (mensual o anual), con su
                     * texto tal cual (el de panel; el informativo es el mismo sin el panel). Los montos no cambian:
                     * pago único $330.000 / $240.000, suscripción $30.000 / $20.000 por mes o $190.000 / $140.000 por año.
                     * «La 1» es el pago único; «la 2» no alcanza (mensual o anual): ver wabot_modalidades_suscripcion_14nov().
                     * Hasta el 14-nov (3-nov): «1. Plan anual / 2. Plan mensual», sin el pago único salvo que lo pidiera. */
                    'planes_informativa' => "Tenemos dos modalidades para que elijas la que mejor se adapte a vos\n\n1. Pago único de {unico}\n\nIncluye desarrollo completo y el primer año de hosting y dominio\nLuego se renuevan el hosting y el dominio. El mantenimiento con nosotros es opcional.\n\n2. Suscripción de {mensual} por mes o {anual} por año\n\nIncluye desarrollo completo, hosting, dominio, mantenimiento, actualizaciones, soporte y un cambio por mes en la web.\nCon cualquiera de las dos modalidades, la web queda adaptada para celulares y preparada para Google.",
                    'planes_panel' => "Tenemos dos modalidades para que elijas la que mejor se adapte a vos\n\n1. Pago único de {unico}\n\nIncluye desarrollo completo, panel para autogestionar contenido y el primer año de hosting y dominio\nLuego se renuevan el hosting y el dominio. El mantenimiento con nosotros es opcional.\n\n2. Suscripción de {mensual} por mes o {anual} por año\n\nIncluye desarrollo completo, panel para autogestionar contenido, hosting, dominio, mantenimiento, actualizaciones, soporte y un cambio por mes en la web.\nCon cualquiera de las dos modalidades, la web queda adaptada para celulares y preparada para Google.",
                    'con_reservas' => "Con reservas quedaría en:\n\n1. Pago único de {unico}\n2. Suscripción de {mensual} por mes o {anual} por año",
                    'postdemo' => ['pregunta_modalidad' => 'Para pasarte el link de pago, preferís el pago único o la suscripción, mensual o anual?'],
                    'modalidades_gpt' => 'Las modalidades son dos: 1) pago único (seña y el resto al entregar; incluye el desarrollo completo y el primer año de hosting y dominio; después se renuevan el hosting y el dominio y el mantenimiento con nosotros es opcional y aparte) y 2) suscripción, mensual (por Mercado Pago, sin permanencia, no son cuotas de la web) o anual (seña y el resto al entregar, renovación al cumplir el año); la suscripción incluye hosting, dominio, mantenimiento, actualizaciones, soporte y un cambio por mes. Son alternativas, no se suman. Si elige la suscripción sin decir mensual o anual, preguntale cuál de las dos.',
                ],
                'info' => [
                    'pago' => 'Hay 2 modalidades: pago único de {precio_unico}, que arranca con una seña y el resto va al entregar, o suscripción de {mensualidad} por mes, por Mercado Pago y sin permanencia, o de {precio} por año.',
                    'pago_generico' => 'Hay 2 modalidades: pago único o suscripción, mensual o anual. El valor depende del tipo de web: contame a qué te dedicás y te lo paso.',
                    'pago_sin_precio' => 'Hay 2 modalidades: pago único, con el primer año de hosting y dominio incluido, o suscripción mensual o anual, que incluye hosting, dominio, mantenimiento y soporte.',
                    /* 12-dic: decía «con el pago único es opcional, por $15.000 por mes» y salía también al que
                     * estaba con el mensual: «Hay un precio que es 15mil mensuales y otro 30mil me explicas
                     * esto?» (Roller Aura), y Jose Gómez creyó que eran $15.000 más. Ahora sin el monto (como lo
                     * contestó Pablo a Gabii el 10-dic): el del pago único sale con mantenimiento_pago_unico. */
                    'mantenimiento' => 'El mantenimiento mantiene la web funcionando: actualizaciones, seguridad, arreglos, soporte y un cambio por mes. En el plan mensual y en el anual ya está incluido, aunque ese mes no nos pidas cambios: no se paga aparte. Solo con el pago único es opcional.',
                    'plan_es_servicio' => 'Entonces te conviene el pago único{precio_web_propia}: pagás la web una sola vez. Incluye el primer año de hosting y dominio; después se renuevan, hoy unos $70.000 por año entre los dos, y el mantenimiento con nosotros es opcional.',
                    /* 12-dic: arrancaba con «Sí:» y confirmaba lo que el cliente había entendido mal («Entonces
                     * sería 240.000 por la página?», «330.000 es el mismo servicio que pagar 190.000»). */
                    'un_solo_pago' => 'Con el pago único{precio_web_propia}, pagás la web una sola vez, en lugar del mensual o el anual: no se suman. Incluye el primer año de hosting y dominio; después se renuevan, hoy unos $70.000 por año entre los dos, y el mantenimiento con nosotros es opcional.',
                    // 12-dic: decía «Las dos incluyen el mantenimiento», que con el pago único no es así.
                    'alternativas' => 'Son alternativas, elegís una sola: no se suman. El mensual y el anual ya incluyen el mantenimiento; con el pago único es opcional.',
                    /* 12-dic: Jose Gómez, con el precio y la demo ya dados: «cuanto de dinero es el pago inicial y
                     * luego mensualmente? no entiendo de esto». Lo que le contestó Pablo, tal cual. */
                    'primer_pago' => 'Si elegís el plan mensual, pagás {mensualidad} para empezar y después {mensualidad} una vez por mes, no hay otro pago inicial ni un cargo aparte por crear la web.',
                    /* 12-dic: «ahora entendí, 330.000 es el mismo servicio que pagar 190.000» (Orlando) recibió
                     * «Sí: con el pago único…». La diferencia, con lo que Pablo le contestó a Jose Gómez (11-dic). */
                    'diferencia_unico_suscripcion' => 'No es lo mismo. Con el pago único{precio_web_propia}, comprás la web y queda tuya; hosting y dominio se renuevan al año (hoy unos $70.000). Con la suscripción, {mensualidad} por mes o {precio} por año, no pagás la web aparte y ya incluye hosting, dominio y mantenimiento.',
                    'recomendar_plan' => 'Si querés arrancar con poca inversión, la suscripción mensual; si preferís pagar una vez por año, la anual, que sale menos que doce meses; y si querés pagar la web una sola vez, el pago único.',
                    // 11-dic (Pablo): el mensual también por transferencia si la pide; solo se sacó del enlace de pago.
                    'medios_pago' => 'El pago único y el anual los podés pagar por transferencia, con tarjeta o por Mercado Pago. El mensual es una suscripción de Mercado Pago, con cualquier tarjeta, o por transferencia.',
                ],
                'pago_antes_o_despues' => 'El primer diseño es sin cargo: lo ves antes de decidir. Si después querés avanzar, elegís el pago único o la suscripción y arrancamos.',
                'respuesta_plan_obligatorio' => 'No: la suscripción es una de las 2 modalidades para contratar la web. Si preferís no pagar todos los meses, está el pago único, que pagás una sola vez, o la suscripción anual.',
            ],
            'a' => [
                'comercial' => [
                    'postdemo' => ['pregunta_modalidad' => 'Para pasarte el link de pago, preferís el pago único o el plan mensual?'],
                    'planes_informativa' => "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\n2) Plan mensual: {mensual}\nIncluye todo:\n✓ Desarrollo completo de la web\n✓ Adaptada para celular\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
                    'planes_panel' => "Tenemos distintas modalidades de pago para que elijas la que mejor se adapte a vos.\n\n1) Pago único: {unico}\nLa web queda 100% tuya. Incluye el primer año de hosting y dominio.\n\n2) Plan mensual: {mensual}\nIncluye todo:\n✓ Desarrollo completo de la web\n✓ Panel para autogestionar contenido\n✓ Preparada para Google\n✓ Un cambio por mes en la web\n\nMantenimiento:\n✓ Renovación de hosting y dominio\n✓ Actualizaciones\n✓ Soporte técnico",
                    'con_reservas' => "Con reservas quedaría en:\n\n1) Pago único: {unico}\n2) Plan mensual: {mensual}",
                    'modalidades_gpt' => 'Las modalidades son dos: 1) pago único (seña y el resto al entregar; la web queda del cliente, incluye el primer año de hosting y dominio y el mantenimiento es opcional y aparte) y 2) plan mensual (suscripción por Mercado Pago, sin permanencia, no son cuotas de la web; incluye hosting, dominio, mantenimiento y soporte). Son alternativas, no se suman. El plan anual YA NO EXISTE: no lo ofrezcas ni lo nombres; si lo pide, las opciones son esas dos (respuesta oficial pago).',
                ],
                'info' => [
                    'pago' => 'Hay 2 modalidades: pago único de {precio_unico}, que arranca con una seña y el resto va al entregar, o plan mensual de {mensualidad} por mes, por Mercado Pago y sin permanencia.',
                    'mantenimiento' => 'El mantenimiento es lo que mantiene la web funcionando: actualizaciones, seguridad, arreglos, soporte y un cambio por mes. Va incluido en el plan mensual; con el pago único es opcional, por {mantenimiento_mes}.',
                    'pago_generico' => 'Hay 2 modalidades: pago único o plan mensual. El valor depende del tipo de web: contame a qué te dedicás y te lo paso.',
                    'titularidad' => 'El código pasa a ser tuyo con el pago único al abonar el total y con el plan mensual a los 18 meses. Hasta ahí es de Gokywebs.',
                    'entrega_codigo' => 'Sí: con el pago único es tuyo al abonar el total y con el plan mensual a los 18 meses.',
                    'pago_sin_precio' => 'Hay 2 modalidades: pago único, con el primer año de hosting y dominio incluido, o plan mensual por Mercado Pago, sin permanencia, que incluye hosting, dominio, mantenimiento y soporte.',
                    'que_incluye' => 'Con el plan mensual está todo incluido: la web a medida, hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para cargar los productos.',
                    'que_incluye_sin_productos' => 'Con el plan mensual está todo incluido: la web a medida, hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para editarla.',
                    'que_incluye_sitio' => 'Con el plan mensual está todo incluido: la web a medida, adaptada a celular, preparada para Google, hosting, dominio, mantenimiento, soporte y un cambio por mes.',
                    'plan_es_servicio' => 'Entonces te conviene el pago único{precio_web_propia}: pagás la web una sola vez y queda tuya.',
                    'un_solo_pago' => 'Sí: con el pago único{precio_web_propia}, pagás la web una sola vez y queda tuya. Incluye el primer año de hosting y dominio; el mantenimiento es aparte y opcional.',
                    'recomendar_plan' => 'Si querés arrancar con poca inversión, el plan mensual; si preferís pagar la web una sola vez y que quede tuya, el pago único.',
                    'cambios_extra' => 'Sí: sumando $10.000 por mes tenés 3 cambios por mes.',
                    'medios_pago' => 'El pago único lo podés pagar por transferencia, con tarjeta o por Mercado Pago. El plan mensual es una suscripción de Mercado Pago, con cualquier tarjeta.',
                ],
                'cambios_plan' => 'El plan mensual incluye un cambio por mes en la web.',
                'hosting_renovacion' => 'Con el plan mensual no hay renovación aparte: el hosting, el dominio, el mantenimiento y el soporte van incluidos mientras el plan esté activo.',
                'pago_antes_o_despues' => 'El primer diseño es sin cargo: lo ves antes de decidir. Si después querés avanzar, elegís el pago único o el plan mensual y arrancamos.',
                'plataformas' => "No la armamos sobre Tiendanube, Shopify o Wix: hacemos tu propia web, a medida. El plan mensual funciona igual que allá: es lo que mantiene la web online.\nLa diferencia es que allá la armás vos, con una plantilla, y acá te la hacemos nosotros: te queda un panel para editar los textos y las imágenes (y en la tienda, cargar tus productos) cuando quieras, y nos ocupamos del hosting, el dominio, el soporte y el mantenimiento técnico.",
                'respuesta_plan_obligatorio' => 'No: el plan mensual es una de las 2 modalidades para contratar la web. Si preferís no pagar todos los meses, está el pago único, que pagás una sola vez.',
            ],
            'b' => [
                'tipos' => [
                    'landing' => ['inicial' => '$80.000'],
                    'ecommerce' => ['inicial' => '$100.000'],
                    'elearning' => ['inicial' => '$100.000'],
                    'inmobiliaria' => ['inicial' => '$100.000'],
                ],
                'comercial' => [
                    // Texto de Pablo (31-oct), tal cual; {web} = "tienda online", "sitio profesional"…
                    'planes_informativa' => "Para tu {web}, el desarrollo completo tiene un precio inicial de {inicial}\n\nLuego del primer mes abonás {mensual} mensuales, que incluyen hosting, dominio, mantenimiento y soporte",
                    'planes_panel' => "Para tu {web}, el desarrollo completo tiene un precio inicial de {inicial}\n\nLuego del primer mes abonás {mensual} mensuales, que incluyen hosting, dominio, mantenimiento y soporte",
                    'con_reservas' => "Con reservas, el desarrollo completo tiene un precio inicial de {inicial}\n\nLuego del primer mes abonás {mensual} mensuales, que incluyen hosting, dominio, mantenimiento y soporte",
                    // Una sola modalidad: no hay nada que preguntar antes del link del pago inicial.
                    'postdemo' => ['pregunta_modalidad' => ''],
                    'modalidades_gpt' => 'Hay UNA sola modalidad: un pago inicial que cubre todo el desarrollo (sin seña ni saldo: con ese pago se hace toda la web) y, al mes de ese pago, una mensualidad por Mercado Pago que incluye hosting, dominio, mantenimiento y soporte. Con el pago inicial NO compra la web: la titularidad del código la puede pedir a partir del mes 12, y si deja de pagar la mensualidad la web se suspende. No hay plan anual ni otras opciones: no las ofrezcas ni las nombres. El pago único existe solo si pide comprar la web o el código (marcá pago_unico).',
                ],
                'info' => [
                    'pago' => 'Arrancás con un pago inicial de {inicial} y con eso hacemos toda la web, sin seña ni saldo. Al mes de ese pago empieza la mensualidad de {mensualidad}, por Mercado Pago.',
                    'mantenimiento' => 'El mantenimiento es lo que mantiene la web funcionando: actualizaciones, seguridad, arreglos, soporte y un cambio por mes. Va incluido en la mensualidad.',
                    'pago_generico' => 'Es un pago inicial por el desarrollo y después una mensualidad. El valor depende del tipo de web: contame a qué te dedicás y te lo paso.',
                    'titularidad' => 'Con el pago inicial no estás comprando la web: el código es de Gokywebs, y el dominio y el servidor también. A partir del mes 12 podés pedir la titularidad del código.',
                    'entrega_codigo' => 'Sí: a partir del mes 12 podés pedir la titularidad del código. Hasta ahí es de Gokywebs.',
                    'pago_sin_precio' => 'Es un pago inicial por el desarrollo completo y después una mensualidad que incluye hosting, dominio, mantenimiento y soporte.',
                    'que_incluye' => 'Con la mensualidad está todo incluido: hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para cargar los productos. El desarrollo de la web lo cubre el pago inicial.',
                    'que_incluye_sin_productos' => 'Con la mensualidad está todo incluido: hosting, dominio, mantenimiento, soporte, un cambio por mes y tu panel para editarla. El desarrollo de la web lo cubre el pago inicial.',
                    'que_incluye_sitio' => 'Con la mensualidad está todo incluido: hosting, dominio, mantenimiento, soporte y un cambio por mes. El desarrollo de la web, adaptada a celular y preparada para Google, lo cubre el pago inicial.',
                    'plan_es_servicio' => 'Si preferís no tener mensualidad, está el pago único{precio_web_propia}: pagás la web una sola vez y queda tuya.',
                    'un_solo_pago' => 'Sí: con el pago único{precio_web_propia}, pagás la web una sola vez y queda tuya. Incluye el primer año de hosting y dominio; el mantenimiento es aparte y opcional.',
                    'recomendar_plan' => 'Es un pago inicial y después la mensualidad: arrancás con poca inversión y tenés hosting, dominio, mantenimiento y soporte incluidos.',
                    'cambios_extra' => 'Sí: sumando $10.000 por mes tenés 3 cambios por mes.',
                    'medios_pago' => 'El pago inicial lo podés pagar por transferencia, con tarjeta o por Mercado Pago. La mensualidad es una suscripción de Mercado Pago, con cualquier tarjeta.',
                    // Pablo, 31-oct: con el primer pago no compran la web; si deja de pagar, suspendida.
                    // El de después de la demo con la titularidad del modelo B (mes 12, no 18); los 15 días de espera son los mismos (Pablo, 1-nov).
                    'dejo_de_pagar' => 'Si cancelás la mensualidad, la web deja de estar publicada al terminar el período pagado. Si un mes te atrasás, te esperamos hasta 15 días y la fecha de renovación se mantiene. A partir del mes 12 podés pedir la titularidad del código.',
                    'suspension' => 'Si la mensualidad queda sin pagar, la web se suspende hasta que se regularice. Con el pago inicial no estás comprando la web: hasta el mes 12 el código, el dominio y el servidor son de Gokywebs.',
                    'devolucion' => $devolucionB,
                ],
                'cambios_plan' => 'La mensualidad incluye un cambio por mes en la web.',
                'hosting_renovacion' => 'No hay renovación aparte: el hosting, el dominio, el mantenimiento y el soporte van incluidos en la mensualidad.',
                'devolucion' => $devolucionB,
                'pago_antes_o_despues' => 'El primer diseño es sin cargo: lo ves antes de decidir. Si después querés avanzar, hacés el pago inicial y arrancamos.',
                'plataformas' => "No la armamos sobre Tiendanube, Shopify o Wix: hacemos tu propia web, a medida. La mensualidad funciona igual que allá: es lo que mantiene la web online.\nLa diferencia es que allá la armás vos, con una plantilla, y acá te la hacemos nosotros: te queda un panel para editar los textos y las imágenes (y en la tienda, cargar tus productos) cuando quieras, y nos ocupamos del hosting, el dominio, el soporte y el mantenimiento técnico.",
                'respuesta_plan_obligatorio' => 'Sí: la web se contrata con el pago inicial y la mensualidad, que es lo que la mantiene online. Si preferís no tener mensualidad, está el pago único, que pagás una sola vez.',
            ],
        ],
    ],
    /* ELIMINADO el 2-dic: el genérico «Hola {nombre}, cómo estás? Te escribo por última vez por lo de
     * la web…» ya no se manda (wabot_ultima_llamada_corresponde). La clave queda vacía para que
     * ninguna pantalla vieja lo vuelva a mostrar como texto vigente. */
    'ultima_llamada' => '',
    /* Al que escribió y no llegó al precio, el mismo aviso antes de que cierre
     * la ventana de 24 h, con el texto de Pablo (2-oct). Sin el portfolio si ya
     * se lo pasamos en la charla. {saludo}: "Hola, buen día" / "Hola, buenas
     * tardes" según la hora. */
    'seguimiento_sin_precio' => '{saludo}, queríamos saber si seguías con interés de hacer la página web. Te compartimos el portfolio con páginas que realizamos y están en funcionamiento: gokywebs.com/portfolio, para que puedas ver un poco nuestros trabajos.',
    'seguimiento_sin_precio_sin_portfolio' => '{saludo}, queríamos saber si seguías con interés de hacer la página web.',
    'ultima_llamada_activa' => false,
    'ultima_llamada_horas' => 23,
    /* Recordatorio del formulario (Pablo, 4-oct): a las 12 h de mandarle el
     * link (el bot o Pablo, desde el panel o el celular), si todavía no lo
     * completó. {saludo} según la hora. Sin el link otra vez (Pablo, 5-oct:
     * "si el mensaje anterior ya tiene el link, queda re mal mandar dos");
     * si algún día se quiere, {link} pone el mismo link que se le pasó. */
    /* Seguimiento de la oferta de la primera entrega (Pablo, 4-oct): si lo
     * último que le mandamos fue la oferta ("Siempre antes de avanzar, armamos
     * una primera entrega de la web, sin costo…") y no contestó, a las 23 h
     * de su último mensaje. Texto de Pablo, tal cual. */
    'oferta_entrega_seguimiento_activo' => false, // apagado el 8-nov a pedido de Pablo: 167 enviados, 0 clientes
    'oferta_entrega_seguimiento_horas' => 23,
    'oferta_entrega_seguimiento' => 'Buenas, avisame si te interesa la idea de que te armemos una primera entrega gratis',
    /* Confirmación del formulario (Pablo, 12-oct): a los 5 minutos de que lo completa, si no
     * escribió nada más ni nadie le contestó, el bot le confirma que llegó. */
    'form_confirmacion_activo' => true,
    'form_confirmacion_minutos' => 5,
    'form_confirmacion' => '{saludo}, ya recibimos tus datos. Con eso preparamos la demo. Estará lista para {entrega}.',
    'form_recordatorio_activo' => false, // apagado el 6-nov a pedido de Pablo
    'form_recordatorio_horas' => 12,
    'form_recordatorio' => '{saludo}, ¿pudiste pasarnos los datos para la demo? Si tuviste algún problema, avisame y te ayudo.',
    /* Los datos de la demo por el chat (Pablo, 9-nov: «no se envía más el link del formulario. El bot
     * en lugar de dar form, pide los datos… y el bot arma el prospecto»). En el lugar del link va este
     * pedido (texto de Pablo + la lista de lo que pedía el formulario, en su orden); lo que el cliente
     * contesta lo lee GPT campo por campo y se crea la misma ficha de `propuestas` que creaba el
     * formulario (datos-demo.php). Con datos_por_chat en false (Ajustes → IA) vuelve el link. */
    'datos_por_chat' => true,
    // Minutos sin que el cliente escriba antes de armar la ficha con lo que mandó (Pablo, 10-nov: «seguro se
    // toman un tiempo para buscar la info»). La arma el cron de cada 5 min; con 0 se arma en el mismo turno.
    // 120 desde el 11-nov (Pablo: «la gente sigue mandando info, el bot tiene que esperar 2 hs»).
    'datos_demo_espera_min' => 120,
    // Con la espera larga, la primera vez que manda datos (la confirmación sale cuando se arma la ficha). Texto mío, no de Pablo.
    'datos_demo_anotado' => 'Anotado! Si tenés algo más para sumar (logo, fotos, colores), mandalo por acá. Te confirmo cuando arrancamos con la demo.',
    /* 2-dic (Pablo eligió «Pedido corto» y «No repetir lo que ya dio», tras la auditoría
     * formulario vs. chat del 1-dic: la lista de 7 puntos parecía tarea pendiente). Solo lo
     * necesario para arrancar; logo, fotos y colores como opcionales. Las líneas que la charla
     * ya sabe (nombre, qué ofrece, Instagram) no se piden: wabot_datos_demo_lista. Antes:
     * «…necesito los siguientes datos, no son todos obligatorios pero cuanto más nos pases,
     * más personalizada quedará:» + nombre, qué ofrece, Instagram, colores, web de referencia,
     * cosas a incluir sí o sí, logo y fotos. El detector (wabot_texto_pide_datos_demo) reconoce
     * los dos por la primera línea. */
    'datos_demo_pedido' => "Para armar la demo necesito:\n{lista}\n\nSi querés, sumá logo, fotos o colores de tu marca. No es obligatorio: con lo de arriba ya arrancamos.",
    'datos_demo_lista' => [
        'Nombre de tu negocio o marca',
        'Qué ofrecés (productos o servicios), en pocas líneas',
        'Instagram del negocio, si tenés',
    ],
    /* La charla ya sabe el nombre, qué ofrece y el Instagram: no queda nada que pedir. Texto mío
     * (no de Pablo). Con un «dale»/«listo» se arma la ficha (wabot_datos_demo_turno). */
    'datos_demo_pedido_sabido' => "Con lo que me contaste ya tengo lo necesario para armar la demo.\n\nSi querés, sumá logo, fotos o colores de tu marca. Si no, decime «listo» y arrancamos.",
    // En Instagram se suma: del IGSID no sale ningún teléfono y la demo se entrega por WhatsApp.
    'datos_demo_lista_instagram' => ['Tu número de WhatsApp, para mandarte la demo por ahí'],
    // Con los datos recibidos, en el mismo turno (reemplaza a la confirmación de los 5 minutos). {entrega} como en form_confirmacion.
    'datos_demo_recibidos' => 'Perfecto, con eso armamos la demo. Estará lista para {entrega}. Si querés sumar fotos, el logo o algún dato más, mandámelo por acá.',
    // Mandó algo pero falta lo esencial (el nombre o qué ofrece): se le pide una vez; {faltan} es la lista.
    'datos_demo_faltan' => 'Dale, anotado. Para arrancar me falta {faltan}.',
    // 2-dic: pasó la hora y no mandó los datos (contestó «ok, en un rato te paso», una pregunta…). Texto mío.
    'datos_demo_faltan_recordatorio' => 'Pudiste juntar los datos? Para arrancar con la demo me falta {faltan}.',
    /* Después del pago (1-nov, pagos.php + onboarding.php). pagos_auto apaga el poller de Mercado Pago;
     * onboarding_activo, que el bot pida lo que falta para la web. Las preguntas van UNA por vez, en el
     * orden de WABOT_ONBOARDING_PASOS: modelo (1, 2 o una mezcla), email solo si la web tiene panel con
     * login, logo y fotos, cambios. Pablo (1-nov a la noche): "nunca tiene que pedir datos para
     * facturar"; dominios y horarios tampoco. La apertura ya no dice "te escribo desde otro número". */
    // Apagado de fábrica (Pablo, 6-nov): después de la demo nada es automático; el pago y el pase a Cliente los hace él.
    'pagos_auto' => false,
    // Apagado de fábrica (Pablo, 1-nov a la noche): al recibir el pago el bot manda `pago_recibido` y se calla.
    'onboarding_activo' => false,
    // El mensaje de Pablo al recibir el pago (sus chats), tal cual. El bot lo manda y no contesta más en ese chat.
    'pago_recibido' => 'Genial, recibido. Ahora te escribo desde otro número (1125068578), desde ahora seguimos el desarrollo por ese número.',
    // Antes de que cierre la ventana de 24 h de WhatsApp (a las 24 h ya no se puede escribir).
    'onboarding_recordatorio_horas' => 22,
    'onboarding_apertura' => '¡Genial, ya me llegó el pago! Seguimos por acá: por este chat me pasás el logo, las imágenes y todo lo que quieras cambiar, y vamos avanzando. Te voy pidiendo de a una cosa.',
    'onboarding_modelo' => '¿Cuál de los dos modelos te gustó más, el 1 o el 2? Si te gustan cosas de los dos, decime qué de cada uno y los combinamos.',
    'onboarding_email' => '¿Qué email querés usar para entrar al panel de tu web? Con ese te creamos el acceso.',
    'onboarding_imagenes' => 'Pasame el logo (en la mejor calidad que tengas) y 5 o 6 fotos de tu negocio o de tus productos para la web. Mandalas por acá, de a una o todas juntas; cuando termines, avisame.',
    'onboarding_imagenes_faltan' => 'Recibí {recibidas}. Si tenés más, mandámelas; si no, decime "listo" y seguimos.',
    'onboarding_cambios' => '¿Hay textos o cosas de la demo que quieras cambiar? Contame todo lo que quieras modificar o agregar. Si está bien así, decime "está bien así".',
    'onboarding_ok' => 'Perfecto, anotado.',
    // Cuando lo que contesta no es lo que se le pidió (1-nov): se repregunta una vez antes de pasárselo a Pablo.
    'onboarding_no_entendi' => 'Perdón, no me quedó claro.',
    'onboarding_completo' => '¡Listo, ya tengo todo! Con esto arrancamos con la versión final de la web y en menos de 7 días te la paso terminada por acá. Cualquier cosa que quieras sumar, escribime.',
    'onboarding_recordatorio' => '{saludo}, ¿pudiste ver lo que te pedí? Cuando puedas mandámelo por acá y seguimos avanzando con la web.',
    'ya_tengo_web' => 'Perfecto, pasame el link de tu página actual así la reviso y te digo qué conviene mejorar. También podés comparar con los modelos de gokywebs.com/modelos/.',
    'ya_tengo_web_sin_muestra' => 'Perfecto, pasame el link de tu página actual así la reviso y te confirmo cómo la mejoraríamos.',
];
}
