#!/usr/bin/env node
/* GEO (posicionamiento en ChatGPT, Gemini, Perplexity, Claude…) de una web de cliente.
   Pablo, 4-dic-2026: «hacelo en gokywebs y en todas las webs que haya en en proceso y
   mantenimiento» + «que con cada web que pasa a producción se haga también».

   node tools/geo/geo-web.mjs <carpeta del repo> [dominio] [--local]

   Qué hace en la carpeta (no commitea nada):
   1. llms.txt en la raíz: resumen del negocio en texto plano para los asistentes de IA
      (qué es, contacto, zona, horarios, servicios o categorías, preguntas frecuentes y
      páginas). Sale de la web en vivo (https://<dominio>/, sitemap.xml y, en las tiendas,
      api/catalog.php); con --local o si la web no responde, de los archivos del repo.
   2. robots.txt / robots.php: suma los robots de las IA al grupo «User-agent: *» (mismas
      reglas que Google, no abre nada nuevo). No toca nada si ya están.
   3. Avisa (no arregla) si la portada no tiene JSON-LD del negocio: eso va a mano con la
      skill seo-schema-ar, porque el @type y los datos dependen del rubro.

   Sale una línea JSON con lo que hizo, para los rollouts a muchos repos. */
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const LOCAL = args.includes("--local");
const [dir, domArg] = args.filter(a => !a.startsWith("--"));
if (!dir || !existsSync(dir)) { console.error("uso: geo-web.mjs <carpeta> [dominio] [--local]"); process.exit(2); }

const UA = "Mozilla/5.0 (compatible; GokywebsGEO/1.0; +https://gokywebs.com)";
const BOTS_IA = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "DuckAssistBot", "meta-externalagent"];
const leerLocal = f => { const p = join(dir, f); return existsSync(p) && statSync(p).isFile() ? readFileSync(p, "utf8").replace(/^﻿/, "") : ""; };
const avisos = [];

/* ---------- utilidades de HTML (sin dependencias) ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", uuml: "ü", iexcl: "¡", iquest: "¿", middot: "·", ndash: "–", mdash: "—", hellip: "…", laquo: "«", raquo: "»", deg: "°", ordm: "º", ordf: "ª" };
const deent = s => String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);
const texto = s => deent(String(s ?? "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i")); return m ? deent(m[2] ?? m[3]) : ""; };
const meta = (html, key) => { for (const t of html.match(/<meta\b[^>]*>/gi) || []) if ([attr(t, "name"), attr(t, "property")].some(v => v.toLowerCase() === key)) return attr(t, "content").trim(); return ""; };
const limpiarUno = s => String(s ?? "").replace(/\s+/g, " ").trim();
const corto = (s, n = 220) => { s = limpiarUno(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const sinEmojis = s => String(s ?? "").replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s+/g, " ").trim();

async function bajar(url, ms = 25000) {
  if (LOCAL) return null;
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "*/*" }, redirect: "follow", signal: AbortSignal.timeout(ms) });
    if (!r.ok) return null;
    return { url: r.url, body: await r.text(), tipo: r.headers.get("content-type") || "" };
  } catch { return null; }
}

