<?php
/**
 * tools/demo-auto/preparar.php — de un zip de imágenes de ChatGPT a un pedido de
 * demo (Pablo, 18-oct: «cuando llega el zip con las imágenes, que crees la
 * carpeta en demo y crees el demo, obteniendo la info de cada prospecto»).
 *
 *   php tools/demo-auto/preparar.php "C:\Users\pablo\Downloads\Algo.zip"
 *
 * Busca el prospecto en `propuestas` y, si ya pasó a Clientes, en el
 * propuestaSnapshot de `clientes` (Firestore, cuenta de servicio): primero
 * por el id dentro del nombre del zip (el asunto del mail de ChatGPT es
 * «Gokywebs Copiar 10 | <id>»), después por el nombre del negocio. Escribe el
 * pedido (el mismo texto del botón «Copiar» del admin) en data/pedidos/ y
 * devuelve un JSON: {ok, id, nombre, slug, carpeta, pedido} o {ok:false, error}.
 * Solo lee Firestore. Lo llama vigilar.ps1; solo por consola.
 */

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require_once __DIR__ . '/../../wabot/cron-prospectos-chatgpt.php';

const DEMO_AUTO_DIAS = 21;   // los prospectos de las últimas 3 semanas

/** El nombre del zip comparable con el slug de un negocio: «Suan_Baby_6_imágenes.zip» → «suanbaby6imagenes». */
function demo_auto_normalizar(string $texto): string {
    return prospecto_demo_slug(preg_replace('/\.zip$/i', '', $texto));
}

/**
 * El prospecto del zip entre los candidatos [id => campos]. Gana el id escrito
 * en el nombre; si no, el negocio cuyo slug aparece en el nombre (el más largo
 * y, si empatan, el más nuevo). Devuelve [id, campos] o un string con el error.
 */
function demo_auto_elegir(string $nombreZip, array $docs) {
    foreach ($docs as $id => $p) {
        if (strlen($id) >= 15 && strpos($nombreZip, $id) !== false) return [$id, $p];
    }
    $norm = demo_auto_normalizar($nombreZip);
    $candidatos = [];
    foreach ($docs as $id => $p) {
        [$nombre] = prospecto_chatgpt_negocio($p);
        $slug = prospecto_demo_slug($nombre);
        if (strlen($slug) >= 3 && strpos($norm, $slug) !== false) $candidatos[] = [$id, $p, $slug];
    }
    if (!$candidatos) return 'Ningún prospecto de las últimas ' . (DEMO_AUTO_DIAS / 7) . ' semanas coincide con «' . $nombreZip . '».';
    usort($candidatos, function ($a, $b) {
        return strlen($b[2]) <=> strlen($a[2]) ?: strcmp((string)($b[1]['createdAt'] ?? ''), (string)($a[1]['createdAt'] ?? ''));
    });
    // Dos negocios distintos con el mismo slug: no se adivina.
    if (count($candidatos) > 1 && $candidatos[0][2] === $candidatos[1][2] && $candidatos[0][0] !== $candidatos[1][0]) {
        return 'Hay más de un prospecto «' . $candidatos[0][2] . '»: ' . $candidatos[0][0] . ' y ' . $candidatos[1][0] . '.';
    }
    return [$candidatos[0][0], $candidatos[0][1]];
}

/**
 * Los prospectos de las últimas semanas: los de `propuestas` y, por si Pablo ya
 * lo pasó a Clientes antes de que llegara el zip (la propuesta se borra al
 * convertirla), los de `clientes` con los datos del form en propuestaSnapshot.
 */
function demo_auto_candidatos(): array {
    $desde = gmdate('Y-m-d\TH:i:s\Z', time() - DEMO_AUTO_DIAS * 86400);
    $docs = prospecto_chatgpt_nuevos($desde);
    $sa = wabot_push_cuenta();
    $ch = curl_init('https://firestore.googleapis.com/v1/projects/' . rawurlencode($sa['project_id']) . '/databases/(default)/documents:runQuery');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(['structuredQuery' => [
            'from' => [['collectionId' => 'clientes']],
            'where' => ['fieldFilter' => ['field' => ['fieldPath' => 'createdAt'], 'op' => 'GREATER_THAN_OR_EQUAL',
                                          'value' => ['timestampValue' => $desde]]],
        ]]),
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . prospecto_chatgpt_access_token(), 'Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
    ]);
    $res = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($http !== 200 || !is_array($filas = json_decode((string)$res, true))) {
        throw new RuntimeException('No se pudo consultar clientes (HTTP ' . $http . ').');
    }
    foreach ($filas as $fila) {
        if (empty($fila['document']['name'])) continue;
        $c = array_map('prospecto_chatgpt_firestore_valor', $fila['document']['fields'] ?? []);
        $snap = is_array($c['propuestaSnapshot'] ?? null) ? $c['propuestaSnapshot'] : [];
        $id = (string)($c['propuestaId'] ?? '') ?: 'clientes/' . basename($fila['document']['name']);
        // La misma persona puede estar en las dos colecciones: vale la propuesta.
        if (!isset($docs[$id]) && $snap) $docs[$id] = $snap + ['createdAt' => $c['createdAt'] ?? ''];
    }
    return $docs;
}

