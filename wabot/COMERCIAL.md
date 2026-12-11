# Información comercial consolidada — flujo comercial del 9 de octubre de 2026

Ficha única de lo que el bot puede decir en el flujo comercial unificado (`comercial.php`), armada
a partir del plan de traspaso del 9-oct (decisiones de Pablo), los textos vigentes de `textos.php`
y las respuestas rápidas del panel. Donde dos fuentes se contradicen y el plan no lo resuelve, el
punto queda en la lista final para que lo decida Pablo; mientras tanto el bot usa lo indicado en
cada caso.

## Actualización del 10-oct: responder todas las dudas

- La brevedad no recorta respuestas: se conservan todas las claves oficiales seleccionadas, sin duplicados. También se conservan cuando una regla agrega la respuesta de carga, hosting, descuento o muchos productos.
- Las dudas acompañan todas las variantes de cotización: precio nuevo, repetido, cambio de solución, comparación con/sin reservas y dos webs. Las respuestas que llevan montos usan la cotización correspondiente a esa charla.
- Se puede contestar más de dos dudas antes del formulario. Después de enviarlo sigue Pablo, sin cambios.
- El revisor comprueba cada pregunta, incluidas las pendientes de turnos anteriores. Si la corrección sigue dejando una pregunta sin contestar, tampoco sale la cotización: se deriva a Pablo con el detalle.
- `comercial_pendientes` conserva las dudas detectadas y se incluye en el contexto. Solo una revisión satisfactoria las da por resueltas; derivar a Pablo o fallar la segunda revisión no las borra. En sugerencias se mantiene el borrador con el aviso, para que Pablo decida.
- Un fallo inicial del revisor sin pendientes conocidos conserva el comportamiento anterior. Con pendientes, la respuesta requiere verificación o intervención de Pablo.

Validación local sin red: `test-comercial.php` 299/299, `test-sugerencias.php` 48/48 y `test-concurrencia.php` 12/12. Se usan respuestas simuladas del modelo; esto verifica el código, no mide la precisión del modelo real. Incluye regresiones con cuatro consultas juntas, precio con dudas, pendientes, errores del revisor y pausa después del formulario.

## 1. Soluciones y precios (decisión del plan)

| Solución (`solucion`) | Plan | Mensual | Anual | Pago único | Tipo que guarda la charla |
|---|---|---:|---:|---:|---|
| informativa — presentar negocio, profesión o servicios, contacto por WhatsApp. **Sin panel** | informativa | $20.000 | $140.000 | $240.000 | landing |
| informativa_panel — la misma, con panel para que el cliente cambie el contenido | con panel | $30.000 | $190.000 | $330.000 | landing (con panel) |
| tienda — vende productos, carrito y cobro con Mercado Pago | con panel | $30.000 | $190.000 | $330.000 | ecommerce |
| catalogo — productos con fotos y precios, pedido por WhatsApp, sin cobro online | con panel | $30.000 | $190.000 | $330.000 | ecommerce |
| cursos virtuales o mixtos — se asume enseñanza desde la web | con panel | $30.000 | $190.000 | $330.000 | elearning |
| inmobiliaria — publica propiedades, aunque solo reciba consultas | con panel | $30.000 | $190.000 | $330.000 | inmobiliaria |
| reservas — web pública con reserva de turnos online | con panel | $30.000 | $190.000 | $330.000 | landing (con panel) |
| cualquiera que cobre a clientes del exterior (PayPal u otra pasarela) | internacional | $40.000 | $240.000 | — (Pablo) | según la solución |
| crm — sistema de gestión, CRM, app, software a medida | — | no se cotiza: Pablo | | | sistema |

Decisiones de Pablo del 9-oct a la noche: tres mensajes al cotizar; la informativa de $20.000 no tiene
panel (con panel va el plan de $30.000); anual $140.000 / $190.000 (seña $60.000, saldos $80.000 /
$130.000); pago único $220.000 / $330.000 con mantenimiento opcional de $15.000 por mes para todos; se
pueden cargar miles de productos avisando antes; envíos por provincia con Correo Argentino y Andreani
integrados; internacional $40.000 por mes; el dominio se transfiere con el primer pago. Desde el 26-oct
el pago único del sitio profesional es de **$240.000** (Pablo lo confirmó el 10-dic: «arreglalo»), con
seña propia desde el 1-nov: $80.000 el sitio y $100.000 el resto (`tipos[].sena_unico`).

