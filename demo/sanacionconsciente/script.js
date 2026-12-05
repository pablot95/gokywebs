const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

const DISCIPLINAS = {"yoga": "Yoga", "ayurveda": "Ayurveda", "bio": "Biorecodificación"};
const MODALIDADES = {"vivo": "En vivo", "grabado": "Grabado", "hibrido": "Grabado + en vivo"};
const CURSOS = [
  {
    "id": "yoga-en-vivo",
    "titulo": "Yoga en vivo: grupo semanal por videollamada",
    "disciplina": "yoga",
    "modalidad": "vivo",
    "nivel": "Todos los niveles",
    "precio": 28000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "4 clases por mes · 60 min",
    "cantidadClases": 4,
    "unidad": "clases en vivo",
    "badge": "En vivo",
    "destacado": 1,
    "portada": "images/yoga-grupo-cuadrado-640.webp",
    "portadaGrande": "images/yoga-grupo-cuadrado.webp",
    "alt": "Grupo de alumnos estirando el costado sentados en sus mats durante una clase de yoga",
    "descripcionCorta": "Una clase por semana en vivo: posturas, respiración y relajación, con correcciones en el momento.",
    "descripcionCompleta": "Te sumás a un grupo que practica una vez por semana por videollamada. Cada clase arranca con respiración y movilidad, sigue con una secuencia de posturas pensada para quienes están ese día y cierra con una relajación guiada. Podés preguntar en el momento y te sugiero variantes si algo molesta.",
    "resultados": [
      "Practicar con guía en vivo una vez por semana",
      "Ajustar las posturas con correcciones en el momento",
      "Sostener el hábito con un grupo y un horario fijo"
    ],
    "requisitos": [
      "Un mat o una manta firme y ropa cómoda",
      "Un espacio libre de 2 × 1 metros"
    ],
    "incluye": [
      "4 clases en vivo de 60 minutos por mes",
      "Enlace fijo de videollamada",
      "Audio de relajación para practicar entre clases"
    ],
    "etiquetas": [
      "videollamada",
      "grupo",
      "semanal",
      "principiantes",
      "posturas",
      "respiracion"
    ],
    "modulos": [
      {
        "titulo": "Llegar al mat",
        "clases": [
          {
            "titulo": "Respiración consciente",
            "duracion": "10 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Movilidad de columna",
            "duracion": "10 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Saludo al sol suave",
            "duracion": "5 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "La secuencia del día",
        "clases": [
          {
            "titulo": "Posturas de pie y equilibrio",
            "duracion": "15 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Aperturas de cadera",
            "duracion": "10 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Torsiones y extensiones",
            "duracion": "5 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Cierre de la clase",
        "clases": [
          {
            "titulo": "Relajación guiada",
            "duracion": "8 min",
            "tipo": "audio",
            "preview": true
          },
          {
            "titulo": "Meditación breve",
            "duracion": "5 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Preguntas del grupo",
            "duracion": "2 min",
            "tipo": "vivo"
          }
        ]
      }
    ]
  },
  {
    "id": "yoga-desde-cero",
    "titulo": "Yoga desde cero: 8 clases para empezar en casa",
    "disciplina": "yoga",
    "modalidad": "grabado",
    "nivel": "Inicial",
    "precio": 24000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "8 clases · 25 a 40 min",
    "cantidadClases": 8,
    "unidad": "clases",
    "badge": "Para empezar",
    "destacado": 2,
    "portada": "images/yoga-postura-cuadrado-640.webp",
    "portadaGrande": "images/yoga-postura-cuadrado.webp",
    "alt": "Mujer de pie sobre un mat lila en postura de montaña, en una sala luminosa",
    "descripcionCorta": "Las posturas base, la respiración y cómo armar tu práctica, explicado paso a paso para hacer en casa.",
    "descripcionCompleta": "Un curso grabado para quienes nunca hicieron yoga o quieren retomar sin lastimarse. Cada clase suma algo nuevo sobre la anterior: la respiración, la alineación de las posturas de pie, el trabajo en el piso y, al final, una práctica completa para repetir cuando quieras.",
    "resultados": [
      "Conocer las posturas base y cómo adaptarlas a tu cuerpo",
      "Respirar con el movimiento, sin apurarte",
      "Armar una práctica corta para hacer por tu cuenta"
    ],
    "requisitos": [
      "No necesitás experiencia",
      "Un mat o una manta firme"
    ],
    "incluye": [
      "8 clases en video",
      "Guía en PDF con las posturas de cada clase",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "principiantes",
      "inicial",
      "posturas",
      "casa",
      "respiracion",
      "grabado"
    ],
    "modulos": [
      {
        "titulo": "Primeros pasos",
        "clases": [
          {
            "titulo": "Qué es una práctica de yoga",
            "duracion": "12 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Respiración completa",
            "duracion": "18 min",
            "tipo": "video"
          },
          {
            "titulo": "Postura de montaña y alineación",
            "duracion": "22 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Posturas de pie",
        "clases": [
          {
            "titulo": "Guerreros I y II",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Triángulo y equilibrio",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Saludo al sol paso a paso",
            "duracion": "35 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "En el piso",
        "clases": [
          {
            "titulo": "Aperturas de cadera",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Torsiones suaves",
            "duracion": "25 min",
            "tipo": "video"
          },
          {
            "titulo": "Práctica completa de 40 minutos",
            "duracion": "40 min",
            "tipo": "video"
          },
          {
            "titulo": "Guía de posturas",
            "duracion": "PDF",
            "tipo": "pdf"
          }
        ]
      }
    ]
  },
  {
    "id": "yoga-restaurativo",
    "titulo": "Yoga restaurativo: posturas con soporte para bajar el ritmo",
    "disciplina": "yoga",
    "modalidad": "grabado",
    "nivel": "Todos los niveles",
    "precio": 19000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "6 clases · 30 a 45 min",
    "cantidadClases": 6,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/yoga-restaurativo-640.webp",
    "portadaGrande": "images/yoga-restaurativo.webp",
    "alt": "Manta rosa doblada con un almohadón lila y un bloque de corcho sobre el piso de madera",
    "descripcionCorta": "Posturas sostenidas con almohadones, mantas y bloques para soltar tensión y descansar.",
    "descripcionCompleta": "El yoga restaurativo usa elementos de apoyo para quedarte varios minutos en cada postura sin esfuerzo. Es una práctica lenta, buena para el final del día o para semanas de mucho cansancio. Te muestro cómo reemplazar cada elemento con cosas que tenés en casa.",
    "resultados": [
      "Usar almohadones y mantas para sostener cada postura",
      "Tener una práctica corta para bajar el ritmo",
      "Preparar el cuerpo para el descanso de la noche"
    ],
    "requisitos": [
      "Dos mantas o almohadones y un bloque (sirve un libro grueso)"
    ],
    "incluye": [
      "6 clases en video",
      "Audio de relajación de 15 minutos",
      "Lista de elementos y cómo reemplazarlos"
    ],
    "etiquetas": [
      "restaurativo",
      "descanso",
      "relajacion",
      "estres",
      "suave",
      "grabado"
    ],
    "modulos": [
      {
        "titulo": "Preparar el espacio",
        "clases": [
          {
            "titulo": "Elementos de apoyo y reemplazos",
            "duracion": "10 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Postura del niño con soporte",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Respiración lenta",
            "duracion": "12 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Soltar",
        "clases": [
          {
            "titulo": "Piernas en la pared",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Apertura de pecho con manta",
            "duracion": "35 min",
            "tipo": "video"
          },
          {
            "titulo": "Torsión reclinada",
            "duracion": "30 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Descanso",
        "clases": [
          {
            "titulo": "Relajación con soporte",
            "duracion": "45 min",
            "tipo": "video"
          },
          {
            "titulo": "Audio de relajación",
            "duracion": "15 min",
            "tipo": "audio"
          },
          {
            "titulo": "Rutina corta para la noche",
            "duracion": "20 min",
            "tipo": "video"
          }
        ]
      }
    ]
  },
  {
    "id": "formacion-ayurveda",
    "titulo": "Formación en Ayurveda: alimentación consciente",
    "disciplina": "ayurveda",
    "modalidad": "hibrido",
    "nivel": "Formación",
    "precio": 96000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "5 módulos · 20 clases + 5 encuentros",
    "cantidadClases": 20,
    "unidad": "clases",
    "badge": "Formación",
    "destacado": 3,
    "portada": "images/ayurveda-alimentacion-640.webp",
    "portadaGrande": "images/ayurveda-alimentacion.webp",
    "alt": "Bowl de quinoa con hojas verdes, calabaza y remolacha asadas sobre un lienzo rosa",
    "descripcionCorta": "Los fundamentos del Ayurveda aplicados a lo que comés: tu constitución, las estaciones y cómo armar tu plato.",
    "descripcionCompleta": "Una formación para entender el Ayurveda desde la alimentación. Recorrés los cinco elementos y los tres doshas, aprendés a reconocer tu constitución y a elegir qué, cuándo y cómo comer según el momento del día y del año. Las clases son grabadas, con material para descargar, y cada módulo cierra con un encuentro en vivo para practicar y hacer preguntas.",
    "resultados": [
      "Reconocer tu constitución y cómo cambia con las estaciones",
      "Armar comidas según tu dosha",
      "Sumar rutinas diarias que acompañan la digestión"
    ],
    "requisitos": [
      "No necesitás conocimientos previos",
      "Ganas de cocinar y probar en tu casa"
    ],
    "incluye": [
      "20 clases en video y apuntes en PDF",
      "5 encuentros en vivo por videollamada",
      "Recetario de cocina ayurvédica"
    ],
    "etiquetas": [
      "alimentacion",
      "doshas",
      "vata",
      "pitta",
      "kapha",
      "cocina",
      "formacion",
      "nutricion"
    ],
    "modulos": [
      {
        "titulo": "Fundamentos: los cinco elementos",
        "clases": [
          {
            "titulo": "Qué es el Ayurveda",
            "duracion": "24 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Los cinco elementos en el cuerpo",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Apuntes del módulo",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "60 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Los tres doshas: vata, pitta y kapha",
        "clases": [
          {
            "titulo": "Vata: aire y espacio",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Pitta: fuego y agua",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Kapha: agua y tierra",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Cuestionario de constitución",
            "duracion": "PDF",
            "tipo": "pdf"
          }
        ]
      },
      {
        "titulo": "Alimentación según tu constitución",
        "clases": [
          {
            "titulo": "Los seis sabores",
            "duracion": "32 min",
            "tipo": "video"
          },
          {
            "titulo": "Armar tu plato",
            "duracion": "35 min",
            "tipo": "video"
          },
          {
            "titulo": "Qué comer en cada momento del día",
            "duracion": "26 min",
            "tipo": "video"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "60 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Rutinas y estaciones",
        "clases": [
          {
            "titulo": "La rutina diaria (dinacharya)",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Comer según la estación",
            "duracion": "26 min",
            "tipo": "video"
          },
          {
            "titulo": "Infusiones y especias",
            "duracion": "22 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Cocina consciente",
        "clases": [
          {
            "titulo": "Cocina básica ayurvédica",
            "duracion": "40 min",
            "tipo": "video"
          },
          {
            "titulo": "Recetario",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Encuentro en vivo de cierre",
            "duracion": "60 min",
            "tipo": "vivo"
          }
        ]
      }
    ]
  },
  {
    "id": "rituales-ayurveda",
    "titulo": "Rituales diarios de Ayurveda: infusiones, especias y rutinas",
    "disciplina": "ayurveda",
    "modalidad": "grabado",
    "nivel": "Inicial",
    "precio": 16000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "5 clases · 20 a 30 min",
    "cantidadClases": 5,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/infusion-hierbas-640.webp",
    "portadaGrande": "images/infusion-hierbas.webp",
    "alt": "Taza de infusión de menta junto a un cuenco de hierbas secas y hojas frescas",
    "descripcionCorta": "Pequeños hábitos para la mañana y la noche, con infusiones y especias que ya tenés en la cocina.",
    "descripcionCompleta": "Un curso corto para empezar a llevar el Ayurveda a tu día sin cambiar todo de golpe. Vemos una rutina de mañana y una de noche, cómo preparar infusiones según la estación y qué especias suman a tus comidas de siempre.",
    "resultados": [
      "Armar una rutina simple de mañana y de noche",
      "Preparar infusiones según la estación",
      "Sumar especias a tus comidas de todos los días"
    ],
    "requisitos": [
      "No necesitás conocimientos previos"
    ],
    "incluye": [
      "5 clases en video",
      "Guía de infusiones en PDF",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "infusiones",
      "hierbas",
      "especias",
      "rutinas",
      "te",
      "habitos",
      "grabado"
    ],
    "modulos": [
      {
        "titulo": "La mañana",
        "clases": [
          {
            "titulo": "Despertar con calma",
            "duracion": "20 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Agua tibia y especias",
            "duracion": "18 min",
            "tipo": "video"
          },
          {
            "titulo": "Rutina de 10 minutos",
            "duracion": "22 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Infusiones",
        "clases": [
          {
            "titulo": "Infusiones según la estación",
            "duracion": "25 min",
            "tipo": "video"
          },
          {
            "titulo": "Mezclas para la tarde",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Guía de infusiones",
            "duracion": "PDF",
            "tipo": "pdf"
          }
        ]
      },
      {
        "titulo": "La noche",
        "clases": [
          {
            "titulo": "Una cena liviana",
            "duracion": "24 min",
            "tipo": "video"
          },
          {
            "titulo": "Ritual para descansar",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Audio de cierre del día",
            "duracion": "10 min",
            "tipo": "audio"
          }
        ]
      }
    ]
  },
  {
    "id": "formacion-biorecodificacion",
    "titulo": "Formación en Biorecodificación: escuchar al cuerpo y las emociones",
    "disciplina": "bio",
    "modalidad": "hibrido",
    "nivel": "Formación",
    "precio": 110000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "6 módulos · 24 clases + 6 encuentros",
    "cantidadClases": 24,
    "unidad": "clases",
    "badge": "Formación",
    "destacado": 4,
    "portada": "images/escuchar-al-cuerpo-640.webp",
    "portadaGrande": "images/escuchar-al-cuerpo.webp",
    "alt": "Manos apoyadas sobre el abdomen de una persona sentada con un pañuelo rosa",
    "descripcionCorta": "Herramientas para leer lo que el cuerpo expresa, ponerle palabras a las emociones y acompañar ese proceso.",
    "descripcionCompleta": "Una formación para aprender a escuchar al cuerpo y a las emociones como parte de un mismo proceso. Trabajamos la relación entre lo que sentís en el cuerpo, lo que vivís y lo que te emociona, la historia familiar y los vínculos, y herramientas de acompañamiento. Las clases son grabadas y cada módulo tiene un encuentro en vivo para practicar en grupo.",
    "resultados": [
      "Reconocer cómo se expresan las emociones en el cuerpo",
      "Hacer preguntas que abren la escucha",
      "Practicar herramientas de acompañamiento en grupo"
    ],
    "requisitos": [
      "No necesitás formación previa",
      "Disponibilidad para el encuentro en vivo de cada módulo"
    ],
    "incluye": [
      "24 clases en video y apuntes en PDF",
      "6 encuentros en vivo por videollamada",
      "Ejercicios de escritura y registro corporal"
    ],
    "etiquetas": [
      "emociones",
      "cuerpo",
      "sanar",
      "biodecodificacion",
      "familia",
      "vinculos",
      "formacion",
      "terapia"
    ],
    "modulos": [
      {
        "titulo": "Bases de la biorecodificación",
        "clases": [
          {
            "titulo": "Qué es y qué no es",
            "duracion": "26 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "El cuerpo como mensaje",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Apuntes del módulo",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Emociones y memoria",
        "clases": [
          {
            "titulo": "Las emociones básicas",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Memoria emocional",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Registro corporal",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Historia familiar y vínculos",
        "clases": [
          {
            "titulo": "El árbol familiar",
            "duracion": "34 min",
            "tipo": "video"
          },
          {
            "titulo": "Lealtades y repeticiones",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "El lenguaje del cuerpo",
        "clases": [
          {
            "titulo": "Escuchar los síntomas",
            "duracion": "32 min",
            "tipo": "video"
          },
          {
            "titulo": "Preguntas que abren",
            "duracion": "28 min",
            "tipo": "video"
          },
          {
            "titulo": "Ejercicio de escritura",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Encuentro en vivo",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Herramientas de acompañamiento",
        "clases": [
          {
            "titulo": "Presencia y escucha",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Visualización guiada",
            "duracion": "25 min",
            "tipo": "audio"
          },
          {
            "titulo": "Práctica entre compañeros",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Integración",
        "clases": [
          {
            "titulo": "Tu propio proceso",
            "duracion": "30 min",
            "tipo": "video"
          },
          {
            "titulo": "Cierre y próximos pasos",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Encuentro en vivo de cierre",
            "duracion": "75 min",
            "tipo": "vivo"
          }
        ]
      }
    ]
  },
  {
    "id": "escuchar-al-cuerpo",
    "titulo": "Escuchar al cuerpo: taller introductorio de biorecodificación",
    "disciplina": "bio",
    "modalidad": "grabado",
    "nivel": "Inicial",
    "precio": 14000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "4 clases · 25 min",
    "cantidadClases": 4,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/relajacion-guiada-640.webp",
    "portadaGrande": "images/relajacion-guiada.webp",
    "alt": "Mujer acostada boca arriba sobre un mat celeste, con los ojos cerrados, en una sala tranquila",
    "descripcionCorta": "Un primer acercamiento: ejercicios simples para registrar lo que sentís y ponerle palabras.",
    "descripcionCompleta": "Un taller grabado para conocer la biorecodificación desde la experiencia. Con ejercicios de respiración, registro corporal y escritura, empezás a notar dónde se aloja la tensión y qué emociones aparecen cuando le prestás atención.",
    "resultados": [
      "Hacer un escaneo corporal guiado",
      "Registrar emociones y sensaciones en un cuaderno",
      "Saber si querés seguir con la formación o con sesiones individuales"
    ],
    "requisitos": [
      "Un cuaderno y un momento tranquilo"
    ],
    "incluye": [
      "4 clases en video",
      "Escaneo corporal en audio",
      "Cuaderno de registro en PDF"
    ],
    "etiquetas": [
      "introductorio",
      "emociones",
      "cuerpo",
      "escaneo",
      "relajacion",
      "grabado",
      "taller"
    ],
    "modulos": [
      {
        "titulo": "Llegar al cuerpo",
        "clases": [
          {
            "titulo": "Bienvenida y propuesta",
            "duracion": "12 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Respiración y presencia",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Escaneo corporal",
            "duracion": "18 min",
            "tipo": "audio"
          }
        ]
      },
      {
        "titulo": "Sentir y nombrar",
        "clases": [
          {
            "titulo": "Sensaciones y emociones",
            "duracion": "25 min",
            "tipo": "video"
          },
          {
            "titulo": "Cuaderno de registro",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Ejercicio de escritura",
            "duracion": "15 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Integrar",
        "clases": [
          {
            "titulo": "Lo que el cuerpo cuenta",
            "duracion": "25 min",
            "tipo": "video"
          },
          {
            "titulo": "Relajación final",
            "duracion": "15 min",
            "tipo": "audio"
          },
          {
            "titulo": "Cómo seguir",
            "duracion": "8 min",
            "tipo": "video"
          }
        ]
      }
    ]
  },
  {
    "id": "sesion-biorecodificacion",
    "titulo": "Sesión individual de biorecodificación por videollamada",
    "disciplina": "bio",
    "modalidad": "vivo",
    "nivel": "Todos los niveles",
    "precio": 22000,
    "descuento": 0,
    "unidadPrecio": "la sesión",
    "duracion": "1 encuentro · 60 a 75 min",
    "cantidadClases": 1,
    "unidad": "encuentro",
    "badge": "Sesión individual",
    "destacado": 0,
    "portada": "images/sesion-individual-640.webp",
    "portadaGrande": "images/sesion-individual.webp",
    "alt": "Dos personas sentadas conversando con calma en una sala con plantas y cortinas rosas",
    "descripcionCorta": "Un encuentro uno a uno para escuchar lo que te pasa, en el cuerpo y en las emociones, a tu tiempo.",
    "descripcionCompleta": "Una sesión online para trabajar un tema puntual: algo que sentís en el cuerpo, una emoción que se repite o un momento de cambio. Antes del encuentro completás un cuestionario breve; durante la sesión conversamos y hacemos ejercicios de registro corporal, y te llevás una propuesta para seguir en casa.",
    "resultados": [
      "Ponerle palabras a lo que estás atravesando",
      "Reconocer emociones y sensaciones asociadas",
      "Llevarte un ejercicio para seguir en casa"
    ],
    "requisitos": [
      "Un lugar tranquilo con buena conexión",
      "Cámara y micrófono"
    ],
    "incluye": [
      "Cuestionario previo",
      "Sesión de 60 a 75 minutos por videollamada",
      "Ejercicio por escrito para después"
    ],
    "etiquetas": [
      "sesion",
      "individual",
      "terapia",
      "emociones",
      "videollamada",
      "consulta",
      "turno"
    ],
    "modulos": [
      {
        "titulo": "Antes del encuentro",
        "clases": [
          {
            "titulo": "Cuestionario breve",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Coordinamos día y horario",
            "duracion": "WhatsApp",
            "tipo": "vivo"
          },
          {
            "titulo": "Preparar el espacio",
            "duracion": "5 min",
            "tipo": "lectura"
          }
        ]
      },
      {
        "titulo": "El encuentro",
        "clases": [
          {
            "titulo": "Conversación inicial",
            "duracion": "20 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Registro corporal guiado",
            "duracion": "20 min",
            "tipo": "vivo"
          },
          {
            "titulo": "Emociones y preguntas",
            "duracion": "25 min",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Después",
        "clases": [
          {
            "titulo": "Ejercicio para casa",
            "duracion": "PDF",
            "tipo": "pdf"
          },
          {
            "titulo": "Audio de relajación",
            "duracion": "12 min",
            "tipo": "audio",
            "preview": true
          },
          {
            "titulo": "Cómo seguir",
            "duracion": "5 min",
            "tipo": "lectura"
          }
        ]
      }
    ]
  }
];
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const formatearPrecio = n => '$' + Math.round(n).toLocaleString('es-AR');
const precioFinal = c => c.descuento > 0 ? Math.round(c.precio * (1 - c.descuento / 100)) : c.precio;
const intentar = fn => { try { return fn(); } catch { return undefined; } };
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const getCurso = id => CURSOS.find(c => c.id === id);
const MODELO = document.body.classList.contains('m2') ? 2 : 1;

const ICONOS = {
  vivo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/></svg>',
  grabado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m10 8.6 5.2 3.4-5.2 3.4z"/></svg>',
  hibrido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
  lectura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

const FAQ_MODALIDAD = {
  vivo: [['Qué necesito para conectarme?', 'Una compu, tablet o celu con cámara y buena conexión. Al inscribirte te paso el enlace.'], ['Qué pasa si un día no puedo?', 'Escribime por WhatsApp y vemos cómo seguir.']],
  grabado: [['Cuándo puedo empezar?', 'Apenas se confirma tu inscripción se activa tu usuario y arrancás cuando quieras.'], ['Puedo verlo desde el celular?', 'Sí, desde el celu, la tablet o la compu, y pausás en el momento que necesites.']],
  hibrido: [['Cómo se combinan las clases y los encuentros?', 'Mirás las clases de cada módulo a tu ritmo y al cierre nos encontramos por videollamada para practicar y responder dudas.'], ['Y si no llego a un encuentro en vivo?', 'Escribime por WhatsApp y vemos cómo te ponés al día.']],
};

const Cart = {
  KEY: 'sanacionconsciente_cart',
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

function precioHTML(c, clase = 'precio') {
  const unidad = c.unidadPrecio ? `<span class="${clase}-unidad">${esc(c.unidadPrecio)}</span>` : '';
  return `<span class="${clase}"><span class="${clase}-final">${formatearPrecio(precioFinal(c))}</span>${unidad}</span>`;
}

function modalidadHTML(c, clase = 'badge-mod') {
  return `<span class="${clase} ${clase}--${c.modalidad}">${ICONOS[c.modalidad]}${esc(MODALIDADES[c.modalidad])}</span>`;
}

function botonInscribir(c, extra = '') {
  const dentro = Cart.has(c.id);
  return `<button type="button" class="btn-add${dentro ? ' is-added' : ''}${extra}" data-add="${c.id}" aria-label="${dentro ? 'Ya está en tus inscripciones' : 'Inscribirme'}: ${esc(c.titulo)}">${dentro ? `${ICONOS.check}<span>Sumada</span>` : '<span>Inscribirme</span>'}</button>`;
}

function cardHTML(c, animar = true) {
  const anim = animar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  if (MODELO === 2) {
    return `<article class="fila-curso"${anim}>
      <div class="fila-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="640" height="640"></div>
      <div class="fila-info">
        <p class="fila-meta">${esc(DISCIPLINAS[c.disciplina])} · ${esc(c.nivel)}</p>
        <h3 class="fila-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
        <p class="fila-datos">${modalidadHTML(c)}<span>${esc(c.duracion)}</span></p>
      </div>
      <div class="fila-pie">${precioHTML(c)}${botonInscribir(c)}</div>
    </article>`;
  }
  return `<article class="card-curso"${anim}>
    <div class="card-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="640" height="640"></div>
    <div class="card-cuerpo">
      <p class="card-meta">${esc(DISCIPLINAS[c.disciplina])} · ${esc(c.nivel)}</p>
      <h3 class="card-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="card-datos">${modalidadHTML(c)}<span>${esc(c.duracion)}</span></p>
      <div class="card-pie">${precioHTML(c)}${botonInscribir(c)}</div>
    </div>
  </article>`;
}

function destacadoHTML(c, i, variante) {
  if (variante === 'filas') {
    return `<article class="dest-fila" data-animate="der" style="opacity:0;transform:translateX(40px)">
      <span class="dest-num">0${i + 1}</span>
      <div class="dest-thumb"><img src="${c.portadaGrande}" alt="${esc(c.alt)}" width="900" height="900"></div>
      <div class="dest-info">
        <p class="dest-badge">${esc(c.badge)} · ${esc(DISCIPLINAS[c.disciplina])}</p>
        <h3><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
        <p class="dest-desc">${esc(c.descripcionCorta)}</p>
        <p class="dest-datos">${modalidadHTML(c)}<span>${esc(c.duracion)}</span></p>
      </div>
      <div class="dest-pie">${precioHTML(c, 'dest-precio')}${botonInscribir(c, ' btn-add--fuerte')}</div>
    </article>`;
  }
  return `<article class="dest-iris" data-animate="subir" style="opacity:0;transform:translateY(36px)">
    <div class="iris-foto"><img src="${c.portadaGrande}" alt="${esc(c.alt)}" width="900" height="900"></div>
    <p class="dest-badge">${esc(c.badge)}</p>
    <h3><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
    <p class="dest-datos">${modalidadHTML(c)}<span>${esc(c.duracion)}</span></p>
    <div class="dest-pie">${precioHTML(c, 'dest-precio')}${botonInscribir(c, ' btn-add--fuerte')}</div>
  </article>`;
}

function initDestacados() {
  const cont = document.getElementById('destGrid');
  if (!cont) return;
  const lista = CURSOS.filter(c => c.destacado > 0).sort((a, b) => a.destacado - b.destacado).slice(0, 4);
  cont.innerHTML = lista.map((c, i) => destacadoHTML(c, i, cont.dataset.variante)).join('');
}

const POR_PAGINA = 12;
const ESTADO_INICIAL = { q: '', disciplina: 'todas', modalidad: 'todas', nivel: 'todos', orden: 'recomendado', visibles: POR_PAGINA };
const estado = { ...ESTADO_INICIAL };

function textoCurso(c) {
  return norm([c.titulo, DISCIPLINAS[c.disciplina], c.nivel, MODALIDADES[c.modalidad], c.descripcionCorta, c.badge, ...(c.etiquetas || []), ...c.modulos.flatMap(m => [m.titulo, ...m.clases.map(k => k.titulo)])].join(' '));
}

function coincide(c) {
  if (estado.disciplina !== 'todas' && c.disciplina !== estado.disciplina) return false;
  if (estado.modalidad !== 'todas' && c.modalidad !== estado.modalidad && !(estado.modalidad !== 'hibrido' && c.modalidad === 'hibrido')) return false;
  if (estado.nivel !== 'todos' && c.nivel !== estado.nivel) return false;
  const q = norm(estado.q).trim();
  if (!q) return true;
  const texto = textoCurso(c);
  return q.split(/\s+/).every(t => texto.includes(t) || (t.length > 4 && texto.includes(t.slice(0, -1))));
}

function ordenar(lista) {
  const l = [...lista];
  if (estado.orden === 'menor') l.sort((a, b) => precioFinal(a) - precioFinal(b));
  else if (estado.orden === 'mayor') l.sort((a, b) => precioFinal(b) - precioFinal(a));
  return l;
}

const hayFiltros = () => estado.q.trim() !== '' || estado.disciplina !== 'todas' || estado.modalidad !== 'todas' || estado.nivel !== 'todos';

function renderCatalogo(previos = 0) {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  const lista = ordenar(CURSOS.filter(coincide));
  grid.innerHTML = lista.slice(0, estado.visibles).map((c, k) => cardHTML(c, k >= previos)).join('');
  const cuenta = document.getElementById('catCuenta');
  if (cuenta) cuenta.textContent = lista.length === 1 ? '1 propuesta' : `${lista.length} propuestas`;
  const vacio = document.getElementById('catVacio');
  if (vacio) vacio.hidden = lista.length > 0;
  const mas = document.getElementById('catVerMas');
  if (mas) mas.hidden = lista.length <= estado.visibles;
  const limpiar = document.getElementById('catLimpiar');
  if (limpiar) limpiar.hidden = !hayFiltros();
  document.querySelectorAll('.chip[data-filtro]').forEach(ch => ch.setAttribute('aria-pressed', String(estado[ch.dataset.filtro] === ch.dataset.valor)));
  const nivel = document.getElementById('catNivel');
  if (nivel) nivel.value = estado.nivel;
  const orden = document.getElementById('catOrden');
  if (orden) orden.value = estado.orden;
  const boton = document.querySelector('[data-abrir-filtros]');
  if (boton) boton.classList.toggle('is-activo', hayFiltros());
  revelarNuevos(grid);
}

function limpiarFiltros() {
  Object.assign(estado, ESTADO_INICIAL);
  const buscar = document.getElementById('catBuscar');
  if (buscar) buscar.value = '';
  renderCatalogo();
}

function irAlCatalogo(cambios) {
  Object.assign(estado, ESTADO_INICIAL, cambios);
  const buscar = document.getElementById('catBuscar');
  if (buscar) buscar.value = '';
  renderCatalogo();
}

function initCatalogo() {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  renderCatalogo();
  document.querySelectorAll('.chip[data-filtro]').forEach(ch => ch.addEventListener('click', () => {
    estado[ch.dataset.filtro] = ch.dataset.valor;
    estado.visibles = POR_PAGINA;
    renderCatalogo();
  }));
  const buscar = document.getElementById('catBuscar');
  let t = 0;
  buscar?.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { estado.q = buscar.value; estado.visibles = POR_PAGINA; renderCatalogo(); }, 140);
  });
  buscar?.closest('form')?.addEventListener('submit', e => {
    e.preventDefault();
    estado.q = buscar.value;
    estado.visibles = POR_PAGINA;
    renderCatalogo();
  });
  document.getElementById('catNivel')?.addEventListener('change', e => { estado.nivel = e.target.value; estado.visibles = POR_PAGINA; renderCatalogo(); });
  document.getElementById('catOrden')?.addEventListener('change', e => { estado.orden = e.target.value; renderCatalogo(); });
  document.getElementById('catLimpiar')?.addEventListener('click', limpiarFiltros);
  document.querySelectorAll('[data-limpiar]').forEach(b => b.addEventListener('click', limpiarFiltros));
  document.getElementById('catVerMas')?.addEventListener('click', () => {
    const previos = estado.visibles;
    estado.visibles += POR_PAGINA;
    renderCatalogo(previos);
  });
  document.querySelectorAll('[data-ir-disciplina]').forEach(a => a.addEventListener('click', () => irAlCatalogo({ disciplina: a.dataset.irDisciplina })));
  document.querySelectorAll('[data-ir-modalidad]').forEach(a => a.addEventListener('click', () => irAlCatalogo({ modalidad: a.dataset.irModalidad })));
}

function initFiltrosMovil() {
  const panel = document.getElementById('catFiltros');
  const abrir = document.querySelector('[data-abrir-filtros]');
  const fondo = document.querySelector('.filtros-fondo');
  if (!panel || !abrir) return;
  const mq = window.matchMedia('(max-width: 899px)');
  const marcar = () => { if (mq.matches) panel.querySelectorAll('[data-animate]').forEach(e => e.classList.add('in')); };
  marcar();
  mq.addEventListener('change', marcar);
  const cerrar = (devolver = true) => {
    if (!panel.classList.contains('open')) return;
    panel.classList.remove('open');
    fondo?.classList.remove('open');
    abrir.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    if (devolver) abrir.focus({ preventScroll: true });
  };
  abrir.addEventListener('click', () => {
    panel.classList.add('open');
    fondo?.classList.add('open');
    abrir.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    panel.querySelector('input, button')?.focus();
  });
  document.querySelectorAll('[data-cerrar-filtros]').forEach(b => b.addEventListener('click', () => cerrar()));
  panel.addEventListener('keydown', e => { if (panel.classList.contains('open')) trapFocus(panel, e); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
  mq.addEventListener('change', () => { if (!mq.matches) cerrar(false); });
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

function resumenModulo(mod) {
  const m = mod.clases.reduce((s, k) => { const n = parseInt(k.duracion, 10); return s + (Number.isFinite(n) ? n : 0); }, 0);
  const hs = Math.floor(m / 60);
  const resto = m % 60;
  const tiempo = m ? ` · ${hs ? `${hs} h ` : ''}${resto ? `${resto} min` : ''}`.trimEnd() : '';
  return `${mod.clases.length} partes${tiempo}`;
}

const TIPO_TXT = { video: 'Video', pdf: 'PDF', audio: 'Audio', vivo: 'En vivo', lectura: 'Lectura' };

function modalHTML(c) {
  const modulos = c.modulos.map((mod, i) => `<details class="md-modulo"${i === 0 ? ' open' : ''}>
      <summary><span class="md-mod-num">${c.modalidad === 'vivo' && c.unidad === 'encuentro' ? 'Parte' : 'Módulo'} ${i + 1}</span><span class="md-mod-titulo">${esc(mod.titulo)}</span><span class="md-mod-datos">${resumenModulo(mod)}</span><span class="md-mod-ico">${ICONOS.chev}</span></summary>
      <ol>${mod.clases.map(k => `<li class="md-clase"><span class="md-clase-ico" title="${TIPO_TXT[k.tipo] || ''}">${ICONOS[k.tipo] || ICONOS.video}</span><span class="md-clase-titulo">${esc(k.titulo)}${k.preview ? '<span class="md-preview">Muestra gratis</span>' : ''}</span><span class="md-clase-dur">${esc(k.duracion)}</span></li>`).join('')}</ol>
    </details>`).join('');
  const acceso = c.modalidad === 'vivo' ? 'Por videollamada, con el enlace al inscribirte' : 'Con tu usuario, desde el celu o la compu';
  const ficha = [
    ['Modalidad', MODALIDADES[c.modalidad]],
    ['Duración', c.duracion],
    [c.unidad === 'encuentro' ? 'Encuentros' : 'Clases', c.unidad === 'encuentro' ? '1 sesión individual' : `${c.cantidadClases} ${c.unidad} en ${c.modulos.length} módulos`],
    ['Nivel', c.nivel],
    ['Acceso', acceso],
  ].map(([t, d]) => `<div><dt>${t}</dt><dd>${esc(d)}</dd></div>`).join('');
  const dentro = Cart.has(c.id);
  const faqs = FAQ_MODALIDAD[c.modalidad] || [];
  return `<div class="md-top">
    <div class="md-media"><img src="${c.portadaGrande}" alt="${esc(c.alt)}" width="900" height="900">${modalidadHTML(c)}</div>
    <div class="md-info">
      <p class="md-meta">${esc(DISCIPLINAS[c.disciplina])} · ${esc(c.nivel)}</p>
      <h2 class="md-titulo">${esc(c.titulo)}</h2>
      <p class="md-promesa">${esc(c.descripcionCorta)}</p>
      <div class="md-precio">${precioHTML(c)}</div>
      <div class="md-ctas"><button type="button" class="btn btn-primary" data-buy="${c.id}">Inscribirme ahora</button><button type="button" class="btn btn-ghost${dentro ? ' is-added' : ''}" data-add="${c.id}">${dentro ? `${ICONOS.check}<span>Ya está en tus inscripciones</span>` : '<span>Sumar a mis inscripciones</span>'}</button></div>
      <dl class="md-ficha">${ficha}</dl>
    </div>
  </div>
  <div class="md-cuerpo">
    <div class="md-principal">
      <h3>De qué se trata</h3>
      <p>${esc(c.descripcionCompleta)}</p>
      <h3>Vas a poder</h3>
      <ul class="md-lista">${c.resultados.map(r => `<li>${ICONOS.check}${esc(r)}</li>`).join('')}</ul>
      <h3>Programa</h3>
      <div class="md-programa">${modulos}</div>
    </div>
    <div class="md-lado">
      <h3>Qué incluye</h3>
      <ul class="md-lista md-lista--simple">${c.incluye.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <h3>Antes de empezar</h3>
      <ul class="md-lista md-lista--simple">${c.requisitos.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="md-docente"><img src="images/logo-medallon-360.webp" alt="" width="360" height="360"><div><p class="md-docente-nombre">Sanación Consciente</p><p class="md-docente-rol">Yoga, Ayurveda y Biorecodificación</p><p>Clases, terapias y formaciones online para escuchar al cuerpo antes de exigirle.</p></div></div>
      <h3>Preguntas</h3>
      ${faqs.map(([q, a]) => `<details class="md-faq"><summary>${esc(q)}<span class="md-mod-ico">${ICONOS.chev}</span></summary><p>${esc(a)}</p></details>`).join('')}
    </div>
  </div>`;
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
  abierto() { return this.el && !this.el.hidden && this.el.classList.contains('open'); },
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
    document.body.classList.remove('no-scroll');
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
  abierto() { return this.el && !this.el.hidden; },
  render() {
    const items = document.getElementById('cartItems');
    const pie = document.getElementById('cartPie');
    if (!items || !pie) return;
    const lista = Cart.get().map(i => getCurso(i.id)).filter(Boolean);
    if (!lista.length) {
      items.innerHTML = '<div class="drawer-vacio"><p class="drawer-vacio-titulo">Todavía no elegiste nada.</p><p>Sumá una clase, un curso o una formación y aparece acá.</p><a class="btn btn-ghost" href="#cursos" data-cerrar-cart-link>Ver cursos y clases</a></div>';
      pie.innerHTML = '';
      items.querySelector('[data-cerrar-cart-link]')?.addEventListener('click', () => this.cerrar(false));
      return;
    }
    items.innerHTML = `<ul class="drawer-lista">${lista.map(c => `<li class="drawer-item">
        <img src="${c.portada}" alt="" width="640" height="640">
        <div class="drawer-item-info"><p class="drawer-item-titulo">${esc(c.titulo)}</p><p class="drawer-item-meta">${esc(MODALIDADES[c.modalidad])} · ${esc(c.duracion)}</p>${precioHTML(c)}</div>
        <button type="button" class="drawer-quitar" data-quitar="${c.id}" aria-label="Quitar ${esc(c.titulo)}">${ICONOS.trash}</button>
      </li>`).join('')}</ul>`;
    pie.innerHTML = `<p class="drawer-fila drawer-total"><span>Total</span><span>${formatearPrecio(Cart.total())}</span></p>
      <button type="button" class="btn btn-primary btn-bloque" id="btnFinalizar">Finalizar inscripción</button>
      <p class="drawer-nota">Al confirmar el pago se activa tu usuario para los cursos grabados y te llega el enlace de las clases en vivo.</p>`;
    items.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => {
      const c = getCurso(b.dataset.quitar);
      Cart.remove(b.dataset.quitar);
      showToast(`Sacaste «${c?.titulo ?? 'la propuesta'}» de tus inscripciones.`);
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
    if (largo) b.innerHTML = dentro ? `${ICONOS.check}<span>Ya está en tus inscripciones</span>` : '<span>Sumar a mis inscripciones</span>';
    else {
      b.innerHTML = dentro ? `${ICONOS.check}<span>Sumada</span>` : '<span>Inscribirme</span>';
      b.setAttribute('aria-label', `${dentro ? 'Ya está en tus inscripciones' : 'Inscribirme'}: ${c.titulo}`);
    }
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
      showToast(`Sumaste «${c.titulo}» a tus inscripciones.`);
      return;
    }
    const buy = e.target.closest('[data-buy]');
    if (buy) {
      const c = getCurso(buy.dataset.buy);
      if (!c) return;
      Cart.add(c);
      const origen = Modal.volver;
      if (Modal.el && !Modal.el.hidden) Modal.cerrar(false);
      Drawer.abrir(origen && document.contains(origen) ? origen : buy);
      return;
    }
    if (e.target.closest('[data-open-cart]')) Drawer.abrir(e.target.closest('[data-open-cart]'));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (Drawer.abierto()) Drawer.cerrar();
    else if (Modal.el && !Modal.el.hidden) Modal.cerrar();
  });
  document.addEventListener('cart:updated', () => { updateCartBadge(); actualizarBotones(); });
  updateCartBadge();
}

function initTabs() {
  const lista = document.querySelector('[role="tablist"]');
  if (!lista) return;
  const tabs = [...lista.querySelectorAll('[role="tab"]')];
  const activar = (tab, foco) => {
    tabs.forEach(t => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !sel;
      if (sel && panel) revelarNuevos(panel);
    });
    if (foco) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activar(t, false));
    t.addEventListener('keydown', e => {
      let j = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      activar(tabs[j], true);
    });
  });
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
  const desktopMq = window.matchMedia('(min-width: 1001px)');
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
initFiltrosMovil();
initTabs();
Modal.init();
Drawer.init();
initAcciones();
initFloats();
initReveals();
initNav();
initDeepLink();
