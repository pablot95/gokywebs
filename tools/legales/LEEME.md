# Textos legales base de las webs de clientes (30-nov-2026)

Pablo: «necesito que los términos y condiciones y políticas de privacidad de las webs que hicimos y haremos estén completos, las precargamos nosotros y ellos lo pueden editar si quieren».

- `tienda-terminos.txt`, `tienda-privacidad.txt`, `tienda-cambios.txt`: tiendas y academias (van a Firestore `config/legales` → `terminos`, `privacidad`, `cambios`; el cliente los edita en el panel, Configuración → «Términos y políticas»). Se cargan SOLO si el campo está vacío: nunca se pisa lo que escribió el cliente.
- `sitio-terminos.txt`, `sitio-privacidad.txt`: landings y sitios sin tienda (páginas `terminos.html` y `privacidad.html` con link en el pie).

Marcadores: `{negocio}`, `{dominio}`, `{contacto}` («por WhatsApp al +54 9 11 … o por email a …», con lo que haya), `{fecha}` (dd/mm/aaaa de la carga).

Normas verificadas el 30-nov-2026 en Infoleg/Boletín Oficial: Ley 24.240 (arts. 11, 34), CCyC (arts. 1110-1116), Ley 25.326 (arts. 6, 14, 16), Res. AAIP 14/2018 (leyenda del órgano de control; la Disp. DNPDP 10/2008 está derogada), Disp. SSDCyLC 954/2025 (botón de arrepentimiento y botón de baja; derogó las Res. 316/2018 y 424/2020).

No son asesoramiento legal profesional: son una base razonable que cada cliente puede ajustar.
