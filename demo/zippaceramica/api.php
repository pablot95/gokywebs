<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function respond(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function norm(string $s): string { return strtr(mb_strtolower(trim($s)),['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']); }
function value(mixed $s,int $max=100):string{return mb_substr(is_string($s)?trim($s):'',0,$max);}
function rows(PDO $db,string $sql,array $args=[]):array{$q=$db->prepare($sql);foreach($args as $k=>$v)$q->bindValue($k,$v,is_int($v)?PDO::PARAM_INT:PDO::PARAM_STR);$q->execute();return $q->fetchAll(PDO::FETCH_ASSOC);}
$categories=[['id'=>'tazas','nombre'=>'Tazas y tazones'],['id'=>'cuencos','nombre'=>'Cuencos de té'],['id'=>'bols','nombre'=>'Bols / Ensaladeras'],['id'=>'picada','nombre'=>'Para compartir']];
try {
 if($_SERVER['REQUEST_METHOD']!=='GET')respond(['error'=>'Método no disponible.'],405);
 $db=new PDO('sqlite:'.__DIR__.'/catalog.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA query_only=ON');
 $action=value($_GET['action']??'products');
 if($action==='config'){
  foreach($categories as &$cat)$cat['count']=(int)rows($db,'SELECT count(*) n FROM products WHERE categoria=:cat',[':cat'=>$cat['id']])[0]['n'];unset($cat);
  respond(['categories'=>$categories,'demo'=>true]);
 }
 if($action!=='products')respond(['error'=>'Consulta no disponible.'],404);
 $view=value($_GET['view']??'catalogo');
 $ceiling=match($view){'home'=>6,'admin'=>100,default=>16};
 $requested=filter_var($_GET['limit']??$ceiling,FILTER_VALIDATE_INT);
 $limit=max(1,min(100,$ceiling,$requested===false?$ceiling:$requested));
 $cat=value($_GET['cat']??'');if(!in_array($cat,array_column($categories,'id'),true))$cat='';
 $search=norm(value($_GET['q']??''));
 $sort=value($_GET['orden']??'');if(!in_array($sort,['precio-asc','precio-desc','nombre'],true))$sort='destacados';
 $field=match($sort){'precio-asc','precio-desc'=>'precio_orden','nombre'=>'nombre',default=>'id'};
 $dir=$sort==='precio-desc'?'DESC':'ASC';$op=$dir==='DESC'?'<':'>';
 $where=['1=1'];$args=[];
 if($cat!==''){$where[]='categoria=:cat';$args[':cat']=$cat;}
 $max=(int)value($_GET['max']??'');if(!in_array($max,[0,12000,20000,50000],true))$max=0;
 if($max>0){$where[]='precio IS NOT NULL AND precio<=:max';$args[':max']=$max;}
 foreach(array_slice(preg_split('/\s+/u',$search,-1,PREG_SPLIT_NO_EMPTY),0,8)as $i=>$term){$where[]="search LIKE :q$i ESCAPE '\\'";$args[":q$i"]='%'.strtr($term,['\\'=>'\\\\','%'=>'\\%','_'=>'\\_']).'%';}
 if($view==='home')$where[]='featured=1';
 if(isset($_GET['id'])){$where[]='id=:id';$args[':id']=value($_GET['id']);}
 if(isset($_GET['slug'])){$where[]='slug=:slug';$args[':slug']=value($_GET['slug']);}
 $baseWhere=implode(' AND ',$where);$baseArgs=$args;
 $fingerprint=hash('sha256',json_encode([$baseWhere,$args,$sort,$view]));
 $total=(int)rows($db,'SELECT count(*) n FROM products WHERE '.$baseWhere,$args)[0]['n'];
 if(!empty($_GET['cursor'])){
  $cursor=json_decode(base64_decode(strtr(value($_GET['cursor'],1000),'-_','+/'),true)?:'',true);
  if(!is_array($cursor)||($cursor['f']??null)!==$fingerprint||!isset($cursor['k'],$cursor['id'])||!is_scalar($cursor['k'])||!is_string($cursor['id']))respond(['error'=>'La búsqueda cambió. Volvé a cargar los resultados.'],400);
  $where[]="($field $op :key OR ($field=:key AND id $op :after))";$args[':key']=$field==='precio_orden'?(int)$cursor['k']:(string)$cursor['k'];$args[':after']=$cursor['id'];
 }
 $found=rows($db,'SELECT body,id,'.$field.' AS sortkey FROM products WHERE '.implode(' AND ',$where)." ORDER BY $field $dir,id $dir LIMIT :limit",$args+[':limit'=>$limit]);
 $next=null;
 if(count($found)===$limit){
  $last=$found[array_key_last($found)];
  $more=rows($db,"SELECT 1 FROM products WHERE $baseWhere AND ($field $op :nextkey OR ($field=:nextkey AND id $op :nextid)) LIMIT 1",$baseArgs+[':nextkey'=>$last['sortkey'],':nextid'=>$last['id']]);
  if($more)$next=rtrim(strtr(base64_encode(json_encode(['k'=>$last['sortkey'],'id'=>$last['id'],'f'=>$fingerprint])),'+/','-_'),'=');
 }
 respond(['items'=>array_map(fn($r)=>json_decode($r['body'],true,512,JSON_THROW_ON_ERROR),$found),'total'=>$total,'nextCursor'=>$next,'limit'=>$limit,'filters'=>['cat'=>$cat,'q'=>$search,'orden'=>$sort,'max'=>$max]]);
}catch(Throwable $e){error_log('Zippa demo: '.$e->getMessage());respond(['error'=>'No pudimos cargar las piezas. Probá de nuevo en un momento.'],503);}
