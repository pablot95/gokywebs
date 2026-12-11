<?php
/**
 * wabot/turno.php — quién tiene la palabra en un chat (10-dic-2026).
 *
 * Pablo, 10-dic: «si yo empiezo a escribir, que el bot no conteste, pero yo tendría que poder ver
 * si el bot está por contestar». Acá viven las marcas que el turno del bot (webhook.php) mira antes
 * de pensar y antes de cada mensaje, y lo que el panel muestra de ese turno:
 *
 *   - Pablo escribiendo en el panel: un latido que vence solo un minuto después de la última tecla.
 *     Solo POSTERGA (Pablo, 10-dic: «si no mando nada, que después siga contestando el bot»): lo del
 *     cliente queda en espera y, vencido el latido sin que Pablo haya mandado nada, lo contesta el bot.
 *   - «Frenar»: el botón del panel corta el turno en marcha (o el próximo, si llega enseguida).
 *   - Pablo contestó desde el celular o desde Instagram: el eco espera el candado de la charla
 *     para anotarse, así que avisa antes, sin esperar.
 *   - Un audio, una foto o un archivo que todavía se está bajando y leyendo: el turno lo espera
 *     y contesta todo en el orden en que llegó, en vez de contestar primero el texto de después.
 *   - El estado del turno (esperando, pensando, enviando), para verlo antes de que salga.
 *
 * Son archivos chiquitos en data/turno/ y no toman el candado de la charla: se escriben y se leen
 * mientras el turno lo tiene. La fecha de modificación del archivo es el latido.
 */

const WABOT_PABLO_ESCRIBIENDO_SEG = 60;   // el latido vence solo un minuto después de la última tecla
const WABOT_PABLO_FRENAR_SEG      = 180;  // «Frenar» vale para el turno en marcha o el que arranque en 3 minutos
const WABOT_PABLO_ECO_SEG         = 120;  // un eco que espera el candado (el webhook lo espera hasta 60 s)
const WABOT_TURNO_VIGENTE_SEG     = 240;  // un estado más viejo es de un proceso que murió
const WABOT_MEDIA_PENDIENTE_SEG   = 150;  // una lectura de audio o foto más vieja se da por perdida
const WABOT_MEDIA_ESPERA_MAX      = 90;   // lo más que un turno espera un audio que llegó antes
const WABOT_PABLO_SOLTAR_SEG      = 10;   // si borró todo, el latido vence a los 10 s (por si vuelve a escribir)
const WABOT_POSTERGADO_MAX_SEG    = 21600; // lo postergado que nadie retomó en 6 horas queda para Pablo

function wabot_turno_dir() {
    $d = WABOT_DATA . '/turno';
    if (!is_dir($d)) {
        wabot_ensure_dirs();   // también deja el .htaccess de data/
        @mkdir($d, 0755, true);
    }
    return $d;
}

/** Ruta base de las marcas de un chat: data/turno/<clave>. */
function wabot_turno_base($clave) {
    return wabot_turno_dir() . '/' . preg_replace('/[^0-9A-Za-z]/', '', (string)$clave);
}

/** ¿El archivo existe y se tocó hace menos de $seg segundos? */
function wabot_turno_fresco($ruta, $seg, $ahora = null) {
    clearstatcache(true, $ruta);
    $m = @filemtime($ruta);
    return $m !== false && ($ahora ?? time()) - (int)$m < $seg;
}

/**
 * Una marca que se borra sola al salir de la función que la tomó, aunque haya una excepción
 * en el medio (la lectura de un audio o el eco que espera el candado).
 */
final class WabotMarcaTemporal {
    private $ruta;
    public function __construct($ruta) { $this->ruta = (string)$ruta; }
    public function soltar() {
        if ($this->ruta !== '') { @unlink($this->ruta); $this->ruta = ''; }
    }
    public function __destruct() { $this->soltar(); }
}

/* ───────────────────────── Pablo ───────────────────────── */

/**
 * El latido del panel mientras Pablo escribe en el chat. Con $sigue = false (borró todo, o ya mandó)
 * vence a los 10 s y no al minuto: si era para escribir de nuevo, el bot no se le adelanta (10-dic).
 */
