# tools/demo-auto/vigilar.ps1 - demo automatica cuando llega el zip de imagenes de ChatGPT
# (Pablo, 18-oct-2026: "cuando llega el zip con las imagenes, que crees la carpeta en demo
# y crees el demo, obteniendo la info de cada prospecto (boton Copiar)... dejar la PC prendida").
#
# Lo corre una tarea de Windows cada 20 minutos (instalar-tarea.ps1; 29-oct: "con Opus extra,
# que se creen solos cuando esten las imagenes descargadas, cada 20 mins"). En cada corrida:
#   1. Busca en Descargas un .zip nuevo (posterior a la instalacion), bajado hace +15 min,
#      con al menos 5 imagenes adentro. Si trae otros zips adentro ("Descargar todas"),
#      los abre en Descargas y se procesan como zips sueltos.
#   2. preparar.php encuentra el prospecto (id o nombre del negocio en el nombre del zip)
#      y escribe el pedido = el texto del boton "Copiar" del admin.
#   3. Copia las imagenes a demo\<carpeta>\images\ y lanza Claude Code sin ventana con
#      Opus en esfuerzo extra (xhigh), que arma y publica la demo como siempre.
#   4. Mueve el zip a Descargas\demos-auto\procesados (o sin-asignar), deja todo en
#      data\log.txt y avisa con una notificacion de Windows.
# Hasta $Maximo demos al mismo tiempo (18-oct: "hay un monton para hacer"): cada corrida que
# encuentra un zip libre lo reclama (queda 'en proceso' en estado.json) y hace su demo; la tarea
# de Windows tiene que permitir instancias en paralelo (MultipleInstances = Parallel).
# Si quedo una demo del script viejo corriendo (corriendo.lock), espera a que termine.
# Este archivo va sin tildes (PowerShell 5.1 lee los .ps1 sin BOM como ANSI); los textos con
# tildes estan en instrucciones.md.

# Desde el 29-oct la demo la hace una sesion de Claude Desktop (Pablo: "no figuraban en las
# sesiones de Claude Code escritorio"), con estos modos:
#   -Modo tomar     reclama el proximo zip, deja las imagenes y el pedido, e imprime un JSON
#                   {ok, zip, id, nombre, slug, pedido} (o {ok:false}). Lo llama la tarea
#                   programada de Desktop "Demo automatica" al empezar cada corrida.
#   -Modo terminar -ZipNombre <nombre> -Resultado "DEMO OK ..."  mueve el zip, anota, marca el
#                   boceto hecho y avisa. Lo llama la misma sesion al final.
#   -Modo gpt -ZipNombre <nombre> -Pedido <ruta>  (3-nov) arma la demo con Codex (GPT) y
#                   despues hace lo mismo que terminar. Lo llama la sesion de Desktop en segundo plano.
#   -Modo imagenes  solo baja las imagenes que mandaron los prospectos (tarea de Windows).
#   -Modo claude    lo de antes: lanza claude -p sin ventana (no aparece en Desktop).
# 3-nov (Pablo: "que las demo que se hacen automaticamente con claude, se turnen con chat gpt,
# 1 y 1"): tomar alterna el motor (estado.json -> ultimoMotor) y lo devuelve en el JSON.
# -Simular: hace todo menos lanzar Claude. -Descargas / -Datos: otras carpetas (para probar).
param([ValidateSet('claude', 'tomar', 'terminar', 'gpt', 'imagenes', 'cortadas')][string]$Modo = 'claude', [string]$ZipNombre = '', [string]$Resultado = '', [string]$Pedido = '',
      [switch]$Simular, [string]$Descargas = (Join-Path $env:USERPROFILE 'Downloads'), [string]$Datos = (Join-Path $PSScriptRoot 'data'),
      [ValidateSet('claude', 'chatgpt')][string]$Por = 'claude')

$ErrorActionPreference = 'Stop'
$Repo       = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Claude     = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
$Modelo     = 'opus'
$Esfuerzo   = 'xhigh'
$Permisos   = 'auto'
$ModeloGpt  = 'gpt-6-astra'   # 3-nov, Pablo: "que las haga 6 astra"
$EsfuerzoGpt = 'xhigh'
$Maximo     = 5     # demos al mismo tiempo (cada una es una sesion de Opus xhigh: gasta cuota)
$Log       = Join-Path $Datos 'log.txt'
$ArchivoEstado = Join-Path $Datos 'estado.json'
$Candado    = Join-Path $Datos 'corriendo.lock'   # el del script viejo (una demo por vez)
$Slots      = Join-Path $Datos 'slots'            # un archivo por corrida con demo en curso (nombre = PID)
$Utf8       = New-Object System.Text.UTF8Encoding($false)
$Mutex      = New-Object System.Threading.Mutex($false, 'Global\GokywebsDemoAuto')

New-Item -ItemType Directory -Force -Path $Datos, (Join-Path $Datos 'pedidos'), (Join-Path $Datos 'sesiones'), $Slots | Out-Null

function Anotar([string]$texto) {
    $linea = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $texto
    for ($i = 0; $i -lt 5; $i++) {   # varias corridas escriben el mismo log
        try { [IO.File]::AppendAllText($Log, $linea + "`r`n", $Utf8); return } catch { Start-Sleep -Milliseconds 200 }
    }
}

