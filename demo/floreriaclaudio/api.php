<?php
declare(strict_types=1);
date_default_timezone_set('America/Argentina/Buenos_Aires');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
session_name('fc_demo');
session_set_cookie_params(['lifetime'=>0,'path'=>'/demo/floreriaclaudio/','secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off','httponly'=>true,'samesite'=>'Lax']);
session_start();
function out(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function norm(string $s): string { return strtr(mb_strtolower(trim($s)), ['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']); }
function textValue(mixed $s, int $max=120): string { return mb_substr(is_string($s)?trim($s):'',0,$max); }
function queryRows(PDO $db, string $sql, array $args): array { $q=$db->prepare($sql); foreach($args as $k=>$v) $q->bindValue($k,$v,is_int($v)?PDO::PARAM_INT:PDO::PARAM_STR); $q->execute(); return $q->fetchAll(PDO::FETCH_ASSOC); }
function product(array $row): array { return json_decode($row['body'],true,512,JSON_THROW_ON_ERROR); }
$zones=[['id'=>'bosch','nombre'=>'Villa Bosch','costo'=>2500],['id'=>'caseros','nombre'=>'Caseros','costo'=>3500],['id'=>'sanmartin','nombre'=>'San Martín','costo'=>4500]];
$slots=['09:00–13:00','13:00–17:00','17:00–20:00'];
$cats=[['id'=>'flores','nombre'=>'Flores y tocados'],['id'=>'regalos','nombre'=>'Regalos y detalles'],['id'=>'plantas','nombre'=>'Plantas']];
$occasions=['celebrar','acompanar','decorar'];
try {
 $db=new PDO('sqlite:'.__DIR__.'/catalog.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA query_only=ON');
 $action=is_string($_GET['action']??null)?$_GET['action']:'products';
 if($action==='config') {
  $_SESSION['csrf']??=bin2hex(random_bytes(24));
  foreach($cats as &$cat) { $cat['count']=(int)queryRows($db,'SELECT count(*) AS n FROM products WHERE categoria=:cat',[':cat'=>$cat['id']])[0]['n']; } unset($cat);
  out(['categories'=>$cats,'zones'=>$zones,'slots'=>$slots,'csrf'=>$_SESSION['csrf'],'minDate'=>date('Y-m-d',strtotime('+1 day')),'maxDate'=>date('Y-m-d',strtotime('+90 days')),'demo'=>true]);
 }
 if($action==='products') {
  $requested=filter_var($_GET['limit']??16,FILTER_VALIDATE_INT);
  $limit=max(1,min(100,$requested===false?16:$requested));
  $cat=textValue($_GET['cat']??''); if(!in_array($cat,array_column($cats,'id'),true)) $cat='';
  $occasion=textValue($_GET['ocasion']??''); if(!in_array($occasion,$occasions,true)) $occasion='';
  $search=norm(textValue($_GET['q']??'',100));
  $sort=textValue($_GET['orden']??''); if(!in_array($sort,['precio-asc','precio-desc','nombre'],true)) $sort='destacados';
  $field=match($sort) {'precio-asc','precio-desc'=>'precio','nombre'=>'nombre',default=>'id'};
  $dir=$sort==='precio-desc'?'DESC':'ASC'; $op=$dir==='DESC'?'<':'>';
  $where=['1=1'];$args=[];
  if($cat!=='') {$where[]='categoria=:cat';$args[':cat']=$cat;}
  if($occasion!=='') {$where[]='ocasion=:occasion';$args[':occasion']=$occasion;}
  if(($_GET['stock']??'')==='1') $where[]='stock>0';
  $maxPrice=max(0,min(1000000,(int)($_GET['max']??0))); if($maxPrice>0){$where[]='precio<=:max';$args[':max']=$maxPrice;}
  foreach(array_slice(preg_split('/\s+/u',$search,-1,PREG_SPLIT_NO_EMPTY),0,8) as $i=>$term) {$where[]="search LIKE :q$i ESCAPE '\\'";$args[":q$i"]='%'.strtr($term,['\\'=>'\\\\','%'=>'\\%','_'=>'\\_']).'%';}
  if(isset($_GET['featured'])) $where[]='featured=1';
  if(isset($_GET['ids'])) {
   $ids=array_values(array_unique(array_filter(explode(',',textValue($_GET['ids'],1800)),fn($id)=>preg_match('/^fc-[0-9]{3,6}$/D',$id))));
   if(!$ids) out(['items'=>[],'total'=>0,'nextCursor'=>null]);
   $ids=array_slice($ids,0,100);$marks=[];foreach($ids as $i=>$id){$marks[]=":id$i";$args[":id$i"]=$id;}$where[]='id IN ('.implode(',',$marks).')';
  }
  if(isset($_GET['slug'])){$where[]='slug=:slug';$args[':slug']=textValue($_GET['slug'],100);}
  $baseWhere=implode(' AND ',$where);$fingerprint=hash('sha256',json_encode([$baseWhere,$args,$sort]));
  $total=(int)queryRows($db,'SELECT count(*) AS n FROM products WHERE '.$baseWhere,$args)[0]['n'];
  if(!empty($_GET['cursor'])) {
   $encoded=textValue($_GET['cursor'],1000);$cursor=json_decode(base64_decode(strtr($encoded,'-_','+/'),true)?:'',true);
   if(!is_array($cursor)||($cursor['f']??null)!==$fingerprint||!isset($cursor['k'],$cursor['id'])||!is_scalar($cursor['k'])||!is_string($cursor['id'])) out(['error'=>'La página cambió. Volvé a cargar los resultados.'],400);
   $where[]="($field $op :key OR ($field = :key AND id $op :after))";$args[':key']=$field==='precio'?(int)$cursor['k']:(string)$cursor['k'];$args[':after']=$cursor['id'];
  }
  $rows=queryRows($db,"SELECT * FROM products WHERE ".implode(' AND ',$where)." ORDER BY $field $dir, id $dir LIMIT :limit",$args+[':limit'=>$limit]);
  $next=null;
  if(count($rows)===$limit) {
   $last=$rows[array_key_last($rows)];
   $more=queryRows($db,"SELECT 1 FROM products WHERE $baseWhere AND ($field $op :nextkey OR ($field=:nextkey AND id $op :nextid)) LIMIT 1",array_diff_key($args,[':key'=>1,':after'=>1])+[':nextkey'=>$last[$field],':nextid'=>$last['id']]);
   if($more) $next=rtrim(strtr(base64_encode(json_encode(['k'=>$last[$field],'id'=>$last['id'],'f'=>$fingerprint])),'+/','-_'),'=');
  }
  out(['items'=>array_map('product',$rows),'total'=>$total,'nextCursor'=>$next,'limit'=>$limit,'filters'=>['cat'=>$cat,'q'=>$search,'ocasion'=>$occasion,'orden'=>$sort,'max'=>$maxPrice]]);
 }
 if($action==='orders' && $_SERVER['REQUEST_METHOD']==='GET') { out(['items'=>array_reverse($_SESSION['orders']??[]),'demo'=>true]); }
 if($action==='orders' && $_SERVER['REQUEST_METHOD']==='POST') {
  if((int)($_SERVER['CONTENT_LENGTH']??0)>20000) out(['error'=>'El pedido es demasiado grande.'],413);
  $input=json_decode(file_get_contents('php://input'),true);
  if(!is_array($input)||!hash_equals($_SESSION['csrf']??'',(string)($input['csrf']??''))||empty($_SESSION['csrf'])) out(['error'=>'Recargá la página antes de continuar.'],403);
  $key=textValue($input['key']??'',80); if(!preg_match('/^[a-zA-Z0-9-]{16,80}$/D',$key)) out(['error'=>'Volvé a intentar el pedido.'],422);
  foreach($_SESSION['orders']??[] as $existing) if($existing['key']===$key) out(['order'=>$existing,'demo'=>true]);
  if(count($_SESSION['orders']??[])>=20) out(['error'=>'Esta sesión ya tiene 20 pedidos de prueba.'],429);
  $date=textValue($input['date']??'',10);$dt=DateTimeImmutable::createFromFormat('!Y-m-d',$date);
  if(!$dt||$dt->format('Y-m-d')!==$date||$date<date('Y-m-d',strtotime('+1 day'))||$date>date('Y-m-d',strtotime('+90 days'))||$dt->format('w')==='0') out(['error'=>'Elegí una fecha de lunes a sábado, desde mañana y dentro de los próximos 90 días.'],422);
  if(!in_array($input['slot']??'', $slots,true)) out(['error'=>'Elegí una franja horaria.'],422);
  $zone=null;foreach($zones as $z) if($z['id']===($input['zone']??'')) $zone=$z;
  if(!$zone) out(['error'=>'Elegí una zona con costo disponible.'],422);
  $name=textValue($input['name']??'',70);$address=textValue($input['address']??'',140);
  if(mb_strlen($name)<2||mb_strlen($address)<5) out(['error'=>'Completá el nombre y una dirección de prueba.'],422);
  if(!is_array($input['items']??null)||!count($input['items'])||count($input['items'])>30) out(['error'=>'El carrito debe tener entre 1 y 30 productos.'],422);
  $items=[];$subtotal=0;$seen=[];
  foreach($input['items'] as $line) {
   if(!is_array($line)||!is_string($line['id']??null)||isset($seen[$line['id']])) out(['error'=>'Revisá los productos del carrito.'],422);
   $seen[$line['id']]=true;$found=queryRows($db,'SELECT * FROM products WHERE id=:id LIMIT 1',[':id'=>$line['id']]);$qty=filter_var($line['qty']??null,FILTER_VALIDATE_INT);
   if(!$found||$qty===false||$qty<1||$qty>(int)$found[0]['stock']) out(['error'=>'Cambió la disponibilidad. Revisá las cantidades.'],422);
   $p=product($found[0]);$price=(int)$p['precio'];$subtotal+=$price*$qty;$items[]=['id'=>$p['id'],'nombre'=>$p['nombre'],'qty'=>$qty,'precio'=>$price];
  }
  $order=['id'=>'FC-'.strtoupper(bin2hex(random_bytes(3))),'key'=>$key,'created'=>date(DATE_ATOM),'items'=>$items,'name'=>$name,'address'=>$address,'note'=>textValue($input['note']??'',240),'date'=>$date,'slot'=>$input['slot'],'zone'=>$zone['nombre'],'shipping'=>$zone['costo'],'subtotal'=>$subtotal,'total'=>$subtotal+$zone['costo'],'status'=>'Prueba · sin cobrar','payment'=>'Mercado Pago (por activar)'];
  $_SESSION['orders'][]=$order;out(['order'=>$order,'demo'=>true],201);
 }
 out(['error'=>'Acción no disponible.'],404);
} catch(Throwable $e) { error_log('FC demo: '.$e->getMessage()); out(['error'=>'No pudimos cargar la tienda. Probá de nuevo en un momento.'],503); }