/**
 * La ficha del id: propuestas/<id> (una lectura) o, si ya pasó a Clientes, el
 * cliente con ese propuestaId. [] si no está en ninguna (sigue el barrido).
 */
function demo_auto_por_id(string $id): array {
    $sa = wabot_push_cuenta();
    $base = 'https://firestore.googleapis.com/v1/projects/' . rawurlencode($sa['project_id']) . '/databases/(default)/documents';
    $auth = ['Authorization: Bearer ' . prospecto_chatgpt_access_token(), 'Content-Type: application/json'];
    $ch = curl_init($base . '/propuestas/' . rawurlencode($id));
    curl_setopt_array($ch, [CURLOPT_HTTPHEADER => $auth, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30]);
    $res = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($http === 200 && is_array($doc = json_decode((string)$res, true)) && !empty($doc['fields'])) {
        return [$id => array_map('prospecto_chatgpt_firestore_valor', $doc['fields'])];
    }
    if ($http !== 404) throw new RuntimeException('No se pudo leer la propuesta ' . $id . ' (HTTP ' . $http . ').');
    $ch = curl_init($base . ':runQuery');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(['structuredQuery' => [
            'from' => [['collectionId' => 'clientes']],
            'where' => ['fieldFilter' => ['field' => ['fieldPath' => 'propuestaId'], 'op' => 'EQUAL', 'value' => ['stringValue' => $id]]],
            'limit' => 1,
        ]]),
        CURLOPT_HTTPHEADER => $auth, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30,
    ]);
    $res = curl_exec($ch);
    $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($http !== 200 || !is_array($filas = json_decode((string)$res, true))) {
        throw new RuntimeException('No se pudo consultar clientes (HTTP ' . $http . ').');
    }
    foreach ($filas as $fila) {
        if (empty($fila['document']['name'])) continue;
        $c = array_map('prospecto_chatgpt_firestore_valor', $fila['document']['fields'] ?? []);
        $snap = is_array($c['propuestaSnapshot'] ?? null) ? $c['propuestaSnapshot'] : [];
        if ($snap) return [$id => $snap + ['createdAt' => $c['createdAt'] ?? '']];
    }
    return [];
}

/**
 * La carpeta de la demo dentro de $dirDemos (Pablo, 4-dic: DedicaVentaLibros quedó sin
 * asignar porque demo/dedicaventalibros/ era de otro prospecto del 13-nov). Si la del
 * nombre ya tiene una demo de antes del pedido (otro negocio con el mismo nombre, o el
 * mismo cliente que vuelve a pedir), se usa <slug>2, <slug>3…, la primera libre. Si tiene
 * archivos de después del pedido, es este mismo pedido (zip repetido o demo en curso):
 * error, como antes. Devuelve ['slug' => …] o ['error' => …].
 */
function demo_auto_carpeta(string $dirDemos, string $slug, int $creado): array {
    for ($n = 1; $n <= 9; $n++) {
        $s = $n === 1 ? $slug : $slug . $n;
        $dir = $dirDemos . DIRECTORY_SEPARATOR . $s;
        $ultimo = 0;
        if (is_dir($dir)) {
            $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
            foreach ($it as $f) if ($f->isFile()) $ultimo = max($ultimo, $f->getMTime());
        }
        if ($ultimo === 0) return ['slug' => $s];
        if (!$creado || $ultimo >= $creado - 3600) {
            return ['error' => 'Ya existe demo/' . $s . '/ con archivos de este pedido: zip repetido o demo en curso. Decidilo a mano.'];
        }
    }
    return ['error' => 'demo/' . $slug . '/ y sus 8 alternativas ya están usadas. Decidilo a mano.'];
}

function demo_auto_salir(array $r): void {
    echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), "\n";
    exit(!empty($r['ok']) ? 0 : 1);
}

/**
 * Los prospectos listos para una demo sin zip (Pablo, 5-dic: «una vez que se arma el
 * prospecto, se envia a chat gpt / claude para armar la demo, que las imagenes las obtengan
 * de bancos de imagenes gratuitas»): los de `propuestas` creados desde DEMO_AUTO_SIN_ZIP_DESDE
 * (y en los últimos 2 días), con más de DEMO_AUTO_SIN_ZIP_ESPERA de creados (así llegan las
 * fotos que mandó por WhatsApp, modo imagenes), sin zip de ChatGPT ni boceto hecho. Del más
 * viejo al más nuevo: [['id' => …, 'nombre' => …, 'slug' => …], …]. Una sola consulta.
 */
const DEMO_AUTO_SIN_ZIP_DESDE = '2026-12-05T12:41:00Z';
const DEMO_AUTO_SIN_ZIP_ESPERA = 900;