Los montos salen de `tipos` en `textos.php` (landing para el plan informativa; ecommerce para el plan
con panel). Cambios respecto del código anterior, por decisión del plan: el catálogo con pedidos por
WhatsApp conserva el plan con panel. Las clases presenciales solo informativas van como sitio profesional; la web con reservas
de turnos es una solución aprobada del plan con panel.

Reglas:
- Una cotización ya dada se mantiene aunque la lista haya cambiado, hacia arriba o hacia abajo
  (`cotizacion_conservar = true`). Vale para lo congelado por el bot y para lo que Pablo pegó a mano
  en la charla (`wabot_comercial_cotizacion` lo lee del transcript). Si no hay una página de pago
  que cobre ese monto, no se manda ningún link.
- Sin saber a qué se dedica no hay precio: se pregunta una vez; si pide el precio sin contar nada,
  `precio_sin_rubro` (sin montos).
- Pago único solo si pide comprar la web, el código propio, tenerla a su nombre o no tener
  suscripción (`pago_unico` en la decisión → línea `comercial.pago_unico` debajo de los planes).
- Descuentos: `descuento` ("No manejamos descuentos: el valor es el mismo por transferencia o con
  tarjeta") y se sigue atendiendo.
- Dos webs distintas: pasa a Pablo (ver pendiente 5).

## 2. Secuencia aprobada

1. Propuesta breve adaptada al negocio (la redacta GPT Sol con el estilo de los chats de Pablo; si no
   pasa la red —montos, links, plazos, funciones no aprobadas— sale la fija de `comercial.propuesta_fija`).
2. Planes: `comercial.planes_informativa` o `comercial.planes_panel` (anual primero) con los montos
   de la charla. Con pago único pedido, la línea `comercial.pago_unico` debajo.
3. Oferta de la demo: `comercial.oferta_demo`, tal cual.
4. Con el sí (aceptación leída en contexto, sin frase literal): el pedido de los datos por el chat
   (`datos_demo_pedido` + `datos_demo_lista`, desde el 9-nov; con `datos_por_chat` en false, el
   link del formulario de `prediseno_link`). Si además trae una duda habitual, la respuesta oficial
   va antes, en el mismo turno. Ver «Los datos de la demo por el chat», más abajo.

Rubros con turnos (Pablo, chats del 9-oct): primero un mensaje con la web que le podemos armar y la
pregunta "Te consulto: querés que la gente solamente te escriba por WhatsApp o también que pueda
reservar turnos desde la página?". La pregunta queda pendiente hasta que la conteste:
- contesta → "Perfecto, entonces podés elegir entre dos planes:" (la propuesta corta pegada al
  bloque) y la oferta;
- pregunta otra cosa → se contesta eso y se le recuerda la pregunta (`comercial.pregunta_turnos`),
  una sola vez;
- pregunta el precio o si tiene costo → `comercial.dos_planes_intro`, los planes de la informativa
  con "Sin reservas" adelante y `comercial.con_reservas`; se congela el de sin reservas y la oferta
  sale cuando elige (si elige reservas, se recotiza con el plan con panel).

Antes de salir, cada respuesta pasa por el revisor (sección 6).

## 3. Ficha vigente (lo que el bot contesta con las respuestas oficiales de `info`)

- **Qué incluye** (mensual y anual): desarrollo completo, adaptada a celular, preparada para Google,
  un cambio por mes, hosting, dominio .com.ar, actualizaciones y soporte técnico; el plan con panel
  suma el panel de autogestión. Certificado SSL incluido (`seguridad`).
- **Mensual**: por Mercado Pago, con cualquier tarjeta, sin permanencia, se da de baja desde Mercado
  Pago; el valor se actualiza una vez al año (`mensual`, `baja_del_plan`, `cuenta_mercado_pago`). Si pide
  transferencia, también por transferencia (Pablo, 11-dic: «solo lo sacamos del enlace»).
- **Anual**: seña de $60.000 (`tipos[].sena`), el resto al entregar, renovación anual desde la seña.
  La seña no se devuelve (`devolucion`). Pasar de un plan al otro se coordina con Pablo
  (`cambio_modalidad`); Pablo, 6-oct: "se puede cambiar de plan, pero no se acumula el saldo".
- **Pago único**: una vez; el código queda del cliente al abonar el total. Seña y saldo al
  entregar. Mantenimiento aparte y opcional: $15.000 por mes (`tipos[].mantenimiento`).
  Hosting y dominio incluidos el primer año; a nombre del cliente, aparte (`hosting_pago_unico`).
- **Propiedad del código**: pago único al abonar el total; anual con el tercer pago (a los 2 años de contratar); mensual a
  los 18 meses (`titularidad`, `entrega_codigo`). Licencias de terceros no se transfieren (`licencias`).
  «Sin permanencia» quiere decir que puede cancelar cuando quiera; después de 18 meses puede reclamar el
  código de la web e irse con otro (Pablo, 10-dic: `trasladar_web`, que antes hablaba de «permanencia de 18
  meses»).
- **Mantenimiento**: actualizaciones, seguridad, arreglos, soporte y un cambio por mes; incluido en
  mensual y anual (`mantenimiento`, `cambios_plan`). Los textos e imágenes los cambia el cliente desde
  el panel sin costo (`cambios_plan_panel`).
- **Carga de contenido**: "lo cargo yo?" → el cliente desde su panel (`carga`); "lo cargan
  ustedes?" → `carga_nosotros`, con las palabras de Pablo del 22-sep: algunos los cargamos para
  entregarla funcionando; todos, también, con un costo adicional según la cantidad. Cuánto cuesta
  la carga → Pablo (pendiente 4). **Menos de 30 productos los cargamos todos nosotros sin costo**
  (Pablo, 1-nov): está en `carga` y `carga_nosotros`; si ya dijo cuántos son (menos de 30), sale
  `carga_pocos` con su cantidad, y «cuánto cuesta la carga» con menos de 30 ya no va a Pablo.
- **Medios de pago de la tienda** (`medios_pago_tienda`, Pablo 9-oct): Mercado Pago, u otra billetera
  virtual si la prefiere; también transferencia o efectivo. **Nombre que figura al cobrar**
  (`mp_nombre_negocio`, Pablo 9-oct): el que configure como nombre del negocio en Mercado Pago.
- **Plazos**: la web queda lista en **menos de 7 días** desde que se arranca con el plan y se pasa el
  contenido (`plazos`, `proceso`, `demo_tiempo`, `tiempo_entrega` y los links de pago de después de la
  demo). Pablo, 10-dic: «Tiene que decir siempre menos de 7 días» (antes había «unos 7 días» y «no
  demora más de 7 días»). La demo, en menos de 24 hs desde el formulario (`prediseno_link`).
- **Dominio y hosting**: incluidos, .com.ar, en Hostinger (`hosting`, `accesos`); el .com es un adicional
  de $15.000 y, al año, una renovación adicional de $40.000 (`dominio_com`; Pablo, 10-dic); el dominio
  puede quedar a nombre del cliente (`dominio_a_nombre`).
- **Demo**: gratis y sin compromiso (`demo_gratis`); queda disponible 5 días (`demo_vigencia`); es una
  primera versión, no la web final (`muestra_no_es_final`); dos modelos para elegir.
- **Funciones estándar** (ver matriz): formularios (`formularios`), mapa (`maps`), hasta 3 idiomas
  (`bilingue`), pixel y Analytics (`pixel`), envíos (`envios`), cupones (`cupones`), estadísticas
  (`estadisticas`), usuarios (`usuarios`), reseñas, Instagram.
- **Lo que no hacemos**: publicidad y redes (`marketing`), logos (`logo`, `sin_logo`), webs sobre
  Tiendanube/Shopify/WordPress (`plataformas`), trabajar sobre una web ya hecha (`ya_tiene_plataforma`,
  ver pendiente 7).
- **Empresa**: Tigre, Buenos Aires, trabajo remoto (`ubicacion`); Factura C (`facturacion`); sin
  comisión por venta, solo la del medio de pago (`comisiones`); emprendimientos y negocios chicos sí
  (`emprendimientos`).

**Preguntas frecuentes que no tenían respuesta oficial (10-dic, Pablo: «arreglalo!»).** Cada respuesta
se armó solo con lo que ya estaba dicho:
- `sena`: anual {sena} y el resto al terminar; pago único $80.000 (sitio) / $100.000 (resto); el mensual
  arranca con el primer mes (`tipos`, páginas pago/unico240 y unico330, términos).
- `cuotas`: ver pendiente 2 (resuelto).
- `mensual_transferencia`: sí, el mensual también por transferencia si la pide; el día que se renueva le
  pasamos los datos y manda el comprobante (Pablo, 11-dic: «si pide transferencia, sí se hace por
  transferencia; solo lo sacamos del enlace»). `medios_pago` y `cuotas` lo dicen igual.
- `mantenimiento_pago_unico`: el mantenimiento del pago único ({mantenimiento_mes}) ya incluye la renovación
  del hosting y el dominio (respuesta rápida de Pablo del 26-sep y términos).
- `devolucion`: el texto de siempre (Pablo, 15-sep), ahora también como respuesta oficial.
- `cambio_mes`: puede ser grande (textos, imágenes, modificar o sumar una sección), no rehacer el diseño
  desde cero (términos y condiciones).
- `condiciones`: no se firma contrato (Pablo, 11-dic); quedan por escrito en gokywebs.com/terminos (lo que
  ya dicen las páginas de pago).
- `no_renueva_anual`: la web deja de estar publicada y se reactiva con el pago (términos; plantilla de baja
  del 30-nov).
Las dos que no tenían dato las contestó Pablo el 11-dic:
- `horario_atencion`: «de 9 a 22 h, y los fines de semana también».
- `secciones`: la web «puede tener hasta 10» secciones.

Claves de `info` que este flujo NO ofrece al modelo: `otra` (comodín), `rangos` (duplica
`precio_sin_rubro`). Las dos claves virtuales que sí suma: `descuento` y `pago_antes_demo`
(`pago_antes_o_despues`: "El primer diseño es sin cargo: lo ves antes de decidir…").

## 4. Matriz: estándar vs. requiere a Pablo

Estándar (se cotiza y se contesta solo):
- Tienda: catálogo, carrito, Mercado Pago, botón de WhatsApp, envíos por código postal / retiro /
  costo por zona, cupones, estadísticas, usuarios, stock y pedidos desde el panel, mayorista y
  minorista. Quien fabrica lo que vende (impresión 3D, costura, artesanías) también es tienda, con
  sus trabajos a pedido (Pablo con Ronin3d y Kassu, 9-oct). La palabra "catálogo" sola no cambia
  nada: si vende productos, se asume venta online.
- Informativa: secciones, trabajos, formulario de contacto, mapa, Instagram, reseñas, idiomas,
  carta (gastronomía), botón para pedir turno por WhatsApp. Gastronomía con pedidos desde la web
  es tienda (Pablo, pizzería del 9-oct).
- Cursos (Pablo, 4-nov): preguntar si son presenciales o virtuales cuando aún no lo dijo.
  Virtuales o mixtos: se asume enseñanza desde la web, con panel, acceso de alumnos y material.
  Solo presenciales para mostrar y recibir consultas: informativa; autogestión o reservas según lo pedido.
- Inmobiliaria: fichas con fotos y video, buscador por zona, tipo y precio, consultas por WhatsApp.
- Reservas: turnos online donde el cliente elige día y horario.
- Cualquier web: pixel de Meta, Analytics, SSL, hosting y dominio.

Requiere a Pablo (el bot se calla y lo marca en el panel con el motivo):
- CRM, sistema de gestión interna, app, software a medida.
- Conexión con Mercado Libre o con un sistema que ya usa (Tango, ERP…); facturación electrónica;
  sincronización de stock/precios con otro sistema.
- Marketplace de varios vendedores; entrega automática de archivos al pagar; portal de noticias.
  La cantidad de productos ya no deriva (9-oct): se avisa con `muchos_productos`.
- Cuotas sin interés, cualquier condición de pago fuera de las aprobadas. Qué pasa si un mes no
  puede pagar: antes de la demo lo resuelve Pablo; después de la demo sale `dejo_de_pagar` (1-nov:
  no hay mes de gracia, se espera hasta 15 días y la fecha de renovación se mantiene).
- Internacional con pago único. Mayorista con dropshipping o importador con catálogo grande (Pablo
  cotizó a mano $40.000 / $260.000 el 9-oct).
- Cuánto cuesta que carguemos nosotros todos los productos.
- Dos webs distintas.
- Problemas para abrir o completar el formulario; pagos avisados o comprobantes; reclamos;
  negociaciones; pedidos de excepción; pedido de llamada o de hablar con una persona; clientes
  que ya trabajan con nosotros; conocidos y referidos; quien busca trabajo o vende algo.
- Cualquier pregunta sin respuesta oficial.

**Desde el 1-nov, «solo calla en esa» (Pablo):** cuando algo requiere a Pablo, el bot calla en ESE
mensaje y le suena el aviso, pero no bloquea el chat: si el cliente vuelve a escribir y Pablo no
contestó, el flujo sigue (`comercial_pausa_n`). Si Pablo contestó, su eco pone el control manual y el
bot calla como siempre. Que el bot retome después de un silencio NO es un error.

### Después de la demo (1-nov, casilla «Bot después de la demo», apagada de fábrica)
Con la casilla prendida el bot sigue después del formulario completo y de la demo: pregunta cuál de
los dos modelos le gustó y lo toma; con «me gustó» / «quiero avanzar» manda el link de pago de la
modalidad elegida (mensual, anual con seña, único con seña, pago inicial en el grupo B), validado
contra las páginas de `pago/`; si rechaza Mercado Pago, alias `gokywebs` + CBU; anota los cambios
que pide y contesta `cambios_demo`; «ya pagué» o comprobante → «Perfecto, revisamos el pago y te
confirmamos por acá» + aviso a Pablo; «lo veo y te aviso» → corto, sin link. Respuestas oficiales de
esta etapa: `google_difusion`, `dominio_com_ar`, `dejo_de_pagar`, `cambios_demo`, `comisiones_mp`,
`tiempo_entrega`, `material_web`; antes de la demo se sumó `demo_tiempo` («menos de 24 hs»).
`dejo_de_pagar` dice lo que Pablo definió el 1-nov: si se atrasa un mes se lo espera hasta 15 días,
la fecha de renovación no se corre, y a los 18 meses con el plan activo puede pedir la titularidad
del código (el «mes de gracia» que contestó en algunos chats de octubre ya no va).

### Después del pago (1-nov)
El poller (`pagos.php`) cruza los cobros de Mercado Pago con los chats; al confirmar, el bot manda
el «Genial, recibido… te escribo desde otro número» de Pablo y se calla (el onboarding por el chat
—modelo, email si hay panel, logo y fotos, cambios— existe pero está apagado de fábrica).

### Los datos de la demo por el chat (9-nov, `datos-demo.php`)
Pablo, 9-nov: «no se envía más el link del formulario. El bot en lugar de dar form, pide los datos…
y el bot arma el prospecto». Cómo quedó:
- En el lugar del link (`wabot_oferta_diseno_form_texto`, que usan el flujo comercial, el borde
  viejo y el botón «form» del panel) va el texto de Pablo con la lista de lo que pedía el
  formulario, en su orden: nombre del negocio, qué ofrece, Instagram, colores, referencia, qué
  incluir sí o sí, logo y fotos. En Instagram se suma el WhatsApp. Al que ya mandó los datos no se
  le vuelven a pedir.
- La charla queda como con el link mandado (`link_form_enviado`, `form_link_mandado_ts`, estado
  `formulario`): embudo, columna del panel y reglas de después del link iguales. La marca propia es
  `datos_pedidos_ts` (la pone `wabot_conv_transcript`, también si Pablo pega el texto desde el panel).
- Con el pedido hecho, cada mensaje del cliente se lee primero con GPT (tarea `datos_demo`, JSON
  estricto `datos_demo_v1`: ¿son los datos?, y cada campo por separado), juntando todo lo que escribió
  desde el pedido (de a varios mensajes también). Un «ok», «dale», «después te paso» o una pregunta
  corta no gastan la llamada. Si no son los datos, sigue el flujo de siempre (dudas, material, humano).
- Con los datos: se completa la charla igual que `wabot_form_lead_procesar` (nombre_negocio,
  descripcion, colores o «A elección del diseñador», instagram, referencia, incluir, telefono_wsp en
  Instagram), línea `[Datos de la demo por chat] …` en el transcript, `form_completado_ts`,
  `origen_prediseno = chat`, la MISMA ficha de `propuestas` con `wabot_firestore_lead` (Copiar 10,
  demo automática y Presentar no cambian; el nombre que dio el cliente manda sobre el de la IA en
  `nombre_negocio`), `LeadSubmitted` a Meta, `bot_off` (salvo «Bot después de la demo») y la
  confirmación en el mismo turno (`datos_demo_recibidos`, con «hoy a la tarde» / «mañana»). La de los
  5 minutos ya no sale.
- Falta lo esencial (el nombre, o qué ofrece cuando la charla tampoco lo sabe): se le pide una vez
  (`datos_demo_faltan`); la segunda vez sin eso, lo ve Pablo en silencio. Instagram sin WhatsApp:
  `prediseno_whatsapp` hasta dos veces.
- Sin OpenAI (caída, sin key): un texto con cuerpo y sin pregunta se toma como los datos, todo en el
  resumen, y la línea del transcript avisa «leído sin IA».
- Casilla Ajustes → IA «Pedir los datos de la demo por el chat» (`datos_por_chat`, prendida de
  fábrica): destildada vuelve el link de /form/. Las suites viejas corren con el link
  (`WABOT_TEST_FORM_LINK` en test-lib.php); `test-datos-demo.php` prueba el pedido por el chat.
- Lo que NO cambió: /form/ sigue en línea (links viejos y quien lo complete a mano siguen creando
  la ficha), las fotos que mandan por WhatsApp se cuelgan de la ficha como siempre
  (`wabot_logo_sincronizar`), y la hora de la demo ya no se pregunta (Presentar usa el turno de
  siempre según la hora en que llegan los datos).

## 5. Contradicciones y vacíos que necesitan decisión de Pablo

**Resueltas el 9-oct a la noche:** la informativa no tiene panel (punto 9: las reservas online son
del plan con panel; el texto `turnos` ya no se le ofrece al modelo); miles de productos con aviso
(punto 4, en lo que respecta a la cantidad: la carga inicial por nosotros sigue abierta); mantenimiento
del pago único $15.000 para todos, opcional; dominio transferido con el primer pago; envíos por
provincia; internacional $40.000 / $240.000; catálogo y turnos en el plan con panel (punto 10,
también en presupuestos/catalogo y presupuestos/turnos); hosting y dominio del pago único (punto 1).
Siguen abiertas las de abajo.

El bot no inventa ninguna de estas condiciones: donde hay dos versiones usa la que se indica.

1. ~~Hosting y dominio en el pago único~~ **Resuelto (9-oct):** incluidos el primer año; si los
   quiere a su nombre, aparte. El bot contesta con `hosting_pago_unico`. El texto viejo "corren por
   tu cuenta" quedó solo en el catálogo de respuestas rápidas anterior al 3-oct, ya reemplazado.
2. ~~**Cuotas.**~~ **Resuelto (10-dic, Pablo: «arreglalo!»):** `info.cuotas` dice lo que ya estaba en sus
   mensajes del 26-sep, en los términos y en las páginas de pago: el pago único se puede pagar en cuotas
   con intereses, con tarjeta; el anual, por transferencia o con tarjeta; el mensual es una suscripción de
   Mercado Pago. Las cuotas sin interés siguen siendo para Pablo.
3. ~~**Dominio .com.**~~ **Resuelto (10-dic):** Pablo: «.com es un adicional de $15.000 y al año renovación
   adicional de $40.000». Es lo que ya decía `info.dominio_com` desde el 12-nov.
4. **Carga inicial de productos.** En parte resuelto (9-oct): "se pueden cargar todos ustedes?"
   se contesta con las palabras de Pablo del 22-sep (`carga_nosotros`: algunos los cargamos; todos,
   con costo adicional según la cantidad). Sigue abierto el monto: `catalogo_carga` dice $500 por
   producto (texto de Pablo del 28-sep, también en su chat del 22-sep); el bot no lo dice y pasa la
   pregunta a Pablo.
5. **Dos webs.** El código del 28-sep cotiza las dos con 20 % de descuento en ambas; el plan dice que
   no se manejan descuentos y pide no inventar la resolución; Pablo (5-oct) cotizó a mano "$40.000
   mensual / $240.000 anual por las dos webs". El flujo nuevo las deriva a Pablo con el motivo.
6. **Montos fuera de lista que Pablo dio a mano** ($40.000 / $240.000 para cursos con alcance a
   Latinoamérica, $40.000 / $250.000 para una tienda con dedicatorias y entregas por franja horaria):
   el bot no los usa para cotizar; solo los respeta si ya están en esa charla.
7. **Web existente.** `info.ya_tiene_plataforma`: "no trabajamos sobre webs hechas: hacemos una nueva";
   respuesta rápida: "se puede trabajar sobre una web existente o hacer una nueva". El bot usa
   `ya_tiene_plataforma`.
8. **"Demo" vs. "primer diseño / muestra".** El plan y los textos de Pablo dicen "demo"; varias
   respuestas oficiales (`ejemplos`, `demo_gratis`, `que_necesitan`, `sin_fotos`, `muestra_no_es_final`,
   `proceso`) dicen "primer diseño" o "muestra". No cambia condiciones; conviene unificar la palabra.
9. **Turnos online en una informativa.** `info.turnos` y `info.usuarios` dicen "está incluido, no se
   paga aparte"; según el plan, las reservas online son la solución `reservas` (plan con panel). El
   flujo nuevo no le ofrece `turnos` al modelo (la solución `reservas` lo cubre); `usuarios` sigue
   disponible. Confirmar si una informativa ($20.000) puede tener turnos online.
10. ~~Catálogo = plan con panel~~ **Resuelto (9-oct):** $30.000 / $190.000, igual que turnos; las
    páginas presupuestos/catalogo y presupuestos/turnos ya cobran eso.
11. **Seña y saldo del pago único** se nombran en `WABOT_RR_PAGO_UNICO` y en las páginas de pago/;
    el bloque aprobado del plan no los menciona. El bot no los dice salvo que pregunten (`pago`).
12. **Cliente sin rubro claro.** Regla del 28-sep: sin negocio no hay precio (el bot pregunta a qué se
    dedica). Pero el 9-oct Pablo le cotizó el plan con panel a uno que solo dijo "es de servicio la
    página, con publicaciones mensuales" y quería gestionarla él. El bot sigue preguntando.
13. **Dropshipping.** Pablo cotizó a mano $40.000 / $260.000 a una mayorista con dropshipping (9-oct).
    El bot se lo pasa a Pablo; falta decidir si ese es un plan de lista.
14. ~~**`que_necesitan`** dice que el formulario pide el nombre; el formulario no lo pide desde el 2-oct.~~ Resuelto el 9-nov: el texto ya no nombra el formulario (los datos se piden por el chat).

## 6. El revisor (9-oct a la noche)

Pablo: "que pueda autodarse cuenta de que está desviándose o respondiendo idioteces incoherentes, o si
se saltea respuestas". Antes de que salga, una segunda llamada a GPT Sol (`comercial_revisor`) lee la
charla, la decisión y los mensajes exactos que va a recibir el cliente, con las reglas del asistente y
esta ficha. Marca: no_contesta, contradice, incoherente, se_desvia, repite, decide_por_cliente,
se_saltea_paso, inventa, promete, tono, otro. No marca los bloques aprobados, lo que cumple las
reglas ni los pases a Pablo.

- Si marca algo, el modelo corrige una vez con lo que dijo (`wabot_comercial_decidir`).
- Si lo corregido sigue con un problema grave (no_contesta, contradice, incoherente,
  decide_por_cliente, se_saltea_paso, inventa, promete): en automático no sale y queda para Pablo
  con el motivo "Revisión: …"; en sugerencias sale con el aviso en la tarjeta.
- Menor (repite, tono, se_desvia, otro): sale igual.
- Si el revisor no contesta, el turno sigue como estaba. Se apaga con `comercial.revisor = false`.
- No se revisan los pases a Pablo ni un formulario solo cuando el cliente no preguntó nada.

## 7. El contexto manda sobre el guion (2-dic, `contexto-comercial.php`)

Sale de la revisión de las charlas de diciembre. Lo que dice el cliente (o Pablo) queda anotado en la
charla al entrar el mensaje (`wabot_ctx_anotar`, desde `wabot_conv_transcript`) y todos los
seguimientos lo consultan dos veces: al decidir si corresponde y justo antes de mandar
(`wabot_seguimiento_freno` / `wabot_seguimiento_validar_envio`). No depende del prompt.

| Lo que pasó | Qué queda en la charla | Qué frena |
|---|---|---|
| Dijo que no («no puedo afrontar los costos», «no me interesa») | `rechazo_ts`, `rechazo_motivo` | todo: aviso sin precio, plantillas, recordatorio de datos (la espera se cancela) |
| Lo va a ver con otra persona o lo quiere pensar | `evaluando_ts` | todo, durante `seguimiento_evaluando_dias` (3) |
| Pidió una fecha, o Pablo se la dio («el viernes») | `retomar_ts` (ya existía) | todo hasta esa fecha; el recordatorio de datos se corre, no se pierde |
| Pidió una persona | `humano_pedido_ts` | el guion entero: el bot se calla y queda para Pablo hasta que él escriba |
| Pago confirmado o avisado | `pago_confirmado_ts`, `pago_avisado_ts` | todo |
| Pablo le dijo «sin apuro, avisame» | `pablo_espera_ts` | todo, incluido el recordatorio de datos |
| Pablo escribió después del cliente | `pablo_ultimo_ts` | los seguimientos de texto |
| Sin fecha acordada | — | nada sale antes de `seguimiento_min_horas` (24) desde su último mensaje |

- Lo que se frenó queda en `seguimiento_frenado` (cuál y por qué) y en el log `seguimiento_frenado`.
- El aviso de texto de las 23 h está apagado incluso con una configuración anterior. El mínimo configurable es de 24 h.
- La petición de no recibir mensajes se conserva aunque el cliente vuelva a consultar. Una consulta comercial puede reabrir un rechazo por precio.
- La ficha de demo puede armarse en silencio con lo que ya se sabe. El acuse de material recibido y la confirmación de datos completos respetan los frenos del chat. Pedir datos faltantes también respeta el mínimo y la ventana del canal. Si la ventana cerró, queda pendiente para Pablo.
- Antes de un envío automático se comprueba si entraron mensajes que el webhook todavía no incorporó a la charla.
- Un «ok», «gracias» o un pulgar no acepta la demo si antes dijo que lo iba a ver, si quiere mirar
  ejemplos primero, o si lo último que le pasamos fue otro precio (ahí se le pregunta si quiere la demo).
- **Precios** (`comercial.planes_orden = 'mensual'`): a una consulta nueva, un solo mensaje que arranca
  por el mensual del alcance, dice qué incluye y nombra el anual y el pago único con sus montos
  (`comercial.planes_mensual`). Si pregunta por el anual va primero el anual; si pregunta por el pago
  único, el bloque del 14-nov. Con `'unico'` vuelve todo al bloque del 14-nov. Los montos salen de
  `tipos`, como siempre.
- Nombra el alcance sin contar qué vende («una tienda autogestionable», «solo con WhatsApp»): se le
  pasa el precio de ese alcance y después una pregunta (`pregunta_negocio_alcance`). Si ya contó su
  proyecto, los valores de referencia de los dos alcances y una pregunta concreta (`precio_referencia`).
- **Presupuesto especial**: lo que Pablo pasa a mano fuera de lista (`wabot_presupuesto_especial`) no
  se reemplaza por el de lista ni se completa con un pago único que él no nombró. Si pide el precio
  otra vez, se repite el suyo; si pide otra cotización, la ve Pablo. Una sola modalidad ofrecida ya es un presupuesto. Si una tienda tiene un descuento que coincide con el precio del sitio sin panel, o se acordó otra seña, el enlace de cobro queda para Pablo. El panel y el bot comprueban modalidad, alcance e importe.
- El cliente puede pasar sus propias imágenes. En webs con panel puede cambiarlas y cuenta con un video tutorial. En tienda también gestiona productos, pedidos y stock. El plan mensual incluye soporte.
- **Modelo 1 / 2** después de la demo: se anota el modelo, pero no es avanzar ni pedir el pago.
- **Ejemplos por rubro**: salen de `portfolio/data.js` (`wabot_ejemplos_buscar`), solo trabajos
  `online` con link propio. Si no hay de ese rubro se dice eso, sin afirmar que nunca se hizo. Las
  frases del modelo sobre si se hizo o no una web de un rubro no salen.
- **Estado comercial** (`wabot_estado_comercial`): se calcula con lo que la charla ya guarda, sin
  campos nuevos que migrar. Incluye «Evaluación pendiente de retomar» al vencer el plazo. Los estados van de «Consulta pendiente de calificar» a «Pago confirmado /
  desarrollo».
- **Charlas que ya estaban en curso**: las señales se anotan al entrar cada mensaje, así que las de
  antes de publicar no las tienen. `php wabot/contexto-repaso.php` relee todas las conversaciones, incluidas las antiguas con seguimientos pendientes, y muestra
  qué anotaría en seco. Con `dias=N` se acota por modificación. Con `aplicar` las anota. No manda ni cancela nada: lo pendiente lo frena cada
  cron en su validación de antes de mandar.
- Los detectores (`wabot_ctx_rechazo`, `wabot_ctx_evalua`, `wabot_ctx_pide_humano`,
  `wabot_ctx_pablo_espera`) son angostos a propósito y se ajustaron con las frases reales de la
  primera semana de diciembre: la respuesta automática de WhatsApp Business no es un no; «podés darlo
  de baja cuando quieras» no es «sin apuro»; el texto de una foto no es del cliente.
- Pruebas: `php wabot/test-contexto-comercial.php` (156 casos, sin red y sin mandar nada).
