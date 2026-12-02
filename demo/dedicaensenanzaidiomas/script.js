const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = c => (c.descuento > 0 ? Math.round(c.precio * (1 - c.descuento / 100)) : c.precio);
const intentar = fn => { try { return fn(); } catch { return undefined; } };
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const raiz = t => (t.length >= 5 ? t.replace(/(es|s)$/, '').replace(/[aeiou]$/, '') : t);
const terminosDe = q => norm(q).trim().split(/\s+/).filter(Boolean).map(raiz);

const WSP = '5492215764713';
const wspLink = texto => `https://wa.me/${WSP}?text=${encodeURIComponent(texto)}`;

const CATEGORIAS = {
  grupos: 'Grupos por nivel',
  individuales: 'Clases individuales',
  talleres: 'Talleres',
  examenes: 'Preparación de exámenes',
  video: 'Cursos en video',
};
const MODALIDADES = {
  'vivo-grupo': 'En vivo · grupo',
  'vivo-individual': 'En vivo · individual',
  grabado: 'En video · a tu ritmo',
};
const NIVELES = {
  A1: { nombre: 'Desde cero', puede: 'Presentarte, hablar de tu familia y de tu semana, y entender frases simples si te hablan despacio.' },
  A2: { nombre: 'Lo cotidiano', puede: 'Resolver compras, trámites y viajes, y contar en pasado lo que hiciste.' },
  B1: { nombre: 'Te desenvolvés', puede: 'Dar tu opinión, contar experiencias y sostener una conversación sobre temas conocidos.' },
  B2: { nombre: 'Estudiar y trabajar', puede: 'Conversar con fluidez, entender textos largos y usar el alemán para estudiar o trabajar.' },
};

