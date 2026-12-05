<?php
/**
 * Cron de Hostinger: cada prospecto nuevo de Firestore manda su «Copiar 10»
 * por correo, para que una tarea de ChatGPT Work activada por Gmail lo procese.
 * Solo CLI. La primera ejecución recupera los prospectos desde el inicio acordado.
 */

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require_once __DIR__ . '/push.php';
require_once __DIR__ . '/prospecto-chatgpt.php';

const PROSPECTO_CHATGPT_ESTADO = WABOT_DATA . '/prospectos-chatgpt-estado.json';
const PROSPECTO_CHATGPT_OAUTH = WABOT_DATA . '/prospectos-chatgpt-oauth.json';
const PROSPECTO_CHATGPT_DESDE = '2026-10-16T03:45:00Z';

function prospecto_chatgpt_access_token(): string {
    $cache = json_decode((string)@file_get_contents(PROSPECTO_CHATGPT_OAUTH), true);
    if (is_array($cache) && !empty($cache['token']) && (int)($cache['vence'] ?? 0) > time() + 60) {
        return (string)$cache['token'];
    }
    $sa = wabot_push_cuenta();
    if (!$sa) throw new RuntimeException('Falta config/service-account.json en el servidor.');
    $b64 = fn($s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    $ahora = time();
    $cabecera = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
    $cuerpo = $b64(json_encode([
        'iss' => $sa['client_email'],
        'scope' => 'https://www.googleapis.com/auth/datastore',
        'aud' => 'https://oauth2.googleapis.com/token',
        'iat' => $ahora,
        'exp' => $ahora + 3600,
    ]));
    if (!openssl_sign($cabecera . '.' . $cuerpo, $firma, $sa['private_key'], OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('No se pudo firmar el token de Firestore.');
    }
    $jwt = $cabecera . '.' . $cuerpo . '.' . $b64($firma);
    $ch = curl_init('https://oauth2.googleapis.com/token');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion' => $jwt,
        ]),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
    ]);
    $res = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $datos = json_decode((string)$res, true);
    if ($http !== 200 || empty($datos['access_token'])) {
        throw new RuntimeException('No se pudo autenticar con Google (HTTP ' . $http . ').');
    }
    $token = (string)$datos['access_token'];
    if (!wabot_json_guardar_atomico(PROSPECTO_CHATGPT_OAUTH, [
        'token' => $token, 'vence' => $ahora + (int)($datos['expires_in'] ?? 3600),
    ])) throw new RuntimeException('No se pudo guardar el token temporal.');
    return $token;
}

function prospecto_chatgpt_firestore_valor(array $valor) {
    foreach (['stringValue', 'timestampValue', 'referenceValue'] as $tipo) {
        if (array_key_exists($tipo, $valor)) return $valor[$tipo];
    }
    foreach (['integerValue', 'doubleValue'] as $tipo) {
        if (array_key_exists($tipo, $valor)) return (float)$valor[$tipo];
    }
    if (array_key_exists('booleanValue', $valor)) return (bool)$valor['booleanValue'];
    if (isset($valor['arrayValue'])) {
        return array_map('prospecto_chatgpt_firestore_valor', $valor['arrayValue']['values'] ?? []);
    }
    if (isset($valor['mapValue'])) {
        return array_map('prospecto_chatgpt_firestore_valor', $valor['mapValue']['fields'] ?? []);
    }
    return null;
}

function prospecto_chatgpt_nuevos(string $desde): array {
    $sa = wabot_push_cuenta();
    $url = 'https://firestore.googleapis.com/v1/projects/' . rawurlencode($sa['project_id'])
        . '/databases/(default)/documents:runQuery';
    $consulta = ['structuredQuery' => [
        'from' => [['collectionId' => 'propuestas']],
        'where' => ['fieldFilter' => [
            'field' => ['fieldPath' => 'createdAt'],
            'op' => 'GREATER_THAN_OR_EQUAL',
            'value' => ['timestampValue' => $desde],
        ]],
        'orderBy' => [['field' => ['fieldPath' => 'createdAt'], 'direction' => 'ASCENDING']],
    ]];
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($consulta),
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . prospecto_chatgpt_access_token(),
            'Content-Type: application/json',
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
    ]);
    $res = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($http !== 200 || !is_array($filas = json_decode((string)$res, true))) {
        throw new RuntimeException('No se pudo consultar Firestore (HTTP ' . $http . ').');
    }
    $docs = [];
    foreach ($filas as $fila) {
        if (empty($fila['document']['name'])) continue;
        $doc = $fila['document'];
        $id = basename($doc['name']);
        $campos = array_map('prospecto_chatgpt_firestore_valor', $doc['fields'] ?? []);
        $docs[$id] = $campos;
    }
    return $docs;
}