function wabot_pablo_escribiendo($clave, $sigue = true, $ahora = null) {
    $ruta = wabot_turno_base($clave) . '.escribiendo';
    $ahora = $ahora ?? time();
    if (!$sigue) {
        clearstatcache(true, $ruta);
        $m = @filemtime($ruta);
        $vence = $ahora - (WABOT_PABLO_ESCRIBIENDO_SEG - WABOT_PABLO_SOLTAR_SEG);
        if ($m !== false && $m > $vence) @touch($ruta, $vence);
        return false;
    }
    return @touch($ruta, $ahora);
}

/** «Frenar» del panel: el turno en marcha no manda nada más y lo del cliente queda para Pablo. */
function wabot_pablo_frenar($clave, $ahora = null) {
    return @touch(wabot_turno_base($clave) . '.frenar', $ahora ?? time());
}

function wabot_pablo_frenar_soltar($clave) {
    @unlink(wabot_turno_base($clave) . '.frenar');
}

/** El eco de un mensaje de Pablo que todavía no se anotó (espera el candado). Devuelve la ruta para soltarla. */
function wabot_pablo_eco_marcar($clave, $texto, $id = '', $ahora = null) {
    $ruta = wabot_turno_base($clave) . '.eco-' . substr(md5(((string)$id !== '' ? (string)$id : (string)$texto) . '|' . microtime(true)), 0, 12);
    if (@file_put_contents($ruta, mb_substr((string)$texto, 0, 2000)) === false) return '';
    if ($ahora !== null) @touch($ruta, $ahora);
    return $ruta;
}

/**
 * ¿El texto del eco es algo que el bot acaba de mandar en esta charla? Instagram manda el eco de
 * cada mensaje del bot, y uno largo llega partido (wabot_ig_partes): un pedazo también es propio.
 */
function wabot_turno_eco_del_bot($conv, $texto) {
    if (!is_array($conv)) return false;
    if (wabot_eco_es_propio($conv, $texto)) return true;
    $t = trim(preg_replace('/\s+/u', ' ', wabot_links_https((string)$texto)));
    if (mb_strlen($t) < 20) return false;
    $desde = time() - 900;
    foreach (array_reverse((array)($conv['transcript'] ?? [])) as $f) {
        if ((int)($f['ts'] ?? 0) < $desde) break;
        if (($f['q'] ?? '') !== 'bot') continue;
        if (mb_strpos(trim(preg_replace('/\s+/u', ' ', wabot_links_https((string)($f['t'] ?? '')))), $t) !== false) return true;
    }
    return false;
}

/**
 * Lo que frena al bot en este chat ahora mismo: 'frenado' (tocó «Frenar»), 'eco' (contestó desde
 * el celular o Instagram), 'escribiendo' (está escribiendo en el panel) o '' (nada). Con la charla
 * del turno, un eco que repite lo que el bot acaba de mandar no cuenta.
 */
function wabot_pablo_ocupa($clave, $conv = null, $ahora = null) {
    $ahora = $ahora ?? time();
    $base = wabot_turno_base($clave);
    if (wabot_turno_fresco($base . '.frenar', WABOT_PABLO_FRENAR_SEG, $ahora)) return 'frenado';
    foreach (glob($base . '.eco-*') ?: [] as $ruta) {
        if (!wabot_turno_fresco($ruta, WABOT_PABLO_ECO_SEG, $ahora)) continue;
        if (wabot_turno_eco_del_bot($conv, (string)@file_get_contents($ruta))) continue;
        return 'eco';
    }
    if (wabot_turno_fresco($base . '.escribiendo', WABOT_PABLO_ESCRIBIENDO_SEG, $ahora)) return 'escribiendo';
    return '';
}

/**
 * El turno cede: no manda nada (más). Lo del cliente queda para Pablo, como cuando el bot le pasa
 * la charla, salvo que ya le haya contestado él (eco: el eco mismo le da el control). «Frenar»
 * vale una vez: se suelta acá.
 */
function wabot_turno_ceder(&$conv, $clave, $motivo) {
    if ($motivo !== 'eco' && empty($conv['control_manual'])) $conv['handoff_pendiente'] = true;
    if ($motivo === 'frenado') wabot_pablo_frenar_soltar($clave);
}