const CURSOS = [
  {
    "id": "a1-1",
    "titulo": "Alemán desde cero · A1.1",
    "categoria": "grupos",
    "niveles": [
      "A1"
    ],
    "nivelTexto": "A1.1 · desde cero",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 72000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Hallo!",
    "traduccion": "hola",
    "destacado": 1,
    "badge": "Para empezar",
    "portada": "fichas-bandera",
    "alt": "Fichas de vocabulario, una bandera de Alemania y una taza de café sobre una mesa de madera",
    "descripcionCorta": "Tu primer módulo: saludar, presentarte y armar tus primeras frases en alemán.",
    "descripcionCompleta": "Arrancamos sin dar nada por sabido: cómo suena el alemán, cómo se pronuncia cada letra y las estructuras para hablar de vos. Cada clase combina conversación en vivo con ejercicios cortos para repasar en el aula.",
    "resultados": [
      "Presentarte y contar de dónde sos y a qué te dedicás",
      "Pedir algo en un café y preguntar un precio",
      "Leer y pronunciar palabras nuevas sin trabarte"
    ],
    "requisitos": [
      "Ninguno: empezamos de cero",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Audios para practicar la pronunciación",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Hallo! Los primeros sonidos",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El alfabeto y los sonidos que no existen en castellano",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Saludos y despedidas: «Guten Tag», «Tschüss»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "La ä, la ö y la ü, para repetir",
            "duracion": "12 min",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Ich bin… Hablar de vos",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Los verbos «sein» y «heißen»",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Países, idiomas y profesiones",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: las preguntas con W",
            "duracion": "6 págs."
          }
        ]
      },
      {
        "titulo": "Im Café: tu primera conversación",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Números, precios y cómo pedir algo",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Los artículos: der, die, das",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Diálogo en el café",
            "duracion": "15 min"
          }
        ]
      }
    ]
  },
  {
    "id": "a1-2",
    "titulo": "Tu semana en alemán · A1.2",
    "categoria": "grupos",
    "niveles": [
      "A1"
    ],
    "nivelTexto": "A1.2",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 72000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Familie",
    "traduccion": "familia",
    "descripcionCorta": "Segundo módulo del A1: tu familia, tu casa, tus horarios y tus planes de la semana.",
    "descripcionCompleta": "Seguimos sumando vocabulario y estructuras para contar cómo es tu semana. Practicamos mucho la conversación en parejas dentro de la videollamada.",
    "resultados": [
      "Hablar de tu familia y de tu casa",
      "Decir la hora y combinar un encuentro",
      "Contar qué hacés en un día común"
    ],
    "requisitos": [
      "Haber hecho el A1.1 o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Audios para practicar",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Meine Familie",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Los posesivos: mein, dein, sein",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Describir a una persona",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: la familia",
            "duracion": "4 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Wie spät ist es?",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "La hora y los días de la semana",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Verbos separables: «aufstehen», «anrufen»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Mi rutina, en voz alta",
            "duracion": "10 min"
          }
        ]
      },
      {
        "titulo": "Wohnen: la casa",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Ambientes y muebles",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "El acusativo: «einen Tisch»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Busco departamento",
            "duracion": "14 min"
          }
        ]
      }
    ]
  },
  {
    "id": "a2-1",
    "titulo": "Contar lo que hiciste · A2.1",
    "categoria": "grupos",
    "niveles": [
      "A2"
    ],
    "nivelTexto": "A2.1",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 76000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "gestern",
    "traduccion": "ayer",
    "descripcionCorta": "El pasado en alemán: contar qué hiciste, dónde estuviste y cómo te fue.",
    "descripcionCompleta": "Trabajamos el Perfekt, el pasado que se usa al hablar, con situaciones reales: un viaje, un fin de semana, una anécdota. Cada semana tenés una consigna para grabarte y escucharte.",
    "resultados": [
      "Contar experiencias en pasado",
      "Escribir un mensaje o un mail corto",
      "Entender conversaciones simples del día a día"
    ],
    "requisitos": [
      "Nivel A1 completo o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Consignas para grabarte",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Das Perfekt",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "«haben» o «sein»: cuál va",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Participios regulares e irregulares",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: los participios más usados",
            "duracion": "5 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Am Wochenende",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Contar tu fin de semana",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Conectores: «zuerst», «dann», «danach»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Una anécdota para escuchar",
            "duracion": "11 min"
          }
        ]
      },
      {
        "titulo": "Reisen: de viaje",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Preposiciones de lugar",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "En la estación y en el hotel",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Práctica: un mail al hotel",
            "duracion": "3 págs."
          }
        ]
      }
    ]
  },
  {
    "id": "a2-2",
    "titulo": "Resolver lo cotidiano · A2.2",
    "categoria": "grupos",
    "niveles": [
      "A2"
    ],
    "nivelTexto": "A2.2",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 76000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Alltag",
    "traduccion": "lo cotidiano",
    "descripcionCorta": "Trámites, compras, salud y trabajo: el alemán que se usa todos los días.",
    "descripcionCompleta": "Practicamos las situaciones que más se repiten: ir al médico, hacer una compra, hablar con alguien del trabajo. Sumamos el dativo y las oraciones con «weil».",
    "resultados": [
      "Explicar un problema y pedir ayuda",
      "Dar razones con «weil» y «deshalb»",
      "Entender avisos y anuncios cortos"
    ],
    "requisitos": [
      "Haber hecho el A2.1 o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Audios para practicar",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Beim Arzt",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El cuerpo y los síntomas",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Los modales: «müssen», «dürfen», «sollen»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "En el consultorio",
            "duracion": "9 min",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Einkaufen",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Ropa, talles y colores",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "El dativo: «mit dem», «mit der»",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: los adjetivos",
            "duracion": "4 págs."
          }
        ]
      },
      {
        "titulo": "Arbeit",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Contar en qué trabajás",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Oraciones con «weil»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Una llamada al trabajo",
            "duracion": "8 min"
          }
        ]
      }
    ]
  },
  {
    "id": "b1-1",
    "titulo": "Opinar y argumentar · B1.1",
    "categoria": "grupos",
    "niveles": [
      "B1"
    ],
    "nivelTexto": "B1.1",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 82000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Meinung",
    "traduccion": "opinión",
    "descripcionCorta": "Dar tu opinión, discutir un tema y sostener una conversación más larga.",
    "descripcionCompleta": "El B1 es el nivel en el que el alemán empieza a fluir. Leemos notas cortas, escuchamos audios reales y armamos debates en grupo sobre temas cotidianos.",
    "resultados": [
      "Dar tu opinión y justificarla",
      "Entender lo principal de un audio o un artículo",
      "Escribir un texto corto con conectores"
    ],
    "requisitos": [
      "Nivel A2 completo o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Audios y lecturas reales",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Meiner Meinung nach",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Estar de acuerdo y en desacuerdo",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Subordinadas con «dass»",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: conectores para opinar",
            "duracion": "5 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Medien",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Leer una noticia corta",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "El Präteritum",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Un podcast en alemán fácil",
            "duracion": "16 min"
          }
        ]
      },
      {
        "titulo": "Diskussion",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Cómo armar un argumento",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Relativas: «der Mann, der…»",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Debate en grupo",
            "duracion": "60 min"
          }
        ]
      }
    ]
  },
  {
    "id": "b1-2",
    "titulo": "Hablar con soltura · B1.2",
    "categoria": "grupos",
    "niveles": [
      "B1"
    ],
    "nivelTexto": "B1.2",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 82000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Gespräch",
    "traduccion": "conversación",
    "descripcionCorta": "Cerrar el B1 hablando de planes, deseos y situaciones imaginarias.",
    "descripcionCompleta": "Sumamos el Konjunktiv II para pedir con cortesía, imaginar y aconsejar, y trabajamos la escucha con audios de distintas regiones.",
    "resultados": [
      "Hablar de planes y deseos",
      "Dar consejos y pedir con cortesía",
      "Seguir una conversación entre hablantes nativos"
    ],
    "requisitos": [
      "Haber hecho el B1.1 o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Audios de distintas regiones",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Wünsche",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Konjunktiv II: «hätte», «wäre», «würde»",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Pedir con cortesía",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: verbos irregulares",
            "duracion": "6 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Pläne",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Planes y futuro",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Infinitivo con «zu»",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Planes de viaje",
            "duracion": "12 min"
          }
        ]
      },
      {
        "titulo": "Hören",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Acentos de Alemania, Austria y Suiza",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "La voz pasiva en presente",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Práctica: una entrevista",
            "duracion": "60 min"
          }
        ]
      }
    ]
  },
  {
    "id": "b2",
    "titulo": "Alemán para estudiar y trabajar · B2",
    "categoria": "grupos",
    "niveles": [
      "B2"
    ],
    "nivelTexto": "B2",
    "modalidad": "vivo-grupo",
    "duracion": "10 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 20,
    "unidad": "clases en vivo",
    "precio": 96000,
    "descuento": 0,
    "precioNota": "el módulo completo",
    "palabra": "Zukunft",
    "traduccion": "futuro",
    "descripcionCorta": "Textos largos, presentaciones y conversaciones de trabajo o de estudio.",
    "descripcionCompleta": "Para quien quiere usar el alemán en serio: estudiar, trabajar o mudarse. Preparamos presentaciones, leemos textos más largos y pulimos la gramática que todavía cuesta.",
    "resultados": [
      "Hacer una presentación en alemán",
      "Escribir un mail formal con el registro correcto",
      "Discutir temas complejos con fluidez"
    ],
    "requisitos": [
      "Nivel B1 completo o el test de nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "20 clases en vivo por videollamada",
      "Material en PDF de cada clase",
      "Corrección de tus textos",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Studium und Beruf",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El registro formal: «Sie» y sus fórmulas",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "La nominalización",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha: mails formales",
            "duracion": "6 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Präsentieren",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Cómo se arma una presentación",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "La pasiva con modales",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Práctica: tu presentación",
            "duracion": "60 min"
          }
        ]
      },
      {
        "titulo": "Texte verstehen",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Leer artículos largos",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "El Konjunktiv I en las noticias",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Una charla universitaria",
            "duracion": "18 min"
          }
        ]
      }
    ]
  },
  {
    "id": "ind-4",
    "titulo": "Clases individuales · pack de 4",
    "categoria": "individuales",
    "niveles": [
      "A1",
      "A2",
      "B1",
      "B2"
    ],
    "nivelTexto": "Todos los niveles",
    "modalidad": "vivo-individual",
    "duracion": "4 clases",
    "frecuencia": "Días y horarios a coordinar · 60 min",
    "cantidadClases": 4,
    "unidad": "clases en vivo",
    "precio": 52000,
    "descuento": 0,
    "precioNota": "el pack de 4 clases",
    "palabra": "persönlich",
    "traduccion": "personal",
    "destacado": 2,
    "badge": "Uno a uno",
    "portada": "clase-individual",
    "alt": "Clase de alemán por videollamada en la pantalla de una notebook",
    "descripcionCorta": "Clases uno a uno para avanzar a tu ritmo o enfocarte en algo puntual.",
    "descripcionCompleta": "Armamos el plan con vos: conversación, gramática, un viaje, una entrevista o un examen. Los días y horarios los coordinamos al inscribirte.",
    "resultados": [
      "Trabajar exactamente lo que necesitás",
      "Hablar durante toda la clase",
      "Recibir correcciones pensadas para vos"
    ],
    "requisitos": [
      "Ninguno: sirve para cualquier nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "4 clases en vivo de 60 minutos",
      "Un plan armado para tu objetivo",
      "Material en PDF y audios",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Clase 1 · Diagnóstico",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Una charla para conocer tu nivel",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tu plan de estudio",
            "duracion": "2 págs.",
            "preview": true
          },
          {
            "tipo": "audio",
            "titulo": "Repaso de la clase",
            "duracion": "8 min"
          }
        ]
      },
      {
        "titulo": "Clases 2 y 3 · Tu objetivo",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Conversación guiada",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "La gramática que te falta",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ejercicios corregidos",
            "duracion": "3 págs."
          }
        ]
      },
      {
        "titulo": "Clase 4 · Repaso",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Repaso y corrección",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus errores frecuentes",
            "duracion": "2 págs."
          },
          {
            "tipo": "audio",
            "titulo": "Cómo seguir practicando",
            "duracion": "6 min"
          }
        ]
      }
    ]
  },
  {
    "id": "ind-8",
    "titulo": "Clases individuales · pack de 8",
    "categoria": "individuales",
    "niveles": [
      "A1",
      "A2",
      "B1",
      "B2"
    ],
    "nivelTexto": "Todos los niveles",
    "modalidad": "vivo-individual",
    "duracion": "8 clases",
    "frecuencia": "Días y horarios a coordinar · 60 min",
    "cantidadClases": 8,
    "unidad": "clases en vivo",
    "precio": 104000,
    "descuento": 10,
    "precioNota": "el pack de 8 clases",
    "palabra": "weiter",
    "traduccion": "seguir",
    "descripcionCorta": "Ocho clases uno a uno para sostener el ritmo durante dos meses.",
    "descripcionCompleta": "El mismo formato del pack de 4, con más tiempo para avanzar: un tema por semana, práctica entre clase y clase y un repaso al final.",
    "resultados": [
      "Avanzar de forma sostenida",
      "Llegar a una meta concreta",
      "Hablar con más confianza"
    ],
    "requisitos": [
      "Ninguno: sirve para cualquier nivel",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "8 clases en vivo de 60 minutos",
      "Un plan armado para tu objetivo",
      "Material en PDF y audios",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Clases 1 y 2 · Diagnóstico y plan",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Una charla para conocer tu nivel",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Tu objetivo, paso a paso",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tu plan de estudio",
            "duracion": "2 págs.",
            "preview": true
          }
        ]
      },
      {
        "titulo": "Clases 3 a 6 · Práctica",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Conversación guiada",
            "duracion": "4 × 60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ejercicios corregidos",
            "duracion": "8 págs."
          },
          {
            "tipo": "audio",
            "titulo": "Audios para repasar",
            "duracion": "25 min"
          }
        ]
      },
      {
        "titulo": "Clases 7 y 8 · Repaso",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Repaso y corrección",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Simulación de tu meta",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus errores frecuentes",
            "duracion": "2 págs."
          }
        ]
      }
    ]
  },
  {
    "id": "conv",
    "titulo": "Club de conversación · B1 en adelante",
    "categoria": "talleres",
    "niveles": [
      "B1",
      "B2"
    ],
    "nivelTexto": "B1 en adelante",
    "modalidad": "vivo-grupo",
    "duracion": "4 semanas",
    "frecuencia": "1 encuentro por semana de 75 min",
    "cantidadClases": 4,
    "unidad": "encuentros en vivo",
    "precio": 30000,
    "descuento": 0,
    "precioNota": "los 4 encuentros",
    "palabra": "sprechen",
    "traduccion": "hablar",
    "destacado": 3,
    "badge": "Nuevo",
    "nuevo": true,
    "portada": "auriculares-cuaderno",
    "alt": "Auriculares sobre un cuaderno abierto, junto a una notebook y una taza",
    "descripcionCorta": "Un encuentro por semana para hablar alemán sobre temas de actualidad, sin libro.",
    "descripcionCompleta": "Cada semana llega al aula un tema con vocabulario y preguntas. En el encuentro hablamos en grupo y al final te llevás tus correcciones anotadas.",
    "resultados": [
      "Ganar soltura al hablar",
      "Sumar vocabulario actual",
      "Perder el miedo a equivocarte"
    ],
    "requisitos": [
      "Nivel B1 o más",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "4 encuentros en vivo de 75 minutos",
      "Tema y vocabulario de cada semana",
      "Tus correcciones por escrito",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Semana 1 · Essen",
        "clases": [
          {
            "tipo": "pdf",
            "titulo": "Tema y preguntas",
            "duracion": "2 págs.",
            "preview": true
          },
          {
            "tipo": "vivo",
            "titulo": "Encuentro: comida y costumbres",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus correcciones",
            "duracion": "1 pág."
          }
        ]
      },
      {
        "titulo": "Semana 2 · Reisen",
        "clases": [
          {
            "tipo": "pdf",
            "titulo": "Tema y preguntas",
            "duracion": "2 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "Encuentro: viajes que hicimos",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus correcciones",
            "duracion": "1 pág."
          }
        ]
      },
      {
        "titulo": "Semana 3 · Arbeit",
        "clases": [
          {
            "tipo": "pdf",
            "titulo": "Tema y preguntas",
            "duracion": "2 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "Encuentro: trabajo y tiempo libre",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus correcciones",
            "duracion": "1 pág."
          }
        ]
      },
      {
        "titulo": "Semana 4 · Kultur",
        "clases": [
          {
            "tipo": "pdf",
            "titulo": "Tema y preguntas",
            "duracion": "2 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "Encuentro: música, cine y series",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Tus correcciones",
            "duracion": "1 pág."
          }
        ]
      }
    ]
  },
  {
    "id": "beruf",
    "titulo": "Alemán para el trabajo",
    "categoria": "talleres",
    "niveles": [
      "B1",
      "B2"
    ],
    "nivelTexto": "B1 en adelante",
    "modalidad": "vivo-grupo",
    "duracion": "6 semanas",
    "frecuencia": "1 clase por semana de 75 min",
    "cantidadClases": 6,
    "unidad": "clases en vivo",
    "precio": 48000,
    "descuento": 0,
    "precioNota": "el taller completo",
    "palabra": "Beruf",
    "traduccion": "trabajo",
    "descripcionCorta": "Entrevistas, mails y reuniones: el alemán que se usa en el trabajo.",
    "descripcionCompleta": "Un taller corto para quien busca trabajo o ya trabaja con gente que habla alemán. Practicamos con situaciones concretas y armamos tu presentación profesional.",
    "resultados": [
      "Presentarte en una entrevista",
      "Escribir mails de trabajo",
      "Participar de una reunión"
    ],
    "requisitos": [
      "Nivel B1 o más",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "6 clases en vivo de 75 minutos",
      "Modelos de CV y de mails",
      "Material en PDF de cada clase",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Bewerbung",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El CV alemán: el «Lebenslauf»",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Modelo de carta de presentación",
            "duracion": "2 págs.",
            "preview": true
          },
          {
            "tipo": "vivo",
            "titulo": "Simulación de entrevista",
            "duracion": "75 min"
          }
        ]
      },
      {
        "titulo": "Im Büro",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Reuniones y llamadas",
            "duracion": "75 min"
          },
          {
            "tipo": "audio",
            "titulo": "Frases para el día a día en la oficina",
            "duracion": "10 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Charla informal con colegas",
            "duracion": "75 min"
          }
        ]
      },
      {
        "titulo": "Schreiben",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Mails formales e informales",
            "duracion": "75 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Fórmulas de saludo y cierre",
            "duracion": "2 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "Práctica: tu presentación profesional",
            "duracion": "75 min"
          }
        ]
      }
    ]
  },
  {
    "id": "pruef-a2",
    "titulo": "Preparación de examen A2",
    "categoria": "examenes",
    "niveles": [
      "A2"
    ],
    "nivelTexto": "A2",
    "modalidad": "vivo-grupo",
    "duracion": "6 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 12,
    "unidad": "clases en vivo",
    "precio": 58000,
    "descuento": 0,
    "precioNota": "el curso completo",
    "palabra": "Prüfung",
    "traduccion": "examen",
    "descripcionCorta": "Las cuatro partes del examen, leer, escuchar, escribir y hablar, practicadas con modelos.",
    "descripcionCompleta": "Trabajamos el formato de los exámenes internacionales de nivel A2 con modelos de práctica y simulacros con tiempo. El examen lo rendís en la institución que lo toma.",
    "resultados": [
      "Conocer cada parte del examen",
      "Manejar los tiempos",
      "Llegar con práctica de la parte oral"
    ],
    "requisitos": [
      "Nivel A2 en curso o completo",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "12 clases en vivo por videollamada",
      "Modelos de examen para practicar",
      "Corrección de tus escritos",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Lesen und Hören",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Cómo se lee la consigna",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Modelo de comprensión auditiva",
            "duracion": "20 min",
            "preview": true
          },
          {
            "tipo": "vivo",
            "titulo": "Estrategias para los tiempos",
            "duracion": "60 min"
          }
        ]
      },
      {
        "titulo": "Schreiben",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El mensaje corto que piden",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Modelos corregidos",
            "duracion": "4 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "Escribir con tiempo",
            "duracion": "60 min"
          }
        ]
      },
      {
        "titulo": "Sprechen",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Presentarte y preguntar",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Resolver una tarea en pareja",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Simulacro completo",
            "duracion": "90 min"
          }
        ]
      }
    ]
  },
  {
    "id": "pruef-b1",
    "titulo": "Preparación de examen B1",
    "categoria": "examenes",
    "niveles": [
      "B1"
    ],
    "nivelTexto": "B1",
    "modalidad": "vivo-grupo",
    "duracion": "8 semanas",
    "frecuencia": "2 clases por semana de 60 min",
    "cantidadClases": 16,
    "unidad": "clases en vivo",
    "precio": 64000,
    "descuento": 0,
    "precioNota": "el curso completo",
    "palabra": "Vorbereitung",
    "traduccion": "preparación",
    "descripcionCorta": "Modelos y simulacros de las cuatro partes del examen de nivel B1.",
    "descripcionCompleta": "Repasamos el formato de los exámenes internacionales de nivel B1, practicamos con modelos y hacemos simulacros con tiempo. El examen lo rendís en la institución que lo toma.",
    "resultados": [
      "Conocer cada parte del examen",
      "Escribir el texto argumentativo que piden",
      "Sostener la parte oral en pareja"
    ],
    "requisitos": [
      "Nivel B1 en curso o completo",
      "Compu o celu con cámara y auriculares"
    ],
    "incluye": [
      "16 clases en vivo por videollamada",
      "Modelos de examen para practicar",
      "Corrección de tus escritos",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Lesen und Hören",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Textos largos con tiempo",
            "duracion": "60 min"
          },
          {
            "tipo": "audio",
            "titulo": "Modelo de comprensión auditiva",
            "duracion": "25 min",
            "preview": true
          },
          {
            "tipo": "vivo",
            "titulo": "Estrategias para responder",
            "duracion": "60 min"
          }
        ]
      },
      {
        "titulo": "Schreiben",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "El texto de opinión",
            "duracion": "60 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Modelos corregidos",
            "duracion": "5 págs."
          },
          {
            "tipo": "vivo",
            "titulo": "El mail formal",
            "duracion": "60 min"
          }
        ]
      },
      {
        "titulo": "Sprechen",
        "clases": [
          {
            "tipo": "vivo",
            "titulo": "Presentar un tema",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Planificar algo en pareja",
            "duracion": "60 min"
          },
          {
            "tipo": "vivo",
            "titulo": "Simulacro completo",
            "duracion": "90 min"
          }
        ]
      }
    ]
  },
  {
    "id": "grammatik",
    "titulo": "Gramática esencial A1–A2 en video",
    "categoria": "video",
    "niveles": [
      "A1",
      "A2"
    ],
    "nivelTexto": "A1 y A2",
    "modalidad": "grabado",
    "duracion": "12 videos",
    "frecuencia": "A tu ritmo, cuando quieras",
    "cantidadClases": 12,
    "unidad": "videos",
    "precio": 24000,
    "descuento": 0,
    "precioNota": "el curso completo",
    "palabra": "Grammatik",
    "traduccion": "gramática",
    "destacado": 4,
    "badge": "A tu ritmo",
    "portada": "libros-cafe",
    "alt": "Libros de tapa dura apilados junto a una taza y una pulsera de piedras",
    "descripcionCorta": "Los temas de gramática del A1 y el A2 en videos cortos, con ejercicios para practicar.",
    "descripcionCompleta": "Doce videos de entre 8 y 15 minutos, cada uno con su ficha de ejercicios y las soluciones. Sirve para acompañar un grupo o para repasar por tu cuenta.",
    "resultados": [
      "Entender los casos sin memorizar tablas",
      "Ordenar bien una oración alemana",
      "Repasar cuando lo necesites"
    ],
    "requisitos": [
      "Ninguno: arranca desde lo básico",
      "Compu, tablet o celu"
    ],
    "incluye": [
      "12 videos con explicación",
      "Fichas de ejercicios con soluciones",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Artikel und Kasus",
        "clases": [
          {
            "tipo": "video",
            "titulo": "der, die, das: cómo darte cuenta",
            "duracion": "12 min",
            "preview": true
          },
          {
            "tipo": "video",
            "titulo": "El acusativo",
            "duracion": "10 min"
          },
          {
            "tipo": "video",
            "titulo": "El dativo",
            "duracion": "11 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ejercicios de casos",
            "duracion": "4 págs."
          }
        ]
      },
      {
        "titulo": "Verben",
        "clases": [
          {
            "tipo": "video",
            "titulo": "El presente y sus irregulares",
            "duracion": "9 min"
          },
          {
            "tipo": "video",
            "titulo": "Verbos separables",
            "duracion": "8 min"
          },
          {
            "tipo": "video",
            "titulo": "Los modales",
            "duracion": "10 min"
          },
          {
            "tipo": "video",
            "titulo": "El Perfekt",
            "duracion": "14 min"
          }
        ]
      },
      {
        "titulo": "Sätze",
        "clases": [
          {
            "tipo": "video",
            "titulo": "El verbo en segundo lugar",
            "duracion": "9 min"
          },
          {
            "tipo": "video",
            "titulo": "Preguntas con y sin W",
            "duracion": "8 min"
          },
          {
            "tipo": "video",
            "titulo": "Subordinadas con «weil» y «dass»",
            "duracion": "13 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Repaso general",
            "duracion": "6 págs."
          }
        ]
      }
    ]
  },
  {
    "id": "aussprache",
    "titulo": "Pronunciación sin miedo",
    "categoria": "video",
    "niveles": [
      "A1",
      "A2",
      "B1",
      "B2"
    ],
    "nivelTexto": "Todos los niveles",
    "modalidad": "grabado",
    "duracion": "12 videos",
    "frecuencia": "A tu ritmo, cuando quieras",
    "cantidadClases": 12,
    "unidad": "videos y audios",
    "precio": 19000,
    "descuento": 0,
    "precioNota": "el curso completo",
    "palabra": "Aussprache",
    "traduccion": "pronunciación",
    "descripcionCorta": "Los sonidos que más cuestan, la ü, la ch y la r, explicados en videos cortos.",
    "descripcionCompleta": "Videos de pocos minutos con audios para repetir. Sirve en cualquier nivel: la pronunciación se pule siempre.",
    "resultados": [
      "Pronunciar las vocales con diéresis",
      "Diferenciar la «ch» de «ich» y de «ach»",
      "Hablar con el ritmo del alemán"
    ],
    "requisitos": [
      "Ninguno",
      "Auriculares para escuchar bien los audios"
    ],
    "incluye": [
      "9 videos y 3 audios para repetir",
      "Ficha con los sonidos",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Vokale",
        "clases": [
          {
            "tipo": "video",
            "titulo": "Vocales largas y cortas",
            "duracion": "8 min"
          },
          {
            "tipo": "video",
            "titulo": "La ä, la ö y la ü",
            "duracion": "9 min",
            "preview": true
          },
          {
            "tipo": "video",
            "titulo": "Diptongos: ei, eu, au",
            "duracion": "7 min"
          },
          {
            "tipo": "audio",
            "titulo": "Repetí conmigo",
            "duracion": "6 min"
          }
        ]
      },
      {
        "titulo": "Konsonanten",
        "clases": [
          {
            "tipo": "video",
            "titulo": "La «ch»: ich y ach",
            "duracion": "8 min"
          },
          {
            "tipo": "video",
            "titulo": "La r alemana",
            "duracion": "7 min"
          },
          {
            "tipo": "video",
            "titulo": "z, s y sch",
            "duracion": "9 min"
          },
          {
            "tipo": "audio",
            "titulo": "Pares para practicar",
            "duracion": "6 min"
          }
        ]
      },
      {
        "titulo": "Rhythmus",
        "clases": [
          {
            "tipo": "video",
            "titulo": "El acento de cada palabra",
            "duracion": "7 min"
          },
          {
            "tipo": "video",
            "titulo": "La melodía de las preguntas",
            "duracion": "6 min"
          },
          {
            "tipo": "video",
            "titulo": "Frases enteras sin cortar",
            "duracion": "8 min"
          },
          {
            "tipo": "audio",
            "titulo": "Trabalenguas",
            "duracion": "5 min"
          }
        ]
      }
    ]
  },
  {
    "id": "reisen",
    "titulo": "Alemán para viajar",
    "categoria": "video",
    "niveles": [
      "A1"
    ],
    "nivelTexto": "A1 · desde cero",
    "modalidad": "grabado",
    "duracion": "10 videos",
    "frecuencia": "A tu ritmo, cuando quieras",
    "cantidadClases": 10,
    "unidad": "videos",
    "precio": 16000,
    "descuento": 0,
    "precioNota": "el curso completo",
    "palabra": "Reisen",
    "traduccion": "viajar",
    "descripcionCorta": "Lo justo para moverte en un viaje: aeropuerto, transporte, alojamiento y restaurante.",
    "descripcionCompleta": "Diez videos con las frases que vas a necesitar al llegar, con audios para practicar la pronunciación y una ficha para llevar en el celu.",
    "resultados": [
      "Resolver el aeropuerto y el transporte",
      "Hacer el check-in y pedir lo que falta",
      "Pedir en un restaurante y pagar"
    ],
    "requisitos": [
      "Ninguno: empezamos de cero",
      "Compu, tablet o celu"
    ],
    "incluye": [
      "10 videos cortos",
      "Ficha de frases para el viaje",
      "Acceso al aula con tu usuario"
    ],
    "modulos": [
      {
        "titulo": "Ankommen",
        "clases": [
          {
            "tipo": "video",
            "titulo": "En el aeropuerto",
            "duracion": "9 min",
            "preview": true
          },
          {
            "tipo": "video",
            "titulo": "Tren, colectivo y pasajes",
            "duracion": "10 min"
          },
          {
            "tipo": "video",
            "titulo": "Pedir indicaciones",
            "duracion": "8 min"
          }
        ]
      },
      {
        "titulo": "Unterkunft",
        "clases": [
          {
            "tipo": "video",
            "titulo": "El check-in",
            "duracion": "7 min"
          },
          {
            "tipo": "video",
            "titulo": "Pedir algo en la habitación",
            "duracion": "6 min"
          },
          {
            "tipo": "pdf",
            "titulo": "Ficha de frases para el viaje",
            "duracion": "2 págs."
          }
        ]
      },
      {
        "titulo": "Unterwegs",
        "clases": [
          {
            "tipo": "video",
            "titulo": "En el restaurante",
            "duracion": "9 min"
          },
          {
            "tipo": "video",
            "titulo": "Compras y precios",
            "duracion": "8 min"
          },
          {
            "tipo": "video",
            "titulo": "Si algo sale mal",
            "duracion": "7 min"
          },
          {
            "tipo": "video",
            "titulo": "Charla con locales",
            "duracion": "8 min"
          }
        ]
      }
    ]
  }
];

