import type { CoachSpecialty } from './coach-specialists';
import { learningItems, ruleThemes, tacticalFilmSessions, videoSessions, type LearningItem, type LevelId, type ModuleId, type Question } from './content';
import { gymExercises } from './gym-content';
import { tacticalChallenge, tacticalCoaching } from './tactical-coaching';

export const coachName = 'Coach Carter';

type Topic = {
  item: LearningItem;
  explanation: string;
  practice: string;
  quiz?: Question;
};

export type CoachIntent = 'explain' | 'practice' | 'quiz' | 'plan';

export type CoachReply = {
  text: string;
  lesson?: LearningItem;
  quiz?: Question;
  topic?: Topic;
};

type CoachContext = {
  filmId?: string;
  level?: LevelId;
  previous?: Topic;
  completed: ReadonlySet<string>;
  tactical?: boolean;
  specialty?: CoachSpecialty;
};

const gameReads: Partial<Record<LevelId, Question>> = {
  basico: {
    prompt: 'Pasas al ala y tu defensor gira la cabeza hacia el balón. ¿Qué puedes hacer?',
    options: ['Quedarte al lado de quien recibió', 'Cortar al aro por la espalda del defensor', 'Ir a pedir el balón en la misma esquina'],
    correct: 1,
    success: 'Bien leído. Cortar por su espalda te puede dar ese primer paso de ventaja.',
    retry: 'Mira hacia dónde está mirando tu defensor y qué camino dejó libre.',
  },
  intermedio: {
    prompt: 'Usas la pantalla y el defensor de quien bloqueó se queda abajo. ¿Qué opción tiene tu compañero?',
    options: ['Abrirse para recibir en el perímetro', 'Quedarse pegado a tu bote', 'Cruzar a la pintura donde está esperando el defensor'],
    correct: 0,
    success: 'Exacto. La apertura obliga al defensor a salir de la zona que está protegiendo.',
    retry: 'Si ese defensor protege el aro, piensa qué espacio dejó libre.',
  },
  avanzado: {
    prompt: 'Dos defensores atrapan al base. Tras el pase corto, el último defensor cierra al receptor. ¿Dónde quedó la ventaja?',
    options: ['En el base rodeado por los dos defensores', 'En un tiro marcado del receptor', 'En el compañero libre en la esquina'],
    correct: 2,
    success: 'Buena lectura. El paso de ayuda dejó tiempo para un pase a la esquina.',
    retry: 'Fíjate a quién dejó el defensor cuando salió hacia el receptor.',
  },
};

const tacticsPractice: Record<string, string> = {
  'pantalla-directa-3x3': 'En 2 contra 2, alternen una defensa que siga al base y otra que proteja el aro. El base debe mirar la continuación y decidir si pasa o conserva el bote.',
  'pase-y-corte-5x5': 'Partan en 2 contra 2. Después de pasar, corta al aro si tu defensor gira la cabeza. Si te sigue y tapa el pase, sal a un espacio libre.',
  'pantalla-y-apertura-3x3': 'Jueguen 2 contra 2. El defensor interior elige entre quedarse abajo o subir. El bloqueador responde abriéndose o cortando al aro.',
  'pase-corto-ante-trampa-3x3': 'Armen un 3 contra 3 en media cancha. Dos defensores atrapan y el tercero elige entre proteger la esquina o salir al receptor del pase corto. Cambien los roles después de cada posesión.',
  'lado-fuerte-contra-zona-5x5': 'Repitan la secuencia ala, poste alto y esquina corta. Pídanle al defensor central que alterne entre salir al poste alto y quedarse en la pintura. Decidan desde ahí si tirar o pasar.',
};

const filmedTacticsPractice: Record<string, string> = {
  'espacios-tres': 'Jueguen 3 contra 3 en media cancha. Antes de penetrar, identifica dos compañeros separados. Cuando cambie el lado del balón, ajusta tu posición sin ocupar el carril.',
  'pase-y-corte': tacticsPractice['pase-y-corte-5x5'],
};

const topics: Topic[] = [
  ...ruleThemes.flatMap(theme => theme.points.map(item => ({
    item, explanation: item.reading.information, practice: item.reading.example, quiz: item.quiz,
  }))),
  ...videoSessions.map(item => ({
    item, explanation: item.takeaway,
    practice: item.module === 'psicologia'
      ? `Usa esta señal en tu próxima práctica: «${item.scenes.at(-1)?.narration}». Después, revisa si te ayudó a actuar a tiempo.`
      : filmedTacticsPractice[item.id] ?? item.scenes.at(-1)?.narration ?? item.takeaway,
    quiz: item.quiz,
  })),
  ...gymExercises.map(item => ({
    item, explanation: item.intro, practice: item.cues.join(' '),
  })),
  ...tacticalFilmSessions.map(item => {
    const advice = tacticalCoaching[item.id];
    return {
      item, explanation: advice.hint,
      practice: tacticsPractice[item.id] ?? `${advice.hint} Repitan la situación en media cancha y cambien la respuesta del defensor en el segundo intento. Di qué opción queda libre antes de jugarla.`,
      quiz: tacticalChallenge(item.id),
    };
  }),
];

