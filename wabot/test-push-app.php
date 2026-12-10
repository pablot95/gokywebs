<?php
/**
 * La app de Android del panel (4-dic-2026, push.php).
 *
 * Pablo: «tener wabot en el celular y ver las notificaciones como si fueran
 * WhatsApp». La app se anota por el mismo `push_token` del panel, con su marca
 * en el User-Agent; a ella le llegan solo los chats que esperan respuesta, como
 * mensaje «data» de prioridad alta que la app arma a su manera.
 */
require_once __DIR__ . '/test-lib.php';
require_once __DIR__ . '/push.php';

$uaApp = 'Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 GokywebsWabotApp/1.0';
$uaPc  = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36';

echo "Qué dispositivo es\n";
// El User-Agent se guarda cortado a 120 caracteres: la marca va al final, así que se mira antes de cortar.
caso('el UA de la app es largo: la marca queda después del corte de 120', strlen($uaApp) > 120);
$respaldo = is_file(WABOT_PUSH_TOKENS) ? file_get_contents(WABOT_PUSH_TOKENS) : null;
try {
    @unlink(WABOT_PUSH_TOKENS);
    wabot_push_token_guardar('tok-app', $uaApp);
    wabot_push_token_guardar('tok-pc', $uaPc);
    $t = wabot_push_tokens();
    caso('el token de la app queda como app', ($t['tok-app']['tipo'] ?? '') === 'app' && wabot_push_token_es_app($t['tok-app']));
    caso('el de la PC queda como web', ($t['tok-pc']['tipo'] ?? '') === 'web' && !wabot_push_token_es_app($t['tok-pc']));
    caso('uno viejo sin tipo cuenta como web', !wabot_push_token_es_app(['ts' => 1, 'agente' => $uaPc]));
} finally {
    if ($respaldo === null) @unlink(WABOT_PUSH_TOKENS); else file_put_contents(WABOT_PUSH_TOKENS, $respaldo);
}

echo "El mensaje para la app\n";
$m = wabot_push_mensaje_app('tok-app', 'Daniel · Respiro', "Hola\nTenés talles XL?", ['tipo' => 'mensaje', 'tel' => 'ig123', 'link' => 'https://www.gokywebs.com/wabot/admin.php?ver=ig123']);
caso('va sin bloque notification (la arma la app, aunque esté cerrada)', !isset($m['message']['notification']) && !isset($m['message']['webpush']));
caso('con prioridad alta de Android', ($m['message']['android']['priority'] ?? '') === 'HIGH');
caso('título y mensajes viajan en data', ($m['message']['data']['titulo'] ?? '') === 'Daniel · Respiro' && ($m['message']['data']['cuerpo'] ?? '') === "Hola\nTenés talles XL?");
caso('el chat y el link también', ($m['message']['data']['tel'] ?? '') === 'ig123' && strpos($m['message']['data']['link'] ?? '', 'ver=ig123') !== false);
caso('todo en data es string (FCM rechaza el resto)', count(array_filter($m['message']['data'], 'is_string')) === count($m['message']['data']));

echo "Leído en el panel = se borra en el celular (5-dic)
";
$l = wabot_push_mensaje_app('tok-app', '', '', ['tipo' => 'leido', 'tel' => '5491100000000']);
caso('«leído» va sin notification (no se ve nada)', !isset($l['message']['notification']) && ($l['message']['data']['tipo'] ?? '') === 'leido');
caso('«leído» con prioridad normal (no despierta al celular)', ($l['message']['android']['priority'] ?? '') === 'NORMAL');
caso('«leído» lleva el chat a borrar', ($l['message']['data']['tel'] ?? '') === '5491100000000');
caso('«leído» de un chat pisa al anterior del mismo chat', strpos($l['message']['android']['collapse_key'] ?? '', 'leido-') === 0);
caso('el panel lo manda al abrir, «Ya le contesté» y archivar', substr_count(file_get_contents(__DIR__ . '/admin.php'), 'wabot_push_leido_app(') === 3);

echo "Qué le llega a la app\n";
caso('los avisos a los navegadores siguen apagados', WABOT_PUSH_ACTIVO === false);
caso('los chats sin responder van a la app', WABOT_PUSH_APP_MENSAJES === true);
caso('el aviso por chat sale marcado como mensaje', strpos(str_replace("\r\n", "\n", file_get_contents(__DIR__ . '/push.php')), "'tipo' => 'mensaje',\n        'tel'  => \$clave") !== false);

todo_ok();