/* ─────────────── Audios y fotos que todavía se están leyendo ─────────────── */

/** Un adjunto de este chat que se está bajando y leyendo. Devuelve la ruta de la marca. */
function wabot_media_pendiente_marcar($clave, $id = '', $ahora = null) {
    $ruta = wabot_turno_base($clave) . '.media-' . substr(md5((string)$id . '|' . microtime(true) . '|' . mt_rand()), 0, 12);
    if (@file_put_contents($ruta, (string)($ahora ?? time())) === false) return '';
    if ($ahora !== null) @touch($ruta, $ahora);
    return $ruta;
}

function wabot_media_pendiente_soltar($ruta) {
    if ((string)$ruta !== '') @unlink($ruta);
}

/** Cuántos adjuntos de este chat se están leyendo ahora. */
function wabot_media_pendientes($clave, $ahora = null) {
    $n = 0;
    foreach (glob(wabot_turno_base($clave) . '.media-*') ?: [] as $r) {
        if (wabot_turno_fresco($r, WABOT_MEDIA_PENDIENTE_SEG, $ahora)) $n++;
    }
    return $n;
}

/**
 * Espera (hasta $tope segundos) a que terminen de leerse los adjuntos de este chat. $cortar,
 * si devuelve true, deja de esperar (Pablo empezó a escribir). Devuelve los segundos esperados.
 */
function wabot_media_pendiente_esperar($clave, $tope = WABOT_MEDIA_ESPERA_MAX, $cortar = null, $pasoUs = 300000) {
    $t0 = microtime(true);
    while (wabot_media_pendientes($clave) > 0 && microtime(true) - $t0 < $tope) {
        if ($cortar && $cortar()) break;
        usleep($pasoUs);
    }
    return microtime(true) - $t0;
}

/**
 * La tanda en el orden en que llegó cada mensaje (10-dic). El webhook encola el audio recién
 * cuando terminó de transcribirlo, así que el texto que el cliente mandó después podía quedar
 * antes en la cola. `ll` es la hora de llegada (wabot_cola_encolar); a igual hora, el orden de la cola.
 * Solo se reordenan entre sí las filas que la traen: una sin `ll` (encolada por otro camino) queda
 * en su lugar. Su `ts` va en segundos enteros y, mezclado con `ll`, daba vuelta mensajes del mismo
 * segundo (test-ia, «Quiero vender ropa» + «pero únicamente mayorista»).
 */
function wabot_cola_ordenar(array $tanda) {
    $tanda = array_values($tanda);
    $conHora = [];
    foreach ($tanda as $i => $fila) if (isset($fila['ll']) && is_numeric($fila['ll'])) $conHora[] = $i;
    if (count($conHora) < 2) return $tanda;
    $ordenadas = $conHora;
    usort($ordenadas, function ($a, $b) use ($tanda) { return [(float)$tanda[$a]['ll'], $a] <=> [(float)$tanda[$b]['ll'], $b]; });
    $out = $tanda;
    foreach ($conHora as $k => $lugar) $out[$lugar] = $tanda[$ordenadas[$k]];
    return $out;
}

/** Cuántos mensajes del cliente esperan en la cola de este chat (una cola de hace más de 4 minutos es de un turno que murió). */
function wabot_cola_cuantos($clave, $ahora = null) {
    $p = wabot_cola_path($clave);
    clearstatcache(true, $p);
    if (!is_file($p) || (int)@filesize($p) <= 0 || !wabot_turno_fresco($p, WABOT_TURNO_VIGENTE_SEG, $ahora)) return 0;
    return count(array_filter(explode("\n", (string)@file_get_contents($p)), function ($l) { return trim($l) !== ''; }));
}

/* ─────────────── Lo que el bot posterga mientras Pablo escribe (10-dic) ─────────────── */

function wabot_turno_postergado_ruta($clave) {
    return wabot_turno_base($clave) . '.postergado';
}

/**
 * Pablo está escribiendo: lo del cliente ya quedó en la charla (lo ve en el panel) y queda en espera
 * para el bot, que lo contesta si Pablo no manda nada. Se suma a lo que ya estaba en espera.
 */