const getCurso = id => CURSOS.find(c => c.id === id);
const tono = c => (c.niveles.length > 2 ? 'todos' : c.niveles[0].toLowerCase());
const codigo = c => (c.niveles.length > 2 ? 'A1–B2' : c.niveles.join('–'));

const ICONOS = {
  vivo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const TIPOS = { vivo: 'En vivo', video: 'Video', pdf: 'PDF', audio: 'Audio' };

const Cart = {
  KEY: 'clasesdealeman_cart',
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(v) ? v.filter(i => i && getCurso(i.id)) : [];
    } catch { return []; }
  },
  save(items) {
    intentar(() => localStorage.setItem(this.KEY, JSON.stringify(items)));
    document.dispatchEvent(new CustomEvent('cart:updated'));
  },
  has(id) { return this.get().some(i => i.id === id); },
  add(curso) {
    if (!curso || this.has(curso.id)) return false;
    const items = this.get();
    items.push({ id: curso.id, qty: 1 });
    this.save(items);
    return true;
  },
  remove(id) { this.save(this.get().filter(i => i.id !== id)); },
  clear() { this.save([]); },
  count() { return this.get().length; },
  total() { return this.get().reduce((s, i) => { const c = getCurso(i.id); return c ? s + precioFinal(c) : s; }, 0); },
  ahorro() { return this.get().reduce((s, i) => { const c = getCurso(i.id); return c ? s + (c.precio - precioFinal(c)) : s; }, 0); },
};

