<?php
/**
 * Webs dadas de baja (Pablo, 16-nov-2026: «necesito llevar una lista de las webs que vamos dando de baja…
 * la marcás vos cada vez que pasamos una web a "Web en mantenimiento"»).
 *
 * La lista vive en wabot/data/webs-bajas.json (no es pública). La carga Claude por SSH cada vez que
 * reemplaza una web por la página de mantenimiento, y la saca (o la marca reactivada) si vuelve:
 *
 *   php wabot/webs-bajas.php agregar web="Xbrake" dominio=xbrake.ar cliente="…" telefono=… monto=30000 \
 *       fecha=2026-10-28 motivo="Dejó de pagar" como="bloque SITIO DESACTIVADO en .htaccess (503)" repo=pablot95/xbrake
 *   php wabot/webs-bajas.php reactivar dominio=xbrake.ar [fecha=2026-11-20]
 *   php wabot/webs-bajas.php quitar dominio=xbrake.ar       (si se cargó por error)
 *   php wabot/webs-bajas.php listar
 *
 * Al agregar, al cliente le llega la plantilla servicio_dado_de_baja (la web quedó dada de baja y se
 * reactiva cuando quiera haciendo el pago; 30-nov: con cualquier baja, antes solo a los que no pagaron
 * después del aviso de 48 h). avisar=no la evita. Para mandarla después (si falló, o una baja vieja):
 *   php wabot/webs-bajas.php avisar dominio=xbrake.ar
 *
 * Pausas (1-dic, Pablo: «bernal no es baja, solo es pausa»): el cliente pidió apagar la web un tiempo
 * y sigue siendo cliente. Va en la misma lista con tipo "pausa" (las de antes no tienen tipo: son
 * bajas). No se monitorea igual que una baja, pero NO le manda la plantilla de baja (avisar=si la
 * fuerza) y el admin la muestra «En pausa», sin contarla como cliente perdido:
 *   php wabot/webs-bajas.php pausar web="Bernal Fleet Consulting" dominio=bernalfleetconsulting.com.ar …(los mismos campos)
 * Para volverla a prender, `reactivar` como con las bajas.
 *
 * El admin la muestra en Mantenimiento → Bajas (wabot/admin.php accion=webs_bajas). webs.php no
 * monitorea los dominios dados de baja (si no, la página de mantenimiento cuenta como caída y al
 * reactivarla el cliente recibiría «tu web volvió a funcionar»).
 */

require_once __DIR__ . '/lib.php';

const WABOT_BAJAS_ARCHIVO = WABOT_DATA . '/webs-bajas.json';

// Los tests la apuntan a un archivo temporal.
function wabot_bajas_archivo() {
    return $GLOBALS['WABOT_TEST_BAJAS_ARCHIVO'] ?? WABOT_BAJAS_ARCHIVO;
}

function wabot_bajas_leer() {
    $f = wabot_bajas_archivo();
    $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : null;
    $lista = is_array($j['bajas'] ?? null) ? $j['bajas'] : [];
    return array_values(array_filter($lista, 'is_array'));
}