function Avisar([string]$titulo, [string]$texto) {
    try {
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        $xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
        $nodos = $xml.GetElementsByTagName('text')
        $nodos.Item(0).AppendChild($xml.CreateTextNode($titulo)) | Out-Null
        $nodos.Item(1).AppendChild($xml.CreateTextNode($texto)) | Out-Null
        $app = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).Show([Windows.UI.Notifications.ToastNotification]::new($xml))
    } catch { Anotar ('No se pudo mostrar la notificacion: ' + $_.Exception.Message) }
}

# Todo lo que lee y escribe estado.json (y los slots) pasa por este candado entre corridas.
function Bajo-Candado([scriptblock]$bloque) {
    $tomado = $false
    try { $tomado = $Mutex.WaitOne(60000) } catch [System.Threading.AbandonedMutexException] { $tomado = $true }
    if (-not $tomado) { throw 'No se pudo tomar el candado del estado' }
    try { & $bloque } finally { $Mutex.ReleaseMutex() }
}

function Leer-Estado {
    if (Test-Path $ArchivoEstado) { return ([IO.File]::ReadAllText($ArchivoEstado, $Utf8) | ConvertFrom-Json) }
    # Primera corrida: solo cuentan los zips que lleguen desde ahora (no los viejos de Descargas).
    $e = [pscustomobject]@{ desde = (Get-Date).ToString('o'); hechos = @() }
    Guardar-Estado $e
    Anotar ('Vigilancia iniciada: zips de Descargas desde ' + $e.desde)
    return $e
}

function Guardar-Estado($e) { [IO.File]::WriteAllText($ArchivoEstado, [string]($e | ConvertTo-Json -Depth 5), $Utf8) }

# Cobertura puntual hasta el jueves 12 de noviembre a las 18:00 de Argentina.
function Motor-De-Turno([string]$habitual, [datetimeoffset]$ahora = [datetimeoffset]::UtcNow) {
    $corte = [datetimeoffset]'2026-11-12T18:00:00-03:00'
    if ($ahora -lt $corte) { return 'gpt' }
    return $habitual
}

# Anota (o actualiza) el resultado de un zip: la clave es nombre + tamanio.
function Marcar($zip, [string]$resultado) {
    Bajo-Candado {
        $e = Leer-Estado
        $clave = $zip.Name + '|' + $zip.Length
        $otros = @($e.hechos | Where-Object { ($_.zip + '|' + $_.tam) -ne $clave })
        $e.hechos = $otros + [pscustomobject]@{ zip = $zip.Name; tam = $zip.Length; fecha = (Get-Date).ToString('o'); resultado = $resultado }
        Guardar-Estado $e
    }
}

# Devuelve el proximo zip libre y lo deja reclamado ('en proceso'), o $null si no hay o ya
# hay $Maximo demos en curso. Tambien deja el slot de esta corrida.
function Reclamar-Siguiente {
    Bajo-Candado {
        Get-ChildItem -LiteralPath $Slots -File | Where-Object { -not (Get-Process -Id ([int]$_.BaseName) -ErrorAction SilentlyContinue) } | Remove-Item -Force
        $ajenos = @(Get-ChildItem -LiteralPath $Slots -File | Where-Object { $_.BaseName -ne [string]$PID })
        if ($ajenos.Count -ge $Maximo) { return $null }
        $e = Leer-Estado
        # Las de Desktop no tienen slot: cuentan las 'en proceso' de las ultimas 6 horas.
        $enCurso = @($e.hechos | Where-Object { $_.resultado -eq 'en proceso' -and [datetime]::Parse($_.fecha) -gt (Get-Date).AddHours(-6) })
        if ($enCurso.Count -ge $Maximo) { return $null }
        $desde = [datetime]::Parse($e.desde)
        $hechos = @($e.hechos | ForEach-Object { $_.zip + '|' + $_.tam })
        $zips = Get-ChildItem -LiteralPath $Descargas -Filter '*.zip' -File |
            # 15 min: tools/chatgpt-zips/subir.py (cada 10 min) ya lo subio a la ficha antes de moverlo.
            Where-Object { $_.LastWriteTime -gt $desde -and $_.LastWriteTime -lt (Get-Date).AddMinutes(-15) -and ($hechos -notcontains ($_.Name + '|' + $_.Length)) } |
            Sort-Object LastWriteTime
        foreach ($z in $zips) {
            # Desktop (tomar) solo toma los de ChatGPT, que traen el id: un zip bajado a mano
            # ("sosahnos imagenes.zip", 30-oct) es de Pablo y no se mueve.
            if ($Modo -eq 'tomar' -and $z.Name -notmatch '_[A-Za-z0-9]{20}(?: \(\d+\))?\.zip$') { continue }
            # data/a-mano.txt: una palabra por linea (ej. "pimpoyo"); esas demos las hace Pablo a mano (4-nov).
            $aMano = Join-Path $Datos 'a-mano.txt'
            if (Test-Path -LiteralPath $aMano) {
                $plano = ($z.Name -replace '[^A-Za-z0-9]', '').ToLower()
                $salta = @(Get-Content -LiteralPath $aMano | ForEach-Object { ($_ -replace '[^A-Za-z0-9]', '').ToLower() } | Where-Object { $_ -and $plano.Contains($_) })
                if ($salta.Count) { continue }
            }
            if (-not (Libre $z.FullName)) { continue }   # todavia se esta bajando
            [IO.File]::WriteAllText((Join-Path $Slots ([string]$PID)), $z.Name, $Utf8)
            $e.hechos = @($e.hechos) + [pscustomobject]@{ zip = $z.Name; tam = $z.Length; fecha = (Get-Date).ToString('o'); resultado = 'en proceso' }
            Guardar-Estado $e
            return $z
        }
        return $null
    }
}