function showToast(msg) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => { toast.classList.add('hiding'); setTimeout(() => toast.remove(), 220); }, 3200);
}

let revealsListos = false;
function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll('[data-animate]:not(.in)')];
  if (!nuevos.length) return;
  if (reduceMotion) { nuevos.forEach(el => el.classList.add('in')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => nuevos.forEach((el, i) => {
    const d = Math.min(i * 0.06, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  })));
}

function initReveals() {
  revealsListos = true;
  const items = document.querySelectorAll('[data-animate]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach(el => el.classList.add('in'));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add('in');
    setTimeout(() => { el.style.transitionDelay = ''; }, (d + 1.2) * 1000);
  };
  const io = new IntersectionObserver(entries => {
    let n = 0;
    entries.forEach(entry => {
      if (entry.isIntersecting) { entrar(entry.target, n++); io.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -7% 0px' });
  items.forEach(el => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) { entrar(el, n++); io.unobserve(el); }
      else pending++;
    });
    if (!pending) {
      window.removeEventListener('scroll', queueSweep);
      window.removeEventListener('resize', queueSweep);
    }
  };
  const queueSweep = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener('load', queueSweep);
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep, { passive: true });
}

function portadaHTML(c, extra = '') {
  const badge = c.badge ? `<span class="portada-badge">${esc(c.badge)}</span>` : '';
  const larga = c.palabra.length > 9 ? ' portada--larga' : '';
  return `<span class="portada portada--${tono(c)}${larga}${extra}" aria-hidden="true">
    <span class="portada-cod">${codigo(c)}</span>${badge}
    <span class="portada-palabra" lang="de">${esc(c.palabra)}</span>
    <span class="portada-trad">${esc(c.traduccion)}</span>
  </span>`;
}

function precioHTML(c, clase = 'precio') {
  const final = precioFinal(c);
  const antes = c.descuento > 0 ? `<s class="${clase}-antes">${formatearPrecio(c.precio)}</s>` : '';
  const off = c.descuento > 0 ? `<span class="${clase}-off">-${c.descuento}%</span>` : '';
  return `<span class="${clase}"><span class="${clase}-final">${formatearPrecio(final)}</span>${antes}${off}</span>`;
}

function botonAgregar(c, extra = '') {
  const dentro = Cart.has(c.id);
  return `<button type="button" class="btn-add${dentro ? ' is-added' : ''}${extra}" data-add="${c.id}" aria-label="${dentro ? 'Ya está en tu inscripción' : 'Agregar a mi inscripción'}: ${esc(c.titulo)}">${dentro ? `${ICONOS.check}<span>Agregado</span>` : '<span>Agregar</span>'}</button>`;
}

function datosCurso(c) {
  const cantidad = `${c.cantidadClases} ${esc(c.unidad)}`;
  return c.duracion.startsWith(String(c.cantidadClases)) ? cantidad : `${esc(c.duracion)} · ${cantidad}`;
}

function cardHTML(c, animar = true) {
  const anim = animar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  return `<article class="curso-card"${anim}>
    <button type="button" class="curso-portada" data-curso="${c.id}" aria-label="Ver ${esc(c.titulo)}">${portadaHTML(c)}</button>
    <div class="curso-cuerpo">
      <p class="curso-meta">${esc(CATEGORIAS[c.categoria])} · ${esc(MODALIDADES[c.modalidad])}</p>
      <h3 class="curso-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="curso-datos">${datosCurso(c)}</p>
      <div class="curso-pie">
        <div class="curso-precio">${precioHTML(c)}<span class="precio-nota">${esc(c.precioNota)}</span></div>
        <div class="curso-acciones"><button type="button" class="btn-link" data-curso="${c.id}">Ver curso</button>${botonAgregar(c)}</div>
      </div>
    </div>
  </article>`;
}

function filaHTML(c, animar = true) {
  const anim = animar ? ' data-animate="subir" style="opacity:0;transform:translateY(24px)"' : '';
  return `<article class="curso-fila"${anim}>
    <button type="button" class="fila-portada" data-curso="${c.id}" aria-label="Ver ${esc(c.titulo)}">${portadaHTML(c, ' portada--mini')}</button>
    <div class="fila-info">
      <h3 class="fila-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="fila-meta">${esc(CATEGORIAS[c.categoria])} · ${datosCurso(c)}</p>
    </div>
    <p class="fila-dato fila-nivel"><span class="fila-etq">Nivel</span>${esc(c.nivelTexto)}</p>
    <p class="fila-dato fila-modalidad"><span class="fila-etq">Modalidad</span>${esc(MODALIDADES[c.modalidad])}</p>
    <div class="fila-precio">${precioHTML(c)}<span class="precio-nota">${esc(c.precioNota)}</span></div>
    <div class="fila-acciones"><button type="button" class="btn-link" data-curso="${c.id}">Ver curso</button>${botonAgregar(c)}</div>
  </article>`;
}

const destacados = () => CURSOS.filter(c => c.destacado > 0).sort((a, b) => a.destacado - b.destacado).slice(0, 4);

function bentoHTML(c, i) {
  const grande = i === 0;
  const foto = `images/${c.portada}${grande ? '' : '-600'}.webp`;
  const fotoSrc = c.portada === 'clase-individual' ? 'images/clase-individual.webp' : foto;
  return `<article class="bento-card${grande ? ' bento-card--grande' : ''}" data-animate="subir" style="opacity:0;transform:translateY(36px)">
    <div class="bento-media"><img src="${fotoSrc}" alt="${esc(c.alt)}" width="${grande ? 1024 : 600}" height="${grande ? 1024 : 600}"><span class="bento-badge">${esc(c.badge)}</span></div>
    <div class="bento-cuerpo">
      <p class="bento-modalidad">${ICONOS[c.modalidad === 'grabado' ? 'video' : 'vivo']}${esc(MODALIDADES[c.modalidad])}</p>
      <h3><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="bento-desc">${esc(c.descripcionCorta)}</p>
      <p class="bento-datos">${esc(c.nivelTexto)} · ${datosCurso(c)}</p>
      <div class="bento-pie">${precioHTML(c)}<div class="bento-acciones"><button type="button" class="btn btn-primary btn-chico" data-curso="${c.id}">Ver el programa</button>${botonAgregar(c)}</div></div>
    </div>
  </article>`;
}

function panelDestacadoHTML(c) {
  const foto = c.portada === 'clase-individual' ? 'images/clase-individual.webp' : `images/${c.portada}.webp`;
  return `<div class="tab-media"><img src="${foto}" alt="${esc(c.alt)}" width="1024" height="1024"></div>
    <div class="tab-info">
      <p class="tab-badge">${esc(c.badge)} · ${esc(MODALIDADES[c.modalidad])}</p>
      <h3>${esc(c.titulo)}</h3>
      <p class="tab-desc">${esc(c.descripcionCompleta)}</p>
      <dl class="ficha"><div><dt>Nivel</dt><dd>${esc(c.nivelTexto)}</dd></div><div><dt>Duración</dt><dd>${esc(c.duracion)}</dd></div><div><dt>Ritmo</dt><dd>${esc(c.frecuencia)}</dd></div></dl>
      <div class="tab-pie">${precioHTML(c)}<span class="precio-nota">${esc(c.precioNota)}</span></div>
      <div class="tab-acciones"><button type="button" class="btn btn-primary" data-curso="${c.id}">Ver el programa</button>${botonAgregar(c)}</div>
    </div>`;
}

function initDestacados() {
  const bento = document.getElementById('destBento');
  if (bento) bento.innerHTML = destacados().map(bentoHTML).join('');
  const tabs = document.getElementById('destTabs');
  if (!tabs) return;
  const lista = destacados();
  const tablist = tabs.querySelector('[role="tablist"]');
  const panel = tabs.querySelector('[role="tabpanel"]');
  tablist.innerHTML = lista.map((c, i) => `<button type="button" role="tab" id="destTab-${c.id}" aria-controls="destPanel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-dest="${c.id}"><span class="tab-num">0${i + 1}</span><span class="tab-txt"><span class="tab-etq">${esc(c.badge)}</span><span class="tab-tit">${esc(c.titulo)}</span></span></button>`).join('');
  const mostrar = (id, foco = false) => {
    const c = getCurso(id);
    if (!c) return;
    tablist.querySelectorAll('[role="tab"]').forEach(t => {
      const activo = t.dataset.dest === id;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
      if (activo && foco) t.focus();
    });
    panel.setAttribute('aria-labelledby', `destTab-${id}`);
    panel.innerHTML = panelDestacadoHTML(c);
    panel.classList.remove('cambia');
    void panel.offsetWidth;
    panel.classList.add('cambia');
  };
  tablist.addEventListener('click', e => { const t = e.target.closest('[role="tab"]'); if (t) mostrar(t.dataset.dest); });
  tablist.addEventListener('keydown', e => {
    const tabsEls = [...tablist.querySelectorAll('[role="tab"]')];
    const i = tabsEls.indexOf(document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabsEls.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabsEls.length) % tabsEls.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = tabsEls.length - 1;
    if (j < 0) return;
    e.preventDefault();
    mostrar(tabsEls[j].dataset.dest, true);
  });
  mostrar(lista[0].id);
  panel.classList.remove('cambia');
}

const POR_PAGINA = 12;
const ESTADO_INICIAL = { q: '', nivel: 'todos', modalidad: 'todas', categoria: 'todas', orden: 'recomendados', visibles: POR_PAGINA };
const estado = { ...ESTADO_INICIAL };

function coincide(c) {
  if (estado.nivel !== 'todos' && !c.niveles.includes(estado.nivel)) return false;
  if (estado.modalidad !== 'todas' && c.modalidad !== estado.modalidad) return false;
  if (estado.categoria !== 'todas' && c.categoria !== estado.categoria) return false;
  const terminos = terminosDe(estado.q);
  if (!terminos.length) return true;
  const texto = norm([c.titulo, CATEGORIAS[c.categoria], MODALIDADES[c.modalidad], c.nivelTexto, c.niveles.join(' '), c.palabra, c.traduccion, c.descripcionCorta, c.descripcionCompleta, ...c.modulos.flatMap(m => [m.titulo, ...m.clases.map(k => k.titulo)])].join(' '));
  return terminos.every(t => texto.includes(t));
}

const filtrosActivos = () => ['nivel', 'modalidad', 'categoria'].filter(f => estado[f] !== ESTADO_INICIAL[f]).length;
const hayFiltros = () => estado.q.trim() !== '' || filtrosActivos() > 0;

function listaFiltrada() {
  const lista = CURSOS.filter(coincide);
  const terminos = terminosDe(estado.q);
  if (terminos.length && estado.orden === 'recomendados') {
    const enTitulo = c => (terminos.every(x => norm(`${c.titulo} ${c.palabra} ${c.traduccion}`).includes(x)) ? 0 : 1);
    lista.sort((x, y) => enTitulo(x) - enTitulo(y));
  }
  if (estado.orden === 'precio-asc') lista.sort((a, b) => precioFinal(a) - precioFinal(b));
  if (estado.orden === 'precio-desc') lista.sort((a, b) => precioFinal(b) - precioFinal(a));
  return lista;
}

function sincronizarControles() {
  document.querySelectorAll('.chip[data-filtro]').forEach(ch => ch.setAttribute('aria-pressed', String(estado[ch.dataset.filtro] === ch.dataset.valor)));
  const sel = (id, v) => { const el = document.getElementById(id); if (el && el.value !== v) el.value = v; };
  sel('catCategoria', estado.categoria);
  sel('catOrden', estado.orden);
  const buscar = document.getElementById('catBuscar');
  if (buscar && buscar.value !== estado.q) buscar.value = estado.q;
  const n = filtrosActivos();
  document.querySelectorAll('[data-filtros-cuenta]').forEach(b => { b.textContent = n ? String(n) : ''; b.hidden = !n; });
}

function renderCatalogo(previos = 0) {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  const lista = listaFiltrada();
  const fila = grid.dataset.variante === 'lista';
  grid.innerHTML = lista.slice(0, estado.visibles).map((c, k) => (fila ? filaHTML(c, k >= previos) : cardHTML(c, k >= previos))).join('');
  const texto = lista.length === 1 ? '1 curso' : `${lista.length} cursos`;
  const cuenta = document.getElementById('catCuenta');
  if (cuenta) cuenta.textContent = texto;
  document.querySelectorAll('[data-cuenta-ver]').forEach(b => { b.textContent = lista.length ? `Ver ${texto}` : 'Sin cursos con estos filtros'; });
  const vacio = document.getElementById('catVacio');
  if (vacio) vacio.hidden = lista.length > 0;
  const mas = document.getElementById('catVerMas');
  if (mas) mas.hidden = lista.length <= estado.visibles;
  const limpiar = document.getElementById('catLimpiar');
  if (limpiar) limpiar.hidden = !hayFiltros();
  sincronizarControles();
  revelarNuevos(grid);
}

function aplicar(cambios, ir = false) {
  Object.assign(estado, cambios, { visibles: POR_PAGINA });
  renderCatalogo();
  if (ir) document.getElementById('cursos')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

function initCatalogo() {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  renderCatalogo();
  document.querySelectorAll('.chip[data-filtro]').forEach(ch => ch.addEventListener('click', () => aplicar({ [ch.dataset.filtro]: ch.dataset.valor })));
  document.getElementById('catCategoria')?.addEventListener('change', e => aplicar({ categoria: e.target.value }));
  document.getElementById('catOrden')?.addEventListener('change', e => aplicar({ orden: e.target.value }));
  const buscar = document.getElementById('catBuscar');
  let t = 0;
  buscar?.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => aplicar({ q: buscar.value }), 140);
  });
  document.getElementById('catBuscarForm')?.addEventListener('submit', e => { e.preventDefault(); aplicar({ q: buscar?.value ?? '' }); });
  const limpiar = () => aplicar({ ...ESTADO_INICIAL });
  document.getElementById('catLimpiar')?.addEventListener('click', limpiar);
  document.querySelectorAll('[data-limpiar]').forEach(b => b.addEventListener('click', limpiar));
  document.getElementById('catVerMas')?.addEventListener('click', () => {
    const previos = estado.visibles;
    estado.visibles += POR_PAGINA;
    renderCatalogo(previos);
  });
}