function wabot_bajas_guardar(array $lista) {
    usort($lista, function ($a, $b) { return strcmp((string)($b['fecha'] ?? ''), (string)($a['fecha'] ?? '')); });
    $json = json_encode(['bajas' => array_values($lista)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    $f = wabot_bajas_archivo();
    $tmp = $f . '.tmp';
    file_put_contents($tmp, $json, LOCK_EX);
    rename($tmp, $f);
}

/** Dominio pelado (sin https://, www. ni ruta); acepta subdominios de vercel/netlify. */
function wabot_bajas_dominio($raw) {
    $d = mb_strtolower(trim((string)$raw));
    $d = preg_replace('#^[a-z]+://#', '', $d);
    $d = preg_replace('/^www\./', '', $d);
    $d = (string)preg_split('#[/?\#:\s]#', $d)[0];
    return preg_match('/^[\p{L}\p{N}][\p{L}\p{N}.-]*\.[\p{L}]{2,}$/u', $d) ? $d : '';
}

/** Los dominios dados de baja que siguen así (para que webs.php no los monitoree). */
function wabot_bajas_dominios_activos() {
    $out = [];
    foreach (wabot_bajas_leer() as $b) {
        if (empty($b['reactivada']) && !empty($b['dominio'])) $out[$b['dominio']] = true;
    }
    return $out;
}

function wabot_bajas_fecha($s) {
    $s = trim((string)$s);
    return preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) ? $s : gmdate('Y-m-d', time() - 3 * 3600);
}

/** Agrega (o actualiza, si el dominio ya está) una baja. Devuelve la fila. */
function wabot_bajas_agregar(array $d) {
    $dominio = wabot_bajas_dominio($d['dominio'] ?? '');
    $web = trim((string)($d['web'] ?? ''));
    if ($dominio === '' && $web === '') throw new InvalidArgumentException('Falta web= o dominio=.');
    $limpio = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$s)), 0, $max); };
    $lista = wabot_bajas_leer();
    $i = null;
    foreach ($lista as $k => $b) {
        if (($dominio !== '' && ($b['dominio'] ?? '') === $dominio) || ($dominio === '' && mb_strtolower($b['web'] ?? '') === mb_strtolower($web))) { $i = $k; break; }
    }
    $previa = $i !== null ? $lista[$i] : [];
    $fila = [
        'web'        => $limpio($web !== '' ? $web : ($previa['web'] ?? $dominio), 80),
        'dominio'    => $dominio !== '' ? $dominio : ($previa['dominio'] ?? ''),
        'cliente'    => $limpio($d['cliente'] ?? ($previa['cliente'] ?? ''), 80),
        'telefono'   => $limpio($d['telefono'] ?? ($previa['telefono'] ?? ''), 30),
        'monto'      => (int)preg_replace('/\D+/', '', (string)($d['monto'] ?? ($previa['monto'] ?? 0))),
        'fecha'      => wabot_bajas_fecha($d['fecha'] ?? ($previa['fecha'] ?? '')),
        'motivo'     => $limpio($d['motivo'] ?? ($previa['motivo'] ?? ''), 200),
        'como'       => $limpio($d['como'] ?? ($previa['como'] ?? ''), 200),
        'repo'       => $limpio($d['repo'] ?? ($previa['repo'] ?? ''), 80),
        'tipo'       => wabot_bajas_tipo($d['tipo'] ?? ($previa['tipo'] ?? '')),
        'reactivada' => '',
        'ts'         => time(),
    ];
    if ($i !== null) $lista[$i] = $fila; else $lista[] = $fila;
    wabot_bajas_guardar($lista);
    // La plantilla dice que la web quedó dada de baja: a una pausa no se le manda salvo avisar=si.
    $avisar = strtolower(trim((string)($d['avisar'] ?? '')));
    if ($fila['tipo'] === 'pausa' ? $avisar === 'si' : $avisar !== 'no') $fila['aviso_cliente'] = wabot_bajas_avisar_cliente($fila);
    return $fila;
}

/** 'pausa' o 'baja' (lo que no es pausa, y las filas viejas sin tipo, son bajas). */
function wabot_bajas_tipo($t) {
    return mb_strtolower(trim((string)$t)) === 'pausa' ? 'pausa' : 'baja';
}

/**
 * El aviso de baja al cliente, con cualquier baja (30-nov, Pablo: «cuando una web se da de baja el
 * wabot debería mandarle un mensaje por plantilla avisándole, y aclarando que la web se puede
 * reactivar cuando desee haciendo el pago»). Antes (23-nov) salía solo si el cliente estaba en
 * pagos-vencidos.json; ese registro se sigue marcando para no repetirlo.
 *
 * El cliente se busca: 1) en pagos-vencidos (por teléfono o por el dominio de webs.json); 2) en la
 * lista de webs (webs.json) por el dominio; 3) con el teléfono y el nombre anotados en la baja.
 * Una vez por baja (marca 'web_baja:<dominio>:<fecha>' en el chat). Devuelve el resultado
 * ('ok', 'ya', 'sin_chat'…) o '' si no hay ningún teléfono.
 */
function wabot_bajas_avisar_cliente(array $fila, $enviar = null) {
    require_once __DIR__ . '/renovacion.php';
    $webs = $GLOBALS['WABOT_TEST_WEBS'] ?? (array)(json_decode((string)@file_get_contents(WABOT_DATA . '/webs.json'), true)['lista'] ?? []);
    $web = null;
    $idsDominio = [];
    if (($fila['dominio'] ?? '') !== '') {
        foreach ($webs as $w) {
            if (!is_array($w) || wabot_bajas_dominio($w['dominio'] ?? '') !== $fila['dominio']) continue;
            $idsDominio[(string)($w['id'] ?? '')] = true;
            if ($web === null) $web = $w;
        }
    }
    $t8 = wabot_pagos_tel8($fila['telefono'] ?? '');
    $marcaBaja = 'web_baja:' . (($fila['dominio'] ?? '') !== '' ? $fila['dominio'] : mb_strtolower((string)($fila['web'] ?? ''))) . ':' . ($fila['fecha'] ?? '');

    // 1) Se le venció el plazo de 48 h para pagar.
    $vencidos = wabot_pagos_vencidos_leer();
    foreach ($vencidos as $id => $v) {
        if (!is_array($v)) continue;
        $porTel = strlen($t8) === 8 && wabot_pagos_tel8($v['tel'] ?? '') === $t8;
        if (!$porTel && !isset($idsDominio[(string)$id])) continue;
        if (!empty($v['avisado_baja'])) return '';
        $r = wabot_pagos_plantilla_cliente($v, 'servicio_dado_de_baja', wabot_pagos_nombre_negocio($v), wabot_config_load(), $marcaBaja, $enviar);
        if (wabot_pagos_resultado_final($r)) {
            $vencidos[$id]['avisado_baja'] = time();
            $vencidos[$id]['avisado_res'] = $r;
            wabot_pagos_vencidos_guardar($vencidos);
        }
        wabot_log('servicio_baja_cliente', ['id' => $id, 'tel' => $v['tel'] ?? '', 'dominio' => $fila['dominio'] ?? '', 'resultado' => $r]);
        return $r;
    }

    // 2) La web de la lista con ese dominio; 3) lo anotado en la baja.
    $c = null;
    if ($web !== null && trim((string)($web['tel'] ?? '')) !== '') {
        $c = ['tel' => (string)$web['tel'], 'persona' => (string)($web['persona'] ?? ''), 'negocio' => (string)($web['negocio'] ?? '')];
        if (trim((string)($fila['web'] ?? '')) !== '') $c['negocio'] = (string)$fila['web'];
    } elseif (strlen($t8) === 8) {
        $c = ['tel' => (string)$fila['telefono'], 'persona' => (string)($fila['cliente'] ?? ''), 'negocio' => (string)($fila['web'] ?? '')];
    }
    if ($c === null) return '';
    $r = wabot_pagos_plantilla_cliente($c, 'servicio_dado_de_baja', wabot_pagos_nombre_negocio($c), wabot_config_load(), $marcaBaja, $enviar);
    wabot_log('servicio_baja_cliente', ['tel' => $c['tel'], 'dominio' => $fila['dominio'] ?? '', 'resultado' => $r]);
    return $r;
}