function wabot_turno_postergar(&$conv, $clave, array $usables, $deMedia = false, $id = '') {
    $p = is_array($conv['bot_postergado'] ?? null) ? $conv['bot_postergado'] : ['desde' => time(), 'usables' => [], 'media' => false, 'id' => ''];
    foreach ($usables as $u) $p['usables'][] = (string)$u;
    $p['media'] = !empty($p['media']) || $deMedia;
    if ((string)$id !== '') $p['id'] = (string)$id;
    $p['ts'] = time();
    $conv['bot_postergado'] = $p;
    @file_put_contents(wabot_turno_postergado_ruta($clave), (string)$p['desde']);
}

/** Lo que estaba en espera, para sumarlo al turno que arranca (o null). Sale de la charla y se borra la marca. */
function wabot_turno_postergado_tomar(&$conv, $clave) {
    $p = $conv['bot_postergado'] ?? null;
    wabot_turno_postergado_quitar($conv, $clave);
    return is_array($p) ? $p : null;
}

function wabot_turno_postergado_quitar(&$conv, $clave) {
    unset($conv['bot_postergado']);
    @unlink(wabot_turno_postergado_ruta($clave));
}

/** El bot atiende este chat ahora (la misma cuenta que el turno del webhook). */
function wabot_turno_bot_activo($conv, $cfg) {
    return !empty($cfg['activo']) && empty($conv['bot_off']) && empty($conv['control_manual']) && time() >= (int)($conv['pausado_hasta'] ?? 0);
}

/**
 * Vencido el latido sin que Pablo haya mandado nada, el bot contesta lo que quedó en espera como un
 * turno más (la bienvenida incluida). Lo llaman el panel apenas vence (acción bot_retomar) y el cron
 * cada 5 minutos (wabot_cola_barrer → wabot_turno_postergados_correr). Con el candado de la charla y
 * la espera vuelta a mirar adentro, no sale dos veces. Si el cliente escribió mientras tanto, lo
 * suma; si escribe mientras el bot contesta, se piensa de nuevo con todo (como el webhook).
 *
 * Devuelve: 'nada', 'ocupado' (un turno en marcha o un audio leyéndose: lo suma el webhook), 'sigue'
 * (Pablo sigue escribiendo), 'cede' («Frenar» o el eco: queda para Pablo), 'sin_bot' (contestó
 * Pablo o el bot está apagado), 'vencido', 'sin_texto', 'enviado', 'de_nuevo' (Pablo volvió a
 * escribir: vuelve a quedar en espera) o 'cortado'.
 */
function wabot_turno_retomar($clave, $cfg = null) {
    if (!function_exists('wabot_responder')) require_once __DIR__ . '/redactor.php';
    $cfg = is_array($cfg) ? $cfg : wabot_config_load();
    // Un audio o una foto del cliente todavía leyéndose: su webhook arma el turno con todo, en orden.
    if (wabot_media_pendientes($clave)) return 'ocupado';
    $res = 'nada';
    for ($vuelta = 0; $vuelta < 3; $vuelta++) {
        $lock = wabot_lock_tomar($clave);
        if (!$lock) return $vuelta ? $res : 'ocupado';
        try {
            $res = wabot_turno_retomar_con_candado($clave, $cfg, $vuelta > 0);
        } finally {
            wabot_turno_estado_quitar($clave);
            wabot_lock_soltar($lock);
        }
        // Lo que el cliente mandó justo al soltar el candado (su webhook no lo tuvo y se fue): otra vuelta.
        if (!wabot_cola_tiene($clave)) break;
    }
    return $res;
}