function irANivel(nivel) {
  if (Modal.abierto()) Modal.cerrar(false);
  aplicar({ ...ESTADO_INICIAL, nivel }, true);
}

function initAtajos() {
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-ir-nivel]');
    if (n) { e.preventDefault(); irANivel(n.dataset.irNivel); return; }
    const cat = e.target.closest('[data-ir-categoria]');
    if (cat) { e.preventDefault(); aplicar({ ...ESTADO_INICIAL, categoria: cat.dataset.irCategoria }, true); }
  });
  const kf = document.getElementById('kursfinder');
  kf?.addEventListener('submit', e => {
    e.preventDefault();
    const campo = n => kf.elements.namedItem(n)?.value || '';
    aplicar({ ...ESTADO_INICIAL, q: campo('q'), nivel: campo('nivel') || 'todos', modalidad: campo('modalidad') || 'todas' }, true);
  });
}

function trapFocus(cont, e) {
  if (e.key !== 'Tab') return;
  const f = [...cont.querySelectorAll('a[href], button:not([disabled]), input, select, summary, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !cont.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

const Filtros = {
  panel: null, abrirBtn: null, fondo: null, mq: null,
  init() {
    this.panel = document.getElementById('catFiltros');
    this.abrirBtn = document.getElementById('catAbrirFiltros');
    this.fondo = document.querySelector('.filtros-fondo');
    if (!this.panel || !this.abrirBtn) return;
    this.mq = window.matchMedia('(max-width: 760px)');
    const marcar = () => {
      if (this.mq.matches) {
        this.panel.querySelectorAll('[data-animate]').forEach(el => el.classList.add('in'));
        if (!this.abierto()) this.panel.setAttribute('inert', '');
      } else {
        this.cerrar(false);
        this.panel.removeAttribute('inert');
      }
    };
    marcar();
    this.mq.addEventListener('change', marcar);
    this.abrirBtn.addEventListener('click', () => this.abrir());
    this.fondo?.addEventListener('click', () => this.cerrar());
    this.panel.querySelectorAll('[data-cerrar-filtros]').forEach(b => b.addEventListener('click', () => this.cerrar()));
    this.panel.addEventListener('keydown', e => { if (this.abierto()) trapFocus(this.panel, e); });
  },
  abierto() { return this.panel?.classList.contains('open'); },
  abrir() {
    this.panel.removeAttribute('inert');
    this.panel.classList.add('open');
    this.fondo?.classList.add('open');
    this.abrirBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    this.panel.querySelector('button, select')?.focus();
  },
  cerrar(devolver = true) {
    if (!this.panel || !this.abierto()) return;
    this.panel.classList.remove('open');
    this.fondo?.classList.remove('open');
    this.abrirBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    if (this.mq?.matches) this.panel.setAttribute('inert', '');
    if (devolver) this.abrirBtn.focus();
  },
};

const TEST = [
  { frase: 'Ich ___ aus Argentinien.', opciones: ['komme', 'kommst', 'kommen'], ok: 0, pista: 'Yo vengo de Argentina.' },
  { frase: 'Wie ___ du?', opciones: ['heiße', 'heißt', 'heißen'], ok: 1, pista: 'Cómo te llamás?' },
  { frase: 'Ich habe ___ Bruder und zwei Schwestern.', opciones: ['ein', 'einen', 'einem'], ok: 1, pista: 'Tengo un hermano y dos hermanas.' },
  { frase: 'Gestern ___ ich ins Kino gegangen.', opciones: ['habe', 'bin', 'hat'], ok: 1, pista: 'Ayer fui al cine.' },
  { frase: 'Ich bleibe heute zu Hause, ___ ich krank bin.', opciones: ['weil', 'denn', 'deshalb'], ok: 0, pista: 'Hoy me quedo en casa porque me siento mal.' },
  { frase: 'Das ist die Frau, ___ ich gestern geholfen habe.', opciones: ['die', 'der', 'den'], ok: 1, pista: 'Es la mujer a la que ayudé ayer.' },
  { frase: 'Wenn ich mehr Zeit ___, würde ich öfter reisen.', opciones: ['hätte', 'habe', 'hatte'], ok: 0, pista: 'Si tuviera más tiempo, viajaría más seguido.' },
  { frase: 'Der Vertrag muss bis Freitag ___ werden.', opciones: ['unterschreiben', 'unterschrieben', 'unterschreibt'], ok: 1, pista: 'El contrato tiene que firmarse antes del viernes.' },
];
const RESULTADOS = [
  { hasta: 2, nivel: 'A1', curso: 'a1-1' },
  { hasta: 4, nivel: 'A2', curso: 'a2-1' },
  { hasta: 6, nivel: 'B1', curso: 'b1-1' },
  { hasta: 8, nivel: 'B2', curso: 'b2' },
];
const resultadoPara = aciertos => RESULTADOS.find(r => aciertos <= r.hasta) ?? RESULTADOS[RESULTADOS.length - 1];

const Test = {
  el: null, paso: 0, aciertos: 0, bloqueado: false,
  init() {
    this.el = document.getElementById('testCard');
    if (!this.el) return;
    this.el.addEventListener('click', e => {
      const b = e.target.closest('[data-test]');
      if (!b) return;
      const accion = b.dataset.test;
      if (accion === 'empezar') this.empezar();
      if (accion === 'cero') this.resultado(0, true);
      if (accion === 'repetir') this.empezar();
      if (accion === 'opcion') this.responder(Number(b.dataset.i), b);
    });
  },
  empezar() {
    this.paso = 0;
    this.aciertos = 0;
    this.pregunta();
  },
  pregunta() {
    const p = TEST[this.paso];
    const avance = Math.round((this.paso / TEST.length) * 100);
    this.el.innerHTML = `<div class="test-progreso"><p class="test-paso">Frase ${this.paso + 1} de ${TEST.length}</p><span class="test-barra" role="progressbar" aria-label="Avance del test" aria-valuemin="0" aria-valuemax="${TEST.length}" aria-valuenow="${this.paso}"><span style="width:${avance}%"></span></span></div>
      <p class="test-consigna">Elegí la palabra que completa la frase:</p>
      <p class="test-frase" lang="de">${esc(p.frase).replace('___', '<span class="test-hueco">_____</span>')}</p>
      <div class="test-opciones">${p.opciones.map((o, i) => `<button type="button" class="test-opcion" data-test="opcion" data-i="${i}" lang="de">${esc(o)}</button>`).join('')}<button type="button" class="test-opcion test-opcion--nose" data-test="opcion" data-i="-1">No sé</button></div>`;
    this.bloqueado = false;
    this.el.querySelector('.test-opcion')?.focus({ preventScroll: true });
  },
  responder(i, boton) {
    if (this.bloqueado) return;
    this.bloqueado = true;
    const p = TEST[this.paso];
    if (i === p.ok) this.aciertos++;
    boton.classList.add('is-elegida');
    setTimeout(() => {
      this.paso++;
      if (this.paso < TEST.length) this.pregunta();
      else this.resultado(this.aciertos);
    }, reduceMotion ? 0 : 320);
  },
  resultado(aciertos, desdeCero = false) {
    const r = resultadoPara(aciertos);
    const c = getCurso(r.curso);
    const n = NIVELES[r.nivel];
    const detalle = desdeCero ? 'Arrancás de cero: el primer módulo es para vos.' : `Acertaste ${aciertos} de ${TEST.length} frases.`;
    const mensaje = desdeCero ? 'Hola! Quiero empezar a estudiar alemán desde cero. Me pasás los días de los próximos grupos?' : `Hola! Hice el test de nivel en la web y me dio ${r.nivel} (${aciertos} de ${TEST.length}). Quiero consultar por las clases.`;
    this.el.innerHTML = `<div class="test-resultado">
      <p class="test-paso">${esc(detalle)}</p>
      <p class="test-nivel"><span class="test-nivel-cod">${r.nivel}</span><span class="test-nivel-txt"><span>Tu punto de partida</span><strong>${esc(n.nombre)}</strong></span></p>
      <p class="test-desc">${esc(n.puede)}</p>
      ${c ? `<div class="test-curso"><p class="test-curso-etq">Te recomiendo empezar por</p><p class="test-curso-tit">${esc(c.titulo)}</p><p class="test-curso-datos">${esc(MODALIDADES[c.modalidad])} · ${datosCurso(c)} · ${formatearPrecio(precioFinal(c))}</p><div class="test-curso-acciones"><button type="button" class="btn btn-primary btn-chico" data-curso="${c.id}">Ver el programa</button>${botonAgregar(c)}</div></div>` : ''}
      <div class="test-links"><button type="button" class="btn-link" data-ir-nivel="${r.nivel}">Ver todos los cursos de ${r.nivel}</button><a class="btn-link" href="${esc(wspLink(mensaje))}" target="_blank" rel="noopener">Mandarme el resultado por WhatsApp</a><button type="button" class="btn-link" data-test="repetir">Repetir el test</button></div>
      <p class="test-nota">Es una orientación: en la primera clase lo confirmamos.</p>
    </div>`;
    this.el.querySelector('.test-resultado')?.focus?.();
  },
};

function initTrayecto() {
  const cont = document.querySelector('[data-trayecto-tabs]');
  if (!cont || !document.body.classList.contains('m1')) return;
  const tabs = [...cont.querySelectorAll('[role="tab"]')];
  const panels = [...cont.querySelectorAll('[role="tabpanel"]')];
  const mostrar = (i, foco = false) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    if (foco) tabs[i].focus();
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => mostrar(i)));
  cont.querySelector('[role="tablist"]')?.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = tabs.length - 1;
    if (j < 0) return;
    e.preventDefault();
    mostrar(j, true);
  });
  mostrar(0);
}