function prospecto_chatgpt_enviar(string $id, array $prospecto): bool {
    $destino = defined('GOKY_PROSPECTO_MAIL_TO') ? trim((string)GOKY_PROSPECTO_MAIL_TO) : 'gokywebs@gmail.com';
    $remitente = defined('GOKY_PROSPECTO_MAIL_FROM') ? trim((string)GOKY_PROSPECTO_MAIL_FROM) : 'no-reply@gokywebs.com';
    if (!filter_var($destino, FILTER_VALIDATE_EMAIL) || !filter_var($remitente, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('El correo de destino o remitente no es válido.');
    }
    $asunto = PROSPECTO_CHATGPT_ASUNTO . ' | ' . $id;
    // En base64: el chat trae líneas de más de 998 caracteres (el tope de SMTP)
    // y con 8bit el servidor de correo las corta o rebota el mail.
    $encabezados = [
        'From: Gokywebs <' . $remitente . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    $cuerpo = chunk_split(base64_encode(prospecto_chatgpt_prompt($prospecto)));
    return @mail($destino, $asunto, $cuerpo, implode("\r\n", $encabezados));
}

/* ── Vigía de los zips (Pablo, 4-dic: «como podemos hacer para que no vuelva a pasar») ──
 * El 3 y 4-dic la tarea de ChatGPT salteó 10 mails de «Copiar 10»: no hubo zip, no hubo
 * demo y a las 14 h no salió nada. Cada 30 min se mira si los prospectos de las últimas
 * 24 h tienen el zip en su ficha (imagenesIa, lo sube tools/chatgpt-zips/subir.py). Sin
 * zip a los 90 min del mail → se reenvía una vez; sin zip a los 90 min del reenvío →
 * WhatsApp a Pablo (de 9 a 23 h). Los mails de antes de VIGIA_DESDE se reenviaron a mano. */
const PROSPECTO_CHATGPT_VIGIA_DESDE = '2026-12-04T19:30:00Z';
const PROSPECTO_CHATGPT_VIGIA_CADA = 1800;
const PROSPECTO_CHATGPT_VIGIA_HORAS = 24;
const PROSPECTO_CHATGPT_REENVIO_TRAS = 5400;
const PROSPECTO_CHATGPT_AVISO_TRAS = 5400;

/**
 * Qué hacer con cada prospecto (sin red ni disco, para las pruebas): lista de
 * ['reenviar'|'avisar', id]. $docs = propuestas de las últimas horas [id => campos],
 * $enviados = [id => fecha del mail], $vigia = [id => ['reenviado' => …, 'avisado' => …]].
 */
function prospecto_chatgpt_vigia_decidir(array $docs, array $enviados, array $vigia, int $ahora): array {
    $acciones = [];
    $desde = strtotime(PROSPECTO_CHATGPT_VIGIA_DESDE);
    $horaAr = (int)gmdate('G', $ahora - 3 * 3600);
    foreach ($docs as $id => $p) {
        if (!isset($enviados[$id])) continue;
        $mail = strtotime((string)$enviados[$id]);
        if (!$mail || $mail < $desde || $ahora - $mail > PROSPECTO_CHATGPT_VIGIA_HORAS * 3600) continue;
        if (!empty($p['imagenesIa']) || !empty($p['bocetoHecho'])) continue;
        $v = is_array($vigia[$id] ?? null) ? $vigia[$id] : [];
        if (empty($v['reenviado'])) {
            if ($ahora - $mail >= PROSPECTO_CHATGPT_REENVIO_TRAS) $acciones[] = ['reenviar', $id];
            continue;
        }
        if (empty($v['avisado']) && $ahora - strtotime((string)$v['reenviado']) >= PROSPECTO_CHATGPT_AVISO_TRAS
            && $horaAr >= 9 && $horaAr < 23) {
            $acciones[] = ['avisar', $id];
        }
    }
    return $acciones;
}

/** Corre la vigía (cada 30 min) y devuelve el estado con `vigia` y `vigia_ultimo` al día. */
function prospecto_chatgpt_vigia(array $estado, int $ahora, $docs = null, $enviar = null, $avisar = null): array {
    if ($ahora - (int)strtotime((string)($estado['vigia_ultimo'] ?? '')) < PROSPECTO_CHATGPT_VIGIA_CADA) return $estado;
    $docs = $docs ?? prospecto_chatgpt_nuevos(gmdate('Y-m-d\TH:i:s\Z', $ahora - PROSPECTO_CHATGPT_VIGIA_HORAS * 3600));
    $enviar = $enviar ?? 'prospecto_chatgpt_enviar';
    $avisar = $avisar ?? 'wabot_aviso_cobro_pablo';
    $vigia = is_array($estado['vigia'] ?? null) ? $estado['vigia'] : [];
    $enviados = is_array($estado['enviados'] ?? null) ? $estado['enviados'] : [];
    $hora = fn($ts) => gmdate('H:i', strtotime((string)$ts) - 3 * 3600);
    foreach (prospecto_chatgpt_vigia_decidir($docs, $enviados, $vigia, $ahora) as [$accion, $id]) {
        $p = $docs[$id];
        [$negocio] = prospecto_chatgpt_negocio($p);
        if ($accion === 'reenviar') {
            if (!$enviar($id, $p)) { wabot_log('error', ['donde' => 'prospecto_chatgpt_reenvio', 'id' => $id]); continue; }
            $vigia[$id] = ['reenviado' => gmdate('Y-m-d\TH:i:s\Z', $ahora)];
            wabot_log('prospecto_chatgpt_reenvio', ['id' => $id, 'negocio' => $negocio]);
        } else {
            $avisar('Demo sin imágenes de ChatGPT', [
                'ChatGPT no devolvió las imágenes de ' . ($negocio ?: $id) . ', ni con el reenvío.',
                'Mail a las ' . $hora($enviados[$id]) . ', reenviado a las ' . $hora($vigia[$id]['reenviado']) . '.',
                'Sin las imágenes la demo no se arma sola: pasale el «Copiar 10» a mano.',
            ]);
            $vigia[$id]['avisado'] = gmdate('Y-m-d\TH:i:s\Z', $ahora);
            wabot_log('prospecto_chatgpt_aviso', ['id' => $id, 'negocio' => $negocio]);
        }
    }
    // Lo de más de 3 días ya no se mira.
    foreach ($vigia as $id => $v) {
        if ($ahora - (int)strtotime((string)($v['reenviado'] ?? '')) > 3 * 86400) unset($vigia[$id]);
    }
    $estado['vigia'] = $vigia;
    $estado['vigia_ultimo'] = gmdate('Y-m-d\TH:i:s\Z', $ahora);
    return $estado;
}

/* «Copiar 10» apagado (Pablo, 5-dic: «por el momento deshabilitamos el copiar 10 de chat gpt…
 * que las imagenes las obtengan de bancos de imagenes gratuitas»). No sale el mail a ChatGPT ni
 * corre la vigía: la demo la arma tools/demo-auto (vigilar.ps1 -Modo tomar) directo desde el
 * prospecto, con fotos de Pexels/Unsplash. Mientras está apagado, `ultimo` sigue avanzando: al
 * volver a prenderlo no salen los mails de todos los prospectos del medio. */
const PROSPECTO_CHATGPT_MAIL = false;

function prospecto_chatgpt_cron(): void {
    wabot_ensure_dirs();
    $lock = fopen(WABOT_DATA . '/prospectos-chatgpt.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return;
    try {
        $estado = json_decode((string)@file_get_contents(PROSPECTO_CHATGPT_ESTADO), true);
        if (!PROSPECTO_CHATGPT_MAIL) {
            if (is_array($estado) && !empty($estado['inicio'])) {
                wabot_json_guardar_atomico(PROSPECTO_CHATGPT_ESTADO, array_merge($estado, ['ultimo' => gmdate('Y-m-d\TH:i:s\Z')]));
            }
            return;
        }
        if (!is_array($estado) || empty($estado['inicio'])) {
            $inicio = PROSPECTO_CHATGPT_DESDE;
            if (!wabot_json_guardar_atomico(PROSPECTO_CHATGPT_ESTADO, [
                'inicio' => $inicio, 'ultimo' => $inicio, 'enviados' => [],
            ])) throw new RuntimeException('No se pudo guardar el inicio del monitoreo.');
            $estado = ['inicio' => $inicio, 'ultimo' => $inicio, 'enviados' => []];
            echo "Monitoreo iniciado desde {$inicio}.\n";
        }
        $ahora = gmdate('Y-m-d\TH:i:s\Z');
        $ultimo = strtotime((string)($estado['ultimo'] ?? $estado['inicio']));
        $inicio = strtotime((string)$estado['inicio']);
        $desde = gmdate('Y-m-d\TH:i:s\Z', max($inicio, $ultimo - 60));
        $docs = prospecto_chatgpt_nuevos($desde);
        $enviados = is_array($estado['enviados'] ?? null) ? $estado['enviados'] : [];
        $fallo = false;
        foreach ($docs as $id => $p) {
            if (isset($enviados[$id])) continue;
            if (strtotime((string)($p['createdAt'] ?? '')) < $inicio) continue;
            if (!prospecto_chatgpt_enviar($id, $p)) {
                $fallo = true;
                wabot_log('error', ['donde' => 'prospecto_chatgpt_mail', 'id' => $id]);
                continue;
            }
            $enviados[$id] = $ahora;
            // array_merge: el estado también guarda la vigía (reenvíos y avisos, 4-dic).
            if (!wabot_json_guardar_atomico(PROSPECTO_CHATGPT_ESTADO, array_merge($estado, [
                'enviados' => $enviados,
            ]))) throw new RuntimeException('No se pudo guardar el envío del prospecto ' . $id);
            echo "Correo aceptado por el servidor: {$id}\n";
        }
        $estado['enviados'] = $enviados;
        if (!$fallo) {
            try {
                $estado = prospecto_chatgpt_vigia($estado, time());
            } catch (Throwable $e) {
                wabot_log('error', ['donde' => 'prospecto_chatgpt_vigia', 'msg' => mb_substr($e->getMessage(), 0, 200)]);
            }
        }
        if (!$fallo && !wabot_json_guardar_atomico(PROSPECTO_CHATGPT_ESTADO, array_merge($estado, [
            'ultimo' => $ahora, 'enviados' => $enviados,
        ]))) throw new RuntimeException('No se pudo guardar el avance del monitoreo.');
        if ($fallo) throw new RuntimeException('Algunos correos no fueron aceptados; se reintentará en el próximo ciclo.');
    } catch (Throwable $e) {
        // Desde facturar-cobros.php el error solo se imprime en la salida del
        // cron, que Hostinger pisa en cada corrida: queda también en el log.
        wabot_log('error', ['donde' => 'prospecto_chatgpt_cron', 'msg' => $e->getMessage()]);
        throw $e;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

if (realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    /* Los datos de la demo por el chat (10-nov): al cliente que lleva unos minutos sin
     * escribir se le arma la ficha o se le pide lo que falta (datos-demo.php). Va acá
     * porque este es el cron que corre cada 5 minutos; engine.php trae lo que usa la
     * ficha (handoff, ficha del precio, IA). Un error acá no frena los prospectos. */
    if (!in_array('--check', $argv ?? [], true)) {
        try {
            require_once __DIR__ . '/engine.php';
            wabot_datos_demo_espera_correr();
            // Las fichas que quedaron sin armar y se arman una vez desde el código (12-nov).
            if (function_exists('wabot_datos_demo_rehacer_correr')) wabot_datos_demo_rehacer_correr();
            // Los mensajes que quedaron varados en la cola (10-nov): pasan a la charla y le avisan a Pablo.
            if (function_exists('wabot_cola_barrer')) wabot_cola_barrer();
        } catch (Throwable $e) {
            wabot_log('error', ['donde' => 'datos_demo_espera_cron', 'msg' => mb_substr($e->getMessage(), 0, 200)]);
        }
    }
    try {
        if (in_array('--check', $argv ?? [], true)) {
            $docs = prospecto_chatgpt_nuevos(gmdate('Y-m-d\TH:i:s\Z', time() - 60));
            echo 'Firestore accesible; prospectos del último minuto: ' . count($docs) . "\n";
        } else {
            prospecto_chatgpt_cron();
        }
    } catch (Throwable $e) {
        fwrite(STDERR, $e->getMessage() . "\n");
        exit(1);
    }
}