# --- Demo sin zip (5-dic, Pablo: "deshabilitamos el copiar 10 de chat gpt... una vez que se arma
# el prospecto, se envia a chat gpt / claude para armar la demo, que las imagenes las obtengan de
# bancos de imagenes gratuitas"). Si no hay zip, tomar reclama el prospecto listo mas viejo
# (preparar.php --listos: nuevo desde el corte, con 15 min de creado, sin zip de ChatGPT ni boceto).
# Queda en estado.json como un zip que no existe, <slug>_<id>.zip con tam 0, asi terminar, gpt,
# las cortadas y marcar-boceto andan igual. Un prospecto cuyo id ya esta en estado.json (su zip
# de ChatGPT o una demo sin zip anterior) no se vuelve a tomar.
function Reclamar-Prospecto {
    $hayLugar = Bajo-Candado {
        $e = Leer-Estado
        $enCurso = @($e.hechos | Where-Object { $_.resultado -eq 'en proceso' -and [datetime]::Parse($_.fecha) -gt (Get-Date).AddHours(-6) })
        $enCurso.Count -lt $Maximo
    }
    if (-not $hayLugar) { return $null }
    [Console]::OutputEncoding = $Utf8
    $ErrorActionPreference = 'Continue'
    $salida = & php (Join-Path $PSScriptRoot 'preparar.php') '--listos' 2>$null
    $ErrorActionPreference = 'Stop'
    try { $l = ($salida | Out-String) | ConvertFrom-Json } catch { $l = $null }
    if (-not $l -or -not $l.ok) {
        Anotar ('No se pudieron leer los prospectos listos para demo: ' + $(if ($l) { $l.error } else { 'sin respuesta de preparar.php' }))
        return $null
    }
    $listos = @($l.listos)
    if (-not $listos.Count) { return $null }
    $aMano = Join-Path $Datos 'a-mano.txt'
    $palabras = if (Test-Path -LiteralPath $aMano) { @(Get-Content -LiteralPath $aMano | ForEach-Object { ($_ -replace '[^A-Za-z0-9]', '').ToLower() } | Where-Object { $_ }) } else { @() }
    Bajo-Candado {
        $e = Leer-Estado
        $tomados = (@($e.hechos | ForEach-Object { $_.zip }) -join '|')
        foreach ($p in $listos) {
            if ($tomados.Contains([string]$p.id)) { continue }
            if (@($palabras | Where-Object { ([string]$p.slug).Contains($_) }).Count) { continue }
            $nombreZip = [string]$p.slug + '_' + [string]$p.id + '.zip'
            $e.hechos = @($e.hechos) + [pscustomobject]@{ zip = $nombreZip; tam = 0; fecha = (Get-Date).ToString('o'); resultado = 'en proceso' }
            Guardar-Estado $e
            return [pscustomobject]@{ id = [string]$p.id; slug = [string]$p.slug; zip = $nombreZip }
        }
        return $null
    }
}

function Mover-Zip($zip, [string]$sub) {
    $dest = Join-Path $Descargas ('demos-auto\' + $sub)
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    $destino = Join-Path $dest $zip.Name
    if (Test-Path $destino) { $destino = Join-Path $dest ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $zip.Name) }
    Move-Item -LiteralPath $zip.FullName -Destination $destino
}

function Imagenes-Del-Zip([string]$ruta) {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [IO.Compression.ZipFile]::OpenRead($ruta)
    try { return @($z.Entries | Where-Object { $_.Name -match '\.(png|jpe?g|webp)$' -and $_.FullName -notmatch '__MACOSX' }) }
    finally { $z.Dispose() }
}

function Zips-Del-Zip([string]$ruta) {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [IO.Compression.ZipFile]::OpenRead($ruta)
    try { return @($z.Entries | Where-Object { $_.Name -match '\.zip$' -and $_.FullName -notmatch '__MACOSX' }) }
    finally { $z.Dispose() }
}

function Libre([string]$ruta) {
    try { $f = [IO.File]::Open($ruta, 'Open', 'Read', 'None'); $f.Close(); return $true } catch { return $false }
}

# --- Si quedo corriendo una demo del script viejo (una por vez), esperar a que termine ---
if (Test-Path $Candado) {
    $pidViejo = [IO.File]::ReadAllText($Candado).Trim()
    if ($pidViejo -and (Get-Process -Id $pidViejo -ErrorAction SilentlyContinue)) { exit 0 }
    Remove-Item $Candado -Force
}