/** El turno de wabot_turno_retomar(), con el candado tomado. $soloCola: vuelta por lo que quedó en la cola. */
function wabot_turno_retomar_con_candado($clave, $cfg, $soloCola = false) {
    $conv = wabot_conv_load($clave);
    $p = is_array($conv['bot_postergado'] ?? null) ? $conv['bot_postergado'] : null;
    if (!$p && !($soloCola && wabot_cola_tiene($clave))) { @unlink(wabot_turno_postergado_ruta($clave)); return 'nada'; }
    $pablo = wabot_pablo_ocupa($clave, $conv);
    if ($pablo === 'escribiendo' && !$soloCola) return 'sigue';
    if ($p) wabot_turno_postergado_tomar($conv, $clave);
    $p = $p ?: ['desde' => time(), 'usables' => [], 'media' => false, 'id' => ''];
    $usables = array_values(array_map('strval', (array)($p['usables'] ?? [])));
    $deMedia = !empty($p['media']);
    $id = (string)($p['id'] ?? '');
    $activo = wabot_turno_bot_activo($conv, $cfg);
    $repensadas = 0;   // con un cliente que no para de escribir, a la tercera sale igual

    do {
        // Lo que el cliente escribió mientras tanto y quedó en la cola (su webhook no tuvo el candado).
        foreach (wabot_cola_ordenar(wabot_cola_drenar($clave)) as $item) {
            wabot_conv_transcript($conv, 'cliente', $item['t'], $item['media'] ?? null,
                                  ['id' => $item['id'] ?? '', 'cita' => $item['cita'] ?? '', 'anuncio' => $item['anuncio'] ?? null]);
            wabot_imagenes_contar($conv, $item['media'] ?? null);
            if (trim((string)($item['u'] ?? '')) !== '') $usables[] = (string)$item['u'];
            if (!empty($item['media'])) $deMedia = true;
            if ((string)($item['id'] ?? '') !== '') $id = (string)$item['id'];
            $conv['ultimo_cliente_ts'] = time();
        }
        if ($pablo === 'escribiendo') {   // solo en la vuelta por la cola: lo nuevo también espera
            wabot_turno_postergar($conv, $clave, $usables, $deMedia, $id);
            wabot_conv_save($conv);
            return 'de_nuevo';
        }
        if ($pablo !== '') {
            wabot_turno_ceder($conv, $clave, $pablo);
            wabot_conv_save($conv);
            wabot_log('bot_cede', ['tel' => $clave, 'motivo' => $pablo, 'enviados' => 0, 'postergado' => 1]);
            return 'cede';
        }
        if (!$activo) { wabot_conv_save($conv); return 'sin_bot'; }
        if (time() - (int)($p['desde'] ?? 0) > WABOT_POSTERGADO_MAX_SEG) {
            $conv['handoff_pendiente'] = true;
            wabot_conv_save($conv);
            return 'vencido';
        }
        $entrada = implode("\n", $usables);
        if (trim($entrada) === '' && !wabot_solo_bienvenida($cfg)) {
            // Un archivo que no se pudo leer: lo ve Pablo en el panel.
            $conv['handoff_pendiente'] = true;
            wabot_conv_save($conv);
            return 'sin_texto';
        }
        if ($deMedia) $conv['_texto_de_media'] = true;
        $convAntes = $conv;
        unset($convAntes['_texto_de_media']);
        $GLOBALS['WABOT_IA_CLAVE'] = $clave;
        wabot_turno_estado_poner($clave, 'pensando');
        $respuestas = array_values((array)wabot_salida_preparar(wabot_responder($entrada, $conv, $cfg), $conv, $cfg));
        unset($conv['_texto_de_media'], $conv['_ia_recalculable'], $GLOBALS['WABOT_IA_SOMBRA_PENDIENTE']);

        $enviados = []; $faltaron = []; $corte = ''; $fallo = false;
        foreach ($respuestas as $i => $mensaje) {
            $crudo = (string)$mensaje;
            $mensaje = wabot_personalizar($mensaje, $conv);
            if ($corte === '' && !$fallo) {
                if ($id !== '') wabot_escribiendo($conv, $id);
                $tipeo = (float)wabot_demora_tipeo($mensaje, $cfg);
                wabot_turno_estado_poner($clave, 'enviando', ['proximo' => wabot_respuesta_texto_transcript((string)$mensaje),
                    'n' => $i + 1, 'de' => count($respuestas), 'sale_ts' => time() + (int)ceil(max(0, $tipeo))]);
                if ($tipeo > 0) usleep((int)($tipeo * 1000000));
                $corte = wabot_pablo_ocupa($clave, $conv);
                if ($corte === '' && $repensadas < 3 && wabot_cola_tiene($clave)) $corte = 'cola';
            }
            if ($corte !== '' || $fallo) { $faltaron[] = $crudo; continue; }
            if (wabot_respuesta_enviar($conv, $mensaje)) $enviados[] = $mensaje;
            else { $fallo = true; $faltaron[] = $crudo; }
        }

        if (!$enviados && !$fallo && $corte === 'escribiendo') {
            // Nada salió y Pablo volvió a escribir: todo vuelve a quedar en espera, como si el bot no hubiera pensado.
            $conv = $convAntes;
            wabot_turno_postergar($conv, $clave, $usables, $deMedia, $id);
            wabot_conv_save($conv);
            wabot_log('bot_posterga', ['tel' => $clave, 'retomado' => 1]);
            return 'de_nuevo';
        }
        if (!$enviados && !$fallo && $corte === 'cola') {
            // El cliente siguió escribiendo antes de que saliera nada: se piensa de nuevo con todo.
            $conv = $convAntes;
            $repensadas++;
            continue;
        }
        if ($faltaron && function_exists('wabot_comercial_deshacer_no_enviados')) {
            wabot_comercial_deshacer_no_enviados($conv, $convAntes, $enviados, $faltaron, $cfg, $fallo ? 'fallo' : 'descartado');
        }
        if ($corte === 'frenado' || $corte === 'eco') wabot_turno_ceder($conv, $clave, $corte);
        wabot_conv_save($conv);
        wabot_log('bot_retoma', ['tel' => $clave, 'enviados' => count($enviados), 'faltaron' => count($faltaron), 'corte' => $corte,
                                 'in' => mb_substr($entrada, 0, 200)]);
        if ($corte !== 'cola') return $faltaron ? 'cortado' : 'enviado';
        // Salió una parte y el cliente siguió escribiendo: se contesta lo nuevo.
        $usables = []; $deMedia = false; $repensadas++;
        $pablo = wabot_pablo_ocupa($clave, $conv);
        $activo = wabot_turno_bot_activo($conv, $cfg);
    } while (true);
}

