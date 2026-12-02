<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function respond(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function norm(string $s): string { return strtr(mb_strtolower(trim($s)),['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']); }
function value(mixed $s,int $max=100):string{return mb_substr(is_string($s)?trim($s):'',0,$max);}
function rows(PDO $db,string $sql,array $args=[]):array{$q=$db->prepare($sql);foreach($args as $k=>$v)$q->bindValue($k,$v,is_int($v)?PDO::PARAM_INT:PDO::PARAM_STR);$q->execute();return $q->fetchAll(PDO::FETCH_ASSOC);}
$categories=[['id'=>'gorras','nombre'=>'Gorras'],['id'=>'lentes','nombre'=>'Lentes'],['id'=>'bolsos','nombre'=>'Bolsos y mochilas'],['id'=>'billeteras','nombre'=>'Billeteras'],['id'=>'relojes','nombre'=>'Relojes']];
try {
 if($_SERVER['REQUEST_METHOD']!=='GET')respond(['error'=>'Método no disponible.'],405);
 $db=new PDO('sqlite:'.__DIR__.'/catalog.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA query_only=ON');
 $action=value($_GET['action']??'products');
 if($action==='shipping'){
  $cp=value($_GET['cp']??'',12);
  if(!preg_match('/^[1-9][0-9]{3}$/D',$cp))respond(['error'=>'Ingresá un código postal de 4 números, por ejemplo 4000.'],422);
  $n=(int)$cp;
  $cost=$n>=4000&&$n<=4199?3500:($n>=1000&&$n<=1999?6900:8500);
  respond(['cp'=>$cp,'cost'=>$cost,'demo'=>true,'label'=>'Tarifa de muestra. Costo real y cobertura a confirmar.']);
 }
 if($action==='config'){
  foreach($categories as &$cat)$cat['count']=(int)rows($db,'SELECT count(*) n FROM products WHERE categoria=:cat',[':cat'=>$cat['id']])[0]['n'];unset($cat);
  respond(['categories'=>$categories,'demo'=>true]);
 }
 if($action!=='products')respond(['error'=>'Consulta no disponible.'],404);
 $requested=filter_var($_GET['limit']??16,FILTER_VALIDATE_INT);
 $limit=max(1,min(100,$requested===false?16:$requested));
 $cat=value($_GET['cat']??'');if(!in_array($cat,array_column($categories,'id'),true))$cat='';
 $format=value($_GET['color']??'');if(!in_array($format,['rosa','negro','marron','beige'],true))$format='';
 $search=norm(value($_GET['q']??''));
 $sort=value($_GET['orden']??'');if(!in_array($sort,['precio-asc','precio-desc','nombre'],true))$sort='destacados';
 $field=match($sort){'precio-asc','precio-desc'=>'precio','nombre'=>'nombre',default=>'id'};
 $dir=$sort==='precio-desc'?'DESC':'ASC';$op=$dir==='DESC'?'<':'>';
 $where=['1=1'];$args=[];
 if($cat!==''){$where[]='categoria=:cat';$args[':cat']=$cat;}
 if($format!==''){$where[]='color=:format';$args[':format']=$format;}
 if(($_GET['stock']??'')==='1')$where[]='stock>0';
 $max=max(0,min(100000000,(int)($_GET['max']??0)));if($max>0){$where[]='precio<=:max';$args[':max']=$max;}
 foreach(array_slice(preg_split('/\s+/u',$search,-1,PREG_SPLIT_NO_EMPTY),0,8)as $i=>$term){$where[]="search LIKE :q$i ESCAPE '\\'";$args[":q$i"]='%'.strtr($term,['\\'=>'\\\\','%'=>'\\%','_'=>'\\_']).'%';}
 if(isset($_GET['featured']))$where[]='featured=1';
 if(isset($_GET['ids'])){
  $ids=array_slice(array_values(array_unique(array_filter(explode(',',value($_GET['ids'],1800)),fn($id)=>preg_match('/^fs-[0-9]{3,6}$/D',$id)))),0,100);
  if(!$ids)respond(['items'=>[],'total'=>0,'nextCursor'=>null,'limit'=>$limit]);
  $marks=[];foreach($ids as $i=>$id){$marks[]=":id$i";$args[":id$i"]=$id;}$where[]='id IN ('.implode(',',$marks).')';
 }
 if(isset($_GET['slug'])){$where[]='slug=:slug';$args[':slug']=value($_GET['slug']);}
 $baseWhere=implode(' AND ',$where);$baseArgs=$args;
 $fingerprint=hash('sha256',json_encode([$baseWhere,$args,$sort]));
 $total=(int)rows($db,'SELECT count(*) n FROM products WHERE '.$baseWhere,$args)[0]['n'];
 if(!empty($_GET['cursor'])){
  $encoded=value($_GET['cursor'],1000);$cursor=json_decode(base64_decode(strtr($encoded,'-_','+/'),true)?:'',true);
  if(!is_array($cursor)||($cursor['f']??null)!==$fingerprint||!isset($cursor['k'],$cursor['id'])||!is_scalar($cursor['k'])||!is_string($cursor['id']))respond(['error'=>'La búsqueda cambió. Volvé a cargar los resultados.'],400);
  $where[]="($field $op :key OR ($field=:key AND id $op :after))";$args[':key']=$field==='precio'?(int)$cursor['k']:(string)$cursor['k'];$args[':after']=$cursor['id'];
 }
 $found=rows($db,'SELECT * FROM products WHERE '.implode(' AND ',$where)." ORDER BY $field $dir,id $dir LIMIT :limit",$args+[':limit'=>$limit]);
 $next=null;
 if(count($found)===$limit){
  $last=$found[array_key_last($found)];
  $more=rows($db,"SELECT 1 FROM products WHERE $baseWhere AND ($field $op :nextkey OR ($field=:nextkey AND id $op :nextid)) LIMIT 1",$baseArgs+[':nextkey'=>$last[$field],':nextid'=>$last['id']]);
  if($more)$next=rtrim(strtr(base64_encode(json_encode(['k'=>$last[$field],'id'=>$last['id'],'f'=>$fingerprint])),'+/','-_'),'=');
 }
 respond(['items'=>array_map(fn($r)=>json_decode($r['body'],true,512,JSON_THROW_ON_ERROR),$found),'total'=>$total,'nextCursor'=>$next,'limit'=>$limit,'filters'=>['cat'=>$cat,'q'=>$search,'color'=>$format,'orden'=>$sort,'max'=>$max]]);
}catch(Throwable $e){error_log('Fashion demo: '.$e->getMessage());respond(['error'=>'No pudimos cargar los productos. Probá de nuevo en un momento.'],503);}