# --- Imagenes de los prospectos nuevos a Descargas\imagenes-prospectos\<negocio> (29-oct) ---
# Una corrida por vez (la baja cada 5 min alcanza); si falla, no frena las demos.
function Bajar-Imagenes-Prospectos {
    try {
        $ErrorActionPreference = 'Continue'
        $lineas = @(& php (Join-Path $PSScriptRoot 'bajar-imagenes.php') 2>$null)
        $ErrorActionPreference = 'Stop'
        foreach ($l in $lineas) {
            if (-not "$l".Trim().StartsWith('{')) { continue }
            $r = "$l" | ConvertFrom-Json
            $dest = Join-Path $Descargas ('imagenes-prospectos\' + $r.slug)
            New-Item -ItemType Directory -Force -Path $dest | Out-Null
            Expand-Archive -LiteralPath $r.zip -DestinationPath $dest -Force
            Remove-Item -LiteralPath $r.zip -Force
            Anotar ('Imagenes de ' + $r.nombre + ' -> ' + $dest)
            Avisar 'Imagenes del prospecto' ($r.nombre + ' - ya estan en Descargas')
        }
    } catch { Anotar ('No se pudieron bajar las imagenes de los prospectos: ' + $_.Exception.Message) }
    finally { $ErrorActionPreference = 'Stop' }
}
# --- Boceto hecho y quien hizo la demo (Claude o ChatGPT) en el admin, para todas (3-nov) ---
function Marcar-Demos {
    try {
        $ErrorActionPreference = 'Continue'
        $r = (& php (Join-Path $PSScriptRoot 'marcar-demos.php') 2>$null | Select-Object -Last 1)
        if ($r -and $r -notmatch '"revisados":0') { Anotar ('Demos marcadas en el admin: ' + $r) }
    } catch { Anotar ('No se pudieron marcar las demos en el admin: ' + $_.Exception.Message) }
    finally { $ErrorActionPreference = 'Stop' }
}
# Marcar-Demos ya no corre (6-nov, Pablo: «que no lo marque mas nada de eso, no importa»):
# releia todos los bocetos y clientes desde el 4-oct cada 20 min (~34k lecturas/dia) y
# agotaba la cuota de Firestore a la noche, y sin cuota no salian las demos programadas.
if ($Modo -eq 'imagenes') { Bajar-Imagenes-Prospectos; exit 0 }
if ($Modo -eq 'claude') { Bajar-Imagenes-Prospectos }

# --- Fin de una demo hecha por una sesion de Desktop ---
function Terminar([string]$ZipNombre, [string]$Resultado, [string]$Por = 'claude') {
    $e = Bajo-Candado { Leer-Estado }
    # El mismo zip puede estar dos veces con otro tamanio (bajado de nuevo -> SIN ASIGNAR). Se cierra
    # el que esta 'en proceso': si se cerraba el otro, el 'en proceso' quedaba para siempre y tomar
    # lo "terminaba" sin fin (GREY INOVACION, 10-nov: 15 mil vueltas y 3 corridas colgadas).
    $mismos = @($e.hechos | Where-Object { $_.zip -eq $ZipNombre })
    $anotado = @($mismos | Where-Object { $_.resultado -eq 'en proceso' }) | Select-Object -Last 1
    if (-not $anotado) { $anotado = $mismos | Select-Object -Last 1 }
    if (-not $anotado) { Anotar ('No hay ningun zip ' + $ZipNombre + ' en estado.json'); return $false }
    $ruta = Join-Path $Descargas $ZipNombre
    # Nombre y tamanio como se reclamo (Marcar los usa de clave; el FileInfo ya movido no da Length).
    $z = [pscustomobject]@{ Name = $ZipNombre; Length = $anotado.tam; FullName = $(if (Test-Path -LiteralPath $ruta) { $ruta } else { $null }) }
    if ($z.FullName) { Mover-Zip $z 'procesados' }
    Marcar $z $Resultado
    $slug = if ($Resultado -match '/demo/([^/]+)/') { $Matches[1] } else { $ZipNombre }
    Anotar ('Termino (Desktop) ' + $slug + ': ' + $Resultado)
    if ($Resultado -match '^DEMO OK' -and $ZipNombre -match '_([A-Za-z0-9]{20})(?: \(\d+\))?\.zip$') {
        $ErrorActionPreference = 'Continue'
        $m = (& php (Join-Path $PSScriptRoot 'marcar-boceto.php') $Matches[1] $Por $slug 2>$null | Out-String)
        $ErrorActionPreference = 'Stop'
        Anotar ('Boceto hecho de ' + $slug + ' (' + $Por + '): ' + $m.Trim())
        Avisar ('Demo lista: ' + $slug) $Resultado
    }
    elseif ($Resultado -match '^DEMO OK') { Avisar ('Demo lista: ' + $slug) ($Resultado + ' (marca Boceto hecho a mano: el zip no trae el id)') }
    else { Avisar ('Demo con problemas: ' + $ZipNombre) $Resultado }
    return $true
}
if ($Modo -eq 'terminar') {
    if (-not @(Terminar $ZipNombre $Resultado $Por)[-1]) { Write-Output ('No hay ningun zip ' + $ZipNombre + ' en estado.json'); exit 1 }
    Write-Output 'ok'
    exit 0
}

# --- Demo con Codex (GPT): corre codex exec y termina igual que una de Claude ---
if ($Modo -eq 'gpt') {
    $final = ''
    try {
        $codex = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'OpenAI\Codex\bin\*\codex.exe') -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (-not $codex) { throw 'No esta instalado Codex (LOCALAPPDATA\OpenAI\Codex\bin)' }
        $base = Join-Path $Repo ($Pedido -replace '\.md$', '')
        $argumentos = 'exec -C "' + $Repo + '" --dangerously-bypass-approvals-and-sandbox -m ' + $ModeloGpt + ' -c model_reasoning_effort="' + $EsfuerzoGpt + '" ' +
                      '--json -o "' + $base + '.gpt-final.txt" "Lee el archivo ' + $Pedido + ' y segui sus instrucciones al pie de la letra."'
        Anotar ('Lanzando Codex (' + $ModeloGpt + ', esfuerzo ' + $EsfuerzoGpt + ') con ' + $Pedido)
        $inicio = Get-Date
        $vacio = $base + '.gpt-stdin.txt'   # sin esto codex exec se queda leyendo stdin
        [IO.File]::WriteAllText($vacio, '', $Utf8)
        $p = Start-Process -FilePath $codex.FullName -ArgumentList $argumentos -WorkingDirectory $Repo -NoNewWindow -Wait -PassThru `
                           -RedirectStandardInput $vacio -RedirectStandardOutput ($base + '.gpt.jsonl') -RedirectStandardError ($base + '.gpt.err.txt')
        Anotar ('Codex termino en ' + [math]::Round(((Get-Date) - $inicio).TotalMinutes) + ' min (codigo ' + $p.ExitCode + ')')
        $final = (([IO.File]::ReadAllLines($base + '.gpt-final.txt', $Utf8)) | Where-Object { $_.Trim() } | Select-Object -Last 1)
        if ($final) { $final = $final.Trim().Trim('*', '`', ' ') }
    } catch { Anotar ('ERROR con Codex: ' + $_.Exception.Message) }
    if ($final -notmatch '^DEMO (OK|ERROR)') { $final = 'DEMO ERROR Codex no termino (ver ' + $Pedido + ')' }
    Terminar $ZipNombre $final 'chatgpt' | Out-Null
    Write-Output $final
    exit 0
}

