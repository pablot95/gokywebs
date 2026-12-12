<?php
/**
 * wabot/admin.php — panel del bot de WhatsApp.
 * Pestañas: Conversaciones · Revisión · Respuestas rápidas · Ajustes · Estado.
 * Los textos del bot viven en código (textos.php): el panel ya no los edita.
 * Auth: normalmente entra por el login de Firebase del admin (ver auth.php);
 * la clave de WABOT_ADMIN_PASS queda como respaldo para acceso directo.
 */

require_once __DIR__ . '/redactor.php';
require_once __DIR__ . '/respuestas-rapidas.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/presentar.php';
require_once __DIR__ . '/renovacion.php';
require_once __DIR__ . '/cobros-rechazados.php';
require_once __DIR__ . '/webs.php';
require_once __DIR__ . '/revision.php';
require_once __DIR__ . '/anuncios-stats.php';
require_once __DIR__ . '/meta-gasto.php';
require_once __DIR__ . '/pagos.php';
require_once __DIR__ . '/clientes.php';
require_once __DIR__ . '/auditar-vinculos.php';

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', WABOT_DATA . '/log/php-errors.log');

// Sesión larga: el panel vive embebido en el admin, no queremos pedir la clave todo el tiempo.
require_once __DIR__ . '/sesion.php';
wabot_sesion_iniciar();

// Modo embebido (dentro del iframe de admin/dashboard.html): sin encabezado propio.
// Se guarda en la sesión para no tener que arrastrar ?embed= en cada link interno.
if (isset($_GET['embed'])) $_SESSION['wabot_embed'] = !empty($_GET['embed']);
$embed = !empty($_SESSION['wabot_embed']);

/* ── Login ── */
if (isset($_GET['salir'])) { session_destroy(); header('Location: admin.php'); exit; }
if (!empty($_POST['clave'])) {
    // Cinco intentos cada 15 minutos por IP (10-nov): antes se podía probar claves sin tope.
    $ipLogin = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    if (!wabot_form_rate_ok('login:' . $ipLogin, 5, 900)) {
        $errorLogin = 'Demasiados intentos. Probá de nuevo en 15 minutos.';
        wabot_log('login_bloqueado', ['ip' => $ipLogin]);
    } elseif (hash_equals(WABOT_ADMIN_PASS, (string)$_POST['clave'])) {
        session_regenerate_id(true);
        $_SESSION['wabot'] = true;
    } else {
        $errorLogin = 'Clave incorrecta';
        wabot_log('login_fallido', ['ip' => $ipLogin]);
    }
}
$logueado = !empty($_SESSION['wabot']);
/* La sesión ya está leída: se suelta el archivo acá (9-nov). PHP lo tiene
 * trabado hasta que termina el script, así que cada pedido del panel —la
 * lista, el chat, cada foto de la lista, el envío— esperaba al anterior en
 * fila: con 50 fotos por pantalla el panel se sentía tildado. Nada de acá en
 * adelante escribe en $_SESSION (el login, «salir» y el modo embebido están
 * arriba; auth.php tiene su propio inicio). */
session_write_close();

/* Solo el chat (9-nov): el panel abre un chat sin recargar la página. Con
 * ?solo=chat la respuesta es el <section class="conv-main"> de esa charla y su
 * script, nada más; el JS de la lista reemplaza la sección y corre el script.
 * La página entera se arma igual que siempre, pero en un búfer que se descarta
 * salvo esas dos partes (los marcadores están en la plantilla). */
$soloChat = $logueado && ($_GET['tab'] ?? '') === 'conversaciones' && ($_GET['solo'] ?? '') === 'chat' && trim((string)($_GET['ver'] ?? '')) !== '';
$fragChat = '';
if ($soloChat) ob_start();

$cfg = wabot_config_load();
$respuestasRapidas = wabot_respuestas_rapidas_load();

// Las cuatro pestañas del panel. Se define acá arriba porque el redirect de
// las pestañas viejas (textos, entrenamiento…) lo necesita antes del HTML.
$NAV_TABS = [
    'conversaciones' => 'Conversaciones',
    'clientes'       => 'Clientes',
    'revision'       => 'Revisión',
    'respuestas'     => 'Respuestas rápidas',
    'ajustes'        => 'Ajustes',
    'ia'             => 'IA',
    'estado'         => 'Estado',
    'cohortes'       => 'Inversión',
];

/**
 * Descarga de una foto o audio que mandó un cliente. GET porque es un link
 * navegable (<a href download>), no una acción; mismo gate $logueado que todo
 * lo demás. El nombre de archivo se valida contra el patrón exacto que genera
 * wabot_media_guardar(), así que no hay forma de pedir un path fuera de esa
 * carpeta aunque alguien manipule el query string.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'media') {
    $clave   = preg_replace('/[^0-9A-Za-z]/', '', (string)($_GET['tel'] ?? ''));
    $archivo = (string)($_GET['archivo'] ?? '');
    /* El nombre en disco lo generamos nosotros (timestamp + hex + extensión),
     * así que alcanza con exigir ESE formato: no hay forma de salirse de la
     * carpeta ni de pedir otra cosa. La extensión se acepta abierta porque
     * desde el 28-ago se guarda la que traía el archivo del cliente —un .cdr o
     * un .dwg son válidos para descargar aunque el bot no sepa leerlos— y
     * wabot_media_guardar() ya bloquea lo ejecutable antes de escribir. */
    $patron = '/^\d{8}-\d{6}-[0-9a-f]{8}\.[a-z0-9]{1,5}$/';
    if ($clave === '' || !preg_match($patron, $archivo) || wabot_media_ext_prohibida(pathinfo($archivo, PATHINFO_EXTENSION))) {
        http_response_code(400);
        exit('archivo invalido');
    }
    $ruta = WABOT_DATA . '/media/' . $clave . '/' . $archivo;
    if (!is_file($ruta)) {
        http_response_code(404);
        exit('no encontrado');
    }
    $mimes = array_flip(wabot_media_extensiones());
    $ext = strtolower(pathinfo($archivo, PATHINFO_EXTENSION));
    // modo=ver: para <img>/<audio>/<video> y el clic de "ver completa" — se
    // muestra inline en vez de forzar la descarga. Sin ese parámetro, el link
    // de "Descargar" sigue bajando el archivo como siempre. Solo se abre
    // inline lo que el navegador sabe mostrar sin ejecutar nada: un .docx o un
    // .zip servido inline no aporta y abre superficie al pedo.
    $inlineOk = ['jpg','png','webp','gif','ogg','mp3','m4a','amr','wav','aac','mp4','3gp','mov','webm','pdf','txt'];
    /* modo=mini (9-nov): la foto chica para la lista de chats. La lista mostraba
     * la original (30 a 90 KB, 50 por pantalla) y la volvía a bajar en cada
     * cambio de chat. Se genera una vez (wabot_media_miniatura) y, si no se
     * puede, sale la original. */
    $mini = ($_GET['modo'] ?? '') === 'mini';
    $servir = $ruta;
    $tipo = $mimes[$ext] ?? 'application/octet-stream';
    if ($mini) {
        $rutaMini = wabot_media_miniatura($ruta);
        if ($rutaMini !== null) { $servir = $rutaMini; $tipo = 'image/jpeg'; }
    }
    $disposicion = ((($_GET['modo'] ?? '') === 'ver' || $mini) && in_array($ext, $inlineOk, true)) ? 'inline' : 'attachment';
    // El nombre real que le puso el cliente al archivo se guarda en el
    // transcript, no en disco: acá el archivo se llama por su timestamp.
    $nombreDescarga = trim((string)($_GET['nombre'] ?? ''));
    $nombreDescarga = preg_replace('/[^\w .\-()]+/u', '', $nombreDescarga);
    if ($nombreDescarga === '' || strlen($nombreDescarga) > 120) $nombreDescarga = $clave . '-' . $archivo;
    header('Content-Type: ' . $tipo);
    header('X-Content-Type-Options: nosniff');
    header('Content-Length: ' . filesize($servir));
    header('Content-Disposition: ' . $disposicion . '; filename="' . $nombreDescarga . '"');
    /* El archivo no cambia nunca (el nombre lleva fecha y hash): lo que se ve
     * en línea queda un mes en el navegador (9-nov). La descarga sigue sin caché. */
    header('Cache-Control: ' . ($disposicion === 'inline' ? 'private, max-age=2592000, immutable' : 'private, max-age=0, no-store'));
    readfile($servir);
    exit;
}

/**
 * Contactos crudos para la pestaña Inversión del admin principal (Firebase):
 * ahí se cruzan contra la colección `clientes` de Firestore por teléfono, así
 * que el JSON acá es solo tel + fecha de primer contacto, sin nada de anuncio
 * ni de "dijo que pagó" (esa charla vive en wabot/admin.php?tab=cohortes,
 * pero "pasó a Cliente" es la conversión real, no lo que el bot cree
 * entender del chat).
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'cohortes_json') {
    $desde = strtotime((string)($_GET['desde'] ?? '2026-01-01') . ' 00:00:00') ?: strtotime('2026-01-01');
    $semanas = wabot_cohortes_calcular($desde, time());
    $contactos = [];
    foreach ($semanas as $s) {
        foreach ($s['detalle'] as $d) {
            $contactos[] = ['tel' => $d['tel'], 'tel_whatsapp' => $d['tel_whatsapp'], 'cliente_id' => $d['cliente_id'] ?? '', 'nombre' => $d['nombre'], 'canal' => $d['canal'], 'inicio_ts' => $d['inicio_ts']];
        }
    }
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($contactos, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Las charlas en las que se mandó un link de suscripción de Mercado Pago, con
 * cuándo y de qué monto (Pablo, 24-oct: vincular cada primer pago rechazado
 * con el chat de la persona, "o al menos sugerir por nombre y tiempo de cuando
 * se le dio el enlace y cuando se rechazó"). Lo cruza el admin principal en
 * Calendario → Intentos de cobro. Cuenta el link directo (mpago.la o el
 * checkout del plan) y las páginas de pago/ y planmensual/ que lo llevan.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'links_pago_json') {
    // Los links cortos y los planes de MP con su mensualidad están en pagos.php (los usa también el cruce de pagos, 1-nov).
    $codigos = wabot_pagos_codigos_mp();
    $planes = wabot_pagos_planes_mp();
    $paginas = ['sitioprofesional' => 20000, 'tienda' => 30000];
    $montoDe = function ($texto) use ($codigos, $planes, $paginas) {
        if (preg_match('~mpago\.la/([A-Za-z0-9]+)~', $texto, $m)) return $codigos[$m[1]] ?? 0;
        if (preg_match('~preapproval_plan_id=([0-9a-f]{32})~i', $texto, $m)) return $planes[strtolower($m[1])] ?? 0;
        if (preg_match('~gokywebs\.com/(?:pago/mensual|planmensual/)(\d{4,6})\b~i', $texto, $m)) return (int)$m[1];
        if (preg_match('~gokywebs\.com/planmensual/(sitioprofesional|tienda)\b~i', $texto, $m)) return $paginas[strtolower($m[1])];
        return null;   // no es un link de suscripción
    };
    $salida = [];
    foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
        $tel = basename($f, '.json');
        if (stripos($tel, 'TEST') !== false) continue;
        try {
            $cv = wabot_conv_load($tel);
            $links = [];
            foreach ((array)($cv['transcript'] ?? []) as $fila) {
                if (!is_array($fila) || !in_array($fila['q'] ?? '', ['bot', 'humano'], true) || !is_string($fila['t'] ?? null)) continue;
                $monto = $montoDe($fila['t']);
                if ($monto !== null) $links[] = ['ts' => (int)($fila['ts'] ?? 0), 'monto' => $monto];
            }
            if (!$links) continue;
            $telWsp = trim((string)($cv['telefono_wsp'] ?? ''));
            $salida[] = [
                'tel' => $tel,
                'tel_whatsapp' => $telWsp !== '' ? $telWsp : $tel,
                'nombre' => trim((string)($cv['nombre'] ?? '')),
                'negocio' => trim((string)($cv['nombre_negocio'] ?? '')),
                'cliente_id' => (string)($cv['cliente_id'] ?? ''),
                'canal' => wabot_canal($cv),
                'links' => $links,
            ];
        } catch (\Throwable $err) {
            wabot_log('error', ['donde' => 'links_pago_json', 'tel' => $tel, 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        }
    }
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($salida, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * ¿Cada cliente mensual está vinculado con SU suscripción de Mercado Pago?
 * (auditar-vinculos.php, 23-nov: tres del mismo monto estaban cruzados). La
 * evidencia sale de las charlas: el link mensual de ese monto antes del alta y
 * el comprobante en los minutos siguientes. El admin principal marca en
 * Mantenimiento → Vincular con MP cada fila que contradice la charla y, al
 * pasar a Cliente, propone la suscripción que la charla señala. Solo lee.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'auditar_vinculos_json') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, max-age=0, no-store');
    try {
        echo json_encode(wabot_audvinc_para_admin(wabot_audvinc_auditar()), JSON_UNESCAPED_UNICODE);
    } catch (\Throwable $err) {
        wabot_log('error', ['donde' => 'auditar_vinculos_json', 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        echo json_encode(['ok' => false, 'error' => mb_substr($err->getMessage(), 0, 200)], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

/* Mantenimiento → Pagos fallidos (5-dic): qué avisos de cobro ya le mandó el bot a cada cliente
 * y en qué quedó cada plazo (pagos-seguimiento.php). Solo lee. */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'pagos_seguimiento_json') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, max-age=0, no-store');
    require_once __DIR__ . '/pagos-seguimiento.php';
    try {
        echo json_encode(wabot_pagos_seguimiento($cfg), JSON_UNESCAPED_UNICODE);
    } catch (\Throwable $err) {
        wabot_log('error', ['donde' => 'pagos_seguimiento_json', 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        echo json_encode(['ok' => false, 'error' => mb_substr($err->getMessage(), 0, 200)], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

/**
 * Estadísticas por anuncio para Inversión → Por anuncio del admin principal
 * (Pablo, 10-oct: la buscaba ahí). El embudo de anuncios-stats.php por rango
 * de fechas del clic (?desde=&hasta=, AAAA-MM-DD; de fábrica, 30 días) y, por
 * contacto, los teléfonos y la ficha: el admin los cruza con `clientes` igual
 * que en Contactos y clientes.
 */
// La prueba de precios A/B (ab-precios.php): el embudo por grupo y las charlas una por una,
// para que Inversión → Precios A vs B las cruce con los clientes y sus cobros (1-nov).
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'ab_json') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(wabot_ab_reporte_calcular() + ['activa' => wabot_ab_activa($cfg)], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'anuncios_json') {
    $fechaJson = function ($v) { return is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) === 1; };
    $desdeJson = $fechaJson($_GET['desde'] ?? null) ? strtotime($_GET['desde'] . ' 00:00:00') : strtotime(date('Y-m-d', strtotime('-29 days')) . ' 00:00:00');
    $hastaJson = $fechaJson($_GET['hasta'] ?? null) ? strtotime($_GET['hasta'] . ' 23:59:59') : time();
    $statsJson = wabot_anuncios_stats($desdeJson, $hastaJson);
    $fila = function ($f) {
        $img = $f['imagen'] ?? null;
        return ['id' => (string)$f['id'], 'titular' => (string)$f['titular'], 'variante' => (string)($f['variante'] ?? ''),
                'texto' => (string)($f['cuerpo'] !== '' ? $f['cuerpo'] : $f['descripcion']),
                'imagen' => $img ? 'admin.php?accion=media&tel=' . rawurlencode((string)$img['clave']) . '&archivo=' . rawurlencode((string)$img['archivo']) . '&modo=ver' : '',
                'etapas' => $f['etapas'], 'contactos' => $f['contactos_detalle']];
    };
    // Lo que gastó cada anuncio en esas fechas, leído de Meta (meta-gasto.php, 13-oct).
    $metaJson = wabot_meta_gasto_anuncios(date('Y-m-d', $desdeJson), date('Y-m-d', $hastaJson), $cfg, !empty($_GET['forzar']));
    // La campaña y el conjunto de cada anuncio, para ver por campaña (19-oct); también los de clics viejos.
    $metaJson['campanas'] = (object)wabot_meta_anuncios_campanas(array_merge(array_keys($statsJson['anuncios']), array_keys($metaJson['anuncios'])), $cfg);
    // Los que se eliminaron en Meta: el admin no los muestra (20-oct).
    $metaJson['borrados'] = wabot_meta_anuncios_borrados(array_merge(array_keys($statsJson['anuncios']), array_keys($metaJson['anuncios'])), $cfg);
    $metaJson['anuncios'] = (object)$metaJson['anuncios'];
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['desde' => date('Y-m-d', $desdeJson), 'hasta' => date('Y-m-d', $hastaJson), 'etapas' => wabot_anuncios_etapas(),
                      'anuncios' => array_values(array_map($fila, $statsJson['anuncios'])),
                      'organico' => $fila($statsJson['organico']), 'total' => $fila($statsJson['total']),
                      'meta' => $metaJson], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * El gasto en publicidad por semana, leído de Meta, para Inversión del admin
 * principal (Pablo, 13-oct: "¿no podríamos agregar en Inversión el gasto
 * semanal de publicidad automáticamente?"). Sin impuestos: el admin le aplica
 * el × 1,23. ?forzar=1 lo vuelve a pedir aunque sea de hace menos de media hora.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'meta_gasto_json') {
    $metaGasto = wabot_meta_gasto($cfg, !empty($_GET['forzar']));
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['configurado' => $metaGasto['configurado'], 'error' => $metaGasto['error'],
                      'actualizado' => $metaGasto['actualizado'], 'hoy' => date('Y-m-d'),
                      'semanas' => (object)wabot_meta_gasto_semanas($metaGasto['dias'])], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * TODAS las imágenes que mandó el cliente, en un solo archivo.
 *
 * El botón del boceto bajaba una sola foto —la que el bot eligió como logo— y
 * el resto había que ir a buscarlas de a una al chat. Acá bajan juntas, que es
 * como se usan al diseñar. Con una sola imagen no se arma ningún paquete: se
 * baja el archivo y listo.
 *
 * Mismo gate y mismo criterio de validación que 'media': la clave se limpia a
 * alfanumérico y los nombres salen de leer el directorio, nunca del query
 * string, así que no hay path que manipular.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'imagenes') {
    $clave = preg_replace('/[^0-9A-Za-z]/', '', (string)($_GET['tel'] ?? ''));
    if ($clave === '' || !wabot_conv_existe($clave)) {
        http_response_code(400);
        exit('conversacion invalida');
    }
    $convImg = wabot_conv_load($clave);
    $imagenes = wabot_imagenes_cliente($convImg);
    if (!$imagenes) {
        http_response_code(404);
        exit('esta conversacion no tiene imagenes');
    }
    $nombresZip = wabot_imagenes_nombres($imagenes);

    // El nombre del negocio hace el archivo reconocible en la carpeta de
    // descargas, donde van a caer los bocetos de varios clientes el mismo día.
    $negocio = wabot_slug_archivo((string)($convImg['nombre_negocio'] ?? ''));
    $etiqueta = $negocio !== '' ? $negocio : strtolower($clave);

    if (count($imagenes) === 1) {
        $ruta = WABOT_DATA . '/media/' . $clave . '/' . $imagenes[0]['archivo'];
        if (!is_file($ruta)) { http_response_code(404); exit('no encontrado'); }
        $mimes = array_flip(wabot_media_extensiones());
        $ext = strtolower(pathinfo($imagenes[0]['archivo'], PATHINFO_EXTENSION));
        header('Content-Type: ' . ($mimes[$ext] ?? 'application/octet-stream'));
        header('X-Content-Type-Options: nosniff');
        header('Content-Length: ' . filesize($ruta));
        header('Content-Disposition: attachment; filename="' . $etiqueta . '-' . $nombresZip[0] . '"');
        header('Cache-Control: private, max-age=0, no-store');
        readfile($ruta);
        exit;
    }

    $entradas = [];
    foreach ($imagenes as $i => $img) {
        $entradas[] = ['nombre' => $nombresZip[$i],
                       'ruta' => WABOT_DATA . '/media/' . $clave . '/' . $img['archivo']];
    }
    $zip = wabot_zip_armar($entradas);
    if ($zip === null) {
        http_response_code(404);
        exit('no se pudo leer ninguna imagen');
    }
    wabot_log('imagenes_descargadas', ['clave' => $clave, 'cantidad' => count($entradas)]);
    header('Content-Type: application/zip');
    header('X-Content-Type-Options: nosniff');
    header('Content-Length: ' . strlen($zip));
    header('Content-Disposition: attachment; filename="imagenes-' . $etiqueta . '.zip"');
    header('Cache-Control: private, max-age=0, no-store');
    echo $zip;
    exit;
}

/**
 * El zip de imágenes que armó ChatGPT («Gokywebs Copiar 10») para un boceto,
 * subido desde la PC por imagenes-ia-subir.php (29-oct). El id se valida (20
 * letras y números), así que no hay ruta que manipular.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'imagenes_ia') {
    $idIa = (string)($_GET['id'] ?? '');
    $rutaIa = WABOT_DATA . '/imagenes-ia/' . $idIa . '.zip';
    if (!preg_match('/^[A-Za-z0-9]{20}$/', $idIa) || !is_file($rutaIa)) {
        http_response_code(404);
        exit('no hay zip para este boceto');
    }
    $nombreIa = preg_replace('/[^\w.\-]+/', '_', (string)($_GET['nombre'] ?? '')) ?: ('imagenes-ia-' . $idIa . '.zip');
    header('Content-Type: application/zip');
    header('X-Content-Type-Options: nosniff');
    header('Content-Length: ' . filesize($rutaIa));
    header('Content-Disposition: attachment; filename="' . $nombreIa . '"');
    header('Cache-Control: private, max-age=0, no-store');
    readfile($rutaIa);
    exit;
}

/**
 * Exporta las conversaciones activas en los últimos N días como un .txt
 * legible, para pasarlas afuera del panel y revisar errores de a muchas.
 * Se incluye la charla ENTERA de cualquier conversación con al menos un
 * mensaje en la ventana, no solo los mensajes de esos días — media conversación
 * de un día antes sin el arranque no sirve para diagnosticar nada.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'export_chats') {
    $dias = max(1, min(60, (int)($_GET['dias'] ?? 7)));
    $desde = time() - $dias * 86400;

    $archivos = glob(WABOT_DATA . '/conv/*.json') ?: [];
    usort($archivos, function ($a, $b) { return filemtime($b) - filemtime($a); });

    $bloques = [];
    foreach ($archivos as $f) {
        $clave = basename($f, '.json');
        if ($clave === 'TEST') continue;
        $cv = wabot_conv_load($clave);
        $t  = (array)($cv['transcript'] ?? []);
        if (!$t) continue;
        $ultimo = end($t);
        if ((int)($ultimo['ts'] ?? 0) < $desde) continue;

        $nombre = trim((string)($cv['nombre'] ?? '')) ?: 'Sin nombre';
        $tel    = wabot_canal($cv) === 'instagram' ? ('IG:' . wabot_channel_user_id($cv)) : wabot_formatear_tel($cv['tel'] ?? $clave);
        $tipo   = wabot_tipo_label($cv['tipo'] ?? '', $cfg) ?: ($cv['tipo'] ?? '-');

        $lineas = [];
        $lineas[] = str_repeat('=', 60);
        $lineas[] = "Nombre: $nombre | Tel: $tel | Canal: " . wabot_canal($cv)
                  . " | Fase: " . ($cv['fase'] ?? '-') . " | Tipo: $tipo"
                  . (!empty($cv['handoff_pendiente']) ? ' | PABLO PENDIENTE' : '')
                  . (!empty($cv['archivado']) ? ' | archivado' : '');
        $lineas[] = str_repeat('=', 60);
        foreach ($t as $linea) {
            $ts = (int)($linea['ts'] ?? 0);
            $fecha = $ts ? date('d/m H:i', $ts) : '--/-- --:--';
            $quien = ['cliente' => 'Cliente', 'bot' => 'Bot', 'humano' => 'Vos (Pablo)'][$linea['q'] ?? ''] ?? ($linea['q'] ?? '?');
            $texto = trim((string)($linea['t'] ?? ''));
            if (!empty($linea['media']['clase'])) {
                $texto .= ($texto !== '' ? ' ' : '') . '[adjunto: ' . $linea['media']['clase'] . ']';
            }
            $lineas[] = "[$fecha] $quien: $texto";
        }
        $bloques[] = implode("\n", $lineas);
    }

    $salida = $bloques
        ? "Chats activos en los últimos $dias días — " . count($bloques) . " conversaciones\n\n" . implode("\n\n", $bloques) . "\n"
        : "No hubo conversaciones activas en los últimos $dias días.\n";

    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: attachment; filename="wabot-chats-' . date('Y-m-d') . '.txt"');
    header('Cache-Control: private, max-age=0, no-store');
    echo $salida;
    exit;
}

/**
 * Descarga en .txt los chats de un día o de un RANGO de fechas (27-sep, Pablo:
 * "seleccionar un rango y descargar todos esos chats"). Dos criterios:
 *   - arranque (el de siempre): el chat arrancó dentro del rango;
 *   - actividad: el chat tuvo algún mensaje dentro del rango, aunque haya
 *     arrancado antes.
 * Siempre va la charla ENTERA, mismo formato que export_chats. `fecha` sola
 * sigue andando (es el rango de un día), así no se rompe ningún link viejo.
 */
if ($logueado && $_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['accion'] ?? '') === 'imprimir_chats') {
    $desdeTxt = (string)($_GET['desde'] ?? $_GET['fecha'] ?? '');
    $hastaTxt = (string)($_GET['hasta'] ?? '');
    if ($hastaTxt === '') $hastaTxt = $desdeTxt;
    $esFecha = function ($f) { return (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $f); };
    if (!$esFecha($desdeTxt) || !$esFecha($hastaTxt)) { http_response_code(400); exit('fecha inválida'); }
    if ($hastaTxt < $desdeTxt) [$desdeTxt, $hastaTxt] = [$hastaTxt, $desdeTxt];
    $criterio = ($_GET['criterio'] ?? '') === 'actividad' ? 'actividad' : 'arranque';
    // Argentina no tiene horario de verano: UTC-3 fijo. 00:00 hora AR = 03:00 UTC.
    $inicioAr = function ($f) { [$a, $m, $d] = array_map('intval', explode('-', $f)); return gmmktime(3, 0, 0, $m, $d, $a); };
    $inicioDia = $inicioAr($desdeTxt);
    $finDia    = $inicioAr($hastaTxt) + 86400;

    $archivos = glob(WABOT_DATA . '/conv/*.json') ?: [];
    $chats = [];
    foreach ($archivos as $f) {
        $clave = basename($f, '.json');
        if (stripos($clave, 'TEST') !== false) continue;
        $cv = wabot_conv_load($clave);
        $t = (array)($cv['transcript'] ?? []);
        if (!$t) continue;
        // Las charlas viejas no guardaban chat_started_ts: vale su primer mensaje.
        $inicio = (int)($cv['chat_started_ts'] ?? 0) ?: (int)($t[0]['ts'] ?? 0);
        if ($criterio === 'arranque') {
            if ($inicio < $inicioDia || $inicio >= $finDia) continue;
        } else {
            $hubo = false;
            foreach ($t as $linea) {
                $ts = (int)($linea['ts'] ?? 0);
                if ($ts >= $inicioDia && $ts < $finDia) { $hubo = true; break; }
            }
            if (!$hubo) continue;
        }
        $cv['chat_started_ts'] = $inicio;
        $chats[] = $cv;
    }
    usort($chats, function ($a, $b) { return (int)$a['chat_started_ts'] - (int)$b['chat_started_ts']; });
    $fecha = $desdeTxt === $hastaTxt ? $desdeTxt : "$desdeTxt al $hastaTxt";

    $bloques = [];
    foreach ($chats as $cv) {
        $nombre = wabot_nombre_agenda($cv) ?: 'Sin nombre';
        $tel    = wabot_canal($cv) === 'instagram' ? ('IG:' . wabot_channel_user_id($cv)) : wabot_formatear_tel($cv['tel'] ?? '');
        $tipo   = wabot_tipo_label($cv['tipo'] ?? '', $cfg) ?: ($cv['tipo'] ?? '-');

        $lineas = [];
        $lineas[] = str_repeat('=', 60);
        $lineas[] = "Nombre: $nombre | Tel: $tel | Canal: " . wabot_canal($cv)
                  . " | Fase: " . ($cv['fase'] ?? '-') . " | Tipo: $tipo"
                  . (!empty($cv['handoff_pendiente']) ? ' | PABLO PENDIENTE' : '')
                  . (!empty($cv['archivado']) ? ' | archivado' : '');
        $lineas[] = str_repeat('=', 60);
        foreach ((array)($cv['transcript'] ?? []) as $linea) {
            $ts = (int)($linea['ts'] ?? 0);
            $horaLinea = $ts ? date('d/m H:i', $ts) : '--/-- --:--';
            $quien = ['cliente' => 'Cliente', 'bot' => 'Bot', 'humano' => 'Vos (Pablo)'][$linea['q'] ?? ''] ?? ($linea['q'] ?? '?');
            $texto = trim((string)($linea['t'] ?? ''));
            if (!empty($linea['media']['clase'])) {
                $texto .= ($texto !== '' ? ' ' : '') . '[adjunto: ' . $linea['media']['clase'] . ']';
            }
            $lineas[] = "[$horaLinea] $quien: $texto";
        }
        $bloques[] = implode("\n", $lineas);
    }

    $unDia = $desdeTxt === $hastaTxt;
    $rotulo = $criterio === 'arranque'
        ? ($unDia ? "Chats iniciados el $fecha" : "Chats iniciados del $fecha")
        : ($unDia ? "Chats con mensajes el $fecha" : "Chats con mensajes del $fecha");
    $salida = $bloques
        ? $rotulo . ' — ' . count($bloques) . ' ' . (count($bloques) === 1 ? 'conversación' : 'conversaciones') . "\n\n" . implode("\n\n", $bloques) . "\n"
        : ($criterio === 'arranque' ? "No hubo conversaciones que hayan arrancado " : "No hubo conversaciones con mensajes ") . ($unDia ? "el $fecha" : "del $fecha") . ".\n";

    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: attachment; filename="wabot-chats-' . ($unDia ? $desdeTxt : "$desdeTxt-a-$hastaTxt") . '.txt"');
    header('Cache-Control: private, max-age=0, no-store');
    echo $salida;
    exit;
}

/* ── Acciones POST (solo logueado) ──
 *
 * Contra CSRF la defensa principal ya es la cookie SameSite=Lax de arriba: un
 * POST desde otro sitio no lleva la sesión. Esto es la segunda capa, y no pide
 * ningún cambio en los formularios: si el navegador manda Origin (lo hace en
 * todo POST moderno) tiene que ser el nuestro. Un pedido armado a mano puede
 * omitir el header, pero ése ya no tiene la cookie. */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $origen = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origen !== '') {
        $hostOrigen = parse_url($origen, PHP_URL_HOST);
        $hostPropio = preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''));
        if ($hostOrigen === null || strcasecmp((string)$hostOrigen, $hostPropio) !== 0) {
            wabot_log('csrf_origen', ['origen' => mb_substr($origen, 0, 120), 'accion' => (string)($_POST['accion'] ?? '')]);
            http_response_code(403);
            echo 'Origen no permitido.';
            exit;
        }
    }
}

if ($logueado && $_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['accion'])) {
    $a = $_POST['accion'];

    /* Alta del dispositivo para las notificaciones push. El token lo genera el
     * navegador (Firebase) y hay que guardarlo para poder mandarle algo cuando
     * el panel está cerrado. Se refresca en cada carga: Firebase los rota, y
     * uno viejo deja de recibir. */
    if ($a === 'push_token' && !empty($_POST['token'])) {
        header('Content-Type: application/json; charset=utf-8');
        $ok = wabot_push_token_guardar($_POST['token'], (string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
        echo json_encode(['ok' => $ok, 'dispositivos' => count(wabot_push_tokens())]);
        exit;
    }
    /* El botón "Probar" de la pestaña Estado: manda una notificación de prueba
     * a todos los dispositivos registrados. */
    if ($a === 'push_probar') {
        header('Content-Type: application/json; charset=utf-8');
        if (!wabot_aviso_configurado($cfg)) {
            echo json_encode(['ok' => false, 'error' => 'No hay ningún aviso configurado: ni el WhatsApp ni config/service-account.json en el server.']);
            exit;
        }
        $n = wabot_push_enviar('Gokywebs · prueba', 'Si ves esto, los avisos andan.',
                               ['tel' => 'prueba', 'link' => 'https://www.gokywebs.com/wabot/admin.php?tab=estado']);
        // Por WhatsApp va el aviso tal cual le llegaría (4-nov): la última demo entregada sin leer, o uno de muestra.
        $demosAhora = wabot_aviso_demo_nuevos(wabot_lista_items(), time(), 0);
        $avisoAhora = $demosAhora ? wabot_aviso_demo_texto(end($demosAhora)) : 'Tenés un mensaje de (prueba)';
        $n += wabot_aviso_whatsapp_enviar('Mensaje de demo', $avisoAhora, ['solo_texto' => true, 'tel' => '-'], $cfg) ? 1 : 0;
        $via = (string)(wabot_aviso_estado()['ultimo_aviso_via'] ?? '');
        echo json_encode(['ok' => $n > 0, 'dispositivos' => $n, 'via' => $via,
                          'error' => $n > 0 ? '' : 'No salió por ningún lado. Por WhatsApp hace falta la ventana abierta o la plantilla aprobada; por push, "Activar acá" en el celular.']);
        exit;
    }
    /* Un texto escrito acá, a tu WhatsApp (5-dic). Lo pide la revisión de Meta para
     * pasar a Tech Provider: un mensaje creado y enviado desde la app que llega a un
     * WhatsApp. Solo texto libre, así que hace falta la ventana de 24 h abierta. */
    if ($a === 'aviso_texto_probar') {
        header('Content-Type: application/json; charset=utf-8');
        $texto = trim((string)($_POST['texto'] ?? ''));
        $telAviso = wabot_aviso_tel($cfg);
        if ($texto === '' || $telAviso === '') {
            echo json_encode(['ok' => false, 'error' => $telAviso === '' ? 'Falta tu número arriba.' : 'Escribí el mensaje.']); exit;
        }
        if (!wabot_aviso_ventana_abierta()) {
            echo json_encode(['ok' => false, 'error' => 'La ventana de 24 h está cerrada: mandale cualquier cosa al bot desde ese número y probá de nuevo.']); exit;
        }
        $ok = wabot_wa_send_text($telAviso, mb_substr($texto, 0, 1000));
        wabot_salida_tomar();
        wabot_log('aviso_texto_probar', ['ok' => (bool)$ok]);
        echo json_encode(['ok' => (bool)$ok, 'error' => $ok ? '' : 'Meta no lo aceptó (mirá el log).']); exit;
    }
    /* Los avisos por WhatsApp (1-nov): prendido/apagado y el número de Pablo,
     * desde la pestaña Estado. El número pasa a ser "propio": lo que escriba
     * desde ahí no es un cliente (webhook.php). */
    if ($a === 'aviso_guardar') {
        $cfg['aviso_whatsapp_activo'] = !empty($_POST['aviso_whatsapp_activo']);
        // El resumen diario de los chats sin responder y su hora (push.php, 9-nov).
        $cfg['aviso_pendientes_activo'] = !empty($_POST['aviso_pendientes_activo']);
        $horaPend = (int)($_POST['aviso_pendientes_hora'] ?? WABOT_AVISO_PENDIENTES_HORA_DEFAULT);
        $cfg['aviso_pendientes_hora'] = ($horaPend >= 0 && $horaPend <= 23) ? $horaPend : WABOT_AVISO_PENDIENTES_HORA_DEFAULT;
        $telAviso = preg_replace('/[^0-9]/', '', (string)($_POST['aviso_whatsapp_tel'] ?? ''));
        if (strlen($telAviso) >= 10) {
            $cfg['aviso_whatsapp_tel'] = $telAviso;
            $cfg['numeros_propios'] = [$telAviso];
        }
        wabot_config_save($cfg);
        header('Location: admin.php?tab=estado'); exit;
    }
    if ($a === 'toggle_activo') {
        $cfg['activo'] = empty($cfg['activo']);
        wabot_config_save($cfg);
        header('Location: admin.php'); exit;
    }
    if ($a === 'guardar_respuestas_rapidas') {
        $crudo = (string)($_POST['respuestas_json'] ?? '');
        $datos = strlen($crudo) <= 1024 * 1024 ? json_decode($crudo, true) : null;
        if (!is_array($datos) || !wabot_respuestas_rapidas_save($datos)) {
            header('Location: admin.php?tab=respuestas&error_guardar=1'); exit;
        }
        header('Location: admin.php?tab=respuestas&ok=1'); exit;
    }
    /* Pestaña Ajustes: las únicas claves de bot-config.json que se editan desde
     * el panel. Los textos del bot viven en textos.php, así que acá solo quedan
     * tiempos, IA, atribución de anuncios, seguimientos y la plantilla de 48 h. */
    if ($a === 'guardar_ajustes') {
        // Los checkbox no viajan cuando están destildados: por eso se leen del form entero.
        $cfg['activo']              = !empty($_POST['activo']);
        $cfg['demora_por_longitud'] = !empty($_POST['demora_por_longitud']);
        $cfg['leer_imagenes']       = !empty($_POST['leer_imagenes']);
        // 10-dic: el interruptor de escuchar audios ya no está: el bot contesta siempre lo que dice el audio transcripto.
        // 2-dic: los plazos de los seguimientos sin fecha acordada (contexto-comercial.php).
        if (isset($_POST['seguimiento_min_horas'])) $cfg['seguimiento_min_horas'] = max(24, min(720, (float)$_POST['seguimiento_min_horas']));
        if (isset($_POST['seguimiento_evaluando_dias'])) $cfg['seguimiento_evaluando_dias'] = max(0, min(60, (float)$_POST['seguimiento_evaluando_dias']));
        if (isset($_POST['form_confirmacion_minutos'])) {
            $cfg['form_confirmacion_activo'] = !empty($_POST['form_confirmacion_activo']);
            $cfg['form_confirmacion_minutos'] = max(1, min(60, (float)$_POST['form_confirmacion_minutos']));
        }
        if (isset($_POST['form_recordatorio_horas'])) {
            $cfg['form_recordatorio_activo'] = !empty($_POST['form_recordatorio_activo']);
            $cfg['oferta_entrega_seguimiento_activo'] = !empty($_POST['oferta_entrega_seguimiento_activo']);
            $cfg['form_recordatorio_horas'] = max(1, min(23, (float)$_POST['form_recordatorio_horas']));
        }

        if (isset($_POST['reset_dias']))         $cfg['reset_dias']         = max(1, (int)$_POST['reset_dias']);
        if (isset($_POST['demora_primer_mensaje'])) $cfg['demora_primer_mensaje'] = max(0, min(60, (int)$_POST['demora_primer_mensaje']));
        if (isset($_POST['demora_bienvenida']))     $cfg['demora_bienvenida']     = max(0, min(90, (int)$_POST['demora_bienvenida']));
        if (isset($_POST['demora_segundos']))       $cfg['demora_segundos']       = max(0, min(60, (int)$_POST['demora_segundos']));
        if (isset($_POST['demora_entre_mensajes'])) $cfg['demora_entre_mensajes'] = max(0, min(15, (int)$_POST['demora_entre_mensajes']));
        if (isset($_POST['tipeo_por_segundo']))     $cfg['tipeo_por_segundo']     = max(5, min(200, (int)$_POST['tipeo_por_segundo']));
        if (isset($_POST['demora_minima']))         $cfg['demora_minima']         = max(0, min(10, (float)$_POST['demora_minima']));
        if (isset($_POST['demora_maxima']))         $cfg['demora_maxima']         = max(1, min(30, (float)$_POST['demora_maxima']));

        if (isset($_POST['gemini_modelo']) && isset(wabot_gemini_modelos()[$_POST['gemini_modelo']])) {
            $cfg['gemini_modelo'] = (string)$_POST['gemini_modelo'];
        }

        // OpenAI (27-sep). La key NO se carga desde acá: vive en config/wabot-config.php.
        if (in_array($_POST['ia_proveedor'] ?? '', ['gemini', 'openai', 'shadow'], true)) $cfg['ia_proveedor'] = (string)$_POST['ia_proveedor'];
        if (isset($_POST['postprecio_config_presente'])) $cfg['postprecio_activo'] = !empty($_POST['postprecio_activo']);
        if (isset($_POST['postprecio_config_presente'])) $cfg['solo_bienvenida'] = !empty($_POST['solo_bienvenida']);
        // Bot después de la demo (1-nov): ver wabot_postdemo_bot_activo().
        if (isset($_POST['postprecio_config_presente'])) $cfg['bot_postdemo_activo'] = !empty($_POST['bot_postdemo_activo']);
        // Bot hasta la demo (11-nov): ver wabot_bot_hasta_demo_activo().
        if (isset($_POST['postprecio_config_presente'])) $cfg['bot_hasta_demo'] = !empty($_POST['bot_hasta_demo']);
        // Pagos cruzados solos y onboarding por el chat (1-nov): pagos.php y onboarding.php.
        if (isset($_POST['postprecio_config_presente'])) $cfg['pagos_auto'] = !empty($_POST['pagos_auto']);
        if (isset($_POST['postprecio_config_presente'])) $cfg['onboarding_activo'] = !empty($_POST['onboarding_activo']);
        // Los datos de la demo por el chat en vez del link del formulario (9-nov): datos-demo.php.
        if (isset($_POST['postprecio_config_presente'])) $cfg['datos_por_chat'] = !empty($_POST['datos_por_chat']);
        // Minutos de silencio del cliente antes de armar la ficha con los datos del chat (10-nov): 0 = en el mismo turno.
        if (isset($_POST['postprecio_config_presente'], $_POST['datos_demo_espera_min'])) {
            $esperaDatos = trim((string)$_POST['datos_demo_espera_min']);
            $cfg['datos_demo_espera_min'] = is_numeric($esperaDatos) ? max(0, min(120, (int)$esperaDatos)) : WABOT_DATOS_DEMO_ESPERA_MIN_DEFAULT;
        }
        // El flujo comercial unificado (9-oct): off, sugerencias o auto.
        if (in_array($_POST['flujo_comercial'] ?? '', ['off', 'sugerencias', 'auto'], true)) $cfg['flujo_comercial'] = (string)$_POST['flujo_comercial'];
        // La revisión de las charlas cada media hora (revision.php, 9-oct).
        if (isset($_POST['revision_gasto_max_usd'])) {
            $cfg['revision_activa'] = !empty($_POST['revision_activa']);
            // Vacío o 0: sin tope (Pablo, 10-oct).
            $topeRevision = str_replace(',', '.', trim((string)$_POST['revision_gasto_max_usd']));
            $cfg['revision_gasto_max_usd'] = is_numeric($topeRevision) && (float)$topeRevision > 0 ? min(50.0, (float)$topeRevision) : 0;
        }
        $modeloOpenai = trim((string)($_POST['openai_modelo_otro'] ?? ''));
        if ($modeloOpenai === '') $modeloOpenai = trim((string)($_POST['openai_modelo_sugerido'] ?? ''));
        if (wabot_openai_modelo_valido($modeloOpenai)) $cfg['openai_modelo'] = $modeloOpenai;
        // El revisor del flujo comercial y su sombra (14-oct): vacío = el mismo modelo / sombra apagada.
        foreach (['openai_modelo_revisor', 'openai_revisor_sombra'] as $claveModelo) {
            if (!isset($_POST[$claveModelo])) continue;
            $valorModelo = trim((string)$_POST[$claveModelo]);
            if ($valorModelo === '' || wabot_openai_modelo_valido($valorModelo)) $cfg[$claveModelo] = $valorModelo;
        }
        if (in_array($_POST['openai_esfuerzo'] ?? '', ['none', 'low', 'medium', 'high'], true)) $cfg['openai_esfuerzo'] = (string)$_POST['openai_esfuerzo'];
        if (isset($_POST['ia_max_mensajes']))   $cfg['ia_max_mensajes']   = max(1, min(3, (int)$_POST['ia_max_mensajes']));
        if (isset($_POST['ia_historial']))      $cfg['ia_historial']      = max(4, min(60, (int)$_POST['ia_historial']));
        if (isset($_POST['openai_max_tokens'])) $cfg['openai_max_tokens'] = max(300, min(8000, (int)$_POST['openai_max_tokens']));
        if (isset($_POST['openai_timeout']))    $cfg['openai_timeout']    = max(5, min(60, (int)$_POST['openai_timeout']));
        // Precios a mano: vacío = los oficiales que trae el código para ese modelo.
        foreach (['openai_precio_entrada', 'openai_precio_cache', 'openai_precio_salida'] as $clavePrecio) {
            if (!isset($_POST[$clavePrecio])) continue;
            $valor = str_replace(',', '.', trim((string)$_POST[$clavePrecio]));
            $cfg[$clavePrecio] = is_numeric($valor) && (float)$valor >= 0 ? (float)$valor : null;
        }

        if (isset($_POST['capi_dataset_id'])) $cfg['capi_dataset_id'] = preg_replace('/\D+/', '', (string)$_POST['capi_dataset_id']);
        // El id de la cuenta de WhatsApp (WABA) para la API de conversiones (1-nov); vacío = el que anota el webhook.
        if (isset($_POST['capi_waba_id'])) $cfg['capi_waba_id'] = preg_replace('/\D+/', '', (string)$_POST['capi_waba_id']);
        // El token solo se pisa si escribieron uno nuevo: el campo se muestra
        // vacío a propósito para no dejar la credencial a la vista en el HTML.
        if (trim((string)($_POST['capi_token'] ?? '')) !== '') $cfg['capi_token'] = trim((string)$_POST['capi_token']);

        // El gasto de Meta para Inversión (meta-gasto.php): mismo criterio con el token.
        $metaAntes = wabot_meta_ads_cuenta($cfg) . '|' . wabot_meta_ads_token($cfg);
        if (isset($_POST['meta_ads_cuenta'])) $cfg['meta_ads_cuenta'] = preg_replace('/\D+/', '', (string)$_POST['meta_ads_cuenta']);
        if (trim((string)($_POST['meta_ads_token'] ?? '')) !== '') $cfg['meta_ads_token'] = trim((string)$_POST['meta_ads_token']);
        $metaCambio = $metaAntes !== wabot_meta_ads_cuenta($cfg) . '|' . wabot_meta_ads_token($cfg);

        if (isset($_POST['presentadas_sin_respuesta_horas'])) $cfg['presentadas_sin_respuesta_horas'] = max(1, min(720, (float)$_POST['presentadas_sin_respuesta_horas']));
        if (isset($_POST['seguimiento_hora_desde'])) $cfg['seguimiento_hora_desde'] = max(0, min(23, (int)$_POST['seguimiento_hora_desde']));
        if (isset($_POST['seguimiento_hora_hasta'])) $cfg['seguimiento_hora_hasta'] = max(0, min(24, (int)$_POST['seguimiento_hora_hasta']));

        foreach (['confirmacion_demo_48h', 'seguimiento_interesado', 'saludo', 'renovacion_por_fuera', 'recordatorio_pago_previo', 'recordatorio_pago_pendiente', 'cobro_rechazado', 'cobro_rechazado_ultimo', 'suscripcion_cancelada', 'pago_recibido', 'aviso_pago_48h', 'aviso_baja_manana', 'servicio_dado_de_baja', 'reporte_mensual_web', 'web_caida_resuelta', 'aviso_cambios_mes', 'aviso_cambios_navidad', 'presentar_demo'] as $clavePlant) {
            if (!isset($cfg['plantillas'][$clavePlant]) || !is_array($cfg['plantillas'][$clavePlant])) $cfg['plantillas'][$clavePlant] = [];
            $cfg['plantillas'][$clavePlant]['nombre'] = trim((string)($_POST["plantilla_{$clavePlant}_nombre"] ?? ''));
            $cfg['plantillas'][$clavePlant]['idioma'] = trim((string)($_POST["plantilla_{$clavePlant}_idioma"] ?? '')) ?: 'es_AR';
            $cfg['plantillas'][$clavePlant]['activa'] = !empty($_POST["plantilla_{$clavePlant}_activa"]);
            $cfg['plantillas'][$clavePlant]['automatico'] = !empty($_POST["plantilla_{$clavePlant}_automatico"]);
            if (isset($_POST["plantilla_{$clavePlant}_texto"])) $cfg['plantillas'][$clavePlant]['texto'] = trim((string)$_POST["plantilla_{$clavePlant}_texto"]);
        }
        wabot_config_save($cfg);
        // Token o cuenta nuevos: se prueban ya, así el estado de la tarjeta dice si anda.
        if ($metaCambio && wabot_meta_ads_configurado($cfg)) wabot_meta_gasto($cfg, 'ahora');
        header('Location: admin.php?tab=ajustes&ok=1'); exit;
    }
    if ($a === 'enviar_template_72h' && !empty($_POST['tel'])) {
        $tel = (string)$_POST['tel'];
        $lock = wabot_lock_tomar($tel);
        $resultado = 'ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($tel);
                $resultado = wabot_template_72h_enviar($conv, $cfg);
                if ($resultado === 'ok') {
                    wabot_conv_save($conv);
                    wabot_log('confirmacion_demo_manual', ['tel' => $conv['tel'] ?? $tel, 'clave' => $tel]);
                }
            } finally { wabot_lock_soltar($lock); }
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($tel) . '&template_72_' . $resultado . '=1'); exit;
    }
    /* El mismo template, desde la lista de Seguimientos (admin/dashboard.js).
     * Ahí el cliente es una fila de Firestore: llega la clave del chat si la
     * sincronización ya lo había encontrado, o si no el teléfono tal como está
     * cargado, y la conversación se busca igual que al presentar la demo. */
    if ($a === 'seguimiento_template_72h' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $clave = wabot_conv_resolver((string)$_POST['tel'], $motivo);
        if ($clave === null) {
            echo json_encode(['ok' => false, 'resultado' => $motivo === 'ambiguo' ? 'ambiguo' : 'sin_chat']);
            exit;
        }
        $lock = wabot_lock_tomar($clave);
        $resultado = 'ocupado';
        $conv = null;
        if ($lock) {
            try {
                $conv = wabot_conv_load($clave);
                $resultado = wabot_template_72h_enviar($conv, $cfg);
                if ($resultado === 'ok') {
                    wabot_conv_save($conv);
                    wabot_log('confirmacion_demo_manual', ['tel' => $conv['tel'] ?? $clave, 'clave' => $clave, 'desde' => 'seguimientos']);
                }
            } finally { wabot_lock_soltar($lock); }
        }
        echo json_encode([
            'ok'         => $resultado === 'ok',
            'resultado'  => $resultado,
            'clave'      => $clave,
            'enviado_ts' => (int)($conv['confirmacion_demo_ts'] ?? 0),
        ]);
        exit;
    }
    /* Pasó a Cliente en el admin (admin/dashboard.js, 17-oct): se le avisa a
     * Meta la compra con lo que pagó al arrancar, si el chat vino de un anuncio.
     * Llega la clave del chat si la sincronización ya lo encontró, o el
     * teléfono del cliente, y se busca igual que al presentar la demo. */
    if ($a === 'meta_compra' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $clave = wabot_conv_resolver((string)$_POST['tel'], $motivo);
        if ($clave === null) {
            echo json_encode(['ok' => false, 'resultado' => $motivo === 'ambiguo' ? 'ambiguo' : 'sin_chat']);
            exit;
        }
        $lock = wabot_lock_tomar($clave);
        $resultado = 'ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($clave);
                $resultado = wabot_capi_compra($conv, (float)($_POST['valor'] ?? 0), $cfg);
                if ($resultado === 'ok') wabot_conv_save($conv);
            } finally { wabot_lock_soltar($lock); }
        }
        wabot_log('meta_compra', ['clave' => $clave, 'resultado' => $resultado, 'valor' => (int)($_POST['valor'] ?? 0),
                                  'cliente_id' => mb_substr((string)($_POST['cliente_id'] ?? ''), 0, 40)]);
        echo json_encode(['ok' => $resultado === 'ok', 'resultado' => $resultado, 'clave' => $clave]);
        exit;
    }
    if ($a === 'enviar_template_saludo' && !empty($_POST['tel'])) {
        $tel = (string)$_POST['tel'];
        $lock = wabot_lock_tomar($tel);
        $resultado = 'ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($tel);
                $resultado = wabot_template_saludo_enviar($conv, $cfg);
                if ($resultado === 'ok') wabot_conv_save($conv);
            } finally { wabot_lock_soltar($lock); }
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($tel) . '&template_saludo_' . $resultado . '=1'); exit;
    }
    if ($a === 'enviar_template_interesado' && !empty($_POST['tel'])) {
        $tel = (string)$_POST['tel'];
        $lock = wabot_lock_tomar($tel);
        $resultado = 'ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($tel);
                // Pablo, 9-oct: "no me deja mandar el template de seguimiento a
                // todos". Desde el chat también es una decisión manual: sale en
                // cualquier chat de WhatsApp, con estrella o sin ella (como en
                // Seguimientos). El automático de las 18 h sigue pidiendo la estrella.
                $resultado = wabot_template_interesado_enviar($conv, $cfg, true);
                if ($resultado === 'ok') wabot_conv_save($conv);
            } finally { wabot_lock_soltar($lock); }
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($tel) . '&template_interesado_' . $resultado . '=1'); exit;
    }
    if ($a === 'seguimiento_template_interesado' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $clave = wabot_conv_resolver((string)$_POST['tel'], $motivo);
        if ($clave === null) {
            echo json_encode(['ok' => false, 'resultado' => $motivo === 'ambiguo' ? 'ambiguo' : 'sin_chat']);
            exit;
        }
        $lock = wabot_lock_tomar($clave);
        $resultado = 'ocupado';
        $conv = null;
        if ($lock) {
            try {
                $conv = wabot_conv_load($clave);
                // En esta pestaña el envío es una decisión manual, aun sin estrella.
                $resultado = wabot_template_interesado_enviar($conv, $cfg, true);
                if ($resultado === 'ok') wabot_conv_save($conv);
            } finally { wabot_lock_soltar($lock); }
        }
        echo json_encode([
            'ok' => $resultado === 'ok', 'resultado' => $resultado, 'clave' => $clave,
            'enviado_ts' => (int)($conv['seguimiento_interesado_ts'] ?? 0),
        ]);
        exit;
    }
    /* El link del formulario CON el código de esta charla (Pablo, 21-sep:
     * "estoy contestando yo, le paso el form sin código, ¿cómo se vincula el
     * chat con el form?"). Sin el ?c= lo único que ata el envío a la charla es
     * el teléfono que el cliente tipea, y desde Instagram no hay teléfono: el
     * boceto queda suelto. El código se asigna acá mismo si la charla todavía
     * no tenía, y se guarda. */
    if ($a === 'form_link' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_channel_user_id($conv) === '') { echo json_encode(['error' => 'Esa conversación no tiene canal.']); exit; }
        $codigo = wabot_codigo_asignar($conv);
        if ($codigo === '') { echo json_encode(['error' => 'No se pudo asignar el código del formulario.']); exit; }
        wabot_conv_save($conv);
        // Sin código en WhatsApp desde el 2-nov: se ata por el teléfono (wabot_form_link_armar).
        $link = wabot_form_link_armar($conv, $codigo);
        /* Desde el 9-nov (Pablo: «no se envía más el link del formulario») el botón
         * pega el pedido de los datos por el chat; al anotarse en el transcript
         * la charla queda igual que con el link (datos-demo.php). */
        if (function_exists('wabot_datos_por_chat') && wabot_datos_por_chat($cfg)) {
            $pedido = wabot_datos_demo_texto($conv, $cfg);
            if ($pedido === '') { echo json_encode(['error' => 'Esta charla ya mandó los datos de la demo.']); exit; }
            echo json_encode(['ok' => true, 'link' => '', 'codigo' => $codigo, 'mensaje' => $pedido]);
            exit;
        }
        // El mensaje completo, listo para pegar (Pablo, 21-sep): el texto de
        // textos.php (editable desde Ajustes → Textos) y abajo el link.
        $intro = trim((string)($cfg['form_link_panel'] ?? ''));
        if ($intro === '') $intro = 'Para armarte la primera muestra gratis, solo tenés que llenar el formulario:';
        // Con {link} el link va donde lo puso el texto (2-oct); si no, abajo.
        $mensaje = strpos($intro, '{link}') !== false ? str_replace('{link}', $link, $intro) : $intro . "\n" . $link;
        echo json_encode(['ok' => true, 'link' => $link, 'codigo' => $codigo, 'mensaje' => $mensaje]);
        exit;
    }
    if ($a === 'responder' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $texto = trim((string)($_POST['texto'] ?? ''));
        if ($texto === '') { echo json_encode(['error' => 'Escribí un mensaje.']); exit; }

        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_ventana_restante($conv) <= 0) {
            echo json_encode(['error' => 'Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder con texto libre hasta que el cliente vuelva a escribir.']);
            exit;
        }

        /* Un mismo envío no sale dos veces (7-oct): si el panel se tildó y Pablo
         * volvió a tocar Enviar, o llegó un reintento con el mismo envio_id, el
         * mensaje ya salió o está saliendo: se confirma sin mandarlo de nuevo. */
        $claveEnvio = wabot_conversation_key($conv);
        $envioId = (string)($_POST['envio_id'] ?? '');
        if (!wabot_panel_envio_marcar($claveEnvio, $texto, $envioId)) {
            wabot_log('respuesta_panel_repetida', ['tel' => $conv['tel']]);
            echo json_encode(['ok' => true, 'bot_off' => true, 'repetido' => true]);
            exit;
        }
        try {
            $salio = wabot_enviar($conv, $texto);
        } catch (Throwable $e) {
            wabot_panel_envio_liberar($claveEnvio, $texto, $envioId);
            throw $e;
        }
        if (!$salio) {
            wabot_panel_envio_liberar($claveEnvio, $texto, $envioId);
            echo json_encode(['error' => (wabot_canal($conv) === 'instagram' ? 'Instagram' : 'WhatsApp') . ' rechazó el envío. Revisá el log en wabot/data/log/.']);
            exit;
        }

        // Contestar a mano toma el control de forma permanente. El bot solo
        // vuelve si Pablo pulsa expresamente "Encender bot acá".
        wabot_conv_tomar_control($conv);
        wabot_conv_transcript($conv, 'humano', $texto);
        // Si le pasaste un precio a mano, ese queda como el de la charla (2-nov, comercial.php).
        if (function_exists('wabot_comercial_cotizacion_de_pablo')) wabot_comercial_cotizacion_de_pablo($conv, $texto, $cfg);
        wabot_conv_save($conv);
        wabot_pablo_escribiendo($claveEnvio, false);   // 10-dic: ya lo mandó; el chat queda suyo igual (control manual)
        @unlink(wabot_turno_postergado_ruta($claveEnvio));   // 10-dic: contestó él: el bot no contesta lo que esperaba
        wabot_log('respuesta_panel', ['tel' => $conv['tel']]);

        echo json_encode(['ok' => true, 'bot_off' => true]);
        exit;
    }
    // Botón "Presentar" del admin: le manda al cliente los dos mensajes de la
    // demo (link + pedido de feedback) desde el bot. El envío vive en
    // presentar.php (18-oct): lo usa también la presentación automática.
    if ($a === 'presentar_muestra' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(wabot_presentar_muestra([
            'tel' => (string)$_POST['tel'],
            'negocio' => (string)($_POST['negocio'] ?? ''),
            'nombre' => (string)($_POST['nombre'] ?? ''),
            'tipo' => (string)($_POST['tipo'] ?? ''),
            'cliente_id' => (string)($_POST['cliente_id'] ?? ''),
            'slug' => (string)($_POST['slug'] ?? ''),
        ], $cfg));
        exit;
    }
    // La entregaste por fuera del bot (a mano, por mail, en persona): se marca
    // igual que "Presentar" pero SIN mandarle nada al cliente, y sin escribir
    // nada en el transcript, que es espejo de lo que salió de verdad.
    if ($a === 'marcar_entregada' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        $negocio = trim((string)($conv['nombre_negocio'] ?? ''));
        wabot_conv_preparar_postdemo($conv, $cfg);
        $conv['presentado_ts'] = time();
        $conv['presentado_slug'] = $negocio !== '' ? wabot_slug_demo($negocio) : '';
        $conv['presentado_confirmado'] = false;
        // Entregada por fuera del bot: también habilita el botón manual.
        $conv['presentado_via_bot'] = false;
        $conv['presentado_recordatorio_enviado'] = false;
        $conv['presentado_recordatorio_ts'] = 0;
        $conv['confirmacion_demo_enviada'] = false;
        $conv['confirmacion_demo_ts'] = 0;
        $conv['confirmacion_demo_auto_intento_ts'] = 0;
        wabot_capi_evento($conv, 'QualifiedLead', $cfg);
        wabot_conv_save($conv);
        wabot_log('marcar_entregada', ['tel' => $conv['tel'], 'slug' => $conv['presentado_slug']]);
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel'])); exit;
    }
    if ($a === 'presentado_confirmar' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        $conv['presentado_confirmado'] = empty($conv['presentado_confirmado']);
        wabot_conv_save($conv);
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel'])); exit;
    }
    if ($a === 'responder_audio' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');

        $subida = $_FILES['audio'] ?? null;
        if (!$subida || ($subida['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($subida['tmp_name'])) {
            echo json_encode(['error' => 'No llegó el audio. Probá grabarlo de nuevo.']);
            exit;
        }
        if ((int)$subida['size'] > WABOT_AUDIO_MAX_BYTES) {
            echo json_encode(['error' => 'El audio pesa más de 16 MB, que es el máximo que acepta WhatsApp. Grabá uno más corto.']);
            exit;
        }

        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_canal($conv) === 'instagram') {
            echo json_encode(['error' => 'Por ahora las notas de voz solo salen por WhatsApp. En Instagram escribile por texto.']);
            exit;
        }
        if (wabot_ventana_restante($conv) <= 0) {
            echo json_encode(['error' => 'Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder hasta que el cliente vuelva a escribir.']);
            exit;
        }

        /* El mime se valida ENTERO, con el codec: recortarlo en el ";" antes de
         * mirarlo era la otra mitad del bug de las notas de voz. Un
         * "audio/mp4;codecs=opus" quedaba en "audio/mp4", pasaba el guard y
         * fallaba recién en Meta. A Meta se le manda el mime base, que es lo
         * que espera en el upload. */
        $mimeCompleto = trim((string)($_POST['mime'] ?? $subida['type'] ?? ''));
        $mime = trim(explode(';', $mimeCompleto)[0]);
        if (!wabot_audio_mime_valido($mimeCompleto)) {
            echo json_encode(['error' => wabot_audio_mime_motivo($mimeCompleto) . ' Probá con Chrome o Safari actualizados.']);
            wabot_log('audio_formato_rechazado', ['tel' => $conv['tel'], 'mime' => $mimeCompleto]);
            exit;
        }

        $bytes = (string)@file_get_contents($subida['tmp_name']);
        if ($bytes === '') { echo json_encode(['error' => 'El audio llegó vacío.']); exit; }

        $mediaId = wabot_wa_media_subir($bytes, $mime, 'nota-de-voz.' . (wabot_audio_extension($mime) ?: 'ogg'));
        if (!$mediaId) {
            echo json_encode(['error' => 'WhatsApp no aceptó el audio al subirlo. Revisá el log en wabot/data/log/.']);
            exit;
        }
        if (!wabot_wa_send_audio(wabot_channel_user_id($conv), $mediaId, true)) {
            echo json_encode(['error' => 'El audio se subió pero WhatsApp rechazó el envío. Revisá el log en wabot/data/log/.']);
            exit;
        }

        $guardado = wabot_media_guardar(wabot_conversation_key($conv), $bytes, $mime, 'audio');
        wabot_conv_tomar_control($conv);
        wabot_conv_transcript($conv, 'humano', '[nota de voz]', $guardado);
        wabot_conv_save($conv);
        wabot_log('respuesta_panel_audio', ['tel' => $conv['tel'], 'mime' => $mime, 'bytes' => strlen($bytes)]);

        echo json_encode(['ok' => true, 'bot_off' => true]);
        /* Pablo, 5-oct: sus notas de voz también se leen en el chat, como las
         * del cliente. La transcripción tarda unos segundos: se responde
         * primero y se escribe después en la misma línea. */
        if ($guardado && !empty($guardado['archivo'])) {
            if (function_exists('litespeed_finish_request')) litespeed_finish_request();
            elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
            ignore_user_abort(true);
            @set_time_limit(120);
            wabot_nota_voz_transcribir(wabot_conversation_key($conv), (string)$guardado['archivo'], $bytes, $mime);
        }
        exit;
    }
    /* Enviar una imagen desde el chat (Pablo, 13-oct: "en wabot no puedo enviar imágenes"). El
     * navegador la pasa a JPEG (o PNG) de hasta 5 MB, que es lo que acepta WhatsApp; el texto del
     * recuadro va como epígrafe. Solo WhatsApp y con la ventana de 24 h abierta, igual que las
     * notas de voz. Enviar a mano toma el control: el bot se calla en ese chat. */
    if ($a === 'responder_imagen' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');

        $subida = $_FILES['imagen'] ?? null;
        if (!$subida || ($subida['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($subida['tmp_name'])) {
            echo json_encode(['error' => 'No llegó la imagen. Probá elegirla de nuevo.']);
            exit;
        }
        if ((int)$subida['size'] > WABOT_IMAGEN_MAX_BYTES) {
            echo json_encode(['error' => 'La imagen pesa más de 5 MB, que es el máximo que acepta WhatsApp.']);
            exit;
        }

        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_canal($conv) === 'instagram') {
            echo json_encode(['error' => 'Por ahora las imágenes solo salen por WhatsApp. En Instagram escribile por texto.']);
            exit;
        }
        if (wabot_ventana_restante($conv) <= 0) {
            echo json_encode(['error' => 'Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder hasta que el cliente vuelva a escribir.']);
            exit;
        }

        $bytes = (string)@file_get_contents($subida['tmp_name']);
        if ($bytes === '') { echo json_encode(['error' => 'La imagen llegó vacía.']); exit; }
        // El tipo se mira en los bytes, no en lo que declaró el navegador.
        $mime = wabot_imagen_mime($bytes);
        if ($mime === '') {
            echo json_encode(['error' => 'WhatsApp solo acepta imágenes JPEG o PNG.']);
            exit;
        }

        $caption = mb_substr(trim((string)($_POST['caption'] ?? '')), 0, 1024);
        $mediaId = wabot_wa_media_subir($bytes, $mime, 'imagen.' . ($mime === 'image/png' ? 'png' : 'jpg'));
        if (!$mediaId) {
            echo json_encode(['error' => 'WhatsApp no aceptó la imagen al subirla. Revisá el log en wabot/data/log/.']);
            exit;
        }
        if (!wabot_wa_send_image(wabot_channel_user_id($conv), $mediaId, $caption)) {
            echo json_encode(['error' => 'La imagen se subió pero WhatsApp rechazó el envío. Revisá el log en wabot/data/log/.']);
            exit;
        }

        $guardado = wabot_media_guardar(wabot_conversation_key($conv), $bytes, $mime, 'imagen');
        wabot_conv_tomar_control($conv);
        wabot_conv_transcript($conv, 'humano', $caption !== '' ? $caption : '[imagen]', $guardado);
        wabot_conv_save($conv);
        wabot_log('respuesta_panel_imagen', ['tel' => $conv['tel'], 'mime' => $mime, 'bytes' => strlen($bytes), 'con_texto' => $caption !== '']);

        echo json_encode(['ok' => true, 'bot_off' => true]);
        exit;
    }
    /* Enviar un PDF desde el chat (Pablo, 28-oct: "el wabot solo manda imágenes, tendría que
     * poder mandar pdf"). Mismo camino que la imagen: sale con su nombre y el texto del recuadro
     * como epígrafe, solo por WhatsApp y con la ventana abierta, y el bot se calla en ese chat. */
    if ($a === 'responder_documento' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');

        $subida = $_FILES['documento'] ?? null;
        if (!$subida || ($subida['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($subida['tmp_name'])) {
            $tope = in_array($subida['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
            echo json_encode(['error' => $tope ? 'El PDF pesa más de lo que deja subir el servidor (' . ini_get('upload_max_filesize') . ').' : 'No llegó el PDF. Probá elegirlo de nuevo.']);
            exit;
        }
        if ((int)$subida['size'] > WABOT_DOCUMENTO_MAX_BYTES) {
            echo json_encode(['error' => 'El PDF pesa más de 100 MB, que es el máximo que acepta WhatsApp.']);
            exit;
        }

        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_canal($conv) === 'instagram') {
            echo json_encode(['error' => 'Por ahora los PDF solo salen por WhatsApp.']);
            exit;
        }
        if (wabot_ventana_restante($conv) <= 0) {
            echo json_encode(['error' => 'Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder hasta que el cliente vuelva a escribir.']);
            exit;
        }

        $bytes = (string)@file_get_contents($subida['tmp_name']);
        if ($bytes === '') { echo json_encode(['error' => 'El PDF llegó vacío.']); exit; }
        if (!wabot_es_pdf($bytes)) {
            echo json_encode(['error' => 'Ese archivo no es un PDF.']);
            exit;
        }

        $nombre = wabot_documento_nombre($subida['name'] ?? '');
        $caption = mb_substr(trim((string)($_POST['caption'] ?? '')), 0, 1024);
        $mediaId = wabot_wa_media_subir($bytes, 'application/pdf', $nombre);
        if (!$mediaId) {
            echo json_encode(['error' => 'WhatsApp no aceptó el PDF al subirlo. Revisá el log en wabot/data/log/.']);
            exit;
        }
        if (!wabot_wa_send_document(wabot_channel_user_id($conv), $mediaId, $nombre, $caption)) {
            echo json_encode(['error' => 'El PDF se subió pero WhatsApp rechazó el envío. Revisá el log en wabot/data/log/.']);
            exit;
        }

        $guardado = wabot_media_guardar(wabot_conversation_key($conv), $bytes, 'application/pdf', 'documento', $nombre);
        wabot_conv_tomar_control($conv);
        wabot_conv_transcript($conv, 'humano', $caption !== '' ? $caption : '[documento] ' . $nombre, $guardado);
        wabot_conv_save($conv);
        wabot_log('respuesta_panel_documento', ['tel' => $conv['tel'], 'nombre' => $nombre, 'bytes' => strlen($bytes), 'con_texto' => $caption !== '']);

        echo json_encode(['ok' => true, 'bot_off' => true]);
        exit;
    }
    /* Pablo escribiendo en el chat (10-dic: «si yo empiezo a escribir, que el bot no conteste»): el
     * panel manda un latido cada 15 s mientras tipea y el turno del bot lo mira antes de pensar y
     * antes de cada mensaje (turno.php). Vence solo un minuto después de la última tecla; parar=1
     * (borró todo) lo suelta enseguida. Devuelve el turno para que la barra se vea al toque. */
    if ($a === 'escribiendo' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $claveTurno = preg_replace('/[^0-9A-Za-z]/', '', (string)$_POST['tel']);
        wabot_pablo_escribiendo($claveTurno, empty($_POST['parar']));
        echo json_encode(['ok' => true, 'turno' => wabot_turno_panel($claveTurno, $cfg)], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* «Frenar» en la barra del turno (10-dic): lo que el bot tenía preparado no sale y los mensajes
     * del cliente quedan para Pablo. Vale para el turno en marcha (o el que arranque en 3 minutos)
     * y para lo que estaba en espera mientras Pablo escribía (wabot_turno_retomar lo pasa a él). */
    if ($a === 'bot_frenar' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $claveTurno = preg_replace('/[^0-9A-Za-z]/', '', (string)$_POST['tel']);
        wabot_pablo_frenar($claveTurno);
        if (is_file(wabot_turno_postergado_ruta($claveTurno))) wabot_turno_retomar($claveTurno, $cfg);
        wabot_log('bot_frenado_panel', ['tel' => $claveTurno]);
        echo json_encode(['ok' => true, 'turno' => wabot_turno_panel($claveTurno, $cfg)], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* Lo que el bot dejó en espera mientras Pablo escribía (10-dic, «si no mando nada, que después
     * siga contestando el bot»): vencido el latido, el panel lo pide y el bot contesta. Se responde
     * enseguida y el turno sigue de fondo; con el candado de la charla no sale dos veces aunque lo
     * pidan dos pestañas o el cron (wabot_turno_retomar). */
    if ($a === 'bot_retomar' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $claveTurno = preg_replace('/[^0-9A-Za-z]/', '', (string)$_POST['tel']);
        $retoma = is_file(wabot_turno_postergado_ruta($claveTurno)) && wabot_pablo_ocupa($claveTurno) !== 'escribiendo';
        echo json_encode(['ok' => true, 'retoma' => $retoma], JSON_UNESCAPED_UNICODE);
        if ($retoma) {
            if (function_exists('litespeed_finish_request')) litespeed_finish_request();
            elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
            ignore_user_abort(true);
            @set_time_limit(180);
            try { wabot_turno_retomar($claveTurno, $cfg); }
            catch (Throwable $err) { wabot_log('error', ['donde' => 'bot_retomar', 'tel' => $claveTurno, 'msg' => mb_substr($err->getMessage(), 0, 200)]); }
        }
        exit;
    }
    if ($a === 'transcript' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $conv = wabot_conv_load($_POST['tel']);
        // Abrir el chat es lo que lo marca "leído". Solo se llama para la
        // conversación abierta en el panel (cada 5s mientras siga abierta), así
        // que no hace falta un botón aparte ni un evento de "marcar leído".
        // Pablo, 9-oct: "hay mensajes que pasan a leídos por más que no haya
        // abierto el chat". El chat que quedaba abierto en la pestaña WhatsApp
        // del admin se seguía refrescando con el iframe oculto (Pablo en otra
        // pestaña) y cada vuelta lo marcaba leído. Ahora el panel manda
        // visto=1 solo si el chat está a la vista (chatALaVista en el JS).
        $ultimaFila = end($conv['transcript']);
        $ultimoTs = (int)($ultimaFila['ts'] ?? 0);
        if (!empty($_POST['visto']) && $ultimoTs > (int)($conv['panel_visto_ts'] ?? 0)) {
            wabot_conv_marcar_visto(wabot_conversation_key($conv), $ultimoTs);
            // Y en el celular se va la notificación de este chat (5-dic).
            wabot_push_leido_app(wabot_conversation_key($conv));
        }
        $salida = [
            // Con las tildes de enviado/entregado/leído de WhatsApp (4-nov, wabot_transcript_estados).
            'transcript' => wabot_transcript_estados(wabot_transcript_citas(wabot_transcript_completo($_POST['tel'], $conv)), $conv),
            'fase'       => $conv['fase'],
            'ventana'    => wabot_ventana_restante($conv),
            'pausado'    => ((int)$conv['pausado_hasta'] > time()),
            'handoff_pendiente' => !empty($conv['handoff_pendiente']),
            // La sugerencia del flujo comercial para este chat (sugerencias.php, 9-oct), si el modo está prendido.
            'sugerencia' => wabot_flujo_comercial($cfg) !== 'off' ? wabot_sugerencia_para_panel($conv, $cfg) : null,
            // 10-dic: si el bot está por contestar (esperando, pensando, enviando) o se está leyendo un audio (turno.php).
            'turno'      => wabot_turno_panel(wabot_conversation_key($conv), $cfg),
        ];
        /* Si nada cambió desde la vuelta anterior (el panel manda la firma que
         * recibió), la respuesta es un «igual» de 20 bytes en vez del chat entero
         * cada pocos segundos (9-nov). La ventana de 24 h entra en la firma
         * redondeada al minuto: en segundos cambiaba en cada vuelta, la firma nunca
         * coincidía y los 22 KB del chat seguían viajando cada 3 s (visto en
         * producción el 9-nov). El texto «Podés responder por 23 h 56 min más» se
         * refresca así una vez por minuto, que es lo que muestra. */
        $paraFirma = $salida;
        $paraFirma['ventana'] = intdiv((int)$salida['ventana'], 60);
        if (is_array($paraFirma['turno'])) unset($paraFirma['turno']['ahora']);   // la hora del server no cambia el turno
        $firma = md5(json_encode($paraFirma, JSON_UNESCAPED_UNICODE));
        if ((string)($_POST['firma'] ?? '') === $firma) { echo json_encode(['igual' => true]); exit; }
        $salida['firma'] = $firma;
        echo json_encode($salida, JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* Modo de sugerencias del flujo comercial (9-oct, sugerencias.php): mandar
     * la sugerencia (entera o editada), descartarla o volver a pensarla. El
     * envío va por el mismo camino que "responder": marca contra duplicados,
     * transcript como mensaje de Pablo y control manual. */
    if ($a === 'sugerencia_enviar' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $conv = wabot_conv_load($_POST['tel']);
        $finales = json_decode((string)($_POST['mensajes'] ?? '[]'), true);
        $finales = array_map(function ($t) { return is_string($t) ? $t : ''; }, is_array($finales) ? $finales : []);
        $r = wabot_sugerencia_enviar(wabot_conversation_key($conv), (string)($_POST['id'] ?? ''), $finales, (string)($_POST['envio_id'] ?? ''), $cfg);
        if (!empty($r['ok'])) wabot_log('sugerencia_panel', ['tel' => $conv['tel'], 'enviados' => (int)($r['enviados'] ?? 0)]);
        echo json_encode($r + ['bot_off' => true], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($a === 'sugerencia_descartar' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $conv = wabot_conv_load($_POST['tel']);
        $ok = wabot_sugerencia_descartar(wabot_conversation_key($conv), (string)($_POST['id'] ?? ''), (string)($_POST['motivo'] ?? ''));
        echo json_encode(['ok' => $ok]);
        exit;
    }
    if ($a === 'sugerencia_recalcular' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        // Tarda lo que tarda el modelo: la sesión se suelta para no trabar el refresco del chat.
        session_write_close();
        $conv = wabot_conv_load($_POST['tel']);
        $clave = wabot_conversation_key($conv);
        wabot_sugerencia_generar($clave, $cfg, true);
        echo json_encode(['ok' => true, 'sugerencia' => wabot_sugerencia_para_panel(wabot_conv_load($clave), $cfg)], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* "Transcribir" en un audio que quedó sin texto (Pablo, 9-oct: "algunos
     * audios no los transcribe"): Gemini estaba saturado cuando llegó. Se
     * vuelve a probar a pedido, con el archivo que ya está guardado. */
    if ($a === 'transcribir_audio' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $conv = wabot_conv_load($_POST['tel']);
        $clave = wabot_conversation_key($conv);
        $archivo = (string)($_POST['archivo'] ?? '');
        $quien = ($_POST['quien'] ?? '') === 'humano' ? 'humano' : 'cliente';
        $ruta = WABOT_DATA . '/media/' . preg_replace('/[^0-9A-Za-z]/', '', $clave) . '/' . $archivo;
        if (!preg_match('/^\d{8}-\d{6}-[0-9a-f]{8}\.[a-z0-9]{1,5}$/', $archivo) || !is_file($ruta)) {
            echo json_encode(['ok' => false, 'error' => 'No se encontró el audio.']);
            exit;
        }
        $mimes = array_flip(wabot_media_extensiones());
        $mime = $mimes[strtolower(pathinfo($archivo, PATHINFO_EXTENSION))] ?? 'audio/ogg';
        @set_time_limit(150);
        $ok = wabot_audio_fila_transcribir($clave, $archivo, (string)file_get_contents($ruta), $mime, $quien);
        echo json_encode($ok ? ['ok' => true]
            : ['ok' => false, 'error' => 'No se pudo transcribir (la IA no respondió o el audio no se entiende). Probá en un rato.']);
        exit;
    }
    /**
     * Corrige el texto de una línea del transcript.
     *
     * OJO: WhatsApp y la API de Instagram NO permiten editar un mensaje ya
     * entregado, así que esto NO cambia lo que el cliente recibió: corrige el
     * REGISTRO del panel. Sirve sobre todo para arreglar la transcripción de un
     * audio mal entendido, que además es lo que el bot lee como contexto.
     *
     * La línea se ubica por índice y se confirma con su ts: el transcript se
     * recorta a las últimas 60 líneas, así que el índice solo no es estable.
     */
    if ($a === 'editar_mensaje' && !empty($_POST['tel'])) {
        header('Content-Type: application/json; charset=utf-8');
        $idx   = (int)($_POST['idx'] ?? -1);
        $ts    = (int)($_POST['ts'] ?? 0);
        $nuevo = trim((string)($_POST['texto'] ?? ''));
        if ($nuevo === '') { echo json_encode(['error' => 'El mensaje no puede quedar vacío.']); exit; }
        if (mb_strlen($nuevo) > 4000) { echo json_encode(['error' => 'Ese texto es demasiado largo.']); exit; }

        $conv = wabot_conv_load($_POST['tel']);
        // Se ubica por timestamp y no por índice: el chat del panel muestra el
        // historial archivado junto al vivo, así que las posiciones no coinciden.
        $lineas = (array)($conv['transcript'] ?? []);
        $encontrado = null;
        foreach ($lineas as $i => $linea) {
            if ((int)($linea['ts'] ?? 0) === $ts) { $encontrado = $i; break; }
        }
        if ($encontrado === null) {
            echo json_encode(['error' => 'Ese mensaje es viejo y ya quedó archivado: solo se pueden corregir los del tramo reciente.']);
            exit;
        }
        $idx = $encontrado;
        $conv['transcript'][$idx]['t'] = $nuevo;
        $conv['transcript'][$idx]['editado'] = time();
        wabot_conv_save($conv);
        wabot_log('mensaje_editado', ['tel' => $conv['tel'], 'idx' => $idx, 'quien' => $lineas[$idx]['q'] ?? '']);
        echo json_encode(['ok' => true]);
        exit;
    }
    if ($a === 'lista') {
        header('Content-Type: application/json; charset=utf-8');
        /* Incremental (9-nov): el panel manda el «ts» de su vuelta anterior y recibe
         * solo las filas que cambiaron desde entonces (cambio_ts, lib.php) y las que
         * desaparecieron. Sin «desde» (la primera vuelta) van las que tuvieron
         * movimiento en los últimos WABOT_LISTA_PANEL_DIAS días; con todo=1, todas.
         * Hasta el 9-nov iban las 3.301 filas enteras (3 MB) cada 8 segundos, y
         * además metidas en la página en cada cambio de chat. Nada de esto toca
         * Firebase: la lista sale de los JSON del disco y de lista-cache.json. */
        $ahora = time();
        $desde = max(0, (int)($_POST['desde'] ?? 0));
        $todo = !empty($_POST['todo']);
        $items = wabot_clientes_marcar_lista(wabot_lista_items());
        // Si cambió la caché de clientes, la marca «cliente» de cualquier fila pudo cambiar: va todo.
        $clientesTs = (int)@filemtime(wabot_clientes_cache_archivo());
        $incremental = $desde > 0 && $clientesTs < $desde - 1;
        $corte = $todo ? 0 : $ahora - WABOT_LISTA_PANEL_DIAS * 86400;
        $filas = [];
        $omitidas = 0;
        foreach ($items as $it) {
            if ($incremental) {
                if ((int)($it['cambio_ts'] ?? 0) < $desde - 1) continue;
            } elseif ($corte > 0 && max((int)($it['ts'] ?? 0), (int)($it['ultimo_cliente_ts'] ?? 0)) < $corte) {
                $omitidas++;
                continue;
            }
            $filas[] = wabot_lista_fila_panel($it);
        }
        // Con los pagos de MP sin asignar (4-nov): el aviso de arriba de la lista se mantiene al día solo.
        echo json_encode(['ts' => $ahora, 'incremental' => $incremental, 'items' => $filas,
                          'quitados' => $incremental ? wabot_lista_borrados_desde($desde - 1) : [],
                          'total' => count($items), 'omitidas' => $omitidas,
                          // 10-dic: los chats donde el bot está por contestar o se está leyendo un audio (turno.php).
                          'turnos' => (object)wabot_turnos_activos($cfg),
                          'pagos_sin_asignar' => function_exists('wabot_pagos_sin_asignar') ? count(wabot_pagos_sin_asignar()) : 0], JSON_UNESCAPED_UNICODE);
        exit;
    }
    // Busca DENTRO de los mensajes, no en los datos de contacto: recorre cada
    // conversación completa (lo vivo + lo archivado en historial/, ver
    // wabot_transcript_completo) y devuelve las que tienen al menos un mensaje
    // que coincide, con hasta 3 fragmentos de ejemplo por chat.
    if ($a === 'buscar_mensajes') {
        header('Content-Type: application/json; charset=utf-8');
        $q = trim((string)($_POST['q'] ?? ''));
        if (mb_strlen($q) < 2) { echo json_encode(['items' => []]); exit; }
        $qNorm = wabot_normalizar_busqueda($q);

        $resultados = [];
        foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
            $clave = basename($f, '.json');
            if (stripos($clave, 'TEST') !== false) continue;
            $cv = wabot_conv_load($clave);
            $completo = wabot_transcript_completo($clave, $cv);

            $coincidencias = [];
            $total = 0;
            foreach ($completo as $linea) {
                $texto = (string)($linea['t'] ?? '');
                if ($texto === '') continue;
                $pos = mb_strpos(wabot_normalizar_busqueda($texto), $qNorm);
                if ($pos === false) continue;
                $total++;
                if (count($coincidencias) < 3) {
                    // Recorte centrado en la coincidencia, no desde el principio del
                    // mensaje: si el match cae lejos del arranque en un mensaje largo,
                    // cortar desde 0 se lo perdía entero y el fragmento no mostraba
                    // nada resaltado.
                    $desde = max(0, $pos - 40);
                    $fragmento = mb_substr($texto, $desde, 220);
                    $hastaOriginal = $desde + mb_strlen($fragmento);
                    if ($desde > 0) $fragmento = '…' . $fragmento;
                    if ($hastaOriginal < mb_strlen($texto)) $fragmento .= '…';
                    $coincidencias[] = [
                        'quien' => (string)($linea['q'] ?? ''),
                        't'     => $fragmento,
                        'ts'    => (int)($linea['ts'] ?? 0),
                    ];
                }
            }
            if (!$total) continue;

            $resultados[] = [
                'tel'              => $clave,
                'conversation_key' => $clave,
                'canal'            => wabot_canal($cv),
                'nombre_agenda'    => wabot_nombre_agenda($cv),
                'nombre_negocio'   => (string)($cv['nombre_negocio'] ?? ''),
                'grupo'            => wabot_conv_grupo($cv),
                'total'            => $total,
                'coincidencias'    => $coincidencias,
            ];
        }
        usort($resultados, function ($x, $y) {
            $tsX = max(array_column($x['coincidencias'], 'ts'));
            $tsY = max(array_column($y['coincidencias'], 'ts'));
            return $tsY <=> $tsX;
        });
        echo json_encode(['items' => array_slice($resultados, 0, 60)], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* La lista de Mantenimiento → Pagan por afuera, que manda admin/dashboard.js
     * cada vez que cambia (25-oct): con ella el cron manda la plantilla de
     * renovación el día del cobro (renovacion.php). Devuelve los avisos de este
     * mes para que la tabla muestre cuál salió. */
    if ($a === 'renovaciones_sync') {
        header('Content-Type: application/json; charset=utf-8');
        $lista = json_decode((string)($_POST['lista'] ?? ''), true);
        if (!is_array($lista)) { echo json_encode(['ok' => false]); exit; }
        $estado = wabot_renovacion_sync($lista);
        echo json_encode([
            'ok' => true,
            'cantidad' => count($estado['lista']),
            'plantilla_activa' => wabot_plantilla_config('renovacion_por_fuera', $cfg) !== null,
            'enviados' => $estado['enviados'],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* Los suscriptores de Mercado Pago con su cliente (12-nov), que manda
     * admin/dashboard.js cada vez que cambia: con ella el cron avisa al cliente
     * el día siguiente al primer cobro rechazado (cobros-rechazados.php). */
    if ($a === 'cobros_rechazados_sync') {
        header('Content-Type: application/json; charset=utf-8');
        $lista = json_decode((string)($_POST['lista'] ?? ''), true);
        if (!is_array($lista)) { echo json_encode(['ok' => false]); exit; }
        $estado = wabot_cobro_rech_sync($lista);
        echo json_encode([
            'ok' => true,
            'cantidad' => count($estado['lista']),
            'plantilla_activa' => wabot_plantilla_config('cobro_rechazado', $cfg) !== null,
            'enviados' => $estado['enviados'],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    /* La lista de las webs en mantenimiento, que manda admin/dashboard.js cada
     * vez que cambia (29-oct): con ella webs.php monitorea cada dominio, avisa
     * las caídas resueltas y manda el resumen mensual. Devuelve cómo está cada
     * web y qué reporte salió, para mostrarlo debajo del dominio. */
    /* Mantenimiento → Bajas (16-nov): las webs que se pasaron a la página de mantenimiento
     * (wabot/data/webs-bajas.json, la carga Claude con webs-bajas.php por SSH). */
    if ($a === 'webs_bajas') {
        header('Content-Type: application/json; charset=utf-8');
        require_once __DIR__ . '/webs-bajas.php';
        echo json_encode(['ok' => true, 'bajas' => wabot_bajas_leer()], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($a === 'webs_sync') {
        header('Content-Type: application/json; charset=utf-8');
        $lista = json_decode((string)($_POST['lista'] ?? ''), true);
        if (!is_array($lista)) { echo json_encode(['ok' => false]); exit; }
        $estado = wabot_webs_sync($lista);
        echo json_encode(['ok' => true] + wabot_webs_resumen_admin($estado, $cfg), JSON_UNESCAPED_UNICODE);
        exit;
    }
    // Lo consulta admin/dashboard.js (Seguimiento) para reflejar en Firestore
    // lo que ya pasó acá: si salió la plantilla de 48 h y si el chat quedó
    // archivado. Solo lee campos de la conversación, no llama a nada del cron.
    // También pinta el botón del template de 72 h de cada fila: por eso van
    // además los chats con la demo marcada a mano (sin cliente_id), que el
    // admin reconoce por el teléfono.
    if ($a === 'presentados_estado') {
        header('Content-Type: application/json; charset=utf-8');
        $items = [];
        foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
            $clave = basename($f, '.json');
            if (stripos($clave, 'TEST') !== false) continue;
            $cv = wabot_conv_load($clave);
            if (empty($cv['presentado_ts']) && empty($cv['favorito']) && empty($cv['seguimiento_interesado_enviado'])) continue;
            $items[] = [
                'cliente_id'           => (string)($cv['cliente_id'] ?? ''),
                'tel'                  => $cv['tel'],
                'clave'                => $clave,
                'canal'                => wabot_canal($cv),
                'presentado_ts'        => (int)$cv['presentado_ts'],
                'slug'                 => (string)($cv['presentado_slug'] ?? ''),   // «Ver demo» en Clientes (4-nov)
                'confirmado'           => !empty($cv['presentado_confirmado']),
                'recordatorio_enviado' => !empty($cv['presentado_recordatorio_enviado']),
                'archivado'            => !empty($cv['archivado']),
                'template_72h_ts'      => !empty($cv['confirmacion_demo_enviada']) ? max(1, (int)($cv['confirmacion_demo_ts'] ?? 0)) : 0,
                'favorito'             => !empty($cv['favorito']),
                'template_interesado_ts' => !empty($cv['seguimiento_interesado_enviado']) ? max(1, (int)($cv['seguimiento_interesado_ts'] ?? 0)) : 0,
            ];
        }
        echo json_encode(['items' => $items], JSON_UNESCAPED_UNICODE);
        exit;
    }
    // Lo consulta el admin (Bocetos) para el puntito rojo: si el cliente no
    // contestó el aviso de la mañana en 24h, o cuánto le falta para eso.
    if ($a === 'avisos_estado') {
        header('Content-Type: application/json; charset=utf-8');
        $items = [];
        foreach (glob(WABOT_DATA . '/conv/*.json') ?: [] as $f) {
            $clave = basename($f, '.json');
            if (stripos($clave, 'TEST') !== false) continue;
            $cv = wabot_conv_load($clave);
            if (empty($cv['lead_creado']) || !empty($cv['presentado_ts']) || !empty($cv['archivado'])) continue;
            if (empty($cv['muestra_aviso_ts'])) continue;
            $items[] = [
                'tel'              => $cv['tel'],
                'muestra_aviso_ts' => (int)$cv['muestra_aviso_ts'],
                'ultimo_cliente_ts'=> (int)($cv['ultimo_cliente_ts'] ?? 0),
            ];
        }
        echo json_encode(['items' => $items], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($a === 'conv_toggle' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        if (!empty($conv['bot_off'])) wabot_conv_encender_manual($conv);
        else wabot_conv_tomar_control($conv);
        wabot_conv_save($conv);
        header('Location: admin.php?tab=conversaciones'); exit;
    }
    if ($a === 'conv_reanudar' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        wabot_conv_encender_manual($conv);
        wabot_conv_save($conv);
        header('Location: admin.php?tab=conversaciones'); exit;
    }
    /* Ya sin botón (4-nov): hacía lo mismo que conv_eliminar y en el encabezado
     * quedó solo «Eliminar». Se deja por si llega un form viejo todavía abierto. */
    if ($a === 'conv_reset' && !empty($_POST['tel'])) {
        @unlink(wabot_conv_path($_POST['tel']));
        header('Location: admin.php?tab=conversaciones'); exit;
    }
    /* "Ya le contesté por afuera": saca el chat de SL y de RTA sin mandarle
     * nada al cliente. Es para las respuestas que salen del otro WhatsApp, de
     * un mail o de un llamado, que el sistema no ve y por eso dejaban la charla
     * pendiente para siempre. Es un toggle: volver a apretarlo saca la marca.
     * Se guarda el ts del último mensaje —no time()— para que la marca no
     * tape un mensaje que entró mientras se apretaba el botón. */
    if ($a === 'conv_contestado' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        if (wabot_conv_contestada($conv)) {
            $conv['contestado_ts'] = 0;
        } else {
            wabot_conv_tomar_control($conv);
            $conv['contestado_ts'] = max(1, wabot_conv_ultimo_ts($conv));
            // Marcarlo como atendido implica haberlo leído: si no, el globito
            // de sin leer queda encendido en un chat que ya resolviste.
            $conv['panel_visto_ts'] = max((int)$conv['panel_visto_ts'], $conv['contestado_ts']);
        }
        wabot_conv_save($conv);
        if (wabot_conv_contestada($conv)) wabot_push_leido_app(wabot_conversation_key($conv));
        if (!empty($_POST['ajax'])) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => true, 'contestado' => wabot_conv_contestada($conv)]);
            exit;
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel'])); exit;
    }
    /* "Copiar" de la vista Sin leer (Pablo, 3-nov): todos los chats sin leer,
     * los últimos 10 mensajes de cada uno, con el mismo formato que "Copiar msjs". */
    if ($a === 'conv_copiar_sin_leer') {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => true, 'texto' => wabot_conv_copiar_texto((array)json_decode((string)($_POST['tels'] ?? '[]'), true))], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($a === 'conv_favorito' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        $conv['favorito'] = empty($conv['favorito']);
        $conv['favorito_ts'] = !empty($conv['favorito']) ? time() : 0;
        wabot_conv_save($conv);
        if (!empty($_POST['ajax'])) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => true, 'favorito' => !empty($conv['favorito'])]);
            exit;
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel'])); exit;
    }
    /* "Te hablo el martes" a mano (11-oct): para lo que el cliente dijo por el otro
     * WhatsApp, que el bot no ve. Los avisos automáticos vuelven dos días después
     * de esa fecha (wabot_retomar_fijar); "quitar" la deja con las reglas de siempre. */
    if ($a === 'conv_retomar' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        $dia = !empty($_POST['quitar']) ? '' : trim((string)($_POST['dia'] ?? ''));
        if ($dia !== '' && (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dia) || $dia < gmdate('Y-m-d', time() - 3 * 3600))) $dia = '';
        wabot_retomar_fijar($conv, $dia, 'panel');
        wabot_conv_save($conv);
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel'])); exit;
    }
    if ($a === 'conv_archivar' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        $conv['archivado'] = empty($conv['archivado']);
        wabot_conv_save($conv);
        if ($conv['archivado']) wabot_push_leido_app(wabot_conversation_key($conv));
        header('Location: admin.php?tab=conversaciones'); exit;
    }
    if ($a === 'conv_eliminar' && !empty($_POST['tel'])) {
        @unlink(wabot_conv_path($_POST['tel']));
        // Por fetch (ajax=1) y solo necesita saber si salió.
        if (!empty($_POST['ajax'])) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['ok' => !is_file(wabot_conv_path($_POST['tel']))]); exit;
        }
        header('Location: admin.php?tab=conversaciones'); exit;
    }
    // Red manual para cuando el cierre automático no se disparó: crea el lead
    // con lo que ya se haya conversado, tal como lo haría el cierre del bot.
    // Con `forzar` rehace uno que ya existía — wabot_prediseno_completo() saltea
    // la creación si lead_creado está en true, así que hay que bajarlo antes.
    /* "Confirmar pago" de la ficha (1-nov, pagos.php): la transferencia que no apareció en Mercado Pago
     * o el comprobante que Pablo ya vio. Mismo camino que la confirmación automática: pasa a Cliente en
     * el admin, avisa la compra a Meta y el bot le pide lo que falta para la web. */
    if ($a === 'pago_confirmar_manual' && !empty($_POST['tel'])) {
        $tel = (string)$_POST['tel'];
        $lock = wabot_lock_tomar($tel);
        $aviso = 'pago_ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($tel);
                $monto = (int)preg_replace('/\D/', '', (string)($_POST['monto'] ?? ''));
                $modalidad = in_array((string)($_POST['modalidad'] ?? ''), ['mensual', 'anual', 'unico', 'inicial'], true) ? (string)$_POST['modalidad'] : '';
                if (!empty($conv['pago_confirmado_ts'])) $aviso = 'pago_ya';
                elseif ($monto < 1000) $aviso = 'pago_monto';
                else {
                    $r = wabot_pago_confirmar_manual($conv, $monto, $modalidad, $cfg);
                    wabot_conv_save($conv);
                    wabot_clientes_cache_borrar();
                    $aviso = !empty($r['ok']) ? (!empty($r['firestore']['ok']) ? 'pago_ok' : 'pago_ok_sin_admin') : 'pago_error';
                }
            } finally { wabot_lock_soltar($lock); }
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($tel) . '&' . $aviso . '=1'); exit;
    }
    /* Un pago que quedó sin asignar (pestaña Clientes): Pablo dice de quién es, con un solo
     * desplegable (3-nov: «la idea de elegir el cliente en la lista es que yo no tenga que
     * agregar el número»). "cli:<id>" = ya es cliente; "chat:<clave>" u "otro" = venta nueva. */
    $pagoDestino = (string)($_POST['destino'] ?? '');
    if ($a === 'pago_asignar' && str_starts_with($pagoDestino, 'cli:')) {
        $_POST['cliente_id'] = substr($pagoDestino, 4);
        $a = 'pago_cliente';
    }
    if ($a === 'pago_asignar' && !empty($_POST['pago_id'])) {
        // El número escrito a mano gana aunque el select haya quedado en la primera sugerencia.
        $tel = trim((string)($_POST['tel_otro'] ?? '')) ?: (str_starts_with($pagoDestino, 'chat:') ? substr($pagoDestino, 5) : trim((string)($_POST['tel'] ?? '')));
        $aviso = isset($_POST['destino']) && $pagoDestino === '' ? 'pago_asignar_sin_destino' : 'pago_asignar_sin_chat';
        if ($tel !== '') {
            $r = wabot_pagos_asignar((string)$_POST['pago_id'], $tel, (string)($_POST['modalidad'] ?? ''), $cfg);
            wabot_clientes_cache_borrar();
            $aviso = !empty($r['ok']) ? 'pago_asignado' : 'pago_asignar_' . preg_replace('/[^a-z_]/', '', (string)($r['motivo'] ?? 'error'));
        }
        header('Location: admin.php?tab=clientes&' . $aviso . '=1'); exit;
    }
    /* El bot retoma los datos para la web (onboarding.php, 1-nov) después de que Pablo escribió en el chat. */
    if ($a === 'onboarding_retomar' && !empty($_POST['tel'])) {
        $tel = (string)$_POST['tel'];
        $lock = wabot_lock_tomar($tel);
        $aviso = 'onboarding_ocupado';
        if ($lock) {
            try {
                $conv = wabot_conv_load($tel);
                $r = wabot_onboarding_retomar($conv, $cfg);
                wabot_conv_save($conv);
                $aviso = !empty($r['ok']) ? (!empty($r['ventana_cerrada']) ? 'onboarding_ventana' : 'onboarding_ok') : 'onboarding_error';
            } finally { wabot_lock_soltar($lock); }
        }
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($tel) . '&' . $aviso . '=1'); exit;
    }
    /* Es de alguien que ya es cliente (3-nov): sale de la lista sin tocar ningún chat. */
    if ($a === 'pago_cliente' && !empty($_POST['pago_id'])) {
        $cliId = (string)($_POST['cliente_id'] ?? '');
        $cliNombre = '';
        foreach ((array)(wabot_clientes_datos()['mantenimiento'] ?? []) as $r) {
            if ((string)$r['id'] === $cliId) { $cliNombre = trim($r['nombre'] . ($r['negocio'] !== '' ? ' · ' . $r['negocio'] : '')); break; }
        }
        $aviso = 'pago_cliente_sin_cliente';
        if ($cliId !== '' && $cliNombre !== '') {
            $r = wabot_pagos_de_cliente((string)$_POST['pago_id'], $cliId, $cliNombre);
            $aviso = !empty($r['ok']) ? 'pago_cliente_ok' : 'pago_asignar_' . preg_replace('/[^a-z_]/', '', (string)($r['motivo'] ?? 'error'));
        }
        header('Location: admin.php?tab=clientes&' . $aviso . '=1'); exit;
    }
    if ($a === 'pago_ignorar' && !empty($_POST['pago_id'])) {
        $ok = wabot_pagos_ignorar((string)$_POST['pago_id']);
        header('Location: admin.php?tab=clientes' . ($ok ? '' : '&pago_ignorar_error=1')); exit;
    }
    if ($a === 'conv_crear_boceto' && !empty($_POST['tel'])) {
        $conv = wabot_conv_load($_POST['tel']);
        if (!empty($_POST['forzar'])) $conv['lead_creado'] = false;
        wabot_prediseno_completo($conv, $cfg);
        wabot_conv_save($conv);
        $aviso = !empty($conv['lead_creado']) ? 'boceto_ok' : 'boceto_error';
        header('Location: admin.php?tab=conversaciones&ver=' . urlencode($_POST['tel']) . '&' . $aviso . '=1'); exit;
    }
}

// Conversaciones primero: es lo que se mira todos los días.
$tab = (string)($_GET['tab'] ?? 'conversaciones');
// Las pestañas que ya no existen: Textos y Entrenamiento pasaron a ser
// Ajustes; cualquier otra desconocida cae en Conversaciones.
if (in_array($tab, ['textos', 'entrenamiento'], true)) $tab = 'ajustes';
// Conversaciones live se sacó el 4-nov (Pablo): el link viejo cae en Conversaciones.
if (!isset($NAV_TABS[$tab])) $tab = 'conversaciones';
$e = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); };
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Bot WhatsApp — Gokywebs</title>
<!-- Instalable en el celular (1-nov): con el panel como app, Android trata sus
     notificaciones como las de una app y no las va apagando. -->
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#12141a">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
/* Grises neutros, no azul saturado: el color queda libre para significar algo
   (verde = plata, ámbar = te toca, rojo = se enfrió). Antes todo era azul y
   ningún acento se destacaba porque competía con el fondo. */
:root {
  --bg:#12141a; --card:#191c23; --card-2:#20242d; --line:#2b3039; --line-fuerte:#3a404c;
  /* --tenue llegaba a 3.81:1 contra el fondo y los títulos de bloque son de
     10.5px: abajo del 4.5:1 que pide AA para texto chico. */
  --tx:#e6e8ec; --dim:#9096a1; --tenue:#868d99;
  --ac:#25d366; --ac-tenue:#132d1e;
  --warn:#e0a33a; --warn-tenue:#2e2513;
  --bad:#e06a5f; --bad-tenue:#2e1a18;
  --info:#5b9cf0; --info-tenue:#16243d;
}
* { box-sizing:border-box; margin:0; }
body { background:var(--bg); color:var(--tx); font:15px/1.5 system-ui, sans-serif; min-height:100vh; }
a { color:var(--ac); text-decoration:none; }
.wrap { max-width:880px; margin:0 auto; padding:24px 16px 80px; }
/* Conversaciones necesita ancho: lista + chat lado a lado. */
.wrap--wide { max-width:1560px; }
h1 { font-size:20px; margin-bottom:4px; } h1 span { color:var(--ac); }
h2 { font-size:16px; margin:22px 0 10px; }
.sub { color:var(--dim); font-size:13px; margin-bottom:18px; }
.tabs { display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-bottom:20px; }
.tabs .pill { margin-left:auto; }
.tabs-aparte { color:var(--dim); font-size:12.5px; border:0; padding:0 2px; }
.tabs-aparte:hover { color:var(--tx); }
.tabs a { padding:7px 13px; border:1px solid transparent; border-radius:8px; color:var(--dim); font-size:13.5px; }
.tabs a:hover { background:var(--card); color:var(--tx); }
.tabs a.on { background:var(--card-2); color:var(--tx); border-color:var(--line-fuerte); font-weight:500; }
/* Navegación en botones. En Conversaciones sale del flujo y ocupa la
   misma franja derecha que las respuestas rápidas: así no roba alto al chat. */
.tabs-nav { margin-bottom:6px; justify-content:flex-end; gap:4px; }
.tabs-nav a { border-color:var(--line); padding:4px 9px; border-radius:7px; font-size:11.5px; }
.tabs-nav a.tabs-aparte { border:0; padding:0 2px; }
@media (min-width: 1181px) and (hover: hover) {
  body.conv-full .tabs-nav { position:fixed; z-index:60; top:8px; right:8px; width:122px;
      margin:0; flex-direction:column; align-items:stretch; gap:3px; }
  body.conv-full .tabs-nav a { padding:3px 8px; font-size:10.5px; line-height:17px; text-align:left; white-space:nowrap; }
}
@media (max-width: 700px) {
  .tabs-nav { justify-content:flex-start; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
  .tabs-nav::-webkit-scrollbar { display:none; }
  .tabs-nav a { white-space:nowrap; flex:0 0 auto; }
}
.card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px; margin-bottom:16px; }
label { display:block; font-size:13px; color:var(--dim); margin:12px 0 4px; }
input[type=text], input[type=password], input[type=number], textarea, select {
  width:100%; background:var(--bg); color:var(--tx); border:1px solid var(--line); border-radius:8px; padding:9px 11px; font:inherit; }
textarea { resize:vertical; min-height:64px; }
button { background:var(--ac); color:#08210f; border:0; border-radius:8px; padding:10px 18px; font:inherit; font-weight:700; cursor:pointer; }
button.sec { background:transparent; color:var(--dim); border:1px solid var(--line); font-weight:400; }
button.bad { background:transparent; color:var(--bad); border:1px solid var(--bad); font-weight:400; }
.fila { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.pill { display:inline-block; padding:2px 9px; border-radius:99px; font-size:11.5px; }
.pill.on { background:var(--ac-tenue); color:var(--ac); }
.pill.off { background:var(--bad-tenue); color:var(--bad); }
.pill.pausa { background:var(--warn-tenue); color:var(--warn); }
/* El tipo de web es contexto, no un estado: va sin fondo para no sumar otra
   mancha de color a una fila que ya tiene nombre, hora y último mensaje. */
.pill.tipo { background:transparent; border:1px solid var(--line-fuerte); color:var(--tenue); }
.ok { color:var(--ac); font-size:13px; margin-bottom:10px; }
table { width:100%; border-collapse:collapse; font-size:14px; }
td, th { padding:8px 6px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
th { color:var(--dim); font-weight:400; font-size:12px; }
code { background:var(--bg); padding:2px 7px; border-radius:6px; font-size:13px; word-break:break-all; }
.chat { display:flex; flex-direction:column; gap:8px; max-height:420px; overflow-y:auto; padding:6px 2px; }
.burb { max-width:82%; padding:9px 13px; border-radius:12px; white-space:pre-wrap; font-size:14px; }
.burb.cliente { align-self:flex-start; background:var(--card-2); border-bottom-left-radius:4px; }
.burb.bot { align-self:flex-end; background:#1c4030; border-bottom-right-radius:4px; }
/* Lo que escribiste vos se distingue de lo que escribió el bot: mismo lado,
   distinto tono, más un borde que lo separa sin gritar. */
.burb.humano { align-self:flex-end; background:#2c2a1a; border:1px solid #4a4326; border-bottom-right-radius:4px; }
/* Envío optimista (9-nov): la burbuja sale al instante y el estado se ve en el borde. */
.burb.pendiente { opacity:.65; }
.burb.pendiente::after { content:' 🕓'; font-size:11px; }
.burb.enviado::after { content:' ✓'; font-size:11px; opacity:.75; }
.burb.fallo { border-color:var(--bad); }
.burb-reintentar { display:block; margin-top:6px; font-size:12px; background:transparent; color:var(--bad); border:1px solid var(--bad); border-radius:6px; padding:3px 8px; cursor:pointer; }
.conv-main.cargando { opacity:.55; transition:opacity .15s; }
.burb.sistema { align-self:center; background:transparent; border:1px dashed var(--line-fuerte); color:var(--dim); font-size:12px; text-align:center; max-width:92%; }
.media-box { margin-top:6px; display:flex; flex-direction:column; align-items:flex-start; gap:4px; }
.burb.bot .media-box, .burb.humano .media-box { align-items:flex-end; }
.media-img { display:block; max-width:220px; max-height:220px; border-radius:8px; cursor:zoom-in; object-fit:cover; }
/* Stickers (9-oct): chicos y sin recorte, como en WhatsApp. Los animados se mueven igual. */
.media-sticker { display:block; width:128px; height:128px; object-fit:contain; }
.media-transcribir { margin-top:4px; padding:3px 10px; font-size:12px; }
/* 10-dic: la transcripción abajo del audio y la barra del turno del bot. */
.media-trans { max-width:260px; padding:5px 9px; border-left:2px solid var(--line-fuerte); border-radius:4px;
  background:rgba(255,255,255,.03); font-size:13px; line-height:1.4; color:var(--tx); white-space:pre-wrap; text-align:left; }
.media-trans--espera { color:var(--dim); font-style:italic; font-size:12px; border-left-color:transparent; background:none; padding:2px 0; }
.turno-bot { display:flex; align-items:center; gap:9px; margin-top:8px; padding:7px 11px; border-radius:10px;
  background:var(--info-tenue); border:1px solid #27406a; color:var(--tx); font-size:13px; line-height:1.35; }
.turno-bot[hidden] { display:none; }
.turno-bot[data-estado="enviando"] { background:#13301f; border-color:#235c3a; }
.turno-bot[data-estado="pablo"] { background:var(--warn-tenue); border-color:#5a4720; }
.turno-bot-ico { flex:0 0 auto; font-size:16px; }
.turno-bot-txt { flex:1 1 auto; min-width:0; }
.turno-bot-cuenta { color:var(--dim); white-space:nowrap; }
.turno-bot-prox { display:block; margin-top:2px; color:var(--dim); font-size:12.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.turno-bot-prox[hidden] { display:none; }
.turno-bot-frenar { flex:0 0 auto; padding:4px 12px; font-size:12.5px; }
.conv-item-turno { color:var(--ac); font-style:italic; }
.media-audio { max-width:260px; height:36px; }
.media-video { display:block; max-width:260px; max-height:260px; border-radius:8px; }
.media-nombre { font-size:12.5px; color:var(--dim); word-break:break-all; }
.media-dl { display:block; font-size:12.5px; font-weight:600; color:var(--ac); text-decoration:underline; }
.grabando { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:9px; padding:9px 12px; background:var(--bad-tenue); border:1px solid var(--bad); border-radius:10px; }
/* Sin esto la caja de grabación se ve SIEMPRE: el atributo hidden del HTML se
   apoya en un `display:none` de la hoja del navegador, y cualquier display
   declarado por nosotros le gana. Pasó en producción: el panel rojo "Enviar
   nota de voz" quedaba puesto sin haber grabado nada. */
.grabando[hidden] { display:none; }
.grabando-punto { width:10px; height:10px; border-radius:50%; background:var(--bad); flex-shrink:0; animation:latido 1.1s ease-in-out infinite; }
.grabando #grabandoTiempo { font-variant-numeric:tabular-nums; font-weight:700; font-size:15px; }
.grabando button { padding:7px 14px; font-size:13px; }
.grabando-hint { flex:1 1 auto; font-size:12.5px; color:var(--dim); }
/* Imágenes por enviar (13-oct): miniaturas con su ×, y Cancelar / Enviar a la derecha. */
.adjuntando { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:9px; padding:9px 12px; background:var(--card-2); border:1px solid var(--line-fuerte); border-radius:10px; }
.adjuntando[hidden] { display:none; }
.adjuntando-lista { display:flex; gap:8px; flex-wrap:wrap; }
.adj-item { position:relative; }
.adj-item img { display:block; width:56px; height:56px; object-fit:cover; border-radius:8px; border:1px solid var(--line); }
.adj-pdf { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; width:96px; height:56px; padding:4px 6px; border-radius:8px; border:1px solid var(--line); background:var(--card); font-size:20px; line-height:1; }
.adj-pdf span { max-width:100%; font-size:10px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.adj-item button { position:absolute; top:-6px; right:-6px; width:18px; height:18px; padding:0; border-radius:50%; font-size:12px; line-height:1; }
.adjuntando button { padding:7px 14px; font-size:13px; }
.adjuntando #adjuntarEnviar { margin-left:auto; }
.grabando #grabarEnviar { margin-left:auto; }
/* Grabando: el micrófono queda en rojo mientras la nota sigue abierta. */
#respGrabar.apretado { background:var(--bad); border-color:var(--bad); color:#fff; }
@keyframes latido { 0%,100% { opacity:1 } 50% { opacity:.25 } }
@media (prefers-reduced-motion: reduce) { .grabando-punto { animation:none } }
.meta { font-size:11px; color:var(--dim); }
/* La cita de un mensaje respondido, como en WhatsApp: arriba de la burbuja,
   con el autor en color y el texto recortado a tres renglones. Tocarla lleva
   al mensaje citado. */
.burb-cita { display:block; margin:0 0 6px; padding:5px 9px; border-left:3px solid var(--ac); border-radius:6px;
    background:rgba(255,255,255,.06); color:var(--dim); font-size:12.5px; line-height:1.35; cursor:pointer;
    display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden; }
.burb-cita b { display:block; color:var(--ac); font-size:11.5px; font-weight:700; }
.burb-cita.sin-origen { cursor:default; font-style:italic; }
.conv-item-borrador { color:#4ade80; font-weight:600; }
/* El anuncio del que escribió (9-oct), arriba del mensaje como en WhatsApp. */
.burb-anuncio { display:flex; gap:9px; margin:0 0 7px; padding:6px; border-radius:8px; border-left:3px solid #4ea1ff;
    background:rgba(255,255,255,.06); white-space:normal; max-width:360px; }
.burb-anuncio img { width:72px; height:72px; object-fit:cover; border-radius:6px; flex:0 0 auto; cursor:zoom-in; }
.burb-anuncio .anuncio-txt { min-width:0; display:flex; flex-direction:column; gap:2px; font-size:12.5px; line-height:1.35; color:var(--dim); }
.burb-anuncio .anuncio-et { font-size:10.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#4ea1ff; }
.burb-anuncio b { color:inherit; filter:brightness(1.35); font-size:13px; }
.burb-anuncio .anuncio-cuerpo { display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
.burb-anuncio .anuncio-ve { font-style:italic; font-size:11.5px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.burb-anuncio a { color:#4ea1ff; font-size:12px; }
.burb.resaltada { outline:2px solid var(--ac); outline-offset:2px; transition:outline-color .6s; }
.meta-editado { color:var(--dim); font-style:italic; }
/* Tildes de WhatsApp (4-nov): ✓ enviado, ✓✓ gris entregado, ✓✓ azul leído. */
.burb-tilde { display:inline-block; margin-left:6px; padding-right:3px; font-size:12px; font-weight:700; line-height:1; letter-spacing:-3px; color:var(--dim); cursor:default; }
.burb-tilde--read { color:#53bdeb; }
/* El lápiz aparece al pasar por encima de la burbuja: en el celular, donde no
   hay hover, queda siempre visible (ver el @media de abajo). */
.burb-editar { background:none; border:0; padding:0 0 0 8px; margin:0; font-size:11px; font-weight:600;
    color:var(--ac); cursor:pointer; text-decoration:underline; opacity:0; transition:opacity .15s; }
.burb:hover .burb-editar, .burb-editar:focus { opacity:1; }
.burb-edit-box { margin-top:8px; display:flex; flex-direction:column; gap:6px; }
.burb-edit-box textarea { width:100%; min-width:240px; font:inherit; font-size:13.5px; padding:7px 9px;
    border-radius:8px; border:1px solid var(--ac); background:var(--bg); color:var(--tx); resize:vertical; }
.burb-edit-acciones { display:flex; align-items:center; gap:7px; flex-wrap:wrap; }
.burb-edit-acciones button { font-size:12px; padding:4px 10px; }
.burb-edit-aviso { font-size:10.5px; color:var(--dim); flex:1 1 140px; min-width:0; }

/* ===== CONVERSACIONES: tres listas a la izquierda, chat a la derecha ===== */
.conv-split { display:grid; grid-template-columns: minmax(0,336px) minmax(430px,1fr); gap:14px; align-items:stretch; }
.conv-nav { display:flex; flex-direction:column; gap:3px; min-width:0; overflow-y:auto; scrollbar-width:thin; }
/* Sin caja ni borde: nueve cajas apiladas eran nueve rectángulos compitiendo.
   La seleccionada se marca con fondo y una barra a la izquierda, como una
   lista de carpetas de mail. */
.conv-nav-btn { display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;
    background:transparent; border:0; border-left:2px solid transparent; border-radius:0 7px 7px 0;
    padding:8px 10px; color:var(--dim); font:inherit; font-size:13px; font-weight:500; text-align:left; cursor:pointer; }
.conv-nav-btn:hover { background:var(--card-2); color:var(--tx); }
.conv-nav-btn.on { background:var(--card-2); color:var(--tx); border-left-color:var(--ac); font-weight:600; }
.conv-nav-btn:focus-visible { outline:2px solid var(--info); outline-offset:-2px; }

/* Encabezado de cada bloque: son tres tareas distintas, no nueve items sueltos. */
.conv-nav-titulo { margin:12px 0 3px; padding:0 10px; font-size:10.5px; font-weight:600;
    letter-spacing:.06em; text-transform:uppercase; color:var(--tenue); }
.conv-nav-titulo:first-of-type { margin-top:8px; }

/* "Sin leer" es un filtro, no un estado: se separa del resto con una línea. */
.conv-nav-btn--filtro { margin-bottom:4px; padding-bottom:10px; border-bottom:1px solid var(--line); border-radius:0; }
.conv-nav-btn--filtro.on { border-left-color:var(--info); }

/* Un cero no es una tarea: se apaga para que lo lleno resalte solo. */
.conv-nav-btn .conv-cuenta { background:var(--card-2); color:var(--tenue); }
.conv-nav-btn:not(.tiene) { color:var(--tenue); }
.conv-nav-btn:not(.tiene) .conv-cuenta { background:transparent; color:var(--tenue); font-weight:400; }

/* Los tres que piden acción tienen color; el resto queda neutro a propósito. */
.conv-nav-btn[data-grupo="pago"].tiene { color:var(--ac); }
.conv-nav-btn[data-grupo="pago"].tiene .conv-cuenta { background:var(--ac-tenue); color:var(--ac); }
.conv-nav-btn[data-grupo="pago"].on { border-left-color:var(--ac); }
.conv-nav-btn[data-grupo="muestra"].tiene { color:var(--warn); }
.conv-nav-btn[data-grupo="muestra"].tiene .conv-cuenta { background:var(--warn-tenue); color:var(--warn); }
.conv-nav-btn[data-grupo="muestra"].on { border-left-color:var(--warn); }
.conv-nav-btn[data-grupo="presentadas_48"].tiene { color:var(--bad); }
.conv-nav-btn[data-grupo="presentadas_48"].tiene .conv-cuenta { background:var(--bad-tenue); color:var(--bad); }
.conv-nav-btn[data-grupo="presentadas_48"].on { border-left-color:var(--bad); }
.conv-nav-btn[data-grupo="no_leidos"].tiene { color:var(--info); }
.conv-nav-btn[data-grupo="no_leidos"].tiene .conv-cuenta { background:var(--info-tenue); color:var(--info); }

/* WhatsApp e Instagram comparten la misma lista: se distinguen con esta
   etiqueta chica al lado del nombre, no con una columna aparte. */
.conv-chips { display:flex; align-items:center; gap:4px; margin-top:6px; min-width:0; flex-wrap:wrap; }
.conv-chip { flex:0 0 auto; display:inline-flex; align-items:center; gap:3px; height:26px; padding:0 7px;
    border:1px solid var(--line); border-radius:99px; background:var(--card-2); color:var(--dim);
    font:inherit; font-size:10.5px; font-weight:700; letter-spacing:.01em; cursor:pointer; white-space:nowrap; }
.conv-chip:hover { border-color:var(--line-fuerte); color:var(--tx); }
.conv-chip[hidden] { display:none; }
.conv-chip.on { background:var(--info); border-color:var(--info); color:#0b1424; }
.conv-chip--sl.on, .conv-chip--rta.on { background:var(--info); border-color:var(--info); }
.conv-chip-n { min-width:17px; padding:0 5px; border-radius:99px; background:var(--info); color:#0b1424;
    font-size:10.5px; font-weight:800; text-align:center; }
.conv-chip.on .conv-chip-n { background:rgb(0 0 0 / .22); color:#0b1424; }
.conv-chip--sl:not(.tiene) .conv-chip-n, .conv-chip--rta:not(.tiene) .conv-chip-n { background:var(--card); color:var(--tenue); }
/* La vista del bot va un poco más marcada que los filtros humanos. */
.conv-chip--principal { font-size:10.5px; border-color:var(--line-fuerte); }
.conv-chip--principal.on { background:var(--ac); border-color:var(--ac); color:#0b1424; }
.conv-chip--favoritos { border-color:#5b5126; }
.conv-chip--favoritos:hover { border-color:#facc15; color:#facc15; }
.conv-chip--favoritos.on { background:#facc15; border-color:#facc15; color:#241d02; }
.conv-chip--favoritos .conv-chip-n { background:#5b5126; color:#facc15; }
.conv-chip--favoritos.on .conv-chip-n { background:rgb(0 0 0 / .2); color:#241d02; }
.conv-chips-sep { width:1px; height:18px; background:var(--line-fuerte); margin:0 2px; flex-shrink:0; }
.conv-chips-sep[hidden] { display:none; }
.conv-chips-mas { position:relative; margin-left:auto; }
/* «Más ▾» dice qué tiene elegido adentro (4-nov): «Prospectos ▾», «Solo WA ▾»… */
.conv-chip--mas { padding:0 8px; font-size:10.5px; max-width:160px; }
.conv-chip--mas > span { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.conv-chips-panel { position:absolute; right:0; top:calc(100% + 5px); z-index:30; min-width:190px; padding:5px;
    background:var(--card-2); border:1px solid var(--line-fuerte); border-radius:10px;
    box-shadow:0 12px 28px rgb(0 0 0 / .45); display:flex; flex-direction:column; gap:2px; }
.conv-chips-panel[hidden] { display:none; }
.conv-chips-panel-tit { padding:6px 9px 2px; font-size:10px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--tenue); }
.conv-chips-panel-tit:not(:first-child) { margin-top:4px; border-top:1px solid var(--line); padding-top:8px; }
/* La regla de abajo tenía pegada adentro la del globito (estaba sin cerrar):
   se separaron el 4-nov. */
.conv-chip-item { width:100%; text-align:left; padding:7px 9px; border:0; border-radius:7px;
    background:transparent; color:var(--dim); font:inherit; font-size:12.5px; cursor:pointer; }
.conv-chip-item .conv-chip-n { display:inline-block; margin-left:6px; }
.conv-chip-item:hover { background:var(--card); color:var(--tx); }
.conv-chip-item.on { background:var(--info); color:#0b1424; font-weight:600; }
.conv-chip-item[data-canal].on::after { content:' ✓'; }
/* «Copiar» de Sin leer (4-nov): es una acción, así que tiene cara de botón
   (esquinas rectas, borde) y no de filtro (píldora). */
.conv-accion-copiar { flex:0 0 auto; display:inline-flex; align-items:center; gap:4px; height:26px; padding:0 9px;
    border:1px solid var(--line-fuerte); border-radius:6px; background:var(--card); color:var(--tx);
    font:inherit; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }
.conv-accion-copiar:hover, .conv-accion-copiar:focus-visible { border-color:var(--ac); color:var(--ac); outline:0; }
.conv-accion-copiar[hidden] { display:none; }
.conv-accion-copiar:disabled { opacity:.6; cursor:default; }
/* Pagos de Mercado Pago sin dueño (4-nov): siempre arriba de la lista. */
.conv-aviso-pagos { display:block; margin-top:8px; padding:6px 9px; border:1px solid #5a4415; border-radius:8px;
    background:var(--warn-tenue); color:var(--warn); font-size:12px; font-weight:600; line-height:1.35; }
.conv-aviso-pagos:hover, .conv-aviso-pagos:focus-visible { border-color:var(--warn); color:#f2bd5c; }
.conv-aviso-pagos[hidden] { display:none; }


.estado-tag { display:inline-block; flex-shrink:0; padding:1px 6px; border-radius:5px; font-size:10px;
    font-weight:800; letter-spacing:.04em; vertical-align:middle; background:var(--card-2); color:var(--dim); }
.estado-tag--rta { background:var(--ac-tenue); color:var(--ac); }
/* Prospecto: eligió cómo pagar, el bot se calló. Mismo color que "Pagaron"
   en la fila (pago-avisado): las dos son "hay que actuar ya". */
.estado-tag--prosp { background:var(--ac-tenue); color:var(--ac); }
.estado-tag--cod { background:rgba(255,255,255,.07); color:var(--dim); letter-spacing:.06em; }
/* Le contestaste por afuera: ni SL ni RTA. Verde apagado, que no compita con
   los tags de trabajo pendiente. */
.estado-tag--ok { background:rgba(52,199,89,.16); color:#4ade80; }
/* El botón para marcarlo desde la lista, sin abrir el chat. Vive adentro del
   <a> de la fila, así que el handler corta el click. */
.conv-item-globo { min-width:19px; height:19px; padding:0 6px; border-radius:99px; background:var(--info);
    color:#0b1424; font-size:11px; font-weight:800; display:inline-flex; align-items:center;
    justify-content:center; flex-shrink:0; }

.canal-tag { display:inline-block; flex-shrink:0; padding:1px 7px; border-radius:99px; font-size:10.5px; font-weight:700; letter-spacing:.02em; vertical-align:middle; }
.canal-tag--whatsapp { background:var(--ac-tenue); color:var(--ac); }
.canal-tag--instagram { background:#2c1f33; color:#c99ad8; }

/* La pestaña de conversaciones ocupa exactamente la ventana: el único scroll
   está adentro de la lista y del chat, nunca en la página. Así, embebida en el
   admin, no hay dos scrolls peleándose ni header que estorbe al bajar. */
/* dvh y no vh: en el celular la barra de direcciones del navegador se suma al
   100vh, así que el bloque de responder quedaba abajo del borde visible. dvh
   mide el viewport que se ve de verdad; el vh queda de respaldo para navegadores
   viejos que no lo soportan. */
body.conv-full { height:100vh; height:100dvh; overflow:hidden; display:flex; flex-direction:column; }
body.conv-full .wrap { flex:1; min-height:0; display:flex; flex-direction:column; padding-top:3px; padding-bottom:7px; }
/* Cuatro listas más el chat no entran en 1560: acá se usa todo el ancho real.
   El width:100% no sobra: .wrap tiene margin:0 auto, y en un contenedor flex
   los márgenes automáticos le ganan al stretch, así que sin ancho explícito la
   caja se encoge al contenido y sobra pantalla vacía a los costados. */
body.conv-full .wrap--wide { max-width:none; width:100%; }
body.conv-full .conv-split { flex:1; min-height:0; }

body.conv-full .tabs { margin-bottom:5px; }
body.conv-full .conv-main { padding:11px 14px; }
body.conv-full .conv-head { padding-bottom:8px; margin-bottom:8px; }
body.conv-full #responder { margin-top:8px; }
body.conv-full #respTexto { min-height:44px; }
body.conv-full #respEstado { margin-top:4px; }
/* El ancho mínimo va acá y no en el style del textarea: inline le ganaba al
   min-width:0 del celular y empujaba "Enviar" fuera de la pantalla (17-oct). */
#respTexto { resize:none; flex:1; min-width:200px; }
.resp-resize { position:absolute; top:-8px; left:8px; z-index:2; width:38px; height:14px; min-height:0; padding:0; border:1px solid var(--line-fuerte); border-radius:6px; background:var(--card-2); color:var(--dim); font:700 12px/12px system-ui,sans-serif; text-align:center; cursor:ns-resize; touch-action:none; }
.resp-resize:hover, .resp-resize:focus-visible { border-color:var(--ac); color:var(--ac); }

.conv-list { background:var(--card); border:1px solid var(--line); border-radius:12px; display:flex; flex-direction:column; min-height:0; overflow:hidden; }
.conv-list-head { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 12px; border-bottom:1px solid var(--line); font-size:12.5px; color:var(--dim); letter-spacing:.02em; flex-shrink:0; }
.conv-filtros { padding:7px 9px; border-bottom:1px solid var(--line); flex-shrink:0; }
.conv-busqueda-fila { display:flex; align-items:center; gap:7px; }
.conv-busqueda { flex:1; min-width:0; width:100%; height:36px; margin:0; padding:7px 10px; border:1px solid var(--line); border-radius:8px; background:var(--bg); color:var(--tx); font:inherit; font-size:12.5px; }
.conv-busqueda::placeholder { color:var(--dim); }
.conv-busqueda:focus { border-color:var(--ac); outline:0; }
.conv-fecha-toggle { display:inline-flex; align-items:center; justify-content:center; gap:5px; flex:none; height:36px; padding:0 10px; border:1px solid var(--line); border-radius:8px; background:var(--card-2); color:var(--dim); font:inherit; font-size:12px; font-weight:700; cursor:pointer; }
.conv-fecha-toggle:hover, .conv-fecha-toggle.on { border-color:var(--ac); color:var(--tx); }
.conv-fecha-toggle.filtrando { background:var(--info); border-color:var(--info); color:#0b1424; }
.conv-fecha-cuenta { min-width:18px; padding:1px 5px; border-radius:99px; background:rgb(255 255 255 / .16); font-size:10px; text-align:center; }
.conv-fecha-panel { margin-top:8px; padding-top:8px; border-top:1px solid var(--line); }
.conv-fecha-panel[hidden] { display:none; }
.conv-fecha-chips { display:flex; flex-wrap:wrap; gap:6px; max-height:108px; overflow-y:auto; }
.conv-fecha-chip { padding:5px 8px; border:1px solid var(--line); border-radius:99px; background:var(--card-2); color:var(--dim); font:inherit; font-size:11px; cursor:pointer; }
.conv-fecha-chip:hover { border-color:var(--line-fuerte); color:var(--tx); }
.conv-fecha-chip.on { background:var(--info); border-color:var(--info); color:#0b1424; }
.conv-busqueda-fila--mensajes { margin-top:7px; }
.conv-busqueda-fila--mensajes .conv-busqueda { background:var(--card-2); }
.conv-item-mensaje-linea { font-size:12.5px; color:var(--dim); margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.conv-item-mensaje-quien { color:var(--tenue); font-weight:600; }
mark.conv-resaltado { background:var(--ac-tenue); color:var(--ac); padding:0 1px; border-radius:3px; font-style:normal; }
.conv-fecha-chip span { margin-left:3px; opacity:.75; font-size:10px; }
.conv-fecha-vacio { margin:0; color:var(--dim); font-size:11px; }
.conv-descarga { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:8px; padding-top:8px; border-top:1px dashed var(--line); font-size:11px; color:var(--dim); }
.conv-descarga-tit { width:100%; font-weight:700; }
.conv-descarga input, .conv-descarga select { width:auto; padding:4px 6px; border:1px solid var(--line); border-radius:6px; background:var(--card-2); color:var(--tx); font:inherit; font-size:11px; }
.conv-descarga button { padding:4px 10px; border:1px solid var(--ac); border-radius:6px; background:transparent; color:var(--tx); font:inherit; font-size:11px; font-weight:700; cursor:pointer; }
.conv-descarga button:hover { background:var(--ac-tenue); }
.conv-cuenta { background:var(--card-2); color:var(--dim); border-radius:20px; padding:1px 8px; font-size:11.5px; font-weight:700; }
.conv-list[data-grupo="muestra"] .conv-list-head { color:var(--ac); }
.conv-item .pill.espera { background:#3a2f10; color:var(--warn); }
.conv-items { flex:1 1 0; min-height:0; overflow-y:auto; }
.conv-item { display:flex; align-items:flex-start; gap:9px; padding:11px 13px; border-bottom:1px solid var(--line); color:var(--tx); border-left:3px solid transparent; cursor:pointer; }
.conv-item:last-child { border-bottom:0; }
.conv-item:hover { background:var(--card-2); }
.conv-item.on { background:var(--card-2); border-left-color:var(--ac); }
.conv-item-foto { width:34px; height:34px; border-radius:50%; object-fit:cover; flex-shrink:0; border:1px solid var(--line); }
.conv-item-body { flex:1 1 0; min-width:0; }
.conv-item-top { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.conv-item-nombre { display:flex; align-items:center; gap:6px; min-width:0; overflow:hidden; }
.conv-item-tel { font-weight:700; font-size:14px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.conv-item-hora { font-size:11px; color:var(--dim); flex-shrink:0; }
.conv-item-ult { font-size:12.5px; color:var(--dim); margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.conv-item-pills { margin-top:5px; display:flex; gap:5px; flex-wrap:wrap; }
/* Sin abrir: alcanza con el texto en blanco y la barra azul. Antes el fondo
   entero cambiaba de color y media lista parecía estar en otro estado. */
.conv-item.sin-leer { border-left-color:var(--info); }
.conv-item.sin-leer .conv-item-tel { color:#fff; font-weight:700; }
.conv-item.sin-leer .conv-item-ult { color:var(--tx); }
.conv-item.sin-leer .conv-item-hora { color:var(--info); font-weight:600; }
.conv-item.sin-leer.on { border-left-color:var(--ac); }
.conv-item-punto { width:7px; height:7px; border-radius:50%; background:var(--info); flex-shrink:0; }
.conv-item-derecha { display:flex; align-items:center; gap:6px; flex-shrink:0; }
.conv-favorito { width:25px; height:25px; display:grid; place-items:center; padding:0; border:0; border-radius:6px; background:transparent; color:var(--tenue); font-size:18px; line-height:1; cursor:pointer; }
.conv-favorito:hover, .conv-favorito:focus-visible { background:var(--card-2); color:#facc15; outline:0; }
.conv-favorito.on { color:#facc15; }
.conv-favorito:disabled { opacity:.5; cursor:default; }
.conv-sub-header { padding:11px 13px 5px; font-size:10.5px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--tenue); background:var(--card); position:sticky; top:0; z-index:1; }
.conv-list[data-grupo="pago"] .conv-list-head { color:var(--ac); }
.conv-item.pago-avisado { border-left-color:var(--ac); background:var(--ac-tenue); }
.conv-list[data-grupo="presentadas_48"] .conv-list-head { color:var(--bad); }
.conv-vacio { padding:16px; color:var(--dim); font-size:13px; }
.conv-cargar-mas { display:block; margin:10px auto 14px; font-size:12.5px; }
/* Sin conexión / sesión vencida (4-nov): banda arriba de la lista y el chat.
   Vacía no ocupa lugar; con texto empuja el resto hacia abajo (no tapa nada). */
.conexion-aviso { flex:none; margin:0 0 8px; padding:8px 12px; border:1px solid var(--warn); border-radius:9px;
    background:var(--warn-tenue); color:var(--warn); font-size:13px; font-weight:600; }
.conexion-aviso:empty { display:none; }
.conexion-aviso--sesion { border-color:var(--bad); background:var(--bad-tenue); color:var(--bad); }
.conexion-aviso a { color:inherit; text-decoration:underline; }
@media (min-width: 1181px) and (hover: hover) {
  body.conv-full .conexion-aviso { margin-right:130px; }
}

.conv-main { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; display:flex; flex-direction:column; min-width:0; min-height:0; }
/* min-height: con la tarjeta de sugerencia abierta (9-oct) el chat no puede quedar en cero. */
.conv-main .chat { flex:1 1 0; min-height:180px; max-height:none; overflow-y:auto; }

/* Respuestas rápidas en horizontal (4-oct): arriba del editor, una fila con
   las categorías. Un clic en una categoría abre su lista encima del chat.
   (Las sugeridas por IA se sacaron el mismo día: Pablo, "son malísimas".) */
.rr-barra { position:relative; flex:none; display:flex; flex-direction:column; gap:6px; margin-top:10px; }
/* La sugerencia del flujo comercial (9-oct), arriba del cuadro de escribir. */
.sug { flex:none; border:1px solid var(--ac); border-radius:10px; padding:10px 12px; margin-top:10px; background:var(--ac-tenue); max-height:42vh; overflow-y:auto; }
.sug-cab { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.sug-estado { margin-left:auto; font-size:11px; color:var(--ac); }
.sug-plegar { background:none; border:1px solid var(--line); color:var(--dim); border-radius:6px; padding:1px 7px; font-size:11px; cursor:pointer; }
.sug--plegada { max-height:none; }
.sug--plegada .sug-msgs, .sug--plegada .sug-motivo, .sug--plegada .sug-revision, .sug--plegada .sug-acciones { display:none; }
/* Lo que vio el revisor (9-oct): corrigió la primera versión, o le sigue viendo un problema. */
.sug-revision { margin:6px 0 0; font-size:12px; color:var(--dim); }
.sug-revision--dudosa { color:var(--warn); }
.sug-estado--vieja { color:var(--warn); }
.sug-estado--humano { color:var(--bad); }
.sug-motivo { margin:6px 0 0; color:var(--tx); font-size:12px; }
.sug-msg { margin-top:8px; }
.sug-msg-cab { display:flex; align-items:center; gap:6px; font-size:11px; color:var(--dim); margin:0 0 3px; cursor:pointer; }
.sug-msg-cab input { width:auto; margin:0; }
.sug-etq { padding:1px 6px; border-radius:5px; background:#1f2a24; color:var(--ac); font-size:10px; }
.sug-etq--formulario, .sug-etq--planes { background:var(--warn-tenue); color:var(--warn); }
.sug-texto { width:100%; min-height:38px; max-height:150px; resize:vertical; font:inherit; }
.sug-msg.sug-msg--no .sug-texto { opacity:.45; }
.sug-acciones { margin-top:8px; align-items:center; gap:8px; flex-wrap:wrap; }
.estado-tag--sug { background:var(--ac-tenue); }
.rr-cats { display:flex; gap:5px; overflow-x:auto; scrollbar-width:thin; scrollbar-color:var(--line-fuerte) transparent; padding-bottom:3px; }
.rr-cats::-webkit-scrollbar { height:6px; }
.rr-cats::-webkit-scrollbar-thumb { background:var(--line-fuerte); border-radius:3px; }
.rr-cat { flex:none; display:flex; align-items:center; gap:5px; padding:5px 10px; border:1px solid var(--line); border-radius:999px; background:var(--card); color:var(--dim); font:inherit; font-size:12px; font-weight:700; white-space:nowrap; cursor:pointer; }
.rr-cat:hover, .rr-cat:focus-visible, .rr-cat[aria-expanded="true"] { color:var(--tx); border-color:var(--ac); background:var(--card-2); outline:0; }
.rr-cat-ico { font-size:14px; line-height:1; }
.rr-pop { position:absolute; left:0; right:0; bottom:calc(100% + 6px); z-index:40; max-height:min(78vh, 760px); overflow-y:auto; background:var(--card-2); border:1px solid var(--line-fuerte); border-radius:10px; box-shadow:0 8px 28px rgb(0 0 0 / .4); padding:0 8px 8px; }
.rr-pop[hidden] { display:none; }
.rr-pop-cab { position:sticky; top:0; z-index:1; display:flex; justify-content:space-between; align-items:center; gap:8px; margin:0 0 7px; padding:9px 2px 7px; background:var(--card-2); border-bottom:1px solid var(--line); font-size:11px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:var(--tenue); }
.rr-pop-cerrar { padding:2px 8px; border:1px solid var(--line); border-radius:6px; background:transparent; color:var(--dim); font:inherit; font-size:12px; cursor:pointer; }
.rr-pop-items { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap:7px; }
/* Cada mensaje en 9 líneas como mucho (27-oct: eran 4 y no alcanzaba para
   distinguir un plan de otro); el texto entero aparece al pasar el mouse y es
   el que va al editor. */
.rr-item { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:9; overflow:hidden; width:100%; text-align:left; padding:10px 11px; border:1px solid var(--line); border-radius:8px; background:var(--card); color:var(--tx); font:inherit; font-size:13px; line-height:1.45; white-space:pre-line; cursor:pointer; }
.rr-item:hover, .rr-item:focus-visible { border-color:var(--ac); background:var(--ac-tenue); outline:0; }
/* La franja derecha del escritorio ahora es solo de la navegación (.tabs-nav). */
@media (min-width: 1181px) and (hover: hover) {
  body.conv-full .conv-main { margin-right:130px; }
}
/* Celular (4-oct): 🔍 y las categorías en UNA fila deslizable de ~40 px, para
   que el editor no quede fuera de la pantalla. La lista de una categoría sube
   desde abajo. */
@media (max-width: 720px) {
  .rr-barra { flex-direction:row; align-items:center; gap:5px; margin-top:6px; overflow-x:auto; scrollbar-width:none; }
  .rr-barra::-webkit-scrollbar { display:none; }
  .rr-cats { flex:none; overflow:visible; padding-bottom:0; }
  .rr-cat { min-height:36px; }
  .rr-cat { padding:7px 11px; }
  .rr-pop { position:fixed; left:0; right:0; bottom:0; max-height:72vh; border-radius:14px 14px 0 0; padding:0 12px 14px; z-index:90; }
  .rr-pop-items { grid-template-columns:1fr; }
}
.rr-buscador { position:absolute; left:0; right:0; bottom:calc(100% + 8px); z-index:80;
    padding:8px; background:var(--card-2); border:1px solid var(--line-fuerte); border-radius:11px;
    box-shadow:0 14px 36px rgb(0 0 0 / .48); }
.rr-buscador[hidden] { display:none; }
.rr-buscador-cab { display:flex; align-items:center; gap:8px; }
.rr-buscador-barra { flex:1; min-width:0; width:100%; height:38px; margin:0; padding:8px 10px;
    border:1px solid var(--line); border-radius:8px; background:var(--bg); color:var(--tx); font:inherit; }
.rr-buscador-barra:focus { border-color:var(--ac); outline:0; }
.rr-buscador-atajo { flex:none; padding:2px 7px; border:1px solid var(--line-fuerte); border-radius:6px;
    color:var(--tenue); font-size:11px; font-weight:700; }
.rr-resultados { display:flex; flex-direction:column; gap:2px; max-height:min(42vh, 330px); overflow-y:auto; margin-top:7px; }
.rr-resultado { display:block; width:100%; padding:8px 9px; border:0; border-radius:7px; background:transparent;
    color:var(--tx); font:inherit; font-size:12.5px; font-weight:400; line-height:1.35; text-align:left; }
.rr-resultado:hover, .rr-resultado.on, .rr-resultado:focus-visible { background:var(--card); outline:0; }
.rr-resultado-cat { display:block; margin-bottom:2px; color:var(--ac); font-size:10px; font-weight:700;
    letter-spacing:.04em; text-transform:uppercase; }
.rr-sin-resultados { padding:12px 9px; color:var(--dim); font-size:12.5px; text-align:center; }
.rr-admin-lista { display:flex; flex-direction:column; gap:12px; margin-top:14px; }
.rr-admin-cat { padding:13px; border:1px solid var(--line); border-radius:11px; background:var(--card); }
.rr-admin-cat-cab { display:grid; grid-template-columns:58px minmax(180px,1fr) auto auto; gap:8px; align-items:center; }
.rr-admin-cat-cab input { margin:0; }
.rr-admin-visible { display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:var(--dim); white-space:nowrap; cursor:pointer; }
.rr-admin-visible input { width:auto; }
/* Oculta (26-sep): guardada, pero no sale al costado del chat ni en el buscador. */
.rr-admin-cat.rr-admin-oculta { opacity:.55; border-style:dashed; }
.rr-admin-cat.rr-admin-oculta:hover, .rr-admin-cat.rr-admin-oculta:focus-within { opacity:1; }
.rr-admin-ico { text-align:center; font-size:20px; padding-left:5px !important; padding-right:5px !important; }
.rr-admin-items { display:flex; flex-direction:column; gap:7px; margin-top:10px; }
.rr-admin-item { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:7px; align-items:start; }
.rr-admin-item textarea { min-height:58px; margin:0; resize:vertical; }
.rr-admin-borrar { padding:8px 10px; color:var(--bad) !important; border-color:transparent !important; }
.rr-admin-borrar:hover { border-color:var(--bad) !important; }
.rr-admin-cat-pie { display:flex; justify-content:flex-start; margin-top:9px; }
.rr-admin-acciones { position:sticky; bottom:0; z-index:5; display:flex; justify-content:space-between; gap:10px;
    margin-top:14px; padding:10px; border:1px solid var(--line-fuerte); border-radius:11px; background:rgb(25 28 35 / .96); }
/* Plegables de Ajustes y Estado (4-nov): «Técnico», «Datos técnicos», el detalle largo. */
details.plegable > summary, details.estado-tecnico > summary { cursor:pointer; list-style:none; }
details.plegable > summary::-webkit-details-marker, details.estado-tecnico > summary::-webkit-details-marker { display:none; }
details.plegable > summary::before, details.estado-tecnico > summary::before { content:'▸'; display:inline-block; width:1.1em; color:var(--dim); }
details.plegable[open] > summary::before, details.estado-tecnico[open] > summary::before { content:'▾'; }
details.plegable > summary:focus-visible, details.estado-tecnico > summary:focus-visible { outline:2px solid var(--info); outline-offset:2px; border-radius:4px; }
/* «Qué hace el bot»: el rótulo de cada casilla se lee de una, la ayuda va abajo y más tenue. */
.ajuste-que { color:var(--tx); font-size:14px; }
@media (max-width:700px) {
  .rr-admin-cat-cab { grid-template-columns:52px minmax(0,1fr); }
  .rr-admin-cat-cab .rr-admin-visible { grid-column:1 / -1; justify-self:start; }
  .rr-admin-cat-cab .rr-admin-borrar { grid-column:1 / -1; justify-self:end; }
}
.conv-head { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; padding-bottom:8px; border-bottom:1px solid var(--line); margin-bottom:8px; font-size:12.5px; }
.conv-head > div > strong { font-size:14.5px; }
.conv-demo-link { display:inline-flex; align-items:center; margin-top:5px; padding:4px 8px; border:1px solid #315aa0; border-radius:7px; color:#bfdbfe; font-size:11px; font-weight:700; text-decoration:none; }
.conv-demo-link:hover { background:#19365f; color:#fff; }
.conv-head form { display:inline; }
/* "Ver info": lo que llenó en el formulario (5-oct). */
.form-info { width:min(560px, calc(100vw - 32px)); max-height:min(80vh, 720px); margin:auto; padding:0; background:var(--card); color:var(--tx); border:1px solid var(--line-fuerte); border-radius:12px; }
.form-info-cuerpo { padding:18px 20px; }
.form-info::backdrop { background:rgba(0,0,0,.6); }
.form-info-cab { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:4px; }
.form-info-cerrar { background:none; border:0; color:var(--dim); font-size:18px; cursor:pointer; padding:2px 6px; }
.form-info-cerrar:hover { color:var(--tx); }
.form-info dl { margin:12px 0 0; }
.form-info dt { font-size:11.5px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--tenue); margin-top:12px; }
.form-info dd { margin:3px 0 0; white-space:normal; overflow-wrap:anywhere; }
.form-info dd a { color:var(--info); }
.conv-acciones { gap:6px; flex-shrink:0; }
.conv-acciones button { padding:4px 8px; font-size:11px; font-weight:500; border-radius:6px; }
/* Eliminar no se puede deshacer, así que deja de verse como los demás: queda
   tenue y sin borde hasta que pasás por encima. En rojo fijo competía por la
   atención con Archivar, que es inofensivo. (Hasta el 4-nov estaba también
   «Resetear», que hacía lo mismo: quedó uno solo.) */
.conv-acciones button.bad { color:var(--tenue); border-color:transparent; }
.conv-acciones button.bad:hover, .conv-acciones button.bad:focus-visible { color:var(--bad); border-color:var(--bad); }
.conv-acciones-sep { width:1px; align-self:stretch; margin:2px 3px; background:var(--line); flex-shrink:0; }
/* "Te hablo el martes" (11-oct): la pausa de los avisos automáticos. */
.conv-retomar { color:var(--warn); }
.conv-head form.conv-retomar-form { display:inline-flex; gap:4px; align-items:center; }
.conv-retomar-form input[type=date] { background:var(--bg); color:var(--tx); border:1px solid var(--line); border-radius:6px; padding:3px 5px; font:inherit; font-size:11px; color-scheme:dark; }
.conv-pago-form select, .conv-pago-form input[type=number] { background:var(--bg); color:var(--tx); border:1px solid var(--line); border-radius:6px; font:inherit; }
/* En pantalla grande las acciones están siempre a la vista; el botón "⋯" solo
   existe para plegarlas en el celular, donde ocupaban 90px de alto y le comían
   el espacio al chat. Antes esto era un <details>, que en desktop se tragaba
   los botones: el navegador oculta su contenido con un mecanismo interno que
   NO se ve mirando el `display` del hijo. Un toggle explícito es predecible. */
.conv-acciones-toggle { display:none; }
/* Desplegables de la barra del chat (Pablo, 3-nov: «esto es un quilombo»): Pago,
   Plantillas y Más. En pantalla grande abren flotando debajo del botón; en el
   celular, dentro del menú "⋯", se despliegan en el lugar. */
.conv-menu { position:relative; display:inline-block; }
.conv-menu > summary { list-style:none; cursor:pointer; padding:4px 8px; font-size:11px; border:1px solid var(--line); border-radius:6px; color:var(--dim); white-space:nowrap; user-select:none; }
.conv-menu > summary::-webkit-details-marker { display:none; }
.conv-menu > summary:hover, .conv-menu[open] > summary { color:var(--tx); border-color:var(--line-fuerte); }
.conv-menu--pago > summary { border-color:var(--ac); color:var(--ac); }
.conv-menu-panel { position:absolute; right:0; top:calc(100% + 4px); z-index:30; display:flex; flex-direction:column; align-items:stretch; gap:6px;
    min-width:220px; padding:8px; background:var(--card); border:1px solid var(--line-fuerte); border-radius:10px; box-shadow:0 10px 26px rgba(0,0,0,.5); }
.conv-menu-panel > form, .conv-head .conv-menu-panel > form { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
.conv-menu-panel > form > button { flex:1 1 auto; text-align:left; }
.conv-menu-panel .conv-acciones-sep { width:auto; height:1px; margin:2px 0; }
.conv-acciones-wrap > .conv-acciones { display:flex; }
.tel-copiar { background:transparent; border:0; border-bottom:1px dashed var(--line); border-radius:0; color:var(--dim); font:inherit; font-weight:400; padding:0 1px; cursor:pointer; }
.tel-copiar:hover { color:var(--ac); border-bottom-color:var(--ac); }
.tel-copiar.copiado { color:var(--ac); border-bottom-color:transparent; }
.conv-nada { display:flex; align-items:center; justify-content:center; height:100%; color:var(--dim); font-size:14px; text-align:center; }
.conv-volver { display:none; }

/* Sin lugar para tres listas al lado: se apilan en una sola columna que
   scrollea, pero el chat sigue a la derecha. Nunca se va abajo del todo. */
/* Sin lugar para cuatro al lado, se acomodan en dos filas de dos. */
@media (max-width: 1650px) {
    .conv-split { grid-template-columns: minmax(0,304px) minmax(0,1fr); }
}

@media (max-width: 1150px) {
    .conv-split { grid-template-columns: minmax(0,256px) minmax(0,1fr); }
}

/* Sin hover no hay forma de descubrir el lápiz: en touch va siempre visible. */
@media (hover: none) {
    .burb-editar { opacity:.75; }
}
@media (max-width: 900px) {
    /* Una columna: o las listas, o el chat — como WhatsApp en el celular.
       Solo se ve uno de los dos por vez (el otro queda display:none más
       abajo), así que los dos comparten la MISMA fila en vez de una fila
       "auto" para la lista y otra 1fr para el chat: con "auto" la lista
       se achicaba al alto de la barra de búsqueda/chips y #listaItems (que
       adentro es flex:1) quedaba con 0px reales, aunque el HTML de los
       chats sí estuviera — se veían los filtros y nada más abajo. */
    .conv-split { grid-template-columns:1fr; grid-template-rows: minmax(0,1fr); }
    .conv-split > .conv-list, .conv-split > .conv-main { grid-row: 1; grid-column: 1; }
    /* En horizontal los títulos de bloque no funcionan: quedan como columnas de
       texto vertical entre los botones. Se ocultan y su lugar lo toma un
       separador fino, que agrupa igual sin ocupar ancho. Los botones pasan a
       ser fichas con borde: la barra lateral que marca el activo en desktop no
       se lee en una fila. */
    .conv-split.has-sel .conv-list { display:none; }
    .conv-split:not(.has-sel) .conv-main { display:none; }
    .conv-volver { display:inline-block; margin-bottom:8px; }
}

/* ── Mobile: el panel se usa desde el celular, así que todo tiene que entrar ── */
@media (max-width: 720px) {
    .wrap { padding: 14px 12px 60px; }
    .tabs { overflow-x: auto; flex-wrap: nowrap; scrollbar-width: none; padding-bottom: 2px; }
    .tabs::-webkit-scrollbar { display: none; }
    .tabs a { white-space: nowrap; padding: 8px 12px; }
    .card { padding: 14px; border-radius: 10px; }
    .chat { max-height: 52vh; }
    .burb { max-width: 90%; }
    /* Tabla de conversaciones: se apila en fichas, nada de scroll horizontal. */
    table, tbody, tr, td { display: block; width: 100%; }
    thead { display: none; }
    tr { border: 1px solid var(--line); border-radius: 10px; padding: 10px; margin-bottom: 10px; }
    td { border: 0; padding: 3px 0; }
    td:first-child { font-size: 16px; font-weight: 700; }
    /* 16px evita que iOS haga zoom al enfocar un campo. */
    input[type=text], input[type=password], input[type=number], textarea, select { min-height: 42px; font-size: 16px; }
    /* 42 px solo en los botones de acción (4-nov): enviar, adjuntar y grabar, los
       del encabezado del chat y los de las pestañas (todos van en .card). Antes la
       regla era para TODO button y agrandaba también los chips de filtro (la fila
       ocupaba 3-4 renglones), la estrella de favorito, el «Editar» de las
       burbujas, el teléfono copiable y la × de las miniaturas por enviar. */
    #responder .fila > button, .adjuntando > button, .conv-acciones button, .card button,
    .rr-admin-acciones button, .sug-acciones button, .burb-edit-acciones button { min-height: 42px; font-size: 16px; }
    /* Los chips: área de toque con padding, sin el alto de un botón de acción.
       Así la fila entra en dos renglones como mucho. */
    .conv-chip, .conv-accion-copiar { height: auto; min-height: 34px; padding: 0 10px; font-size: 12px; }
    .conv-favorito { width: 34px; height: 34px; }
    .rr-pop-cerrar, .sug-plegar { min-height: 34px; padding: 4px 12px; }
    .fila > form { flex: 1 1 auto; }
    .fila > form button { width: 100%; }
    /* flex-shrink:0 sin ancho hace que la fila de botones (Apagar/Crear boceto/
       Archivar/Eliminar) nunca doble línea: se estira más allá de la
       pantalla y empuja TODA la página a scroll horizontal. Al celular esto se
       ve apenas se abre cualquier chat. */
    .conv-acciones { flex-shrink: 1; width: 100%; }

    /* El chat es lo único que importa en el celular. Medido: la cabecera con
       las 5 acciones ocupaba 173px y el bloque de responder 215px, así que al
       chat le quedaban 12px de alto para 2958px de mensajes: ilegible. Acá las
       acciones se pliegan detrás de "⋯" y el responder va en una sola fila. */
    .conv-acciones-wrap { position: relative; flex-shrink: 0; }
    .conv-acciones-toggle {
        display: block; cursor: pointer; background: transparent;
        padding: 2px 12px; min-height: 34px; border: 1px solid var(--line); border-radius: 8px;
        color: var(--dim); font-size: 18px; line-height: 1; font-weight: 700;
    }
    .conv-acciones-wrap.abierto .conv-acciones-toggle { border-color: var(--ac); color: var(--ac); }
    .conv-acciones-wrap > .conv-acciones { display: none; }
    .conv-acciones-wrap.abierto > .conv-acciones {
        display: flex;
        position: absolute; right: 0; top: calc(100% + 6px); z-index: 20;
        width: max-content; max-width: min(78vw, calc(100vw - 24px)); flex-direction: column; align-items: stretch;
        background: var(--card); border: 1px solid var(--line); border-radius: 10px;
        padding: 8px; box-shadow: 0 10px 26px rgba(0,0,0,.5);
        /* Con todas las acciones no entra en la pantalla y la página no
           scrollea: lo de abajo de todo (Eliminar) quedaba fuera de alcance
           (Pablo, 9-oct). Scrollea el menú; el alto exacto lo pone el JS al abrirlo. */
        max-height: 70vh; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
        flex-wrap: nowrap;   /* .fila envuelve: con alto máximo armaba una segunda columna en vez de scrollear */
    }
    .conv-acciones-wrap.abierto > .conv-acciones > * { flex-shrink: 0; }
    /* Con el "⋯" en la mitad izquierda de la pantalla (así queda en el celular,
       debajo de la ficha), el menú abre hacia la derecha: alineado a la derecha
       del botón se salía de la pantalla y se cortaban los textos (Pablo, 27-sep). */
    .conv-acciones-wrap.hacia-derecha.abierto > .conv-acciones { right: auto; left: 0; }
    .conv-acciones-wrap > .conv-acciones button { width: 100%; }
    /* Dentro del "⋯" del celular los desplegables se abren en el lugar, no flotando. */
    .conv-menu { display:block; }
    .conv-menu > summary { min-height: 42px; display:flex; align-items:center; font-size: 15px; padding: 8px 12px; }
    .conv-menu-panel { position: static; box-shadow: none; min-width: 0; margin-top: 6px; }
    /* La pausa de avisos en el menú: la fecha arriba, los botones abajo. */
    .conv-head form.conv-retomar-form { display: flex; flex-wrap: wrap; }
    .conv-retomar-form input[type=date] { flex: 1 1 100%; min-height: 42px; font-size: 16px; }
    .conv-retomar-form button { flex: 1 1 0; }

    .conv-head { align-items: center; gap: 8px; padding-bottom: 7px; margin-bottom: 7px; }
    .conv-head .meta { display: block; font-size: 11px; }
    .conv-main { padding: 10px 12px; }
    .conv-volver { margin-bottom: 5px; font-size: 13px; }

    /* Que el chat nunca quede aplastado: si algo de arriba o de abajo crece,
       el que cede es ese bloque, no el chat. */
    .conv-main .chat { flex: 1 1 auto; min-height: 28vh; }
    #responder { margin-top: 8px; }
    #responder .fila { flex-wrap: nowrap; gap: 7px; }
    #respTexto { flex: 1 1 auto; min-width: 0; min-height: 42px; }
    #respAdjuntar, #respGrabar { flex: 0 0 auto; padding: 0 11px; }
    #respEnviar { flex: 0 0 auto; padding: 0 15px; }
    #respEstado { margin-top: 4px; font-size: 11px; }
    .grabando { margin-top: 7px; padding: 7px 10px; gap: 8px; }
    .grabando button { min-height: 36px; padding: 6px 11px; font-size: 12.5px; }

    /* 13-nov (Pablo: «el chat está horrible en el celular»): el chat a lo ancho de
       la pantalla. Las listas y el chat dejan de ser tarjetas con borde y aire
       (comían ~30 px de ancho), y con un chat abierto se esconde la fila de
       pestañas del panel: «← Todas las conversaciones» vuelve y ahí reaparece. */
    body.conv-full .wrap { padding-left: 4px; padding-right: 4px; }
    body.conv-full .conv-main, body.conv-full .conv-list { border: 0; border-radius: 0; }
    body.conv-full .conv-main { padding: 6px 8px 4px; }
    body.conv-full:has(.conv-split.has-sel) .tabs-nav { display: none; }
    .conv-volver { margin-bottom: 4px; }
    .conv-head { margin-bottom: 6px; }
    .burb { max-width: 86%; }
    /* El cuadro de escribir quedaba de 146 px: los tres botones se llevaban el resto.
       Botones angostos, sin la manija de arrastrar (en el celular crece solo) y
       un placeholder que entra en un renglón. */
    .resp-resize { display: none; }
    #responder { margin-top: 6px; }
    #responder .fila { gap: 5px; align-items: flex-end; }
    #respTexto { min-height: 44px; padding: 10px 11px; border-radius: 20px; }
    #respTexto::placeholder { font-size: 15px; }
    #respAdjuntar, #respGrabar { width: 40px; min-width: 40px; padding: 0; min-height: 44px; border-radius: 50%; }
    #respEnviar { min-height: 44px; padding: 0 14px; border-radius: 22px; }
}
/* Embebido en el admin: sin aire de más arriba. */
body.embed .wrap { padding-top: 10px; }
/* Embebidos, el alto del body TIENE que salir del contenido y no de la ventana:
   con min-height:100vh el body mide lo que mide el iframe, el iframe mide lo que
   reporta el body, y cada vuelta sumaba unos píxeles hasta el infinito. */
body.embed { min-height: 0; }
.rapidas { margin-top:10px; padding:10px; border:1px solid var(--line); border-radius:10px; background:#101b2e; }
.rapidas summary { cursor:pointer; font-weight:700; }
.rapidas p { margin:8px 0; font-size:.84rem; color:#a9b6cc; }
.rapidas details { margin:7px 0; border:1px solid var(--line); border-radius:8px; padding:7px; }
.rapidas details summary { font-size:.88rem; }
.rapidas button { display:block; width:100%; margin:5px 0; padding:8px 10px; border:1px solid var(--line); border-radius:7px; background:#1a2940; color:#e6edf7; text-align:left; font:inherit; font-size:.82rem; cursor:pointer; }
.rapidas button:hover { border-color:var(--ac); }
</style>
</head>
<?php $pantallaCompleta = $tab === 'conversaciones'; ?>
<body class="<?= $embed ? 'embed ' : '' ?><?= $pantallaCompleta ? 'conv-full' : '' ?>">
<script>
/* La cita de un mensaje respondido (Pablo, 24-sep: "no puedo ver una
 * respuesta a un comentario"). La usa el chat, por eso vive
 * acá arriba y no adentro del script de una pestaña. El server ya la resolvió
 * (wabot_transcript_citas): cita_q es quién escribió el citado, cita_t qué
 * decía. Con `chat`, tocarla lleva al mensaje citado y lo resalta. */
function burbujaCita(t, chat) {
    const q = document.createElement('div');
    q.className = 'burb-cita';
    const autor = document.createElement('b');
    if (!t.cita_q) {
        q.classList.add('sin-origen');
        autor.textContent = 'Respondió a un mensaje anterior';
        q.appendChild(autor);
        return q;
    }
    autor.textContent = t.cita_q === 'cliente' ? 'Cliente' : (t.cita_q === 'humano' ? 'Vos' : 'Bot');
    q.appendChild(autor);
    q.appendChild(document.createTextNode(t.cita_t || '[sin texto]'));
    if (chat && typeof t.cita === 'string') {
        q.title = 'Ir al mensaje citado';
        q.addEventListener('click', ev => {
            ev.stopPropagation();
            const destino = Array.from(chat.querySelectorAll('.burb[data-id]')).find(b => b.dataset.id === t.cita);
            if (!destino) return;
            destino.scrollIntoView({ behavior: 'smooth', block: 'center' });
            destino.classList.add('resaltada');
            setTimeout(() => destino.classList.remove('resaltada'), 1400);
        });
    }
    return q;
}
</script>
<div class="wrap <?= $pantallaCompleta ? 'wrap--wide' : '' ?>">

<?php if (!$logueado): ?>
    <h1>Bot WhatsApp — <span>Gokywebs</span></h1>
    <p class="sub">Panel interno</p>
    <div class="card" style="max-width:360px">
        <?php if (!empty($errorLogin)) echo '<p style="color:var(--bad);margin-bottom:8px">' . $e($errorLogin) . '</p>'; ?>
        <form method="post">
            <label>Clave</label>
            <input type="password" name="clave" autofocus>
            <div style="margin-top:12px"><button>Entrar</button></div>
        </form>
    </div>
<?php else: ?>

    <?php if (!$embed): ?>
        <h1>Bot WhatsApp — <span>Gokywebs</span> <span class="pill <?= !empty($cfg['activo']) ? 'on' : 'off' ?>"><?= !empty($cfg['activo']) ? 'ACTIVO' : 'APAGADO' ?></span></h1>
        <p class="sub">Motor propio sobre la Cloud API · <a href="admin.php?salir=1">salir</a></p>
    <?php endif; ?>

    <?php /* Botones a lo largo, no un desplegable (Pablo, 13-sep): las
     * pestañas se ven todas de un vistazo. En el celular la fila scrollea. */ ?>
    <nav class="tabs tabs-nav" aria-label="Secciones del bot">
        <?php foreach ($NAV_TABS as $k => $v):
            // Clientes (2-nov) es una vista de Conversaciones; esta página queda para asignar los pagos de MP sin dueño.
            if ($k === 'clientes' && $tab !== 'clientes') continue; ?>
            <a href="admin.php?tab=<?= $k ?>" class="<?= $tab === $k ? 'on' : '' ?>"<?= $tab === $k ? ' aria-current="page"' : '' ?>><?= $v ?></a>
        <?php endforeach; ?>
    </nav>

    <?php if (isset($_GET['ok'])) echo '<p class="ok">Guardado.</p>'; ?>
    <?php if (isset($_GET['boceto_ok'])) echo '<p class="ok">Boceto creado: ya aparece en la pestaña Bocetos.</p>'; ?>
    <?php if (isset($_GET['reenvio_ok'])) echo '<p class="ok">Listo: el cliente ya recibió el link de la demo.</p>'; ?>
    <?php if (isset($_GET['reenvio_ventana'])) echo '<p class="ok" style="color:var(--warn)">Pasaron más de 24 h desde su último mensaje, así que WhatsApp no deja mandarlo. Hay que esperar a que escriba, o mandárselo desde tu WhatsApp.</p>'; ?>
    <?php if (isset($_GET['reenvio_error'])) echo '<p class="ok" style="color:var(--bad)">WhatsApp rechazó el envío. Revisá el log en wabot/data/log/.</p>'; ?>
    <?php if (isset($_GET['reenvio_sin_slug'])) echo '<p class="ok" style="color:var(--bad)">Esta conversación no tiene guardado el link de la demo. Presentala de nuevo desde Bocetos.</p>'; ?>
    <?php if (isset($_GET['boceto_error'])) echo '<p class="ok" style="color:var(--bad)">No se pudo crear el boceto: Firestore rechazó el alta. Quedó guardado igual en Estado → "Prediseños que no llegaron a Bocetos". Revisá el log en wabot/data/log/.</p>'; ?>
    <?php if (isset($_GET['template_72_ok'])) echo '<p class="ok">Template de 72 h enviado correctamente.</p>'; ?>
    <?php if (isset($_GET['template_72_ya'])) echo '<p class="ok" style="color:var(--warn)">Ese template ya fue enviado en esta conversación.</p>'; ?>
    <?php if (isset($_GET['template_72_sin_demo'])) echo '<p class="ok" style="color:var(--bad)">Primero tenés que presentar la demo.</p>'; ?>
    <?php if (isset($_GET['template_72_canal'])) echo '<p class="ok" style="color:var(--bad)">Este template es de WhatsApp y no se puede enviar por Instagram.</p>'; ?>
    <?php if (isset($_GET['template_72_error'])) echo '<p class="ok" style="color:var(--bad)">Meta rechazó el template o no está activo en Ajustes.</p>'; ?>
    <?php if (isset($_GET['template_72_ocupado'])) echo '<p class="ok" style="color:var(--warn)">Este chat se está procesando. Revisá si la plantilla salió antes de volver a enviarla.</p>'; ?>
    <?php /* El pago (1-nov, pagos.php). */ ?>
    <?php if (isset($_GET['pago_ok'])) echo '<p class="ok">Pago confirmado: ya figura como cliente en el admin y el bot le pide lo que falta para la web.</p>'; ?>
    <?php if (isset($_GET['pago_ok_sin_admin'])) echo '<p class="ok" style="color:var(--warn)">Pago confirmado en el chat, pero no se pudo escribir en el admin (Firestore): pasalo a Cliente a mano. Quedó en el log.</p>'; ?>
    <?php if (isset($_GET['pago_ya'])) echo '<p class="ok" style="color:var(--warn)">Este chat ya tiene el pago confirmado.</p>'; ?>
    <?php if (isset($_GET['pago_monto'])) echo '<p class="ok" style="color:var(--bad)">Falta el monto que pagó.</p>'; ?>
    <?php if (isset($_GET['pago_error'])) echo '<p class="ok" style="color:var(--bad)">No se pudo confirmar el pago. Revisá el log en wabot/data/log/.</p>'; ?>
    <?php if (isset($_GET['pago_ocupado'])) echo '<p class="ok" style="color:var(--warn)">Este chat se está procesando. Probá de nuevo en unos segundos.</p>'; ?>
    <?php if (isset($_GET['pago_asignado'])) echo '<p class="ok">Pago asignado y confirmado: el cliente ya figura en el admin.</p>'; ?>
    <?php if (isset($_GET['onboarding_ok'])) echo '<p class="ok">Listo: el bot le volvió a pedir lo que falta para la web.</p>'; ?>
    <?php if (isset($_GET['onboarding_ventana'])) echo '<p class="ok" style="color:var(--warn)">El bot sigue él, pero la ventana de 24 h de WhatsApp está cerrada: le pregunta apenas el cliente escriba.</p>'; ?>
    <?php if (isset($_GET['onboarding_error'])) echo '<p class="ok" style="color:var(--bad)">No se pudo mandar la pregunta. Revisá el log en wabot/data/log/.</p>'; ?>
    <?php if (isset($_GET['onboarding_ocupado'])) echo '<p class="ok" style="color:var(--warn)">Este chat se está procesando. Probá de nuevo en unos segundos.</p>'; ?>
    <?php foreach (['pago_asignar_sin_chat' => 'No hay ningún chat con ese número.', 'pago_asignar_ambiguo' => 'Hay más de un chat con ese número: abrí el chat y confirmá el pago desde ahí.',
                    'pago_asignar_ya_confirmado' => 'Ese chat ya tiene un pago confirmado.', 'pago_asignar_no_existe' => 'Ese pago ya no está en la lista.', 'pago_asignar_ya_asignado' => 'Ese pago ya se confirmó o se ignoró (la lista estaba vieja).', 'pago_ignorar_error' => 'No se pudo sacar el pago de la lista (ya no estaba o se estaba procesando): recargá y probá de nuevo.',
                    'pago_asignar_ocupado' => 'Ese chat se está procesando: probá de nuevo en unos segundos.', 'pago_asignar_error' => 'No se pudo asignar el pago. Revisá el log.',
                    'pago_cliente_sin_cliente' => 'Elegí de qué cliente es.', 'pago_asignar_sin_destino' => 'Elegí de quién es el pago.', 'pago_cliente_ok' => 'Listo: quedó como pago de ese cliente (y lo que entre de ese mail, también).'] as $k => $txt) {
              // El de éxito (pago_cliente_ok) salía en rojo como los errores (4-nov).
              if (isset($_GET[$k])) echo '<p class="ok"' . ($k === 'pago_cliente_ok' ? '' : ' style="color:var(--bad)"') . '>' . $e($txt) . '</p>'; } ?>
    <?php if (isset($_GET['template_saludo_ok'])) echo '<p class="ok">Plantilla «saludo» enviada.</p>'; ?>
    <?php if (isset($_GET['template_saludo_canal'])) echo '<p class="ok" style="color:var(--bad)">Esta plantilla es de WhatsApp y no se puede enviar por Instagram.</p>'; ?>
    <?php if (isset($_GET['template_saludo_error'])) echo '<p class="ok" style="color:var(--bad)">Meta rechazó la plantilla «saludo» o no está activa en Ajustes.</p>'; ?>
    <?php if (isset($_GET['template_saludo_ocupado'])) echo '<p class="ok" style="color:var(--warn)">Este chat se está procesando. Revisá si la plantilla salió antes de volver a enviarla.</p>'; ?>
    <?php if (isset($_GET['template_interesado_ok'])) echo '<p class="ok">Plantilla de seguimiento para interesado enviada.</p>'; ?>
    <?php if (isset($_GET['template_interesado_ya'])) echo '<p class="ok" style="color:var(--warn)">La plantilla para interesado ya se envió en este chat.</p>'; ?>
    <?php if (isset($_GET['template_interesado_no_interesado'])) echo '<p class="ok" style="color:var(--warn)">Marcá el chat como favorito antes de enviar esta plantilla.</p>'; ?>
    <?php if (isset($_GET['template_interesado_canal'])) echo '<p class="ok" style="color:var(--bad)">Esta plantilla es de WhatsApp y no se puede enviar por Instagram.</p>'; ?>
    <?php if (isset($_GET['template_interesado_error'])) echo '<p class="ok" style="color:var(--bad)">Meta rechazó la plantilla o no está activa en Ajustes.</p>'; ?>
    <?php if (isset($_GET['template_interesado_ocupado'])) echo '<p class="ok" style="color:var(--warn)">Este chat se está procesando. Revisá si la plantilla salió antes de volver a enviarla.</p>'; ?>

    <?php if ($tab === 'estado'): ?>
        <?php /* Un solo lugar para cada cosa (4-nov): el interruptor del bot vive en
               Ajustes; acá solo se ve cómo está. La acción toggle_activo sigue en el
               PHP por si queda algún form viejo abierto. */ ?>
        <div class="card">
            <div class="fila" style="justify-content:space-between;gap:10px">
                <div>
                    <strong>Bot <span class="pill <?= !empty($cfg['activo']) ? 'on' : 'off' ?>"><?= !empty($cfg['activo']) ? 'activo' : 'apagado' ?></span></strong>
                    <p class="meta">Apagado: registra los mensajes pero no contesta nada.</p>
                </div>
                <a href="admin.php?tab=ajustes" class="meta" style="color:var(--ac)">cambiar en Ajustes →</a>
            </div>
        </div>
        <?php
        /* Avisos a Pablo (1-nov): el principal es el WhatsApp a su número; el
         * push de Firebase quedó de respaldo. Ver push.php. */
        $avisoEstado   = wabot_aviso_estado();
        $avisoTel      = wabot_aviso_tel($cfg);
        $avisoActivo   = wabot_aviso_whatsapp_activo($cfg);
        $avisoHasta    = wabot_aviso_ventana_hasta();
        $avisoPlantilla = wabot_plantilla_config('aviso_pablo', $cfg);
        $estiloCampo   = 'width:auto;background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:9px 11px;font:inherit';
        ?>
        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
                <div>
                    <strong>Avisos por WhatsApp <?= $avisoActivo ? 'activos' : 'apagados' ?></strong>
                    <p class="meta">El bot te escribe a tu WhatsApp (<?= $avisoTel !== '' ? htmlspecialchars(wabot_formatear_tel($avisoTel)) : 'sin número' ?>) solo cuando te escribe alguien con la demo entregada: <code>Tenés un mensaje de …</code>. Si esa misma persona sigue escribiendo no te vuelve a avisar; vuelve a sonar cuando escribe otra demo entregada. Los chats normales y los de demo por presentar no avisan.</p>
                    <p class="meta"><strong>Resumen de pendientes (9-nov):</strong> a la hora elegida te manda la lista de los chats que te tocan y siguen sin respuesta, los hayas abierto o no (el mismo SL de la lista): los de los últimos 3 días uno por renglón, los urgentes primero, y los más viejos como número. Si no hay ninguno reciente, no manda nada. Fuera de tu ventana de 24 h con el bot sale con la plantilla.</p>
                </div>
                <form method="post" class="fila" style="gap:8px;flex-wrap:wrap;align-items:center">
                    <input type="hidden" name="accion" value="aviso_guardar">
                    <label class="meta" style="margin:0"><input type="checkbox" name="aviso_whatsapp_activo" value="1" <?= !empty($cfg['aviso_whatsapp_activo']) ? 'checked' : '' ?> style="width:auto"> Activo</label>
                    <input type="text" name="aviso_whatsapp_tel" value="<?= htmlspecialchars($avisoTel) ?>" placeholder="549…" inputmode="numeric" style="<?= $estiloCampo ?>;width:17ch">
                    <label class="meta" style="margin:0"><input type="checkbox" name="aviso_pendientes_activo" value="1" <?= !empty($cfg['aviso_pendientes_activo']) ? 'checked' : '' ?> style="width:auto"> Resumen de pendientes a las</label>
                    <input type="number" name="aviso_pendientes_hora" value="<?= (int)wabot_aviso_pendientes_hora($cfg) ?>" min="0" max="23" style="<?= $estiloCampo ?>;width:7ch" title="Hora de Argentina, 0 a 23"> <span class="meta">h</span>
                    <button class="sec">Guardar</button>
                    <button type="button" class="sec" id="pushProbar">Probar</button>
                </form>
            </div>
            <div class="fila" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
                <input type="text" id="avisoTextoPrueba" maxlength="1000" placeholder="Mensaje de prueba a tu WhatsApp" style="<?= $estiloCampo ?>;flex:1;min-width:220px">
                <button type="button" class="sec" id="avisoTextoEnviar">Enviar a mi WhatsApp</button>
                <span class="meta" id="avisoTextoEstado"></span>
            </div>
            <p class="meta">
            <?php if ($avisoHasta > time()): ?>
                Ventana de 24 h abierta hasta las <?= date('H:i', $avisoHasta) ?> (le escribiste al bot a las <?= date('H:i', (int)($avisoEstado['entrante_ts'] ?? 0)) ?>): los avisos salen como texto.
            <?php else: ?>
                Ventana de 24 h cerrada: Meta solo deja mandarte texto libre durante las 24 h siguientes a un mensaje tuyo. Mandale cualquier cosa al bot desde ese celular y se abre.
            <?php endif; ?>
            <?php if ($avisoPlantilla): ?>
                Fuera de la ventana sale la plantilla <code><?= htmlspecialchars($avisoPlantilla['nombre']) ?></code>.
            <?php else: ?>
                Fuera de la ventana haría falta la plantilla <code>aviso_pablo_mensaje</code> aprobada en Meta y con <code>activa:true</code> en textos.php; hasta entonces, fuera de la ventana solo sale el push.
            <?php endif; ?>
            </p>
            <?php if (!empty($avisoEstado['ultimo_aviso_ts'])): ?>
                <p class="meta">Último aviso: <?= date('d/m H:i', (int)$avisoEstado['ultimo_aviso_ts']) ?>, por <?= htmlspecialchars((string)($avisoEstado['ultimo_aviso_via'] ?? '')) ?><?= !empty($avisoEstado['ultimo_aviso_ok']) ? ' ✓' : ' ✗ no salió' ?>.</p>
            <?php endif; ?>
            <?php $pendEstado = is_file(wabot_aviso_pendientes_archivo()) ? json_decode((string)@file_get_contents(wabot_aviso_pendientes_archivo()), true) : null;
            if (is_array($pendEstado) && !empty($pendEstado['ts'])): ?>
                <p class="meta">Último resumen de pendientes: <?= date('d/m H:i', (int)$pendEstado['ts']) ?> (<?= (int)($pendEstado['recientes'] ?? 0) ?> de los últimos 3 días, <?= (int)($pendEstado['viejas'] ?? 0) ?> más viejos).</p>
            <?php endif; ?>
        </div>
        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
                <div>
                    <strong>Notificaciones push (respaldo)</strong>
                    <p class="meta">Las del navegador. Instalá el panel en el celular (menú de Chrome → «Agregar a la pantalla principal») para que Android no las apague.</p>
                </div>
                <div class="fila" style="gap:.5rem">
                    <button type="button" class="sec" id="pushActivar">Activar acá</button>
                </div>
            </div>
            <?php if (!wabot_push_configurado()): ?>
                <p class="meta" style="color:#b45309">Falta subir <code>config/service-account.json</code> al server.</p>
            <?php elseif (wabot_push_vapid() === ''): ?>
                <p class="meta" style="color:#b45309">Falta <code>WABOT_FCM_VAPID</code> en <code>config/wabot-config.php</code>: Firebase → Configuración del proyecto → Cloud Messaging → Certificados push web.</p>
            <?php else: ?>
                <?php
                // Qué dispositivos hay, para ver de una si el celular sigue registrado.
                $dispositivos = [];
                foreach (wabot_push_tokens() as $meta) {
                    $ag = (string)($meta['agente'] ?? '');
                    $que = stripos($ag, 'iPhone') !== false ? 'iPhone' : (stripos($ag, 'Android') !== false ? 'Android' : (stripos($ag, 'Windows') !== false ? 'PC con Windows' : (stripos($ag, 'Macintosh') !== false ? 'Mac' : 'otro')));
                    $dispositivos[] = $que . ' (' . date('d/m', (int)($meta['ts'] ?? 0)) . ')';
                }
                ?>
                <p class="meta"><?= $dispositivos ? count($dispositivos) . ' dispositivo(s): ' . htmlspecialchars(implode(', ', $dispositivos)) : 'Ningún dispositivo registrado.' ?> Se registra solo al abrir el panel; si no aparece el celular, tocá «Activar acá» desde él.</p>
            <?php endif; ?>
            <p class="meta" id="pushEstado"></p>
        </div>
        <?php /* La descarga de chats en .txt estaba en tres lugares (dos tarjetas acá y el
               panel Fecha de la lista): queda la de la lista, que es la que se usa (4-nov).
               export_chats e imprimir_chats siguen andando por si hay links guardados. */ ?>
        <p class="meta" style="margin:-4px 2px 16px">Los chats en .txt se bajan desde <a href="admin.php?tab=conversaciones">Conversaciones</a>: botón <strong>Fecha</strong> arriba de la lista → «Descargar chats» (un día o un rango, los que arrancaron o los que tuvieron mensajes en esas fechas).</p>
        <?php
        /* Versión, webhook y credenciales (4-nov): se miran muy de vez en cuando, así
         * que van plegados. Si falta algo importante (token, número, app secret) se
         * abren solos y el título lo avisa, para que la alerta no quede escondida. */
        $secretos = count(wabot_app_secrets());
        $tecnicoAlerta = WABOT_META_TOKEN === 'COMPLETAR' || WABOT_PHONE_NUMBER_ID === 'COMPLETAR'
            || $secretos === 0 || ($secretos === 1 && wabot_ig_activo());
        ?>
        <details class="card estado-tecnico"<?= $tecnicoAlerta ? ' open' : '' ?>>
            <summary><strong>Datos técnicos</strong> <span class="meta">— versión del código, webhook de Meta y credenciales<?= $tecnicoAlerta ? ' · <span style="color:var(--bad)">⚠ hay algo para revisar</span>' : '' ?></span></summary>
            <h3 style="margin:14px 0 0">Qué código está corriendo</h3>
            <label>Sello de versión</label>
            <code><?= $e(wabot_version()) ?></code>
            <p class="meta" style="margin-top:6px">
                Es un hash del contenido del motor. Cambia solo cada vez que se publica algo.
                Para saber si el servidor tiene lo último, comparalo con el de tu máquina:
                <code>php -r "require 'wabot/lib.php'; echo wabot_version();"</code>
                — si los dos números coinciden, producción está al día.
            </p>
            <p class="meta">También queda anotado en cada línea del log, así que se puede saber
            qué código atendió una conversación puntual sin tener que acordarse de qué se subió ese día.</p>
            <h3 style="margin:18px 0 0;padding-top:14px;border-top:1px solid var(--line)">Datos para configurar el webhook en Meta</h3>
            <label>Callback URL</label>
            <code>https://gokywebs.com/wabot/webhook.php</code>
            <label>Verify token</label>
            <code><?= $e(WABOT_VERIFY_TOKEN) ?></code>
            <label>Campos del webhook a suscribir</label>
            <code>messages</code> y <code>smb_message_echoes</code> en WhatsApp (el segundo hace que el bot se calle cuando contestás vos desde la app) · <code>messages</code> en Instagram
            <label>Estado de credenciales</label>
            <p class="meta">
                Token de Meta: <?= WABOT_META_TOKEN === 'COMPLETAR' ? '<span style="color:var(--bad)">falta</span>' : '<span style="color:var(--ac)">cargado</span>' ?> ·
                Phone Number ID: <?= WABOT_PHONE_NUMBER_ID === 'COMPLETAR' ? '<span style="color:var(--bad)">falta</span>' : '<span style="color:var(--ac)">cargado</span>' ?> ·
                Gemini: <?= WABOT_GEMINI_KEY === 'COMPLETAR' ? '<span style="color:var(--bad)">falta</span>' : '<span style="color:var(--ac)">cargado</span>' ?> ·
                OpenAI: <?= wabot_openai_key() === '' ? '<span style="color:var(--dim)">sin key</span>' : '<span style="color:var(--ac)">cargada</span>' ?> ·
                Instagram: <?= wabot_ig_activo() ? '<span style="color:var(--ac)">cargado</span>' : '<span style="color:var(--dim)">apagado</span>' ?>
            </p>
            <?php if ($secretos === 0): ?>
                <p class="meta" style="color:var(--bad);margin-top:8px">
                    <strong>App secret: sin validar firma.</strong> Con la app publicada, cualquiera que
                    conozca esta URL puede mandarle mensajes inventados al bot y hacerle escribir a
                    números arbitrarios desde tu número. Cargá <code>WABOT_APP_SECRET</code>.
                </p>
            <?php elseif ($secretos === 1 && wabot_ig_activo()): ?>
                <p class="meta" style="color:var(--warn);margin-top:8px">
                    App secret: 1 clave cargada. Con Instagram encendido hacen falta <strong>las dos</strong>
                    (la de la app de Meta y la de la app de Instagram), separadas por coma: cada canal
                    firma con la suya y el que no coincida va a quedar rechazado.
                </p>
            <?php else: ?>
                <p class="meta" style="color:var(--ac);margin-top:8px">
                    App secret: <?= $secretos ?> clave<?= $secretos > 1 ? 's' : '' ?> cargada<?= $secretos > 1 ? 's' : '' ?>, la firma se valida.
                </p>
            <?php endif; ?>
        </details>

    <?php elseif ($tab === 'cohortes'):
        // Domingo 20-sep pedido por Pablo. wabot_cohortes_calcular() retrocede
        // al domingo de la semana si se pasa otra fecha, así que no hace
        // falta validar acá.
        $desdeParam = (string)($_GET['desde'] ?? '2026-09-20');
        $cohDesde = strtotime($desdeParam . ' 00:00:00') ?: strtotime('2026-09-20 00:00:00');
        $cohError = null;
        try {
            $semanas = wabot_cohortes_calcular($cohDesde, time());
        } catch (\Throwable $err) {
            wabot_log('error', ['donde' => 'admin_cohortes', 'msg' => mb_substr($err->getMessage(), 0, 200)]);
            $semanas = [];
            $cohError = $err->getMessage();
        }
        /* Por anuncio (9-oct): el embudo de cada anuncio por su id, en el rango
         * de fechas del clic (anuncios-stats.php). De fábrica, los últimos 30 días. */
        $fechaOk = function ($v) { return is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) === 1; };
        $adDesdeTxt = $fechaOk($_GET['ad_desde'] ?? null) ? $_GET['ad_desde'] : date('Y-m-d', strtotime('-29 days'));
        $adHastaTxt = $fechaOk($_GET['ad_hasta'] ?? null) ? $_GET['ad_hasta'] : date('Y-m-d');
        $adDesde = strtotime($adDesdeTxt . ' 00:00:00');
        $adHasta = strtotime($adHastaTxt . ' 23:59:59');
        if (!$adDesde || !$adHasta || $adDesde > $adHasta) { $adHasta = time(); $adDesde = strtotime(date('Y-m-d', strtotime('-29 days')) . ' 00:00:00'); }
        $adStats = wabot_anuncios_stats($adDesde, $adHasta);
        $adEtapas = wabot_anuncios_etapas();
        $adFilas = $adStats['anuncios'];
        if ($adStats['organico']['etapas']['contactos'] > 0) $adFilas['organico'] = $adStats['organico'] + ['_organico' => true];
        $adFilas['total'] = $adStats['total'] + ['_total' => true];
    ?>
        <style>
            /* Sin el prefijo «ad-» (2-nov): los bloqueadores de anuncios escondían estas tablas. */
            .tabla-scroll { overflow-x:auto; margin-top:12px }
            .anu-tabla { width:100%; border-collapse:collapse; font-size:.9rem }
            .anu-tabla th { font-size:.78rem; font-weight:600; color:var(--dim) }
            .anu-tabla th, .anu-tabla td { text-align:left; padding:7px 8px; border-bottom:1px solid var(--line); vertical-align:top }
            .anu-tabla td.n, .anu-tabla th.n { text-align:right; white-space:nowrap }
            .anu-tabla td.n .meta { display:block }
            .anu-tabla tr.anu-total td { font-weight:700; border-top:1px solid var(--line-fuerte) }
            .anu-item { display:flex; gap:10px; align-items:flex-start; min-width:220px }
            .anu-item img { width:52px; height:52px; object-fit:cover; border-radius:6px; flex:0 0 auto; background:var(--card-2) }
            .anu-item .anu-sin-img { width:52px; height:52px; border-radius:6px; flex:0 0 auto; background:var(--card-2) }
            .anu-texto { font-size:.8rem; color:var(--dim); margin-top:2px; overflow-wrap:anywhere }
            .anu-contactos { list-style:none; padding:0; margin:6px 0 0 }
            .anu-contactos li { padding:4px 0; border-bottom:1px solid var(--line); font-size:.88rem }
            @media (max-width:720px) {
                .anu-tabla td[data-label]::before { content:attr(data-label) ': '; color:var(--dim); font-size:12px; font-weight:400 }
                .anu-tabla td.n { text-align:left }
                .anu-tabla td.n .meta { display:inline; margin-left:4px }
                .anu-item { min-width:0 }
                .anu-tabla tr.anu-cab { display:none }   /* cada celda ya dice qué es */
                .anu-tabla td:first-child { font-size:inherit; font-weight:400 }
            }
        </style>
        <div class="card">
            <h2 style="margin-top:0">Por anuncio</h2>
            <p class="meta">De qué anuncio vino cada persona (Meta lo manda con el primer mensaje después del clic) y hasta dónde llegó. Cada charla cuenta en la fecha del clic; los porcentajes son sobre los que escribieron desde ese anuncio. Las de las últimas semanas todavía pueden avanzar.</p>
            <p class="meta" style="margin-top:4px">Hay datos desde el 24-ago. Hasta el 25-sep el anuncio sale del registro del servidor: solo el id, sin título ni imagen (si el anuncio siguió activo después, toma el título de esas charlas). La imagen y el texto, desde el 9-oct. Los que escriben por Instagram cuentan como sin anuncio.</p>
            <form method="get" action="admin.php" class="fila" style="gap:10px;margin-top:10px">
                <input type="hidden" name="tab" value="cohortes">
                <input type="hidden" name="desde" value="<?= $e(date('Y-m-d', $cohDesde)) ?>">
                <label style="margin:0">Desde <input type="date" name="ad_desde" value="<?= $e(date('Y-m-d', $adDesde)) ?>" style="width:auto"></label>
                <label style="margin:0">Hasta <input type="date" name="ad_hasta" value="<?= $e(date('Y-m-d', $adHasta)) ?>" style="width:auto"></label>
                <button type="submit" class="sec">Ver</button>
            </form>
            <?php if (!$adStats['anuncios']): ?>
                <p class="meta" style="margin-top:10px">Nadie escribió desde un anuncio en esas fechas.</p>
            <?php endif; ?>
            <div class="tabla-scroll"><table class="anu-tabla">
                <tr class="anu-cab"><th>Anuncio</th><?php foreach ($adEtapas as $etiqueta): ?><th class="n"><?= $e($etiqueta) ?></th><?php endforeach; ?></tr>
                <?php foreach ($adFilas as $idAd => $fila):
                    $base = (int)$fila['etapas']['contactos'];
                    $esOrg = !empty($fila['_organico']); $esTotal = !empty($fila['_total']); ?>
                    <tr class="<?= $esTotal ? 'anu-total' : '' ?>">
                        <td>
                            <?php if ($esOrg || $esTotal): ?>
                                <?= $esTotal ? 'Total' : 'Sin anuncio' ?><?php if ($esOrg): ?><div class="anu-texto">Escribieron directo (el número, Instagram, la web)</div><?php endif; ?>
                            <?php else: ?>
                                <div class="anu-item">
                                    <?php if (!empty($fila['imagen'])): ?>
                                        <img src="admin.php?accion=media&amp;tel=<?= urlencode((string)$fila['imagen']['clave']) ?>&amp;archivo=<?= urlencode((string)$fila['imagen']['archivo']) ?>&amp;modo=ver" alt="" loading="lazy">
                                    <?php else: ?><span class="anu-sin-img" aria-hidden="true"></span><?php endif; ?>
                                    <div>
                                        <strong><?= $e($fila['titular'] !== '' ? $fila['titular'] : 'Sin título') ?></strong>
                                        <div class="anu-texto"><?= $idAd === 'sin_id' ? 'Meta no mandó el id del anuncio' : 'id ' . $e($idAd) ?></div>
                                        <?php $textoAd = $fila['cuerpo'] !== '' ? $fila['cuerpo'] : $fila['descripcion']; if ($textoAd !== ''): ?>
                                            <div class="anu-texto" title="<?= $e($textoAd) ?>"><?= $e(mb_strlen($textoAd) > 110 ? mb_substr($textoAd, 0, 108) . '…' : $textoAd) ?></div>
                                        <?php endif; ?>
                                    </div>
                                </div>
                            <?php endif; ?>
                        </td>
                        <?php foreach ($adEtapas as $k => $etiqueta): $n = (int)$fila['etapas'][$k]; ?>
                            <td class="n" data-label="<?= $e($etiqueta) ?>"><?= $n ?><?php if ($k !== 'contactos' && $base > 0): ?><span class="meta"><?= round(100 * $n / $base) ?>%</span><?php endif; ?></td>
                        <?php endforeach; ?>
                    </tr>
                <?php endforeach; ?>
            </table></div>
            <?php foreach ($adFilas as $idAd => $fila): if (!empty($fila['_total']) || !$fila['contactos_detalle']) continue; ?>
                <details style="margin-top:8px">
                    <summary class="meta" style="cursor:pointer"><?= count($fila['contactos_detalle']) === 1 ? 'El contacto' : 'Los ' . count($fila['contactos_detalle']) . ' contactos' ?> de<?= $e(!empty($fila['_organico']) ? 'los que escribieron sin anuncio' : ($fila['titular'] !== '' ? $fila['titular'] : 'id ' . $idAd) . ($idAd !== 'sin_id' && empty($fila['_organico']) ? ' (' . $idAd . ')' : '')) ?></summary>
                    <ul class="anu-contactos">
                        <?php foreach (array_slice($fila['contactos_detalle'], 0, 300) as $d): ?>
                            <li><a href="admin.php?tab=conversaciones&amp;ver=<?= urlencode((string)$d['clave']) ?>"><?= $e(trim((string)$d['nombre']) !== '' ? $d['nombre'] : $d['clave']) ?></a>
                                <span class="meta"><?= $e(date('d/m H:i', (int)$d['ts'])) ?><?= $d['canal'] === 'instagram' ? ' · Instagram' : '' ?> · llegó hasta: <?= $e($d['llego']) ?></span></li>
                        <?php endforeach; ?>
                    </ul>
                </details>
            <?php endforeach; ?>
        </div>

        <div class="card">
            <h2 style="margin-top:0">Inversión en Meta vs. prospectos</h2>
            <p class="meta">
                Cada conversación se cuenta en la semana en que escribió por PRIMERA vez, no en la que
                pagó: un lead de hoy puede pagar en 15 días. Compará "Prospectos" o "Pagos" de una fila
                contra lo gastado ESA misma semana en Meta Ads Manager — acá no está, no hay integración
                con esa API. Las últimas semanas todavía pueden sumar pagos que hoy no aparecen.
            </p>
            <form method="get" action="admin.php" class="fila" style="gap:10px;margin-top:10px">
                <input type="hidden" name="tab" value="cohortes">
                <input type="hidden" name="ad_desde" value="<?= $e(date('Y-m-d', $adDesde)) ?>">
                <input type="hidden" name="ad_hasta" value="<?= $e(date('Y-m-d', $adHasta)) ?>">
                <label style="margin:0">Desde
                    <input type="date" name="desde" value="<?= $e(date('Y-m-d', $cohDesde)) ?>" style="width:auto">
                </label>
                <button type="submit" class="sec">Ver</button>
            </form>
        </div>

        <?php if ($cohError !== null): ?>
            <div class="card"><p class="meta" style="color:var(--bad)">No se pudo armar el reporte: <?= $e($cohError) ?>. Quedó en el log de <?= date('Y-m-d') ?>.</p></div>
        <?php elseif (!$semanas): ?>
            <div class="card"><p class="meta">Sin contactos en ese rango.</p></div>
        <?php endif; ?>

        <?php foreach ($semanas as $s): ?>
        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
                <strong><?= $e($s['desde']) ?> a <?= $e($s['hasta']) ?></strong>
                <span class="meta">
                    <?= $s['total_contactos'] ?> contactos (<?= $s['contactos_anuncio'] ?> de anuncio) ·
                    <?= $s['prospectos'] ?> prospectos (<?= $s['prospectos_anuncio'] ?> de anuncio) ·
                    <?= $s['pagos'] ?> pagos (<?= $s['pagos_anuncio'] ?> de anuncio)
                    <?php if ($s['promedio_dias_hasta_pago'] !== null): ?>
                        · <?= $s['promedio_dias_hasta_pago'] ?> días prom. hasta pagar
                    <?php endif; ?>
                </span>
            </div>

            <?php if ($s['anuncios']): ?>
                <table style="margin-top:10px">
                    <tr><th>Anuncio</th><th>Contactos</th><th>Prospectos</th><th>Pagos</th></tr>
                    <?php foreach ($s['anuncios'] as $titular => $a): ?>
                    <tr>
                        <td><?= $e($titular) ?></td>
                        <td><?= $a['contactos'] ?></td>
                        <td><?= $a['prospectos'] ?></td>
                        <td><?= $a['pagos'] ?></td>
                    </tr>
                    <?php endforeach; ?>
                </table>
            <?php else: ?>
                <p class="meta" style="margin-top:10px">Ningún contacto de esta semana vino de un anuncio de click-to-WhatsApp.</p>
            <?php endif; ?>

            <details style="margin-top:10px">
                <summary class="meta" style="cursor:pointer">Ver <?= count($s['detalle']) ?> contacto(s)</summary>
                <table>
                    <tr>
                        <th>Nombre</th><th>Canal</th><th>Contacto</th><th>Anuncio</th>
                        <th>Prospecto</th><th>Pagó</th><th>Días hasta pago</th>
                    </tr>
                    <?php foreach ($s['detalle'] as $d): ?>
                    <tr>
                        <td><?= $e($d['nombre'] ?: $d['tel']) ?></td>
                        <td><?= $e($d['canal']) ?></td>
                        <td><?= $e($d['fecha_contacto']) ?></td>
                        <td><?= $e($d['anuncio']) ?></td>
                        <td><?= $d['prospecto'] ? 'sí' : '' ?></td>
                        <td><?= $d['pago'] ? 'sí' : '' ?></td>
                        <td><?= $d['dias_hasta_pago'] ?? '' ?></td>
                    </tr>
                    <?php endforeach; ?>
                </table>
            </details>
        </div>
        <?php endforeach; ?>

    <?php elseif ($tab === 'respuestas'): ?>
        <?php if (isset($_GET['error_guardar'])): ?>
            <p class="ok" style="color:var(--bad)">No se pudieron guardar las respuestas. Revisá los datos e intentá de nuevo.</p>
        <?php endif; ?>
        <div class="card">
            <h2 style="margin-top:0">Respuestas rápidas</h2>
            <p class="meta">Esta es la lista que aparece al costado de los chats y en el buscador <strong>/</strong>. Podés editar, borrar o crear categorías y mensajes. Los cambios se aplican al guardar.</p>
            <p class="meta">Una categoría sin el tilde <strong>Visible en el chat</strong> queda guardada acá pero no aparece en los chats. Los montos entre llaves se completan solos con los precios de cada charla: <code>{precio}</code> (plan anual), <code>{mensualidad}</code>, <code>{sena}</code>, <code>{saldo}</code>, <code>{precio_unico}</code>, <code>{mantenimiento_mes}</code> y <code>{carga_producto}</code>.</p>
            <form method="post" id="rrAdminForm">
                <input type="hidden" name="accion" value="guardar_respuestas_rapidas">
                <input type="hidden" name="respuestas_json" id="rrAdminJson">
                <div class="rr-admin-lista" id="rrAdminLista"></div>
                <div class="rr-admin-acciones">
                    <button type="button" class="sec" id="rrAdminNuevaCategoria">+ Nueva categoría</button>
                    <button type="submit">Guardar cambios</button>
                </div>
            </form>
        </div>
        <script>
        (() => {
            const lista = document.getElementById('rrAdminLista');
            const form = document.getElementById('rrAdminForm');
            const salida = document.getElementById('rrAdminJson');
            const nuevaCategoria = document.getElementById('rrAdminNuevaCategoria');
            let datos = <?= json_encode($respuestasRapidas, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;

            function boton(texto, clase, alClick) {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = texto; b.className = clase;
                b.addEventListener('click', alClick);
                return b;
            }

            function render() {
                lista.textContent = '';
                if (!datos.length) {
                    const vacio = document.createElement('p');
                    vacio.className = 'meta';
                    vacio.textContent = 'Todavía no hay respuestas. Creá una categoría para empezar.';
                    lista.appendChild(vacio);
                    return;
                }
                datos.forEach((cat, ci) => {
                    const caja = document.createElement('section');
                    caja.className = 'rr-admin-cat' + (cat.oculta ? ' rr-admin-oculta' : '');
                    const cab = document.createElement('div');
                    cab.className = 'rr-admin-cat-cab';

                    const ico = document.createElement('input');
                    ico.type = 'text'; ico.className = 'rr-admin-ico'; ico.value = cat.ico || '💬';
                    ico.maxLength = 8; ico.title = 'Emoji de la categoría'; ico.setAttribute('aria-label', 'Emoji de la categoría');
                    ico.addEventListener('input', () => { cat.ico = ico.value; });

                    const titulo = document.createElement('input');
                    titulo.type = 'text'; titulo.value = cat.titulo || ''; titulo.maxLength = 80;
                    titulo.placeholder = 'Nombre de la categoría'; titulo.setAttribute('aria-label', 'Nombre de la categoría');
                    titulo.addEventListener('input', () => { cat.titulo = titulo.value; });

                    // Ocultar en vez de borrar (26-sep): queda guardada acá y se vuelve a mostrar con el tilde.
                    const visible = document.createElement('label');
                    visible.className = 'rr-admin-visible';
                    visible.title = 'Sin el tilde, la categoría no aparece al costado del chat ni en el buscador /';
                    const tilde = document.createElement('input');
                    tilde.type = 'checkbox'; tilde.checked = !cat.oculta;
                    tilde.addEventListener('change', () => {
                        if (tilde.checked) delete cat.oculta; else cat.oculta = true;
                        caja.classList.toggle('rr-admin-oculta', !!cat.oculta);
                    });
                    visible.append(tilde, document.createTextNode('Visible en el chat'));

                    const borrarCat = boton('Eliminar categoría', 'sec rr-admin-borrar', () => {
                        if (!confirm('Eliminar esta categoría y todos sus mensajes? El cambio se aplica cuando guardes.')) return;
                        datos.splice(ci, 1); render();
                    });
                    cab.append(ico, titulo, visible, borrarCat);
                    caja.appendChild(cab);

                    const items = document.createElement('div');
                    items.className = 'rr-admin-items';
                    (cat.items || []).forEach((texto, mi) => {
                        const fila = document.createElement('div');
                        fila.className = 'rr-admin-item';
                        const campo = document.createElement('textarea');
                        campo.value = texto; campo.maxLength = 2000; campo.placeholder = 'Escribí la respuesta…';
                        campo.setAttribute('aria-label', 'Respuesta rápida');
                        campo.addEventListener('input', () => { cat.items[mi] = campo.value; });
                        const borrar = boton('Eliminar', 'sec rr-admin-borrar', () => { cat.items.splice(mi, 1); render(); });
                        fila.append(campo, borrar); items.appendChild(fila);
                    });
                    caja.appendChild(items);

                    const pie = document.createElement('div');
                    pie.className = 'rr-admin-cat-pie';
                    pie.appendChild(boton('+ Agregar mensaje', 'sec', () => { cat.items.push(''); render(); }));
                    caja.appendChild(pie);
                    lista.appendChild(caja);
                });
            }

            nuevaCategoria.addEventListener('click', () => {
                datos.push({ ico:'💬', titulo:'Nueva categoría', items:[''] });
                render();
                lista.lastElementChild?.querySelector('input[type=text]:not(.rr-admin-ico)')?.focus();
            });
            form.addEventListener('submit', () => { salida.value = JSON.stringify(datos); });
            render();
        })();
        </script>

    <?php elseif ($tab === 'ia'):
        /* Pestaña IA (27-sep): el modo en uso, cuánto se gastó en OpenAI y la
         * comparación Gemini vs OpenAI del modo shadow. Todo sale de
         * data/ia-uso/ y data/ia-sombra/ (ver ia.php). */
        $iaMes = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['mes'] ?? '')) ? (string)$_GET['mes'] : date('Y-m');
        $iaDias = in_array((int)($_GET['dias'] ?? 7), [1, 7, 30], true) ? (int)$_GET['dias'] : 7;
        $iaUso = wabot_ia_uso_resumen($iaMes);
        $iaSombras = wabot_ia_sombra_leer($iaDias, 150);
        $revSombra = wabot_comercial_sombra_resumen($iaDias, 30);
        $iaModo = wabot_ia_proveedor($cfg);
        $usd = function ($v) { return 'US$ ' . number_format((float)$v, (float)$v < 1 ? 4 : 2, ',', '.'); };
        $num = function ($v) { return number_format((int)$v, 0, ',', '.'); };
        $nombresTarea = ['conversacion' => 'Conversación antes del precio', 'clasificador' => 'Clasificar mensajes',
                         'resumen_negocio' => 'Resumen del negocio para el boceto', 'colores' => 'Colores a código hex',
                         'sugerir_respuestas' => 'Respuestas rápidas sugeridas en el panel',
                         'bienvenida_rubro' => '¿El primer mensaje ya dice el rubro? (bienvenida)',
                         'revision' => 'Revisión de las charlas cada media hora',
                         'comercial' => 'Flujo comercial (cada respuesta)', 'comercial_revisor' => 'Revisor de cada respuesta',
                         'comercial_revisor_sombra' => 'Revisor en sombra (solo compara)', 'postprecio' => 'Consultas después del precio'];
        $nombresModo = ['gemini' => 'Gemini (como siempre)', 'shadow' => 'Prueba: contesta Gemini y OpenAI solo se compara', 'openai' => 'OpenAI conversa hasta el precio'];
    ?>
        <style>
            .ia-num { display:flex; gap:22px; flex-wrap:wrap; margin:10px 0 4px }
            .ia-num div { min-width:120px } .ia-num strong { display:block; font-size:1.35rem }
            .ia-tabla { width:100%; border-collapse:collapse; margin-top:10px; font-size:.9rem }
            .ia-tabla th, .ia-tabla td { text-align:left; padding:6px 8px; border-bottom:1px solid var(--line) }
            .ia-tabla td.n, .ia-tabla th.n { text-align:right; white-space:nowrap }
            .ia-comp { border:1px solid var(--line); border-radius:10px; padding:12px; margin-top:12px }
            .ia-cliente { margin:6px 0 10px; white-space:pre-wrap }
            .ia-cols { display:grid; grid-template-columns:1fr 1fr; gap:12px }
            @media (max-width:760px) { .ia-cols { grid-template-columns:1fr } }
            .ia-col { background:var(--bg); border-radius:8px; padding:10px }
            .ia-msg { white-space:pre-wrap; border-left:3px solid var(--line); padding:4px 8px; margin:6px 0; font-size:.92rem }
            .ia-tag { display:inline-block; font-size:.75rem; border:1px solid var(--line); border-radius:999px; padding:1px 8px; margin:2px 4px 2px 0 }
        </style>
        <div class="card">
            <h2 style="margin-top:0">Modo: <?= $e($nombresModo[$iaModo] ?? $iaModo) ?></h2>
            <p class="meta">Modelo de OpenAI: <code><?= $e(wabot_openai_modelo($cfg)) ?></code> ·
                Key: <?= wabot_openai_key() !== '' ? '<span style="color:var(--ac)">cargada</span>' : '<span style="color:var(--bad)">falta</span>' ?> ·
                <?= wabot_openai_disponible() ? 'OpenAI respondiendo' : (wabot_openai_key() !== '' ? '<span style="color:var(--warn)">OpenAI en pausa por errores recientes (vuelve solo en unos minutos)</span>' : 'sin OpenAI') ?> ·
                Se cambia en <a href="admin.php?tab=ajustes">Ajustes</a>.</p>
        </div>

        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
                <h2 style="margin:0">Consumo de OpenAI · <?= $e($iaMes) ?></h2>
                <form method="get" class="fila" style="gap:8px"><input type="hidden" name="tab" value="ia">
                    <input type="month" name="mes" value="<?= $e($iaMes) ?>" style="width:auto"><button class="sec">Ver</button></form>
            </div>
            <div class="ia-num">
                <div><span class="meta">Costo estimado</span><strong><?= $usd($iaUso['total']['costo_usd']) ?></strong></div>
                <div><span class="meta">Llamadas</span><strong><?= $num($iaUso['total']['llamadas']) ?></strong></div>
                <div><span class="meta">Tokens de entrada</span><strong><?= $num($iaUso['total']['entrada']) ?></strong><span class="meta"><?= $num($iaUso['total']['cache']) ?> en caché<?= $iaUso['total']['escritura'] ? ' · ' . $num($iaUso['total']['escritura']) . ' escritos en caché' : '' ?></span></div>
                <div><span class="meta">Tokens de salida</span><strong><?= $num($iaUso['total']['salida']) ?></strong></div>
            </div>
            <p class="meta">Es una estimación con los precios por millón de tokens de cada modelo (desde el 14-oct suma también la escritura de la caché, que cuesta 1,25 veces la entrada). Lo que te cobra OpenAI de verdad está en <strong>platform.openai.com → Usage</strong>.
                <?= $iaUso['sin_precio'] ? '<span style="color:var(--warn)">' . (int)$iaUso['sin_precio'] . ' llamada(s) de un modelo sin precio cargado no suman al costo: cargalo en Ajustes.</span>' : '' ?></p>
            <?php if ($iaUso['total']['llamadas'] > 0): ?>
                <table class="ia-tabla">
                    <tr><th>Tarea</th><th class="n">Llamadas</th><th class="n">Entrada</th><th class="n">Salida</th><th class="n">Costo</th></tr>
                    <?php foreach ($iaUso['por_tarea'] as $t => $v): ?>
                        <tr><td><?= $e($nombresTarea[$t] ?? $t) ?></td><td class="n"><?= $num($v['llamadas']) ?></td><td class="n"><?= $num($v['entrada']) ?></td><td class="n"><?= $num($v['salida']) ?></td><td class="n"><?= $usd($v['costo_usd']) ?></td></tr>
                    <?php endforeach; ?>
                    <?php foreach ($iaUso['por_modo'] as $m => $v): ?>
                        <tr class="meta"><td>— <?= $m === 'sombra' ? 'de eso, pruebas en sombra (no se mandó ni decidió nada)' :($m === 'revision' ? 'de eso, la revisión de las charlas (no se manda nada)' : 'de eso, respuestas reales') ?></td><td class="n"><?= $num($v['llamadas']) ?></td><td></td><td></td><td class="n"><?= $usd($v['costo_usd']) ?></td></tr>
                    <?php endforeach; ?>
                </table>
                <h3 style="margin:16px 0 4px">Las conversaciones que más gastaron</h3>
                <table class="ia-tabla">
                    <tr><th>Conversación</th><th class="n">Llamadas</th><th class="n">Costo</th></tr>
                    <?php foreach (array_slice($iaUso['por_conv'], 0, 20, true) as $claveConv => $v): ?>
                        <tr><td><a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$claveConv) ?>"><?= $e((string)$claveConv) ?></a></td><td class="n"><?= $num($v['llamadas']) ?></td><td class="n"><?= $usd($v['costo_usd']) ?></td></tr>
                    <?php endforeach; ?>
                </table>
                <?php $conversacionesMes = count($iaUso['por_conv']); if ($conversacionesMes > 0): ?>
                    <p class="meta" style="margin-top:8px">Promedio: <?= $usd($iaUso['total']['costo_usd'] / $conversacionesMes) ?> por conversación (<?= $num($conversacionesMes) ?> conversaciones este mes).</p>
                <?php endif; ?>
            <?php endif; ?>
        </div>

        <?php
            /* Revisor en sombra (14-oct): ¿un modelo más barato revisa igual? */
            $sombraModelo = wabot_comercial_revisor_sombra_modelo($cfg);
            $veredicto = function ($v) use ($e) {
                if (($v['ok'] ?? null) === true) return '<p class="meta" style="color:var(--ac)">La aprobaba.</p>';
                $h = '';
                foreach ((array)($v['problemas'] ?? []) as $p) $h .= '<div class="ia-msg"><strong>' . $e((string)($p['tipo'] ?? '')) . ':</strong> ' . $e((string)($p['detalle'] ?? '')) . '</div>';
                return $h !== '' ? $h : '<p class="meta">La frenaba, sin detalle.</p>';
            };
        ?>
        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
                <h2 style="margin:0">Revisor en sombra</h2>
                <div class="fila" style="gap:6px">
                    <?php foreach ([1 => 'Hoy', 7 => '7 días', 30 => '30 días'] as $d => $l): ?>
                        <a href="admin.php?tab=ia&dias=<?= $d ?>"><button type="button" class="<?= $iaDias === $d ? '' : 'sec' ?>"><?= $l ?></button></a>
                    <?php endforeach; ?>
                </div>
            </div>
            <p class="meta">Cuando el cliente ya tiene su respuesta, <?= $sombraModelo !== '' ? '<code>' . $e($sombraModelo) . '</code>' : 'otro modelo' ?> revisa lo mismo que el revisor de verdad (<code><?= $e(wabot_comercial_revisor_modelo($cfg)) ?></code>), sin decidir nada. Si coinciden casi siempre, el revisor se puede pasar al modelo barato en <a href="admin.php?tab=ajustes">Ajustes</a>.
                <?= $sombraModelo === '' ? '<span style="color:var(--warn)">Ahora está apagada: se prende en Ajustes → Revisor en sombra.</span>' : '' ?></p>
            <?php if ($revSombra['comparadas'] === 0): ?>
                <p class="meta">Todavía no hay comparaciones en estos días: aparecen cuando el bot contesta con el flujo comercial.</p>
            <?php else: ?>
                <div class="ia-num">
                    <div><span class="meta">Comparadas</span><strong><?= $num($revSombra['comparadas']) ?></strong></div>
                    <div><span class="meta">Coinciden</span><strong><?= round(100 * $revSombra['coinciden'] / $revSombra['comparadas']) ?>%</strong></div>
                    <div><span class="meta">Frenaba de más</span><strong><?= $num($revSombra['n_de_mas']) ?></strong><span class="meta">el revisor la aprobó</span></div>
                    <div><span class="meta">Dejaba pasar</span><strong><?= $num($revSombra['n_de_menos']) ?></strong><span class="meta">el revisor la frenó</span></div>
                    <div><span class="meta">Costo de la sombra</span><strong><?= $usd($revSombra['costo_sombra']) ?></strong><span class="meta">el revisor: <?= $usd($revSombra['costo_real']) ?></span></div>
                </div>
                <?php if ($revSombra['fallas']): ?><p class="meta"><?= $num($revSombra['fallas']) ?> vez/veces la sombra no contestó (no cuentan).</p><?php endif; ?>
                <?php foreach (['de_menos' => 'Dejaba pasar (lo importante)', 'de_mas' => 'Frenaba de más'] as $grupo => $tituloGrupo): ?>
                    <?php if ($revSombra[$grupo]): ?>
                        <h3 style="margin:16px 0 4px"><?= $tituloGrupo ?></h3>
                        <?php foreach ($revSombra[$grupo] as $fila): ?>
                            <div class="ia-comp">
                                <div class="meta"><?= $e(date('d/m H:i', (int)$fila['ts'])) ?> ·
                                    <a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$fila['conv']) ?>"><?= $e((string)$fila['conv']) ?></a> · <?= $e((string)$fila['modo']) ?></div>
                                <div class="ia-cliente"><strong>Cliente:</strong> <?= $e((string)$fila['cliente']) ?></div>
                                <details><summary class="meta" style="cursor:pointer">Lo que iba a recibir</summary><div class="ia-msg"><?= $e((string)$fila['borrador']) ?></div></details>
                                <div class="ia-cols" style="margin-top:8px">
                                    <div class="ia-col"><strong>Revisor (<?= $e((string)$fila['modelo']) ?>)</strong><?= $veredicto($fila['real'] ?? []) ?></div>
                                    <div class="ia-col"><strong>Sombra (<?= $e((string)$fila['modelo_sombra']) ?>)</strong><?= $veredicto($fila['sombra'] ?? []) ?></div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>

        <div class="card">
            <div class="fila" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
                <h2 style="margin:0">Gemini vs OpenAI</h2>
                <div class="fila" style="gap:6px">
                    <?php foreach ([1 => 'Hoy', 7 => '7 días', 30 => '30 días'] as $d => $l): ?>
                        <a href="admin.php?tab=ia&dias=<?= $d ?>"><button type="button" class="<?= $iaDias === $d ? '' : 'sec' ?>"><?= $l ?></button></a>
                    <?php endforeach; ?>
                </div>
            </div>
            <p class="meta">En modo prueba, cada mensaje antes del precio: a la izquierda lo que recibió el cliente (Gemini) y a la derecha lo que habría mandado OpenAI. <strong>Nada de la columna de OpenAI salió por WhatsApp.</strong></p>
            <?php if (!$iaSombras): ?>
                <p class="meta">Todavía no hay comparaciones<?= $iaModo !== 'shadow' ? ': poné el modo Prueba en Ajustes y esperá a que entren mensajes.' : ': van a aparecer cuando entren mensajes nuevos.' ?></p>
            <?php endif; ?>
            <?php foreach ($iaSombras as $fila):
                $oa = $fila['openai'] ?? null; ?>
                <div class="ia-comp">
                    <div class="meta"><?= $e(date('d/m H:i', strtotime((string)$fila['ts']))) ?> ·
                        <a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$fila['conv']) ?>"><?= $e(trim((string)($fila['nombre'] ?? '')) ?: (string)$fila['conv']) ?></a> ·
                        <?= $e((string)($fila['canal'] ?? '')) ?> · <?= $usd($fila['costo_usd'] ?? 0) ?></div>
                    <div class="ia-cliente"><strong>Cliente:</strong> <?= $e((string)$fila['cliente']) ?></div>
                    <div class="ia-cols">
                        <div class="ia-col"><strong>Gemini — se mandó</strong>
                            <?php if (!$fila['gemini']): ?><p class="meta">(no contestó nada)</p><?php endif; ?>
                            <?php foreach ((array)$fila['gemini'] as $m): ?><div class="ia-msg"><?= $e(wabot_respuesta_texto_transcript((string)$m)) ?></div><?php endforeach; ?>
                        </div>
                        <div class="ia-col"><strong>OpenAI — no se mandó</strong>
                            <?php if (!$oa): ?>
                                <p class="meta" style="color:var(--bad)">Falló: <?= $e((string)($fila['error'] ?? '')) ?> (en modo OpenAI, este mensaje lo habría contestado Gemini).</p>
                            <?php else: ?>
                                <div>
                                    <span class="ia-tag"><?= $e($oa['accion']) ?></span>
                                    <?php if (($oa['tipo_web'] ?? 'sin_definir') !== 'sin_definir'): ?><span class="ia-tag"><?= $e($oa['tipo_web']) ?></span><?php endif; ?>
                                    <?php if (!empty($oa['etapa'])): ?><span class="ia-tag"><?= $e($oa['etapa']) ?></span><?php endif; ?>
                                    <?php if (!empty($oa['requiere_humano'])): ?><span class="ia-tag" style="color:var(--warn)">pide una persona</span><?php endif; ?>
                                    <?php if (!empty($oa['corregida'])): ?><span class="ia-tag" title="La primera versión traía algo que no se puede mandar y se pidió corregirla">corregida</span><?php endif; ?>
                                </div>
                                <?php if ($oa['enviaria'] === null): ?>
                                    <p class="meta">No resolvió este mensaje: lo habría contestado Gemini.</p>
                                <?php elseif (!$oa['enviaria']): ?>
                                    <p class="meta">No habría contestado nada<?= !empty($oa['motivo']) ? ' (' . $e($oa['motivo']) . ')' : '' ?>.</p>
                                <?php endif; ?>
                                <?php foreach ((array)$oa['enviaria'] as $m): ?><div class="ia-msg"><?= $e((string)$m) ?></div><?php endforeach; ?>
                                <?php $fichaOa = array_filter((array)($oa['ficha'] ?? []), function ($v) { return $v !== null && $v !== [] && $v !== ''; }); ?>
                                <?php if ($fichaOa): ?>
                                    <details style="margin-top:6px"><summary class="meta" style="cursor:pointer">Lo que entendió del cliente</summary>
                                        <p class="meta"><?php foreach ($fichaOa as $k => $v) echo '<strong>' . $e($k) . ':</strong> ' . $e(is_array($v) ? implode(', ', $v) : $v) . '<br>'; ?>
                                        <?= !empty($oa['motivo']) ? '<strong>motivo:</strong> ' . $e($oa['motivo']) : '' ?></p>
                                    </details>
                                <?php endif; ?>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            <?php endforeach; ?>
        </div>

    <?php elseif ($tab === 'revision'):
        /* Pestaña Revisión (9-oct): lo que encontró la revisión de cada media
         * hora (revision.php). Primero las charlas con algo para mirar, la más
         * nueva arriba; después las que salieron bien y los errores técnicos. */
        $revDias = (int)($_GET['dias'] ?? 1);
        if (!in_array($revDias, [1, 3, 7], true)) $revDias = 1;
        $revFilas = wabot_revision_leer($revDias, 600);
        $revEstado = wabot_revision_estado_leer();
        $revDesdeTs = strtotime(date('Y-m-d', strtotime('-' . ($revDias - 1) . ' day')) . ' 00:00:00');
        $revCorridas = array_values(array_filter(array_reverse($revEstado['corridas']), function ($c) use ($revDesdeTs) { return (int)($c['ts'] ?? 0) >= $revDesdeTs; }));
        $revUltimaTs = (int)$revEstado['ultima_ts'];
        $revUltima = array_reverse($revEstado['corridas'])[0] ?? null;
        $revTipos = wabot_revision_tipos();
        $revMirar = array_values(array_filter($revFilas, function ($f) { return !empty($f['problemas']); }));
        $revBien = array_values(array_filter($revFilas, function ($f) { return ($f['ok'] ?? null) === true; }));
        $revFallidas = array_values(array_filter($revFilas, function ($f) { return ($f['ok'] ?? null) === null; }));
        $revUsd = function ($v) { return 'US$ ' . number_format((float)$v, 2, ',', '.'); };
        $revHace = function ($ts) { $m = (int)floor((time() - $ts) / 60); return $m < 1 ? 'recién' : ($m < 60 ? "hace $m min" : ($m < 1440 ? 'hace ' . floor($m / 60) . ' h' : 'hace ' . floor($m / 1440) . ' días')); };
        $revErrores = [];
        foreach ($revCorridas as $c) foreach ((array)($c['errores_log']['por_tipo'] ?? []) as $t => $n) $revErrores[$t] = ($revErrores[$t] ?? 0) + (int)$n;
        arsort($revErrores);
    ?>
        <style>
            .rev-item { border:1px solid var(--line); border-radius:10px; padding:12px 14px; margin-top:12px }
            .rev-item.grave { border-color:var(--bad) }
            .rev-cab { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center }
            .rev-cab a { color:var(--tx); font-weight:600 }
            .rev-cab a:hover { color:var(--ac) }
            .rev-prob { margin-top:10px; padding-left:10px; border-left:3px solid var(--warn) }
            .rev-prob.grave { border-left-color:var(--bad) }
            .rev-cita { white-space:pre-wrap; background:var(--bg); border-radius:6px; padding:6px 8px; margin:6px 0; font-size:.88rem; color:var(--dim) }
            .pill.rev-grave { background:var(--bad-tenue); color:var(--bad) }
            .pill.rev-leve { background:var(--warn-tenue); color:var(--warn) }
            .rev-lista { list-style:none; padding:0; margin:8px 0 0 }
            .rev-lista li { padding:6px 0; border-bottom:1px solid var(--line); font-size:.9rem }
            .rev-tabla { width:100%; border-collapse:collapse; margin-top:10px; font-size:.88rem }
            .rev-tabla th, .rev-tabla td { text-align:left; padding:5px 8px; border-bottom:1px solid var(--line) }
            .rev-tabla td.n, .rev-tabla th.n { text-align:right }
        </style>
        <div class="card">
            <div class="fila" style="justify-content:space-between;gap:10px">
                <h2 style="margin:0">Revisión de las charlas del bot</h2>
                <div class="fila" style="gap:6px">
                    <?php foreach ([1 => 'Hoy', 3 => '3 días', 7 => '7 días'] as $d => $l): ?>
                        <a href="admin.php?tab=revision&dias=<?= $d ?>"><button type="button" class="<?= $revDias === $d ? '' : 'sec' ?>"><?= $l ?></button></a>
                    <?php endforeach; ?>
                </div>
            </div>
            <p class="meta" style="margin-top:6px">A las y cuarto y menos cuarto, GPT (<?= $e(wabot_openai_modelo($cfg)) ?>) lee las charlas donde el bot escribió algo nuevo, con las mismas reglas y precios que tiene el bot, y marca lo que corregirías vos. No le manda nada a nadie. Si encuentra algo grave, te suena el celular.</p>
            <?php if (!wabot_revision_activa($cfg)): ?>
                <p class="meta" style="color:var(--warn);margin-top:6px">Está apagada: se prende en <a href="admin.php?tab=ajustes">Ajustes</a> → Revisión de las charlas.</p>
            <?php elseif ($revUltimaTs <= 0): ?>
                <p class="meta" style="margin-top:6px">Todavía no corrió ninguna pasada: la primera revisa las últimas 6 horas.</p>
            <?php else: ?>
                <p class="meta" style="margin-top:6px">Última pasada: <?= $e($revHace($revUltimaTs)) ?> (<?= $e(date('d/m H:i', $revUltimaTs)) ?>)<?php if ($revUltima): ?>
                    — revisó <?= (int)$revUltima['revisadas'] ?>, <?= (int)$revUltima['con_problemas'] ?> con algo para mirar<?= (int)($revUltima['pendientes'] ?? 0) ? ', ' . (int)$revUltima['pendientes'] . ' para la próxima' : '' ?><?php endif; ?>.
                    Gasto de hoy: <?= $revUsd($revEstado['gasto'][date('Y-m-d')] ?? 0) ?><?= wabot_revision_tope_usd($cfg) > 0 ? ' de ' . $revUsd(wabot_revision_tope_usd($cfg)) : ' (sin tope)' ?>.</p>
                <?php if (time() - $revUltimaTs > 50 * 60): ?>
                    <p class="meta" style="color:var(--warn);margin-top:4px">Hace más de media hora que no corre: revisá el cron de <code>wabot/revisar.php</code> en Hostinger.</p>
                <?php endif; ?>
                <?php if (!empty($revUltima['tope'])): ?>
                    <p class="meta" style="color:var(--warn);margin-top:4px">Se llegó al gasto máximo del día: lo que falta se revisa mañana (o subí el tope en Ajustes).</p>
                <?php endif; ?>
            <?php endif; ?>
        </div>

        <div class="card">
            <h2 style="margin-top:0">Para mirar (<?= count($revMirar) ?>)</h2>
            <?php if (!$revMirar): ?>
                <p class="meta"><?= $revFilas ? 'En las charlas revisadas el bot no se equivocó.' : 'Todavía no hay charlas revisadas en estos días.' ?></p>
            <?php endif; ?>
            <?php foreach ($revMirar as $f):
                $probs = (array)$f['problemas'];
                $hayGrave = (bool)array_filter($probs, function ($p) { return ($p['gravedad'] ?? '') === 'grave'; }); ?>
                <div class="rev-item <?= $hayGrave ? 'grave' : '' ?>">
                    <div class="rev-cab">
                        <a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$f['clave']) ?>"><?= $e($f['nombre'] ?? $f['clave']) ?></a>
                        <span class="meta"><?= $e(date('d/m H:i', (int)($f['hasta'] ?? $f['ts']))) ?> · <?= (int)($f['mensajes'] ?? 0) ?> mensaje<?= (int)($f['mensajes'] ?? 0) === 1 ? '' : 's' ?> del bot<?= ($f['canal'] ?? '') === 'instagram' ? ' · Instagram' : '' ?></span>
                        <span class="pill <?= $hayGrave ? 'rev-grave' : 'rev-leve' ?>"><?= $hayGrave ? 'grave' : 'leve' ?></span>
                        <?php if (!empty($f['intervenir'])): ?><span class="pill rev-grave" title="Conviene que le escribas vos para arreglarlo">⚠ escribile</span><?php endif; ?>
                    </div>
                    <?php if (!empty($f['resumen'])): ?><p class="meta" style="margin-top:6px"><?= $e($f['resumen']) ?></p><?php endif; ?>
                    <?php foreach ($probs as $p): ?>
                        <div class="rev-prob <?= ($p['gravedad'] ?? '') === 'grave' ? 'grave' : '' ?>">
                            <strong><?= $e($revTipos[$p['tipo'] ?? 'otro'] ?? 'Otro') ?></strong>
                            <?php if (trim((string)($p['mensaje'] ?? '')) !== ''): ?><div class="rev-cita">«<?= $e($p['mensaje']) ?>»</div><?php endif; ?>
                            <div style="font-size:.92rem"><?= $e($p['detalle'] ?? '') ?></div>
                            <?php if (trim((string)($p['sugerencia'] ?? '')) !== ''): ?><div class="meta" style="margin-top:4px">Lo que correspondía: <?= $e($p['sugerencia']) ?></div><?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endforeach; ?>
        </div>

        <div class="card">
            <details>
                <summary style="cursor:pointer"><strong>Revisadas sin problemas (<?= count($revBien) ?>)</strong></summary>
                <ul class="rev-lista">
                    <?php foreach ($revBien as $f): ?>
                        <li><a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$f['clave']) ?>"><?= $e($f['nombre'] ?? $f['clave']) ?></a>
                            <span class="meta"><?= $e(date('d/m H:i', (int)($f['hasta'] ?? $f['ts']))) ?></span>
                            <?php if (!empty($f['resumen'])): ?><div class="meta"><?= $e($f['resumen']) ?></div><?php endif; ?></li>
                    <?php endforeach; ?>
                </ul>
            </details>
            <?php if ($revFallidas): ?>
                <p class="meta" style="margin-top:10px;color:var(--warn)">No se pudieron revisar (OpenAI no contestó tres veces):
                    <?php foreach ($revFallidas as $i => $f): ?><?= $i ? ', ' : '' ?><a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$f['clave']) ?>"><?= $e($f['nombre'] ?? $f['clave']) ?></a><?php endforeach; ?></p>
            <?php endif; ?>
        </div>

        <div class="card">
            <h2 style="margin-top:0">Errores técnicos del bot</h2>
            <p class="meta">Del log del server en las pasadas de <?= $revDias === 1 ? 'hoy' : "los últimos $revDias días" ?>: lo que falló aunque el cliente no lo vea (OpenAI sin responder, envíos rechazados por WhatsApp, Firestore).</p>
            <?php if (!$revErrores): ?>
                <p class="meta" style="margin-top:6px">Sin errores técnicos.</p>
            <?php else: ?>
                <table class="rev-tabla">
                    <tr><th>Qué</th><th class="n">Veces</th></tr>
                    <?php foreach ($revErrores as $t => $n): ?><tr><td><?= $e($t) ?></td><td class="n"><?= (int)$n ?></td></tr><?php endforeach; ?>
                </table>
                <?php $ejemplos = []; foreach ($revCorridas as $c) foreach ((array)($c['errores_log']['ejemplos'] ?? []) as $x) $ejemplos[] = $x; ?>
                <?php if ($ejemplos): ?>
                    <details style="margin-top:8px"><summary class="meta" style="cursor:pointer">Ejemplos</summary>
                        <ul class="rev-lista">
                            <?php foreach (array_slice($ejemplos, 0, 30) as $x): ?>
                                <li><span class="meta"><?= $e(date('d/m H:i', (int)$x['ts'])) ?></span> <?= $e($x['tipo']) ?>
                                    <?php if (($x['tel'] ?? '') !== ''): ?> · <a href="admin.php?tab=conversaciones&ver=<?= urlencode((string)$x['tel']) ?>"><?= $e($x['tel']) ?></a><?php endif; ?>
                                    <?php if (($x['msg'] ?? '') !== ''): ?><div class="meta"><?= $e($x['msg']) ?></div><?php endif; ?></li>
                            <?php endforeach; ?>
                        </ul>
                    </details>
                <?php endif; ?>
            <?php endif; ?>
        </div>

        <?php if ($revCorridas): ?>
            <div class="card">
                <details>
                    <summary style="cursor:pointer"><strong>Pasadas (<?= count($revCorridas) ?>)</strong></summary>
                    <table class="rev-tabla">
                        <tr><th>Hora</th><th class="n">Revisadas</th><th class="n">Para mirar</th><th class="n">Graves</th><th class="n">Para la próxima</th><th class="n">Costo</th></tr>
                        <?php foreach ($revCorridas as $c): ?>
                            <tr><td><?= $e(date('d/m H:i', (int)$c['ts'])) ?></td><td class="n"><?= (int)$c['revisadas'] ?></td><td class="n"><?= (int)$c['con_problemas'] ?></td>
                                <td class="n"><?= (int)$c['graves'] ?></td><td class="n"><?= (int)($c['pendientes'] ?? 0) ?></td><td class="n"><?= $revUsd($c['costo_usd'] ?? 0) ?></td></tr>
                        <?php endforeach; ?>
                    </table>
                </details>
            </div>
        <?php endif; ?>

    <?php elseif ($tab === 'ajustes'): ?>
        <?php /* Un solo formulario con lo único de bot-config.json que se toca
         * desde el panel. Los textos del bot viven en textos.php. */ ?>
        <form method="post">
        <input type="hidden" name="accion" value="guardar_ajustes">
        <div class="card">
            <h2 style="margin-top:0">Bot</h2>
            <label class="meta" style="display:flex;align-items:center;gap:7px;cursor:pointer;margin:0">
                <input type="checkbox" name="activo" value="1" <?= !empty($cfg['activo']) ? 'checked' : '' ?> style="width:auto">
                Bot activo
            </label>
            <p class="meta" style="margin-top:6px">Apagado registra los mensajes pero no contesta nada. Se prende y se apaga solo desde acá (4-nov); en Estado se ve cómo está.</p>
        </div>
        <div class="card">
            <h2 style="margin-top:0">Tiempos</h2>
            <div class="fila">
                <div><label>Segundos antes de la bienvenida (modo solo bienvenida)</label><input type="number" name="demora_bienvenida" min="0" max="90" value="<?= (int)($cfg['demora_bienvenida'] ?? 30) ?>" style="width:100px"></div>
                <div><label>Segundos antes de contestar (primer mensaje del cliente)</label><input type="number" name="demora_primer_mensaje" min="0" max="60" value="<?= (int)($cfg['demora_primer_mensaje'] ?? 20) ?>" style="width:100px"></div>
                <div><label>Segundos antes de contestar (resto de la charla)</label><input type="number" name="demora_segundos" min="0" max="60" value="<?= (int)($cfg['demora_segundos'] ?? 10) ?>" style="width:100px"></div>
                <div><label>Segundos entre mensajes (si no va por longitud)</label><input type="number" name="demora_entre_mensajes" min="0" max="15" value="<?= (int)($cfg['demora_entre_mensajes'] ?? 2) ?>" style="width:100px"></div>
            </div>
            <div class="fila" style="margin-top:14px;gap:18px;align-items:flex-end">
                <label style="display:flex;align-items:center;gap:7px;margin:0">
                    <input type="checkbox" name="demora_por_longitud" <?= !empty($cfg['demora_por_longitud']) ? 'checked' : '' ?>>
                    Que cada mensaje tarde según su largo
                </label>
                <div><label>Velocidad de tipeo (caracteres por segundo)</label><input type="number" name="tipeo_por_segundo" min="5" max="200" value="<?= (int)($cfg['tipeo_por_segundo'] ?? 16) ?>" style="width:100px"></div>
                <div><label>Nunca menos de (segundos)</label><input type="number" step="0.1" name="demora_minima" min="0" max="10" value="<?= $e((string)($cfg['demora_minima'] ?? 2)) ?>" style="width:100px"></div>
                <div><label>Nunca más de (segundos)</label><input type="number" step="0.1" name="demora_maxima" min="1" max="30" value="<?= $e((string)($cfg['demora_maxima'] ?? 7)) ?>" style="width:100px"></div>
                <div><label>Días para resetear una charla vieja</label><input type="number" name="reset_dias" min="1" value="<?= (int)($cfg['reset_dias'] ?? 7) ?>" style="width:100px"></div>
            </div>
            <div class="fila" style="margin-top:14px;gap:18px">
                <label class="meta" style="display:flex;align-items:center;gap:7px;cursor:pointer;margin:0">
                    <input type="checkbox" name="leer_imagenes" value="1" <?= !empty($cfg['leer_imagenes']) ? 'checked' : '' ?> style="width:auto">
                    Mirar las fotos que mandan
                </label>
            </div>
            <p class="meta" style="margin-top:6px">Los audios se transcriben siempre: el texto se ve abajo de cada audio en el chat y el bot lo contesta como si lo hubieran escrito (si no se puede transcribir, lo trata como un audio sin texto). La foto se describe (logo, captura de otra web, local, productos) y esa descripción entra a la charla. Si no se puede leer, pide que lo manden por texto.</p>
            <p class="meta" style="margin-top:8px">El "escribiendo…" ya no aparece al instante: se muestra recién cuando la respuesta está lista, así el silencio previo se siente real. El tiempo que tarda la IA en pensar se descuenta de la demora, así que si pensar llevó 3 segundos y pusiste 10, espera solo 7 más. En 0 contesta al toque.</p>
            <p class="meta" style="margin-top:8px">Contestar a mano (desde el panel o desde el celular) calla al bot en ese chat por las horas de silencio. Si el cliente vuelve a escribir después de los días de reset, la charla arranca de cero.</p>
        </div>
        <?php
        $iaPedido = wabot_ia_proveedor_pedido($cfg);
        $hayKeyOpenai = wabot_openai_key() !== '';
        $modeloOpenaiActual = wabot_openai_modelo($cfg);
        $sugeridos = wabot_openai_modelos_sugeridos();
        /* La tarjeta «Inteligencia artificial» mezclaba lo que hace el bot con los
         * fierros (4-nov). Quedó partida en dos: «Qué hace el bot», a la vista, con
         * rótulos en criollo y una línea de ayuda cada uno (el detalle largo de
         * antes, plegado abajo), y «Técnico» plegado: modelos, modo prueba, flujo
         * comercial y revisión. Los name de los inputs y el guardado no cambiaron:
         * los dos radios ia_proveedor de arriba y el de «Técnico» son el mismo grupo. */
        $quePasa = function ($nombre, $titulo, $ayuda, $tildado) {
            return '<label class="ajuste-que" style="margin:12px 0 0;cursor:pointer"><input type="checkbox" name="' . $nombre . '" value="1"' . ($tildado ? ' checked' : '') . ' style="width:auto"> ' . $titulo . '</label>'
                 . '<p class="meta" style="margin:2px 0 0 22px">' . $ayuda . '</p>';
        };
        ?>
        <div class="card">
            <h2 style="margin-top:0">Qué hace el bot</h2>
            <p class="meta" style="margin-top:0">Lo que el bot hace solo en las charlas. Los precios, la oferta de la demo y los textos fijos salen siempre del sistema, pase lo que pase acá.</p>
            <input type="hidden" name="postprecio_config_presente" value="1">

            <p style="margin:14px 0 4px;font-weight:600">Quién piensa las respuestas antes del precio</p>
            <div style="display:grid;gap:8px">
                <?php foreach ([
                    'gemini' => ['Gemini', 'Clasifica cada mensaje y contesta con los textos fijos, como siempre.'],
                    'openai' => ['OpenAI', 'Conversa al principio y contesta las dudas aprobadas después del precio; lo nuevo te lo deja a vos, sin contestar.'],
                ] as $valorModo => [$tituloModo, $textoModo]): ?>
                    <label style="display:flex;gap:8px;align-items:flex-start;margin:0;cursor:pointer">
                        <input type="radio" name="ia_proveedor" value="<?= $valorModo ?>" <?= $iaPedido === $valorModo ? 'checked' : '' ?> style="width:auto;margin-top:3px">
                        <span><strong><?= $tituloModo ?></strong> — <span class="meta"><?= $textoModo ?></span></span>
                    </label>
                <?php endforeach; ?>
            </div>
            <?php if ($iaPedido === 'shadow'): ?>
                <p class="meta" style="margin-top:6px;color:var(--warn)">Ahora está en <strong>modo prueba</strong>: contesta Gemini y OpenAI piensa en paralelo sin mandar nada. Se cambia acá arriba o en «Técnico».</p>
            <?php endif; ?>
            <?php if ($iaPedido !== 'gemini' && !$hayKeyOpenai): ?>
                <p class="meta" style="margin-top:6px;color:var(--warn)">Elegiste <?= $iaPedido === 'shadow' ? 'la prueba' : 'OpenAI' ?>, pero sin key el bot sigue con Gemini.</p>
            <?php endif; ?>

            <?= $quePasa('solo_bienvenida', 'Solo saludar (el resto lo contestás vos)',
                'Saluda al que escribe por primera vez y no contesta más. Formularios, demos, plantillas y avisos siguen igual.', !empty($cfg['solo_bienvenida'])) ?>
            <?= $quePasa('postprecio_activo', 'Contestar las dudas de siempre después del precio y de la demo',
                'Lo que no está aprobado (pagos, excepciones, temas nuevos) te lo deja a vos, sin mandarle nada al cliente.', !empty($cfg['postprecio_activo'])) ?>
            <?= $quePasa('bot_hasta_demo', 'Seguir la charla hasta entregar la demo',
                'Con los datos de la demo recibidos no se apaga: acusa lo que el cliente sigue mandando (fotos, logo, más info) y contesta lo simple, así esos chats no te quedan sin leer. Lo que no sabe te lo pasa. Al presentar la demo la tomás vos.', !array_key_exists('bot_hasta_demo', (array)$cfg) || !empty($cfg['bot_hasta_demo'])) ?>
            <?= $quePasa('bot_postdemo_activo', 'Seguir la charla después de la demo',
                'Con el flujo comercial en Automático: pregunta qué modelo le gustó, manda el link de pago y anota los cambios. Si escribís vos, se pausa.', !empty($cfg['bot_postdemo_activo'])) ?>
            <?= $quePasa('pagos_auto', 'Reconocer solo los pagos de Mercado Pago',
                'Cruza los cobros de los últimos 3 días con los chats; lo dudoso queda en «pagos sin asignar» de Clientes.', !empty($cfg['pagos_auto'])) ?>
            <?= $quePasa('onboarding_activo', 'Pedir por el chat lo que falta para la web después del pago',
                'De a una cosa: modelo, email del panel, logo y fotos, cambios. Si escribís vos, se pausa.', !empty($cfg['onboarding_activo'])) ?>
            <?= $quePasa('datos_por_chat', 'Pedir los datos de la demo por el chat (sin el link del formulario)',
                'Cuando acepta la demo le pide los datos en el chat y con la respuesta arma el prospecto solo. Destildado, vuelve el link de gokywebs.com/form/.', !array_key_exists('datos_por_chat', (array)$cfg) || !empty($cfg['datos_por_chat'])) ?>
            <p class="meta" style="margin:4px 0 0 22px">Con los datos leídos espera <input type="number" name="datos_demo_espera_min" value="<?= (int)wabot_datos_demo_espera_min($cfg) ?>" min="0" max="120" style="width:7ch;display:inline-block;padding:2px 6px"> minutos sin que el cliente escriba antes de armar la ficha, por si manda los datos de a poco (10-nov). Con 30 o más le acusa recibo la primera vez y solo un «eso es todo» la arma antes (un «ok» o «gracias» no); con menos, también un «listo»; con 0, siempre al instante. El cron pasa cada 5 minutos.</p>

            <?php /* Las explicaciones largas de antes (4-nov): no se borraron, quedaron acá plegadas. */ ?>
            <details class="plegable" style="margin-top:14px">
                <summary class="meta">Cómo funciona cada uno, en detalle</summary>
                <p class="meta" style="margin-top:8px"><strong>Quién piensa las respuestas:</strong> entender a qué se dedica, qué necesita, contestar dudas y decidir cuándo cotizar. El precio, la oferta del primer diseño y el silencio de después salen siempre con los textos fijos, en los tres modos (Gemini, OpenAI y el modo prueba de «Técnico»).</p>
                <p class="meta" style="margin-top:8px"><strong>Solo saludar:</strong> el bot saluda al que escribe por primera vez y después no contesta más. Formularios, demos, plantillas y avisos automáticos siguen igual. Destildado vuelve a conversar como antes.</p>
                <p class="meta" style="margin-top:8px"><strong>Dudas después del precio y de la demo:</strong> los pagos recibidos, las excepciones y los temas nuevos pasan a vos sin enviar un mensaje. El control manual se mantiene hasta que enciendas el bot en ese chat.</p>
                <p class="meta" style="margin-top:8px"><strong>Después de la demo:</strong> con el flujo comercial en Automático, el bot sigue después del formulario completo y de la demo: contesta lo simple hasta que llega la demo, pregunta cuál de los dos modelos le gustó, toma la elección, manda el link de pago de la modalidad elegida (o los datos de transferencia si no quiere Mercado Pago), anota los cambios que pide y contesta las dudas habituales. «Ya pagué» o el comprobante: le confirma que lo revisamos y te avisa. Llamadas, nombre, reclamos o algo fuera de libreto siguen yendo a vos en silencio. Si vos escribís en el chat, el bot se pausa como siempre. Destildado, el formulario completo apaga el bot y Presentar te deja la charla, como hasta ahora.</p>
                <p class="meta" style="margin-top:8px"><strong>Pagos de Mercado Pago:</strong> cada vez que corre el cron, mira los cobros aprobados de los últimos 3 días (señas, pagos únicos, suscripciones y transferencias al CVU) y los cruza con los chats: por la referencia del link (<code>?c=</code>), o por el mismo monto que un link mandado a un solo chat en 72 h cuando el cliente avisó que pagó. Lo confirmado pasa a Cliente, avisa a Meta y te avisa; lo dudoso queda en «pagos sin asignar» de la pestaña Clientes. Destildado, los pagos los asignás a mano desde esa pestaña.</p>
                <p class="meta" style="margin-top:8px"><strong>Datos para la web:</strong> con el pago confirmado, el bot pide de a una cosa: el modelo (1, 2 o una mezcla) si no lo eligió, el email del panel si la web tiene login, el logo y las fotos, y los cambios. Nunca pide datos de factura ni dominios. Si vos escribís en el chat, se pausa; «Que siga el bot» en la ficha lo retoma. Destildado, el pago confirmado le manda tu «Genial, recibido…» y el bot se calla en esa charla.</p>
            </details>
        </div>

        <details class="card plegable ajustes-tecnico">
            <summary><strong>Técnico</strong> <span class="meta">— modelos, modo prueba, flujo comercial y revisión de las charlas</span></summary>

            <h3 style="margin:16px 0 6px">Modo prueba (shadow)</h3>
            <label style="display:flex;gap:8px;align-items:flex-start;margin:0;cursor:pointer">
                <input type="radio" name="ia_proveedor" value="shadow" <?= $iaPedido === 'shadow' ? 'checked' : '' ?> style="width:auto;margin-top:3px">
                <span><strong>Prueba</strong> — <span class="meta">Contesta Gemini, como siempre, y OpenAI piensa en paralelo lo que habría contestado, sin mandarlo. Se compara en la pestaña <a href="admin.php?tab=ia">IA</a>. Para salir, elegí Gemini u OpenAI en «Qué hace el bot».</span></span>
            </label>

            <h3 style="margin:18px 0 6px">Flujo comercial nuevo</h3>
            <p class="meta" style="margin-top:0">Un solo criterio antes y después del precio, hasta el formulario (plan del 9-oct): entiende la charla con contexto, redacta una propuesta breve para ese negocio, manda los planes con el bloque aprobado y la oferta de la demo, contesta las dudas habituales y, con el sí, el formulario. Los precios y los textos fijos siguen saliendo del sistema. Los casos especiales (CRM, funciones no aprobadas, problemas con el formulario) quedan para Pablo con el motivo a la vista, sin avisarle nada al cliente.</p>
            <div style="display:grid;gap:8px;margin-top:8px">
                <?php foreach ([
                    'off' => ['Apagado', 'Como hasta ahora: la bienvenida y lo que ya había.'],
                    'sugerencias' => ['Sugerencias', 'El bot solo da la bienvenida. Por cada mensaje del cliente prepara la respuesta que mandaría y la ves arriba del cuadro de escribir: la mandás, la editás o la descartás. Nada sale solo.'],
                    'auto' => ['Automático', 'Contesta solo con el flujo nuevo. Se activa recién después de revisar las sugerencias; se puede volver a Sugerencias en cualquier momento.'],
                ] as $valorFlujo => [$tituloFlujo, $textoFlujo]): ?>
                    <label style="display:flex;gap:8px;align-items:flex-start;margin:0;cursor:pointer">
                        <input type="radio" name="flujo_comercial" value="<?= $valorFlujo ?>" <?= wabot_flujo_comercial($cfg) === $valorFlujo ? 'checked' : '' ?> style="width:auto;margin-top:3px">
                        <span><strong><?= $tituloFlujo ?></strong> — <span class="meta"><?= $textoFlujo ?></span></span>
                    </label>
                <?php endforeach; ?>
            </div>

            <h3 style="margin:18px 0 6px">Revisión de las charlas</h3>
            <div class="fila" style="gap:18px;align-items:flex-end">
                <label style="display:flex;align-items:center;gap:7px;margin:0;cursor:pointer">
                    <input type="checkbox" name="revision_activa" value="1" <?= wabot_revision_activa($cfg) ? 'checked' : '' ?> style="width:auto">
                    Revisar cada media hora lo que contestó el bot
                </label>
                <div>
                    <label>Gasto máximo por día (US$)</label>
                    <input type="number" name="revision_gasto_max_usd" min="0" max="50" step="0.5" value="<?= wabot_revision_tope_usd($cfg) > 0 ? $e((string)wabot_revision_tope_usd($cfg)) : '' ?>" placeholder="sin tope" style="width:90px">
                </div>
            </div>
            <p class="meta" style="margin-top:6px">A las y cuarto y menos cuarto, GPT lee las charlas donde el bot escribió algo nuevo, con las mismas reglas que tiene el bot, y marca lo que corregirías vos. No le manda nada a nadie: lo que encuentra está en la pestaña <a href="admin.php?tab=revision">Revisión</a> y, si es grave, te suena el celular. Gasto máximo vacío = sin tope; si ponés uno y se llega, lo que falta se revisa al día siguiente.</p>
            <p class="meta" style="margin-top:10px">Key de OpenAI:
                <?= $hayKeyOpenai ? '<span style="color:var(--ac)">cargada</span>' : '<span style="color:var(--bad)">falta</span> — va en <code>config/wabot-config.php</code> como <code>WABOT_OPENAI_KEY</code> (o en la variable de entorno <code>OPENAI_API_KEY</code>). Nunca en el panel ni en el código.' ?>
            </p>

            <h3 style="margin:18px 0 6px">Modelo de OpenAI</h3>
            <div class="fila" style="gap:14px;flex-wrap:wrap;align-items:flex-end">
                <div>
                    <label>Modelo</label>
                    <select name="openai_modelo_sugerido" style="max-width:420px">
                        <?php foreach ($sugeridos as $claveSug => $labelSug): ?>
                            <option value="<?= $e($claveSug) ?>" <?= $claveSug === $modeloOpenaiActual ? 'selected' : '' ?>><?= $e($labelSug) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div>
                    <label>U otro (escribí el nombre exacto)</label>
                    <input type="text" name="openai_modelo_otro" value="<?= isset($sugeridos[$modeloOpenaiActual]) ? '' : $e($modeloOpenaiActual) ?>" placeholder="ej. gpt-6-sol" style="width:200px" autocomplete="off">
                </div>
                <div>
                    <label>Cuánto piensa antes de contestar</label>
                    <select name="openai_esfuerzo">
                        <?php foreach (['none' => 'Nada (lo más rápido)', 'low' => 'Poco (recomendado)', 'medium' => 'Medio (más lento)', 'high' => 'Mucho (lento y caro)'] as $v => $l): ?>
                            <option value="<?= $v ?>" <?= wabot_openai_esfuerzo($cfg) === $v ? 'selected' : '' ?>><?= $l ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>
            <?php $sombraGuardada = $cfg['openai_revisor_sombra'] ?? null; ?>
            <div class="fila" style="gap:14px;flex-wrap:wrap;margin-top:12px;align-items:flex-end">
                <div><label>Modelo del revisor de cada respuesta</label><input type="text" name="openai_modelo_revisor" value="<?= $e((string)($cfg['openai_modelo_revisor'] ?? '')) ?>" placeholder="el mismo" style="width:170px" autocomplete="off"></div>
                <div><label>Revisor en sombra (solo compara)</label><input type="text" name="openai_revisor_sombra" value="<?= $e((string)($sombraGuardada ?? '')) ?>" placeholder="apagado" style="width:170px" autocomplete="off"></div>
            </div>
            <p class="meta" style="margin-top:6px">El revisor lee cada respuesta del flujo comercial antes de que salga. Vacío = el mismo modelo de arriba. La sombra revisa lo mismo con otro modelo cuando el cliente ya tiene su respuesta, sin decidir nada, para comparar en la pestaña <a href="admin.php?tab=ia">IA</a> si un modelo más barato alcanza. Vacío = apagada.</p>
            <div class="fila" style="gap:14px;flex-wrap:wrap;margin-top:12px;align-items:flex-end">
                <div><label>Mensajes por respuesta (máx.)</label><input type="number" name="ia_max_mensajes" min="1" max="3" value="<?= (int)wabot_ia_numero($cfg, 'ia_max_mensajes', 2, 1, 3) ?>" style="width:90px"></div>
                <div><label>Mensajes de la charla que lee</label><input type="number" name="ia_historial" min="4" max="60" value="<?= (int)wabot_ia_numero($cfg, 'ia_historial', 16, 4, 60) ?>" style="width:90px"></div>
                <div><label>Tope de tokens por respuesta</label><input type="number" name="openai_max_tokens" min="300" max="8000" value="<?= (int)wabot_ia_numero($cfg, 'openai_max_tokens', 1600, 300, 8000) ?>" style="width:100px"></div>
                <div><label>Segundos de espera máxima</label><input type="number" name="openai_timeout" min="5" max="60" value="<?= (int)wabot_ia_numero($cfg, 'openai_timeout', 25, 5, 60) ?>" style="width:90px"></div>
            </div>
            <p class="meta" style="margin-top:8px">Lo más viejo de la charla no se manda entero: va resumido con lo que dijo el cliente, más la ficha (rubro, qué vende, qué quiere lograr). Así no crece el costo en charlas largas y no se le vuelve a preguntar lo que ya dijo.</p>
            <details style="margin-top:8px">
                <summary class="meta" style="cursor:pointer">Precios para estimar el costo (dólares por millón de tokens)</summary>
                <p class="meta">Vacío = los precios oficiales que trae el bot para ese modelo<?php $pOf = wabot_openai_precios()[$modeloOpenaiActual] ?? null; echo $pOf ? " (para $modeloOpenaiActual: entrada {$pOf[0]}, en caché {$pOf[1]}, escritura de caché " . ($pOf[3] ?? $pOf[0]) . ", salida {$pOf[2]})" : ''; ?>. Cargalos a mano solo si OpenAI los cambia o usás otro modelo.</p>
                <div class="fila" style="gap:14px;flex-wrap:wrap">
                    <div><label>Entrada</label><input type="text" name="openai_precio_entrada" value="<?= $e((string)($cfg['openai_precio_entrada'] ?? '')) ?>" style="width:90px"></div>
                    <div><label>Entrada en caché</label><input type="text" name="openai_precio_cache" value="<?= $e((string)($cfg['openai_precio_cache'] ?? '')) ?>" style="width:90px"></div>
                    <div><label>Salida</label><input type="text" name="openai_precio_salida" value="<?= $e((string)($cfg['openai_precio_salida'] ?? '')) ?>" style="width:90px"></div>
                </div>
            </details>

            <h3 style="margin:18px 0 6px">Modelo de Gemini</h3>
            <p class="meta" style="margin-top:0">Lee las fotos, los audios y los archivos en los tres modos, clasifica en el modo Gemini y es el respaldo cuando OpenAI falla. Los de más abajo entienden mejor, pero cuestan más por mensaje.</p>
            <select name="gemini_modelo" style="margin-top:10px;max-width:420px">
                <?php $modeloActual = wabot_gemini_modelo($cfg); ?>
                <?php foreach (wabot_gemini_modelos() as $claveModelo => $labelModelo): ?>
                    <option value="<?= $e($claveModelo) ?>" <?= $claveModelo === $modeloActual ? 'selected' : '' ?>><?= $e($labelModelo) ?></option>
                <?php endforeach; ?>
            </select>
        </details>
        <div class="card">
            <h2 style="margin-top:0">Atribución de anuncios (API de conversiones)</h2>
            <p class="meta" style="margin-top:0">Le avisa a Meta cuándo un clic en un anuncio terminó en algo real: un boceto cerrado o una demo entregada. Sin esto Meta no sabe qué clic sirvió, optimiza hacia un evento que nunca ve y termina mostrando el anuncio a cualquiera — es lo que hacía que la campaña marcara 0 resultados con todo el presupuesto gastado.</p>
            <p class="meta">El conjunto de datos tiene que ser el de la <strong>cuenta de WhatsApp</strong> («Gokywebs Event Data»), no el del píxel: con el del píxel Meta rechaza todos los eventos. Con el token vacío se usa el de WhatsApp, que es el que tiene permiso sobre ese conjunto. Sin identificador no se manda nada.</p>
            <div class="fila" style="margin-top:12px;gap:14px;flex-wrap:wrap">
                <label style="flex:1 1 220px">Identificador del conjunto de datos
                    <input type="text" name="capi_dataset_id" value="<?= $e($cfg['capi_dataset_id'] ?? '') ?>" placeholder="Solo números">
                </label>
                <label style="flex:1 1 260px">Token de acceso
                    <input type="password" name="capi_token" value="" placeholder="<?= trim((string)($cfg['capi_token'] ?? '')) !== '' ? 'Ya cargado — escribí uno nuevo para cambiarlo' : (wabot_capi_token($cfg) !== '' ? 'Vacío: se usa el token de WhatsApp' : 'Pegá el token acá') ?>" autocomplete="off">
                </label>
                <label style="flex:1 1 220px">Id de la cuenta de WhatsApp (WABA)
                    <input type="text" name="capi_waba_id" value="<?= $e($cfg['capi_waba_id'] ?? '') ?>" placeholder="<?= wabot_waba_id($cfg) !== '' ? 'Detectado: ' . $e(wabot_waba_id($cfg)) : 'Lo anota solo el webhook' ?>">
                </label>
            </div>
            <p class="meta" style="margin-top:6px">Meta exige el id de la cuenta de WhatsApp en cada evento (desde el 1-nov los rechazaba sin él). Lo toma solo del primer mensaje que llega; cargalo a mano únicamente si el estado sigue diciendo que falta (WhatsApp Manager → Configuración de la cuenta → Identificador de la cuenta de WhatsApp Business).</p>
            <p class="meta" style="margin-top:8px">Estado: <strong><?= (trim((string)($cfg['capi_dataset_id'] ?? '')) !== '' && wabot_capi_token($cfg) !== '')
                ? (wabot_waba_id($cfg) !== '' ? 'activo (cuenta de WhatsApp ' . $e(wabot_waba_id($cfg)) . ')' : 'falta el id de la cuenta de WhatsApp: no se manda nada hasta que llegue un mensaje o lo cargues')
                : 'sin configurar (no se manda nada)' ?></strong></p>
        </div>
        <div class="card">
            <h2 style="margin-top:0">Gasto en publicidad (API de Marketing)</h2>
            <p class="meta" style="margin-top:0">Lee de Meta lo que se gastó cada día y lo pone solo en <strong>Inversión</strong> del admin, semana por semana (× 1,23 por los impuestos, igual que lo que cargás a mano), y el gasto de cada anuncio en <strong>Por anuncio</strong>. Una semana que cargaste a mano queda con tu número.</p>
            <p class="meta">El token de la API de conversiones no sirve para esto: hace falta uno con el permiso <strong>ads_read</strong>. Se saca en <strong>business.facebook.com → Configuración del negocio → Usuarios del sistema</strong>: al usuario del sistema le asignás la cuenta publicitaria (ver rendimiento) y generás un token con <strong>ads_read</strong> que no venza.</p>
            <div class="fila" style="margin-top:12px;gap:14px;flex-wrap:wrap">
                <label style="flex:1 1 220px">Cuenta publicitaria
                    <input type="text" name="meta_ads_cuenta" value="<?= $e(wabot_meta_ads_cuenta($cfg)) ?>" placeholder="Solo números" inputmode="numeric">
                </label>
                <label style="flex:1 1 260px">Token con ads_read
                    <input type="password" name="meta_ads_token" value="" placeholder="<?= wabot_meta_ads_configurado($cfg) ? 'Ya cargado — escribí uno nuevo para cambiarlo' : 'Pegá el token acá' ?>" autocomplete="off">
                </label>
            </div>
            <?php
                $metaCache = wabot_meta_gasto_leer_cache();
                $metaEstado = 'sin token (Inversión sigue con lo que cargás a mano)';
                if (wabot_meta_ads_configurado($cfg)) {
                    if (!empty($metaCache['error'])) {
                        $metaEstado = '⚠ ' . $metaCache['error'];
                    } elseif (!empty($metaCache['actualizado'])) {
                        $metaSemanas = wabot_meta_gasto_semanas((array)($metaCache['dias'] ?? []));
                        $metaEstaSemana = $metaSemanas[wabot_meta_gasto_domingo(date('Y-m-d'))] ?? 0;
                        $metaEstado = 'anda · leído el ' . date('d/m H:i', (int)$metaCache['actualizado'])
                            . ' · esta semana va $' . number_format($metaEstaSemana, 0, ',', '.') . ' sin impuestos';
                    } else {
                        $metaEstado = 'cargado, se lee la próxima vez que abras Inversión';
                    }
                }
            ?>
            <p class="meta" style="margin-top:8px">Estado: <strong><?= $e($metaEstado) ?></strong></p>
        </div>
        <div class="card">
            <h2 style="margin-top:0">Avisos automáticos</h2>
            <div class="fila" style="gap:18px;align-items:flex-end;margin-top:12px">
                <div>
                    <label title="Los seguimientos, incluidos los pedidos de datos, esperan al menos estas horas desde el último mensaje del cliente.">Mínimo de horas antes de un aviso (sin fecha acordada)</label>
                    <input type="number" name="seguimiento_min_horas" min="24" max="720" step="0.5" value="<?= $e((string)($cfg['seguimiento_min_horas'] ?? 24)) ?>" style="width:100px">
                </div>
                <div>
                    <label title="Si dijo que lo va a pensar o a hablar con otra persona («lo hablo con mi socio y te aviso»), durante estos días no le sale ningún aviso automático.">Días sin avisos si lo está evaluando</label>
                    <input type="number" name="seguimiento_evaluando_dias" min="0" max="60" step="0.5" value="<?= $e((string)($cfg['seguimiento_evaluando_dias'] ?? 3)) ?>" style="width:100px">
                </div>
            </div>
            <div class="fila" style="gap:18px;align-items:flex-end;margin-top:12px">
                <label style="display:flex;align-items:center;gap:7px;margin:0;cursor:pointer">
                    <input type="checkbox" name="form_confirmacion_activo" value="1" <?= !empty($cfg['form_confirmacion_activo']) ? 'checked' : '' ?> style="width:auto">
                    Confirmar que llegó el formulario
                </label>
                <div>
                    <label>Minutos desde que lo completa</label>
                    <input type="number" name="form_confirmacion_minutos" min="1" max="60" step="1" value="<?= $e((string)($cfg['form_confirmacion_minutos'] ?? 5)) ?>" style="width:100px">
                </div>
            </div>
            <p class="meta" style="margin-top:8px">"<?= $e((string)($cfg['form_confirmacion'] ?? '')) ?>" — una vez por formulario, solo si en ese tiempo el cliente no escribió nada más y nadie le contestó, con la ventana de 24 h abierta.</p>
            <div class="fila" style="gap:18px;align-items:flex-end;margin-top:12px">
                <label style="display:flex;align-items:center;gap:7px;margin:0;cursor:pointer">
                    <input type="checkbox" name="form_recordatorio_activo" value="1" <?= !empty($cfg['form_recordatorio_activo']) ? 'checked' : '' ?> style="width:auto">
                    Preguntar si pudo completar el formulario
                </label>
                <div>
                    <label>Horas desde que se le mandó el link</label>
                    <input type="number" name="form_recordatorio_horas" min="1" max="23" step="0.5" value="<?= $e((string)($cfg['form_recordatorio_horas'] ?? 12)) ?>" style="width:100px">
                </div>
            </div>
            <label style="display:flex;align-items:center;gap:7px;margin:12px 0 0;cursor:pointer">
                <input type="checkbox" name="oferta_entrega_seguimiento_activo" value="1" <?= !empty($cfg['oferta_entrega_seguimiento_activo']) ? 'checked' : '' ?> style="width:auto">
                Si lo último fue la oferta de la primera entrega y no contestó, a las 23 h: "<?= $e((string)($cfg['oferta_entrega_seguimiento'] ?? '')) ?>"
            </label>
            <p class="meta" style="margin-top:8px">"<?= $e((string)($cfg['form_recordatorio'] ?? '')) ?>" — una vez por link, si todavía no lo completó, en horario de contacto y con la ventana de 24 h abierta. Nunca salen dos avisos automáticos al mismo cliente con menos de 12 h de diferencia.</p>
            <p class="meta" style="margin-top:8px">Un solo mensaje antes de que Meta cierre la ventana de 24 h, que es la última oportunidad de escribirle sin plantilla: al que vio el precio, siguió hablando y no pidió la demo, la última llamada; al que escribió y no llegó al precio, "queríamos saber si seguías con interés…" con el portfolio (si no se lo pasamos antes). Si la marca cae de noche, se adelanta al horario de contacto.</p>
            <div class="fila" style="margin-top:14px;gap:18px;align-items:flex-end">
                <div>
                    <label>Horas sin respuesta tras presentar la demo</label>
                    <input type="number" name="presentadas_sin_respuesta_horas" min="1" max="720" step="1" value="<?= $e((string)($cfg['presentadas_sin_respuesta_horas'] ?? 48)) ?>" style="width:100px">
                </div>
                <div>
                    <label>Horario de contacto (hora argentina), desde las</label>
                    <input type="number" name="seguimiento_hora_desde" min="0" max="23" step="1" value="<?= $e((string)($cfg['seguimiento_hora_desde'] ?? 8)) ?>" style="width:70px">
                    <span class="meta">hasta las</span>
                    <input type="number" name="seguimiento_hora_hasta" min="0" max="24" step="1" value="<?= $e((string)($cfg['seguimiento_hora_hasta'] ?? 20)) ?>" style="width:70px">
                </div>
            </div>
            <p class="meta" style="margin-top:8px">Pasadas esas horas sin que el cliente conteste nada, la charla pasa al filtro "Se enfriaron" de Conversaciones para que la recuperes a mano. El horario de contacto es la franja en la que pueden salir los avisos automáticos: 8 y 20 significan de 08:00 a 19:59. Requiere que Hostinger ejecute <code>wabot/seguimiento.php</code> por cron.</p>
        </div>
        <div class="card">
            <h2 style="margin-top:0">Plantillas de WhatsApp</h2>
            <p class="meta" style="margin-top:0">Las plantillas deben estar aprobadas por Meta. El cron revisa a las 18 h de Argentina: la demo a las 72 h sin respuesta y el interesado a los 4 días del último mensaje de cualquiera de los dos. También podés enviarlas manualmente desde el chat o Seguimientos. Los chats anteriores a esta automatización no se envían en bloque.</p>
            <?php $plantillasLabels = [
                'confirmacion_demo_48h' => 'Seguimiento de la demo · 72 h',
                'seguimiento_interesado' => 'Seguimiento interesado · Marketing',
                'saludo' => 'Saludo · Marketing (solo a mano desde el chat)',
                'renovacion_por_fuera' => 'Renovación del plan mensual · Utilidad (pagan por afuera)',
                'recordatorio_pago_previo' => 'Recordatorio 2 días antes del cobro, con link de pago · Utilidad (pagan por afuera)',
                'recordatorio_pago_pendiente' => 'Recordatorio a los 2 días sin pago, con link de pago · Utilidad (pagan por afuera)',
                'cobro_rechazado' => 'Cobro rechazado de la suscripción · Utilidad (suscriptores de Mercado Pago)',
                'cobro_rechazado_ultimo' => 'Último intento de cobro: pagar por transferencia · Utilidad (suscriptores de Mercado Pago)',
                'suscripcion_cancelada' => 'Baja de la suscripción: ¿seguir por otro medio? · Utilidad (suscriptores de Mercado Pago)',
                'pago_recibido' => 'Pago recibido · Utilidad (suscripción o por afuera)',
                'aviso_pago_48h' => 'Aviso de pago pendiente, una semana para pagar · Utilidad (por afuera o suscripción cancelada)',
                'aviso_baja_manana' => 'Aviso de que mañana se da de baja el servicio · Utilidad (por afuera o suscripción)',
                'servicio_dado_de_baja' => 'Web dada de baja (se reactiva con el pago) · Marketing',
                'reporte_mensual_web' => 'Resumen mensual de la web · Utilidad (todos los de mantenimiento)',
                'web_caida_resuelta' => 'Web caída y resuelta · Utilidad (todos los de mantenimiento)',
                'aviso_cambios_mes' => 'Aviso mensual: ¿necesita algún cambio? · Utilidad (plan mensual que no usó el cambio del mes)',
                'aviso_cambios_navidad' => 'Aviso mensual de diciembre: cambio + diseño navideño · Utilidad (reemplaza al de arriba del 1 al 22 de diciembre)',
                'aviso_pablo' => 'Aviso a Pablo fuera de las 24 h · Utilidad (va a tu número, no a clientes)',
                'presentar_demo' => 'Demo con la ventana de 24 h cerrada · Utilidad',
            ];
            $plantillasVariables = [
                'renovacion_por_fuera' => '{{1}} nombre, {{2}} negocio, {{3}} monto',
                'recordatorio_pago_previo' => '{{1}} nombre, {{2}} fecha del cobro, {{3}} negocio, {{4}} monto; botón de URL gokywebs.com/pago/?p={{1}} (monto-código)',
                'recordatorio_pago_pendiente' => '{{1}} nombre, {{2}} negocio, {{3}} monto, {{4}} fecha del cobro; botón de URL gokywebs.com/pago/?p={{1}} (monto-código)',
                'cobro_rechazado' => '{{1}} nombre, {{2}} negocio, {{3}} monto',
                'cobro_rechazado_ultimo' => '{{1}} nombre, {{2}} negocio, {{3}} monto',
                'suscripcion_cancelada' => '{{1}} nombre, {{2}} negocio, {{3}} activo hasta (dd/mm/aaaa)',
                'pago_recibido' => '{{1}} nombre, {{2}} monto, {{3}} negocio, {{4}} al día hasta (dd/mm/aaaa)',
                'aviso_pago_48h' => '{{1}} nombre, {{2}} negocio, {{3}} monto',
                'aviso_baja_manana' => '{{1}} nombre, {{2}} negocio, {{3}} monto',
                'servicio_dado_de_baja' => '{{1}} nombre, {{2}} negocio',
                'reporte_mensual_web' => '{{1}} nombre, {{2}} mes, {{3}} negocio, {{4}} disponibilidad, {{5}} visitas (sin errores desde el 1-dic: plantilla resumen_mensual_web)',
                'web_caida_resuelta' => '{{1}} nombre, {{2}} negocio, {{3}} desde ("hoy a las 15:00"), {{4}} hasta ("a las 15:30")',
                'aviso_cambios_mes' => '{{1}} nombre, {{2}} negocio',
                'aviso_cambios_navidad' => '{{1}} nombre, {{2}} negocio',
                'aviso_pablo' => '{{1}} el título del aviso (quién escribió, pago confirmado…), {{2}} el detalle en un renglón; botón de URL con la clave del chat al final (admin.php?tab=conversaciones&ver={{1}})',
                'presentar_demo' => '{{1}} negocio, {{2}} slug de la demo (el link gokywebs.com/demo/{{2}} va en el cuerpo, sin botón)',
            ];
            $plantillasCuando = [
                'renovacion_por_fuera' => 'Automática el día del cobro (de 10 a 20 h), del segundo pago en adelante y si no lo marcaste pagado antes',
                'recordatorio_pago_previo' => 'Automática 2 días antes del cobro (o 1, si ese día no pudo salir), del segundo pago en adelante y si no lo marcaste pagado antes. Se prende sola cuando Meta la aprueba',
                'recordatorio_pago_pendiente' => 'Automática a los 2 días del cobro si sigue sin pago (haya prometido o no). El aviso de los 7 días sigue igual. Se prende sola cuando Meta la aprueba',
                'cobro_rechazado' => 'Automática con el primer intento rechazado de Mercado Pago de una renovación (de 10 a 20 h), una sola vez por cobro',
                'cobro_rechazado_ultimo' => 'Automática con el último reintento rechazado de Mercado Pago (el 4.º) de una renovación (de 10 a 20 h). A los 2 días sin pago sale el aviso de pago pendiente; a la semana, te avisa para darla de baja',
                'aviso_pago_48h' => 'Automática: a los 7 días del recordatorio sin pago (por afuera), a los 2 días del último intento de MP sin pago, o el día que vence lo pago de una suscripción cancelada. A la semana sin pago, te avisa para darla de baja',
                'aviso_baja_manana' => 'Automática 24 h antes de que te llegue «no pagó, dar de baja» (si faltan menos de 6 h, ya no sale). Si encuentra el pago en Mercado Pago no la manda y el «dar de baja» no llega. Se prende sola cuando Meta la aprueba',
                'servicio_dado_de_baja' => 'Automática al anotar la web en Bajas (cualquier baja), una vez por baja',
                'suscripcion_cancelada' => 'Automática cuando el cliente cancela la suscripción de Mercado Pago y todavía tiene el servicio pago (de 10 a 20 h)',
                'pago_recibido' => 'Automática cuando Mercado Pago cobra una renovación o cuando marcás «💵 Pagó» a uno que paga por afuera (de 10 a 20 h)',
                'reporte_mensual_web' => 'Automática desde el día 1 de cada mes (de 10 a 20 h), con el mes anterior',
                'web_caida_resuelta' => 'Automática cuando la web vuelve tras una caída de 20 min o más (de 10 a 20 h, una por día)',
                'aviso_cambios_mes' => 'Automática a los 20 días de arrancar el ciclo del plan mensual (de 10 a 20 h), solo si no tildaste «Cambio del mes»; una por ciclo. Hay que crearla en Meta y prenderla acá cuando la aprueben',
                'aviso_cambios_navidad' => 'Del 1 al 22 de diciembre sale esta en lugar del aviso mensual (si está activa; si no, sale la de siempre). Necesita también prendido el aviso mensual de arriba',
                'aviso_pablo' => 'Automática con cada aviso (mensaje sin contestar, pago, revisión…), solo si pasaron más de 24 h desde tu último mensaje al bot (si no, va como texto)',
                'presentar_demo' => 'Al presentar (botón o automático), cuando la ventana de 24 h está cerrada: el número del formulario que nunca escribió o el que escribió hace más de 24 h',
            ]; ?>
            <?php foreach ($plantillasLabels as $clavePlant => $labelPlant): $p = (array)($cfg['plantillas'][$clavePlant] ?? []); ?>
                <div class="fila" style="margin-top:14px;gap:14px;align-items:flex-end;flex-wrap:wrap">
                    <div style="min-width:280px">
                        <label><?= $e($labelPlant) ?></label>
                        <input type="text" name="plantilla_<?= $e($clavePlant) ?>_nombre" placeholder="nombre_exacto_de_la_plantilla" value="<?= $e((string)($p['nombre'] ?? '')) ?>" style="width:100%">
                    </div>
                    <div><label>Idioma</label><input type="text" name="plantilla_<?= $e($clavePlant) ?>_idioma" value="<?= $e((string)($p['idioma'] ?? 'es_AR')) ?>" style="width:90px"></div>
                    <?php if ($clavePlant === 'seguimiento_interesado' || $clavePlant === 'saludo'): ?><span class="meta" style="margin-bottom:8px">Categoría en Meta: Marketing</span><?php endif; ?>
                    <?php if (isset($plantillasVariables[$clavePlant])): ?><span class="meta" style="margin-bottom:8px">Categoría en Meta: Utilidad · <?= $e($plantillasVariables[$clavePlant]) ?></span><?php endif; ?>
                    <label style="display:flex;align-items:center;gap:7px;margin:0 0 8px">
                        <input type="checkbox" name="plantilla_<?= $e($clavePlant) ?>_activa" <?= !empty($p['activa']) ? 'checked' : '' ?>>
                        Activa
                    </label>
                    <?php if ($clavePlant !== 'saludo'): ?>
                    <label style="display:flex;align-items:center;gap:7px;margin:0 0 8px">
                        <input type="checkbox" name="plantilla_<?= $e($clavePlant) ?>_automatico" <?= !array_key_exists('automatico', $p) || !empty($p['automatico']) ? 'checked' : '' ?>>
                        <?= $e($plantillasCuando[$clavePlant] ?? 'Automática a las 18 h') ?>
                    </label>
                    <?php endif; ?>
                </div>
                <div style="margin-top:8px">
                    <label>Texto aprobado en Meta (es lo que queda escrito en el chat)</label>
                    <textarea name="plantilla_<?= $e($clavePlant) ?>_texto" rows="5" style="width:100%"><?= $e((string)($p['texto'] ?? '')) ?></textarea>
                </div>
            <?php endforeach; ?>
        </div>
        <?php /* El único Guardar estaba al final de todo (4-nov): ahora es una barra fija
               abajo, como la de Respuestas rápidas, y se alcanza desde cualquier tarjeta. */ ?>
        <div class="rr-admin-acciones ajustes-guardar">
            <span class="meta" style="align-self:center">Los cambios de esta página se aplican al guardar.</span>
            <button>Guardar ajustes</button>
        </div>
        </form>
    <?php elseif ($tab === 'clientes'):
        /* Los chats de los clientes (1-nov, clientes.php): los que acaban de pagar y en qué etapa está su
         * web, los de mantenimiento cruzados con Firestore, y los pagos de MP que quedaron sin dueño. */
        $cliDatos = wabot_clientes_datos(isset($_GET['actualizar']));
        $cliFecha = function ($ts) { return (int)$ts > 0 ? gmdate('j/n H:i', (int)$ts - 3 * 3600) : '—'; };
        $cliPill = ['la sigue Pablo' => 'tipo', 'juntando datos' => 'pausa', 'listo para producción' => 'on', 'en producción' => 'tipo', 'entregada' => 'tipo'];
        $cliComo = ['suscripcion' => 'suscripción', 'checkout' => 'link de MP', 'transferencia' => 'transferencia', 'transferencia_mp' => 'transferencia desde MP', 'manual' => 'a mano'];
        $cliMotivo = ['sin_candidatos' => 'ningún chat recibió un link por ese monto en las últimas 72 h', 'ambiguo' => 'más de un chat recibió ese monto', 'sin_aviso' => 'el chat sugerido no avisó que pagó', 'ocupado' => 'el chat estaba ocupado'];
        $cliModalidades = ['mensual' => 'Plan mensual', 'anual' => 'Plan anual (seña)', 'unico' => 'Pago único (seña)', 'inicial' => 'Pago inicial + mensual'];
        // Los clientes del admin para «Es de un cliente» (3-nov), por nombre.
        $cliClientesOrden = [];
        foreach ((array)($cliDatos['mantenimiento'] ?? []) as $r) {
            $etq = trim($r['nombre'] . ($r['negocio'] !== '' ? ' · ' . $r['negocio'] : ''));
            if ($etq === '') continue;
            if ((int)$r['monto'] > 0) $etq .= ' (' . wabot_pagos_monto_texto((int)$r['monto']) . ')';
            $cliClientesOrden[] = ['id' => (string)$r['id'], 'etiqueta' => $etq];
        }
        usort($cliClientesOrden, function ($a, $b) { return strcasecmp($a['etiqueta'], $b['etiqueta']); });
        $cliChatLink = function ($clave) use ($e) { return $clave !== '' ? '<a href="admin.php?tab=conversaciones&ver=' . $e(rawurlencode($clave)) . '">Ver chat</a>' : '<span class="meta">sin chat</span>'; };
    ?>
        <p class="meta">Los chats de los clientes están en <a href="admin.php?tab=conversaciones">Conversaciones</a> → Clientes. Acá quedan los pagos sin asignar y las tablas.</p>
        <?php if ($cliDatos['sin_asignar']): ?>
        <div class="card">
            <h2 style="margin-top:0">Pagos sin asignar <span class="pill pausa"><?= count($cliDatos['sin_asignar']) ?></span></h2>
            <p class="meta">Entraron en Mercado Pago y el bot no pudo decir de quién son. Elegí de quién es. Si ya es cliente (una cuota, el saldo, el que paga por afuera), elegilo de la lista: sale de acá sin escribirle a nadie, y lo que entre después desde ese mail se asigna solo. Si es una venta nueva, elegí su chat (o escribí el número) y la modalidad: pasa a Cliente en el admin y el bot le pide lo que falta. Las transferencias bancarias llegan sin el nombre del que mandó: solo el monto y la hora.</p>
            <div class="tabla-scroll"><table>
                <tr><th>Cuándo</th><th>Monto</th><th>Cómo</th><th>Por qué quedó acá</th><th>De quién es</th><th></th></tr>
                <?php foreach ($cliDatos['sin_asignar'] as $p): ?>
                <tr>
                    <td><?= $e($cliFecha($p['ts'] ?? 0)) ?></td>
                    <td><strong><?= $e(wabot_pagos_monto_texto($p['monto'] ?? 0)) ?></strong></td>
                    <td><?= $e($cliComo[$p['tipo'] ?? ''] ?? (string)($p['tipo'] ?? '')) ?><?php if (!empty($p['email'])): ?><br><span class="meta"><?= $e($p['email']) ?></span><?php endif; ?></td>
                    <td class="meta"><?= $e($cliMotivo[$p['motivo'] ?? ''] ?? (string)($p['motivo'] ?? '')) ?></td>
                    <td>
                        <?php /* Un solo desplegable (3-nov): el cliente del admin, o el chat de una venta nueva. */
                              $destinoSel = (string)($p['cliente_sugerido'] ?? '') !== '' ? 'cli:' . $p['cliente_sugerido'] : (!empty($p['sugeridos_info']) ? 'chat:' . $p['sugeridos_info'][0]['clave'] : ''); ?>
                        <form method="post" class="fila pago-asignar" style="gap:6px">
                            <input type="hidden" name="accion" value="pago_asignar"><input type="hidden" name="pago_id" value="<?= $e($p['id']) ?>">
                            <select name="destino" class="pago-destino" aria-label="De quién es" style="width:auto;max-width:300px">
                                <option value="">¿De quién es? Elegí…</option>
                                <?php if ($cliClientesOrden): ?>
                                <optgroup label="Ya es cliente (sale de la lista, sin escribirle)">
                                    <?php foreach ($cliClientesOrden as $cl): ?><option value="cli:<?= $e($cl['id']) ?>"<?= $destinoSel === 'cli:' . $cl['id'] ? ' selected' : '' ?>><?= $e($cl['etiqueta']) ?></option><?php endforeach; ?>
                                </optgroup>
                                <?php endif; ?>
                                <optgroup label="Venta nueva (confirma el pago en su chat)">
                                    <?php foreach ((array)($p['sugeridos_info'] ?? []) as $sg): ?><option value="chat:<?= $e($sg['clave']) ?>"<?= $destinoSel === 'chat:' . $sg['clave'] ? ' selected' : '' ?>><?= $e($sg['nombre']) ?></option><?php endforeach; ?>
                                    <option value="otro">Otro chat: escribo el número…</option>
                                </optgroup>
                            </select>
                            <input type="text" name="tel_otro" class="pago-otro" placeholder="Número del chat" aria-label="Número del chat" style="width:150px;padding:6px 8px">
                            <select name="modalidad" class="pago-modalidad" aria-label="Modalidad" style="width:auto">
                                <?php $sel = (string)($p['sugeridos_info'][0]['modalidad'] ?? (($p['tipo'] ?? '') === 'suscripcion' ? 'mensual' : '')); foreach ($cliModalidades as $k => $v): ?><option value="<?= $k ?>"<?= $k === $sel ? ' selected' : '' ?>><?= $e($v) ?></option><?php endforeach; ?>
                            </select>
                            <button class="sec" style="border-color:var(--ac);color:var(--ac)">Asignar</button>
                        </form>
                    </td>
                    <td><form method="post" onsubmit="return confirm('Sacar este pago de la lista? Queda anotado como que no es de ningún cliente.')"><input type="hidden" name="accion" value="pago_ignorar"><input type="hidden" name="pago_id" value="<?= $e($p['id']) ?>"><button class="sec">No es de nadie</button></form></td>
                </tr>
                <?php endforeach; ?>
            </table></div>
        </div>
        <script>
        /* El número y la modalidad solo hacen falta para una venta nueva (3-nov). */
        document.querySelectorAll('form.pago-asignar').forEach(f => {
            const destino = f.querySelector('.pago-destino');
            const otro = f.querySelector('.pago-otro');
            const modalidad = f.querySelector('.pago-modalidad');
            const pintar = () => {
                const v = destino.value;
                otro.hidden = v !== 'otro';
                modalidad.hidden = !(v === 'otro' || v.startsWith('chat:'));
            };
            destino.addEventListener('change', pintar);
            pintar();
            f.addEventListener('submit', ev => {
                const v = destino.value;
                if (v === '') { ev.preventDefault(); destino.focus(); return; }
                if ((v === 'otro' || v.startsWith('chat:')) && !confirm('Confirmar el pago en ese chat? Pasa a Cliente en el admin y el bot le pide lo que falta.')) ev.preventDefault();
            });
        });
        </script>
        <?php endif; ?>

        <div class="card">
            <div class="fila" style="justify-content:space-between">
                <h2 style="margin:0">Nuevos <span class="pill on"><?= count($cliDatos['nuevos']) ?></span></h2>
                <span class="meta">Datos de las <?= $e($cliFecha($cliDatos['ts'] ?? 0)) ?> · <a href="admin.php?tab=clientes&actualizar=1">Actualizar</a></span>
            </div>
            <p class="meta">Los chats con el pago confirmado. De fábrica el bot manda el «Genial, recibido…» y se calla: la web la seguís vos desde tu número. Si en Ajustes prendés «Pedir por el chat los datos para la web», el bot junta los datos (modelo, email del panel si hay login, logo y fotos, cambios) y la etapa pasa a listo para producción.</p>
            <?php if (!$cliDatos['nuevos']): ?><p class="meta">Todavía no hay ningún pago confirmado por el bot.</p><?php else: ?>
            <div class="tabla-scroll"><table>
                <tr><th>Cliente</th><th>Pagó</th><th>Modalidad</th><th>Etapa</th><th>Bot</th><th></th></tr>
                <?php foreach ($cliDatos['nuevos'] as $r): ?>
                <tr>
                    <td><strong><?= $e($r['nombre'] !== '' ? $r['nombre'] : ($r['negocio'] !== '' ? $r['negocio'] : $r['clave'])) ?></strong><?php if ($r['negocio'] !== '' && $r['negocio'] !== $r['nombre']): ?><br><span class="meta"><?= $e($r['negocio']) ?></span><?php endif; ?><?php if ($r['slug'] !== ''): ?><br><a class="meta" href="https://gokywebs.com/demo/<?= $e($r['slug']) ?>/" target="_blank" rel="noopener noreferrer">demo/<?= $e($r['slug']) ?></a><?php endif; ?></td>
                    <td><?= $e(wabot_pagos_monto_texto($r['pago_monto'])) ?><br><span class="meta"><?= $e($cliFecha($r['pago_cuando'])) ?> · <?= $e($cliComo[$r['pago_tipo']] ?? $r['pago_tipo']) ?></span><?php if ($r['pago_firestore'] !== 'ok'): ?><br><span class="meta" style="color:var(--warn)">no quedó en el admin</span><?php endif; ?></td>
                    <td><?= $e(wabot_pagos_modalidad_label($r['pago_modalidad'])) ?></td>
                    <td><span class="pill <?= $cliPill[$r['etapa']] ?? 'tipo' ?>"><?= $e($r['etapa']) ?></span></td>
                    <td class="meta"><?php if ($r['etapa'] === 'juntando datos'): ?><?= $r['onboarding_pausado'] ? 'pausado (lo seguís vos)' : ($r['onboarding_paso'] !== '' ? 'pidiendo: ' . $e($r['onboarding_paso']) : 'por arrancar') ?><?php else: ?>—<?php endif; ?></td>
                    <td><?= $cliChatLink($r['clave']) ?></td>
                </tr>
                <?php endforeach; ?>
            </table></div>
            <?php endif; ?>
        </div>

        <div class="card">
            <h2 style="margin-top:0">Mantenimiento <span class="pill tipo"><?= count($cliDatos['mantenimiento']) ?></span></h2>
            <p class="meta">Los clientes del admin (Firestore) con su plan, el dominio, cómo está la suscripción y el día de cobro, y el chat de cada uno si lo hay. Al final, los suscriptores de Mercado Pago sin ficha.</p>
            <?php if (!empty($cliDatos['error'])): ?><p class="meta" style="color:var(--bad)">No se pudo leer Firestore: <?= $e($cliDatos['error']) ?></p><?php endif; ?>
            <?php if ($cliDatos['mantenimiento']): ?>
            <div class="tabla-scroll"><table>
                <tr><th>Cliente</th><th>Plan</th><th>Dominio</th><th>Suscripción</th><th>Día de cobro</th><th></th></tr>
                <?php foreach ($cliDatos['mantenimiento'] as $r): ?>
                <tr<?= $r['entregada'] ? '' : ' style="opacity:.85"' ?>>
                    <td><strong><?= $e($r['nombre'] !== '' ? $r['nombre'] : $r['negocio']) ?></strong><?php if ($r['negocio'] !== '' && $r['negocio'] !== $r['nombre']): ?><br><span class="meta"><?= $e($r['negocio']) ?></span><?php endif; ?></td>
                    <td><?= $e($r['plan']) ?><?php if ($r['monto'] > 0): ?><br><span class="meta"><?= $e(wabot_pagos_monto_texto($r['monto'])) ?></span><?php endif; ?></td>
                    <td><?php if ($r['dominio'] !== ''): ?><a href="https://<?= $e(preg_replace('~^https?://~', '', $r['dominio'])) ?>" target="_blank" rel="noopener noreferrer"><?= $e($r['dominio']) ?></a><?php else: ?><span class="meta">—</span><?php endif; ?></td>
                    <td class="meta"><?= $e($r['estado']) ?></td>
                    <td><?= $r['dia'] > 0 ? 'el ' . (int)$r['dia'] : '<span class="meta">—</span>' ?></td>
                    <td><?= $cliChatLink($r['clave']) ?></td>
                </tr>
                <?php endforeach; ?>
            </table></div>
            <?php elseif (empty($cliDatos['error'])): ?><p class="meta">Sin clientes en Firestore.</p><?php endif; ?>
        </div>

    <?php elseif ($tab === 'conversaciones'): ?>
        <?php
        $ver   = $_GET['ver'] ?? '';
        // El link "Ver chat" de un boceto manda el teléfono tal como está en
        // Firestore (con o sin +54/9), que no siempre coincide con la clave real
        // del archivo (el wa_id que manda Meta). wabot_conv_resolver hace el
        // mismo match difuso que ya usa "Presentar": si no encuentra nada,
        // sigue cayendo en el $ver crudo como antes.
        $verMotivo = null;
        $verResuelto = $ver !== '' ? wabot_conv_resolver($ver, $verMotivo) : null;
        $conv     = $ver !== '' ? wabot_conv_load($verResuelto ?? $ver) : null;
        // Cargar la página con ?ver= ya no lo marca leído (9-oct): el navegador
        // puede restaurar el iframe del admin en ese chat sin que Pablo lo esté
        // mirando. Lo marca el JS del chat apenas carga, si está a la vista
        // (chatALaVista), y enseguida refresca la lista.
        /* La lista la arma lib.php y la pide el JS apenas carga (accion=lista,
         * incremental desde el 9-nov): ya no viaja adentro de la página. Con 3.301
         * charlas eran 3,2 MB de HTML en cada cambio de chat. */
        $hayConvs = (bool)glob(WABOT_DATA . '/conv/*.json');
        // Los pagos de MP que entraron sin chat: el aviso de la vista Clientes lleva a asignarlos.
        $pagosSinAsignar = function_exists('wabot_pagos_sin_asignar') ? count(wabot_pagos_sin_asignar()) : 0;

        $convClave = $conv ? (string)($conv['conversation_key'] ?? $ver) : '';
        $restante = $conv ? wabot_ventana_restante($conv) : 0;
        ?>
        <?php /* Sin conexión / sesión vencida (4-nov): la llena conexionResultado() en el JS.
               Vacía no se ve, pero queda siempre en la página para que el lector de
               pantalla anuncie el cambio (role="status"). */ ?>
        <div class="conexion-aviso" id="conexionAviso" role="status"></div>
        <div class="conv-split <?= $ver !== '' ? 'has-sel' : '' ?>">

            <aside class="conv-list" id="convLista">
                <div class="conv-filtros">
                    <div class="conv-busqueda-fila">
                        <input type="search" class="conv-busqueda" id="convBuscar" placeholder="Buscar nombre, número, código o proyecto…" autocomplete="off" aria-label="Buscar en todos los chats por nombre, número, código o proyecto">
                        <button type="button" class="conv-fecha-toggle conv-chip--favoritos" data-grupo="favorito" title="Mostrar solamente los chats que marcaste con una estrella.">⭐ Favoritos</button>
                        <button type="button" class="conv-fecha-toggle" id="convFechaToggle" aria-expanded="false" aria-controls="convFechaPanel">Fecha <span class="conv-fecha-cuenta" id="convFechaCuenta" hidden>0</span></button>
                    </div>
                    <div class="conv-fecha-panel" id="convFechaPanel" hidden>
                        <div class="conv-fecha-chips" id="convFechaChips"></div>
                        <!-- Descargar todos los chats de un rango en .txt (27-sep): mismo archivo que en Estado. -->
                        <form method="get" action="admin.php" class="conv-descarga">
                            <input type="hidden" name="accion" value="imprimir_chats">
                            <span class="conv-descarga-tit">Descargar chats</span>
                            <input type="date" name="desde" value="<?= date('Y-m-d', strtotime('-6 days')) ?>" max="<?= date('Y-m-d') ?>" required aria-label="Desde">
                            <span aria-hidden="true">a</span>
                            <input type="date" name="hasta" value="<?= date('Y-m-d') ?>" max="<?= date('Y-m-d') ?>" required aria-label="Hasta">
                            <select name="criterio" aria-label="Qué chats">
                                <option value="arranque">que arrancaron</option>
                                <option value="actividad">con mensajes</option>
                            </select>
                            <button type="submit">.txt</button>
                        </form>
                    </div>
                    <div class="conv-busqueda-fila conv-busqueda-fila--mensajes">
                        <input type="search" class="conv-busqueda" id="convBuscarMensajes" placeholder="Buscar dentro de los mensajes…" autocomplete="off" aria-label="Buscar texto dentro de los mensajes de todas las conversaciones">
                    </div>
                    <!-- Vistas por etapa (4-oct): el bot solo da la bienvenida, así
                         que ya no hay vista "Bot". Nuevos = recién llegan y averiguan;
                         Con form = ya les llegó el link del formulario.
                         4-nov: a la vista quedan solo las seis que se usan (Sin leer ·
                         Nuevos · Con form · Demos · Clientes · Todos); el resto no se
                         borró, está en «Más ▾» (Pablo prefiere esconder antes que
                         borrar). «Demos» es la vista demos_presentadas de siempre y
                         «Bot» pasó a «Más». El canal (Solo WhatsApp / Solo Instagram)
                         ya no es una vista más: se SUMA a la que esté elegida. -->
                    <div class="conv-chips" id="convChips">
                        <button type="button" class="conv-chip conv-chip--sl" data-grupo="no_leidos" title="El cliente escribió y todavía no abriste el chat. Pasadas 24 h sin que escriba, el chat sale de esta vista y vuelve cuando escribe.">Sin leer</button>
                        <button type="button" class="conv-chip conv-chip--principal" data-grupo="nuevos" title="Recién llegan y averiguan: todavía no les llegó el link del formulario. Solo chats con movimiento en la última semana; pasadas 24 h sin que el cliente escriba, sale de acá y vuelve cuando escribe.">Nuevos</button>
                        <button type="button" class="conv-chip" data-grupo="con_form" title="Ya les llegó el link del formulario (del bot o tuyo, desde el panel o el celular) y todavía no tienen la demo presentada. Solo chats con movimiento en la última semana; pasadas 24 h sin que el cliente escriba, sale de acá y vuelve cuando escribe.">Con form</button>
                        <button type="button" class="conv-chip" data-grupo="demos_presentadas" title="Conversaciones cuya demo ya fue presentada, incluyendo las que se enfriaron.">Demos</button>
                        <button type="button" class="conv-chip" data-grupo="clientes" title="Los chats de los que ya son clientes: pagaron (el bot lo confirmó o lo confirmaste vos) o son el chat de un cliente del admin. Todos, aunque no hayan escrito en las últimas 24 h.">Clientes</button>
                        <button type="button" class="conv-chip" data-grupo="todos_humano" title="Todos los chats donde el cliente escribió en las últimas 24 h, menos los archivados. Los demás, con el buscador.">Todos</button>
                        <div class="conv-chips-mas">
                            <button type="button" class="conv-chip conv-chip--mas" id="convChipsMas" aria-expanded="false" aria-controls="convChipsPanel" title="Más filtros y el canal"><span id="convChipsMasTxt">Más</span> ▾</button>
                            <div class="conv-chips-panel" id="convChipsPanel" hidden>
                                <span class="conv-chips-panel-tit">Más vistas</span>
                                <button type="button" class="conv-chip-item" data-grupo="bot" title="Lo que va contestando el bot: las charlas donde conversó en la última semana (sin contar la bienvenida ni los avisos automáticos) y las que tienen una sugerencia lista para mandar. Arriba, la más reciente.">Bot</button>
                                <button type="button" class="conv-chip-item" data-grupo="prospecto" title="Vio el precio y eligió cómo pagar: el bot se calló, seguí la venta a mano.">Prospectos</button>
                                <button type="button" class="conv-chip-item" data-grupo="pago">Pagaron</button>
                                <button type="button" class="conv-chip-item" data-grupo="rta">Ya contestaste (RTA)</button>
                                <button type="button" class="conv-chip-item" data-grupo="retomar" title="Dijeron cuándo siguen («te hablo el martes») o les pusiste la fecha a mano: no les sale ningún aviso automático hasta dos días después de esa fecha.">Retomar</button>
                                <button type="button" class="conv-chip-item" data-grupo="presentadas_48">Se enfriaron</button>
                                <button type="button" class="conv-chip-item" data-grupo="archivado">Archivados</button>
                                <span class="conv-chips-panel-tit">Canal (se suma a la vista)</span>
                                <button type="button" class="conv-chip-item" data-canal="whatsapp" aria-pressed="false" title="Deja solo los chats de WhatsApp en la vista elegida. Tocalo de nuevo para sacarlo.">Solo WhatsApp</button>
                                <button type="button" class="conv-chip-item" data-canal="instagram" aria-pressed="false" title="Deja solo los chats de Instagram en la vista elegida. Tocalo de nuevo para sacarlo.">Solo Instagram</button>
                            </div>
                        </div>
                        <?php /* «Copiar» es una acción, no un filtro (4-nov): va aparte, con cara de botón. */ ?>
                        <span class="conv-chips-sep" id="convCopiarSep" hidden aria-hidden="true"></span>
                        <button type="button" class="conv-accion-copiar" id="convCopiarSinLeer" hidden title="Copia los chats sin leer de la lista: los últimos 10 mensajes de cada uno">📋 Copiar</button>
                    </div>
                    <?php /* El aviso «N pagos de Mercado Pago sin asignar» arriba de la lista de chats
                           se sacó el 12-dic (Pablo: «esto molesta»). Los pagos sin dueño siguen
                           arriba de la pestaña Clientes. */ ?>
                </div>
                <div class="conv-items" id="listaItems"></div>
            </aside>

            <?php if ($soloChat) ob_clean(); ?>
            <section class="conv-main">
            <?php if ($conv): ?>
                <a href="admin.php?tab=conversaciones" class="conv-volver">← Todas las conversaciones</a>
                <div class="conv-head">
                    <div>
                        <strong><?= $e(wabot_nombre_agenda($conv)) ?: 'Sin nombre' ?></strong>
                        <span class="canal-tag canal-tag--<?= wabot_canal($conv) === 'instagram' ? 'instagram' : 'whatsapp' ?>"><?= wabot_canal($conv) === 'instagram' ? 'IG' : 'WA' ?></span>
                        <span class="meta"><?php if (wabot_canal($conv) === 'instagram'): ?><?php if (!empty($conv['telefono_wsp'])): ?>WhatsApp: <button type="button" class="tel-copiar" data-tel="+<?= $e($conv['telefono_wsp']) ?>" title="Copiar número"><?= $e(wabot_formatear_tel($conv['telefono_wsp'])) ?></button><?php else: ?>sin WhatsApp todavía<?php endif; ?><?php else: ?><button type="button" class="tel-copiar" data-tel="+<?= $e($conv['tel']) ?>" title="Copiar número"><?= $e(wabot_formatear_tel($conv['tel'])) ?></button><?php endif; ?> · fase: <?= $e($conv['fase']) ?></span>
                        <?php if (empty($conv['postprecio_derivacion']) && !empty($conv['postprecio_reglas'])): ?><span class="meta">Respuesta aprobada: <?= $e(implode(', ', (array)$conv['postprecio_reglas'])) ?></span><?php endif; ?>
                        <?php /* "Te hablo el martes" (11-oct): mientras tanto no le sale ningún aviso automático. */
                              if (wabot_retomar_activo($conv)):
                                  $retOrigen = (string)($conv['retomar_origen'] ?? '');
                                  $retTexto = (string)($conv['retomar_texto'] ?? ''); ?>
                        <span class="meta conv-retomar" title="Hasta ese día no le sale ningún aviso automático: recordatorio del formulario, última llamada, seguimiento de la oferta ni las plantillas de las 18 h. Si es favorito y no volvió a escribir, ese día a las 18 h sale el seguimiento. Se cambia o se quita desde las acciones.">⏸ Fecha prometida: <?= $e(wabot_retomar_dia_corto($conv['retomar_dia'] ?? '')) ?> · los avisos vuelven el <?= $e(wabot_retomar_dia_corto(wabot_retomar_vuelve_dia($conv))) ?><?php
                            if ($retOrigen === 'cliente' && $retTexto !== ''): ?> · dijo «<?= $e($retTexto) ?>»<?php
                            elseif ($retOrigen === 'humano' && $retTexto !== ''): ?> · le escribiste «<?= $e($retTexto) ?>»<?php
                            elseif ($retOrigen === 'panel'): ?> · puesta a mano<?php endif; ?></span>
                        <?php endif; ?>
                        <?php /* 2-dic: el estado comercial y, si lo hay, por qué no le salen los avisos automáticos (contexto-comercial.php). */
                              if (function_exists('wabot_estado_comercial')):
                                  $frenoCom = wabot_seguimiento_freno($conv, $cfg, time(), 'plantilla');
                                  $frenoTxt = ['pago' => 'ya pagó', 'rechazo' => 'dijo que no', 'humano' => 'pidió que lo atienda una persona', 'retomar' => 'hay una fecha acordada',
                                               'evaluando' => 'lo está viendo o hablando con alguien', 'pablo' => 'le dijiste que no hay apuro'][$frenoCom] ?? '';
                                  $frenoFrase = (string)($conv[['rechazo' => 'rechazo_texto', 'humano' => 'humano_pedido_texto', 'evaluando' => 'evaluando_texto'][$frenoCom] ?? ''] ?? ''); ?>
                        <span class="meta" title="Se calcula con lo que pasó en la charla. Mientras diga «sin avisos automáticos» no le sale el aviso de las 23 h, el recordatorio de los datos ni las plantillas de las 18 h.">Estado: <?= $e(wabot_estado_comercial_nombre(wabot_estado_comercial($conv, $cfg))) ?><?php if ($frenoTxt !== ''): ?> · sin avisos automáticos: <?= $e($frenoTxt) ?><?php if ($frenoFrase !== ''): ?> («<?= $e($frenoFrase) ?>»)<?php endif; ?><?php endif; ?></span>
                        <?php endif; ?>
                        <?php $demoUrl = wabot_demo_url($conv); if ($demoUrl !== ''): ?><a class="conv-demo-link" href="<?= $e($demoUrl) ?>" target="_blank" rel="noopener noreferrer">Ver demo ↗</a><?php endif; ?>
                        <?php // Solo el plan que eligió y el tipo de web (16-oct): el resto de la ficha se ve en "Ver info".
                              // Con la modalidad que se cobra (pagos.php): en el grupo B «mensual» es el pago inicial + mensual (2-nov).
                              $cabModalidad = function_exists('wabot_pagos_modalidad_de_conv') ? wabot_pagos_modalidad_de_conv($conv) : '';
                              $cabPlan = ['mensual' => 'Plan mensual', 'anual' => 'Plan anual', 'unico' => 'Pago único', 'inicial' => 'Pago inicial + mensual'][$cabModalidad] ?? '';
                              $cabTipo = wabot_tipo_label((string)($conv['tipo'] ?? ''), $cfg);
                              $cabPartes = array_filter([$cabPlan !== '' ? 'Eligió: ' . $cabPlan : '', $cabTipo !== '' ? 'Web: ' . $cabTipo : '']);
                              if ($cabPartes): ?><span class="meta">📋 <?= $e(implode(' · ', $cabPartes)) ?></span><?php endif; ?>
                        <?php /* El pago (1-nov, pagos.php): qué pagó y cuándo, o que avisó que pagó y falta confirmarlo. */
                              $pagoResumen = wabot_pago_resumen_ficha($conv);
                              if ($pagoResumen !== ''): ?><span class="meta" style="color:var(--ac)">💰 <?= $e($pagoResumen) ?><?= !empty($conv['cliente_id']) && ($conv['pago_firestore'] ?? '') === 'ok' ? ' · cliente en el admin' : '' ?></span>
                        <?php elseif (!empty($conv['pago_avisado_ts'])): ?><span class="meta" style="color:var(--warn)">💰 Avisó que pagó el <?= $e(gmdate('j/n H:i', (int)$conv['pago_avisado_ts'] - 3 * 3600)) ?> · falta confirmarlo</span>
                        <?php endif; ?>
                        <?php /* Lo que el bot le está pidiendo para la web (onboarding.php, 1-nov). */
                              $obResumen = wabot_onboarding_resumen($conv);
                              if ($obResumen !== ''): ?><span class="meta">🧩 <?= $e($obResumen) ?><?= wabot_onboarding_activo($conv, $cfg) && (!empty($conv['control_manual']) || !empty($conv['bot_off'])) ? ' · en pausa (lo seguís vos)' : '' ?></span><?php endif; ?>
                    </div>
                    <div class="conv-acciones-wrap">
                        <button type="button" class="conv-acciones-toggle" aria-expanded="false" title="Acciones">⋯</button>
                    <div class="fila conv-acciones">
                        <?php /* "Encender/Apagar bot acá", "Rehacer boceto", "Confirmó la demo" y "Ya le
                               contesté" se sacaron de acá (Pablo, 5-oct); sus acciones siguen en el
                               servidor. "Ver info" muestra lo que llenó en el formulario. */
                              $formTs = null; $formInfo = wabot_form_info($conv, $formTs); ?>
                        <button type="button" class="sec" id="btnVerInfo"<?= $formInfo ? '' : ' disabled' ?>
                            title="<?= $formInfo ? 'Lo que llenó en el formulario' : 'Todavía no completó el formulario' ?>">Ver info</button>
                        <?php /* El chip «🧪 Grupo A2 · …» de la prueba de precios se sacó el 2-dic (Pablo: «solo hace ruido»). */ ?>
                        <?php /* Pablo, 6-oct: copia los últimos 10 mensajes y, si llenó el formulario, su resumen arriba. */ ?>
                        <button type="button" class="sec" id="btnCopiarMsjs"
                            title="Copia los últimos 10 mensajes del chat<?= $formInfo ? ' y lo que llenó en el formulario' : '' ?>">Copiar msjs</button>
                        <?php /* El formulario con el código de ESTA charla, para mandarlo a mano (21-sep). */ ?>
                        <button type="button" class="sec form-copiar" data-tel="<?= $e($convClave) ?>"
                            title="Pone en el chat el mensaje con el link del formulario (con el código de esta conversación), para revisarlo y enviarlo">Form al chat</button>
                        <?php if (wabot_rr_03oct_botones_pago_listos($cfg)): ?>
                        <?php /* Los dos links de pago del plan mensual, listos para mandar (25-sep;
                               con el test de precios del 26-sep, sitio profesional pasó a $30.000
                               —reutiliza el link de Mercado Pago que antes era de tienda/cursos/
                               inmobiliaria— y ese grupo pasó a $40.000, con un link nuevo). */ ?>
                        <?php /* 6-oct: de nuevo $20.000 y $30.000 (pago/mensual20000 y pago/mensual30000); del 5 al 6-oct fueron $22.000 y $32.000. */ ?>
                        <?php /* Plan $20.000 / $30.000 / Anual $140.000 / $190.000 (desde el 24-oct, $210.000): pasaron de botones
                               del encabezado a la categoría "Planes" (editable) de las respuestas rápidas (Pablo, 17-oct). */ ?>
                        <?php /* Los botones "Único $220.000 / $330.000" (29-sep, solo para el que pedía el
                               código propio) se sacaron el 26-oct: el pago único vuelve a ofrecerse a
                               todos y sus mensajes (unico240 y unico330) están en "Planes" de las
                               respuestas rápidas (wabot_rr_pago_unico_26oct). */ ?>
                        <?php endif; ?>
                        <?php if ((int)$conv['pausado_hasta'] > time()): ?>
                        <form method="post"><input type="hidden" name="accion" value="conv_reanudar"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec">Reanudar bot</button></form>
                        <?php endif; ?>
                        <?php
                        // El botón va SIEMPRE: un chat puede estar en Muestras y
                        // tener el boceto sin crear (si Firestore rechazó el alta),
                        // que es justo cuando más falta hace cargarlo a mano.
                        $bocetoHecho = !empty($conv['lead_creado']);
                        ?>
                        <?php if (!$bocetoHecho): ?>
                        <form method="post" onsubmit="return confirm('Crear el boceto con lo que ya se conversó?')">
                            <input type="hidden" name="accion" value="conv_crear_boceto">
                            <input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec" style="border-color:var(--ac);color:var(--ac)">+ Crear boceto</button>
                        </form>
                        <?php endif; ?>
                        <?php
                        // La demo se entrega apretando "Presentar" en Bocetos, pero
                        // muchas salen por otro lado (a mano, por mail, en persona).
                        // Sin esto esas charlas se quedaban para siempre en "Demos
                        // por diseñar" y ensuciaban la cola de trabajo.
                        if (empty($conv['presentado_ts']) && wabot_conv_grupo($conv) === 'muestra'): ?>
                        <form method="post" onsubmit="return confirm('Marcar la demo como entregada?\n\nNo se le manda ningún mensaje al cliente: es para las que ya entregaste por otro medio. Sale de \'Demos por diseñar\' y pasa a \'Demo entregada\'.')">
                            <input type="hidden" name="accion" value="marcar_entregada"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec">Ya la entregué</button></form>
                        <?php endif; ?>
                        <?php /* El bot retoma los datos para la web después de que escribiste vos (onboarding.php, 1-nov). */
                              if (wabot_onboarding_activo($conv, $cfg) && (!empty($conv['control_manual']) || !empty($conv['bot_off']))): ?>
                        <form method="post" onsubmit="return confirm('Que el bot siga pidiéndole lo que falta para la web? Le manda ahora la pregunta pendiente.')">
                            <input type="hidden" name="accion" value="onboarding_retomar"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec" title="El bot se pausó porque escribiste vos. Con esto vuelve a pedirle lo que falta (modelo, email del panel, logo y fotos, cambios).">🧩 Que siga el bot</button>
                        </form>
                        <?php endif; ?>
                        <?php /* "Confirmar pago" (1-nov, pagos.php): para la transferencia que no apareció sola en MP o el
                               comprobante que ya viste. Con el monto y la modalidad que se le cotizó, editables. */
                              if (empty($conv['pago_confirmado_ts']) && (!empty($conv['pago_avisado_ts']) || !empty($conv['presentado_ts']) || (string)($conv['modalidad_elegida'] ?? '') !== '')):
                                  $pagoEsperados = wabot_pagos_montos_esperados($conv, $cfg);
                                  $pagoModalidad = wabot_pagos_modalidad_de_conv($conv) ?: 'mensual'; ?>
                        <details class="conv-menu conv-menu--pago"><summary>💰 Pago ▾</summary><div class="conv-menu-panel">
                        <form method="post" class="conv-retomar-form conv-pago-form" onsubmit="return confirm('Confirmar que ya pagó? Pasa a Cliente en el admin, se le avisa la compra a Meta y el bot le pide lo que falta para la web.')"
                              title="Para la transferencia que no apareció sola en Mercado Pago, o el comprobante que ya viste. Lo que entra en MP se confirma solo." data-montos="<?= $e(json_encode($pagoEsperados)) ?>">
                            <input type="hidden" name="accion" value="pago_confirmar_manual"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <select name="modalidad" aria-label="Modalidad" style="width:auto;padding:3px 5px;font-size:11px">
                                <?php foreach (['mensual' => 'Mensual', 'anual' => 'Anual (seña)', 'unico' => 'Único (seña)', 'inicial' => 'Inicial + mensual'] as $k => $v): ?><option value="<?= $k ?>"<?= $k === $pagoModalidad ? ' selected' : '' ?>><?= $v ?></option><?php endforeach; ?>
                            </select>
                            <input type="number" name="monto" min="1000" step="1000" value="<?= (int)($pagoEsperados[$pagoModalidad] ?? 0) ?: '' ?>" placeholder="Monto" aria-label="Monto" required style="width:90px;padding:3px 5px;font-size:11px">
                            <button class="sec" style="border-color:var(--ac);color:var(--ac)">💰 Confirmar pago</button>
                        </form>
                        </div></details>
                        <?php endif; ?>
                        <?php /* Pablo, 3-nov: «esto es un quilombo, poné algunas cosas en desplegables».
                               Las plantillas de Meta van juntas acá. */ ?>
                        <?php if (wabot_canal($conv) !== 'instagram'): ?>
                        <details class="conv-menu"><summary>✉ Plantillas ▾</summary><div class="conv-menu-panel">
                        <?php if (wabot_canal($conv) !== 'instagram' && !empty($conv['presentado_ts'])):
                            $template72Enviado = !empty($conv['confirmacion_demo_enviada']);
                            $template72Activo = wabot_plantilla_config('confirmacion_demo_48h', $cfg) !== null;
                        ?>
                        <form method="post" onsubmit="return confirm('Enviar ahora el template de seguimiento de 72 h?')">
                            <input type="hidden" name="accion" value="enviar_template_72h"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec"<?= ($template72Enviado || !$template72Activo) ? ' disabled' : '' ?> title="<?= $e($template72Enviado ? 'Ya fue enviado en esta conversación.' : (!$template72Activo ? 'Activá y configurá el template en Ajustes.' : 'Envía manualmente la plantilla aprobada por Meta.')) ?>"><?= $template72Enviado ? '✓ Template 72 h enviado' : 'Enviar template 72 h' ?></button>
                        </form>
                        <?php endif; ?>
                        <?php /* En todos los chats de WhatsApp, no solo los favoritos (9-oct). */ ?>
                        <?php if (wabot_canal($conv) !== 'instagram'):
                            $templateInteresadoEnviado = !empty($conv['seguimiento_interesado_enviado']);
                            $templateInteresadoActivo = wabot_plantilla_config('seguimiento_interesado', $cfg) !== null;
                        ?>
                        <form method="post" onsubmit="return confirm('Enviar ahora la plantilla seguimiento_interesado?')">
                            <input type="hidden" name="accion" value="enviar_template_interesado"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec"<?= ($templateInteresadoEnviado || !$templateInteresadoActivo) ? ' disabled' : '' ?> title="<?= $e($templateInteresadoEnviado ? 'Ya fue enviada en este chat.' : (!$templateInteresadoActivo ? 'Activá y configurá la plantilla en Ajustes.' : 'Envía la plantilla de Marketing aprobada por Meta.')) ?>"><?= $templateInteresadoEnviado ? '✓ Seguimiento interesado enviado' : 'Enviar seguimiento interesado' ?></button>
                        </form>
                        <?php endif; ?>
                        <?php /* Plantilla "saludo" (Marketing), 21-oct: a mano y repetible. */ ?>
                        <?php if (wabot_canal($conv) !== 'instagram'): $templateSaludoActivo = wabot_plantilla_config('saludo', $cfg) !== null; ?>
                        <form method="post" onsubmit="return confirm('Enviar ahora la plantilla saludo («Hola, cómo estás?»)?')">
                            <input type="hidden" name="accion" value="enviar_template_saludo"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec"<?= $templateSaludoActivo ? '' : ' disabled' ?> title="<?= $e($templateSaludoActivo ? 'Envía la plantilla de Marketing «saludo» aprobada por Meta.' : 'Activá y configurá la plantilla en Ajustes.') ?>">Enviar saludo</button>
                        </form>
                        <?php endif; ?>
                        </div></details>
                        <?php endif; ?>
                        <details class="conv-menu conv-menu--mas"><summary>⋯ Más ▾</summary><div class="conv-menu-panel">
                        <form method="post"><input type="hidden" name="accion" value="conv_favorito"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec"><?= !empty($conv['favorito']) ? '★ Quitar favorito' : '☆ Marcar favorito' ?></button></form>
                        <?php /* "Te hablo el martes" a mano (11-oct): para lo que te dicen por el otro WhatsApp. */
                              $retomarActivo = wabot_retomar_activo($conv); ?>
                        <form method="post" class="conv-retomar-form" title="Para cuando te dicen «te hablo el martes»: poné ese día. Los avisos automáticos vuelven dos días después y, si es favorito, ese día a las 18 h sale el seguimiento. Si lo dicen en este chat, se pone solo.">
                            <input type="hidden" name="accion" value="conv_retomar"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <input type="date" name="dia" required min="<?= $e(gmdate('Y-m-d', time() - 3 * 3600)) ?>" value="<?= $retomarActivo ? $e((string)($conv['retomar_dia'] ?? '')) : '' ?>" aria-label="Fecha que prometió">
                            <button class="sec"><?= $retomarActivo ? 'Cambiar fecha' : '⏸ Fecha prometida' ?></button>
                            <?php if ($retomarActivo): ?><button class="sec" name="quitar" value="1" formnovalidate>Quitar pausa</button><?php endif; ?>
                        </form>
                        <form method="post"><input type="hidden" name="accion" value="conv_archivar"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="sec"><?= !empty($conv['archivado']) ? 'Desarchivar' : 'Archivar' ?></button></form>
                        <span class="conv-acciones-sep" aria-hidden="true"></span>
                        <?php /* Un solo botón (4-nov): «Resetear» hacía exactamente lo mismo que
                               «Eliminar» (los dos borran el archivo de la charla con @unlink) y
                               el nombre hacía creer que se podía volver atrás. conv_reset sigue en
                               el PHP por si queda algún form viejo abierto. */ ?>
                        <form method="post" onsubmit="return confirm('¿Eliminar esta charla para siempre?\n\nSe borra del panel con su ficha y NO se puede deshacer.')"><input type="hidden" name="accion" value="conv_eliminar"><input type="hidden" name="tel" value="<?= $e($convClave) ?>">
                            <button class="bad" title="Borra la charla para siempre. No se puede deshacer.">Eliminar</button></form>
                        </div></details>
                    </div>
                    </div>
                </div>

                <?php if ($formInfo): ?>
                <dialog class="form-info" id="formInfo" aria-labelledby="formInfoTitulo"><div class="form-info-cuerpo">
                    <div class="form-info-cab">
                        <strong id="formInfoTitulo">Lo que llenó en el formulario</strong>
                        <button type="button" class="form-info-cerrar" aria-label="Cerrar">✕</button>
                    </div>
                    <?php if ($formTs): ?><p class="meta">Enviado el <?= $e(date('d/m/Y H:i', $formTs)) ?></p><?php endif; ?>
                    <dl>
                        <?php foreach ($formInfo as $dato): ?>
                        <dt><?= $e($dato['etiqueta']) ?></dt>
                        <dd><?php if ($dato['valor'] === ''): ?><span class="meta">—</span><?php
                            elseif (preg_match('~^(https?://)?(www\.)?[\w-]+(\.[\w-]+)+(/\S*)?$~iu', $dato['valor'], $mUrl)): ?><a href="<?= $e(($mUrl[1] ?? '') !== '' ? $dato['valor'] : 'https://' . $dato['valor']) ?>" target="_blank" rel="noopener noreferrer"><?= $e($dato['valor']) ?></a><?php
                            else: ?><?= nl2br($e($dato['valor'])) ?><?php endif; ?></dd>
                        <?php endforeach; ?>
                    </dl>
                </div></dialog>
                <script>
                (function () {
                    var dlg = document.getElementById('formInfo');
                    document.getElementById('btnVerInfo').addEventListener('click', function () { dlg.showModal(); });
                    dlg.querySelector('.form-info-cerrar').addEventListener('click', function () { dlg.close(); });
                    // Un clic afuera del cuadro también lo cierra.
                    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
                })();
                </script>
                <?php endif; ?>

                <div class="chat" id="chat"></div>

                <!-- 10-dic: el turno del bot en este chat, antes de que salga (esperando, pensando,
                     escribiendo, transcribiendo un audio), con «Frenar». Lo arma turnoPintar(). -->
                <div class="turno-bot" id="turnoBot" hidden>
                    <span class="turno-bot-ico" id="turnoBotIco" aria-hidden="true">🤖</span>
                    <span class="turno-bot-txt"><span id="turnoBotTxt" role="status"></span><span class="turno-bot-cuenta" id="turnoBotCuenta" aria-hidden="true"></span>
                        <span class="turno-bot-prox" id="turnoBotProx" hidden></span></span>
                    <button type="button" class="sec turno-bot-frenar" id="turnoBotFrenar" title="Lo que el bot tenía preparado no sale y los mensajes del cliente quedan para vos">Frenar</button>
                </div>

                <!-- Respuestas rápidas: las categorías en una fila. Un clic abre la
                     categoría y otro copia el mensaje al editor para revisarlo
                     antes de enviarlo: nunca se manda solo. -->
                <div class="rr-barra" id="rrBarra">
                    <div class="rr-pop" id="rrPop" role="menu" hidden></div>
                    <nav class="rr-cats" id="rrPanel" aria-label="Respuestas rápidas"></nav>
                </div>

                <?php if (wabot_flujo_comercial($cfg) !== 'off'): ?>
                <!-- La sugerencia del flujo comercial (9-oct): lo que el bot mandaría
                     en este chat, para revisarla, editarla y mandarla. Nunca sale sola. -->
                <div class="sug" id="sug" hidden>
                    <div class="sug-cab">
                        <strong>💡 Sugerencia del bot</strong>
                        <span class="meta" id="sugMeta"></span>
                        <span class="sug-estado" id="sugEstado"></span>
                        <button type="button" class="sug-plegar" id="sugPlegar" title="Plegar o desplegar la sugerencia para ver el chat">Ocultar</button>
                    </div>
                    <p class="meta sug-motivo" id="sugMotivo" hidden></p>
                    <p class="meta sug-revision" id="sugRevision" hidden></p>
                    <div class="sug-msgs" id="sugMsgs"></div>
                    <div class="fila sug-acciones">
                        <button type="button" id="sugEnviar" title="Manda los mensajes tildados, en orden, como si los escribieras vos">Enviar sugerencia</button>
                        <button type="button" class="sec" id="sugDescartar" title="La saca de acá y queda registrada como descartada">Descartar</button>
                        <button type="button" class="sec" id="sugRecalcular" title="Vuelve a pensar la respuesta con lo último de la charla">Recalcular</button>
                        <span class="meta" id="sugRes"></span>
                    </div>
                </div>
                <?php endif; ?>

                <div id="responder" style="margin-top:12px;position:relative">
                    <div class="rr-buscador" id="rrBuscador" hidden>
                        <div class="rr-buscador-cab">
                            <input type="search" class="rr-buscador-barra" id="rrBusqueda" placeholder="Buscá una respuesta por cualquier palabra…" autocomplete="off" aria-label="Buscar respuestas prearmadas">
                            <span class="rr-buscador-atajo">Esc</span>
                        </div>
                        <div class="rr-resultados" id="rrResultados" role="listbox"></div>
                    </div>
                    <button type="button" id="respResize" class="resp-resize" aria-label="Arrastrá hacia arriba para agrandar el área de escritura y hacia abajo para achicarla" title="Arrastrá hacia arriba para agrandar; hacia abajo para achicar. Doble clic: tamaño automático">↕</button>
                    <div class="fila">
                        <textarea id="respTexto" rows="2" placeholder="Escribí tu respuesta…  / para buscar respuestas" enterkeyhint="enter"></textarea>
                        <?php if (wabot_canal($conv) !== 'instagram'): ?>
                        <button id="respAdjuntar" class="sec" type="button" title="Enviar una imagen o un PDF (las imágenes también se pueden pegar con Ctrl+V)" aria-label="Enviar una imagen o un PDF">📎</button>
                        <input type="file" id="respArchivo" accept="image/*,application/pdf,.pdf" multiple hidden>
                        <button id="respGrabar" class="sec" type="button" title="Grabar una nota de voz" aria-label="Grabar una nota de voz">🎤</button>
                        <?php endif; ?>
                        <button id="respEnviar">Enviar</button>
                    </div>
                    <div id="adjuntando" class="adjuntando" hidden>
                        <div id="adjuntandoLista" class="adjuntando-lista"></div>
                        <span class="grabando-hint" id="adjuntandoHint">Lo que escribas arriba va como texto del primer archivo.</span>
                        <button type="button" id="adjuntarCancelar" class="sec" title="Descartar los archivos">Cancelar</button>
                        <button type="button" id="adjuntarEnviar" title="Enviar los archivos">Enviar imagen</button>
                    </div>
                    <div id="grabando" class="grabando" hidden>
                        <span class="grabando-punto"></span>
                        <span id="grabandoTiempo">0:00</span>
                        <span class="grabando-hint" id="grabandoHint">Grabando…</span>
                        <button type="button" id="grabarCancelar" class="sec" title="Descartar la nota de voz">Cancelar</button>
                        <button type="button" id="grabarEnviar" title="Enviar la nota de voz">Enviar</button>
                    </div>
                    <p class="meta" id="respEstado" style="margin-top:6px"></p>
                </div>

            <?php else: ?>
                <div class="conv-nada">
                    <?= $hayConvs ? 'Elegí una conversación de la izquierda para leerla y responder.' : 'Todavía no hay conversaciones. Cuando alguien le escriba al bot, va a aparecer acá.' ?>
                </div>
            <?php endif; ?>
            </section>
            <?php if ($soloChat) { $fragChat = ob_get_clean(); ob_start(); } ?>
        </div>

        <script>
        let SEL = <?= json_encode($ver) ?>;
        try { history.replaceState({ tel: SEL }, '', location.href); } catch (e) {}

        /* ── Lista de la izquierda ── */
        // "Sin leer" compara los timestamps reales del último cliente y de la
        // última salida. Las líneas `sistema` que agrega el formulario no
        // participan, así completarlo no simula una respuesta.
        const GRUPOS_VALIDOS = new Set(['pago', 'prospecto', 'muestra', 'presentadas_48', 'interesado', 'presentados', 'chat', 'archivado']);
        // Solo para agrupar los encabezados dentro de la vista "No leídos".
        const GRUPOS_SIN_LEER = ['pago', 'prospecto', 'presentados', 'presentadas_48', 'muestra'];
        function botLlevaLaCharla(it) { return it.estado === 'bot' && !it.handoff_pendiente; }
        function esChatHumano(it) { return it.grupo !== 'archivado' && !botLlevaLaCharla(it); }
        function clienteRespondioDespues(it) {
            return Number(it.ultimo_cliente_ts || 0) > Number(it.ultimo_salida_ts || 0);
        }
        function necesitaRespuesta(it) {
            return esChatHumano(it) && clienteRespondioDespues(it) && !it.contestado;
        }
        function esDemoPresentada(it) {
            return it.grupo === 'presentados' || it.grupo === 'presentadas_48';
        }
        function esNoLeido(it) { return necesitaRespuesta(it) && !!it.no_leido; }
        /* Nuevos y Con form (4-oct): se separan por si ya les llegó el link del
         * formulario (form_recibido, wabot_conv_form_recibido). Los que pagaron
         * y las demos presentadas tienen su propia vista. Solo cuentan los chats
         * con movimiento en los últimos días de reset_dias (7): sin ese corte
         * entraban todos los chats guardados desde agosto (848 "nuevos"). Los
         * más viejos siguen en Todos y en el buscador. */
        const EMBUDO_DESDE_TS = Math.floor(Date.now() / 1000) - <?= max(1, (int)($cfg['reset_dias'] ?? 7)) ?> * 86400;
        function conMovimiento(it) { return Math.max(Number(it.ts || 0), Number(it.ultimo_cliente_ts || 0)) >= EMBUDO_DESDE_TS; }
        function enEmbudo(it) { return it.grupo !== 'archivado' && it.grupo !== 'pago' && !esDemoPresentada(it) && conMovimiento(it); }
        function esNuevo(it) { return enEmbudo(it) && !it.form_recibido; }
        function esConForm(it) { return enEmbudo(it) && !!it.form_recibido; }
        const SUBGRUPOS_CON_FORM = [
            { clave: true,  titulo: 'Completaron el formulario' },
            { clave: false, titulo: 'Todavía no lo completaron' },
        ];
        const SUBGRUPOS_NO_LEIDOS = [
            { clave: 'derivado',    titulo: 'Te derivó la consulta' },
            { clave: 'pago',        titulo: 'Pagaron' },
            { clave: 'prospecto',   titulo: 'Eligieron cómo pagar' },
            { clave: 'presentados', titulo: 'Con la demo entregada' },
            { clave: 'muestra',     titulo: 'Con demo por presentar' },
        ];
        function subGrupoNoLeido(it) {
            if (GRUPOS_SIN_LEER.includes(it.grupo)) {
                if (it.grupo === 'presentados' || it.grupo === 'presentadas_48') return 'presentados';
                if (it.grupo === 'pago') return 'pago';
                if (it.grupo === 'prospecto') return 'prospecto';
                return 'muestra';
            }
            // Lo que entró por el otro camino: el bot dejó de contestar.
            return 'derivado';
        }
        const listaEl   = document.getElementById('listaItems');
        const listaCaja = document.getElementById('convLista');
        const navBtns   = document.querySelectorAll('[data-grupo]');
        const chipsMasEl = document.getElementById('convChipsMas');
        const chipsPanelEl = document.getElementById('convChipsPanel');
        const buscarChatsEl = document.getElementById('convBuscar');
        const buscarMensajesEl = document.getElementById('convBuscarMensajes');
        let buscarMensajesTimer = null;
        let buscarMensajesToken = 0;
        const fechaToggleEl = document.getElementById('convFechaToggle');
        const fechaPanelEl = document.getElementById('convFechaPanel');
        const fechaChipsEl = document.getElementById('convFechaChips');
        const fechaCuentaEl = document.getElementById('convFechaCuenta');

        /* Vista + canal (4-nov): la vista es una sola (un chip de arriba o una de
         * «Más») y el canal (Solo WhatsApp / Solo Instagram) se SUMA a la que esté
         * elegida en vez de pisarla. Se guardan juntos en wabotFiltros: [vista] o
         * [vista, canal]. Un guardado viejo con el canal solo (cuando 'whatsapp' e
         * 'instagram' eran vistas) queda como Todos con ese canal; uno con una vista
         * que ya no existe, como Todos (migra solo los viejos Bot/Yo). */
        const CANALES = new Set(['whatsapp', 'instagram']);
        let filtrosGuardados = [];
        try { filtrosGuardados = JSON.parse(localStorage.getItem('wabotFiltros') || '[]'); } catch (e) {}
        if (!Array.isArray(filtrosGuardados)) filtrosGuardados = [];
        /* Sin leer se combina (Pablo, 11-nov: "Sin leer con Demo, así veo los chats
         * de demo sin leer"): ya no es una vista, es un interruptor que se SUMA a la
         * vista elegida, igual que el canal. Sin leer + Todos = todos los sin leer
         * (lo mismo que antes era la vista Sin leer sola). Un guardado viejo con
         * 'no_leidos' como vista queda como Todos con Sin leer prendido. */
        const FILTROS_DISPONIBLES = new Set([...document.querySelectorAll('[data-grupo]')].map(b => b.dataset.grupo).filter(g => g !== 'no_leidos'));
        let vistaActiva = filtrosGuardados.find(f => FILTROS_DISPONIBLES.has(f)) || 'todos_humano';
        let canalActivo = filtrosGuardados.find(f => CANALES.has(f)) || '';
        let sinLeerActivo = filtrosGuardados.includes('no_leidos');
        function guardarFiltros() {
            const f = [vistaActiva];
            if (canalActivo) f.push(canalActivo);
            if (sinLeerActivo) f.push('no_leidos');
            try { localStorage.setItem('wabotFiltros', JSON.stringify(f)); } catch (e) {}
        }
        function cumpleCanal(it) {
            if (!canalActivo) return true;
            return canalActivo === 'instagram' ? it.canal === 'instagram' : it.canal !== 'instagram';
        }
        // El nombre de cada filtro, antes de que se le pegue el globito de sin leer.
        for (const b of document.querySelectorAll('[data-grupo], [data-canal]')) b.dataset.etiqueta = b.textContent.trim();
        let itemsCache = [];
        /* La lista incremental (9-nov): el server manda solo lo que cambió desde la
           vuelta anterior (ts) y lo que desapareció. La primera vuelta trae los
           últimos 30 días; «Cargar anteriores», buscar un chat, filtrar por fecha o la
           vista Archivados traen el resto una sola vez. */
        const itemsPorTel = new Map();
        let listaTs = 0, listaCompleta = false, listaTotal = 0, listaVersion = 0, listaCargandoTodo = false, listaPintadaUnaVez = false;
        /* 10-dic: los chats donde el bot está por contestar (esperando, pensando, escribiendo) o se
           está transcribiendo un audio: la fila lo dice en lugar del último mensaje, como el
           «escribiendo…» de WhatsApp. Viene entero en cada vuelta de la lista (es chico). */
        let turnosLista = {};
        const TURNO_LISTA = {
            esperando:      { ico: '🤖', txt: 'El bot va a contestar…' },
            cola:           { ico: '🤖', txt: 'El bot va a contestar…' },
            transcribiendo: { ico: '🎙', txt: 'Transcribiendo lo que mandó…' },
            pensando:       { ico: '🤖', txt: 'El bot está pensando…' },
            enviando:       { ico: '🤖', txt: 'El bot está escribiendo…' },
            postergado:     { ico: '🤖', txt: 'El bot va a contestar…' },
        };
        /* Lo que el bot dejó en espera mientras Pablo escribía (10-dic): vencido el latido, se pide que
           conteste. Una vez cada 20 s por chat como mucho; el servidor no lo repite (candado). */
        window.wabotTurnoRetomar = function (tel) {
            const pedidos = (window._wabotRetomarPedidos = window._wabotRetomarPedidos || {});
            if (!tel || Date.now() - (pedidos[tel] || 0) < 20000) return;
            pedidos[tel] = Date.now();
            fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ accion: 'bot_retomar', tel }) }).catch(() => {});
        };
        function aplicarLista(j) {
            let cambio = false;
            if (j && j.turnos && typeof j.turnos === 'object') {
                turnosLista = j.turnos;
                for (const [tel, tu] of Object.entries(turnosLista)) if (tu && tu.estado === 'postergado' && !tu.pablo) window.wabotTurnoRetomar(tel);
            }
            if (!j.incremental) { itemsPorTel.clear(); cambio = true; listaCompleta = !(Number(j.omitidas) > 0); }
            for (const it of (j.items || [])) { itemsPorTel.set(it.tel, it); cambio = true; }
            for (const tel of (j.quitados || [])) { if (itemsPorTel.delete(tel)) cambio = true; }
            if (typeof j.ts === 'number') listaTs = j.ts;
            if (typeof j.total === 'number') listaTotal = j.total;
            if (cambio) {
                listaVersion++;
                itemsCache = [...itemsPorTel.values()].sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));
            }
            pintarLista(itemsCache);
            if (!listaPintadaUnaVez) { listaPintadaUnaVez = true; restaurarScrollLista(); }
        }
        function necesitaListaCompleta() {
            return !listaCompleta && (buscarChatsEl.value.trim().length > 0 || fechasChatsSeleccionadas.size > 0 || vistaActiva === 'archivado');
        }
        /* "Copiar" (Pablo, 3-nov): con la vista Sin leer, todos esos chats juntos,
         * los últimos 10 mensajes de cada uno. Los arma el server (la lista no trae los mensajes).
         * Con el canal elegido (4-nov), solo los de ese canal: lo mismo que se ve en la lista. */
        const btnCopiarSinLeer = document.getElementById('convCopiarSinLeer');
        const sepCopiarEl = document.getElementById('convCopiarSep');
        btnCopiarSinLeer?.addEventListener('click', async () => {
            const tels = itemsCache.filter(entraEnGrupoActivo)
                .sort((a, b) => Number(b.ultimo_cliente_ts || 0) - Number(a.ultimo_cliente_ts || 0)).map(it => it.tel);
            if (!tels.length) return;
            const previo = btnCopiarSinLeer.textContent;
            btnCopiarSinLeer.disabled = true;
            btnCopiarSinLeer.textContent = 'Copiando…';
            let texto = '';
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'conv_copiar_sin_leer', tels: JSON.stringify(tels) }), credentials: 'same-origin' });
                texto = (await r.json()).texto || '';
            } catch (e) {}
            if (texto) {
                try {
                    await navigator.clipboard.writeText(texto);
                } catch (err) {
                    const caja = document.createElement('textarea');
                    caja.value = texto;
                    document.body.appendChild(caja);
                    caja.select();
                    document.execCommand('copy');
                    caja.remove();
                }
            }
            btnCopiarSinLeer.textContent = texto ? 'Copiados ' + tels.length + ' ✓' : 'No se pudo';
            setTimeout(() => { btnCopiarSinLeer.textContent = previo; btnCopiarSinLeer.disabled = false; }, 1800);
        });
        let sincronizado = false;
        let firmaLista = '';
        // Persistido: abrir un chat navega a admin.php?ver=… (recarga la página
        // entera), así que sin esto el filtro de fecha se perdía cada vez.
        let fechasGuardadas = [];
        try { fechasGuardadas = JSON.parse(localStorage.getItem('wabotFechas') || '[]'); } catch (e) {}
        const fechasChatsSeleccionadas = new Set(Array.isArray(fechasGuardadas) ? fechasGuardadas : []);
        function guardarFechasSeleccionadas() {
            try { localStorage.setItem('wabotFechas', JSON.stringify([...fechasChatsSeleccionadas])); } catch (e) {}
        }

        const canalBtns = document.querySelectorAll('[data-canal]');
        const chipsMasTxtEl = document.getElementById('convChipsMasTxt');
        function pintarChips() {
            for (const b of navBtns) {
                const on = b.dataset.grupo === 'no_leidos' ? sinLeerActivo : b.dataset.grupo === vistaActiva;
                b.classList.toggle('on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
            for (const b of canalBtns) {
                const on = b.dataset.canal === canalActivo;
                b.classList.toggle('on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
            // Lo elegido adentro de «Más» se ve en el botón (4-nov): con el panel
            // cerrado no había forma de saber que la lista estaba filtrada por eso.
            if (chipsMasEl && chipsMasTxtEl) {
                const enMas = [...chipsPanelEl.querySelectorAll('[data-grupo]')].find(b => b.dataset.grupo === vistaActiva);
                const partes = [];
                if (enMas) partes.push(enMas.dataset.etiqueta);
                if (canalActivo) partes.push(canalActivo === 'instagram' ? 'Solo IG' : 'Solo WA');
                chipsMasTxtEl.textContent = partes.length ? partes.join(' · ') : 'Más';
                chipsMasEl.classList.toggle('on', partes.length > 0);
            }
        }

        function elegirVista(grupo) {
            vistaActiva = grupo;
            guardarFiltros();
            pintarChips();
            pintarLista(itemsCache);
        }
        // Sin leer se prende y se apaga tocándolo; nunca cambia la vista (11-nov).
        function alternarSinLeer() {
            sinLeerActivo = !sinLeerActivo;
            guardarFiltros();
            pintarChips();
            pintarLista(itemsCache);
        }
        // El canal se prende y se apaga tocándolo; nunca cambia la vista.
        function alternarCanal(canal) {
            canalActivo = canalActivo === canal ? '' : canal;
            guardarFiltros();
            pintarChips();
            pintarLista(itemsCache);
        }
        function cerrarPanelMas() {
            if (!chipsPanelEl || chipsPanelEl.hidden) return;
            chipsPanelEl.hidden = true;
            chipsMasEl.setAttribute('aria-expanded', 'false');
        }

        for (const b of navBtns) {
            b.addEventListener('click', () => {
                if (b.dataset.grupo === 'no_leidos') { alternarSinLeer(); return; }
                elegirVista(b.dataset.grupo);
                if (chipsPanelEl && chipsPanelEl.contains(b)) cerrarPanelMas();
            });
        }
        for (const b of canalBtns) {
            b.addEventListener('click', () => { alternarCanal(b.dataset.canal); cerrarPanelMas(); });
        }
        if (chipsMasEl) {
            chipsMasEl.addEventListener('click', () => {
                const abierto = chipsPanelEl.hidden;
                chipsPanelEl.hidden = !abierto;
                chipsMasEl.setAttribute('aria-expanded', abierto ? 'true' : 'false');
            });
            document.addEventListener('click', (ev) => {
                if (chipsPanelEl.hidden) return;
                if (chipsMasEl.contains(ev.target) || chipsPanelEl.contains(ev.target)) return;
                cerrarPanelMas();
            });
            document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarPanelMas(); });
        }

        /* El aviso de los pagos de MP sin dueño (4-nov): siempre arriba de la lista
         * cuando hay alguno, con el número que trae cada refresco. */
        const avisoPagosEl = document.getElementById('convClientesPagos');
        const avisoPagosTxtEl = document.getElementById('convClientesPagosTxt');
        function pintarAvisoPagos(n) {
            if (!avisoPagosEl || typeof n !== 'number') return;
            avisoPagosEl.hidden = n <= 0;
            if (avisoPagosTxtEl && n > 0) avisoPagosTxtEl.textContent = n + (n === 1 ? ' pago' : ' pagos') + ' de Mercado Pago sin asignar';
        }

        function hora(ts) {
            if (!ts) return '';
            const f = new Date(ts * 1000), hoy = new Date();
            const mismoDia = f.toDateString() === hoy.toDateString();
            const dosDig = n => String(n).padStart(2, '0');
            return mismoDia ? dosDig(f.getHours()) + ':' + dosDig(f.getMinutes())
                            : dosDig(f.getDate()) + '/' + dosDig(f.getMonth() + 1);
        }

        function normalizarBusqueda(valor) {
            return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        }

        function fechaInicioInfo(it) {
            const ts = Number(it.inicio_ts || 0);
            if (!ts) return { key: 'sin-fecha', label: 'Sin fecha', orden: -Infinity };
            const f = new Date(ts * 1000);
            const dos = n => String(n).padStart(2, '0');
            return {
                key: f.getFullYear() + '-' + dos(f.getMonth() + 1) + '-' + dos(f.getDate()),
                label: dos(f.getDate()) + '/' + dos(f.getMonth() + 1) + '/' + f.getFullYear(),
                orden: f.getTime(),
            };
        }

        function coincideBusquedaChat(it, termino) {
            const q = normalizarBusqueda(termino);
            if (!q) return true;
            const texto = normalizarBusqueda([
                it.nombre_agenda, it.nombre_negocio, it.nombre,
                it.tel, it.channel_user_id, it.telefono_wsp, it.codigo,
            ].join(' '));
            if (texto.includes(q)) return true;
            const digitos = String(termino).replace(/\D/g, '');
            if (!digitos) return false;
            return [it.tel, it.channel_user_id, it.telefono_wsp]
                .map(v => String(v || '').replace(/\D/g, ''))
                .some(v => v.includes(digitos));
        }

        // Resuelto en el server (wabot_conv_rta): mismo criterio en todos lados.
        function esRTA(it) {
            return !!it.rta;
        }

        function botonFavorito(it) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'conv-favorito' + (it.favorito ? ' on' : '');
            b.textContent = it.favorito ? '★' : '☆';
            b.title = it.favorito ? 'Quitar de favoritos' : 'Marcar como favorito';
            b.setAttribute('aria-label', b.title);
            b.setAttribute('aria-pressed', it.favorito ? 'true' : 'false');
            b.addEventListener('click', async ev => {
                ev.preventDefault();
                ev.stopPropagation();
                b.disabled = true;
                try {
                    const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({ accion: 'conv_favorito', tel: it.tel, ajax: '1' }) });
                    const j = await r.json();
                    if (!j.ok) throw new Error('No se pudo guardar.');
                    await refrescarLista();
                } catch (e) {
                    b.disabled = false;
                }
            });
            return b;
        }

        function cumpleFiltro(it, filtro) {
            if (filtro === 'no_leidos') return esNoLeido(it);
            if (filtro === 'nuevos') return esNuevo(it);
            if (filtro === 'con_form') return esConForm(it);
            if (filtro === 'todos_humano') return it.grupo !== 'archivado';
            if (filtro === 'demos_presentadas') return esDemoPresentada(it);
            // Los que ya son clientes (2-nov): pagaron o son el chat de un cliente del admin (clientes.php).
            if (filtro === 'clientes') return !!it.cliente;
            // Lo que va contestando el bot (9-oct): charlas donde conversó en la última semana, o con una sugerencia lista.
            if (filtro === 'bot') return it.grupo !== 'archivado' && (!!it.sugerencia || Number(it.bot_conversa_ts || 0) >= EMBUDO_DESDE_TS);
            if (filtro === 'favorito') return !!it.favorito;
            // Dijeron "te hablo el martes" (o le pusiste fecha a mano): sin avisos automáticos hasta ese día.
            if (filtro === 'retomar') return it.grupo !== 'archivado' && Number(it.retomar_ts || 0) * 1000 > Date.now();
            if (filtro === 'instagram') return it.canal === 'instagram';
            if (filtro === 'whatsapp') return it.canal !== 'instagram';
            if (filtro === 'rta') return esRTA(it);
            return (GRUPOS_VALIDOS.has(it.grupo) ? it.grupo : 'chat') === filtro;
        }

        /* Vencimiento (Pablo, 4-oct: "si una persona no contesta por 24 h, que se
         * vaya el chat; si contesta, que reaparezca"): pasadas 24 h desde el
         * último mensaje del cliente, el chat sale de las vistas de trabajo.
         * Vuelve solo apenas escribe. Es solo la lista: las plantillas y los
         * seguimientos automáticos salen igual. Favoritos, Demos presentadas,
         * los filtros de "más" y el buscador lo siguen mostrando. */
        const VISTAS_CON_VENCIMIENTO = new Set(['no_leidos', 'nuevos', 'con_form', 'todos_humano']);
        function vencido(it) {
            const ultimo = Number(it.ultimo_cliente_ts || 0);
            return ultimo > 0 && Date.now() / 1000 - ultimo > 24 * 3600;
        }
        function visibleEn(it, filtro) {
            // Pidió info, recibió la bienvenida y no contestó más: no va en ninguna
            // vista (Pablo, 4-oct). Sigue en la descarga de chats y en el buscador.
            // En la vista Bot sí: ahí se mira lo que contestó el bot aunque el cliente no haya vuelto a escribir.
            // Y en Clientes (2-nov): el que ya es cliente aparece siempre, aunque su chat sea solo la bienvenida.
            if (it.sin_respuesta_bienvenida && filtro !== 'bot' && filtro !== 'clientes') return false;
            if (VISTAS_CON_VENCIMIENTO.has(filtro) && vencido(it)) return false;
            return cumpleFiltro(it, filtro);
        }
        function entraEnGrupoActivo(it) {
            if (!cumpleCanal(it)) return false;
            if (!sinLeerActivo) return visibleEn(it, vistaActiva);
            // Con Todos, todos los sin leer (como la vieja vista Sin leer sola).
            return visibleEn(it, 'no_leidos') && (vistaActiva === 'todos_humano' || visibleEn(it, vistaActiva));
        }

        function renderFechasChats() {
            const porFecha = new Map();
            for (const it of itemsCache) {
                if (!entraEnGrupoActivo(it)) continue;
                const info = fechaInicioInfo(it);
                const actual = porFecha.get(info.key);
                if (actual) actual.cuenta++;
                else porFecha.set(info.key, { ...info, cuenta: 1 });
            }
            for (const key of [...fechasChatsSeleccionadas]) {
                if (!porFecha.has(key)) fechasChatsSeleccionadas.delete(key);
            }

            fechaChipsEl.innerHTML = '';
            if (!porFecha.size) {
                const vacio = document.createElement('p');
                vacio.className = 'conv-fecha-vacio';
                vacio.textContent = 'No hay fechas en esta lista.';
                fechaChipsEl.appendChild(vacio);
            } else {
                const todas = document.createElement('button');
                todas.type = 'button';
                todas.className = 'conv-fecha-chip' + (!fechasChatsSeleccionadas.size ? ' on' : '');
                todas.dataset.fechaChat = '__todas';
                todas.textContent = 'Todas';
                fechaChipsEl.appendChild(todas);

                const fechas = [...porFecha.values()].sort((a, b) => b.orden - a.orden);
                for (const info of fechas) {
                    const boton = document.createElement('button');
                    boton.type = 'button';
                    boton.className = 'conv-fecha-chip' + (fechasChatsSeleccionadas.has(info.key) ? ' on' : '');
                    boton.dataset.fechaChat = info.key;
                    boton.append(document.createTextNode(info.label));
                    const cuenta = document.createElement('span');
                    cuenta.textContent = info.cuenta;
                    boton.appendChild(cuenta);
                    fechaChipsEl.appendChild(boton);
                }
            }

            const cantidad = fechasChatsSeleccionadas.size;
            fechaCuentaEl.hidden = cantidad === 0;
            fechaCuentaEl.textContent = cantidad;
            fechaToggleEl.classList.toggle('filtrando', cantidad > 0);
        }

        function modoMensajes() {
            return buscarMensajesEl.value.trim().length >= 2;
        }

        function pintarLista(items) {
            itemsCache = items;
            // Mientras se están mostrando resultados de "buscar en los mensajes",
            // el refresco automático de la lista (cada 8 s) no debe pisarlos: esos
            // resultados vienen de otro endpoint y tienen otra forma.
            if (modoMensajes()) return;

            if (!sincronizado) {
                sincronizado = true;
                pintarChips();
            }

            renderFechasChats();
            const termino = buscarChatsEl.value.trim();
            const buscandoGeneral = termino.length > 0;
            // Los borradores también cambian la fila ("Borrador: …"), aunque no llegue nada nuevo.
            let firmaBorradores = '';
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('wabot_borrador_')) firmaBorradores += k + '=' + localStorage.getItem(k) + '\n';
                }
            } catch (e) {}
            // Lo que falta de la lista (chats viejos) se pide una sola vez cuando hace falta.
            if (necesitaListaCompleta() && !listaCargandoTodo) refrescarLista({ todo: true });
            const firma = listaVersion + '/' + items.length + '|' + vistaActiva + '/' + canalActivo + '/' + sinLeerActivo + '|' + termino + '|'
                + [...fechasChatsSeleccionadas].sort().join(',') + '|' + firmaBorradores + '|' + (listaCompleta ? 'c' : listaTotal) + (listaCargandoTodo ? 'L' : '')
                + '|' + JSON.stringify(turnosLista);
            if (firma === firmaLista) return;
            firmaLista = firma;

            listaEl.innerHTML = '';
            // Todos los números cuentan lo mismo: cuántas conversaciones hay en
            // ese grupo. Antes Demos y Presentados mostraban cuántas tenían algo
            // sin leer, así que "Demos 0" convivía con tres demos por diseñar y
            // no había forma de saber qué medía cada número.
            const cuentas = { no_leidos: 0, favorito: 0, rta: 0, pago: 0, interesado: 0, chat: 0, muestra: 0, presentados: 0, presentadas_48: 0, archivado: 0 };
            let visibles = 0;
            const renderizados = [];   // {it, el} — se agrupan con encabezados solo en "No leídos"

            for (const it of items) {
                const grupo = GRUPOS_VALIDOS.has(it.grupo) ? it.grupo : 'chat';
                cuentas[grupo]++;
                if (esNoLeido(it)) cuentas.no_leidos++;
                if (it.favorito) cuentas.favorito++;
                if (esRTA(it)) cuentas.rta++;
                if (!buscandoGeneral && !entraEnGrupoActivo(it)) continue;
                if (!buscandoGeneral && fechasChatsSeleccionadas.size && !fechasChatsSeleccionadas.has(fechaInicioInfo(it).key)) continue;
                if (!coincideBusquedaChat(it, termino)) continue;
                visibles++;

                const a = document.createElement('a');
                a.className = 'conv-item' + (it.tel === SEL ? ' on' : '') + (esNoLeido(it) ? ' sin-leer' : '') + (it.grupo === 'pago' ? ' pago-avisado' : '');
                a.href = 'admin.php?tab=conversaciones&ver=' + encodeURIComponent(it.tel);
                a.addEventListener('click', ev => alClickFila(ev, it.tel));

                if (it.foto) {
                    const foto = document.createElement('img');
                    foto.className = 'conv-item-foto';
                    foto.src = 'admin.php?accion=media&tel=' + encodeURIComponent(it.tel) + '&archivo=' + encodeURIComponent(it.foto) + '&modo=mini';
                    foto.loading = 'lazy';
                    foto.alt = '';
                    a.appendChild(foto);
                }
                const body = document.createElement('div');
                body.className = 'conv-item-body';

                const top = document.createElement('div');
                top.className = 'conv-item-top';
                const nombreBox = document.createElement('span');
                nombreBox.className = 'conv-item-nombre';
                const tel = document.createElement('span');
                tel.className = 'conv-item-tel';
                const contacto = it.canal === 'instagram'
                    ? ('Instagram · ' + (it.channel_user_id || it.tel))
                    : ('+' + (it.channel_user_id || it.tel));
                tel.textContent = it.nombre_agenda || it.nombre || contacto;
                if (it.nombre_agenda || it.nombre) tel.title = contacto;
                nombreBox.appendChild(tel);
                const etiqueta = it.grupo === 'prospecto' ? { txt: 'PROSP', cls: 'prosp', tit: 'Eligió cómo pagar: el bot se calló, seguí la venta a mano.' } : null;
                if (etiqueta) {
                    const tag = document.createElement('span');
                    tag.className = 'estado-tag estado-tag--' + etiqueta.cls;
                    tag.textContent = etiqueta.txt;
                    tag.title = etiqueta.tit;
                    nombreBox.appendChild(tag);
                }
                // Hay una sugerencia del flujo comercial lista para mandar (9-oct).
                if (it.sugerencia) {
                    const tagSug = document.createElement('span');
                    tagSug.className = 'estado-tag estado-tag--sug';
                    tagSug.textContent = '💡';
                    tagSug.title = 'El bot dejó una sugerencia de respuesta: abrí el chat para mandarla, editarla o descartarla.';
                    nombreBox.appendChild(tagSug);
                }
                if (esRTA(it)) {
                    const tagRta = document.createElement('span');
                    tagRta.className = 'estado-tag estado-tag--rta';
                    tagRta.textContent = 'RTA';
                    tagRta.title = 'Ya le contestaste vos a mano: queda esperando al cliente.';
                    nombreBox.appendChild(tagRta);
                }
                if (it.contestado) {
                    const tagOk = document.createElement('span');
                    tagOk.className = 'estado-tag estado-tag--ok';
                    tagOk.textContent = 'OK';
                    tagOk.title = 'Lo marcaste como contestado por afuera: no está ni en SL ni en RTA.';
                    nombreBox.appendChild(tagOk);
                }
                if (it.codigo) {
                    const cod = document.createElement('span');
                    cod.className = 'estado-tag estado-tag--cod';
                    cod.textContent = it.codigo;
                    cod.title = 'Código del cliente: el que va en el link del formulario. Se puede buscar acá arriba.';
                    nombreBox.appendChild(cod);
                }
                const derecha = document.createElement('span');
                derecha.className = 'conv-item-derecha';
                derecha.appendChild(botonFavorito(it));
                const h = document.createElement('span');
                h.className = 'conv-item-hora';
                h.textContent = hora(it.ts);
                derecha.appendChild(h);
                if (esNoLeido(it)) {
                    const globo = document.createElement('span');
                    globo.className = 'conv-item-globo';
                    globo.textContent = it.sin_leer_cuenta > 0 ? it.sin_leer_cuenta : 1;
                    globo.title = 'Mensajes sin leer';
                    derecha.appendChild(globo);
                }
                top.appendChild(nombreBox); top.appendChild(derecha);

                const ult = document.createElement('div');
                ult.className = 'conv-item-ult';
                // Lo que quedó escrito sin mandar en ese chat, como en WhatsApp (9-oct).
                let borrador = '';
                try { borrador = (localStorage.getItem('wabot_borrador_' + it.tel) || '').replace(/\s+/g, ' ').trim(); } catch (e) {}
                // 10-dic: el bot está por contestar en este chat (o se lee un audio): a la vista antes de que salga.
                const turnoFila = turnosLista[it.tel];
                const turnoInfo = turnoFila && !turnoFila.pablo ? TURNO_LISTA[turnoFila.estado] : null;
                if (turnoInfo) {
                    const marca = document.createElement('span');
                    marca.className = 'conv-item-turno';
                    marca.textContent = turnoInfo.ico + ' ' + turnoInfo.txt;
                    ult.appendChild(marca);
                    a.classList.add('con-turno');
                } else if (borrador) {
                    const marca = document.createElement('span');
                    marca.className = 'conv-item-borrador';
                    marca.textContent = 'Borrador: ';
                    ult.append(marca, borrador);
                } else {
                    ult.textContent = (it.quien === 'cliente' ? '' : (it.quien === 'humano' ? 'Vos: ' : 'Bot: ')) + (it.ult || '—');
                }

                // Las filas quedan limpias: el filtro activo ya explica por qué
                // está cada chat.
                body.appendChild(top); body.appendChild(ult);
                a.appendChild(body);
                renderizados.push({ it, el: a });
            }

            const soloSinLeer = sinLeerActivo;
            const soloConForm = vistaActiva === 'con_form';
            if (soloConForm && !buscandoGeneral) {
                for (const sub of SUBGRUPOS_CON_FORM) {
                    const deEsteGrupo = renderizados.filter(r => !!r.it.form_completado === sub.clave);
                    if (!deEsteGrupo.length) continue;
                    const encabezado = document.createElement('div');
                    encabezado.className = 'conv-sub-header';
                    encabezado.textContent = sub.titulo;
                    listaEl.appendChild(encabezado);
                    for (const r of deEsteGrupo) listaEl.appendChild(r.el);
                }
            } else if (soloSinLeer && !buscandoGeneral) {
                // Presentadas / Demos / Chats normales, en ese orden, cada una con
                // su encabezado — solo si tiene algo, para no listar títulos vacíos.
                for (const sub of SUBGRUPOS_NO_LEIDOS) {
                    const deEsteGrupo = renderizados.filter(r => subGrupoNoLeido(r.it) === sub.clave);
                    if (!deEsteGrupo.length) continue;
                    const encabezado = document.createElement('div');
                    encabezado.className = 'conv-sub-header';
                    encabezado.textContent = sub.titulo + ' (' + deEsteGrupo.length + ')';
                    listaEl.appendChild(encabezado);
                    for (const r of deEsteGrupo) listaEl.appendChild(r.el);
                }
            } else {
                for (const r of renderizados) listaEl.appendChild(r.el);
            }

            /* El único número de los filtros (Pablo, 4-oct): cuántos chats de ese
             * filtro tienen mensajes sin leer. Sin ninguno, no se muestra nada. */
            const sinLeer = items.filter(esNoLeido);
            /* Pablo, 6-oct: los sin leer en la pestaña del navegador, como
             * WhatsApp. Embebido, se lo pasa al admin; suelto, lo pone acá. */
            const sinLeerVisibles = sinLeer.filter(it => visibleEn(it, 'no_leidos'));
            const nSinLeer = sinLeerVisibles.length;
            if (window.parent !== window) {
                try { parent.postMessage({ wabotSinLeer: nSinLeer }, location.origin); } catch (e) {}
            } else {
                document.title = (nSinLeer > 0 ? '(' + nSinLeer + ') ' : '') + 'Bot WhatsApp — Gokywebs';
            }
            for (const b of navBtns) {
                // Con el canal elegido, cada globito cuenta solo los de ese canal (4-nov).
                // 11-nov: el globito cuenta lo mismo que muestra «Sin leer» + ese filtro
                // (antes Demos contaba los sin leer de hace más de 24 h, que Sin leer ya no lista: decía 4 y había 1).
                const g = b.dataset.grupo;
                const n = sinLeerVisibles.filter(it => cumpleCanal(it) && (g === 'no_leidos' || g === 'todos_humano' || visibleEn(it, g))).length;
                let globo = b.querySelector('.conv-chip-n');
                if (n > 0 && !globo) {
                    globo = document.createElement('span');
                    globo.className = 'conv-chip-n';
                    b.append(globo);
                }
                if (globo) {
                    if (n > 0) globo.textContent = n;
                    else globo.remove();
                }
                b.classList.toggle('tiene', n > 0);
                b.title = (b.title || '').replace(/ \(\d+ con mensajes sin leer\)$/, '') + (n > 0 ? ' (' + n + ' con mensajes sin leer)' : '');
            }
            if (btnCopiarSinLeer) {
                btnCopiarSinLeer.hidden = !(sinLeerActivo && sinLeer.some(entraEnGrupoActivo));
                if (sepCopiarEl) sepCopiarEl.hidden = btnCopiarSinLeer.hidden;
            }
            if (!visibles) {
                const filtrando = termino || fechasChatsSeleccionadas.size || vistaActiva || canalActivo;
                listaEl.innerHTML = '<p class="conv-vacio">'
                    + (filtrando ? (listaCargandoTodo ? 'Buscando también en los chats anteriores…' : 'No hay chats que coincidan con los filtros.') : 'Ninguna demo ni charla con demo entregada.')
                    + '</p>';
            }
            // Los chats sin movimiento en los últimos 30 días se cargan a pedido (9-nov).
            if (!listaCompleta && !buscandoGeneral && listaTotal > itemsCache.length) {
                const mas = document.createElement('button');
                mas.type = 'button';
                mas.className = 'sec conv-cargar-mas';
                mas.textContent = listaCargandoTodo ? 'Cargando…' : 'Cargar los ' + (listaTotal - itemsCache.length) + ' chats anteriores';
                mas.disabled = listaCargandoTodo;
                mas.addEventListener('click', () => refrescarLista({ todo: true }));
                listaEl.appendChild(mas);
            }
        }

        buscarChatsEl.addEventListener('input', () => {
            firmaLista = '';
            pintarLista(itemsCache);
        });

        // Resalta, dentro del fragmento que mandó el servidor, la parte que
        // coincide con lo buscado — mismo criterio (sin acentos, sin mayúsculas)
        // que arma el fragmento del lado de PHP.
        function resaltarCoincidencia(texto, termino) {
            const idx = normalizarBusqueda(texto).indexOf(normalizarBusqueda(termino));
            if (idx === -1) return document.createTextNode(texto);
            const frag = document.createDocumentFragment();
            if (idx > 0) frag.appendChild(document.createTextNode(texto.slice(0, idx)));
            const marca = document.createElement('mark');
            marca.className = 'conv-resaltado';
            marca.textContent = texto.slice(idx, idx + termino.length);
            frag.appendChild(marca);
            if (idx + termino.length < texto.length) frag.appendChild(document.createTextNode(texto.slice(idx + termino.length)));
            return frag;
        }

        function pintarResultadosMensajes(items, termino) {
            listaEl.innerHTML = '';
            if (!items.length) {
                const p = document.createElement('p');
                p.className = 'conv-vacio';
                p.textContent = 'Ningún mensaje contiene "' + termino + '".';
                listaEl.appendChild(p);
                return;
            }
            for (const it of items) {
                const a = document.createElement('a');
                a.className = 'conv-item conv-item-mensaje';
                a.href = 'admin.php?tab=conversaciones&ver=' + encodeURIComponent(it.tel);
                a.addEventListener('click', ev => alClickFila(ev, it.tel));

                const body = document.createElement('div');
                body.className = 'conv-item-body';

                const top = document.createElement('div');
                top.className = 'conv-item-top';
                const nombreBox = document.createElement('span');
                nombreBox.className = 'conv-item-nombre';
                const tel = document.createElement('span');
                tel.className = 'conv-item-tel';
                tel.textContent = it.nombre_agenda || it.nombre_negocio || it.tel;
                const tag = document.createElement('span');
                tag.className = 'canal-tag canal-tag--' + (it.canal === 'instagram' ? 'instagram' : 'whatsapp');
                tag.textContent = it.canal === 'instagram' ? 'IG' : 'WA';
                nombreBox.appendChild(tel); nombreBox.appendChild(tag);
                const cuenta = document.createElement('span');
                cuenta.className = 'conv-item-hora';
                cuenta.textContent = it.total + (it.total === 1 ? ' coincidencia' : ' coincidencias');
                top.appendChild(nombreBox); top.appendChild(cuenta);
                body.appendChild(top);

                for (const c of it.coincidencias) {
                    const linea = document.createElement('div');
                    linea.className = 'conv-item-mensaje-linea';
                    const quien = document.createElement('span');
                    quien.className = 'conv-item-mensaje-quien';
                    quien.textContent = c.quien === 'cliente' ? 'Cliente: ' : (c.quien === 'humano' ? 'Vos: ' : 'Bot: ');
                    linea.appendChild(quien);
                    linea.appendChild(resaltarCoincidencia(c.t, termino));
                    body.appendChild(linea);
                }

                a.appendChild(body);
                listaEl.appendChild(a);
            }
        }

        async function ejecutarBusquedaMensajes() {
            const termino = buscarMensajesEl.value.trim();
            if (termino.length < 2) return;
            const miToken = ++buscarMensajesToken;
            const cargando = document.createElement('p');
            cargando.className = 'conv-vacio';
            cargando.textContent = 'Buscando…';
            listaEl.innerHTML = '';
            listaEl.appendChild(cargando);
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'buscar_mensajes', q: termino }) });
                const j = await r.json();
                if (miToken !== buscarMensajesToken) return;   // se siguió escribiendo, esta respuesta ya quedó vieja
                pintarResultadosMensajes(j.items || [], termino);
            } catch (e) {
                if (miToken !== buscarMensajesToken) return;
                const err = document.createElement('p');
                err.className = 'conv-vacio';
                err.textContent = 'No se pudo buscar. Probá de nuevo.';
                listaEl.innerHTML = '';
                listaEl.appendChild(err);
            }
        }

        buscarMensajesEl.addEventListener('input', () => {
            clearTimeout(buscarMensajesTimer);
            if (!modoMensajes()) {
                buscarMensajesToken++;   // descarta cualquier búsqueda en vuelo
                firmaLista = '';
                pintarLista(itemsCache);
                return;
            }
            buscarMensajesTimer = setTimeout(ejecutarBusquedaMensajes, 350);
        });

        fechaToggleEl.addEventListener('click', () => {
            const abrir = fechaPanelEl.hidden;
            fechaPanelEl.hidden = !abrir;
            fechaToggleEl.classList.toggle('on', abrir);
            fechaToggleEl.setAttribute('aria-expanded', abrir ? 'true' : 'false');
            if (abrir) renderFechasChats();
        });
        fechaChipsEl.addEventListener('click', ev => {
            const boton = ev.target.closest('[data-fecha-chat]');
            if (!boton) return;
            const key = boton.dataset.fechaChat;
            if (key === '__todas') fechasChatsSeleccionadas.clear();
            else if (fechasChatsSeleccionadas.has(key)) fechasChatsSeleccionadas.delete(key);
            else fechasChatsSeleccionadas.add(key);
            guardarFechasSeleccionadas();
            firmaLista = '';
            pintarLista(itemsCache);
        });

        /* "Form al chat": el mensaje con el link del formulario y el código de
           esta charla. Sin el ?c= lo único que ata el envío a la conversación es
           el teléfono que el cliente tipea, y desde Instagram no hay ninguno
           (21-sep). Desde el 4-oct va directo al editor del chat, como las
           respuestas rápidas (Pablo); el portapapeles queda de respaldo. */
        document.addEventListener('click', async (ev) => {
            const boton = ev.target.closest('.form-copiar');
            if (!boton) return;
            const previo = boton.textContent;
            boton.disabled = true;
            boton.textContent = '…';
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'form_link', tel: boton.dataset.tel }) });
                const j = await r.json();
                if (!j.ok) throw new Error(j.error || 'No se pudo armar el link.');
                if (typeof window.gwInsertarEnChat === 'function') {
                    window.gwInsertarEnChat(j.mensaje || j.link);
                    boton.textContent = 'en el chat ✓';
                } else {
                    try {
                        await navigator.clipboard.writeText(j.mensaje || j.link);
                    } catch (err) {
                        const caja = document.createElement('textarea');
                        caja.value = j.mensaje || j.link;
                        document.body.appendChild(caja);
                        caja.select();
                        document.execCommand('copy');
                        caja.remove();
                    }
                    boton.textContent = j.codigo + ' copiado ✓';
                }
                boton.title = j.link;
            } catch (error) {
                boton.textContent = 'no se pudo';
                boton.title = error.message || 'No se pudo armar el link.';
            } finally {
                boton.disabled = false;
                setTimeout(() => { boton.textContent = previo; }, 2200);
            }
        });

        document.addEventListener('click', async (ev) => {
            const boton = ev.target.closest('.tel-copiar');
            if (!boton) return;
            const previo = boton.textContent;
            try {
                await navigator.clipboard.writeText(boton.dataset.tel);
            } catch (err) {
                const caja = document.createElement('textarea');
                caja.value = boton.dataset.tel;
                document.body.appendChild(caja);
                caja.select();
                document.execCommand('copy');
                caja.remove();
            }
            boton.textContent = 'copiado ✓';
            boton.classList.add('copiado');
            setTimeout(() => { boton.textContent = previo; boton.classList.remove('copiado'); }, 1200);
        });

        // La lista llega por accion=lista apenas carga la página (9-nov): la página ya no la trae adentro.
        listaEl.innerHTML = '<p class="conv-vacio">Cargando…</p>';
        refrescarLista();

        function restaurarScrollLista() {
            const scrollListaGuardado = sessionStorage.getItem('wabotListaScroll');
            if (scrollListaGuardado !== null) {
                listaEl.scrollTop = Number(scrollListaGuardado);
                sessionStorage.removeItem('wabotListaScroll');
            }
        }
        window.addEventListener('beforeunload', () => {
            sessionStorage.setItem('wabotListaScroll', String(listaEl.scrollTop));
        });

        /* Aviso de «sin conexión» (4-nov). Los refrescos de la lista (cada 8 s) y
         * del chat (cada 5 s) se tragaban cualquier error con un catch vacío: si se
         * caía internet o vencía la sesión, el panel quedaba congelado en lo último
         * que había traído, sin avisar, y parecía que nadie escribía. Ahora, con 2
         * fallos seguidos de cualquiera de los dos, o apenas la respuesta es la
         * página de la clave (sesión vencida), sale una banda arriba. Se va sola con
         * el primer refresco que vuelve a andar. Embebido, el admin renueva la sesión
         * cada 30 s, así que la de sesión casi siempre se va sola enseguida. */
        const conexionEl = document.getElementById('conexionAviso');
        const conexionFallos = { lista: 0, chat: 0 };
        let conexionSesion = false;
        let conexionEstado = '';
        function conexionResultado(fuente, ok, sesion) {
            // La sesión vencida va aparte y no suma fallos: al volver, no queda un «sin conexión» colgado.
            if (ok) { conexionFallos[fuente] = 0; conexionSesion = false; }
            else if (sesion) conexionSesion = true;
            else conexionFallos[fuente] = (conexionFallos[fuente] || 0) + 1;
            const estado = conexionSesion ? 'sesion' : (Object.values(conexionFallos).some(n => n >= 2) ? 'caida' : '');
            // Solo se reescribe si cambió: cada cambio lo vuelve a anunciar el lector de pantalla.
            if (!conexionEl || estado === conexionEstado) return;
            conexionEstado = estado;
            conexionEl.classList.toggle('conexion-aviso--sesion', estado === 'sesion');
            conexionEl.textContent = '';
            if (estado === 'caida') conexionEl.textContent = 'Sin conexión con el panel — reintentando…';
            if (estado === 'sesion') {
                const volver = document.createElement('a');
                volver.href = 'admin.php?tab=conversaciones' + (SEL ? '&ver=' + encodeURIComponent(SEL) : '') + (window.parent !== window ? '&embed=1' : '');
                volver.textContent = 'volvé a entrar';
                conexionEl.append('Se cerró la sesión — ', volver);
            }
        }
        /* La respuesta de un refresco: JSON, o un error. Si vino HTML con el campo de
         * la clave, es la página de login: la sesión venció (sin sesión, admin.php
         * saltea las acciones y dibuja el login con 200). */
        async function leerJsonPanel(r) {
            if ((r.headers.get('Content-Type') || '').includes('application/json')) return r.json();
            const cuerpo = await r.text().catch(() => '');
            const error = new Error('El panel no devolvió JSON (HTTP ' + r.status + ')');
            error.sesion = r.ok && cuerpo.includes('name="clave"');
            throw error;
        }

        /* Abrir un chat sin recargar la página (9-nov). Antes cada fila era un link a
           admin.php?ver=…: la página entera de nuevo (3,2 MB con la lista adentro, unos
           6 segundos). Ahora se pide solo la sección del chat (?solo=chat) y se
           reemplaza; el script del chat anterior se apaga (window.__wabotChat). La URL
           se actualiza igual (pushState), así «atrás» y recargar siguen funcionando. */
        let abriendoChat = '';
        function alClickFila(ev, tel) {
            if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
            ev.preventDefault();
            abrirChat(tel);
        }
        function mostrarChat(si) {
            const split = document.querySelector('.conv-split');
            if (split) split.classList.toggle('has-sel', !!si);
        }
        function apagarChatActual() {
            const actual = window.__wabotChat;
            window.__wabotChat = null;
            if (actual && typeof actual.destruir === 'function') { try { actual.destruir(); } catch (e) { console.error(e); } }
        }
        async function abrirChat(tel, opciones) {
            const empujar = !(opciones && opciones.empujar === false);
            const url = 'admin.php?tab=conversaciones&ver=' + encodeURIComponent(tel);
            if (tel === SEL && window.__wabotChat && window.__wabotChat.tel === tel) {
                mostrarChat(true);
                if (empujar) try { history.pushState({ tel }, '', url); } catch (e) {}
                return;
            }
            abriendoChat = tel;
            SEL = tel;
            firmaLista = '';
            pintarLista(itemsCache);
            const seccion = document.querySelector('section.conv-main');
            if (seccion) seccion.classList.add('cargando');
            mostrarChat(true);
            let html = '';
            try {
                const r = await fetch(url + '&solo=chat', { credentials: 'same-origin' });
                if (r.ok) html = await r.text();
            } catch (e) {}
            if (abriendoChat !== tel) return;   // eligió otro mientras cargaba
            abriendoChat = '';
            const tpl = document.createElement('template');
            tpl.innerHTML = html;
            const nueva = tpl.content.querySelector('section.conv-main');
            if (!nueva) { location.href = url; return; }   // sesión vencida u otro problema: como antes, la página entera
            const scripts = [...tpl.content.querySelectorAll('script')];
            scripts.forEach(sc => sc.remove());
            apagarChatActual();
            const vieja = document.querySelector('section.conv-main');
            if (vieja) vieja.replaceWith(nueva); else return;
            // Los <script> no corren al insertarlos con innerHTML: se recrean en orden.
            for (const sc of scripts) {
                const n = document.createElement('script');
                n.textContent = sc.textContent;
                document.body.appendChild(n);
                n.remove();
            }
            if (empujar) try { history.pushState({ tel }, '', url); } catch (e) {}
        }
        function cerrarChat(empujar) {
            apagarChatActual();
            SEL = '';
            mostrarChat(false);
            firmaLista = '';
            pintarLista(itemsCache);
            if (empujar) try { history.pushState({ tel: '' }, '', 'admin.php?tab=conversaciones'); } catch (e) {}
        }
        window.addEventListener('popstate', ev => {
            const tel = (ev.state && ev.state.tel) || new URL(location.href).searchParams.get('ver') || '';
            if (tel) abrirChat(tel, { empujar: false }); else cerrarChat(false);
        });
        // «← Todas las conversaciones» (celular) también sin recargar.
        document.addEventListener('click', ev => {
            const a = ev.target.closest('a.conv-volver');
            if (!a || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
            ev.preventDefault();
            cerrarChat(true);
        });

        async function refrescarLista(opciones) {
            // Incremental (9-nov): desde = el ts de la vuelta anterior; todo = también los chats anteriores a 30 días.
            const todo = !!(opciones && opciones.todo) || listaCompleta || necesitaListaCompleta();
            const cargaCompleta = todo && !listaCompleta;
            if (cargaCompleta) { if (listaCargandoTodo) return; listaCargandoTodo = true; firmaLista = ''; pintarLista(itemsCache); }
            let j;
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'lista', desde: String(cargaCompleta ? 0 : listaTs), todo: todo ? '1' : '' }) });
                j = await leerJsonPanel(r);
            } catch (e) {
                if (cargaCompleta) listaCargandoTodo = false;
                conexionResultado('lista', false, !!(e && e.sesion));
                return;
            }
            if (cargaCompleta) listaCargandoTodo = false;
            conexionResultado('lista', true);
            // Un error al pintar no es la conexión: va a la consola, como antes no rompe nada.
            try {
                if (j.items) aplicarLista(j);
                pintarAvisoPagos(j.pagos_sin_asignar);
            } catch (e) { console.error(e); }
        }
        /* ¿Alguien está mirando el panel? (9-oct, "anda muy lento gokywebs"). No,
           si la pestaña del navegador está en segundo plano o el panel está
           embebido en el admin con el iframe oculto (Pablo en otra pestaña):
           un elemento con display:none no tiene rectángulos. Antes la lista
           (todas las charlas) se pedía cada 8 s igual, desde cada panel abierto. */
        function panelALaVista() {
            if (document.hidden) return false;
            try {
                const marco = window.frameElement;
                if (marco && !marco.getClientRects().length) return false;
            } catch (e) {}
            return true;
        }
        setInterval(() => { if (panelALaVista()) refrescarLista(); }, 5000);
        // Al volver a la pestaña, al día enseguida.
        document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarLista(); });
        </script>

        <?php if ($conv): ?>
        <script src="vendor/opus-recorder/recorder.min.js?v=8.0.5"></script>
        <?php if ($soloChat) ob_clean(); ?>
        <script>
        (() => {
        const TEL = <?= json_encode($convClave) ?>;
        /* Abrir otro chat sin recargar la página (9-nov): este script corre una vez
           por chat abierto, adentro de una función, y antes de reemplazar la sección
           el panel llama a window.__wabotChat.destruir(): corta el refresco y los
           listeners del documento (todos van con esta señal) y guarda el borrador. */
        const _chatAbort = new AbortController();
        const _chatTimers = [];
        function _escuchar(objetivo, evento, fn, opciones) {
            const extra = { signal: _chatAbort.signal };
            objetivo.addEventListener(evento, fn, opciones === undefined ? extra
                : (typeof opciones === 'object' && opciones ? Object.assign({}, opciones, extra) : Object.assign({ capture: !!opciones }, extra)));
        }
        window.__wabotChat = { tel: TEL, destruir() {
            _chatAbort.abort();
            _chatTimers.forEach(clearInterval);
            try { if (typeof pararGrabacion === 'function') pararGrabacion(false); } catch (e) {}
            try { if (typeof borradorChatGuardar === 'function') borradorChatGuardar(); } catch (e) {}
        } };
        let ventana = <?= (int)$restante ?>;
        /* Charlas de antes del 9-oct que vinieron de un anuncio: el mensaje no
           guardaba el anuncio (ni su imagen), pero la charla sí su título. */
        const ANUNCIO_CHARLA = <?= json_encode((trim((string)($conv['anuncio_titular'] ?? '')) !== '' || trim((string)($conv['anuncio_id'] ?? '')) !== '')
            ? ['titular' => (string)($conv['anuncio_titular'] ?? ''), 'ts' => (int)($conv['ctwa_clid_ts'] ?? 0), 'viejo' => true]
            : null, JSON_UNESCAPED_UNICODE) ?>;
        // Original o copia de prueba del anuncio (17-oct, wabot_anuncio_variante).
        const ANUNCIO_VARIANTE = <?= json_encode((string)($conv['anuncio_variante'] ?? ''), JSON_UNESCAPED_UNICODE) ?>;

        /* El anuncio del que escribió (9-oct): imagen, título y texto arriba del
           mensaje, como en WhatsApp. Abajo, lo que el bot "ve" en la imagen. */
        function tarjetaAnuncio(a) {
            const caja = document.createElement('div');
            caja.className = 'burb-anuncio';
            if (a.imagen) {
                const src = 'admin.php?accion=media&tel=' + encodeURIComponent(TEL) + '&archivo=' + encodeURIComponent(a.imagen) + '&modo=ver';
                const img = document.createElement('img');
                img.src = src; img.alt = 'Imagen del anuncio'; img.loading = 'lazy';
                img.addEventListener('click', () => window.open(src, '_blank', 'noopener'));
                caja.appendChild(img);
            }
            const txt = document.createElement('div');
            txt.className = 'anuncio-txt';
            const agregar = (tag, clase, texto) => { const el = document.createElement(tag); if (clase) el.className = clase; el.textContent = texto; txt.appendChild(el); return el; };
            agregar('span', 'anuncio-et', (a.media_tipo === 'video' ? 'Desde un anuncio (video)' : 'Desde un anuncio')
                + (ANUNCIO_VARIANTE ? ' · ' + ANUNCIO_VARIANTE : ''));
            if (a.titular) agregar('b', '', a.titular);
            if (a.cuerpo) agregar('span', 'anuncio-cuerpo', a.cuerpo);
            if (a.descripcion) agregar('span', 'anuncio-ve', 'El bot ve: ' + a.descripcion).title = a.descripcion;
            if (a.viejo) agregar('span', 'anuncio-ve', 'La imagen del anuncio se guarda desde el 9-oct.');
            if (a.link && /^https:\/\//i.test(a.link)) {
                const l = agregar('a', '', 'Ver anuncio');
                l.href = a.link; l.target = '_blank'; l.rel = 'noopener';
            }
            caja.appendChild(txt);
            return caja;
        }
        const chat = document.getElementById('chat');
        const txt  = document.getElementById('respTexto');
        // En el celular el atajo «/» no se usa (está la 🔍): placeholder de un renglón.
        if (txt && window.matchMedia('(max-width: 720px)').matches) txt.placeholder = 'Escribí tu respuesta…';
        const resizeGrip = document.getElementById('respResize');
        const btn  = document.getElementById('respEnviar');
        const est  = document.getElementById('respEstado');
        let ultimoRender = '';
        let lineasChat = [];   // las del último pintar(), para "Copiar msjs"

        /* "Copiar msjs" (Pablo, 6-oct): los últimos 10 mensajes del cliente, del
           bot y de Pablo, con el resumen del formulario arriba si lo llenó. */
        const FORM_RESUMEN = <?= json_encode(!empty($formInfo)
            ? 'Formulario' . (!empty($formTs) ? ' (' . date('d/m/Y H:i', $formTs) . ')' : '') . ":\n"
                . implode("\n", array_map(fn($d) => $d['etiqueta'] . ': ' . ($d['valor'] !== '' ? $d['valor'] : '—'), $formInfo))
            : '', JSON_UNESCAPED_UNICODE) ?>;
        function textoUltimosMensajes() {
            const dd = n => String(n).padStart(2, '0');
            const msjs = lineasChat.filter(t => ['cliente', 'bot', 'humano'].includes(t.q)).slice(-10).map(t => {
                const f = new Date((t.ts || 0) * 1000);
                const quien = t.q === 'cliente' ? 'Cliente' : 'Gokywebs';
                const texto = String(t.t || '').trim() || (t.media && t.media.clase ? '[' + t.media.clase + ']' : '');
                return '[' + dd(f.getDate()) + '/' + dd(f.getMonth() + 1) + ' ' + dd(f.getHours()) + ':' + dd(f.getMinutes()) + '] ' + quien + ': ' + texto;
            });
            return (FORM_RESUMEN ? FORM_RESUMEN + '\n\n' : '') + 'Últimos mensajes:\n' + msjs.join('\n');
        }
        document.getElementById('btnCopiarMsjs')?.addEventListener('click', async (ev) => {
            const boton = ev.currentTarget;
            const texto = textoUltimosMensajes();
            try {
                await navigator.clipboard.writeText(texto);
            } catch (err) {
                const caja = document.createElement('textarea');
                caja.value = texto;
                document.body.appendChild(caja);
                caja.select();
                document.execCommand('copy');
                caja.remove();
            }
            const previo = boton.textContent;
            boton.textContent = 'Copiado ✓';
            setTimeout(() => { boton.textContent = previo; }, 1500);
        });

        // Crece con el contenido al escribir, pegar o elegir una respuesta rápida,
        // hasta un máximo que no tape del todo el historial del chat. La manija de
        // arriba lo agranda y lo achica a voluntad (7-oct, Pablo: "no se puede achicar
        // cuando hay mucho texto"): antes la altura nunca bajaba del alto del contenido,
        // así que con un texto largo arrastrar hacia abajo no hacía nada. Ahora el
        // tamaño elegido a mano manda sobre el del contenido (el texto que no entra se
        // desplaza dentro de la caja) hasta que se vacía el cuadro, al enviar, o se
        // vuelve al tamaño automático con doble clic en la manija.
        if (resizeGrip && txt) {
            let altoManual = 0;
            const ajustarAlto = () => {
                if (txt.value === '') altoManual = 0;
                const minimo = parseFloat(getComputedStyle(txt).minHeight) || 44;
                const contenedor = txt.closest('.conv-main');
                const cabecera = contenedor?.querySelector('.conv-head')?.offsetHeight || 0;
                const minimoChat = window.innerWidth <= 720 ? window.innerHeight * .42 : 80;
                const disponible = contenedor ? contenedor.clientHeight - cabecera - minimoChat - 70 : window.innerHeight;
                const maximo = Math.max(minimo, Math.min(window.innerHeight * .8, disponible));
                let alto;
                if (altoManual > 0) {
                    alto = Math.min(maximo, Math.max(minimo, altoManual));
                } else if (txt.value === '') {
                    // Vacío manda el mínimo: Chrome cuenta el placeholder en el
                    // scrollHeight y en el celular (cuadro angosto) lo estiraba a
                    // 4-5 renglones sin nada escrito (13-nov).
                    alto = minimo;
                } else {
                    txt.style.height = 'auto';
                    alto = Math.min(maximo, Math.max(minimo, txt.scrollHeight));
                }
                txt.style.height = alto + 'px';
                txt.style.overflowY = txt.scrollHeight > alto + 1 ? 'auto' : 'hidden';
            };
            txt.addEventListener('input', ajustarAlto);
            _escuchar(window, 'resize', ajustarAlto);
            ajustarAlto();
            resizeGrip.addEventListener('dblclick', () => { altoManual = 0; ajustarAlto(); });
            resizeGrip.addEventListener('pointerdown', ev => {
                if (ev.button !== 0) return;
                ev.preventDefault();
                const inicioY = ev.clientY;
                const inicioAlto = txt.getBoundingClientRect().height;
                resizeGrip.setPointerCapture(ev.pointerId);
                const mover = evento => {
                    altoManual = Math.max(1, inicioAlto + inicioY - evento.clientY);
                    ajustarAlto();
                };
                const terminar = () => {
                    resizeGrip.removeEventListener('pointermove', mover);
                    resizeGrip.removeEventListener('pointerup', terminar);
                    resizeGrip.removeEventListener('pointercancel', terminar);
                };
                resizeGrip.addEventListener('pointermove', mover);
                resizeGrip.addEventListener('pointerup', terminar);
                resizeGrip.addEventListener('pointercancel', terminar);
            });
            resizeGrip.addEventListener('keydown', ev => {
                if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
                ev.preventDefault();
                altoManual = Math.max(1, txt.getBoundingClientRect().height + (ev.key === 'ArrowUp' ? 20 : -20));
                ajustarAlto();
            });
        }

        /* Respuestas rápidas. Un clic solo las copia al editor: siempre se
         * revisan y se mandan con el botón Enviar. Para sumar una, agregá un
         * string al array de la categoría; el buscador con / la incorpora solo.
         * Sin las categorías ocultas y con los montos de ESTA charla ({precio},
         * {mensualidad}, {sena}…, ver wabot_respuestas_rapidas_montos). */
const RESPUESTAS_RAPIDAS = (<?= json_encode(array_map(function ($cat) {
            return ['ico' => $cat['ico'], 'tit' => $cat['titulo'], 'items' => array_values($cat['items'])];
        }, wabot_respuestas_rapidas_visibles($respuestasRapidas, $conv, $cfg)), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>);

        const RR_TODAS = RESPUESTAS_RAPIDAS.flatMap((cat, categoria) =>
            cat.items.map((texto, item) => ({ texto, categoria, item, titulo: cat.tit, ico: cat.ico }))
        );
        const rrBuscador = document.getElementById('rrBuscador');
        const rrBusqueda = document.getElementById('rrBusqueda');
        const rrResultados = document.getElementById('rrResultados');
        let rrCoincidencias = [];
        let rrSeleccion = 0;

        const rrNormalizar = valor => String(valor || '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

        function rrCerrar() {
            rrBuscador.hidden = true;
            rrBusqueda.value = '';
            rrResultados.textContent = '';
        }

        // "Form al chat" (otro <script>) escribe con esto en el editor.
        window.gwInsertarEnChat = texto => rrInsertar(texto);

        function rrInsertar(texto) {
            const actual = txt.value;
            // Un clic en los botones saca el foco del textarea, pero el navegador
            // conserva la última posición del cursor. Insertamos ahí sin borrar
            // ni siquiera un tramo que hubiera quedado seleccionado.
            const posicion = Number.isInteger(txt.selectionEnd) ? txt.selectionEnd : actual.length;
            const antes = actual.slice(0, posicion);
            const despues = actual.slice(posicion);
            const prefijo = antes && !/\s$/.test(antes) ? '\n\n' : '';
            const sufijo = despues && !/^\s/.test(despues) ? '\n\n' : '';
            txt.value = antes + prefijo + texto + sufijo + despues;
            const cursor = (antes + prefijo + texto).length;
            txt.dispatchEvent(new Event('input', { bubbles:true }));
            latidoEscribiendo(false);   // 10-dic: armar la respuesta con una rápida también es estar escribiendo
            txt.focus();
            txt.setSelectionRange(cursor, cursor);
        }

        function rrElegir(indice) {
            const elegida = rrCoincidencias[indice];
            if (!elegida) return;
            rrInsertar(elegida.texto);
            rrCerrar();
        }

        function rrMarcar(indice) {
            if (!rrCoincidencias.length) return;
            rrSeleccion = Math.max(0, Math.min(indice, rrCoincidencias.length - 1));
            rrResultados.querySelectorAll('.rr-resultado').forEach((boton, i) => {
                const elegida = i === rrSeleccion;
                boton.classList.toggle('on', elegida);
                boton.setAttribute('aria-selected', elegida ? 'true' : 'false');
            });
        }

        function rrPintar() {
            const palabras = rrNormalizar(rrBusqueda.value).split(/\s+/).filter(Boolean);
            rrCoincidencias = RR_TODAS.filter(r => {
                const bolsa = rrNormalizar(r.titulo + ' ' + r.texto);
                return palabras.every(p => bolsa.includes(p));
            }).slice(0, 18);
            rrSeleccion = Math.max(0, Math.min(rrSeleccion, rrCoincidencias.length - 1));
            rrResultados.textContent = '';
            if (!rrCoincidencias.length) {
                const vacio = document.createElement('p');
                vacio.className = 'rr-sin-resultados';
                vacio.textContent = 'No hay respuestas que contengan esas palabras.';
                rrResultados.appendChild(vacio);
                return;
            }
            rrCoincidencias.forEach((r, i) => {
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.className = 'rr-resultado' + (i === rrSeleccion ? ' on' : '');
                boton.setAttribute('role', 'option');
                boton.setAttribute('aria-selected', i === rrSeleccion ? 'true' : 'false');
                const categoria = document.createElement('span');
                categoria.className = 'rr-resultado-cat';
                categoria.textContent = r.ico + ' ' + r.titulo;
                const mensaje = document.createElement('span');
                mensaje.textContent = r.texto;
                boton.append(categoria, mensaje);
                boton.addEventListener('mouseenter', () => rrMarcar(i));
                boton.addEventListener('click', () => rrElegir(i));
                rrResultados.appendChild(boton);
            });
        }

        function rrAbrir() {
            rrBuscador.hidden = false;
            rrSeleccion = 0;
            rrPintar();
            rrBusqueda.focus();
        }

        rrBusqueda.addEventListener('input', () => { rrSeleccion = 0; rrPintar(); });
        rrBusqueda.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.preventDefault(); rrCerrar(); txt.focus(); return; }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const paso = e.key === 'ArrowDown' ? 1 : -1;
                rrSeleccion = (rrSeleccion + paso + rrCoincidencias.length) % Math.max(1, rrCoincidencias.length);
                rrMarcar(rrSeleccion);
                rrResultados.querySelector('.rr-resultado.on')?.scrollIntoView({ block:'nearest' });
                return;
            }
            if (e.key === 'Enter') { e.preventDefault(); rrElegir(rrSeleccion); }
        });
        _escuchar(document, 'keydown', e => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !rrBuscador.hidden) return;
            const objetivo = e.target;
            const escribiendo = objetivo instanceof HTMLInputElement || objetivo instanceof HTMLTextAreaElement
                || objetivo?.isContentEditable;
            if (escribiendo && (objetivo !== txt || txt.value.trim() !== '')) return;
            e.preventDefault();
            rrAbrir();
        });
        _escuchar(document, 'mousedown', e => {
            if (!rrBuscador.hidden && !rrBuscador.contains(e.target)) rrCerrar();
        });

        (function armarRespuestasRapidas() {
            const panel = document.getElementById('rrPanel');
            const pop = document.getElementById('rrPop');
            if (!panel || !pop) return;
            const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            // 🔍 abre el buscador de respuestas: es el "/" del teclado, que en el
            // celular no existe.
            panel.innerHTML = `<button type="button" class="rr-cat rr-cat-buscar" aria-label="Buscar una respuesta" title="Buscar una respuesta (atajo: /)">🔍</button>`
                + RESPUESTAS_RAPIDAS.map((cat, i) => `
                <button type="button" class="rr-cat" data-cat="${i}" aria-haspopup="true" aria-expanded="false">
                    <span class="rr-cat-ico" aria-hidden="true">${esc(cat.ico)}</span>${esc(cat.tit)}
                </button>`).join('');

            let abierta = -1;
            const cerrar = () => {
                abierta = -1;
                pop.hidden = true;
                pop.textContent = '';
                panel.querySelectorAll('.rr-cat[data-cat]').forEach(b => b.setAttribute('aria-expanded', 'false'));
            };
            const abrir = i => {
                const cat = RESPUESTAS_RAPIDAS[i];
                if (!cat) return;
                abierta = i;
                pop.innerHTML = `
                    <div class="rr-pop-cab"><span>${esc(cat.ico)} ${esc(cat.tit)}</span>
                        <button type="button" class="rr-pop-cerrar" aria-label="Cerrar" title="Cerrar (Esc)">✕</button></div>
                    <div class="rr-pop-items">${cat.items.map((msg, j) => `<button type="button" class="rr-item" role="menuitem" data-id="${i}.${j}" title="${esc(msg)}">${esc(msg)}</button>`).join('')}</div>`;
                pop.hidden = false;
                pop.scrollTop = 0;
                panel.querySelectorAll('.rr-cat[data-cat]').forEach(b => b.setAttribute('aria-expanded', Number(b.dataset.cat) === i ? 'true' : 'false'));
            };

            panel.addEventListener('click', ev => {
                const b = ev.target.closest('.rr-cat');
                if (!b) return;
                ev.stopPropagation();
                if (b.classList.contains('rr-cat-buscar')) { cerrar(); rrAbrir(); return; }
                const i = Number(b.dataset.cat);
                if (abierta === i) cerrar(); else abrir(i);
            });
            // Clic en un mensaje: solo lo copia al editor. Nunca lo envía.
            pop.addEventListener('click', ev => {
                ev.stopPropagation();
                if (ev.target.closest('.rr-pop-cerrar')) { cerrar(); return; }
                const item = ev.target.closest('.rr-item');
                if (!item) return;
                const [c, j] = item.dataset.id.split('.').map(Number);
                rrInsertar(RESPUESTAS_RAPIDAS[c].items[j]);
                cerrar();
            });
            _escuchar(document, 'click', () => { if (abierta >= 0) cerrar(); });
            _escuchar(document, 'keydown', ev => { if (ev.key === 'Escape' && abierta >= 0) cerrar(); });
        })();

        /* Audios sin transcribir (10-dic): se piden solos, de a uno y una vez por audio mientras el
           chat esté abierto (también los viejos). Los de los últimos 2 minutos no: el webhook
           todavía lo está reintentando (wabot_audio_reintentar). Si no sale, queda «Transcribir». */
        const MARCA_AUDIO = /^\[(audio|nota de voz)\]\s*/;
        const audiosAuto = new Map();   // archivo → 'cola' | 'pidiendo' | 'listo' | 'fallo'
        const audiosRecientes = new Set();
        let audiosAutoCola = Promise.resolve();
        function audioAutoEstado(t) {
            const archivo = t.media.archivo;
            if (audiosAuto.has(archivo)) return audiosAuto.get(archivo);
            const edad = Date.now() / 1000 - Number(t.ts || 0);
            if (edad < 120) {
                if (!audiosRecientes.has(archivo)) {
                    audiosRecientes.add(archivo);
                    _chatTimers.push(setTimeout(() => { ultimoRender = ''; pintar(lineasChat); }, Math.round((120 - edad) * 1000) + 1500));
                }
                return 'reciente';
            }
            audiosAuto.set(archivo, 'cola');
            audiosAutoCola = audiosAutoCola.then(async () => {
                audiosAuto.set(archivo, 'pidiendo');
                let ok = false;
                try {
                    const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({ accion: 'transcribir_audio', tel: TEL, archivo, quien: t.q }) });
                    const j = await leerJsonPanel(r);
                    ok = !!(j && j.ok);
                } catch (e) {}
                audiosAuto.set(archivo, ok ? 'listo' : 'fallo');
                ultimoRender = '';
                if (ok) await refrescar(); else pintar(lineasChat);
            });
            return 'cola';
        }

        const TILDES_WSP = {
            sent:      { marca: '✓',  nombre: 'Enviado' },
            delivered: { marca: '✓✓', nombre: 'Entregado' },
            read:      { marca: '✓✓', nombre: 'Leído' },
        };
        function pintar(lineas) {
            lineasChat = lineas;
            const firma = JSON.stringify(lineas);
            if (firma === ultimoRender) return;
            ultimoRender = firma;
            const abajo = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 60;
            chat.innerHTML = '';
            lineas.forEach((t, i) => { t.__idx = i; });
            // Charla vieja de un anuncio: la tarjeta (solo el título) va en su primer mensaje.
            const filaAnuncioVieja = ANUNCIO_CHARLA && !lineas.some(l => l.anuncio)
                ? lineas.find(l => l.q === 'cliente' && (l.ts || 0) >= (ANUNCIO_CHARLA.ts || 0) - 5) : null;
            for (const t of lineas) {
                const d = document.createElement('div');
                d.className = 'burb ' + t.q;
                /* 9-oct: el sticker se ve (abajo) y no hace falta el "[sticker]";
                   las filas viejas "[unsupported]" dicen qué pasó. */
                const esSticker = t.media && t.media.clase === 'sticker' && t.media.archivo;
                /* 10-dic (Pablo: «quiero que el bot transcriba todos los audios así yo los puedo
                   leer»): el audio va con su transcripción abajo del reproductor, como texto suelto,
                   en vez de «[audio] …» arriba. Vale para los viejos que ya la tenían guardada. */
                const transAudio = t.media && t.media.clase === 'audio' && t.media.archivo && MARCA_AUDIO.test(t.t || '')
                    ? String(t.t).replace(MARCA_AUDIO, '').trim() : null;
                d.textContent = esSticker && t.t === '[sticker]' ? ''
                    : transAudio !== null ? ''
                    : t.t === '[unsupported]' ?'[Mensaje que WhatsApp no deja ver acá (una encuesta, un "ver una vez", un mensaje editado o automático de otra empresa…): miralo en el celular]'
                    : t.t;
                if (t.id) d.dataset.id = t.id;
                if (t.cita) d.prepend(burbujaCita(t, chat));
                const anuncio = t.anuncio || (t === filaAnuncioVieja ? ANUNCIO_CHARLA : null);
                if (anuncio) d.prepend(tarjetaAnuncio(anuncio));
                if (t.media && t.media.archivo) {
                    const base = 'admin.php?accion=media&tel=' + encodeURIComponent(TEL) + '&archivo=' + encodeURIComponent(t.media.archivo);
                    const caja = document.createElement('div');
                    caja.className = 'media-box';
                    if (t.media.clase === 'imagen') {
                        const img = document.createElement('img');
                        img.className = 'media-img';
                        img.src = base + '&modo=ver';
                        img.loading = 'lazy';
                        img.alt = 'Imagen del chat';
                        img.addEventListener('click', () => window.open(base + '&modo=ver', '_blank', 'noopener'));
                        caja.appendChild(img);
                    } else if (t.media.clase === 'audio') {
                        const audio = document.createElement('audio');
                        audio.className = 'media-audio';
                        audio.controls = true;
                        audio.preload = 'none';
                        audio.src = base + '&modo=ver';
                        caja.appendChild(audio);
                        if (transAudio) {
                            const trans = document.createElement('div');
                            trans.className = 'media-trans';
                            trans.textContent = transAudio;
                            trans.title = 'Transcripción automática del audio (con «Editar» la corregís)';
                            caja.appendChild(trans);
                        }
                        // Sin transcripción (Gemini no respondió cuando llegó): se pide sola (10-dic) y, si no sale, a mano.
                        const sinTrans = (t.q === 'cliente' && t.t === '[audio]') || (t.q === 'humano' && t.t === '[nota de voz]');
                        const auto = sinTrans ? audioAutoEstado(t) : '';
                        if (sinTrans && auto !== 'fallo') {
                            const espera = document.createElement('div');
                            espera.className = 'media-trans media-trans--espera';
                            espera.textContent = 'Transcribiendo…';
                            caja.appendChild(espera);
                        } else if (sinTrans) {
                            const nota = document.createElement('div');
                            nota.className = 'media-trans media-trans--espera';
                            nota.textContent = 'No se pudo transcribir solo.';
                            caja.appendChild(nota);
                            const tr = document.createElement('button');
                            tr.type = 'button';
                            tr.className = 'sec media-transcribir';
                            tr.textContent = 'Transcribir';
                            tr.title = 'Volver a pedir la transcripción de este audio';
                            tr.addEventListener('click', async () => {
                                tr.disabled = true; tr.textContent = 'Transcribiendo…';
                                try {
                                    const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                                        body: new URLSearchParams({ accion: 'transcribir_audio', tel: TEL, archivo: t.media.archivo, quien: t.q }) });
                                    const j = await r.json();
                                    if (j.ok) { ultimoRender = ''; await refrescar(); return; }
                                    tr.textContent = 'Transcribir'; tr.disabled = false;
                                    alert(j.error || 'No se pudo transcribir.');
                                } catch (e) { tr.textContent = 'Transcribir'; tr.disabled = false; alert('Error de red: ' + e); }
                            });
                            caja.appendChild(tr);
                        }
                    } else if (esSticker) {
                        const img = document.createElement('img');
                        img.className = 'media-sticker';
                        img.src = base + '&modo=ver';
                        img.loading = 'lazy';
                        img.alt = 'Sticker';
                        caja.appendChild(img);
                    } else if (t.media.clase === 'video') {
                        const video = document.createElement('video');
                        video.className = 'media-video';
                        video.controls = true;
                        video.preload = 'metadata';
                        video.src = base + '&modo=ver';
                        caja.appendChild(video);
                    } else if (t.media.nombre) {
                        const nom = document.createElement('span');
                        nom.className = 'media-nombre';
                        nom.textContent = t.media.nombre;
                        caja.appendChild(nom);
                    }
                    const a = document.createElement('a');
                    a.className = 'media-dl';
                    a.href = base + (t.media.nombre ? '&nombre=' + encodeURIComponent(t.media.nombre) : '');
                    a.textContent = 'Descargar' + (t.media.bytes ? ' (' + Math.max(1, Math.round(t.media.bytes / 1024)) + ' KB)' : '');
                    a.target = '_blank'; a.rel = 'noopener';
                    caja.appendChild(a);
                    d.appendChild(caja);
                }
                /* La imagen de modalidades de pago (27-sep: "cuando el bot envía la
                 * imagen, no veo qué imagen manda"): el archivo del deploy que salió,
                 * anotado en la fila (wabot_respuesta_enviar). Las filas de antes no
                 * lo tienen y quedan solo con el texto. */
                if (t.media && t.media.precio && /^[A-Za-z0-9_-]+\.(png|jpe?g|webp)$/.test(t.media.precio)) {
                    const caja = document.createElement('div');
                    caja.className = 'media-box';
                    const img = document.createElement('img');
                    img.className = 'media-img';
                    img.src = t.media.precio;
                    img.loading = 'lazy';
                    img.alt = 'Imagen de las modalidades de pago: ' + t.media.precio;
                    img.title = t.media.precio;
                    img.addEventListener('click', () => window.open(t.media.precio, '_blank', 'noopener'));
                    // Si el archivo ya no está en el deploy, queda el nombre.
                    img.addEventListener('error', () => {
                        const nom = document.createElement('span');
                        nom.className = 'media-nombre';
                        nom.textContent = t.media.precio + ' (ya no está en el servidor)';
                        img.replaceWith(nom);
                    });
                    caja.appendChild(img);
                    d.appendChild(caja);
                }
                const m = document.createElement('div');
                m.className = 'meta';
                const f = new Date(t.ts * 1000);
                const dd = n => String(n).padStart(2, '0');
                m.textContent = (t.plantilla ? 'Plantilla · ' : '') + (t.q === 'humano' ? 'vos · ' : '') +
                    dd(f.getDate()) + '/' + dd(f.getMonth() + 1) + ' ' + dd(f.getHours()) + ':' + dd(f.getMinutes());
                if (t.editado) {
                    const ed = document.createElement('span');
                    ed.className = 'meta-editado';
                    ed.textContent = ' · editado';
                    ed.title = 'Corregido en el panel. El cliente recibió el texto original.';
                    m.appendChild(ed);
                }
                /* Las tildes de WhatsApp (4-nov) en lo que mandamos nosotros: ✓ enviado,
                   ✓✓ gris entregado, ✓✓ azul leído. Las pone el server con lo que avisó
                   Meta (wabot_transcript_estados); sin aviso todavía, no va ninguna. */
                const tilde = (t.q === 'bot' || t.q === 'humano') ? TILDES_WSP[t.estado] : null;
                if (tilde) {
                    const tl = document.createElement('span');
                    tl.className = 'burb-tilde burb-tilde--' + t.estado;
                    tl.textContent = tilde.marca;
                    tl.setAttribute('role', 'img');
                    tl.setAttribute('aria-label', tilde.nombre);
                    let cuando = '';
                    if (t.estado_ts) {
                        const fe = new Date(t.estado_ts * 1000);
                        cuando = ' ' + dd(fe.getDate()) + '/' + dd(fe.getMonth() + 1) + ' ' + dd(fe.getHours()) + ':' + dd(fe.getMinutes());
                    }
                    tl.title = tilde.nombre + cuando;
                    m.appendChild(tl);
                }
                /* «Editar» solo en lo que mandamos nosotros (tus mensajes y los del bot),
                   no en lo que escribió el cliente (4-nov). Única excepción: su audio,
                   porque corregir una transcripción mal entendida es para lo que nació
                   el botón (es lo que lee el bot como contexto, ver editar_mensaje). */
                const editable = t.q === 'bot' || t.q === 'humano'
                    || (t.q === 'cliente' && !!(t.media && t.media.clase === 'audio'));
                if (editable && !t.recuperado) {
                    const lapiz = document.createElement('button');
                    lapiz.type = 'button';
                    lapiz.className = 'burb-editar';
                    lapiz.textContent = 'Editar';
                    lapiz.title = t.q === 'cliente'
                        ? 'Corrige la transcripción de este audio en el panel (y el contexto que lee el bot). No cambia nada del lado del cliente.'
                        : 'Corrige el registro del panel (y el contexto que lee el bot). No cambia lo que ya recibió el cliente.';
                    lapiz.addEventListener('click', ev => { ev.stopPropagation(); editarMensaje(t, d); });
                    m.appendChild(lapiz);
                }
                d.appendChild(m);
                chat.appendChild(d);
            }
            if (abajo) chat.scrollTop = chat.scrollHeight;
            if (typeof pendientesRepintar === 'function') pendientesRepintar();
        }

        // Edición en el lugar: la burbuja se convierte en un textarea. Enter
        // guarda, Escape cancela, Shift/Ctrl+Enter hacen salto de línea.
        function editarMensaje(linea, burbuja) {
            if (burbuja.querySelector('.burb-edit-box')) return;
            const original = linea.t || '';
            const caja = document.createElement('div');
            caja.className = 'burb-edit-box';
            const ta = document.createElement('textarea');
            ta.value = original;
            ta.rows = Math.min(8, Math.max(2, original.split('\n').length + 1));
            const acciones = document.createElement('div');
            acciones.className = 'burb-edit-acciones';
            const guardar = document.createElement('button');
            guardar.type = 'button'; guardar.textContent = 'Guardar';
            const cancelar = document.createElement('button');
            cancelar.type = 'button'; cancelar.className = 'sec'; cancelar.textContent = 'Cancelar';
            const aviso = document.createElement('span');
            aviso.className = 'burb-edit-aviso';
            aviso.textContent = 'Solo corrige el registro; el cliente ya recibió el original.';
            acciones.appendChild(guardar); acciones.appendChild(cancelar); acciones.appendChild(aviso);
            caja.appendChild(ta); caja.appendChild(acciones);
            burbuja.appendChild(caja);
            ta.focus();
            ta.selectionStart = ta.selectionEnd = ta.value.length;

            const cerrar = () => caja.remove();
            cancelar.addEventListener('click', cerrar);
            guardar.addEventListener('click', async () => {
                const nuevo = ta.value.trim();
                if (nuevo === '' || nuevo === original) { cerrar(); return; }
                guardar.disabled = true; guardar.textContent = 'Guardando…';
                try {
                    const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({ accion: 'editar_mensaje', tel: TEL, idx: linea.__idx, ts: linea.ts, texto: nuevo }) });
                    const j = await r.json();
                    if (j.ok) { cerrar(); ultimoRender = ''; await refrescar(); await refrescarLista(); }
                    else { aviso.textContent = j.error || 'No se pudo guardar.'; guardar.disabled = false; guardar.textContent = 'Guardar'; }
                } catch (e) {
                    aviso.textContent = 'Error de red: ' + e;
                    guardar.disabled = false; guardar.textContent = 'Guardar';
                }
            });
            ta.addEventListener('keydown', e => {
                if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
                if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); guardar.click(); }
            });
        }

        function estadoVentana() {
            if (ventana > 0) {
                const h = Math.floor(ventana / 3600), m = Math.floor((ventana % 3600) / 60);
                est.textContent = 'Podés responder por ' + (h > 0 ? h + ' h ' + m + ' min' : m + ' min') + ' más.';
                est.style.color = 'var(--dim)';
                btn.disabled = false;
            } else {
                est.textContent = 'Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder hasta que el cliente escriba de nuevo.';
                est.style.color = 'var(--warn)';
                btn.disabled = true;
            }
        }

        /* ¿Pablo está viendo este chat? (9-oct) No, si la pestaña del navegador
           está en segundo plano, ni si el panel está embebido en el admin y el
           iframe está oculto porque Pablo está en otra pestaña (Clientes,
           Bocetos…): un elemento con display:none no tiene rectángulos. Solo a
           la vista el refresco lo marca leído. */
        function chatALaVista() { return panelALaVista(); }

        let firmaChat = '';
        async function refrescar() {
            // Si falla, la banda de «sin conexión» de arriba (conexionResultado, 4-nov).
            let j;
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'transcript', tel: TEL, visto: chatALaVista() ? '1' : '', firma: firmaChat }) });
                j = await leerJsonPanel(r);
            } catch (e) {
                conexionResultado('chat', false, !!(e && e.sesion));
                return;
            }
            conexionResultado('chat', true);
            // Nada cambió desde la vuelta anterior (9-nov): el server contesta «igual» y no hay nada que pintar.
            if (j.igual) return;
            if (typeof j.firma === 'string') firmaChat = j.firma;
            try {
                if (j.transcript) pintar(j.transcript);
                if (typeof j.ventana === 'number') { ventana = j.ventana; estadoVentana(); }
                if ('sugerencia' in j) pintarSugerencia(j.sugerencia);
                if ('turno' in j) turnoPintar(j.turno);
            } catch (e) { console.error(e); }
            // Con un turno del bot en marcha, el chat se refresca más seguido (cada 1,5 s y no cada 3).
            if (turnoActual && turnoActual.estado && !turnoRapido && chatALaVista()) {
                turnoRapido = setTimeout(() => { turnoRapido = null; refrescar(); }, 1500);
            }
        }

        /* ── El turno del bot, antes de que salga (10-dic) ──
           Pablo: «si yo empiezo a escribir, que el bot no conteste, pero yo tendría que poder ver si
           el bot está por contestar». La barra de abajo del chat dice qué está haciendo el bot en este
           chat (esperando por si el cliente sigue, pensando, escribiendo tal mensaje, o transcribiendo
           un audio) con los segundos que faltan, y «Frenar» lo corta: no sale nada y los mensajes del
           cliente quedan para vos. Mientras escribís, el panel avisa al servidor (latidoEscribiendo) y
           el bot no contesta en este chat hasta un minuto después de la última tecla. */
        const turnoEl = document.getElementById('turnoBot');
        const turnoTxt = document.getElementById('turnoBotTxt');
        const turnoCuenta = document.getElementById('turnoBotCuenta');
        const turnoProx = document.getElementById('turnoBotProx');
        const turnoIco = document.getElementById('turnoBotIco');
        const turnoFrenar = document.getElementById('turnoBotFrenar');
        let turnoActual = null, turnoDifReloj = 0, turnoRapido = null, turnoFrenando = false;
        function turnoSegundos(ts) {
            return Math.max(0, Math.round(Number(ts || 0) - (Date.now() / 1000 - turnoDifReloj)));
        }
        function turnoCuentaPintar() {
            const tu = turnoActual;
            if (!turnoCuenta) return;
            let c = '';
            if (tu && !tu.pablo && (tu.estado === 'esperando' || tu.estado === 'enviando') && tu.sale_ts) {
                const s = turnoSegundos(tu.sale_ts);
                c = s > 0 ? ' · ' + (tu.estado === 'enviando' ? 'sale en ' : 'arranca en ') + s + ' s' : '';
            } else if (tu && !tu.pablo && tu.estado === 'pensando' && tu.desde) {
                const s = Math.max(0, Math.round(Date.now() / 1000 - turnoDifReloj - tu.desde));
                c = s >= 3 ? ' · hace ' + s + ' s' : '';
            }
            turnoCuenta.textContent = c;
        }
        _chatTimers.push(setInterval(turnoCuentaPintar, 1000));
        /* Vencido tu latido sin que mandaras nada, el panel le pide al servidor que el bot conteste lo
           que quedó en espera (10-dic). La lista hace lo mismo con los otros chats; si nadie tiene el
           panel abierto, lo hace el cron. Una vez cada 20 s por chat como mucho. */
        function turnoRetomarPedir(tel) {
            if (typeof window.wabotTurnoRetomar === 'function') { window.wabotTurnoRetomar(tel); return; }
            const pedidos = (window._wabotRetomarPedidos = window._wabotRetomarPedidos || {});
            if (Date.now() - (pedidos[tel] || 0) < 20000) return;
            pedidos[tel] = Date.now();
            fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ accion: 'bot_retomar', tel }) }).catch(() => {});
        }
        function turnoPintar(tu) {
            turnoActual = tu || null;
            if (!turnoEl) return;
            if (tu && typeof tu.ahora === 'number') turnoDifReloj = Date.now() / 1000 - tu.ahora;
            // Sin turno del bot en marcha no hay barra (escribir en un chat donde el bot no iba a decir nada no avisa nada).
            if (!tu || !tu.estado) {
                turnoEl.hidden = true; turnoFrenando = false;
                return;
            }
            const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
            let ico = '🤖', texto = '', prox = '';
            if (tu.pablo === 'frenado') {
                ico = '✋'; texto = 'Frenado: el bot no manda nada y los mensajes del cliente quedan para vos.';
            } else if (tu.pablo === 'eco') {
                ico = '✋'; texto = 'Contestaste desde el celular: el bot no manda lo que tenía preparado.';
            } else if (tu.pablo === 'escribiendo') {
                // 10-dic (Pablo: «si no mando nada, que después siga contestando el bot»): escribir solo posterga.
                ico = '✍️';
                texto = 'Estás escribiendo: el bot espera; si no mandás nada, contesta él (un minuto después de tu última tecla).';
            } else if (tu.estado === 'postergado') {
                texto = 'El bot va a contestar lo que quedó en espera…';
                turnoRetomarPedir(TEL);
            } else if (tu.estado === 'transcribiendo') {
                ico = '🎙';
                texto = (tu.media > 1 ? 'Transcribiendo ' + plural(tu.media, 'archivo', 'archivos') + ' del cliente (audios o fotos)…' : 'Transcribiendo lo que mandó el cliente…')
                    + (tu.bot ? ' El bot contesta cuando termine, todo junto y en orden.' : '');
            } else if (tu.estado === 'esperando' || tu.estado === 'cola') {
                texto = 'El bot va a contestar' + (tu.cola > 1 ? ' (' + plural(tu.cola, 'mensaje', 'mensajes') + ' del cliente en espera)' : '')
                    + ': espera por si el cliente sigue escribiendo';
            } else if (tu.estado === 'pensando') {
                texto = 'El bot está pensando la respuesta…';
            } else if (tu.estado === 'enviando') {
                texto = 'El bot está escribiendo' + (Number(tu.de) > 1 ? ' (' + tu.n + ' de ' + tu.de + ')' : '');
                prox = tu.proximo ? '«' + tu.proximo + '»' : '';
            }
            turnoIco.textContent = ico;
            if (turnoTxt.textContent !== texto) turnoTxt.textContent = texto;
            turnoProx.textContent = prox;
            turnoProx.hidden = prox === '';
            turnoEl.dataset.estado = tu.pablo ? 'pablo' : tu.estado;
            // «Frenar» cuando el bot va a mandar algo (también lo que espera mientras escribís) y nada lo frenó todavía.
            const frenable = (!tu.pablo || tu.pablo === 'escribiendo') && tu.bot
                && ['esperando', 'cola', 'transcribiendo', 'pensando', 'enviando', 'postergado'].includes(tu.estado);
            turnoFrenar.hidden = !frenable;
            turnoFrenar.disabled = turnoFrenando;
            turnoFrenar.textContent = turnoFrenando ? 'Frenando…' : 'Frenar';
            turnoEl.hidden = false;
            turnoCuentaPintar();
        }
        turnoFrenar?.addEventListener('click', async () => {
            if (turnoFrenando) return;
            turnoFrenando = true;
            turnoPintar(turnoActual);
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ accion: 'bot_frenar', tel: TEL }) });
                const j = await leerJsonPanel(r);
                turnoFrenando = false;
                if (j && 'turno' in j) turnoPintar(j.turno);
            } catch (e) {
                turnoFrenando = false;
                turnoPintar(turnoActual);
                avisar('No se pudo frenar al bot: ' + (e && e.message ? e.message : e), true);
            }
        });

        /* El latido de «estoy escribiendo» (10-dic): uno cada 15 s como mucho mientras tipeás (el
           servidor lo da por vencido al minuto), y se suelta si borrás todo. Solo cuenta lo que
           escribís vos: el borrador que vuelve al abrir el chat no frena al bot. */
        let latidoUltimo = 0, latidoActivo = false;
        /* Al mandar, el servidor borra la marca (acción responder): sin esto el panel creía que seguía
           puesta y no avisaba de nuevo por hasta 15 s si Pablo empezaba otro mensaje (revisión 10-dic). */
        function latidoReiniciar() { latidoUltimo = 0; latidoActivo = false; }
        function latidoEscribiendo(parar) {
            const ahora = Date.now();
            if (parar ? !latidoActivo : ahora - latidoUltimo < 15000) return;
            latidoUltimo = parar ? 0 : ahora;
            latidoActivo = !parar;
            fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ accion: 'escribiendo', tel: TEL, parar: parar ? '1' : '' }) })
                .then(leerJsonPanel).then(j => { if (j && 'turno' in j) turnoPintar(j.turno); }).catch(() => {});
        }
        if (txt) txt.addEventListener('input', ev => { if (ev.isTrusted) latidoEscribiendo(txt.value.trim() === ''); });

        /* ── La sugerencia del flujo comercial (9-oct) ──
           Lo que el bot mandaría en este chat, en orden, cada mensaje editable y
           con su tilde. Enviar la manda por el mismo camino que el cuadro de
           escribir (con el envio_id que evita duplicados); si el cliente escribió
           después de pensarla, no se puede mandar hasta recalcularla. */
        const sugBox = document.getElementById('sug');
        const SUG_DEMORA = <?= json_encode(function_exists('wabot_sugerencia_demora') ? wabot_sugerencia_demora($cfg) : 4) ?>;
        let sugActual = null, sugEnviando = false, sugEnvioId = '';
        function sugEsc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
        function sugCuando(ts) {
            const m = Math.round((Date.now() / 1000 - ts) / 60);
            if (m < 1) return 'recién';
            if (m < 60) return 'hace ' + m + ' min';
            return new Date(ts * 1000).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        }
        function sugEstadoPintar(s) {
            const est = document.getElementById('sugEstado');
            const btn = document.getElementById('sugEnviar');
            if (!est || !btn) return;
            const conMsgs = !!(s.mensajes && s.mensajes.length);
            if (!s.vigente) {
                est.textContent = 'Desactualizada: el cliente escribió o alguien contestó después. Recalculá antes de mandar.';
                est.className = 'sug-estado sug-estado--vieja'; btn.disabled = true;
            } else if (s.accion === 'humano') {
                est.textContent = 'Lo contestás vos'; est.className = 'sug-estado sug-estado--humano'; btn.disabled = true;
            } else if (s.accion === 'pausa' || s.accion === 'error' || s.accion === 'esperar') {
                est.textContent = ''; est.className = 'sug-estado'; btn.disabled = true;
            } else {
                est.textContent = conMsgs ? 'Lista para mandar' : ''; est.className = 'sug-estado'; btn.disabled = !conMsgs;
            }
        }
        function pintarSugerencia(s) {
            if (!sugBox) return;
            if (!s) { sugBox.hidden = true; sugActual = null; return; }
            const editando = sugActual && sugActual.id === s.id && sugBox.contains(document.activeElement);
            const mismo = sugActual && sugActual.id === s.id && sugActual.vigente === s.vigente;
            if (mismo || editando) { sugActual = Object.assign({}, sugActual, { vigente: s.vigente }); sugEstadoPintar(sugActual); return; }
            sugActual = s;
            sugEnvioId = '';
            const conMsgs = !!(s.mensajes && s.mensajes.length);
            sugBox.hidden = false;
            sugBox.classList.remove('sug--plegada');
            const plegar = document.getElementById('sugPlegar');
            if (plegar) plegar.textContent = 'Ocultar';
            document.getElementById('sugMeta').textContent = sugCuando(s.ts)
                + (s.solucion && s.solucion !== 'sin_definir' ? ' · ' + s.solucion : '')
                + (s.segundos ? ' · ' + s.segundos + ' s' : '');
            const motivo = document.getElementById('sugMotivo');
            let textoMotivo = '';
            if (s.accion === 'humano') textoMotivo = 'Para Pablo: ' + (s.motivo || 'caso especial') + '. El bot no le contesta nada.';
            else if (s.accion === 'pausa' || s.accion === 'error' || s.accion === 'esperar') textoMotivo = s.motivo || '';
            else if (s.motivo) textoMotivo = 'Nota: ' + s.motivo;
            motivo.textContent = textoMotivo;
            motivo.hidden = textoMotivo === '';
            const revBox = document.getElementById('sugRevision');
            if (revBox) {
                const rv = s.revision || null;
                const detalles = (lista) => (lista || []).map(p => p.detalle).filter(Boolean).join(' · ');
                let textoRev = '';
                if (rv && rv.estado === 'dudosa') textoRev = '⚠ El revisor todavía ve un problema: ' + (detalles(rv.finales) || detalles(rv.problemas)) + '. Miralo antes de mandar.';
                else if (rv && rv.estado === 'corregida') textoRev = '🔎 El revisor encontró algo en la primera versión y el bot la corrigió: ' + detalles(rv.problemas);
                revBox.textContent = textoRev;
                revBox.hidden = textoRev === '';
                revBox.classList.toggle('sug-revision--dudosa', !!(rv && rv.estado === 'dudosa'));
            }
            document.getElementById('sugMsgs').innerHTML = conMsgs ? s.mensajes.map((m, i) => `
                <div class="sug-msg" data-i="${i}">
                    <label class="sug-msg-cab"><input type="checkbox" class="sug-mandar" checked> <span class="sug-etq sug-etq--${sugEsc(m.efecto)}">${sugEsc(m.etiqueta || 'Mensaje')}</span></label>
                    <textarea class="sug-texto" rows="${Math.min(5, Math.max(2, String(m.t).split('\n').length))}">${sugEsc(m.t)}</textarea>
                </div>`).join('') : '';
            document.getElementById('sugEnviar').hidden = !conMsgs;
            document.getElementById('sugDescartar').hidden = !conMsgs;
            document.getElementById('sugRes').textContent = '';
            sugEstadoPintar(s);
        }
        async function sugPost(datos) {
            const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(datos) });
            return r.json();
        }
        async function sugEnviar() {
            if (!sugActual || sugEnviando) return;
            const finales = [...document.querySelectorAll('#sugMsgs .sug-msg')]
                .map(d => d.querySelector('.sug-mandar').checked ? d.querySelector('.sug-texto').value.trim() : '');
            const res = document.getElementById('sugRes');
            if (!finales.some(Boolean)) { res.textContent = 'No hay ningún mensaje tildado para mandar.'; return; }
            if (!sugEnvioId) sugEnvioId = nuevoEnvioId();
            sugEnviando = true;
            const b = document.getElementById('sugEnviar');
            const cuantos = finales.filter(Boolean).length;
            b.disabled = true;
            res.textContent = cuantos > 1 ? 'Enviando ' + cuantos + ' mensajes, con ' + SUG_DEMORA + ' s entre cada uno…' : 'Enviando…';
            try {
                const j = await sugPost({ accion: 'sugerencia_enviar', tel: TEL, id: sugActual.id, mensajes: JSON.stringify(finales), envio_id: sugEnvioId });
                if (j.ok) {
                    sugEnvioId = ''; sugBox.hidden = true; sugActual = null;
                    document.getElementById('handoffPill')?.remove();
                    await refrescar(); await refrescarLista();
                    est.textContent = j.repetido ? 'Esa sugerencia ya había salido.' : 'Sugerencia enviada (' + (j.enviados || 0) + '). El bot queda en silencio en este chat.';
                    est.style.color = 'var(--dim)';
                } else {
                    res.textContent = j.error || 'No se pudo enviar.';
                    if (j.desactualizada) { sugEnvioId = ''; await refrescar(); }
                    b.disabled = false;
                }
            } catch (e) {
                res.textContent = 'Error de red: ' + e + ' Mirá si salió; si no, tocá Enviar de nuevo (si ya había salido, no se repite).';
                b.disabled = false;
            } finally { sugEnviando = false; }
        }
        async function sugDescartar() {
            if (!sugActual) return;
            const b = document.getElementById('sugDescartar');
            b.disabled = true;
            try {
                const j = await sugPost({ accion: 'sugerencia_descartar', tel: TEL, id: sugActual.id });
                if (j.ok) { sugBox.hidden = true; sugActual = null; await refrescarLista(); }
            } catch (e) {}
            b.disabled = false;
        }
        async function sugRecalcular() {
            const b = document.getElementById('sugRecalcular');
            const res = document.getElementById('sugRes');
            b.disabled = true; b.textContent = 'Pensando…'; res.textContent = '';
            try {
                const j = await sugPost({ accion: 'sugerencia_recalcular', tel: TEL });
                sugActual = null;
                pintarSugerencia(j.sugerencia || null);
                if (!j.sugerencia) res.textContent = 'No hay nada que sugerir: el último mensaje no es del cliente.';
            } catch (e) { res.textContent = 'Error de red: ' + e; }
            b.disabled = false; b.textContent = 'Recalcular';
        }
        if (sugBox) {
            document.getElementById('sugEnviar').addEventListener('click', sugEnviar);
            document.getElementById('sugDescartar').addEventListener('click', sugDescartar);
            document.getElementById('sugRecalcular').addEventListener('click', sugRecalcular);
            // Plegada deja ver el chat entero; una sugerencia nueva vuelve a abrirse sola.
            document.getElementById('sugPlegar').addEventListener('click', () => {
                const plegada = sugBox.classList.toggle('sug--plegada');
                document.getElementById('sugPlegar').textContent = plegada ? 'Mostrar' : 'Ocultar';
            });
            sugBox.addEventListener('change', ev => {
                const chk = ev.target.closest('.sug-mandar');
                if (chk) chk.closest('.sug-msg').classList.toggle('sug-msg--no', !chk.checked);
            });
        }

        /* Un mensaje no sale dos veces (7-oct): mientras uno está en camino, Enter
           y el botón no mandan otro, y cada mensaje lleva un envio_id que se
           conserva hasta que llega la confirmación. Si la respuesta se pierde o
           tarda y Pablo toca Enviar de nuevo con el mismo texto, el servidor
           reconoce el envío y no lo repite. */
        let enviando = false, envioId = '', envioTexto = '';
        function nuevoEnvioId() {
            try { return crypto.randomUUID().replace(/-/g, ''); }
            catch (e) { return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
        }
        /* Envío optimista (9-nov): el mensaje aparece al instante con el relojito,
           como en WhatsApp, el cuadro se vacía y se puede seguir escribiendo; el
           envío va por detrás, de a uno y en orden. Antes el botón esperaba a Meta
           y después volvía a bajar el chat y la lista entera (2 a 4 segundos) para
           recién ahí decir «Enviado». Si falla, la burbuja queda marcada con
           «Reintentar» (mismo envio_id: si ya había salido, el server no lo repite). */
        const pendientesEnvio = [];
        let colaEnvio = Promise.resolve();
        function burbujaPendiente(texto) {
            const d = document.createElement('div');
            d.className = 'burb humano pendiente';
            d.textContent = texto;
            chat.appendChild(d);
            chat.scrollTop = chat.scrollHeight;
            return d;
        }
        function pendientesRepintar() {
            // Después de cada pintado del server: lo que ya está en el transcript se suelta; lo demás sigue abajo.
            for (const p of [...pendientesEnvio]) {
                const llego = lineasChat.some(l => l.q === 'humano' && Number(l.ts || 0) >= p.ts - 120 && (l.t || '') === p.texto);
                if (llego) { pendientesEnvio.splice(pendientesEnvio.indexOf(p), 1); p.el.remove(); continue; }
                chat.appendChild(p.el);
            }
            if (pendientesEnvio.length) chat.scrollTop = chat.scrollHeight;
        }
        function envioFallo(p, msg) {
            p.el.classList.remove('pendiente');
            p.el.classList.add('fallo');
            est.textContent = msg; est.style.color = 'var(--bad)';
            if (!p.el.querySelector('.burb-reintentar')) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'burb-reintentar';
                b.textContent = 'No salió · Reintentar';
                b.addEventListener('click', () => { b.remove(); colaEnvio = colaEnvio.then(() => mandarPendiente(p)); });
                p.el.appendChild(b);
            }
        }
        async function mandarPendiente(p) {
            p.el.classList.remove('fallo');
            p.el.classList.add('pendiente');
            est.textContent = 'Enviando…'; est.style.color = 'var(--dim)';
            const corte = new AbortController();
            const reloj = setTimeout(() => corte.abort(), 45000);
            try {
                const r = await fetch('admin.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: corte.signal,
                    body: new URLSearchParams({ accion: 'responder', tel: TEL, texto: p.texto, envio_id: p.id }) });
                const j = await r.json();
                if (j.ok) {
                    p.el.classList.remove('pendiente');
                    p.el.classList.add('enviado');
                    document.getElementById('handoffPill')?.remove();
                    est.textContent = 'Enviado. El bot queda en silencio en este chat.'; est.style.color = 'var(--dim)';
                    latidoReiniciar();   // 10-dic: el servidor ya soltó la marca; la próxima tecla avisa enseguida
                    refrescar().then(() => refrescarLista());
                } else {
                    envioFallo(p, j.error || 'No se pudo enviar.');
                }
            } catch (e) {
                envioFallo(p, (e && e.name === 'AbortError' ? 'El servidor no respondió.' : 'Error de red: ' + e)
                    + ' Si el mensaje no salió, tocá «Reintentar» (si ya había salido, no se repite).');
            } finally { clearTimeout(reloj); }
        }
        async function enviar() {
            // Con imágenes elegidas, Enviar las manda (con el texto como epígrafe de la primera).
            if (typeof adjuntos !== 'undefined' && adjuntos.length) return enviarAdjuntos();
            const t = txt.value.trim(); if (!t) return;
            const p = { id: nuevoEnvioId(), texto: t, ts: Math.floor(Date.now() / 1000), el: burbujaPendiente(t) };
            pendientesEnvio.push(p);
            txt.value = '';
            txt.dispatchEvent(new Event('input', { bubbles: true }));
            colaEnvio = colaEnvio.then(() => mandarPendiente(p));
        }

        btn.onclick = enviar;
        // Enter manda. Shift+Enter y Ctrl+Enter hacen salto de línea: el textarea
        // ya inserta el salto solo con Shift, pero con Ctrl no, así que ahí se
        // escribe a mano en la posición del cursor.
        // En el celular no (4-nov): el teclado de la pantalla no tiene Shift+Enter,
        // así que el Enter mandaba el mensaje a medio escribir cada vez que se
        // quería bajar de renglón. Con dedo (pointer: coarse) Enter hace el salto
        // de línea normal del textarea y se manda solo con el botón Enviar.
        const enterEsSalto = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
        txt.addEventListener('keydown', e => {
            if (e.key !== 'Enter') return;
            if (enterEsSalto && enterEsSalto.matches) return;
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const ini = txt.selectionStart, fin = txt.selectionEnd;
                txt.value = txt.value.slice(0, ini) + '\n' + txt.value.slice(fin);
                txt.selectionStart = txt.selectionEnd = ini + 1;
                txt.dispatchEvent(new Event('input', { bubbles: true }));
                return;
            }
            if (!e.shiftKey) { e.preventDefault(); enviar(); }
        });

        // Los desplegables de la barra del chat (3-nov): uno abierto a la vez; se cierran al tocar afuera o con Esc.
        const convMenus = [...document.querySelectorAll('.conv-menu')];
        convMenus.forEach(m => m.addEventListener('toggle', () => {
            if (m.open) convMenus.forEach(o => { if (o !== m) o.open = false; });
        }));
        _escuchar(document, 'click', ev => convMenus.forEach(m => { if (m.open && !m.contains(ev.target)) m.open = false; }));
        _escuchar(document, 'keydown', ev => { if (ev.key === 'Escape') convMenus.forEach(m => { m.open = false; }); });

        // El menú "⋯" de acciones solo se usa en el celular; en pantalla grande
        // el botón está oculto por CSS y las acciones se ven siempre.
        const accionesWrap = document.querySelector('.conv-acciones-wrap');
        const accionesBtn  = document.querySelector('.conv-acciones-toggle');
        if (accionesWrap && accionesBtn) {
            accionesBtn.addEventListener('click', ev => {
                ev.stopPropagation();
                // Abre hacia el lado donde hay lugar: si el botón está en la mitad izquierda, hacia la derecha.
                const r = accionesBtn.getBoundingClientRect();
                accionesWrap.classList.toggle('hacia-derecha', r.left + r.width / 2 < window.innerWidth / 2);
                const abierto = accionesWrap.classList.toggle('abierto');
                accionesBtn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
                // Que termine dentro de la pantalla: lo que no entra se alcanza scrolleando el menú.
                const menu = accionesWrap.querySelector('.conv-acciones');
                if (menu) {
                    menu.style.maxHeight = abierto ? Math.max(180, (window.visualViewport ? window.visualViewport.height : window.innerHeight) - r.bottom - 18) + 'px' : '';
                    menu.scrollTop = 0;
                }
            });
            _escuchar(document, 'click', ev => {
                if (!accionesWrap.contains(ev.target)) {
                    accionesWrap.classList.remove('abierto');
                    accionesBtn.setAttribute('aria-expanded', 'false');
                }
            });
            _escuchar(document, 'keydown', ev => {
                if (ev.key === 'Escape') {
                    accionesWrap.classList.remove('abierto');
                    accionesBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }

        /* ── Notas de voz ──
           Pablo, 5-oct: un toque en el micrófono empieza a grabar y sigue
           grabando solo; la barra roja tiene "Enviar" y "Cancelar" (antes era
           mantener apretado, soltar para enviar y deslizar para cancelar).

           El audio se codifica ACÁ, en el navegador, a OGG/Opus mono con
           opus-recorder (WebAssembly). Es el único formato que WhatsApp muestra
           como nota de voz de verdad —foto de perfil, ícono de micrófono, se
           reproduce al toque— y no como un archivo con botón de descarga
           (ver wabot_wa_audio_body). Y se termina la lotería de qué formato
           sabe grabar cada navegador: Chrome, Safari, Firefox, Android e
           iPhone salen todos por el mismo camino. MediaRecorder queda solo de
           respaldo, para un navegador sin WebAssembly. */
        const OPUS_WORKER = 'vendor/opus-recorder/encoderWorker.min.js?v=8.0.5';
        const GRAB_MIN_MS = 600;        // más corto que esto no llega a ser una nota

        /* Respaldo sin WebAssembly. WhatsApp valida el CONTENEDOR y el CODEC:
           mp4 con AAC adentro, ogg con Opus. Por eso el codec va explícito
           (pedir 'audio/mp4' a secas le saca a Chrome un mp4 con Opus, que
           Meta rechaza) y webm queda afuera. */
        const FORMATOS_WSP = ['audio/mp4;codecs=mp4a.40.2', 'audio/ogg;codecs=opus', 'audio/aac', 'audio/mpeg'];
        function formatoGrabable() {
            if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return null;
            for (const f of FORMATOS_WSP) if (MediaRecorder.isTypeSupported(f)) return f;
            return null;
        }
        function opusDisponible() {
            return typeof Recorder !== 'undefined' && typeof Recorder.isRecordingSupported === 'function'
                && Recorder.isRecordingSupported() && typeof WebAssembly !== 'undefined';
        }

        const btnGrabar = document.getElementById('respGrabar');
        const cajaGrab  = document.getElementById('grabando');
        const tiempoEl  = document.getElementById('grabandoTiempo');
        const hintEl    = document.getElementById('grabandoHint');
        const btnGrabCancel = document.getElementById('grabarCancelar');
        const btnGrabEnviar = document.getElementById('grabarEnviar');

        let grab = null;          // la grabación en curso
        let cronometro = null;

        function avisar(txt, malo) { est.textContent = txt; est.style.color = malo ? 'var(--bad)' : 'var(--dim)'; }
        function pintarTiempo() {
            if (!grab) return;
            latidoEscribiendo(false);   // 10-dic: grabando una nota de voz, el bot tampoco contesta
            const s = Math.floor((Date.now() - grab.arranque) / 1000);
            tiempoEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        }
        function soltarStream(stream) {
            if (stream) stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
        }
        function mostrarCaja(visible) {
            cajaGrab.hidden = !visible;
            hintEl.textContent = 'Grabando…';
            if (btnGrabar) {
                btnGrabar.classList.toggle('apretado', visible);
                btnGrabar.title = visible ? 'Grabando: enviá o cancelá abajo' : 'Grabar una nota de voz';
            }
        }
        function errorMic(e) {
            avisar(e && e.name === 'NotAllowedError'
                ? 'Falta permiso del micrófono: habilitalo para este sitio y probá de nuevo.'
                : 'No se pudo abrir el micrófono: ' + (e && e.message ? e.message : e), true);
        }

        function empezarGrabacion() {
            if (grab) return;
            // `presionado` es el momento del toque; `arranque` el del micrófono
            // abierto (para el cronómetro y el largo mínimo).
            const g = { presionado: Date.now(), arranque: Date.now(), trozos: [], cancelado: false, inicio: null, rec: null, stream: null, mime: '' };
            grab = g;

            if (opusDisponible()) {
                g.mime = 'audio/ogg;codecs=opus';
                const rec = new Recorder({
                    encoderPath: OPUS_WORKER,
                    numberOfChannels: 1,            // WhatsApp: "mono input only"
                    encoderSampleRate: 48000,
                    encoderApplication: 2048,       // VOIP: optimizado para voz
                    encoderFrameSize: 20,
                    streamPages: false,             // el archivo entero al terminar
                    mediaTrackConstraints: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                });
                g.rec = rec;
                rec.ondataavailable = arr => { if (arr && arr.length) g.trozos.push(new Uint8Array(arr)); };
                rec.onstop = () => terminarGrabacion(g);
                // start() pide el micrófono: tiene que salir del gesto del usuario
                // (el clic), si no Safari lo bloquea.
                g.inicio = rec.start().catch(e => { errorMic(e); throw e; });
            } else {
                const mime = formatoGrabable();
                if (!mime) {
                    grab = null;
                    avisar('Este navegador no puede grabar notas de voz. Probá con Chrome o Safari actualizados.', true);
                    return;
                }
                g.mime = mime;
                g.inicio = navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
                    g.stream = stream;
                    const rec = new MediaRecorder(stream, { mimeType: mime });
                    g.rec = rec;
                    if (rec.mimeType) g.mime = rec.mimeType;   // el codec REAL, que es lo que decide Meta
                    rec.ondataavailable = ev => { if (ev.data && ev.data.size) g.trozos.push(ev.data); };
                    rec.onstop = () => terminarGrabacion(g);
                    rec.onerror = () => { g.cancelado = true; avisar('La grabación se cortó por un error del navegador.', true); };
                    rec.start();
                }).catch(e => { errorMic(e); throw e; });
            }

            g.inicio.then(() => {
                if (grab !== g) return;      // la canceló antes de que abriera el micrófono
                g.arranque = Date.now();
                pintarTiempo();
                cronometro = setInterval(pintarTiempo, 250);
                mostrarCaja(true);
                avisar('', false);
            }).catch(() => { if (grab === g) { grab = null; mostrarCaja(false); } });
        }

        /* "Enviar" o "Cancelar". Se espera a que el micrófono haya abierto:
           el stop puede llegar antes que el start. */
        async function pararGrabacion(enviar) {
            const g = grab;
            if (!g) return;
            grab = null;
            // Cuánto grabó, medido AHORA: después del await ya no se sabe.
            const grabadoMs = Date.now() - g.arranque;
            clearInterval(cronometro); cronometro = null;
            mostrarCaja(false);
            try { await g.inicio; } catch (e) { return; }
            g.cancelado = !enviar;
            if (enviar && grabadoMs < GRAB_MIN_MS) {
                g.cancelado = true;
                avisar('La nota de voz quedó demasiado corta: no se envió.', false);
            }
            try {
                if (g.rec && typeof g.rec.stop === 'function') await g.rec.stop();
            } catch (e) { g.cancelado = true; }
        }

        function terminarGrabacion(g) {
            // Con opus-recorder el stop ya apaga el micrófono; el respaldo lo apaga acá.
            soltarStream(g.stream); g.stream = null;
            if (g.rec && typeof g.rec.close === 'function') { try { g.rec.close(); } catch (e) {} }
            if (g.cancelado) { if (!est.textContent.startsWith('La nota de voz quedó')) avisar('Nota de voz descartada.', false); return; }
            if (!g.trozos.length) { avisar('La grabación salió vacía. Probá de nuevo.', true); return; }
            subirAudio(new Blob(g.trozos, { type: g.mime.split(';')[0] }), g.mime);
        }

        async function subirAudio(blob, mime) {
            avisar('Enviando la nota de voz…', false);
            btn.disabled = true;
            try {
                const fd = new FormData();
                fd.append('accion', 'responder_audio');
                fd.append('tel', TEL);
                // Entero, CON el codec: el servidor lo mira para saber si
                // WhatsApp lo va a aceptar.
                fd.append('mime', mime || blob.type || '');
                const ext = { 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3' }[(mime || '').split(';')[0]] || 'ogg';
                fd.append('audio', blob, 'nota-de-voz.' + ext);
                const r = await fetch('admin.php', { method: 'POST', body: fd });
                const j = await r.json();
                if (j.ok) {
                    document.getElementById('handoffPill')?.remove();
                    await refrescar(); await refrescarLista();
                    avisar('Nota de voz enviada. En unos segundos aparece su transcripción en el chat.', false);
                    // La transcripción se escribe después de responder: los
                    // refrescos de cada 5 s la traen, y estos dos la adelantan.
                    setTimeout(refrescar, 4000); setTimeout(refrescar, 9000);
                } else {
                    avisar(j.error || 'No se pudo enviar la nota de voz.', true);
                }
            } catch (e) {
                avisar('Error de red al enviar el audio: ' + e, true);
            }
            btn.disabled = ventana <= 0;
        }

        // Salir de la pestaña o cerrarla cancela lo que se estaba grabando: el
        // micrófono nunca queda tomado por una página que ya no se usa.
        _escuchar(window, 'pagehide', () => pararGrabacion(false));
        _escuchar(window, 'beforeunload', () => pararGrabacion(false));
        _escuchar(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') pararGrabacion(false); });

        if (btnGrabar) {
            if (!opusDisponible() && !formatoGrabable()) {
                btnGrabar.disabled = true;
                btnGrabar.title = 'Este navegador no puede grabar notas de voz';
            }
            // Un toque empieza; mientras graba, el micrófono no hace nada (se
            // termina con Enviar o Cancelar).
            btnGrabar.addEventListener('click', () => { if (!grab && !btnGrabar.disabled) empezarGrabacion(); });
            _escuchar(document, 'keydown', ev => { if (ev.key === 'Escape' && grab) pararGrabacion(false); });
            btnGrabCancel.onclick = () => pararGrabacion(false);
            btnGrabEnviar.onclick = () => pararGrabacion(true);
        }
        /* ── Imágenes (Pablo, 13-oct: "en wabot no puedo enviar imágenes") ──
           El 📎 abre el selector (o se pega con Ctrl+V): las miniaturas quedan en una barra con
           Cancelar / Enviar, y lo que esté escrito arriba va como texto de la primera. Cada imagen
           se pasa ACÁ a JPEG de hasta 1600 px (WhatsApp acepta JPEG y PNG de hasta 5 MB; un
           WebP, un HEIC o una foto de 12 MB no llegarían) y sale como un mensaje aparte. */
        const btnAdjuntar = document.getElementById('respAdjuntar');
        const inputArchivo = document.getElementById('respArchivo');
        const cajaAdj = document.getElementById('adjuntando');
        const listaAdj = document.getElementById('adjuntandoLista');
        const ADJ_MAX = 6;
        let adjuntos = [];      // [{ file, url, pdf }]
        // Pablo, 28-oct: también PDFs (un presupuesto). Salen tal cual, como documento con su nombre.
        const esPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

        function pintarAdjuntos() {
            listaAdj.innerHTML = '';
            adjuntos.forEach((a, i) => {
                const it = document.createElement('div'); it.className = 'adj-item';
                let vista;
                if (a.pdf) {
                    vista = document.createElement('div'); vista.className = 'adj-pdf'; vista.title = a.file.name;
                    const nom = document.createElement('span'); nom.textContent = a.file.name;
                    vista.append('📄', nom);
                } else {
                    vista = document.createElement('img'); vista.src = a.url; vista.alt = 'Imagen por enviar';
                }
                const x = document.createElement('button'); x.type = 'button'; x.className = 'sec'; x.textContent = '×';
                x.title = 'Sacar este archivo'; x.setAttribute('aria-label', 'Sacar este archivo');
                x.addEventListener('click', () => { if (a.url) URL.revokeObjectURL(a.url); adjuntos.splice(i, 1); pintarAdjuntos(); });
                it.append(vista, x); listaAdj.appendChild(it);
            });
            cajaAdj.hidden = adjuntos.length === 0;
            const hayPdf = adjuntos.some(a => a.pdf), hayImg = adjuntos.some(a => !a.pdf);
            const cosa = hayPdf && hayImg ? ['archivo', 'archivos'] : hayPdf ? ['PDF', 'PDF'] : ['imagen', 'imágenes'];
            document.getElementById('adjuntarEnviar').textContent = adjuntos.length > 1 ? 'Enviar ' + adjuntos.length + ' ' + cosa[1] : 'Enviar ' + cosa[0];
        }
        function agregarAdjuntos(files) {
            const imgs = Array.from(files || []).filter(f => f && (/^image\//.test(f.type) || esPdf(f)));
            if (!imgs.length) { avisar('Elegí una imagen o un PDF.', true); return; }
            latidoEscribiendo(false);   // 10-dic: preparando un archivo para mandar, el bot espera
            for (const f of imgs) {
                if (adjuntos.length >= ADJ_MAX) { avisar('Hasta ' + ADJ_MAX + ' archivos por vez.', true); break; }
                adjuntos.push(esPdf(f) ? { file: f, url: '', pdf: true } : { file: f, url: URL.createObjectURL(f) });
            }
            pintarAdjuntos();
            if (ventana <= 0) avisar('Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja responder hasta que el cliente vuelva a escribir.', true);
        }
        function limpiarAdjuntos() {
            adjuntos.forEach(a => { if (a.url) URL.revokeObjectURL(a.url); });
            adjuntos = []; pintarAdjuntos();
        }
        /* JPEG de hasta 1600 px por lado (fondo blanco si traía transparencia). Un JPEG chico se manda tal cual. */
        async function imagenAJpeg(file) {
            if (file.type === 'image/jpeg' && file.size <= 1500 * 1024) return file;
            const bmp = await createImageBitmap(file);
            const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
            const g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
            g.drawImage(bmp, 0, 0, c.width, c.height);
            if (bmp.close) bmp.close();
            const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.88));
            if (!blob) throw new Error('no se pudo convertir');
            return blob;
        }
        async function enviarAdjuntos() {
            if (enviando || !adjuntos.length) return;
            enviando = true; btn.disabled = true;
            const total = adjuntos.length;
            let enviadas = 0;
            try {
                while (adjuntos.length) {
                    const a = adjuntos[0];
                    avisar('Enviando ' + (a.pdf ? 'PDF' : 'imagen') + ' ' + (enviadas + 1) + ' de ' + total + '…', false);
                    const fd = new FormData();
                    fd.append('tel', TEL);
                    if (enviadas === 0) fd.append('caption', txt.value.trim());   // el texto va con el primero
                    if (a.pdf) {
                        fd.append('accion', 'responder_documento');
                        fd.append('documento', a.file, a.file.name || 'documento.pdf');
                    } else {
                        let blob;
                        try { blob = await imagenAJpeg(a.file); }
                        catch (e) { avisar('No se pudo leer "' + (a.file.name || 'la imagen') + '": probá con una foto JPEG o PNG.', true); break; }
                        fd.append('accion', 'responder_imagen');
                        fd.append('imagen', blob, 'imagen.jpg');
                    }
                    const r = await fetch('admin.php', { method: 'POST', body: fd });
                    const j = await r.json();
                    if (!j.ok) { avisar(j.error || 'No se pudo enviar ' + (a.pdf ? 'el PDF.' : 'la imagen.'), true); break; }
                    if (enviadas === 0 && txt.value.trim()) { txt.value = ''; txt.dispatchEvent(new Event('input', { bubbles: true })); }
                    if (a.url) URL.revokeObjectURL(a.url);
                    adjuntos.shift(); enviadas++;
                    pintarAdjuntos();
                    document.getElementById('handoffPill')?.remove();
                }
                if (enviadas) {
                    await refrescar(); await refrescarLista();
                    if (!adjuntos.length) avisar((enviadas > 1 ? enviadas + ' archivos enviados' : 'Enviado') + '. El bot queda en silencio en este chat.', false);
                }
            } catch (e) {
                avisar('Error de red al enviar: ' + e + (enviadas ? ' Ya salieron ' + enviadas + '.' : ''), true);
            }
            enviando = false;
            btn.disabled = ventana <= 0;
        }
        if (btnAdjuntar && inputArchivo) {
            btnAdjuntar.addEventListener('click', () => inputArchivo.click());
            inputArchivo.addEventListener('change', () => { agregarAdjuntos(inputArchivo.files); inputArchivo.value = ''; });
            document.getElementById('adjuntarCancelar').onclick = () => { limpiarAdjuntos(); avisar('', false); };
            document.getElementById('adjuntarEnviar').onclick = enviarAdjuntos;
            // Ctrl+V con una imagen en el portapapeles (una captura, una foto copiada).
            txt.addEventListener('paste', ev => {
                const files = Array.from((ev.clipboardData && ev.clipboardData.files) || []).filter(f => /^image\//.test(f.type));
                if (files.length) { ev.preventDefault(); agregarAdjuntos(files); }
            });
        }

        pintar(<?= json_encode(array_values(wabot_transcript_estados(wabot_transcript_citas(wabot_transcript_completo($convClave, $conv)), $conv)), JSON_UNESCAPED_UNICODE) ?>);
        chat.scrollTop = chat.scrollHeight;
        estadoVentana();

        /* Borrador del chat (Pablo, 9-oct: "si estoy escribiendo en un chat, me
           voy a otro lado y vuelvo al chat, lo que estaba escribiendo se pierde").
           Abrir otro chat recarga la página: lo escrito queda guardado en este
           navegador con la clave del chat, vuelve al abrirlo (también en el
           modal "Ver chat" del admin) y se borra al enviar. Misma clave que la
           vista en vivo, así el borrador es uno solo. */
        const BORRADOR_KEY = 'wabot_borrador_' + TEL;
        function borradorChatGuardar() {
            try {
                if (txt.value.trim() !== '') localStorage.setItem(BORRADOR_KEY, txt.value);
                else localStorage.removeItem(BORRADOR_KEY);
            } catch (e) {}
        }
        try {
            const guardado = localStorage.getItem(BORRADOR_KEY);
            if (guardado && txt.value.trim() === '') {
                txt.value = guardado;
                txt.dispatchEvent(new Event('input', { bubbles: true }));
            }
        } catch (e) {}
        txt.addEventListener('input', borradorChatGuardar);
        _escuchar(window, 'pagehide', borradorChatGuardar);

        // Solo a la vista (9-oct); al volver, visibilitychange y el admin lo refrescan enseguida.
        _chatTimers.push(setInterval(() => { if (chatALaVista()) refrescar(); }, 3000));
        // Abrirlo lo marca leído al instante (antes lo hacía el PHP al cargar) y
        // la lista sale con el contador ya descontado.
        if (chatALaVista()) refrescar().then(refrescarLista);
        _escuchar(document, 'visibilitychange', () => { if (!document.hidden) refrescar(); });
        })();
        </script>
        <?php if ($soloChat) { echo $fragChat, ob_get_clean(); exit; } ?>
        <?php endif; ?>

    <?php endif; ?>

<?php endif; ?>
</div>

<?php if ($embed): ?>
<script>
/* Embebido en el admin: le avisamos nuestro alto real para que el iframe crezca
   y no tenga scroll propio. Las pestañas largas (Ajustes, Estado) hacen
   scrollear la página del admin; Conversaciones avisa que va a pantalla fija
   (conv-full) y ahí el padre la ajusta a la ventana. Un solo scroll siempre. */
(function () {
    var ultimo = 0;
    var wrap = document.querySelector('.wrap');
    function avisar() {
        var full = document.body.classList.contains('conv-full');
        // Se mide el contenido, no el viewport: scrollHeight crece con el iframe
        // y realimentaba el lazo. El alto de .wrap no depende del alto del marco.
        var alto = full || !wrap ? 0 : Math.ceil(wrap.getBoundingClientRect().bottom + window.scrollY);
        if (!full && Math.abs(alto - ultimo) < 4) return;
        ultimo = alto;
        parent.postMessage({ wabot: true, full: full, alto: alto }, location.origin);
    }
    window.addEventListener('load', avisar);
    window.addEventListener('resize', avisar);
    if (window.ResizeObserver) new ResizeObserver(avisar).observe(document.body);
    document.addEventListener('click', function () { setTimeout(avisar, 60); });
    avisar();
})();
</script>
<?php endif; ?>
<script src="respuestas-rapidas.js?v=20260926-tres-modalidades"></script>
<script>
/* "Confirmar pago" (1-nov): al cambiar la modalidad, el monto esperado de esa modalidad en esta charla. */
document.querySelectorAll('.conv-pago-form').forEach(function (f) {
    var montos = {}; try { montos = JSON.parse(f.dataset.montos || '{}'); } catch (e) {}
    var sel = f.querySelector('select[name=modalidad]'), monto = f.querySelector('input[name=monto]');
    if (sel && monto) sel.addEventListener('change', function () { if (montos[sel.value]) monto.value = montos[sel.value]; });
});
</script>
<?php if ($logueado): ?>
<script type="module">
/* Notificaciones push del panel.
 *
 * El navegador pide permiso una sola vez por dispositivo y devuelve un token
 * que hay que guardar en el server: es la dirección a la que FCM entrega. Los
 * tokens rotan, así que se refresca en CADA pestaña del panel (1-nov: antes
 * solo en Estado, y el celular, que nunca la abría, quedó dado de baja en el
 * server sin que nadie lo viera). Los botones existen solo en Estado.
 *
 * Todo esto es opcional: si falta la clave VAPID o el usuario dice que no, el
 * panel sigue funcionando igual y no se rompe nada. */
const VAPID = <?= json_encode(wabot_push_vapid()) ?>;
const estado = document.getElementById('pushEstado');
const btnActivar = document.getElementById('pushActivar');
const btnProbar  = document.getElementById('pushProbar');
const decir = (t) => { if (estado) estado.textContent = t; };

async function registrar(pedirPermiso) {
    if (!VAPID) return pedirPermiso && decir('Falta la clave VAPID en la config del server.');
    if (!('serviceWorker' in navigator) || !('Notification' in window)) {
        return decir('Este navegador no soporta notificaciones. En Android, abrí el panel con Chrome.');
    }
    if (Notification.permission === 'denied') {
        return decir('Las notificaciones están bloqueadas para este sitio: habilitalas desde el candado de la barra de direcciones.');
    }
    if (Notification.permission !== 'granted') {
        if (!pedirPermiso) return;   // al abrir la pestaña no se molesta
        if (await Notification.requestPermission() !== 'granted') {
            return decir('No se dio permiso, así que no te van a llegar.');
        }
    }
    try {
        const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
        const { getMessaging, getToken } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js');
        const app = initializeApp({
            apiKey: 'AIzaSyC1OLtFB2aqovDA-u07HFhK0cPY-y-ZBqQ',
            authDomain: 'gokywebs-967cd.firebaseapp.com',
            projectId: 'gokywebs-967cd',
            messagingSenderId: '50030976147',
            appId: '1:50030976147:web:9f07245b536a75833a4166'
        }, 'wabot-push');
        // El service worker vive en la raíz: desde /wabot/ no podría abrir
        // el panel al tocar la notificación.
        const sw = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
        const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: sw });
        if (!token) return decir('Firebase no devolvió un token para este dispositivo.');
        const r = await fetch('admin.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ accion: 'push_token', token }),
            credentials: 'same-origin'
        }).then(x => x.json());
        decir(r.ok ? 'Listo: este dispositivo recibe los avisos. (' + r.dispositivos + ' en total)'
                   : 'No se pudo guardar el dispositivo en el server.');
    } catch (e) {
        decir('No se pudo activar: ' + e.message);
    }
}

btnActivar?.addEventListener('click', () => registrar(true));
// El texto de prueba a su WhatsApp (5-dic, para la revisión de Meta).
document.getElementById('avisoTextoEnviar')?.addEventListener('click', async () => {
    const campo = document.getElementById('avisoTextoPrueba');
    const est = document.getElementById('avisoTextoEstado');
    est.textContent = 'Enviando…';
    try {
        const r = await fetch('admin.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ accion: 'aviso_texto_probar', texto: campo.value }),
            credentials: 'same-origin'
        }).then(x => x.json());
        est.textContent = r.ok ? 'Enviado ✓' : (r.error || 'No salió.');
        if (r.ok) campo.value = '';
    } catch (e) {
        est.textContent = 'Falló: ' + e.message;
    }
});
// Si ya dio permiso antes, se refresca solo el token, sin molestarlo.
registrar(false);

btnProbar?.addEventListener('click', async () => {
    decir('Mandando…');
    try {
        const r = await fetch('admin.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ accion: 'push_probar' }),
            credentials: 'same-origin'
        }).then(x => x.json());
        decir(r.ok ? 'Salió a ' + r.dispositivos + ' destino(s)' + (r.via === 'texto' || r.via === 'plantilla' ? ', WhatsApp por ' + r.via : '') + '. Fijate si te llegó.'
                   : (r.error || 'No salió.'));
    } catch (e) {
        decir('Falló la prueba: ' + e.message);
    }
});
</script>
<?php endif; ?>
</body>
</html>