/**
 * Del cron (cada 5 minutos, en wabot_cola_barrer): los chats con algo en espera cuyo latido ya
 * venció. Así lo postergado no queda colgado aunque nadie tenga el panel abierto.
 */
function wabot_turno_postergados_correr($cfg = null, $ahora = null) {
    $ahora = $ahora ?? time();
    $res = ['revisados' => 0, 'retomados' => 0];
    foreach (glob(wabot_turno_dir() . '/*.postergado') ?: [] as $ruta) {
        $clave = basename($ruta, '.postergado');
        if (wabot_turno_fresco(wabot_turno_base($clave) . '.escribiendo', WABOT_PABLO_ESCRIBIENDO_SEG, $ahora)) continue;
        $res['revisados']++;
        try {
            $r = wabot_turno_retomar($clave, $cfg);
            if (in_array($r, ['enviado', 'cortado'], true)) $res['retomados']++;
            $res['detalle'][$clave] = $r;
        } catch (Throwable $err) {
            wabot_log('error', ['donde' => 'turno_retomar', 'tel' => $clave, 'msg' => mb_substr($err->getMessage(), 0, 200)]);
        }
    }
    return $res;
}

/* ─────────────── El turno del bot, a la vista del panel ─────────────── */

/**
 * El turno del bot en este chat va por $estado: 'esperando' (la demora por si el cliente sigue
 * escribiendo), 'transcribiendo' (espera un audio o una foto que llegó antes), 'pensando' o
 * 'enviando' (con el próximo mensaje y cuándo sale). Lo escribe solo el que tiene el candado.
 */
function wabot_turno_estado_poner($clave, $estado, array $extra = []) {
    $d = ['estado' => (string)$estado, 'desde' => time(), 'pid' => (int)getmypid()] + $extra;
    if (isset($d['proximo'])) $d['proximo'] = mb_substr((string)$d['proximo'], 0, 220);
    return wabot_json_guardar_atomico(wabot_turno_base($clave) . '.estado.json', $d);
}

function wabot_turno_estado_quitar($clave) {
    @unlink(wabot_turno_base($clave) . '.estado.json');
}