# --- Demos que se cortaron (4-nov; Pablo: "si, hacelo" a que la automatica relance sola las que
# se cortan). Manjares y Umbra Sagrada quedaron 'en proceso' a las 13:45 sin nadie trabajando y
# nadie las relanzo. Una 'en proceso' sin ningun archivo nuevo en demo\<slug> (ni en su pedido)
# hace $MinutosCortada min, y si es de GPT sin el codex exec vivo, se corto: tomar la devuelve
# primero (antes que un zip nuevo) con retomar.md delante del pedido. Una sola vez: si se vuelve
# a cortar, queda DEMO ERROR y se avisa. -Modo cortadas: solo lista, no toca nada.
$MinutosCortada = 45

function Datos-Del-Log([string]$zipNombre) {
    $d = @{}
    if (-not (Test-Path -LiteralPath $Log)) { return $d }
    $esc = [regex]::Escape($zipNombre)
    foreach ($l in [IO.File]::ReadAllLines($Log, $Utf8)) {
        if ($l -match ('  Zip ' + $esc + ' -> (\S+) \(prospecto ([A-Za-z0-9]+)\)')) { $d = @{ slug = $Matches[1]; id = $Matches[2]; motor = 'claude' } }
        elseif ($d.slug -and $l -match ('Tomado por una sesion de Desktop(?: \((\w+)\))?: ' + [regex]::Escape($d.slug) + ' \(pedido (.+)\)$')) {
            if ($Matches[1]) { $d.motor = $Matches[1] }
            $d.pedido = $Matches[2]
        }
        elseif ($d.pedido -and $l -match ('  Retomada \((\w+)\): ' + [regex]::Escape($d.slug) + ', .* \(pedido (.+)\)$')) {
            $d.motor = $Matches[1]
            $d.pedido = $Matches[2]
        }
    }
    return $d
}