function minutosModulo(mod) {
  const total = mod.clases.reduce((s, k) => {
    const x = /^(\d+)\s*×\s*(\d+)\s*min/.exec(k.duracion);
    if (x) return s + Number(x[1]) * Number(x[2]);
    const y = /^(\d+)\s*min/.exec(k.duracion);
    return y ? s + Number(y[1]) : s;
  }, 0);
  const hs = Math.floor(total / 60);
  const resto = total % 60;
  const tiempo = `${hs ? `${hs} h` : ''}${hs && resto ? ' ' : ''}${resto ? `${resto} min` : ''}`;
  return `${mod.clases.length} temas${tiempo ? ` · ${tiempo}` : ''}`;
}

function modalHTML(c) {
  const media = c.portada
    ? `<div class="md-media md-media--foto"><img src="images/${c.portada}.webp" alt="${esc(c.alt)}" width="1024" height="1024"></div>`
    : `<div class="md-media">${portadaHTML(c, ' portada--grande')}</div>`;
  const modulos = c.modulos.map((mod, i) => `<details class="md-modulo"${i === 0 ? ' open' : ''}>
      <summary><span class="md-mod-num">Unidad ${i + 1}</span><span class="md-mod-titulo" lang="de">${esc(mod.titulo)}</span><span class="md-mod-datos">${minutosModulo(mod)}</span><span class="md-mod-ico">${ICONOS.chev}</span></summary>
      <ol>${mod.clases.map(k => `<li class="md-clase"><span class="md-clase-ico" title="${TIPOS[k.tipo]}">${ICONOS[k.tipo]}</span><span class="md-clase-titulo">${esc(k.titulo)}${k.preview ? '<span class="md-preview">Vista previa</span>' : ''}</span><span class="md-clase-dur">${esc(TIPOS[k.tipo])} · ${esc(k.duracion)}</span></li>`).join('')}</ol>
    </details>`).join('');
  const ficha = [
    ['Nivel', c.nivelTexto],
    ['Modalidad', MODALIDADES[c.modalidad]],
    ['Duración', c.duracion],
    ['Ritmo', c.frecuencia],
    ['Acceso', 'Aula con tu usuario, desde el celu o la compu'],
  ].map(([t, d]) => `<div><dt>${t}</dt><dd>${esc(d)}</dd></div>`).join('');
  const dentro = Cart.has(c.id);
  return `<div class="md-top">
    ${media}
    <div class="md-info">
      <p class="md-meta">${esc(CATEGORIAS[c.categoria])} · ${esc(c.nivelTexto)}</p>
      <h2 class="md-titulo" id="modalTitulo">${esc(c.titulo)}</h2>
      <p class="md-promesa">${esc(c.descripcionCorta)}</p>
      <div class="md-precio">${precioHTML(c)}<span class="precio-nota">${esc(c.precioNota)}</span>${c.descuento > 0 ? `<span class="md-ahorro">Ahorrás ${formatearPrecio(c.precio - precioFinal(c))}</span>` : ''}</div>
      <div class="md-ctas"><button type="button" class="btn btn-primary" data-buy="${c.id}">Inscribirme ahora</button><button type="button" class="btn btn-ghost${dentro ? ' is-added' : ''}" data-add="${c.id}">${dentro ? `${ICONOS.check}<span>En tu inscripción</span>` : '<span>Agregar a mi inscripción</span>'}</button></div>
      <dl class="md-ficha">${ficha}</dl>
    </div>
  </div>
  <div class="md-cuerpo">
    <div class="md-principal">
      <h3>De qué se trata</h3>
      <p>${esc(c.descripcionCompleta)}</p>
      <h3>Al terminar vas a poder</h3>
      <ul class="md-lista">${c.resultados.map(r => `<li>${ICONOS.check}${esc(r)}</li>`).join('')}</ul>
      <h3>Programa</h3>
      <div class="md-programa">${modulos}</div>
    </div>
    <div class="md-lado">
      <h3>Qué incluye</h3>
      <ul class="md-lista md-lista--simple">${c.incluye.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <h3>Antes de empezar</h3>
      <ul class="md-lista md-lista--simple">${c.requisitos.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="md-docente"><span class="marca-a" aria-hidden="true">Ä</span><div><p class="md-docente-tit">Quién da las clases</p><p>Las doy yo, de principio a fin: te escucho, corrijo tu pronunciación y preparo el material de tu nivel.</p></div></div>
      <h3>Dudas sobre este curso</h3>
      ${faqsCurso(c).map(([q, a]) => `<details class="md-faq"><summary>${esc(q)}<span class="md-mod-ico">${ICONOS.chev}</span></summary><p>${esc(a)}</p></details>`).join('')}
    </div>
  </div>`;
}

