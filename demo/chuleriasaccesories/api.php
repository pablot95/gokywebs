<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function reply(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function norm(string $s): string { return strtr(mb_strtolower(trim($s)), ['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']); }
function value(mixed $s,int $max=100): string { return mb_substr(is_string($s)?trim($s):'',0,$max); }
function rows(PDO $db,string $sql,array $args=[]): array { $q=$db->prepare($sql); foreach($args as $k=>$v)$q->bindValue($k,$v,is_int($v)?PDO::PARAM_INT:PDO::PARAM_STR); $q->execute(); return $q->fetchAll(PDO::FETCH_ASSOC); }
$categories=[['id'=>'ceramica','nombre'=>'Cerámica'],['id'=>'velas','nombre'=>'Velas y aromas'],['id'=>'deco','nombre'=>'Deco y Navidad'],['id'=>'accesorios','nombre'=>'Accesorios'],['id'=>'peluches','nombre'=>'Peluches']];
try {
 if($_SERVER['REQUEST_METHOD']!=='GET')reply(['error'=>'Método no disponible.'],405);
 $db=new PDO('sqlite:'.__DIR__.'/catalog.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA query_only=ON');
 $action=value($_GET['action']??'products');
 if($action==='config') {
  foreach($categories as &$cat)$cat['count']=(int)rows($db,'SELECT count(*) n FROM products WHERE cat=:cat',[':cat'=>$cat['id']])[0]['n']; unset($cat);
  $lines=rows($db,'SELECT linea,count(*) n FROM products GROUP BY linea');
  reply(['categories'=>$categories,'lines'=>$lines,'total'=>array_sum(array_column($categories,'count')),'demo'=>true]);
 }
 if($action!=='products')reply(['error'=>'Consulta no disponible.'],404);
 $requested=filter_var($_GET['limit']??16,FILTER_VALIDATE_INT);
 $limit=max(1,min(100,$requested===false?16:$requested));
 $sort=value($_GET['orden']??''); if(!in_array($sort,['precio-asc','precio-desc','nombre'],true))$sort='destacados';
 $field=match($sort){'precio-asc','precio-desc'=>'final','nombre'=>'nombre',default=>'num'};
 $dir=$sort==='precio-desc'?'DESC':'ASC'; $op=$dir==='DESC'?'<':'>';
 $where=['1=1']; $args=[];
 foreach(['cat'=>array_column($categories,'id'),'linea'=>['casa','regalar']] as $fieldName=>$allowed){
  $values=array_values(array_intersect(explode(',',value($_GET[$fieldName]??'')), $allowed));
  if($values){$marks=[];foreach($values as $i=>$v){$marks[]=":{$fieldName}$i";$args[":{$fieldName}$i"]=$v;}$where[]=$fieldName.' IN ('.implode(',',$marks).')';}
 }
 $ranges=['hasta20'=>'final<20000','20a40'=>'(final>=20000 AND final<40000)','mas40'=>'final>=40000'];
 $priceParts=[];foreach(explode(',',value($_GET['precio']??'')) as $r)if(isset($ranges[$r]))$priceParts[]=$ranges[$r];
 if($priceParts)$where[]='('.implode(' OR ',$priceParts).')';
 $search=norm(value($_GET['q']??''));
 foreach(array_slice(preg_split('/\s+/u',$search,-1,PREG_SPLIT_NO_EMPTY),0,8) as $i=>$term){$where[]="search LIKE :q$i ESCAPE '\\'";$args[":q$i"]='%'.strtr($term,['\\'=>'\\\\','%'=>'\\%','_'=>'\\_']).'%';}
 if(isset($_GET['ids'])) {
  $ids=array_slice(array_values(array_unique(array_filter(explode(',',value($_GET['ids'],3000)),fn($id)=>preg_match('/^[a-z0-9-]{1,60}$/D',$id)))),0,100);
  if(!$ids)reply(['items'=>[],'total'=>0,'cursor'=>null,'limit'=>$limit]);
  $marks=[];foreach($ids as $i=>$id){$marks[]=":id$i";$args[":id$i"]=$id;}$where[]='id IN ('.implode(',',$marks).')';
 }
 if(isset($_GET['excluir'])){$where[]='id<>:exclude';$args[':exclude']=value($_GET['excluir']);}
 $baseWhere=implode(' AND ',$where);$baseArgs=$args;
 $fingerprint=hash('sha256',json_encode([$baseWhere,$args,$sort]));
 $total=(int)rows($db,'SELECT count(*) n FROM products WHERE '.$baseWhere,$args)[0]['n'];
 if(!empty($_GET['cursor'])) {
  $cursor=json_decode(base64_decode(strtr(value($_GET['cursor'],1000),'-_','+/'),true)?:'',true);
  if(!is_array($cursor)||($cursor['f']??null)!==$fingerprint||!isset($cursor['k'],$cursor['id'])||!is_scalar($cursor['k'])||!is_string($cursor['id']))reply(['error'=>'La búsqueda cambió. Volvé a cargar los resultados.'],400);
  $where[]="($field $op :key OR ($field=:key AND id $op :after))";$args[':key']=$field==='nombre'?(string)$cursor['k']:(int)$cursor['k'];$args[':after']=$cursor['id'];
 }
 $found=rows($db,'SELECT body,id,'.$field.' AS sortkey FROM products WHERE '.implode(' AND ',$where)." ORDER BY $field $dir,id $dir LIMIT :limit",$args+[':limit'=>$limit]);
 $next=null;
 if(count($found)===$limit) {
  $last=$found[array_key_last($found)];
  $more=rows($db,"SELECT 1 FROM products WHERE $baseWhere AND ($field $op :nextkey OR ($field=:nextkey AND id $op :nextid)) LIMIT 1",$baseArgs+[':nextkey'=>$last['sortkey'],':nextid'=>$last['id']]);
  if($more)$next=rtrim(strtr(base64_encode(json_encode(['k'=>$last['sortkey'],'id'=>$last['id'],'f'=>$fingerprint])),'+/','-_'),'=');
 }
 reply(['items'=>array_map(fn($r)=>json_decode($r['body'],true,512,JSON_THROW_ON_ERROR),$found),'total'=>$total,'cursor'=>$next,'limit'=>$limit]);
} catch(Throwable $e) { error_log('Chulerías Accesories demo: '.$e->getMessage()); reply(['error'=>'No pudimos cargar los productos. Probá de nuevo en un momento.'],503); }