function Ultima-Actividad([string]$slug, [string]$pedido) {
    $fechas = @()
    $carpeta = Join-Path $Repo ('demo\' + $slug)
    if (Test-Path -LiteralPath $carpeta) { $fechas += @(Get-ChildItem -LiteralPath $carpeta -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object { $_.LastWriteTime }) }
    if ($pedido) {
        $base = Join-Path $Repo ($pedido -replace '\.md$', '')
        $fechas += @(Get-ChildItem -Path ($base + '*') -File -ErrorAction SilentlyContinue | ForEach-Object { $_.LastWriteTime })
    }
    # Las imagenes del zip de ChatGPT traen la hora UTC como si fuera local (+3 h en el futuro):
    # Randy Outlet, 13-nov, quedo "con actividad" hasta la madrugada y no se relanzaba. Se ignoran.
    $ahora = (Get-Date).AddMinutes(5)
    $fechas = @($fechas | Where-Object { $_ -le $ahora })
    if (-not $fechas.Count) { return [datetime]::MinValue }
    return ($fechas | Sort-Object -Descending | Select-Object -First 1)
}

function Codex-Vivo([string]$pedido) {
    $nombre = [IO.Path]::GetFileNameWithoutExtension(($pedido -replace '-retomada\.md$', '.md'))
    $vivos = @(Get-CimInstance Win32_Process -Filter "Name='codex.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($nombre) })
    return ($vivos.Count -gt 0)
}

# Devuelve la primera demo cortada (y la deja marcada como retomada) o $null.
function Reclamar-Cortada([switch]$SoloVer) {
    Bajo-Candado {
        $e = Leer-Estado
        $lista = @()
        foreach ($h in @($e.hechos)) {
            if ($h.resultado -ne 'en proceso') { continue }
            $fecha = [datetime]::Parse($h.fecha)
            if ($fecha -lt (Get-Date).AddHours(-12)) { continue }
            $d = Datos-Del-Log $h.zip
            if (-not $d.slug -or -not $d.pedido) { continue }
            $ultima = Ultima-Actividad $d.slug $d.pedido
            if ($fecha -gt $ultima) { $ultima = $fecha }
            if ($ultima -gt (Get-Date).AddMinutes(-$MinutosCortada)) { continue }
            if ($d.motor -eq 'gpt' -and (Codex-Vivo $d.pedido)) { continue }
            $c = [pscustomobject]@{ zip = $h.zip; id = $d.id; slug = $d.slug; motor = $d.motor; pedido = $d.pedido
                                    nombre = (($h.zip -replace '_[A-Za-z0-9]{20}(?: \(\d+\))?\.zip$', '') -replace '_', ' ')
                                    minutos = [math]::Round(((Get-Date) - $ultima).TotalMinutes); reintentos = [int]$h.reintentos }
            if ($SoloVer) { $lista += $c; continue }
            if ($c.reintentos -lt 1) {
                $h | Add-Member -NotePropertyName reintentos -NotePropertyValue ($c.reintentos + 1) -Force
                $h.fecha = (Get-Date).ToString('o')
                Guardar-Estado $e
            }
            return $c
        }
        if ($SoloVer) { return $lista }
        return $null
    }
}

if ($Modo -eq 'cortadas') { @(Reclamar-Cortada -SoloVer) | ConvertTo-Json -Compress; exit 0 }

if ($Modo -eq 'tomar') {
    try {
        $cerradas = @{}
        while ($c = Reclamar-Cortada) {
            if ($c.reintentos -ge 1) {
                # Freno: si la misma vuelve despues de cerrarla, no se pudo cerrar; cortar el bucle.
                if ($cerradas.ContainsKey($c.zip)) { Anotar ('No se pudo cerrar la cortada ' + $c.zip + ' en estado.json, sigo sin ella'); break }
                $cerradas[$c.zip] = $true
                $por = if ($c.motor -eq 'gpt') { 'chatgpt' } else { 'claude' }
                Terminar $c.zip ('DEMO ERROR se corto dos veces sin terminar (demo/' + $c.slug + '), hacela a mano') $por | Out-Null
                continue
            }
            $original = Join-Path $Repo $c.pedido
            $nuevo = ($original -replace '(-retomada)?\.md$', '') + '-retomada.md'
            $nota = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'retomar.md'), $Utf8).Replace('{SLUG}', $c.slug).Replace('{NOMBRE}', $c.nombre).Replace('{MINUTOS}', [string]$c.minutos)
            $texto = [IO.File]::ReadAllText($original, $Utf8)
            $motor = Motor-De-Turno $c.motor
            if ($motor -ne $c.motor) {
                # Los pedidos existentes pueden tener una version anterior del encabezado de Claude.
                $separador = [regex]::Match($texto, '(?m)^-{70}\r?$\n?')
                $encabezado = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'instrucciones-gpt.md'), $Utf8)
                if ($separador.Success) { $texto = $texto.Substring($separador.Index + $separador.Length) }
                $texto = $encabezado + $texto
            }
            [IO.File]::WriteAllText($nuevo, $nota + $texto, $Utf8)
            $relativo = $nuevo.Substring($Repo.Length + 1).Replace('\', '/')
            Anotar ('Retomada (' + $motor + '): ' + $c.slug + ', cortada hace ' + $c.minutos + ' min (pedido ' + $relativo + ')')
            [Console]::OutputEncoding = $Utf8
            [pscustomobject]@{ ok = $true; retomada = $true; motor = $motor; zip = $c.zip; id = $c.id; nombre = $c.nombre; slug = $c.slug; pedido = $relativo } | ConvertTo-Json -Compress
            exit 0
        }
    } catch { Anotar ('No se pudieron revisar las demos cortadas: ' + $_.Exception.Message) }
}

