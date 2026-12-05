/* Gokywebs - zips de ChatGPT (Pablo, 29-oct: «que los zips se descarguen solos
 * en la carpeta Descargas»).
 *
 * La tarea de ChatGPT «Gokywebs Copiar 10» corre en la nube y deja cada zip como
 * un link «Descargar ZIP» (sandbox:/...zip) en un chat con ese título. Cada 5
 * minutos esto busca esos links en los chats de los últimos días y baja los
 * nuevos a Descargas con la sesión de Pablo, con las mismas llamadas que hace la
 * página al tocar el link. Solo lee: no toca nada en ChatGPT.
 *
 * Corre en el Chrome de siempre porque ChatGPT frena a los Chrome manejados por
 * un programa. Primero prueba desde acá; si ChatGPT no responde, lo hace dentro
 * de una pestaña de chatgpt.com (abre una en segundo plano y la cierra).
 *
 * Después, tools/chatgpt-zips/subir.py (tarea de Windows) sube cada zip a la
 * ficha del prospecto en el admin: el nombre trae el id (Negocio_<id>.zip).
 */

const TITULO = 'Copiar 10';
const DIAS = 3;
// 4-dic: a veces ChatGPT no da el zip («No se pudo descargar… Vuelve a intentarlo
// más tarde»): algunos vencen a la media hora y otros vuelven a andar después.
// Por eso revisa cada 5 min y sigue probando un zip que falla durante 12 horas
// (el 4-dic, con un tope de 3 intentos, se perdieron los de toda la noche).
const CADA = 5;
const REINTENTAR_HORAS = 12;
const AVISO_MIN = 30; // un zip que falla hace más que esto se muestra en la insignia.

