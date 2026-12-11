# Plantillas de WhatsApp que usa el bot

Fuera de las 24 h desde el último mensaje del cliente, Meta **no deja mandar
texto libre**: una plantilla aprobada es la única forma de volver a escribirle.
Se cargan en **WhatsApp Manager → Herramientas de cuenta → Plantillas de
mensajes**. El nombre va en minúsculas y con guiones bajos; la categoría de todo
lo que sea "volver a contactar para vender" es **Marketing**.

## Seguimiento automático de la demo

El cron `seguimiento.php` la manda a las 18:00 (hora argentina), en la primera
ejecución después de que pasen 72 horas desde una demo entregada por el bot,
si el cliente no respondió, el chat no es favorito y no hay un cierre o baja.
Solo entran demos presentadas a partir del 24/09/2026 a las 18:00.
Se registra el intento antes de llamar a Meta para evitar duplicados si hay
un tiempo de espera. Si falla, queda disponible el botón manual.

| Campo | Valor |
|---|---|
| **Clave en el bot** | `plantillas.confirmacion_demo_48h` (se edita en el panel, pestaña Ajustes) |
| **Nombre aprobado en Meta** | `seguimiento_demo_72h` |
| **Idioma** | `es_AR` |
| **Categoría** | Marketing |

**Cuerpo aprobado:**

```
Hola! Te escribo para saber si pudiste ver la demo que te enviamos. Si hay algo que quieras cambiar, lo podemos ajustar. Cuando puedas, contame qué te pareció
```

Si algún día se aprueba otra, alcanza con cambiar el nombre y el idioma desde el
panel: el cron toma lo que haya en esa clave.

## Seguimiento automático de interesados

`seguimiento_interesado` se manda a las 18:00 cuando el chat está marcado como
favorito y pasaron cuatro días completos desde el último mensaje registrado del
cliente, del bot o escrito a mano desde el panel. Al mandarla, el chat sale de
favoritos. Volver a ponerle la estrella lo programa de nuevo (20-oct): si el
cliente contestó aquella plantilla se repite la misma; si no la contestó, va
`seguimiento_demo_72h` (si tuvo demo y nunca le llegó) y, si no, nada.
Desde **Admin → Seguimientos** también se puede enviar la misma plantilla a mano
a un contacto sin estrella. Ese envío no lo marca como favorito ni programa
envíos automáticos; la plantilla queda registrada para no repetirla en el chat.
Los favoritos que ya estaban marcados antes de activar este flujo no entran:
hay que quitar y volver a poner la estrella para programarlos.
Los mensajes enviados por fuera del panel no quedan registrados en ese reloj.
La opción «Automática a las 18 h» en Ajustes permite apagar cada flujo sin
desactivar el botón manual de la plantilla.

**Cuerpo aprobado:**

```
Hola, cómo estás?
```

## El mantenimiento contado por WhatsApp (29-oct)

Dos plantillas de **Utilidad** que salen solas desde `wabot/webs.php` (lo corre
`seguimiento.php` cada media hora) a los clientes que están en Mantenimiento en
el admin: los mensuales activos (con o sin suscripción de Mercado Pago) y los
del plan anual. El admin le pasa esa lista al bot cada vez que cambia
(`webs_sync`), con el dominio cargado en cada ficha. Las dos están apagadas en
Ajustes hasta que Meta las apruebe.

### Resumen mensual de la web

Desde el día 1 de cada mes, de 10 a 20 h, una vez por cliente, con los datos
del mes anterior. Si el 1 no sale (cron caído), sale otro día del mes. No sale
si la web está caída en ese momento (espera a que vuelva) ni si ese mes tiene
menos de 15 días monitoreados (el primero sale completo, no a medias). Pablo
recibe un push con cuántos salieron y a quiénes no se les pudo mandar.

| Campo | Valor |
|---|---|
| **Clave en el bot** | `plantillas.reporte_mensual_web` |
| **Nombre en Meta** | `resumen_mensual_web` (id 1501361901866167, creada por la API el 1-dic) |
| **Idioma** | `es_AR` |
| **Categoría** | Utilidad |
| **Variables** | {{1}} nombre, {{2}} mes, {{3}} negocio, {{4}} disponibilidad, {{5}} visitas |

**Cuerpo cargado en Meta:**

```
Hola {{1}}, te paso el resumen de {{2}} de la web de {{3}}:
✅ Disponibilidad: {{4}}
👥 Visitas: {{5}}

Si necesitas algo, escribime, saludos!
```

Ejemplos de valores: `Juan`, `octubre`, `Panadería Sol`, `100 % (online todo el mes)`,
`312 visitas`. Otros valores posibles: `99,8 % (una caída de 1 hora, ya resuelta)`,
`sin visitas registradas`.