/** Marca reactivada (queda en la lista como historia) o la quita. Devuelve si la encontró. */
function wabot_bajas_cerrar($dominioOWeb, $quitar = false, $fecha = '') {
    $q = wabot_bajas_dominio($dominioOWeb) ?: mb_strtolower(trim((string)$dominioOWeb));
    $lista = wabot_bajas_leer();
    $encontrada = false;
    foreach ($lista as $k => $b) {
        if (($b['dominio'] ?? '') !== $q && mb_strtolower($b['web'] ?? '') !== $q) continue;
        $encontrada = true;
        if ($quitar) unset($lista[$k]);
        else { $lista[$k]['reactivada'] = wabot_bajas_fecha($fecha); $lista[$k]['ts'] = time(); }
    }
    if ($encontrada) wabot_bajas_guardar($lista);
    return $encontrada;
}

/* ─────────────────── CLI ─────────────────── */
if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    $accion = $argv[1] ?? 'listar';
    $args = [];
    foreach (array_slice($argv, 2) as $a) {
        if (strpos($a, '=') === false) continue;
        [$k, $v] = explode('=', $a, 2);
        $args[$k] = $v;
    }
    try {
        if ($accion === 'agregar' || $accion === 'pausar') {
            // `agregar` sobre una pausa la pasa a baja; `pausar` sobre una baja, a pausa.
            $args['tipo'] = $accion === 'pausar' ? 'pausa' : ($args['tipo'] ?? 'baja');
            echo json_encode(wabot_bajas_agregar($args), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
        } elseif ($accion === 'avisar') {
            $q = wabot_bajas_dominio($args['dominio'] ?? '') ?: mb_strtolower(trim((string)($args['web'] ?? ($args['dominio'] ?? ''))));
            $fila = null;
            foreach (wabot_bajas_leer() as $b) {
                if (empty($b['reactivada']) && (($b['dominio'] ?? '') === $q || mb_strtolower($b['web'] ?? '') === $q)) { $fila = $b; break; }
            }
            if ($fila === null) { echo "No está en la lista (o está reactivada).\n"; exit(1); }
            if (wabot_bajas_tipo($fila['tipo'] ?? '') === 'pausa' && strtolower((string)($args['avisar'] ?? '')) !== 'si') {
                echo "Es una pausa: la plantilla dice que la web se dio de baja. Para mandarla igual: avisar=si.\n";
                exit(1);
            }
            $r = wabot_bajas_avisar_cliente($fila);
            echo $r !== '' ? wabot_pagos_resultado_texto($r) . "\n" : "Sin teléfono: no se encontró el cliente (cargá telefono= en la baja).\n";
            exit(in_array($r, ['ok', 'ya'], true) ? 0 : 1);
        } elseif ($accion === 'reactivar' || $accion === 'quitar') {
            $ok = wabot_bajas_cerrar($args['dominio'] ?? ($args['web'] ?? ''), $accion === 'quitar', $args['fecha'] ?? '');
            echo $ok ? "OK\n" : "No está en la lista.\n";
            exit($ok ? 0 : 1);
        } else {
            foreach (wabot_bajas_leer() as $b) {
                echo $b['fecha'], '  ', wabot_bajas_tipo($b['tipo'] ?? '') === 'pausa' ? '[pausa] ' : '', $b['web'], $b['dominio'] ? " ({$b['dominio']})" : '', $b['cliente'] ? " · {$b['cliente']}" : '',
                    $b['reactivada'] ? "  [reactivada {$b['reactivada']}]" : '', "\n";
            }
        }
    } catch (Throwable $e) {
        fwrite(STDERR, $e->getMessage() . "\n");
        exit(1);
    }
}