$zip = $null
try {
    while ($zip = Reclamar-Siguiente) {
        $imgs = Imagenes-Del-Zip $zip.FullName
        # "Descargar todas" del admin baja un zip que trae un zip por prospecto: se abren en
        # Descargas (cada uno con su nombre) y se procesan como zips sueltos.
        if ($imgs.Count -lt 5) {
            $internos = @(Zips-Del-Zip $zip.FullName)
            if ($internos.Count -gt 0) {
                $tmpC = Join-Path $env:TEMP ('demo-auto-c-' + [guid]::NewGuid().ToString('N'))
                Expand-Archive -LiteralPath $zip.FullName -DestinationPath $tmpC -Force
                foreach ($f in (Get-ChildItem -LiteralPath $tmpC -Recurse -File -Filter '*.zip')) {
                    $dest = Join-Path $Descargas $f.Name
                    if (Test-Path $dest) { $dest = Join-Path $Descargas ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $f.Name) }
                    Move-Item -LiteralPath $f.FullName -Destination $dest
                    (Get-Item -LiteralPath $dest).LastWriteTime = Get-Date
                }
                Remove-Item -LiteralPath $tmpC -Recurse -Force
                Anotar ('Contenedor abierto (' + $internos.Count + ' zips adentro): ' + $zip.Name)
                Mover-Zip $zip 'contenedores'
                Marcar $zip 'contenedor'
                continue
            }
            Anotar ('Ignorado (no son las imagenes de una demo, ' + $imgs.Count + ' imagenes): ' + $zip.Name)
            Marcar $zip 'ignorado'
            continue
        }

        # --- El prospecto y el pedido ---
        [Console]::OutputEncoding = $Utf8
        # Con 'Stop', un aviso de PHP por stderr cortaria el script (PowerShell 5.1).
        $ErrorActionPreference = 'Continue'
        $salida = & php (Join-Path $PSScriptRoot 'preparar.php') $zip.FullName 2>$null
        $ErrorActionPreference = 'Stop'
        $r = ($salida | Out-String) | ConvertFrom-Json
        if (-not $r.ok -and [string]$r.error -like 'Firestore:*') {
            # Firestore caido o sin cuota (429, 13-nov: Mis memorias y Castillo terminaron sin
            # asignar): no es que falte la ficha. El zip queda en Descargas y se suelta el
            # 'en proceso' para que la corrida siguiente lo vuelva a tomar.
            Anotar ('Firestore no responde, ' + $zip.Name + ' se reintenta en la proxima corrida: ' + $r.error)
            $soltar = $zip
            Bajo-Candado {
                $e = Leer-Estado
                $e.hechos = @($e.hechos | Where-Object { -not ($_.zip -eq $soltar.Name -and $_.tam -eq $soltar.Length -and $_.resultado -eq 'en proceso') })
                Guardar-Estado $e
            }
            $zip = $null
            break
        }
        if (-not $r.ok) {
            Anotar ('SIN ASIGNAR ' + $zip.Name + ': ' + $r.error)
            Mover-Zip $zip 'sin-asignar'
            Marcar $zip ('sin asignar: ' + $r.error)
            Avisar 'Demo automatica: zip sin asignar' ($zip.Name + ' - ' + $r.error)
            continue
        }

        # --- Las imagenes a demo\<carpeta>\images ---
        $images = Join-Path $r.carpeta 'images'
        New-Item -ItemType Directory -Force -Path $images | Out-Null
        $tmp = Join-Path $env:TEMP ('demo-auto-' + [guid]::NewGuid().ToString('N'))
        Expand-Archive -LiteralPath $zip.FullName -DestinationPath $tmp -Force
        $copiadas = 0
        Get-ChildItem -LiteralPath $tmp -Recurse -File | Where-Object { $_.Name -match '\.(png|jpe?g|webp)$' -and $_.FullName -notmatch '__MACOSX' } | ForEach-Object {
            $dest = Join-Path $images $_.Name
            if (Test-Path $dest) { $dest = Join-Path $images ($_.BaseName + '-' + $copiadas + $_.Extension) }
            Copy-Item -LiteralPath $_.FullName -Destination $dest
            $copiadas++
        }
        Remove-Item -LiteralPath $tmp -Recurse -Force
        Anotar ('Zip ' + $zip.Name + ' -> ' + $r.slug + ' (prospecto ' + $r.id + '), ' + $copiadas + ' imagenes en demo\' + $r.slug + '\images')

        # --- Claude o GPT: uno y uno (3-nov) ---
        $motor = 'claude'
        if ($Modo -eq 'tomar') {
            $motor = Bajo-Candado {
                $e = Leer-Estado
                $m = if ($e.ultimoMotor -eq 'claude') { 'gpt' } else { 'claude' }
                $m = Motor-De-Turno $m
                $e | Add-Member -NotePropertyName ultimoMotor -NotePropertyValue $m -Force
                Guardar-Estado $e
                $m
            }
        }

        # --- El pedido completo para la sesion ---
        $sesion = Join-Path $Datos ('sesiones\' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $r.slug)
        $pedido = $sesion + '.md'
        $instrucciones = if ($motor -eq 'gpt') { 'instrucciones-gpt.md' } else { 'instrucciones.md' }
        $texto = [IO.File]::ReadAllText((Join-Path $PSScriptRoot $instrucciones), $Utf8) + [IO.File]::ReadAllText($r.pedido, $Utf8)
        [IO.File]::WriteAllText($pedido, $texto, $Utf8)
        $relativo = if ($pedido.StartsWith($Repo + '\')) { $pedido.Substring($Repo.Length + 1).Replace('\', '/') } else { $pedido }

        if ($Modo -eq 'tomar') {
            Anotar ('Tomado por una sesion de Desktop (' + $motor + '): ' + $r.slug + ' (pedido ' + $relativo + ')')
            [pscustomobject]@{ ok = $true; motor = $motor; zip = $zip.Name; id = $r.id; nombre = $r.nombre; slug = $r.slug; pedido = $relativo } | ConvertTo-Json -Compress
            exit 0
        }

        if ($Simular) {
            Anotar ('SIMULADO: no se lanzo Claude. Pedido en ' + $relativo)
            Marcar $zip 'simulado'
            break
        }

        # --- Claude Code sin ventana, Opus en esfuerzo extra ---
        if (-not (Test-Path $Claude)) { throw ('No esta instalado Claude Code en ' + $Claude) }
        $argumentos = '-p "Lee el archivo ' + $relativo + ' y segui sus instrucciones al pie de la letra." ' +
                      '--model ' + $Modelo + ' --effort ' + $Esfuerzo + ' --permission-mode ' + $Permisos + ' --output-format stream-json --verbose'
        Anotar ('Lanzando Claude (' + $Modelo + ', esfuerzo ' + $Esfuerzo + ') para ' + $r.slug)
        $inicio = Get-Date
        $p = Start-Process -FilePath $Claude -ArgumentList $argumentos -WorkingDirectory $Repo -NoNewWindow -Wait -PassThru `
                           -RedirectStandardOutput ($sesion + '.json') -RedirectStandardError ($sesion + '.err.txt')
        $minutos = [math]::Round(((Get-Date) - $inicio).TotalMinutes)
        $final = ''
        try {
            # stream-json: una linea JSON por evento; la del resultado trae "type":"result" (no siempre al principio).
            $lineaFinal = [IO.File]::ReadAllLines($sesion + '.json', $Utf8) | Where-Object { $_ -match '"type":"result"' } | Select-Object -Last 1
            $j = $lineaFinal | ConvertFrom-Json
            $final = (($j.result -split "`n") | Where-Object { $_.Trim() } | Select-Object -Last 1)
        } catch { $final = 'sin respuesta legible (codigo ' + $p.ExitCode + ')' }
        Mover-Zip $zip 'procesados'
        Marcar $zip $final
        Anotar ('Termino ' + $r.slug + ' en ' + $minutos + ' min: ' + $final)
        if ($final -match '^DEMO OK') {
            # Deja prendido "Boceto hecho" en la fila del prospecto (propuestas/<id>.bocetoHecho).
            $ErrorActionPreference = 'Continue'
            $m = (& php (Join-Path $PSScriptRoot 'marcar-boceto.php') $r.id '' $r.slug 2>$null | Out-String)
            $ErrorActionPreference = 'Stop'
            Anotar ('Boceto hecho de ' + $r.slug + ': ' + $m.Trim())
            Avisar ('Demo lista: ' + $r.nombre) $final
        }
        else { Avisar ('Demo con problemas: ' + $r.nombre) $final }
        # sigue el while: toma el proximo zip libre si hay lugar
    }
    if ($Modo -eq 'tomar') {
        $p = Reclamar-Prospecto
        if ($p) {
            $zip = [pscustomobject]@{ Name = $p.zip; Length = 0 }
            [Console]::OutputEncoding = $Utf8
            $ErrorActionPreference = 'Continue'
            $salida = & php (Join-Path $PSScriptRoot 'preparar.php') '--id' $p.id 2>$null
            $ErrorActionPreference = 'Stop'
            $r = ($salida | Out-String) | ConvertFrom-Json
            if (-not $r.ok -and [string]$r.error -like 'Firestore:*') {
                Anotar ('Firestore no responde, el prospecto ' + $p.id + ' se reintenta en la proxima corrida: ' + $r.error)
                Bajo-Candado {
                    $e = Leer-Estado
                    $e.hechos = @($e.hechos | Where-Object { -not ($_.zip -eq $p.zip -and $_.resultado -eq 'en proceso') })
                    Guardar-Estado $e
                }
                $zip = $null
                '{"ok":false}'
                exit 0
            }
            if (-not $r.ok) {
                Anotar ('SIN ASIGNAR prospecto ' + $p.id + ' (' + $p.slug + '): ' + $r.error)
                Marcar $zip ('sin asignar: ' + $r.error)
                Avisar 'Demo automatica: prospecto sin demo' ($p.slug + ' - ' + $r.error)
                $zip = $null
                '{"ok":false}'
                exit 0
            }
            New-Item -ItemType Directory -Force -Path (Join-Path $r.carpeta 'images') | Out-Null
            # Mismo formato que la linea de un zip: Datos-Del-Log la lee para retomar las cortadas.
            Anotar ('Zip ' + $p.zip + ' -> ' + $r.slug + ' (prospecto ' + $r.id + '), sin zip de ChatGPT: fotos de bancos libres')
            $motor = Bajo-Candado {
                $e = Leer-Estado
                $m = if ($e.ultimoMotor -eq 'claude') { 'gpt' } else { 'claude' }
                $m = Motor-De-Turno $m
                $e | Add-Member -NotePropertyName ultimoMotor -NotePropertyValue $m -Force
                Guardar-Estado $e
                $m
            }
            $sesion = Join-Path $Datos ('sesiones\' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $r.slug)
            $pedido = $sesion + '.md'
            $instrucciones = if ($motor -eq 'gpt') { 'instrucciones-gpt.md' } else { 'instrucciones.md' }
            $texto = [IO.File]::ReadAllText((Join-Path $PSScriptRoot $instrucciones), $Utf8) + [IO.File]::ReadAllText($r.pedido, $Utf8)
            [IO.File]::WriteAllText($pedido, $texto, $Utf8)
            $relativo = if ($pedido.StartsWith($Repo + '\')) { $pedido.Substring($Repo.Length + 1).Replace('\', '/') } else { $pedido }
            Anotar ('Tomado por una sesion de Desktop (' + $motor + '): ' + $r.slug + ' (pedido ' + $relativo + ')')
            [pscustomobject]@{ ok = $true; motor = $motor; zip = $p.zip; id = $r.id; nombre = $r.nombre; slug = $r.slug; pedido = $relativo; imagenes = 'bancos' } | ConvertTo-Json -Compress
            exit 0
        }
        '{"ok":false}'
    }
} catch {
    Anotar ('ERROR: ' + $_.Exception.Message)
    Avisar 'Demo automatica: error' $_.Exception.Message
    if ($zip) { try { Marcar $zip ('error: ' + $_.Exception.Message) } catch {} }
    if ($Modo -eq 'tomar') { [pscustomobject]@{ ok = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress }
} finally {
    Remove-Item -LiteralPath (Join-Path $Slots ([string]$PID)) -Force -ErrorAction SilentlyContinue
}

exit 0
