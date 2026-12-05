const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (e.ctrlKey && k === 'u')) {
    e.preventDefault();
  }
});

const WSP = "5493413355542";
const MODALIDADES = {"estudio": "En el estudio", "vivo": "Online en vivo", "grabado": "Online a tu ritmo"};
const DIAS = {"mj": "Martes y jueves", "mv": "Miércoles y viernes", "sa": "Sábados"};
const DIAS_NUM = {"mj": [2, 4], "mv": [3, 5], "sa": [6]};
const HORARIOS = [["mj", [["15:00", "intermedio-3"], ["18:30", "principiantes"], ["19:30", "iniciales"]]], ["mv", [["16:00", "avanzado"], ["18:00", "intermedio-2"], ["19:00", "intermedio-1"]]], ["sa", [["14:30", "tecnica-general"], ["17:30", "recursos-palos"]]]];
const CURSOS = [
  {
    "id": "iniciales",
    "titulo": "Iniciales: tus primeros pasos en el flamenco",
    "modalidad": "estudio",
    "nivel": "Iniciales",
    "nivelNum": 1,
    "dias": "mj",
    "diasTxt": "Martes y jueves",
    "hora": "19:30",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "Para empezar de cero",
    "destacado": 1,
    "portada": "images/c-iniciales.webp",
    "alt": "Bailaora de espaldas con falda roja abierta y zapatos de flamenco, en una sala clara",
    "descripcionCorta": "Postura, palmas y los primeros marcajes, desde cero y sin apuro.",
    "descripcionCompleta": "El grupo para quien nunca bailó flamenco o quiere volver a empezar. Trabajamos la postura, la colocación de brazos y manos, las palmas y los primeros marcajes sobre un compás sencillo, para que el cuerpo se acostumbre al baile antes de sumar velocidad.",
    "resultados": [
      "Pararte y moverte con postura flamenca",
      "Marcar el compás con palmas y pies",
      "Bailar tus primeros marcajes con braceo"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "desde cero",
      "principiantes",
      "adultos",
      "palmas",
      "postura",
      "marcajes"
    ],
    "modulos": [
      {
        "titulo": "Postura y colocación",
        "clases": [
          {
            "titulo": "Colocación del cuerpo y apoyo de los pies",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Brazos y muñecas: el primer braceo",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Mirada y presencia",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Compás",
        "clases": [
          {
            "titulo": "Palmas sordas y palmas claras",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Contar en cuatro tiempos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Escuchar la guitarra",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Primeros pasos",
        "clases": [
          {
            "titulo": "Marcajes simples",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Planta y tacón",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Una secuencia corta para cerrar el mes",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "principiantes",
    "titulo": "Principiantes: compás, braceo y zapateado básico",
    "modalidad": "estudio",
    "nivel": "Principiantes",
    "nivelNum": 2,
    "dias": "mj",
    "diasTxt": "Martes y jueves",
    "hora": "18:30",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-principiantes.webp",
    "alt": "Bailaora de espaldas con malla negra levantando la falda roja con los dos brazos",
    "descripcionCorta": "Para quienes ya dieron los primeros pasos y quieren ordenar pies, brazos y compás.",
    "descripcionCompleta": "Seguimos sobre lo que trae cada persona: más trabajo de pies, combinaciones de braceo y un compás más largo. La idea es que los pasos dejen de pensarse y empiecen a bailarse.",
    "resultados": [
      "Encadenar zapateados básicos con limpieza",
      "Coordinar braceo y pies",
      "Bailar una secuencia sobre un palo festero"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "principiantes",
      "zapateado",
      "braceo",
      "compas"
    ],
    "modulos": [
      {
        "titulo": "Técnica de pies",
        "clases": [
          {
            "titulo": "Golpe, planta y tacón con sonido",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Combinaciones en dos tiempos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Ejercicios de velocidad suave",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Brazos",
        "clases": [
          {
            "titulo": "Braceo con desplazamiento",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Vueltas sencillas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Uso de la falda",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Baile",
        "clases": [
          {
            "titulo": "Marcajes y llamadas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Una letra completa",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Cierre con remate",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "intermedio-1",
    "titulo": "Intermedio 1: técnica de pies y vueltas",
    "modalidad": "estudio",
    "nivel": "Intermedio 1",
    "nivelNum": 3,
    "dias": "mv",
    "diasTxt": "Miércoles y viernes",
    "hora": "19:00",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-intermedio-1.webp",
    "alt": "Bailaora con vestido rojo de flecos negros en posición de braceo, con la falda en movimiento",
    "descripcionCorta": "Más velocidad en los pies, vueltas con control y primeras estructuras de un palo.",
    "descripcionCompleta": "Un nivel para afianzar la técnica: zapateados con más velocidad y claridad, vueltas con eje y las primeras estructuras de un palo completo, con sus partes y sus cambios.",
    "resultados": [
      "Zapatear con velocidad sin perder sonido",
      "Girar con eje y salir de la vuelta con el compás",
      "Reconocer las partes de un palo"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "intermedio",
      "vueltas",
      "escobilla",
      "tecnica"
    ],
    "modulos": [
      {
        "titulo": "Pies",
        "clases": [
          {
            "titulo": "Escobillas cortas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Contratiempos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Velocidad y limpieza",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Giros",
        "clases": [
          {
            "titulo": "Vuelta normal y quebrada",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Preparación y salida",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Giros con la falda",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Estructura",
        "clases": [
          {
            "titulo": "Entrada, letra y falseta",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Llamada y subida",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Cierre",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "intermedio-2",
    "titulo": "Intermedio 2: un palo completo, de la entrada al cierre",
    "modalidad": "estudio",
    "nivel": "Intermedio 2",
    "nivelNum": 4,
    "dias": "mv",
    "diasTxt": "Miércoles y viernes",
    "hora": "18:00",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-intermedio-2.webp",
    "alt": "Bailaora de vestido rojo agachada en pleno giro, con la falda abierta en el aire",
    "descripcionCorta": "Una coreografía completa para trabajar matices, llamadas y remates.",
    "descripcionCompleta": "Durante el trimestre armamos una coreografía completa de un palo y la trabajamos por partes: la entrada, las letras, la escobilla y el cierre, cuidando los matices y la relación con la música.",
    "resultados": [
      "Bailar un palo completo de principio a fin",
      "Usar llamadas y remates en su lugar",
      "Dar matices a cada parte del baile"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "intermedio",
      "coreografia",
      "palo",
      "remates"
    ],
    "modulos": [
      {
        "titulo": "Coreografía",
        "clases": [
          {
            "titulo": "Entrada y paseo",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Letras",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Escobilla",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Música",
        "clases": [
          {
            "titulo": "Cante y guitarra: dónde entra el baile",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Llamadas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Remates",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Interpretación",
        "clases": [
          {
            "titulo": "Matices y dinámica",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Uso del espacio",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Pasada completa",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "intermedio-3",
    "titulo": "Intermedio 3: bulerías y recursos para improvisar",
    "modalidad": "estudio",
    "nivel": "Intermedio 3",
    "nivelNum": 5,
    "dias": "mj",
    "diasTxt": "Martes y jueves",
    "hora": "15:00",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-intermedio-3.webp",
    "alt": "Bailaora de vestido rojo sosteniendo la falda con una mano y mirando a cámara",
    "descripcionCorta": "Compás de bulería, pataítas y herramientas para bailar con más libertad.",
    "descripcionCompleta": "El compás de bulería pide escucha y soltura. Trabajamos pataítas, remates y cierres que se pueden combinar, para que puedas responder a la música en el momento.",
    "resultados": [
      "Sentir y marcar el compás de bulería",
      "Combinar pataítas y remates",
      "Improvisar con estructura"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "intermedio",
      "bulerias",
      "improvisacion",
      "compas"
    ],
    "modulos": [
      {
        "titulo": "Compás de bulería",
        "clases": [
          {
            "titulo": "Contar en doce",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Palmas a contratiempo",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Jaleos",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Recursos",
        "clases": [
          {
            "titulo": "Pataítas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Remates y cierres",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Desplantes",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Improvisación",
        "clases": [
          {
            "titulo": "Escuchar al cante",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Responder a la guitarra",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Ronda final",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "avanzado",
    "titulo": "Avanzado: coreografía, matices y presencia escénica",
    "modalidad": "estudio",
    "nivel": "Avanzado",
    "nivelNum": 6,
    "dias": "mv",
    "diasTxt": "Miércoles y viernes",
    "hora": "16:00",
    "precio": 36000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "2 clases por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-avanzado.webp",
    "alt": "Bailaora arqueada hacia atrás sosteniendo una gran falda roja, sobre fondo claro",
    "descripcionCorta": "Trabajo fino de técnica, interpretación y escena para bailar con identidad propia.",
    "descripcionCompleta": "Para quienes bailan hace tiempo. Profundizamos en la técnica, la interpretación y la presencia en escena, y trabajamos coreografías que se adaptan a quien las baila.",
    "resultados": [
      "Pulir la técnica en detalle",
      "Interpretar con identidad propia",
      "Sostener la presencia escénica"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "avanzado",
      "escena",
      "coreografia",
      "interpretacion"
    ],
    "modulos": [
      {
        "titulo": "Técnica fina",
        "clases": [
          {
            "titulo": "Pies a velocidad",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Braceo y torso",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Giros y equilibrio",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Interpretación",
        "clases": [
          {
            "titulo": "Intención en cada letra",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Silencios y pausas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Expresión personal",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Escena",
        "clases": [
          {
            "titulo": "Entrada y salida",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Relación con músicos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Ensayo general",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "tecnica-general",
    "titulo": "Técnica general de los sábados",
    "modalidad": "estudio",
    "nivel": "Todos los niveles",
    "nivelNum": 0,
    "dias": "sa",
    "diasTxt": "Sábados",
    "hora": "14:30",
    "precio": 22000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "1 clase por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "Abierta a todos los niveles",
    "destacado": 4,
    "portada": "images/c-tecnica-general.webp",
    "alt": "Bailaora de malla negra inclinada hacia atrás sobre una falda roja",
    "descripcionCorta": "Pies, brazos, giros y postura: la base que sostiene cualquier baile.",
    "descripcionCompleta": "Una clase semanal para trabajar la técnica de base sin coreografía de por medio. Cada ejercicio se adapta al nivel de quien está, así que sirve para empezar y para afianzar.",
    "resultados": [
      "Ordenar la postura y el apoyo",
      "Mejorar sonido y limpieza en los pies",
      "Ganar control en brazos y vueltas"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "sabado",
      "tecnica",
      "todos los niveles",
      "pies",
      "braceo"
    ],
    "modulos": [
      {
        "titulo": "Pies",
        "clases": [
          {
            "titulo": "Sonido y limpieza",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Velocidad progresiva",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Resistencia",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Brazos y torso",
        "clases": [
          {
            "titulo": "Braceo en todas las direcciones",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Muñecas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Torso y cadera",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Giros",
        "clases": [
          {
            "titulo": "Eje y preparación",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Vueltas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Salidas al compás",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "recursos-palos",
    "titulo": "Recursos de diferentes palos: llamadas, remates y marcajes",
    "modalidad": "estudio",
    "nivel": "Todos los niveles",
    "nivelNum": 0,
    "dias": "sa",
    "diasTxt": "Sábados",
    "hora": "17:30",
    "precio": 22000,
    "descuento": 0,
    "unidadPrecio": "por mes",
    "duracion": "1 clase por semana",
    "cantidadClases": 0,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-recursos-palos.webp",
    "alt": "Dos bailaoras de vestido rojo con flecos, con las manos en la cintura",
    "descripcionCorta": "Cada sábado, recursos de un palo distinto para sumar a lo que ya bailás.",
    "descripcionCompleta": "Un recorrido por distintos palos para conocer su carácter y sus recursos: llamadas, remates, marcajes y desplantes que después podés usar en tus coreografías.",
    "resultados": [
      "Reconocer el carácter de cada palo",
      "Sumar llamadas y remates nuevos",
      "Aplicar los recursos en tu baile"
    ],
    "requisitos": [
      "Ropa cómoda para moverte",
      "Si tenés, falda y zapatos de flamenco; para empezar alcanza con un zapato de taco ancho y firme"
    ],
    "incluye": [
      "Grupo reducido en sala climatizada",
      "Seguimiento personalizado dentro del grupo",
      "Consultas por WhatsApp entre clases"
    ],
    "etiquetas": [
      "sabado",
      "palos",
      "remates",
      "llamadas",
      "tangos",
      "alegrias",
      "solea"
    ],
    "modulos": [
      {
        "titulo": "Palos festeros",
        "clases": [
          {
            "titulo": "Tangos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Alegrías",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Bulerías",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Palos jondos",
        "clases": [
          {
            "titulo": "Soleá",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Tientos",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Seguiriya",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      },
      {
        "titulo": "Recursos",
        "clases": [
          {
            "titulo": "Llamadas",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Remates",
            "duracion": "",
            "tipo": "estudio"
          },
          {
            "titulo": "Desplantes",
            "duracion": "",
            "tipo": "estudio"
          }
        ]
      }
    ]
  },
  {
    "id": "sevillanas",
    "titulo": "Sevillanas completas, de la primera a la cuarta",
    "modalidad": "grabado",
    "nivel": "Iniciales",
    "nivelNum": 1,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 24000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "12 clases · 10 a 20 min",
    "cantidadClases": 12,
    "unidad": "clases",
    "badge": "Curso grabado",
    "destacado": 3,
    "portada": "images/c-sevillanas.webp",
    "alt": "Dos bailaoras de vestido rojo girando con las faldas abiertas",
    "descripcionCorta": "Las cuatro sevillanas paso a paso, para aprender en casa y bailar en pareja.",
    "descripcionCompleta": "Un curso grabado para aprender las cuatro sevillanas completas. Cada una está dividida en sus coplas, explicada despacio y después bailada a tiempo, para que puedas repasar cuantas veces necesites.",
    "resultados": [
      "Bailar las cuatro sevillanas completas",
      "Reconocer las coplas y los pasos de cada una",
      "Bailarlas en pareja"
    ],
    "requisitos": [
      "No necesitás experiencia",
      "Un espacio libre de 2 × 2 metros"
    ],
    "incluye": [
      "12 clases en video",
      "Guía en PDF con la estructura de cada sevillana",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "sevillanas",
      "pareja",
      "principiantes",
      "casa",
      "grabado",
      "online"
    ],
    "modulos": [
      {
        "titulo": "Primera y segunda",
        "clases": [
          {
            "titulo": "Paso de sevillanas y pasada",
            "duracion": "14 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Primera sevillana completa",
            "duracion": "18 min",
            "tipo": "video"
          },
          {
            "titulo": "Segunda sevillana completa",
            "duracion": "19 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Tercera y cuarta",
        "clases": [
          {
            "titulo": "Tercera sevillana completa",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Cuarta sevillana completa",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Estructura de las coplas",
            "duracion": "PDF",
            "tipo": "pdf"
          }
        ]
      },
      {
        "titulo": "A bailarlas",
        "clases": [
          {
            "titulo": "Las cuatro a tiempo",
            "duracion": "12 min",
            "tipo": "video"
          },
          {
            "titulo": "Bailar en pareja",
            "duracion": "15 min",
            "tipo": "video"
          },
          {
            "titulo": "Errores frecuentes",
            "duracion": "10 min",
            "tipo": "video"
          }
        ]
      }
    ]
  },
  {
    "id": "braceo",
    "titulo": "Braceo y manos: brazos que acompañan el baile",
    "modalidad": "grabado",
    "nivel": "Todos los niveles",
    "nivelNum": 0,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 18000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "8 clases · 10 a 15 min",
    "cantidadClases": 8,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-braceo.webp",
    "alt": "Bailaora de espaldas con el brazo en alto y la mano en la cintura",
    "descripcionCorta": "Brazos, muñecas y manos con ejercicios cortos para practicar todos los días.",
    "descripcionCompleta": "Ocho clases cortas para trabajar el braceo: colocación, recorrido de los brazos, giro de muñecas y manos. Sirven para empezar y para quien quiere pulir este aspecto del baile.",
    "resultados": [
      "Colocar los brazos sin tensión",
      "Girar muñecas y manos con fluidez",
      "Coordinar braceo y torso"
    ],
    "requisitos": [
      "Un espejo ayuda, pero no es indispensable"
    ],
    "incluye": [
      "8 clases en video",
      "Rutina diaria de 10 minutos",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "braceo",
      "manos",
      "munecas",
      "brazos",
      "tecnica",
      "grabado",
      "online"
    ],
    "modulos": [
      {
        "titulo": "Colocación",
        "clases": [
          {
            "titulo": "Hombros abajo, brazos largos",
            "duracion": "10 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Las posiciones de brazos",
            "duracion": "12 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Muñecas y manos",
        "clases": [
          {
            "titulo": "Giro de muñeca hacia adentro y afuera",
            "duracion": "12 min",
            "tipo": "video"
          },
          {
            "titulo": "Dedos y floreo",
            "duracion": "11 min",
            "tipo": "video"
          },
          {
            "titulo": "Ejercicios de fuerza suave",
            "duracion": "10 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Braceo en movimiento",
        "clases": [
          {
            "titulo": "Braceo con marcaje",
            "duracion": "14 min",
            "tipo": "video"
          },
          {
            "titulo": "Braceo en la vuelta",
            "duracion": "15 min",
            "tipo": "video"
          },
          {
            "titulo": "Rutina diaria",
            "duracion": "10 min",
            "tipo": "video"
          }
        ]
      }
    ]
  },
  {
    "id": "zapateado",
    "titulo": "Zapateado desde cero: planta, tacón y golpe",
    "modalidad": "grabado",
    "nivel": "Iniciales",
    "nivelNum": 1,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 21000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "9 clases · 10 a 20 min",
    "cantidadClases": 9,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-zapateado.webp",
    "alt": "Falda roja en movimiento y zapatos de flamenco negros marcando el paso",
    "descripcionCorta": "Los sonidos básicos de los pies y cómo encadenarlos con el compás.",
    "descripcionCompleta": "Un curso para aprender a zapatear desde el primer golpe: cómo apoyar, cómo sacar sonido sin lastimarte y cómo combinar los toques en ejercicios que van sumando velocidad de a poco.",
    "resultados": [
      "Sacar sonido limpio con planta, tacón y golpe",
      "Encadenar combinaciones básicas",
      "Zapatear sin cargar rodillas ni espalda"
    ],
    "requisitos": [
      "Zapatos con taco ancho y firme",
      "Un piso de madera o una tabla para practicar"
    ],
    "incluye": [
      "9 clases en video",
      "Audios de compás para practicar",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "zapateado",
      "pies",
      "principiantes",
      "tecnica",
      "grabado",
      "online"
    ],
    "modulos": [
      {
        "titulo": "Los sonidos",
        "clases": [
          {
            "titulo": "Apoyo y postura",
            "duracion": "10 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Planta, tacón y golpe",
            "duracion": "16 min",
            "tipo": "video"
          },
          {
            "titulo": "Punta y talón",
            "duracion": "14 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Combinaciones",
        "clases": [
          {
            "titulo": "Combinaciones de tres",
            "duracion": "15 min",
            "tipo": "video"
          },
          {
            "titulo": "Combinaciones de cuatro",
            "duracion": "17 min",
            "tipo": "video"
          },
          {
            "titulo": "Audios de compás",
            "duracion": "Audio",
            "tipo": "audio"
          }
        ]
      },
      {
        "titulo": "Velocidad",
        "clases": [
          {
            "titulo": "Subir la velocidad sin perder sonido",
            "duracion": "18 min",
            "tipo": "video"
          },
          {
            "titulo": "Una escobilla corta",
            "duracion": "20 min",
            "tipo": "video"
          },
          {
            "titulo": "Cuidar el cuerpo",
            "duracion": "10 min",
            "tipo": "video"
          }
        ]
      }
    ]
  },
  {
    "id": "compas",
    "titulo": "Compás y palmas: entender los doce tiempos",
    "modalidad": "grabado",
    "nivel": "Principiantes",
    "nivelNum": 2,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 15000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "6 clases · 10 a 15 min",
    "cantidadClases": 6,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-compas.webp",
    "alt": "Manos de un guitarrista rasgueando una guitarra flamenca",
    "descripcionCorta": "Contar, marcar y escuchar el compás de doce para bailar sin perderte.",
    "descripcionCompleta": "El compás es la base de todo. En seis clases cortas aprendés a contar el compás de doce, a marcarlo con palmas sordas y claras y a escuchar dónde están los acentos en la guitarra.",
    "resultados": [
      "Contar el compás de doce tiempos",
      "Tocar palmas sordas y claras",
      "Escuchar los acentos en la guitarra"
    ],
    "requisitos": [
      "No necesitás experiencia"
    ],
    "incluye": [
      "6 clases en video",
      "Audios de guitarra para practicar",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "compas",
      "palmas",
      "ritmo",
      "doce tiempos",
      "guitarra",
      "grabado",
      "online"
    ],
    "modulos": [
      {
        "titulo": "Contar",
        "clases": [
          {
            "titulo": "Qué es el compás",
            "duracion": "10 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "El compás de doce",
            "duracion": "14 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Palmas",
        "clases": [
          {
            "titulo": "Palmas sordas y claras",
            "duracion": "12 min",
            "tipo": "video"
          },
          {
            "titulo": "Palmas a contratiempo",
            "duracion": "13 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Escuchar",
        "clases": [
          {
            "titulo": "Los acentos en la guitarra",
            "duracion": "15 min",
            "tipo": "video"
          },
          {
            "titulo": "Practicar con audios",
            "duracion": "Audio",
            "tipo": "audio"
          }
        ]
      }
    ]
  },
  {
    "id": "tangos",
    "titulo": "Tangos flamencos: tu primera coreografía",
    "modalidad": "grabado",
    "nivel": "Principiantes",
    "nivelNum": 2,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 26000,
    "descuento": 0,
    "unidadPrecio": "",
    "duracion": "10 clases · 15 a 20 min",
    "cantidadClases": 10,
    "unidad": "clases",
    "badge": "",
    "destacado": 0,
    "portada": "images/c-tangos.webp",
    "alt": "Bailaora sentada en el piso sobre una falda roja extendida, con un brazo en alto",
    "descripcionCorta": "Una coreografía corta por tangos, explicada por partes para bailarla completa.",
    "descripcionCompleta": "Los tangos son un palo festero y alegre, ideal para una primera coreografía. La aprendés por partes, con la explicación despacio y después a tiempo, hasta bailarla completa con la música.",
    "resultados": [
      "Bailar una coreografía completa por tangos",
      "Marcar y desplantar con el compás",
      "Usar el braceo y la falda en el baile"
    ],
    "requisitos": [
      "Haber hecho el curso de compás o una base de clases"
    ],
    "incluye": [
      "10 clases en video",
      "Música de la coreografía para practicar",
      "Acceso con tu usuario desde el celu o la compu"
    ],
    "etiquetas": [
      "tangos",
      "coreografia",
      "principiantes",
      "palo festero",
      "grabado",
      "online"
    ],
    "modulos": [
      {
        "titulo": "Entrada",
        "clases": [
          {
            "titulo": "El carácter de los tangos",
            "duracion": "15 min",
            "tipo": "video",
            "preview": true
          },
          {
            "titulo": "Entrada y marcajes",
            "duracion": "18 min",
            "tipo": "video"
          },
          {
            "titulo": "Primera letra",
            "duracion": "20 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Desarrollo",
        "clases": [
          {
            "titulo": "Llamada",
            "duracion": "16 min",
            "tipo": "video"
          },
          {
            "titulo": "Segunda letra",
            "duracion": "19 min",
            "tipo": "video"
          },
          {
            "titulo": "Escobilla",
            "duracion": "20 min",
            "tipo": "video"
          }
        ]
      },
      {
        "titulo": "Cierre",
        "clases": [
          {
            "titulo": "Subida y cierre",
            "duracion": "17 min",
            "tipo": "video"
          },
          {
            "titulo": "Coreografía completa",
            "duracion": "15 min",
            "tipo": "video"
          },
          {
            "titulo": "Música para practicar",
            "duracion": "Audio",
            "tipo": "audio"
          }
        ]
      }
    ]
  },
  {
    "id": "videollamada",
    "titulo": "Clase personalizada por videollamada",
    "modalidad": "vivo",
    "nivel": "Todos los niveles",
    "nivelNum": 0,
    "dias": "",
    "diasTxt": "",
    "hora": "",
    "precio": 16000,
    "descuento": 0,
    "unidadPrecio": "la clase",
    "duracion": "1 clase individual",
    "cantidadClases": 1,
    "unidad": "clases",
    "badge": "Nueva: online en vivo",
    "destacado": 2,
    "portada": "images/c-videollamada.webp",
    "alt": "Bailaora vista desde arriba, sentada sobre una falda roja abierta en el piso",
    "descripcionCorta": "Una clase individual en vivo, pensada para lo que necesitás trabajar.",
    "descripcionCompleta": "Una clase a solas por videollamada para trabajar lo que vos necesites: técnica, una coreografía, el compás o la preparación de una muestra. La coordinamos por WhatsApp en el día y horario que te quede cómodo.",
    "resultados": [
      "Trabajar con corrección en el momento",
      "Elegir el tema de la clase",
      "Avanzar a tu ritmo desde tu casa"
    ],
    "requisitos": [
      "Celu, tablet o compu con cámara",
      "Un espacio libre para moverte"
    ],
    "incluye": [
      "1 clase individual en vivo",
      "Día y horario a coordinar por WhatsApp",
      "Devolución por escrito al terminar"
    ],
    "etiquetas": [
      "videollamada",
      "online",
      "en vivo",
      "personalizada",
      "individual",
      "casa"
    ],
    "modulos": [
      {
        "titulo": "Antes de la clase",
        "clases": [
          {
            "titulo": "Me contás qué querés trabajar",
            "duracion": "",
            "tipo": "vivo"
          },
          {
            "titulo": "Coordinamos día y horario",
            "duracion": "",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "En la clase",
        "clases": [
          {
            "titulo": "Calentamiento y técnica",
            "duracion": "",
            "tipo": "vivo"
          },
          {
            "titulo": "El tema elegido",
            "duracion": "",
            "tipo": "vivo"
          },
          {
            "titulo": "Correcciones en el momento",
            "duracion": "",
            "tipo": "vivo"
          }
        ]
      },
      {
        "titulo": "Después",
        "clases": [
          {
            "titulo": "Devolución por escrito",
            "duracion": "",
            "tipo": "lectura"
          },
          {
            "titulo": "Ejercicios para la semana",
            "duracion": "",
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
const DIA_NOMBRE = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONOS = {
  estudio: svg('<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M10 21v-6h4v6"/>'),
  vivo: svg('<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>'),
  grabado: svg('<circle cx="12" cy="12" r="9"/><path d="m10 8.6 5.2 3.4-5.2 3.4z"/>'),
  video: svg('<circle cx="12" cy="12" r="9"/><path d="m10 8.6 5.2 3.4-5.2 3.4z"/>'),
  pdf: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  audio: svg('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>'),
  lectura: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  reloj: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  chev: svg('<path d="m6 9 6 6 6-6"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  flecha: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  pago: svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'),
  transfer: svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
  wsp: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.003 0h-.006C7.166 0 0 7.168 0 16c0 3.504 1.129 6.752 3.047 9.392L1.05 31.35l6.156-1.968A15.9 15.9 0 0 0 16.003 32C24.834 32 32 24.83 32 16S24.834 0 16.003 0zm9.318 22.594c-.387 1.09-1.92 1.996-3.144 2.26-.837.178-1.93.32-5.61-1.204-4.706-1.95-7.737-6.73-7.973-7.04-.226-.31-1.902-2.533-1.902-4.832 0-2.299 1.168-3.428 1.638-3.898.387-.387.998-.563 1.585-.563.19 0 .36.01.514.017.47.02.706.048 1.016.79.387.93 1.328 3.23 1.44 3.463.114.234.228.55.07.86-.148.32-.278.46-.512.73-.234.27-.456.478-.69.767-.214.253-.456.524-.184.994.272.46 1.21 1.996 2.6 3.234 1.794 1.598 3.276 2.093 3.79 2.307.383.16.84.122 1.12-.184.356-.386.796-1.028 1.244-1.66.318-.452.72-.508 1.14-.352.428.148 2.72 1.282 3.19 1.516.47.234.782.348.896.542.114.196.114 1.122-.273 2.212z"/></svg>',
};

const FAQ_MODALIDAD = {
  estudio: [['Qué pasa si falto a una clase?', 'Avisame por WhatsApp y vemos cómo seguir.'], ['Hay lugar en este grupo?', 'Los cupos son muy limitados: escribime y te confirmo antes de inscribirte.']],
  grabado: [['Cuándo puedo empezar?', 'Apenas se confirma tu inscripción se activa tu usuario y arrancás cuando quieras.'], ['Puedo verlo desde el celu?', 'Sí, desde el celu, la tablet o la compu, y pausás cuando necesites.']],
  vivo: [['Qué necesito para conectarme?', 'Un celu, tablet o compu con cámara y un espacio para moverte. Te paso el enlace al confirmar el día.'], ['Puedo elegir el tema de la clase?', 'Sí: me contás qué querés trabajar y preparo la clase para eso.']],
};

const Cart = {
  KEY: 'ancalakichy_cart',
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

function lunaresHTML(n, clase = 'lunares') {
  if (!n) return `<span class="${clase} ${clase.split(' ')[0]}--todos" aria-hidden="true">${'<i></i>'.repeat(6)}</span>`;
  return `<span class="${clase}" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => (i < n ? '<i class="on"></i>' : '<i></i>')).join('')}</span>`;
}

const nivelTxt = c => (c.nivelNum ? c.nivel : 'Todos los niveles');

function precioHTML(c, clase = 'precio') {
  const unidad = c.unidadPrecio ? `<span class="${clase}-unidad">${esc(c.unidadPrecio)}</span>` : '';
  return `<span class="${clase}"><span class="${clase}-final">${formatearPrecio(precioFinal(c))}</span>${unidad}</span>`;
}

function modalidadHTML(c, clase = 'badge-mod') {
  return `<span class="${clase} ${clase}--${c.modalidad}">${ICONOS[c.modalidad]}${esc(MODALIDADES[c.modalidad])}</span>`;
}

function cuandoTxt(c) {
  if (c.modalidad === 'estudio') return `${DIAS[c.dias]} · ${c.hora} h`;
  return c.duracion;
}

function cuandoHTML(c, clase = 'cuando') {
  const ico = c.modalidad === 'estudio' ? ICONOS.reloj : ICONOS[c.modalidad];
  return `<span class="${clase}">${ico}${esc(cuandoTxt(c))}</span>`;
}

function botonInscribir(c, extra = '') {
  const dentro = Cart.has(c.id);
  return `<button type="button" class="btn-add${dentro ? ' is-added' : ''}${extra}" data-add="${c.id}" aria-label="${dentro ? 'Ya está en tus inscripciones' : 'Inscribirme'}: ${esc(c.titulo)}">${dentro ? `${ICONOS.check}<span>Sumada</span>` : '<span>Inscribirme</span>'}</button>`;
}

function nivelHTML(c, clase = 'nivel') {
  return `<span class="${clase}">${lunaresHTML(c.nivelNum)}<span>${esc(nivelTxt(c))}</span></span>`;
}

function cardHTML(c, animar = true) {
  const anim = animar ? ' data-animate="subir" style="opacity:0;transform:translateY(32px)"' : '';
  if (MODELO === 2) {
    return `<article class="fila"${anim}>
      <div class="fila-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="960" height="1200"></div>
      <div class="fila-info">
        <p class="fila-meta">${modalidadHTML(c)}${nivelHTML(c)}</p>
        <h3 class="fila-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
        <p class="fila-desc">${esc(c.descripcionCorta)}</p>
        <p class="fila-datos">${cuandoHTML(c)}</p>
      </div>
      <div class="fila-pie">${precioHTML(c)}${botonInscribir(c)}</div>
    </article>`;
  }
  return `<article class="card"${anim}>
    <div class="card-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="960" height="1200"></div>
    <div class="card-cuerpo">
      <p class="card-meta">${modalidadHTML(c)}${nivelHTML(c)}</p>
      <h3 class="card-titulo"><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="card-datos">${cuandoHTML(c)}</p>
      <div class="card-pie">${precioHTML(c)}${botonInscribir(c)}</div>
    </div>
  </article>`;
}

function destacadoHTML(c, i, variante) {
  if (variante === 'filas') {
    return `<article class="dest-fila" data-animate="der" style="opacity:0;transform:translateX(40px)">
      <span class="dest-num">0${i + 1}</span>
      <div class="dest-thumb"><img src="${c.portada}" alt="${esc(c.alt)}" width="960" height="1200"></div>
      <div class="dest-info">
        <p class="dest-badge">${esc(c.badge)}</p>
        <h3><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
        <p class="dest-desc">${esc(c.descripcionCorta)}</p>
        <p class="dest-datos">${modalidadHTML(c)}${cuandoHTML(c)}</p>
      </div>
      <div class="dest-pie">${precioHTML(c, 'dest-precio')}${botonInscribir(c, ' btn-add--fuerte')}</div>
    </article>`;
  }
  return `<article class="cartel" data-animate="subir" style="opacity:0;transform:translateY(36px)">
    <div class="cartel-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="960" height="1200"><span class="cartel-badge">${esc(c.badge)}</span></div>
    <div class="cartel-cuerpo">
      <p class="cartel-meta">${modalidadHTML(c)}</p>
      <h3><button type="button" data-curso="${c.id}">${esc(c.titulo)}</button></h3>
      <p class="cartel-datos">${nivelHTML(c)}${cuandoHTML(c)}</p>
      <div class="cartel-pie">${precioHTML(c, 'dest-precio')}${botonInscribir(c, ' btn-add--fuerte')}</div>
    </div>
  </article>`;
}

function initDestacados() {
  const cont = document.getElementById('destGrid');
  if (!cont) return;
  const lista = CURSOS.filter(c => c.destacado > 0).sort((a, b) => a.destacado - b.destacado).slice(0, 4);
  cont.innerHTML = lista.map((c, i) => destacadoHTML(c, i, cont.dataset.variante)).join('');
}

const POR_PAGINA = 8;
const ESTADO_INICIAL = { q: '', modalidad: 'todas', nivel: 'todos', orden: 'recomendado', visibles: POR_PAGINA };
const estado = { ...ESTADO_INICIAL };

function textoCurso(c) {
  return norm([c.titulo, MODALIDADES[c.modalidad], c.modalidad === 'estudio' ? 'presencial estudio' : 'online virtual', nivelTxt(c), c.diasTxt, c.hora, c.descripcionCorta, c.badge, ...(c.etiquetas || []), ...c.modulos.flatMap(m => [m.titulo, ...m.clases.map(k => k.titulo)])].join(' '));
}

function coincide(c) {
  if (estado.modalidad === 'estudio' && c.modalidad !== 'estudio') return false;
  if (estado.modalidad === 'online' && c.modalidad === 'estudio') return false;
  if (estado.nivel !== 'todos') {
    const n = Number(estado.nivel);
    if (c.nivelNum !== 0 && c.nivelNum !== n) return false;
  }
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

const hayFiltros = () => estado.q.trim() !== '' || estado.modalidad !== 'todas' || estado.nivel !== 'todos';

function renderCatalogo(previos = 0) {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  const lista = ordenar(CURSOS.filter(coincide));
  grid.innerHTML = lista.slice(0, estado.visibles).map((c, k) => cardHTML(c, k >= previos)).join('');
  const cuenta = document.getElementById('catCuenta');
  if (cuenta) cuenta.textContent = lista.length === 1 ? '1 clase o curso' : `${lista.length} clases y cursos`;
  const vacio = document.getElementById('catVacio');
  if (vacio) vacio.hidden = lista.length > 0;
  const mas = document.getElementById('catVerMas');
  if (mas) mas.hidden = lista.length <= estado.visibles;
  const limpiar = document.getElementById('catLimpiar');
  if (limpiar) limpiar.hidden = !hayFiltros();
  document.querySelectorAll('.chip[data-filtro]').forEach(ch => ch.setAttribute('aria-pressed', String(estado[ch.dataset.filtro] === ch.dataset.valor)));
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
  document.getElementById('catOrden')?.addEventListener('change', e => { estado.orden = e.target.value; renderCatalogo(); });
  document.getElementById('catLimpiar')?.addEventListener('click', limpiarFiltros);
  document.querySelectorAll('[data-limpiar]').forEach(b => b.addEventListener('click', limpiarFiltros));
  document.getElementById('catVerMas')?.addEventListener('click', () => {
    const previos = estado.visibles;
    estado.visibles += POR_PAGINA;
    renderCatalogo(previos);
  });
  document.querySelectorAll('[data-ir-modalidad]').forEach(a => a.addEventListener('click', () => irAlCatalogo({ modalidad: a.dataset.irModalidad })));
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

function resumenModulo(mod, c) {
  if (c.modalidad !== 'grabado') return `${mod.clases.length} ${mod.clases.length === 1 ? 'tema' : 'temas'}`;
  const m = mod.clases.reduce((s, k) => { const n = parseInt(k.duracion, 10); return s + (Number.isFinite(n) ? n : 0); }, 0);
  return `${mod.clases.length} partes${m ? ` · ${m} min` : ''}`;
}

const TIPO_TXT = { video: 'Video', pdf: 'PDF', audio: 'Audio', vivo: 'En vivo', lectura: 'Por escrito', estudio: 'En el estudio' };

function waCurso(c) {
  const t = `Hola! Quiero consultar por «${c.titulo}» de Ancá la Kichy.`;
  return `https://wa.me/${WSP}?text=${encodeURIComponent(t)}`;
}

function modalHTML(c) {
  const titPrograma = c.modalidad === 'grabado' ? 'Programa' : 'Qué se trabaja';
  const modulos = c.modulos.map((mod, i) => `<details class="md-modulo"${i === 0 ? ' open' : ''}>
      <summary><span class="md-mod-num">${String(i + 1).padStart(2, '0')}</span><span class="md-mod-titulo">${esc(mod.titulo)}</span><span class="md-mod-datos">${resumenModulo(mod, c)}</span><span class="md-mod-ico">${ICONOS.chev}</span></summary>
      <ol>${mod.clases.map(k => `<li class="md-clase"><span class="md-clase-ico" title="${TIPO_TXT[k.tipo] || ''}">${ICONOS[k.tipo] || ICONOS.estudio}</span><span class="md-clase-titulo">${esc(k.titulo)}${k.preview ? '<span class="md-preview">Muestra gratis</span>' : ''}</span>${k.duracion ? `<span class="md-clase-dur">${esc(k.duracion)}</span>` : ''}</li>`).join('')}</ol>
    </details>`).join('');
  const filas = c.modalidad === 'estudio'
    ? [['Modalidad', 'En el estudio'], ['Días y horario', `${DIAS[c.dias]}, ${c.hora} h`], ['Frecuencia', c.duracion], ['Nivel', nivelTxt(c)], ['Sala', 'Climatizada, cupos muy limitados']]
    : c.modalidad === 'vivo'
      ? [['Modalidad', 'Online en vivo'], ['Formato', c.duracion], ['Día y horario', 'A coordinar por WhatsApp'], ['Nivel', nivelTxt(c)], ['Acceso', 'Por videollamada, con el enlace al confirmar']]
      : [['Modalidad', 'Online a tu ritmo'], ['Duración', c.duracion], ['Clases', `${c.cantidadClases} clases en ${c.modulos.length} módulos`], ['Nivel', nivelTxt(c)], ['Acceso', 'Con tu usuario, desde el celu o la compu']];
  const ficha = filas.map(([t, d]) => `<div><dt>${t}</dt><dd>${esc(d)}</dd></div>`).join('');
  const dentro = Cart.has(c.id);
  const faqs = FAQ_MODALIDAD[c.modalidad] || [];
  return `<div class="md-top">
    <div class="md-media"><img src="${c.portada}" alt="${esc(c.alt)}" width="960" height="1200">${modalidadHTML(c)}</div>
    <div class="md-info">
      <p class="md-meta">${nivelHTML(c)}</p>
      <h2 class="md-titulo">${esc(c.titulo)}</h2>
      <p class="md-promesa">${esc(c.descripcionCorta)}</p>
      <div class="md-precio">${precioHTML(c)}</div>
      <div class="md-ctas"><button type="button" class="btn btn-primary" data-buy="${c.id}">Inscribirme ahora</button><button type="button" class="btn btn-ghost${dentro ? ' is-added' : ''}" data-add="${c.id}">${dentro ? `${ICONOS.check}<span>Ya está en tus inscripciones</span>` : '<span>Sumar a mis inscripciones</span>'}</button></div>
      <a class="md-wsp" href="${waCurso(c)}" target="_blank" rel="noopener">${ICONOS.wsp}Consultar por WhatsApp</a>
      <dl class="md-ficha">${ficha}</dl>
    </div>
  </div>
  <div class="md-cuerpo">
    <div class="md-principal">
      <h3>De qué se trata</h3>
      <p>${esc(c.descripcionCompleta)}</p>
      <h3>Vas a poder</h3>
      <ul class="md-lista">${c.resultados.map(r => `<li>${ICONOS.check}${esc(r)}</li>`).join('')}</ul>
      <h3>${titPrograma}</h3>
      <div class="md-programa">${modulos}</div>
    </div>
    <div class="md-lado">
      <h3>Qué incluye</h3>
      <ul class="md-lista md-lista--simple">${c.incluye.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <h3>Antes de empezar</h3>
      <ul class="md-lista md-lista--simple">${c.requisitos.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="md-docente"><img src="images/logo-ancalakichy.webp" alt="" width="560" height="600"><div><p class="md-docente-nombre">Ancá la Kichy</p><p class="md-docente-rol">Flamenco · Clases personalizadas</p><p>Técnica, arte y proceso, a tu ritmo y con guía personalizada.</p></div></div>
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

const PAGOS = {
  mp: { titulo: 'Mercado Pago', detalle: 'Tarjeta, débito o dinero en cuenta', boton: 'Pagar con Mercado Pago', aviso: 'El pago con Mercado Pago y la creación automática de tu cuenta se activan al llevar la plataforma a producción.' },
  transferencia: { titulo: 'Transferencia', detalle: 'Te paso el alias y confirmás con el comprobante', boton: 'Ver datos para transferir', aviso: 'Los datos para transferir y la confirmación de tu inscripción se activan al llevar la plataforma a producción.' },
};

const Drawer = {
  el: null, panel: null, volver: null, timer: 0, pago: 'mp',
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
      items.innerHTML = '<div class="drawer-vacio"><p class="drawer-vacio-titulo">Todavía no elegiste ninguna clase.</p><p>Sumá un grupo del estudio o un curso online y aparece acá.</p><a class="btn btn-ghost" href="#cursos" data-cerrar-cart-link>Ver clases y cursos</a></div>';
      pie.innerHTML = '';
      items.querySelector('[data-cerrar-cart-link]')?.addEventListener('click', () => this.cerrar(false));
      return;
    }
    items.innerHTML = `<ul class="drawer-lista">${lista.map(c => `<li class="drawer-item">
        <img src="${c.portada}" alt="" width="960" height="1200">
        <div class="drawer-item-info"><p class="drawer-item-titulo">${esc(c.titulo)}</p><p class="drawer-item-meta">${esc(MODALIDADES[c.modalidad])} · ${esc(cuandoTxt(c))}</p>${precioHTML(c)}</div>
        <button type="button" class="drawer-quitar" data-quitar="${c.id}" aria-label="Quitar ${esc(c.titulo)}">${ICONOS.trash}</button>
      </li>`).join('')}</ul>`;
    const opciones = Object.entries(PAGOS).map(([k, p]) => `<label class="pago-op${this.pago === k ? ' is-sel' : ''}"><input type="radio" name="pago" value="${k}"${this.pago === k ? ' checked' : ''}><span class="pago-ico">${k === 'mp' ? ICONOS.pago : ICONOS.transfer}</span><span class="pago-txt"><strong>${p.titulo}</strong><span>${p.detalle}</span></span></label>`).join('');
    const p = PAGOS[this.pago];
    pie.innerHTML = `<p class="drawer-fila drawer-total"><span>Total</span><span>${formatearPrecio(Cart.total())}</span></p>
      <fieldset class="pago"><legend>Cómo querés pagar</legend>${opciones}</fieldset>
      <button type="button" class="btn btn-primary btn-bloque" id="btnFinalizar">${p.boton}</button>
      <p class="drawer-nota">Los grupos del estudio se pagan por mes. Al confirmar se activa tu usuario para los cursos grabados.</p>`;
    items.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => {
      const c = getCurso(b.dataset.quitar);
      Cart.remove(b.dataset.quitar);
      showToast(`Sacaste «${c?.titulo ?? 'la clase'}» de tus inscripciones.`);
      this.panel.focus({ preventScroll: true });
    }));
    pie.querySelectorAll('input[name="pago"]').forEach(r => r.addEventListener('change', () => {
      this.pago = r.value;
      this.render();
      pie.querySelector(`input[value="${r.value}"]`)?.focus();
    }));
    pie.querySelector('#btnFinalizar')?.addEventListener('click', e => {
      const b = e.currentTarget;
      const texto = b.textContent;
      b.disabled = true;
      b.textContent = 'Procesando…';
      setTimeout(() => {
        b.disabled = false;
        b.textContent = texto;
        showToast(PAGOS[this.pago].aviso);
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

function proximaClase(ahora = new Date()) {
  const slots = [];
  HORARIOS.forEach(([dias, lista]) => DIAS_NUM[dias].forEach(d => lista.forEach(([hora, id]) => slots.push({ d, hora, id }))));
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  for (let i = 0; i < 8; i++) {
    const dia = (ahora.getDay() + i) % 7;
    const delDia = slots.filter(s => s.d === dia).sort((a, b) => a.hora.localeCompare(b.hora));
    const s = delDia.find(x => {
      if (i > 0) return true;
      const [h, m] = x.hora.split(':').map(Number);
      return h * 60 + m > minutos;
    });
    if (s) return { ...s, enDias: i };
  }
  return null;
}

function initProxima() {
  const botones = document.querySelectorAll('[data-proxima]');
  if (!botones.length) return;
  const p = proximaClase();
  if (!p) return;
  const c = getCurso(p.id);
  if (!c) return;
  const cuando = p.enDias === 0 ? 'Hoy' : p.enDias === 1 ? 'Mañana' : `El ${DIA_NOMBRE[p.d]}`;
  botones.forEach(b => {
    b.dataset.curso = c.id;
    const t = b.querySelector('[data-proxima-cuando]');
    if (t) t.textContent = `${cuando}, ${p.hora} h`;
    const n = b.querySelector('[data-proxima-nivel]');
    if (n) n.textContent = c.nivelNum ? c.nivel : c.titulo.split(':')[0];
    const lun = b.querySelector('.lunares');
    if (lun) lun.outerHTML = lunaresHTML(c.nivelNum, 'lunares lunares--claro');
  });
}

function initHoy() {
  const hoy = new Date().getDay();
  document.querySelectorAll('[data-dias]').forEach(col => {
    const es = col.dataset.dias.split(',').map(Number).includes(hoy);
    col.classList.toggle('is-hoy', es);
    const eti = col.querySelector('.dia-hoy');
    if (eti) eti.hidden = !es;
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
  const desktopMq = window.matchMedia('(min-width: 1101px)');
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
initProxima();
initHoy();
initDestacados();
initCatalogo();
initFiltrosMovil();
Modal.init();
Drawer.init();
initAcciones();
initFloats();
initReveals();
initNav();
initDeepLink();