function faqsCurso(c) {
  if (c.modalidad === 'grabado') return [
    ['Lo puedo ver desde el celular?', 'Sí, desde el celu, la tablet o la compu, entrando al aula con tu usuario.'],
    ['Lo puedo combinar con un grupo?', 'Sí: muchos lo usan para repasar lo que ven en las clases en vivo.'],
  ];
  if (c.modalidad === 'vivo-individual') return [
    ['Cómo coordinamos los horarios?', 'Al inscribirte me escribís por WhatsApp y elegimos los días y el horario de cada clase.'],
    ['Puedo enfocarme en algo puntual?', 'Sí: un viaje, una entrevista, un examen o solo conversar. El plan se arma con vos.'],
  ];
  return [
    ['Necesito cámara?', 'Conviene, porque la clase es para hablar. Con auriculares y micrófono alcanza para arrancar.'],
    ['Qué pasa si falto a una clase?', 'El material de esa clase queda en el aula para que lo repases antes de la siguiente.'],
  ];
}

const Modal = {
  el: null, cuerpo: null, panel: null, volver: null, timer: 0,
  init() {
    this.el = document.getElementById('cursoModal');
    if (!this.el) return;
    this.cuerpo = document.getElementById('modalCuerpo');
    this.panel = this.el.querySelector('.modal-panel');
    this.el.querySelectorAll('[data-cerrar-modal]').forEach(b => b.addEventListener('click', () => this.cerrar()));
    this.el.addEventListener('keydown', e => trapFocus(this.panel, e));
  },
  abierto() { return Boolean(this.el && !this.el.hidden); },
  abrir(id, origen) {
    const c = getCurso(id);
    if (!c || !this.el) return;
    clearTimeout(this.timer);
    this.volver = origen || document.activeElement;
    this.cuerpo.innerHTML = modalHTML(c);
    this.panel.scrollTop = 0;
    this.el.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => requestAnimationFrame(() => this.el.classList.add('open')));
    this.panel.focus({ preventScroll: true });
    intentar(() => { const u = new URL(location.href); u.searchParams.set('curso', id); window.history.replaceState(null, '', u); });
  },
  cerrar(devolver = true) {
    if (!this.el || this.el.hidden) return;
    this.el.classList.remove('open');
    if (!Drawer.abierto()) document.body.classList.remove('no-scroll');
    this.timer = setTimeout(() => { this.el.hidden = true; }, reduceMotion ? 0 : 320);
    intentar(() => { const u = new URL(location.href); u.searchParams.delete('curso'); window.history.replaceState(null, '', u); });
    if (devolver && this.volver && document.contains(this.volver)) this.volver.focus({ preventScroll: true });
  },
};