chrome.runtime.onInstalled.addListener(() => chrome.alarms.create('revisar', { periodInMinutes: CADA, delayInMinutes: 0.2 }));
chrome.runtime.onStartup.addListener(() => chrome.alarms.create('revisar', { periodInMinutes: CADA, delayInMinutes: 1 }));
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'revisar') revisar(); });
chrome.action.onClicked.addListener(() => revisar());
// «Ver demo» del admin en una pestaña de fondo, al lado de la del admin (11-nov, admin-fondo.js).
chrome.runtime.onMessage.addListener((msg, sender) => {
  const url = msg && msg.abrirFondo;
  if (typeof url !== 'string' || !/^https:\/\/(www\.)?gokywebs\.com\//.test(url) || !sender.tab) return;
  chrome.tabs.create({ url, active: false, index: sender.tab.index + 1, windowId: sender.tab.windowId });
});

/* Corre igual desde el service worker (base = https://chatgpt.com) o dentro de
 * la página (base = ''): por eso no usa nada de afuera. Devuelve el token y,
 * para cada zip que no está en `hechos`, su link temporal y su nombre. */
async function buscar(base, titulo, desde, hechos, saltear) {
  const s = await fetch(base + '/api/auth/session', { credentials: 'include' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  if (!s.accessToken) return { sinSesion: true };
  const h = { Authorization: 'Bearer ' + s.accessToken };
  const chats = [];
  for (let offset = 0; offset < 300; offset += 100) {
    const r = await fetch(`${base}/backend-api/conversations?offset=${offset}&limit=100&order=updated`, { headers: h, credentials: 'include' });
    if (!r.ok) return { error: 'conversations HTTP ' + r.status };
    const items = (await r.json()).items || [];
    let viejo = false;
    for (const c of items) {
      const t = Date.parse(c.update_time) / 1000 || Number(c.update_time) || 0;
      if (t < desde) { viejo = true; continue; }
      if ((c.title || '').includes(titulo)) chats.push(c.id);
    }
    if (viejo || items.length < 100) break;
  }
  const zips = [];
  const vencidos = [];
  for (const cid of chats) {
    const r = await fetch(`${base}/backend-api/conversation/${cid}`, { headers: h, credentials: 'include' });
    if (!r.ok) continue;
    const c = await r.json();
    for (const n of Object.values(c.mapping || {})) {
      const m = n.message;
      const rol = m?.author?.role;
      if (!m || rol === 'user' || rol === 'system' || (m.create_time || 0) < desde) continue;
      // 4-dic: el link ya no viene solo en mensajes de texto (ahora traen las
      // imágenes adentro): se busca en todo el mensaje, contenido y metadatos.
      const texto = JSON.stringify({ c: m.content, md: m.metadata || {} });
      const rutas = new Set();
      for (const k of texto.matchAll(/sandbox:([^\s)\]"'\\]+?\.zip)/g)) rutas.add(k[1]);
      for (const ruta of rutas) {
        // Los «Descargar todas» y los que juntan varios pedidos (Gokywebs_Siete_Pedidos.zip)
        // repiten los zips de cada negocio, que traen el id de 20 letras en el nombre.
        const archivo = ruta.split('/').pop();
        if (/Descargar_todas/i.test(archivo) || !/_[A-Za-z0-9]{20}\.zip$/.test(archivo) || hechos.includes(ruta)) continue;
        if (saltear.includes(ruta)) continue;
        const d = await fetch(`${base}/backend-api/conversation/${cid}/interpreter/download?download_intent=true&message_id=${m.id}&sandbox_path=${encodeURIComponent(ruta)}`,
                              { headers: h, credentials: 'include' }).then(x => x.ok ? x.json() : {}).catch(() => ({}));
        if (d.download_url) zips.push({ ruta, url: d.download_url, nombre: d.file_name || archivo });
        else vencidos.push(ruta);
      }
    }
  }
  return { token: s.accessToken, zips, vencidos };
}

async function buscarEnPestana(args) {
  let tab = (await chrome.tabs.query({ url: 'https://chatgpt.com/*' }))[0];
  const propia = !tab;
  if (propia) {
    tab = await chrome.tabs.create({ url: 'https://chatgpt.com/', active: false });
    await new Promise(listo => {
      const fin = setTimeout(listo, 30000);
      chrome.tabs.onUpdated.addListener(function oir(id, info) {
        if (id === tab.id && info.status === 'complete') { chrome.tabs.onUpdated.removeListener(oir); clearTimeout(fin); listo(); }
      });
    });
    await new Promise(r => setTimeout(r, 3000));
  }
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func: buscar, args: ['', ...args] });
    return r?.result || { error: 'sin resultado de la pestaña' };
  } finally {
    if (propia) chrome.tabs.remove(tab.id).catch(() => {});
  }
}

// chrome.downloads.download vuelve al empezar la descarga, no al terminar: si
// después se corta (link vencido, 403), se saca de `hechos` para reintentar.
chrome.downloads.onChanged.addListener(async ({ id, state }) => {
  if (!state || (state.current !== 'interrupted' && state.current !== 'complete')) return;
  const st = await chrome.storage.local.get(['hechos', 'enCurso']);
  const enCurso = st.enCurso || {};
  const ruta = enCurso[id];
  if (!ruta) return;
  delete enCurso[id];
  const hechos = st.hechos || {};
  if (state.current === 'interrupted') {
    delete hechos[ruta];
    console.warn('Descarga cortada, se reintenta:', ruta);
  }
  await chrome.storage.local.set({ hechos, enCurso });
});

let corriendo = false;
async function revisar() {
  if (corriendo) return;
  corriendo = true;
  try {
    const st = await chrome.storage.local.get(['hechos', 'desde', 'fallidos', 'enCurso']);
    const hechos = st.hechos || {};
    const fallidos = st.fallidos || {};
    const enCurso = st.enCurso || {};
    // Las que se cortaron antes de quedar anotadas en enCurso (carrera con onChanged).
    for (const [id, ruta] of Object.entries(enCurso)) {
      const [d] = await chrome.downloads.search({ id: Number(id) }).catch(() => []);
      if (d && d.state === 'in_progress') continue;
      if (d && d.state === 'interrupted') delete hechos[ruta];
      delete enCurso[id];
    }
    // La primera vez solo cuentan las últimas 12 horas: lo anterior ya lo bajó Pablo a mano.
    let desde = st.desde;
    if (!desde) { desde = Date.now() / 1000 - 12 * 3600; await chrome.storage.local.set({ desde }); }
    const ahora = Date.now();
    const saltear = Object.entries(fallidos).filter(([, v]) => ahora - (v.t0 || v.t) > REINTENTAR_HORAS * 3600000).map(([k]) => k);
    const args = [TITULO, Math.max(desde, ahora / 1000 - DIAS * 86400), Object.keys(hechos), saltear];

    let res = await buscar('https://chatgpt.com', ...args).catch(e => ({ error: String(e) }));
    if (res.sinSesion || res.error) res = await buscarEnPestana(args).catch(e => ({ error: String(e) }));
    if (res.sinSesion) return estado('Sin sesión de ChatGPT en este Chrome', '!');
    if (res.error) return estado('Error: ' + res.error, '!');

    let bajados = 0;
    for (const z of res.zips) {
      const url = z.url.startsWith('http') ? z.url : 'https://chatgpt.com' + z.url;
      const nombre = z.nombre.replace(/[<>:"/\\|?*\x00-\x1f]+/g, '_');
      try {
        const id = await chrome.downloads.download({ url, filename: nombre, conflictAction: 'uniquify', saveAs: false,
                                                     headers: [{ name: 'Authorization', value: 'Bearer ' + res.token }] });
        hechos[z.ruta] = Date.now();
        delete fallidos[z.ruta];
        enCurso[id] = z.ruta;
        bajados++;
      } catch (e) {
        console.warn('No se pudo bajar', nombre, e);
      }
    }
    // El link está pero ChatGPT no da el archivo: se vuelve a probar en la próxima vuelta.
    const vencidos = res.vencidos || [];
    for (const r of vencidos) fallidos[r] = { n: (fallidos[r]?.n || 0) + 1, t0: fallidos[r]?.t0 || fallidos[r]?.t || ahora, t: ahora };
    const perdidos = vencidos.filter(r => ahora - fallidos[r].t0 > AVISO_MIN * 60000).map(r => r.split('/').pop());
    // Lo de más de 30 días ya no aparece en la búsqueda: se olvida.
    for (const [k, t] of Object.entries(hechos)) if (Date.now() - t > 30 * 86400000) delete hechos[k];
    for (const [k, v] of Object.entries(fallidos)) if (Date.now() - v.t > 30 * 86400000) delete fallidos[k];
    await chrome.storage.local.set({ hechos, fallidos, enCurso });
    let texto = bajados ? `Bajé ${bajados} zip${bajados > 1 ? 's' : ''} a Descargas` : 'Sin zips nuevos';
    if (perdidos.length) {
      console.warn('ChatGPT no da estos zips (se sigue probando hasta 12 h):', perdidos);
      texto += `. ChatGPT no da: ${perdidos.join(', ')}`;
    }
    estado(texto, bajados ? String(bajados) : (perdidos.length ? '!' : ''));
  } finally {
    corriendo = false;
  }
}

function estado(texto, insignia) {
  const hora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  chrome.action.setTitle({ title: `Zips de ChatGPT (${hora}): ${texto}. Tocá para revisar ahora.` });
  chrome.action.setBadgeText({ text: insignia });
  chrome.action.setBadgeBackgroundColor({ color: insignia === '!' ? '#DC2626' : '#16A34A' });
  chrome.storage.local.set({ ultimo: { hora, texto } });
}