/**
 * Lo que el panel muestra del turno de este chat, o null si no hay nada que mostrar:
 *   estado  'esperando' | 'transcribiendo' | 'pensando' | 'enviando' | 'cola' | 'postergado' (en espera
 *           mientras Pablo escribe; 10-dic) | '' (solo Pablo escribiendo)
 *   bot     si el bot atiende este chat (si no, solo se muestra el audio que se está leyendo)
 *   pablo   lo que lo frena ('escribiendo', 'frenado', 'eco' o '')
 *   cola    mensajes del cliente en espera; media: adjuntos que se están leyendo
 *   proximo, n, de, sale_ts  el mensaje que va a salir (enviando) y cuándo; desde: desde cuándo
 *   ahora   la hora del servidor, para que el panel cuente los segundos sin depender de su reloj
 */
function wabot_turno_panel($clave, $cfg = null, $ahora = null) {
    $ahora = $ahora ?? time();
    $base = wabot_turno_base($clave);
    $est = null;
    if (wabot_turno_fresco($base . '.estado.json', WABOT_TURNO_VIGENTE_SEG, $ahora)) {
        $j = json_decode((string)@file_get_contents($base . '.estado.json'), true);
        if (is_array($j) && !empty($j['estado'])) $est = $j;
    }
    $media = wabot_media_pendientes($clave, $ahora);
    $cola = wabot_cola_cuantos($clave, $ahora);
    $pablo = wabot_pablo_ocupa($clave, null, $ahora);
    $postergado = wabot_turno_fresco(wabot_turno_postergado_ruta($clave), WABOT_POSTERGADO_MAX_SEG, $ahora);
    if (!$est && !$media && !$cola && !$postergado && $pablo === '') return null;

    $bot = function_exists('wabot_conv_sin_bot') ? !wabot_conv_sin_bot($clave, is_array($cfg) ? $cfg : wabot_config_load()) : true;
    $estado = $est ? (string)$est['estado'] : ($media ? 'transcribiendo' : ($cola && $bot ? 'cola' : ($postergado && $bot ? 'postergado' : '')));
    // En un chat que lleva Pablo no hay turno que mostrar: solo el audio que se está leyendo.
    if (!$bot && $estado !== 'transcribiendo') return null;
    if ($estado === '' && $pablo === '') return null;
    $out = ['estado' => $estado, 'bot' => $bot, 'pablo' => $pablo, 'cola' => $cola, 'media' => $media, 'ahora' => $ahora];
    if ($est) {
        foreach (['desde', 'sale_ts', 'proximo', 'n', 'de'] as $k) if (isset($est[$k])) $out[$k] = $est[$k];
    }
    return $out;
}

/**
 * Los chats con algo en marcha, para la lista del panel: clave => ['estado' => …, 'pablo' => …].
 * De paso borra las marcas viejas (un latido de hace horas, un estado de un proceso que murió).
 */
function wabot_turnos_activos($cfg = null, $ahora = null) {
    $ahora = $ahora ?? time();
    $claves = [];
    foreach (glob(wabot_turno_dir() . '/*') ?: [] as $ruta) {
        if (!preg_match('/^([0-9A-Za-z]+)\.(estado\.json|escribiendo|frenar|eco-|media-|postergado)/', basename($ruta), $m)) continue;
        // Lo que espera al bot no se borra a los 10 minutos: lo retoma el panel o el cron (wabot_turno_retomar).
        if (!wabot_turno_fresco($ruta, $m[2] === 'postergado' ? WABOT_POSTERGADO_MAX_SEG : 600, $ahora)) { @unlink($ruta); continue; }
        $claves[$m[1]] = true;
    }
    /* data/cola/ no se recorre (son miles de archivos vacíos): el que encola sin candado deja al
     * turno que lo tiene, y ese turno ya escribió su estado acá. */
    $out = [];
    foreach (array_keys($claves) as $clave) {
        $p = wabot_turno_panel($clave, $cfg, $ahora);
        if ($p && $p['estado'] !== '') $out[(string)$clave] = ['estado' => $p['estado'], 'pablo' => $p['pablo']];
    }
    return $out;
}