function demo_auto_listos(array $docs, int $ahora): array {
    $listos = [];
    $desde = max(strtotime(DEMO_AUTO_SIN_ZIP_DESDE), $ahora - 2 * 86400);
    foreach ($docs as $id => $p) {
        $creado = (int)strtotime((string)($p['createdAt'] ?? ''));
        if (!$creado || $creado < $desde || $ahora - $creado < DEMO_AUTO_SIN_ZIP_ESPERA) continue;
        if (!empty($p['imagenesIa']) || !empty($p['bocetoHecho'])) continue;
        [$nombre] = prospecto_chatgpt_negocio($p);
        $slug = prospecto_demo_slug($nombre);
        if ($slug === '') continue;
        $listos[] = ['id' => (string)$id, 'nombre' => $nombre, 'slug' => $slug, 'creado' => $creado];
    }
    usort($listos, fn($a, $b) => $a['creado'] <=> $b['creado']);
    return array_map(fn($l) => ['id' => $l['id'], 'nombre' => $l['nombre'], 'slug' => $l['slug']], $listos);
}

/** Carpeta + pedido de la demo del prospecto: el JSON que devuelve preparar.php. */
function demo_auto_preparar(string $id, array $p, bool $bancos): array {
    [$nombre] = prospecto_chatgpt_negocio($p);
    $slug = prospecto_demo_slug($nombre);
    if ($slug === '') return ['ok' => false, 'error' => 'El prospecto ' . $id . ' no tiene nombre de negocio.'];
    $raiz = realpath(__DIR__ . '/../..');
    $elegida = demo_auto_carpeta($raiz . DIRECTORY_SEPARATOR . 'demo', $slug, (int)strtotime((string)($p['createdAt'] ?? '')));
    if (isset($elegida['error'])) return ['ok' => false, 'id' => $id, 'slug' => $slug, 'error' => $elegida['error']];
    $slug = $elegida['slug'];
    $carpeta = $raiz . DIRECTORY_SEPARATOR . 'demo' . DIRECTORY_SEPARATOR . $slug;
    $dirPedidos = __DIR__ . '/data/pedidos';
    if (!is_dir($dirPedidos)) mkdir($dirPedidos, 0755, true);
    $pedido = $dirPedidos . '/' . date('Ymd-His') . '-' . $slug . '.txt';
    file_put_contents($pedido, prospecto_demo_pedido($p, $slug, $bancos));
    return ['ok' => true, 'id' => $id, 'nombre' => $nombre, 'slug' => $slug, 'carpeta' => $carpeta, 'pedido' => realpath($pedido)];
}

if (realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    $arg = (string)($argv[1] ?? '');
    // php preparar.php --listos       → {ok, listos: [{id, nombre, slug}]}
    if ($arg === '--listos') {
        try {
            $docs = prospecto_chatgpt_nuevos(gmdate('Y-m-d\TH:i:s\Z', max(strtotime(DEMO_AUTO_SIN_ZIP_DESDE), time() - 2 * 86400)));
        } catch (Throwable $e) {
            demo_auto_salir(['ok' => false, 'error' => 'Firestore: ' . $e->getMessage()]);
        }
        demo_auto_salir(['ok' => true, 'listos' => demo_auto_listos($docs, time())]);
    }
    // php preparar.php --id <id>      → la demo sin zip: fotos de bancos libres
    if ($arg === '--id') {
        $id = (string)($argv[2] ?? '');
        try {
            $docs = preg_match('/^[A-Za-z0-9]{20}$/', $id) ? demo_auto_por_id($id) : [];
        } catch (Throwable $e) {
            demo_auto_salir(['ok' => false, 'error' => 'Firestore: ' . $e->getMessage()]);
        }
        if (!isset($docs[$id])) demo_auto_salir(['ok' => false, 'error' => 'No hay prospecto ' . $id . '.']);
        demo_auto_salir(demo_auto_preparar($id, $docs[$id], true));
    }
    $zip = $arg;
    if ($zip === '' || !is_file($zip)) demo_auto_salir(['ok' => false, 'error' => 'No existe el zip: ' . $zip]);
    try {
        // Con el id en el nombre (los de ChatGPT) se lee solo esa ficha: el barrido de
        // 3 semanas de propuestas y clientes por zip gastaba la cuota de Firestore (13-nov).
        $docs = preg_match('/_([A-Za-z0-9]{20})(?: \(\d+\))?\.zip$/', basename($zip), $mId) ? demo_auto_por_id($mId[1]) : [];
        if (!$docs) $docs = demo_auto_candidatos();
    } catch (Throwable $e) {
        demo_auto_salir(['ok' => false, 'error' => 'Firestore: ' . $e->getMessage()]);
    }
    $elegido = demo_auto_elegir(basename($zip), $docs);
    if (is_string($elegido)) demo_auto_salir(['ok' => false, 'error' => $elegido]);
    [$id, $p] = $elegido;
    demo_auto_salir(demo_auto_preparar($id, $p, false));
}
