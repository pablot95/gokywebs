/* «Ver demo» en el admin sin cambiar de pestaña (Pablo, 11-nov: "que se siga
 * abriendo en otra pestaña, pero yo quedarme donde estoy").
 *
 * Una página no puede abrir una pestaña de fondo (target=_blank siempre la trae
 * al frente); una extensión sí. Este script avisa al admin que está
 * (data-goky-fondo="1") y le pasa al service worker los links que el admin le
 * manda por postMessage. Sin la extensión, el admin abre el link como siempre.
 */
document.documentElement.dataset.gokyFondo = '1';
window.addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin) return;
  const url = e.data && e.data.gokyAbrirFondo;
  if (typeof url !== 'string' || !/^https:\/\/(www\.)?gokywebs\.com\//.test(url)) return;
  // 5-dic: al recargar la extensión, este script queda desconectado en las
  // pestañas del admin ya abiertas («Extension context invalidated») y el link
  // no abría nada. Entonces se abre en otra pestaña como siempre, y los clics
  // siguientes ya no pasan por acá (hasta recargar el admin).
  try {
    if (!chrome.runtime?.id) throw new Error('extensión recargada');
    chrome.runtime.sendMessage({ abrirFondo: url }).catch(() => {});
  } catch {
    document.documentElement.dataset.gokyFondo = '0';
    window.open(url, '_blank');
  }
});