const aliases: Record<string, string[]> = {
  'ubicate-en-la-cancha': ['por donde empiezo', 'nunca he jugado', 'reglas fiba', 'reglas', 'lineas'],
  'valor-canastas': ['cuanto vale una canasta', 'cuantos puntos', 'puntaje', 'puntuacion'],
  'linea-triple': ['pisar la linea', 'pisando la linea', 'triple', 'tiro de tres'],
  'doble-bote': ['dobles', 'doble dribling', 'doble dribbling', 'volver a botar', 'volver a picar'],
  'pasos-en-movimiento': ['cuantos pasos', 'caminata', 'pasos'],
  'pie-de-pivote': ['pivotear', 'pivote', 'pie de apoyo'],
  'ultimo-toque': ['quien repone', 'pelota afuera', 'balon fuera', 'fuera de la cancha'],
  'veinticuatro-segundos': ['reloj de tiro', 'posesion de 24', '24 segundos'],
  'rebote-ofensivo-y-reloj': ['14 segundos', 'reinicio del reloj', 'rebote ofensivo'],
  'falta-en-tiro': ['falta al tirar', 'me hicieron falta', 'faltas', 'falta'],
  'posicion-defensiva': ['defensa legal', 'posicion legal'],
  '3x3-marcador': ['cuanto vale un tiro en 3x3', 'puntos en 3x3', 'puntaje en 3x3', 'como se puntua en 3x3', 'reglas 3x3', '3x3'],
  '3x3-reloj-y-victoria': ['12 segundos', 'como se gana', '21 puntos', 'cuanto dura el 3x3'],
  '3x3-reinicio-y-despeje': ['sacar el balon', 'despejar', 'check ball', 'sacar detras del arco'],
  'bote-controlado': ['no perder el balon', 'dribling', 'driblar', 'dribbling', 'botar', 'bote'],
  'pase-recepcion': ['como pasar', 'pase de pecho', 'recepcion'],
  'tecnica-tiro-libre': ['mejorar mi tiro', 'como lanzar', 'como tirar', 'practicar el tiro', 'mecanica del tiro', 'tiro'],
  'entrada-derecha': ['bandeja', 'entrada al aro', 'layup'],
  'cruce-cambio-ritmo': ['crossover', 'cambio de mano', 'cruce'],
  'cierre-defensivo': ['closeout', 'defender al tirador'],
  'siguiente-jugada': ['despues de un error', 'si fallo', 'me equivoco', 'errores', 'frustracion'],
  'rutina-tiro-presion': ['me pongo nervioso', 'nervios', 'bajo presion', 'ansiedad en cancha'],
  'pedir-y-dar-informacion': ['comunicacion', 'avisar un bloqueo', 'que le digo a mi equipo'],
  'sentadilla-goblet': ['gimnasio', 'gym', 'fuerza de piernas', 'sentadilla'],
  'caida-y-estabilizacion': ['aterrizar', 'aterrizaje', 'saltar', 'salto'],
  'espacios-tres': ['tactica en 3x3', 'espacios en 3x3', 'spacing', 'espaciado'],
  'pantalla-directa-3x3': ['pick and roll', 'bloqueo directo', 'pantalla directa', 'bloqueo', 'pantalla'],
  'pantalla-y-apertura-3x3': ['pick and pop', 'se queda abajo', 'defensor se hunde', 'abrirse despues de bloquear'],
  'puerta-atras-3x3': ['backdoor', 'niega el pase', 'corte por la espalda'],
  'pase-y-corte-5x5': ['pase y corte', 'cortar sin balon', 'cortar al aro'],
  'ayuda-y-recuperacion-5x5': ['ayuda defensiva', 'recuperacion', 'ayudar y volver'],
  'cambio-defensivo-bloqueo': ['cambio defensivo', 'cambiar marca', 'switch'],
  'pase-corto-ante-trampa-3x3': ['short roll', 'dos me cierran', 'dos defensores me cierran', 'doble marca', 'trampa', 'dos contra uno'],
  'lado-fuerte-contra-zona-5x5': ['zona 2 3', 'defensa en zona', 'zona', 'esquina corta'],
  'juego-alto-bajo-5x5': ['alto bajo', 'poste bajo', 'high low'],
  'spain-pick-and-roll-3x3': ['spain pick and roll', 'bloqueo espanol'],
  'zoom-corte-y-mano-a-mano-5x5': ['accion zoom', 'zoom'],
};

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b([35])\s*(?:x|vs\.?|contra)\s*\1\b/g, '$1x$1')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const searchable = topics.map(topic => ({
  topic,
  phrases: [topic.item.title, ...(aliases[topic.item.id] ?? [])].map(normalize),
}));
const byId = new Map(topics.map(topic => [topic.item.id, topic]));