**Sin errores desde el 1-dic.** La primera versión (`reporte_mensual_web` en Meta)
tenía fija la línea `🛠️ Errores: {{6}}`. El resumen de noviembre salió con
«14 detectados, en revisión» y los clientes se asustaron («¿cuáles son los
errores?»). Ese día se apagó el envío automático, se les mandó una aclaración
(`wabot/aclaracion-errores.php`, plantilla `aclaracion_errores_web`) y el bot
pasó a la plantilla nueva. Un Ajustes guardado con el nombre viejo se corrige
solo al cargar la config (`wabot_config_load`). Los errores se siguen
calculando para lo que ve Pablo en Mantenimiento, pero no van al cliente.

De dónde sale cada número:
- **Disponibilidad**: el bot pide la portada de cada dominio cada media hora
  (`wabot/data/webs-estado.json`). Lo que falla se vuelve a pedir en la misma
  pasada antes de contarlo como caída.
- **Visitas**: la señal de vida de `err/err.js` (una por navegador por día, sin
  bots), que `err/log.php` suma por web en `err/data/visitas-AAAA-MM.json`.

### Web caída y resuelta

Cuando una web que estuvo caída 20 minutos o más vuelve a responder, en horario
(10 a 20 h; si fue de noche sale a la mañana), como mucho una vez por día por
web. Pablo recibe el push siempre, al caerse y al volver, esté o no activa la
plantilla.

| Campo | Valor |
|---|---|
| **Clave en el bot** | `plantillas.web_caida_resuelta` |
| **Nombre en Meta** | `web_caida_resuelta` |
| **Idioma** | `es_AR` |
| **Categoría** | Utilidad |
| **Variables** | {{1}} nombre, {{2}} negocio, {{3}} desde, {{4}} hasta |

**Cuerpo para cargar en Meta:**

```
Hola {{1}}, te aviso que la web de {{2}} dejó de responder {{3}} y {{4}} ya estaba funcionando otra vez. Lo detectó nuestro monitoreo y quedó registrado. Si ves algo raro, escribinos por acá.
```

Ejemplos: `Ana`, `Gomería Lorenzo`, `hoy a las 3:00`, `hoy a las 3:30` (también
`ayer a las 23:30` o `el 3/11 a las 23:30`).

## Cobro rechazado de la suscripción (12-nov)

El día siguiente al primer intento rechazado de la mensualidad en Mercado Pago,
de 10 a 20 h, una sola vez por cobro (los reintentos de MP no mandan otra). Si
MP ya lo cobró en un reintento, no sale. `wabot/cobros-rechazados.php`; el admin
le pasa al bot qué cliente es cada suscripción (`cobros_rechazados_sync`). Si la
suscripción no tiene cliente, está vinculada solo por la fecha o falta el
teléfono, no se le manda nada al cliente y Pablo recibe el aviso.

| Campo | Valor |
|---|---|
| **Clave en el bot** | `plantillas.cobro_rechazado` |
| **Nombre en Meta** | `cobro_rechazado_cuota_mensual` (creada por la API el 12-nov, id 3880416228764993; la primera versión, `cobro_rechazado_plan_mensual`, sin la transferencia, quedó sin usar) |
| **Idioma** | `es_AR` |
| **Categoría** | Utilidad |
| **Variables** | {{1}} nombre, {{2}} negocio, {{3}} monto |

```
Hola {{1}}, te aviso que Mercado Pago no pudo cobrar la cuota mensual de la web de {{2}} ({{3}}). Revisá que la tarjeta tenga fondos o esté vigente: Mercado Pago lo vuelve a intentar en los próximos días. Si querés cambiar el medio de pago, lo hacés desde la app de Mercado Pago, en Suscripciones. Si preferís, también podés pagar por transferencia al alias gokywebs y mandarnos el comprobante por este chat. Cualquier duda, escribinos por acá.
```

Ejemplos: `Juan`, `Panadería Sol`, `$20.000`.

## Sin «¿» ni «¡» (10 y 11-dic)

Pablo: nunca «¿» ni «¡» en los textos para clientes. Cinco plantillas aprobadas los
tenían (dos el 10-dic; el «¡Gracias!» de otras tres, el 11-dic) y una plantilla de Meta no se edita: van
nuevas, `*_v2`, con el mismo texto sin los signos de apertura. Se crearon por la API el 10 y el 11-dic (`wabot/plantillas-sin-signos.php`,
modos `ver`, `crear` y `estado`). Hasta que Meta aprueba cada una sigue la de antes
(`WABOT_PLANTILLAS_SIN_SIGNOS_VIEJAS` en `lib.php`); el cron de `seguimiento.php`
pregunta cada media hora, deja la marca `data/migrated/sin-signos-aprobadas.json`
(clave → categoría que le dio Meta) y le avisa a Pablo. Cada una pasa sola apenas
la aprueban.

