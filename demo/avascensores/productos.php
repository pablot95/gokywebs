<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function respond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}
function param(string $key, string $fallback = ''): string {
    return isset($_GET[$key]) && is_string($_GET[$key]) ? substr($_GET[$key], 0, 240) : $fallback;
}
function normalizar(string $text): string {
    return strtolower(strtr($text, ['Á'=>'a','É'=>'e','Í'=>'i','Ó'=>'o','Ú'=>'u','Ü'=>'u','Ñ'=>'n','á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']));
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') respond(['error'=>'Método no permitido.'], 405);
try {
    $db = new PDO('sqlite:'.__DIR__.'/catalogo.sqlite', null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA query_only=ON');
    $categories = [
        ['id'=>'ascensores','nombre'=>'Ascensores'],
        ['id'=>'carga','nombre'=>'Carga'],
        ['id'=>'accesibilidad','nombre'=>'Accesibilidad']
    ];
    $scope = param('scope', 'catalogo');
    $cap = $scope === 'home' ? 6 : ($scope === 'admin' ? 100 : 16);
    $requested = filter_var(param('limit', (string)$cap), FILTER_VALIDATE_INT);
    $limit = max(1, min(100, $cap, $requested === false ? $cap : $requested));
    $cat = param('cat');
    if (!in_array($cat, array_column($categories, 'id'), true)) $cat = '';
    $uso = param('uso');
    if (!in_array($uso, ['residencial','comercial','industrial'], true)) $uso = '';
    $q = trim(normalizar(param('q')));
    $order = param('orden') === 'nombre' ? 'nombre' : 'id';
    $conditions = []; $args = [];
    if ($cat !== '') { $conditions[]='categoria = :cat'; $args[':cat']=$cat; }
    if ($uso !== '') { $conditions[]='uso = :uso'; $args[':uso']=$uso; }
    if ($q !== '') {
        $words = array_slice(preg_split('/\s+/', $q), 0, 10);
        foreach ($words as $i=>$word) {
            $conditions[]="search LIKE :q$i ESCAPE '\\'";
            $args[":q$i"]='%'.strtr($word, ['\\'=>'\\\\','%'=>'\\%','_'=>'\\_']).'%';
        }
    }
    $slug = param('producto');
    if ($slug !== '') { $conditions[]='slug = :slug'; $args[':slug']=$slug; }
    if (param('ids') !== '') {
        $ids = array_values(array_unique(array_filter(explode(',', param('ids')), fn($id)=>ctype_digit($id) && (int)$id>0)));
        $ids = array_slice($ids, 0, 100);
        if (!$ids) respond(['items'=>[], 'nextCursor'=>null, 'total'=>0, 'categories'=>$categories]);
        $slots=[];
        foreach ($ids as $i=>$id) { $slots[]=':id'.$i; $args[':id'.$i]=(int)$id; }
        $conditions[]='id IN ('.implode(',', $slots).')';
    }
    $where = $conditions ? ' WHERE '.implode(' AND ', $conditions) : '';
    $count = $db->prepare('SELECT COUNT(*) FROM productos'.$where);
    $count->execute($args); $total=(int)$count->fetchColumn();
    $fingerprint = hash('sha256', json_encode([$scope,$cat,$uso,$q,$order,$slug,param('ids')]));
    $cursor = param('cursor');
    if ($cursor !== '') {
        $decoded = json_decode(base64_decode(strtr($cursor, '-_', '+/'), true) ?: '', true);
        if (!is_array($decoded) || ($decoded['f']??'') !== $fingerprint || !isset($decoded['id'], $decoded['n'])) respond(['error'=>'Cursor inválido. Volvé a iniciar la búsqueda.'],400);
        if ($order === 'nombre') {
            $conditions[]='(nombre > :lastName OR (nombre = :lastName AND id > :lastId))';
            $args[':lastName']=(string)$decoded['n'];
        } else $conditions[]='id > :lastId';
        $args[':lastId']=(int)$decoded['id'];
    }
    $where = $conditions ? ' WHERE '.implode(' AND ', $conditions) : '';
    $sort = $order === 'nombre' ? 'nombre ASC, id ASC' : 'id ASC';
    $stmt=$db->prepare('SELECT id,slug,nombre,categoria,uso,descripcion,imagen FROM productos'.$where.' ORDER BY '.$sort.' LIMIT :lim');
    foreach($args as $k=>$v) $stmt->bindValue($k,$v,is_int($v)?PDO::PARAM_INT:PDO::PARAM_STR);
    $stmt->bindValue(':lim',$limit,PDO::PARAM_INT); $stmt->execute();
    $items=$stmt->fetchAll(PDO::FETCH_ASSOC); $next=null;
    if (count($items)===$limit) {
        $last=$items[count($items)-1];
        $probeConditions=$conditions;
        if ($order==='nombre') { $probeConditions[]='(nombre > :probeName OR (nombre = :probeName AND id > :probeId))'; $args[':probeName']=$last['nombre']; }
        else $probeConditions[]='id > :probeId';
        $args[':probeId']=(int)$last['id'];
        $probe=$db->prepare('SELECT 1 FROM productos WHERE '.implode(' AND ',$probeConditions).' LIMIT 1');
        $probe->execute($args);
        if ($probe->fetchColumn()) $next=rtrim(strtr(base64_encode(json_encode(['id'=>(int)$last['id'],'n'=>$last['nombre'],'f'=>$fingerprint])), '+/', '-_'),'=');
    }
    foreach ($categories as &$category) {
        $counter=$db->prepare('SELECT COUNT(*) FROM productos WHERE categoria = ?');
        $counter->execute([$category['id']]); $category['cantidad']=(int)$counter->fetchColumn();
    }
    unset($category);
    respond(['items'=>$items,'nextCursor'=>$next,'total'=>$total,'limit'=>$limit,'categories'=>$categories,'filters'=>['cat'=>$cat,'uso'=>$uso,'q'=>$q,'orden'=>$order]]);
} catch (Throwable $error) {
    respond(['error'=>'No pudimos cargar los equipos. Intentá de nuevo o consultanos por WhatsApp.'],503);
}