/* ---------- dominio ---------- */
function dominioDelRepo() {
  const idx = leerLocal("index.html") || leerLocal("index.php");
  const can = (idx.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [""])[0];
  const candidatos = [attr(can, "href"), meta(idx, "og:url"), (leerLocal("robots.txt").match(/Sitemap:\s*(\S+)/i) || [])[1],
    (leerLocal("template.config.json").match(/"siteUrl"\s*:\s*"([^"]+)"/) || [])[1], (leerLocal("api/config.php").match(/SITE_URL['"]?\s*,\s*['"]([^'"]+)/) || [])[1]];
  for (const c of candidatos) { const m = String(c || "").match(/^https?:\/\/([^/]+)/i); if (m && !/localhost|vercel\.app|github\.io|gokywebs\.com/i.test(m[1])) return m[1].toLowerCase(); }
  return "";
}

/* ---------- JSON-LD ---------- */
function jsonLd(html) {
  const nodos = [];
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1].trim());
      const pila = Array.isArray(j) ? [...j] : [j];
      while (pila.length) { const n = pila.shift(); if (!n || typeof n !== "object") continue; if (Array.isArray(n["@graph"])) pila.push(...n["@graph"]); nodos.push(n); }
    } catch { avisos.push("JSON-LD que no parsea"); }
  }
  return nodos;
}
const tipos = n => [].concat(n?.["@type"] || []);
const NO_NEGOCIO = new Set(["WebSite", "WebPage", "FAQPage", "Question", "Answer", "BreadcrumbList", "ListItem", "Offer", "OfferCatalog", "Service", "PostalAddress", "GeoCoordinates", "City", "State", "Country", "AdministrativeArea", "Place", "OpeningHoursSpecification", "ContactPoint", "SearchAction", "ItemList", "Product", "AggregateRating", "Review", "ImageObject", "PropertyValue", "TouristTrip", "MedicalTest", "Brand", "Person"]);
function negocioDe(nodos) {
  const cands = nodos.filter(n => tipos(n).some(t => !NO_NEGOCIO.has(t)));
  cands.sort((a, b) => (b.address || b.telephone ? 1 : 0) - (a.address || a.telephone ? 1 : 0));
  return cands[0] || nodos.find(n => tipos(n).includes("Person") && (n.telephone || n.address || n.jobTitle)) || null;
}
const nombre = x => typeof x === "string" ? x : x?.name || "";
function direccion(a) {
  if (!a) return "";
  if (typeof a === "string") return a;
  if (Array.isArray(a)) return a.map(direccion).filter(Boolean).join(" / ");
  return [a.streetAddress, a.addressLocality, a.addressRegion].filter(Boolean).map(limpiarUno).filter((v, i, l) => l.indexOf(v) === i).join(", ");
}
function zonas(a) {
  const l = [].concat(a || []).map(z => typeof z === "string" ? z : z?.name || (z?.["@type"] === "GeoCircle" ? "" : "")).filter(Boolean);
  return [...new Set(l.map(limpiarUno))];
}
const DIAS = { Monday: "lunes", Tuesday: "martes", Wednesday: "miércoles", Thursday: "jueves", Friday: "viernes", Saturday: "sábado", Sunday: "domingo", Mo: "lunes", Tu: "martes", We: "miércoles", Th: "jueves", Fr: "viernes", Sa: "sábado", Su: "domingo" };
const ORDEN = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
function dias(lista) {
  const d = lista.map(x => DIAS[String(x).replace(/^https?:\/\/schema\.org\//, "")] || x).filter(x => ORDEN.includes(x)).sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b));
  if (d.length >= 3 && d.every((x, i) => i === 0 || ORDEN.indexOf(x) === ORDEN.indexOf(d[i - 1]) + 1)) return `${d[0]} a ${d.at(-1)}`;
  return d.join(", ");
}
function horarios(n) {
  const out = [];
  for (const h of [].concat(n?.openingHoursSpecification || [])) {
    const d = dias([].concat(h.dayOfWeek || []));
    if (d && h.opens && h.closes) out.push(`${d} de ${h.opens.slice(0, 5)} a ${h.closes.slice(0, 5)}`);
  }
  if (!out.length) for (const s of [].concat(n?.openingHours || [])) out.push(String(s).replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, m => DIAS[m]));
  return out;
}
function ofertas(nodos, neg) {
  const nombres = [];
  const agregar = (x, desc) => { const n = limpiarUno(nombre(x)); if (n && n.length < 90) nombres.push({ n, d: limpiarUno(desc || x?.description || "") }); };
  const recorrerCatalogo = c => { for (const it of [].concat(c?.itemListElement || [])) { if (it?.itemOffered) agregar(it.itemOffered, it.itemOffered.description || it.description); else if (it?.["@type"] === "OfferCatalog") { agregar(it); recorrerCatalogo(it); } else agregar(it); } };
  if (neg?.hasOfferCatalog) recorrerCatalogo(neg.hasOfferCatalog);
  for (const o of [].concat(neg?.makesOffer || [])) agregar(o.itemOffered || o, (o.itemOffered || o).description);
  if (!nombres.length) for (const n of nodos) if (tipos(n).includes("Service") && n.name) agregar(n);
  const vistos = new Set();
  return nombres.filter(x => !vistos.has(x.n.toLowerCase()) && vistos.add(x.n.toLowerCase()));
}
/* Sin servicios en el JSON-LD: las tarjetas (h3 + párrafo) de la sección de servicios de la portada. */
function serviciosDelHtml(html) {
  const out = [];
  const re = /<(section|div)\b([^>]*)>/gi;
  let m;
  while ((m = re.exec(html))) {
    if (!/\b(id|class)=["'][^"']*\b(servicios?|services?|tratamientos?|estudios|especialidades|trabajos|soluciones|productos|que-hacemos|qu[eé]-hacemos|prestaciones|terapias|cursos|propuestas?|planes|coberturas)\b/i.test(m[2])) continue;
    const resto = html.slice(m.index);
    const fin = resto.search(/<\/section>/i);
    const bloque = fin > 0 ? resto.slice(0, fin) : resto.slice(0, 20000);
    for (const h of bloque.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>\s*(?:<[^>]+>\s*)*?<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
      const n = sinEmojis(texto(h[1])), d = sinEmojis(texto(h[2]));
      if (n.length > 2 && n.length < 90 && !out.some(x => x.n === n)) out.push({ n, d });
    }
    if (out.length >= 3) break;
  }
  return out.slice(0, 20);
}

function faqs(nodos, html) {
  const out = [];
  for (const n of nodos) if (tipos(n).includes("FAQPage")) for (const q of [].concat(n.mainEntity || [])) {
    const a = q?.acceptedAnswer?.text; if (q?.name && a) out.push({ q: texto(q.name), a: texto(a) });
  }
  if (!out.length) for (const m of html.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)) {
    const q = texto(m[1]), a = texto(m[2]); if (q.length > 8 && a.length > 8 && /\?/.test(q)) out.push({ q, a });
  }
  return out.slice(0, 12);
}

/* ---------- contacto desde el HTML ---------- */
function telFormato(d) {
  d = String(d).replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("54")) return "+" + d;
  if (d.length === 10) return "+549" + d;
  return "+" + d;
}
function contacto(html) {
  const wa = (html.match(/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=|whatsapp\.com\/send\/?\?phone=)(\d{8,15})/i) || [])[1] || "";
  const tel = (html.match(/href=["']tel:([+\d\s()-]{8,20})["']/i) || [])[1] || "";
  const mails = [...html.matchAll(/mailto:([^"'?\s>]+@[^"'?\s>]+)/gi)].map(m => deent(m[1]).toLowerCase()).filter(m => !/gokywebs|example|tuemail|correo@/.test(m));
  const redes = {};
  for (const m of html.matchAll(/href=["'](https?:\/\/(?:www\.)?(instagram|facebook|tiktok|youtube|linkedin)\.com\/[^"'\s]+)["']/gi)) {
    const u = deent(m[1]).replace(/\?.*$/, "");
    if (!/gokywebs|sharer|share\.php|\/p\/|\/reel\//i.test(u) && !redes[m[2].toLowerCase()]) redes[m[2].toLowerCase()] = u;
  }
  return { wa, tel, email: mails[0] || "", redes };
}

/* ---------- páginas ---------- */
function locsDeSitemap(xml) { return [...String(xml || "").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => deent(m[1])); }
function tituloLocal(path) {
  const cand = path.endsWith("/") ? [path.slice(1) + "index.html", path.slice(1) + "index.php"] : [path.slice(1), path.slice(1) + ".html"];
  for (const c of cand) { const h = leerLocal(c || "index.html"); if (h) { const t = texto((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]); const d = meta(h, "description"); if (t) return { t, d }; } }
  return null;
}

/* ---------- robots ---------- */
function parchearRobots() {
  const bloque = BOTS_IA.map(b => `User-agent: ${b}`);
  for (const f of ["robots.txt", "robots.php"]) {
    const p = join(dir, f);
    if (!existsSync(p)) continue;
    let s = readFileSync(p, "utf8");
    if (/GPTBot/i.test(s)) return { robots: f, cambio: false };
    let nuevo;
    if (f === "robots.txt") {
      const bom = s.startsWith("﻿") ? "﻿" : ""; s = s.replace(/^﻿/, "");
      const eol = s.includes("\r\n") ? "\r\n" : "\n";
      if (!/^User-agent:\s*\*\s*$/im.test(s)) { avisos.push("robots.txt sin «User-agent: *»"); return { robots: f, cambio: false }; }
      nuevo = bom + s.replace(/^User-agent:\s*\*\s*$/im, m => ["# Buscadores y asistentes con IA: mismas reglas que el resto (ver /llms.txt).", m.trim(), ...bloque].join(eol));
    } else {
      if (!/User-agent: \*\\n/.test(s)) { avisos.push("robots.php con otra forma"); return { robots: f, cambio: false }; }
      nuevo = s.replace(/User-agent: \*\\n/, `User-agent: *\\n${bloque.join("\\n")}\\n`);
    }
    if (nuevo !== s) { writeFileSync(p, nuevo); return { robots: f, cambio: true }; }
    return { robots: f, cambio: false };
  }
  // Sin robots: uno básico (estático; si el sitio tiene sitemap lo nombra).
  return { robots: null, cambio: false };
}

/* ---------- armado ---------- */
async function main() {
  const dominio = (domArg || dominioDelRepo()).replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  if (!dominio) { console.log(JSON.stringify({ dir, error: "sin dominio" })); process.exit(1); }
  let base = `https://${dominio}`;
  const vivo = await bajar(base + "/");
  if (vivo) { const m = vivo.url.match(/^(https?:\/\/[^/]+)/); if (m) base = m[1]; }
  let html = vivo?.body || "";
  let fuente = "vivo";
  if (!html || html.length < 800 || /<title>[^<]*((web|sitio|p[aá]gina) en mantenimiento|suspendid|parked|default page)/i.test(html)) { html = leerLocal("index.html"); fuente = "repo"; }
  if (!html) { console.log(JSON.stringify({ dir, dominio, error: "sin portada" })); process.exit(1); }

  const nodos = jsonLd(html);
  const neg = negocioDe(nodos);
  if (!neg) avisos.push("portada sin JSON-LD del negocio");
  const c = contacto(html);
  const esTienda = existsSync(join(dir, "api", "catalog.php")) && existsSync(join(dir, "producto.php"));
  let cat = null;
  if (esTienda) { const r = await bajar(base + "/api/catalog.php"); try { cat = r ? JSON.parse(r.body) : null; } catch { cat = null; } }
  const cfg = cat?.config || {};

  const titulo = texto((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
  const nom = sinEmojis(limpiarUno(cfg.nombreTienda || nombre(neg) || meta(html, "og:site_name") || titulo.split(/\s[|–—-]\s/)[0]));
  const desc = limpiarUno(meta(html, "description") || neg?.description || meta(html, "og:description"));
  const h1 = texto((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]);

  const L = [];
  L.push(`# ${nom}`, "");
  L.push(`> ${sinEmojis(desc || h1 || titulo)}`, "");
  const rubro = tipos(neg).filter(t => !NO_NEGOCIO.has(t)).join(", ");
  const intro = [];
  if (h1 && h1.toLowerCase() !== nom.toLowerCase() && !desc.toLowerCase().includes(h1.toLowerCase().slice(0, 30))) intro.push(sinEmojis(corto(h1, 160)) + ".");
  intro.push(`Sitio oficial: ${base}/`);
  L.push(intro.join(" ").replace(/\s+\./g, ".").replace(/([.!?…])\./g, "$1"), "");

  // Datos del negocio
  const datos = [];
  if (rubro) datos.push(`- Tipo de negocio (schema.org): ${rubro}`);
  const dir1 = direccion(neg?.address) || (cfg.direccion ? limpiarUno(cfg.direccion) : "");
  if (dir1) datos.push(`- ${neg?.address?.streetAddress ? "Dirección" : "Ubicación"}: ${dir1}`);
  const zs = zonas(neg?.areaServed).filter(z => !/^(AR|ARG)$/i.test(z));
  if (zs.length) datos.push(`- Zona que atiende: ${zs.slice(0, 25).map(z => z.replace(/,\s*(Buenos Aires|Provincia de Buenos Aires|Argentina)$/i, "")).join("; ")}${zs.length > 25 ? ` y ${zs.length - 25} localidades más` : ""}`);
  const hs = horarios(neg); if (hs.length) datos.push(`- Horarios: ${hs.join("; ")}`);
  const waNum = c.wa || cfg.whatsapp || "";
  if (waNum) datos.push(`- WhatsApp: ${telFormato(waNum)} (https://wa.me/${telFormato(waNum).replace("+", "")})`);
  const telLd = neg?.telephone ? telFormato(neg.telephone) : c.tel ? telFormato(c.tel) : "";
  if (telLd && telLd.replace(/\D/g, "") !== telFormato(waNum).replace(/\D/g, "")) datos.push(`- Teléfono: ${telLd}`);
  const mail = neg?.email || cfg.email || c.email; if (mail) datos.push(`- Email: ${String(mail).replace(/^mailto:/, "")}`);
  const redes = { ...c.redes };
  for (const s of [].concat(neg?.sameAs || [])) { const m = String(s).match(/(instagram|facebook|tiktok|youtube|linkedin)\.com/i); if (m && !redes[m[1].toLowerCase()]) redes[m[1].toLowerCase()] = s; }
  for (const [k, u] of Object.entries(redes)) datos.push(`- ${k[0].toUpperCase() + k.slice(1)}: ${u}`);
  if (esTienda && cat) {
    const pagos = [];
    if (cfg.mercadoPagoDisponible) pagos.push("Mercado Pago (tarjetas de crédito y débito)");
    for (const p of [].concat(cfg.pasarelasDisponibles || [])) if (typeof p === "string" && !/mercado/i.test(p)) pagos.push(p);
    if (cfg.transferenciaDisponible) pagos.push("transferencia bancaria");
    if (cfg.efectivoRetiro) pagos.push("efectivo al retirar");
    if (pagos.length) datos.push(`- Medios de pago: ${pagos.join(", ")}`);
    const entrega = [];
    if (cfg.tarifas || cfg.textoEnvios) entrega.push("envío a domicilio");
    if (cfg.retiroDisponible) entrega.push("retiro" + (cfg.retiroTexto ? ` (${limpiarUno(cfg.retiroTexto)})` : ""));
    if (cfg.coordinarDisponible) entrega.push("entrega a coordinar por WhatsApp");
    if (cfg.internacional?.activo) entrega.push("envíos internacionales");
    if (entrega.length) datos.push(`- Entregas: ${entrega.join(", ")}${cfg.tiempoEntregaEstimado ? ` (tiempo estimado: ${limpiarUno(cfg.tiempoEntregaEstimado)})` : ""}`);
    if (cfg.textoEnvios) datos.push(`- Envíos: ${corto(cfg.textoEnvios, 260)}`);
    datos.push("- Compra online en la web, precios en pesos argentinos (ARS).");
  }
  if (datos.length) L.push("## Datos del negocio", "", ...datos, "");

  // Servicios / productos
  if (esTienda && cat) {
    const cats = [].concat(cat.categories || []).filter(x => x && x.activo !== false && x.nombre);
    if (cats.length) {
      L.push("## Categorías de productos", "");
      for (const k of cats.slice(0, 40)) {
        const subs = [].concat(k.subcategorias || []).filter(s => s?.activo !== false && s?.nombre).map(s => limpiarUno(s.nombre));
        const extra = [k.subtitulo ? corto(k.subtitulo, 160) : "", subs.length ? `Incluye: ${subs.slice(0, 12).join(", ")}.` : ""].filter(Boolean).join(" ");
        L.push(`- [${limpiarUno(k.nombre)}](${base}/catalogo.html?cat=${encodeURIComponent(k.id)})${extra ? ": " + extra : ""}`);
      }
      L.push("");
    }
    const prods = [].concat(cat.products || []).filter(p => p?.activo !== false && p?.slug && p?.nombre);
    const dest = [...prods.filter(p => p.destacado), ...prods.filter(p => !p.destacado)].slice(0, 25);
    if (dest.length) {
      L.push("## Algunos productos", "", `Precios y stock actualizados en ${base}/catalogo.html (el catálogo completo tiene ${cat.totalProducts || prods.length} productos).`, "");
      for (const p of dest) L.push(`- [${limpiarUno(p.nombre)}](${base}/producto/${p.slug})${p.marca ? ` — ${limpiarUno(p.marca)}` : ""}`);
      L.push("");
    }
  } else {
    let of = ofertas(nodos, neg);
    if (!of.length) of = serviciosDelHtml(html);
    if (of.length) {
      L.push("## Servicios", "");
      for (const o of of.slice(0, 30)) L.push(`- ${o.n}${o.d && o.d.toLowerCase() !== o.n.toLowerCase() ? ": " + corto(o.d, 200) : ""}`);
      L.push("");
    } else avisos.push("sin lista de servicios");
  }

  const fq = faqs(nodos, html);
  if (fq.length) { L.push("## Preguntas frecuentes", ""); for (const f of fq) L.push(`- **${f.q}** ${corto(f.a, 420)}`); L.push(""); }

  // Páginas
  let locs = [];
  const sm = await bajar(base + "/sitemap.xml");
  if (sm && /<urlset/i.test(sm.body)) locs = locsDeSitemap(sm.body);
  else if (leerLocal("sitemap.xml")) locs = locsDeSitemap(leerLocal("sitemap.xml"));
  const paginas = [];
  const vistos = new Set();
  for (const u of locs) {
    let p; try { p = new URL(u); } catch { continue; }
    if (/\/producto\//.test(p.pathname) || (p.search && !/^\?cat=/.test(p.search))) continue;
    if (esTienda && /^\?cat=/.test(p.search)) continue; // ya están en Categorías
    const url = base + p.pathname + p.search;
    if (vistos.has(url)) continue; vistos.add(url);
    const tl = tituloLocal(p.pathname);
    const legal = /terminos|privacidad|cambios|arrepentimiento|legal/i.test(p.pathname);
    let t = tl?.t || (p.pathname === "/" ? "Inicio" : decodeURIComponent(p.pathname.replace(/\/$/, "").split("/").pop().replace(/\.(html|php)$/, "").replace(/-/g, " ")));
    t = sinEmojis(t.split(/\s[|–—]\s/)[0]);
    const NOMBRES = { "/": "Inicio", terminos: "Términos y condiciones", privacidad: "Política de privacidad", cambios: "Cambios y devoluciones", arrepentimiento: "Botón de arrepentimiento", catalogo: "Catálogo" };
    const clave = p.pathname === "/" ? "/" : p.pathname.replace(/\/$/, "").split("/").pop().replace(/\.(html|php)$/, "");
    if (NOMBRES[clave] && (clave === "/" || !tl?.t || tl.t.toLowerCase() === clave)) t = NOMBRES[clave];
    paginas.push({ url, t: t[0].toUpperCase() + t.slice(1), d: legal ? "" : sinEmojis(tl?.d || ""), legal });
  }
  if (!paginas.length) paginas.push({ url: base + "/", t: "Inicio", d: "", legal: false });
  const principales = paginas.filter(p => !p.legal), legales = paginas.filter(p => p.legal);
  L.push("## Páginas", "");
  for (const p of principales.slice(0, 40)) L.push(`- [${p.t}](${p.url})${p.d && p.url !== base + "/" ? ": " + corto(p.d, 180) : ""}`);
  if (esTienda && (existsSync(join(dir, "catalogo.php")) || existsSync(join(dir, "catalogo.html"))) && !principales.some(p => /\/catalogo\.html$/.test(p.url))) L.push(`- [Catálogo](${base}/catalogo.html)`);
  L.push("");
  if (legales.length) { L.push("## Optional", ""); for (const p of legales) L.push(`- [${p.t}](${p.url})`); L.push(""); }

  const salida = L.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  const previo = leerLocal("llms.txt");
  const cambioLlms = previo !== salida;
  if (cambioLlms) writeFileSync(join(dir, "llms.txt"), salida);
  const rb = parchearRobots();
  console.log(JSON.stringify({ dir, dominio: base, fuente, tienda: esTienda, llms: cambioLlms ? (previo ? "actualizado" : "nuevo") : "igual", robots: rb, lineas: salida.split("\n").length, avisos }));
}
main().catch(e => { console.log(JSON.stringify({ dir, error: String(e?.message || e) })); process.exit(1); });