function matchTopic(query: string, module?: ModuleId) {
  let match: Topic | undefined;
  let score = 0;
  for (const { topic, phrases } of searchable) {
    if (module && topic.item.module !== module) continue;
    for (const phrase of phrases) {
      if (phrase.length <= score || !` ${query} `.includes(` ${phrase} `)) continue;
      match = topic;
      score = phrase.length;
    }
  }
  return match;
}

function requestedIntent(query: string): CoachIntent {
  if (/\b(que (?:(?:debo|puedo|me recomiendas) )?(?:practico|practicar|entreno|entrenar) hoy|plan|rutina para hoy|por donde empiezo)\b/.test(query)) return 'plan';
  if (/\b(quiz|test|prueba|desafio|reto|evaluame)\b/.test(query)) return 'quiz';
  if (/\b(ejemplo|ejercicio|ejercicios|practico|practicamos|practicar|entreno|rutina)\b/.test(query)) return 'practice';
  return 'explain';
}

function recommend(context: CoachContext): CoachReply {
  const available = context.specialty ? learningItems.filter(item => item.module === context.specialty)
    : context.tactical || context.level ? tacticalFilmSessions.filter(item => !context.level || item.level === context.level) : learningItems;
  const item = available.find(item => !context.completed.has(item.id)) ?? available[0];
  const topic = item && byId.get(item.id);
  if (!topic) return { text: 'Elige un tema para entrenar hoy. Podemos empezar por bote, tiro o decisiones de juego.' };
  const intro = context.completed.has(item.id) ? 'Hoy puedes repasar' : 'Tu siguiente práctica es';
  const cue = context.specialty === 'gimnasio' ? 'Luego, prueba esta pauta en tu entrenamiento.' : 'Luego, prueba esta pauta en cancha.';
  return {
    text: `${intro} «${item.title}». Mira la sesión. ${cue} ${topic.practice}`,
    lesson: item,
    topic,
  };
}

export function askCoach(text: string, context: CoachContext, shortcut?: CoachIntent): CoachReply {
  const query = normalize(text);
  const intent = shortcut ?? requestedIntent(query);
  if (intent === 'plan') return recommend(context);

  const film = context.filmId ? byId.get(context.filmId) : undefined;
  const followUp = /\b(esta jugada|esta sesion|este video|este ejercicio|esta defensa|eso|otra vez|mas simple|explicamelo|mas detalle|como lo|como se hace)\b/.test(query)
    || /^(?:y )?(?:dame un (?:ejercicio|ejemplo)|como practico|ponme a prueba)(?: por favor)?$/.test(query);
  const currentFilm = /\b(esta jugada|esta sesion|este video|este ejercicio)\b/.test(query) ? film : undefined;
  const topic = matchTopic(query, context.tactical ? 'tactica' : context.specialty) ?? currentFilm ?? (
    (shortcut || followUp) ? context.previous ?? film : undefined
  );
  if (intent === 'quiz') {
    if (context.specialty && !topic?.quiz) {
      return { text: 'Dime qué fundamento o ejercicio estás practicando para elegir una forma de repasarlo.' };
    }
    const quiz = topic?.quiz ?? gameReads[context.level ?? topic?.item.level ?? 'basico'] ?? gameReads.basico;
    return { text: 'Ahora decide como en la cancha. Elige una opción.', quiz, topic };
  }
  if (topic) {
    const text = intent === 'practice' ? topic.practice : query.includes('mas simple') ? topic.item.intro : topic.explanation;
    return { text, lesson: topic.item, topic };
  }
  if (context.tactical) {
    return { text: 'Elige una situación del catálogo, como pase y corte, pantalla directa o defensa en zona. Si puedes, agrega qué hizo el defensor.' };
  }
  if (context.specialty === 'tecnica') {
    return { text: 'Cuéntame qué quieres ajustar en la cancha. Podemos empezar por el tiro libre, el bote controlado, el pase de pecho o la entrada.' };
  }
  if (context.specialty === 'gimnasio') {
    if (/\brir\b/.test(query)) {
      return { text: 'RIR significa repeticiones en reserva. Es cuántas repeticiones más creías poder hacer cuando terminaste la serie. Si terminaste con dos repeticiones de margen, registra RIR 2.' };
    }
    return { text: 'Dime qué ejercicio quieres practicar o qué dato del registro necesitas entender. Podemos partir por la sentadilla goblet, los aterrizajes o el RIR.' };
  }
  if (intent === 'practice') {
    return { text: '¿Qué quieres practicar? Dime, por ejemplo, «un ejercicio para mejorar el tiro» o «cómo practicar el pase y corte».' };
  }
  const greeting = query.replace(` ${coachName.toLowerCase()}`, '');
  if (/^(?:hola|buenas|que tal|ola)(?: coach)?$/.test(greeting)) {
    return { text: '¡Vamos a la cancha! Dime algo que te cueste o elige un tema para partir.' };
  }
  return { text: 'Cuéntame un poco más de la jugada o nombra el fundamento. Puedo ayudarte con lo que está en la ruta de BasketIQ, como tiro, pases, pantallas, gimnasio o reglas FIBA.' };
}