| Clave en el bot | Antes (aprobada) | Nueva | Id | Categoría pedida | Variables |
|---|---|---|---|---|---|
| `plantillas.aviso_pago_48h` | `pago_pendiente_semana_datos` | `pago_pendiente_semana_datos_v2` | 2603656250116684 | Utilidad | {{1}} nombre, {{2}} negocio, {{3}} monto |
| `plantillas.suscripcion_cancelada` | `suscripcion_baja_consulta` (Meta la aprobó como Marketing) | `suscripcion_baja_consulta_v2` | 1665548852015726 | Utilidad; Meta la aprobó como Marketing (11-dic) | {{1}} nombre, {{2}} negocio, {{3}} activo hasta (dd/mm/aaaa) |
| `plantillas.renovacion_por_fuera` | `renovacion_plan_mensual_datos` | `renovacion_plan_mensual_datos_v2` | 1348532597356689 | Utilidad | {{1}} nombre, {{2}} negocio, {{3}} monto |
| `plantillas.recordatorio_pago_pendiente` | `pago_pendiente_recordatorio_link` | `pago_pendiente_recordatorio_link_v2` (con el mismo botón «Pagar con Mercado Pago») | 1648789239475746 | Utilidad | {{1}} nombre, {{2}} negocio, {{3}} monto, {{4}} fecha; botón {{1}} pago |
| `plantillas.pago_recibido` | `pago_recibido_plan_mensual` | `pago_recibido_plan_mensual_v2` | 1535108235135346 | Utilidad | {{1}} nombre, {{2}} monto, {{3}} negocio, {{4}} fecha |

Las dos del 10-dic, aprobadas el 11-dic (la de la suscripción, como Marketing). Las tres del
11-dic: el texto es el de siempre con «Gracias!» en vez de «¡Gracias!» (textos.php).

```
Hola {{1}}, cómo estás? Te escribimos porque todavía no nos figura el pago del plan mensual de la web de {{2}} ({{3}}). Si ya lo hiciste, mandanos el comprobante por acá y lo registramos. Si no, podés transferir a estos datos en los próximos 7 días así la web sigue en línea sin cortes:

Alias: gokywebs
CVU: 0000003100053462800156
Nombre: Pablo Travi

Si necesitás más tiempo o pasó algo, contanos y lo vemos juntos. Gracias!
```

```
Hola {{1}}, vimos que se dio de baja la suscripción de Mercado Pago de la web de {{2}}. El servicio sigue activo hasta el {{3}}. Querés seguir con el servicio pagándolo por otro medio, como transferencia, o preferís darlo de baja? Contanos por este chat y lo dejamos resuelto.
```

Ejemplos: `Juan`, `Panadería Sol`, `$25.000` / `15/12/2026`.

## El texto en el chat del panel

Meta no devuelve el cuerpo de la plantilla al mandarla: lo que queda escrito en
el chat es el campo «Texto aprobado en Meta» de cada plantilla en Ajustes. Si se
cambia la plantilla por otra, hay que cambiar también ese texto. Si queda vacío,
el chat muestra `[Plantilla de WhatsApp: nombre]`, para que el envío no quede
invisible.

## Qué pasa después

- Después de enviar cualquier plantilla, el bot queda apagado en esa
  conversación y Pablo toma el control. Solo el botón «Encender bot acá» puede
  devolverle el control.
- **Se paga por mensaje.** Las de Marketing tienen costo por envío; el texto
  libre dentro de las 24 h es gratis.
- Cuando el cliente contesta, **reabre la ventana de 24 h** para escribirle
  texto libre. El bot sigue apagado hasta que Pablo lo encienda en ese chat.
- No mandar la misma plantilla dos veces al mismo cliente: Meta mide quejas y
  bloqueos y puede limitar el número.

## Guía de la web en PDF (16-nov)

La guía de cada web (Perfil de Negocio de Google, Google Ads, QR) con el PDF como
encabezado. No sale sola: `wabot/guias.php` por consola (ssh), con una lista que
aprueba Pablo; no se manda a bajas/pausados (no están en `data/webs.json`) ni a
quien tenga un cobro de MP rechazado en los últimos 40 días. Los PDF están en
`/guias/` del sitio (https://gokywebs.com/guias/<archivo>.pdf); lo enviado queda
en `data/guias-enviadas.json`.

| Campo | Valor |
|---|---|
| **Clave en el bot** | `guia_web` (fija en `guias.php`, no está en Ajustes) |
| **Nombre en Meta** | `guias_web` (creada por la API) |
| **Idioma** | `es_AR` |
| **Categoría** | Utilidad |
| **Encabezado** | Documento (el PDF de la guía) |
| **Variables** | {{1}} nombre, {{2}} negocio |

**Cuerpo:**

```
Hola {{1}}, te paso la guía de la web de {{2}}: cómo aparecer en Google Maps con el Perfil de Negocio, cómo hacer publicidad en Google y el código QR de tu web para imprimir. Cualquier duda, escribime por acá.
```
