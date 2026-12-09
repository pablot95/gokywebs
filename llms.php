<?php
/* /llms.txt de gokywebs.com (reescrito acá por .htaccess): resumen para los asistentes con IA
 * (ChatGPT, Claude, Perplexity, Gemini…). Pablo, 4-dic-2026: posicionamiento GEO.
 * Los trabajos salen de portfolio/catalogo-online.json, así una web que se da de baja y se saca
 * del portfolio también deja de aparecer acá. Sin precios: cambian seguido y los da el WhatsApp. */
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: public, max-age=3600');

$webs = json_decode((string)@file_get_contents(__DIR__ . '/portfolio/catalogo-online.json'), true);
if (!is_array($webs)) $webs = [];

$RUBROS = [
    'salud' => 'Salud y bienestar', 'educacion' => 'Educación y cursos online', 'servicios' => 'Servicios',
    'legales' => 'Estudios jurídicos, contables y gestorías', 'moda' => 'Moda e indumentaria', 'industria' => 'Industria y construcción',
    'comercios' => 'Comercios y distribuidoras', 'belleza' => 'Belleza y estética', 'arte' => 'Arte y cultura',
    'inmobiliaria' => 'Inmobiliarias', 'gastronomia' => 'Gastronomía', 'tecnologia' => 'Tecnología',
    'deportes' => 'Deportes', 'hogar' => 'Hogar y deco', 'automotor' => 'Automotor', 'turismo' => 'Turismo', 'finanzas' => 'Finanzas y seguros',
];
$TIPOS = ['ecommerce' => 'tienda online', 'elearning' => 'plataforma de cursos', 'inmobiliaria' => 'web inmobiliaria', 'landing' => 'sitio profesional', 'noticias' => 'portal de noticias'];

$porRubro = [];
foreach ($webs as $w) {
    if (!is_array($w) || empty($w['url']) || empty($w['nombre'])) continue;
    $porRubro[(string)($w['rubro'] ?? 'servicios')][] = $w;
}
uksort($porRubro, static fn($a, $b) => count($porRubro[$b]) <=> count($porRubro[$a]) ?: strcmp($a, $b));
$total = count($webs);

echo <<<TXT
# GokyWebs

> Estudio de diseño y desarrollo web de Argentina. Hace sitios profesionales (landing pages), tiendas online con Mercado Pago, plataformas de cursos, webs inmobiliarias y desarrollos a medida para pymes, comercios y profesionales de todo el país. Cada web se diseña a medida del negocio, sin plantillas, y se entrega publicada con dominio y hosting.

Sitio oficial: https://www.gokywebs.com/ · Atención por WhatsApp: +54 9 11 4068-8675 (https://wa.me/5491140688675) · Instagram: https://www.instagram.com/gokywebs.net

## Qué hace GokyWebs

- Sitio profesional (landing page): el negocio en una página pensada para convertir visitas en consultas por WhatsApp. Ideal para servicios, oficios, turnos y profesionales (salud, abogados, contadores, gestorías, construcción, fletes, técnicos).
- Tienda online: catálogo, carrito, envíos y pagos con Mercado Pago y transferencia, con panel propio para cargar productos, precios y stock. Sin comisiones de marketplace.
- Plataforma de cursos online: venta de cursos, membresías y aula virtual con videos y material descargable.
- Web inmobiliaria: buscador de propiedades con fichas, fotos y consulta por WhatsApp, con panel para cargarlas.
- Web a medida: reservas, turnos, sistemas internos, membresías y lo que el negocio necesite.
- En todas: diseño a medida y adaptado al celular, publicada con dominio propio, hosting y certificado SSL, y preparada para aparecer en Google (SEO) y en los asistentes con IA (GEO). Con el plan anual o mensual, además, mantenimiento y monitoreo.

## Cómo se trabaja

1. El cliente escribe por WhatsApp y cuenta de su negocio.
2. Mira trabajos reales y modelos de web, y elige una o dos estructuras que le gusten.
3. Recibe el presupuesto: pago único, plan anual o plan mensual (los precios están en pesos argentinos y se pasan por WhatsApp).
4. GokyWebs arma la web, la publica con su dominio y la mantiene.

Atiende a todo el país de forma remota. Las webs están en español rioplatense y pensadas para el público argentino.

## Preguntas frecuentes

- ¿Cuánto cuesta una página web? Depende del tipo de web. La misma web se puede pagar con el plan mensual (sin pago inicial, por suscripción de Mercado Pago), con el plan anual o con un pago único. El presupuesto exacto se pasa por WhatsApp.
- ¿Qué incluye? Diseño a medida adaptado al celular, certificado SSL, preparación para Google y para asistentes con IA, panel para editar textos e imágenes, hosting y dominio .com.ar.
- ¿El cliente puede editar su web? Sí, con su panel de administración, sin costo extra. En las tiendas también carga productos, precios y stock.
- ¿Las tiendas cobran con Mercado Pago? Sí, con Mercado Pago y transferencia, directo a la cuenta del negocio y sin comisiones de marketplace.
- ¿El plan mensual tiene permanencia? No, se cancela cuando se quiera. Mientras está activo incluye hosting, dominio, soporte por WhatsApp, copia de seguridad, arreglo de errores y un cambio por mes.
- ¿Trabajan en todo el país? Sí, de forma remota con negocios y profesionales de toda la Argentina.
- Condiciones completas: https://www.gokywebs.com/terminos/

## Páginas

- [Inicio](https://www.gokywebs.com/): qué hace GokyWebs, trabajos destacados y cómo pedir presupuesto.
- [Portfolio](https://www.gokywebs.com/portfolio/): todos los trabajos entregados, filtrables por tipo de web y rubro.
- [Modelos de web](https://www.gokywebs.com/modelos/): estructuras de página para elegir antes de empezar.
- [English](https://www.gokywebs.com/en/): versión en inglés.


TXT;

if ($porRubro) {
    echo "## Trabajos publicados ({$total} webs en línea, por rubro)\n\n";
    foreach ($porRubro as $rubro => $lista) {
        echo '### ' . ($RUBROS[$rubro] ?? ucfirst($rubro)) . "\n\n";
        foreach ($lista as $w) {
            $tipos = array_values(array_filter(array_map(static fn($t) => $TIPOS[$t] ?? '', (array)($w['tipo'] ?? []))));
            $que = trim((string)($w['que'] ?? ''));
            $detalle = implode(' · ', array_filter([$que, $tipos ? implode(' y ', $tipos) : '']));
            echo '- [' . $w['nombre'] . '](' . $w['url'] . ')' . ($detalle !== '' ? ': ' . $detalle : '') . "\n";
        }
        echo "\n";
    }
}

echo <<<TXT
## Optional

- [Términos y condiciones](https://www.gokywebs.com/terminos/)
- [Política de privacidad](https://www.gokywebs.com/privacidad/)

TXT;