const Drawer = {
  el: null, panel: null, volver: null, timer: 0,
  init() {
    this.el = document.getElementById('cartDrawer');
    if (!this.el) return;
    this.panel = this.el.querySelector('.drawer-panel');
    this.el.querySelectorAll('[data-cerrar-cart]').forEach(b => b.addEventListener('click', () => this.cerrar()));
    this.el.addEventListener('keydown', e => trapFocus(this.panel, e));
    this.render();
    document.addEventListener('cart:updated', () => this.render());
  },
  abierto() { return Boolean(this.el && !this.el.hidden); },
  render() {
    const items = document.getElementById('cartItems');
    const pie = document.getElementById('cartPie');
    if (!items || !pie) return;
    const lista = Cart.get().map(i => getCurso(i.id)).filter(Boolean);
    if (!lista.length) {
      items.innerHTML = '<div class="drawer-vacio"><p class="drawer-vacio-titulo">Todavía no elegiste ningún curso.</p><p>Sumá uno desde la lista o hacé el test para saber por dónde empezar.</p><a class="btn btn-ghost" href="#cursos" data-cerrar-cart-link>Ver los cursos</a></div>';
      pie.innerHTML = '';
      items.querySelector('[data-cerrar-cart-link]')?.addEventListener('click', () => this.cerrar(false));
      return;
    }
    items.innerHTML = `<ul class="drawer-lista">${lista.map(c => `<li class="drawer-item">
        ${portadaHTML(c, ' portada--mini')}
        <div class="drawer-item-info"><p class="drawer-item-titulo">${esc(c.titulo)}</p><p class="drawer-item-meta">${esc(MODALIDADES[c.modalidad])} · ${esc(c.duracion)}</p>${precioHTML(c)}</div>
        <button type="button" class="drawer-quitar" data-quitar="${c.id}" aria-label="Quitar ${esc(c.titulo)}">${ICONOS.trash}</button>
      </li>`).join('')}</ul>`;
    const ahorro = Cart.ahorro();
    pie.innerHTML = `${ahorro > 0 ? `<p class="drawer-fila drawer-ahorro"><span>Ahorrás</span><span>${formatearPrecio(ahorro)}</span></p>` : ''}
      <p class="drawer-fila drawer-total"><span>Total</span><span>${formatearPrecio(Cart.total())}</span></p>
      <button type="button" class="btn btn-primary btn-bloque" id="btnFinalizar">Finalizar inscripción</button>
      <p class="drawer-nota">Al pagar te llega tu usuario para entrar al aula y ver el material.</p>`;
    items.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => {
      const c = getCurso(b.dataset.quitar);
      Cart.remove(b.dataset.quitar);
      showToast(`Sacaste «${c?.titulo ?? 'el curso'}» de tu inscripción.`);
      this.panel.focus({ preventScroll: true });
    }));
    pie.querySelector('#btnFinalizar')?.addEventListener('click', e => {
      const b = e.currentTarget;
      b.disabled = true;
      b.textContent = 'Procesando…';
      setTimeout(() => {
        b.disabled = false;
        b.textContent = 'Finalizar inscripción';
        showToast('El pago y la creación automática de tu cuenta se activan al llevar la plataforma a producción.');
      }, 800);
    });
  },
  abrir(origen) {
    if (!this.el) return;
    clearTimeout(this.timer);
    this.volver = origen || document.activeElement;
    this.el.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => requestAnimationFrame(() => this.el.classList.add('open')));
    this.panel.focus({ preventScroll: true });
  },
  cerrar(devolver = true) {
    if (!this.el || this.el.hidden) return;
    this.el.classList.remove('open');
    if (!Modal.abierto()) document.body.classList.remove('no-scroll');
    this.timer = setTimeout(() => { this.el.hidden = true; }, reduceMotion ? 0 : 380);
    if (devolver && this.volver && document.contains(this.volver)) this.volver.focus({ preventScroll: true });
  },
};

function actualizarBotones() {
  document.querySelectorAll('[data-add]').forEach(b => {
    const c = getCurso(b.dataset.add);
    if (!c) return;
    const dentro = Cart.has(c.id);
    b.classList.toggle('is-added', dentro);
    const largo = b.closest('.md-ctas');
    b.innerHTML = dentro ? `${ICONOS.check}<span>${largo ? 'En tu inscripción' : 'Agregado'}</span>` : `<span>${largo ? 'Agregar a mi inscripción' : 'Agregar'}</span>`;
    if (!largo) b.setAttribute('aria-label', `${dentro ? 'Ya está en tu inscripción' : 'Agregar a mi inscripción'}: ${c.titulo}`);
  });
}

function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(b => {
    b.textContent = n; b.hidden = n === 0;
    b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
  });
}

function initAcciones() {
  document.addEventListener('click', e => {
    const ver = e.target.closest('[data-curso]');
    if (ver) { e.preventDefault(); Modal.abrir(ver.dataset.curso, ver); return; }
    const add = e.target.closest('[data-add]');
    if (add) {
      const c = getCurso(add.dataset.add);
      if (!c) return;
      if (Cart.has(c.id)) { Drawer.abrir(add); return; }
      Cart.add(c);
      showToast(`Sumaste «${c.titulo}» a tu inscripción.`);
      return;
    }
    const buy = e.target.closest('[data-buy]');
    if (buy) {
      const c = getCurso(buy.dataset.buy);
      if (!c) return;
      Cart.add(c);
      const origen = Modal.volver;
      if (Modal.abierto()) Modal.cerrar(false);
      Drawer.abrir(origen && document.contains(origen) ? origen : buy);
      return;
    }
    const abrir = e.target.closest('[data-open-cart]');
    if (abrir) Drawer.abrir(abrir);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (Drawer.abierto()) Drawer.cerrar();
    else if (Modal.abierto()) Modal.cerrar();
    else if (Filtros.abierto()) Filtros.cerrar();
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); actualizarBotones(); });
  updateCartBadge();
}

function initFloats() {
  const wsp = document.getElementById('wsp-float');
  const cart = document.getElementById('cart-float');
  const sync = () => {
    const scrolled = window.scrollY > 600;
    wsp?.classList.toggle('visible', scrolled);
    cart?.classList.toggle('visible', scrolled || Cart.count() > 0);
  };
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('cart:updated', sync);
  cart?.addEventListener('click', () => Drawer.abrir(cart));
  sync();
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;
  let bd = document.querySelector('.nav-backdrop');
  if (!bd) { bd = document.createElement('div'); bd.className = 'nav-backdrop'; (document.querySelector('.site-header') || document.body).appendChild(bd); }
  const desktopMq = window.matchMedia('(min-width: 1025px)');
  const close = () => {
    nav.classList.remove('open'); bd.classList.remove('open');
    if (!desktopMq.matches) nav.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll');
  };
  const open = () => {
    nav.classList.add('open'); bd.classList.add('open'); nav.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true'); document.body.classList.add('no-scroll');
    nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () => (nav.classList.contains('open') ? close() : open()));
  closeBtn?.addEventListener('click', () => { close(); toggle.focus(); });
  bd.addEventListener('click', close);
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  const syncInert = () => {
    if (desktopMq.matches) nav.removeAttribute('inert');
    else if (!nav.classList.contains('open')) nav.setAttribute('inert', '');
  };
  desktopMq.addEventListener('change', syncInert);
  syncInert();
}

function initModelBarScroll() {
  const bar = document.querySelector('.gw-modelos');
  if (!bar) return;
  let showTimer = 0;
  let frame = 0;
  const update = () => {
    frame = 0;
    if (window.scrollY <= 8) {
      bar.classList.remove('gw-modelos--scrolling');
      return;
    }
    bar.classList.add('gw-modelos--scrolling');
    clearTimeout(showTimer);
    showTimer = setTimeout(() => bar.classList.remove('gw-modelos--scrolling'), 120);
  };
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
}

function initDeepLink() {
  const id = intentar(() => new URLSearchParams(location.search).get('curso'));
  if (id && getCurso(id)) Modal.abrir(id, null);
}

initModelBarScroll();
initDestacados();
initCatalogo();
Filtros.init();
initAtajos();
Test.init();
initTrayecto();
Modal.init();
Drawer.init();
initAcciones();
initFloats();
initReveals();
initNav();
initDeepLink();
