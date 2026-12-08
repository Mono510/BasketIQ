import rulesContent from './reglas.json';
import rulesSources from './fuentes-fiba.json';
import themeDefinitions from './temas-reglas.json';
import routeContent from './rutas-video.json';
import { gymExercises } from './gym-content';
import { routeVideos } from './route-videos.generated';
import { tacticalFilmAssets, tacticalFilms } from './tactical-films';

const standardLevels = [
  { id: 'basico', name: 'Básico' },
  { id: 'intermedio', name: 'Intermedio' },
  { id: 'avanzado', name: 'Avanzado' },
] as const;

export type LevelId = (typeof standardLevels)[number]['id'] | 'fundamentos';
export type ModuleId = 'reglas' | 'tecnica' | 'gimnasio' | 'tactica' | 'psicologia';
export type SessionId = string;

type Module = {
  id: ModuleId;
  name: string;
  short: string;
  description: string;
  route: Partial<Record<LevelId, string>>;
};

export const modules: Module[] = [
  {
    id: 'reglas', name: 'Reglas y bases', short: 'Cancha, puntos y arbitraje',
    description: 'Aprende a ubicarte en la cancha y a interpretar lo que señala el árbitro.',
    route: {},
  },
  {
    id: 'tecnica', name: 'Técnica', short: 'Bote, pase y tiro',
    description: 'Aprende a controlar el balón, pasar, finalizar y llegar equilibrado a defender.',
    route: { basico: 'Bote, pase y recepción', intermedio: 'Mecánica del tiro libre y entrada', avanzado: 'Cambio de ritmo y cierre defensivo' },
  },
  {
    id: 'gimnasio', name: 'Gimnasio', short: 'Preparación física',
    description: '30 ejercicios animados para desarrollar fuerza, salto y agilidad para el básquetbol.',
    route: {
      basico: 'Aprende los patrones de fuerza y a controlar tus apoyos al aterrizar.',
      intermedio: 'Trabaja cada lado del cuerpo y practica despegues y recepciones con más exigencia.',
      avanzado: 'Explora fuerza con carga, saltos reactivos, aceleración, frenada y cambios de dirección.',
    },
  },
  {
    id: 'tactica', name: 'Táctica', short: 'Espacio, jugadas y decisiones',
    description: 'Lee la posición de tus compañeros y decide dónde moverte.',
    route: {
      basico: 'Empieza con pantallas directas, pases y cortes sin balón.',
      intermedio: 'Lee la ayuda y elige cómo responder al bloqueo.',
      avanzado: 'Encadena bloqueos y aprovecha los cambios, las trampas y la defensa en zona.',
    },
  },
  {
    id: 'psicologia', name: 'Psicología deportiva', short: 'Presión, errores y comunicación',
    description: 'Practica maneras de reaccionar a situaciones de juego y apoyar al equipo.',
    route: { basico: 'Volver al juego tras un error y avisar a tiempo', intermedio: 'Rutinas bajo presión y correcciones', avanzado: 'Acordar roles y resolver desacuerdos' },
  },
];

export type Question = {
  prompt: string;
  options: string[];
  correct: number;
  success: string;
  retry: string;
};

type Reading = {
  information: string;
  example: string;
  reference: string;
  source: string;
};

export type LearningItem = {
  id: SessionId;
  module: ModuleId;
  level: LevelId;
  title: string;
  duration?: string;
  format: string;
  intro: string;
};

export type Session = LearningItem & {
  duration: string;
  quiz: Question;
  takeaway: string;
};

export type RulePoint = Session & { module: 'reglas'; reading: Reading };

export type RuleTheme = {
  id: string;
  title: string;
  description: string;
  level: LevelId;
  format: string;
  points: RulePoint[];
};

function rulesLevelId(id: string): LevelId {
  if (id === 'basico' || id === 'fundamentos' || id === 'intermedio') return id;
  throw new Error(`Nivel de Reglas y bases no reconocido: ${id}`);
}

export function levelsForModule(module: Module) {
  if (module.id === 'reglas') {
    return rulesContent.map(level => ({
      id: rulesLevelId(level.id), name: level.name, description: level.description,
    }));
  }
  return standardLevels.map(level => ({ ...level, description: module.route[level.id] }));
}

const rulePoints: RulePoint[] = rulesContent.flatMap(level =>
  level.topics.map(topic => {
    const format = topic.format === '3x3' ? '3x3' : '5x5';
    return {
      id: topic.id,
      module: 'reglas',
      level: rulesLevelId(level.id),
      title: topic.title,
      duration: '2 min',
      format: format === '3x3' ? 'Reglas FIBA · 3 contra 3' : 'Reglas FIBA · 5 contra 5',
      intro: 'Mira el video y después pon a prueba lo aprendido.',
      reading: {
        information: topic.information, example: topic.example,
        reference: topic.reference, source: rulesSources[format].url,
      },
      quiz: {
        prompt: topic.quiz.prompt, options: topic.quiz.options, correct: topic.quiz.correct,
        success: topic.quiz.explanation, retry: 'Revisa la explicación y vuelve a elegir.',
      },
      takeaway: topic.quiz.explanation,
    };
  }),
);

const pointsById = new Map(rulePoints.map(point => [point.id, point]));

export const ruleThemes: RuleTheme[] = themeDefinitions.map(theme => {
  const points = theme.points.map(id => {
    const point = pointsById.get(id);
    if (!point) throw new Error(`Falta el contenido de Reglas y bases para ${id}`);
    return point;
  });
  return { ...theme, level: points[0].level, format: points[0].format, points };
});

export function themeForPoint(id: string) {
  return ruleThemes.find(theme => theme.points.some(point => point.id === id));
}

type VideoModule = 'tecnica' | 'tactica' | 'psicologia';

export type VideoSession = Session & {
  module: VideoModule;
  scenes: { title: string; narration: string }[];
};

export const videoSessions: VideoSession[] = routeContent.map(topic => {
  const { id, module, level, title, intro } = topic;
  const video = routeVideos[id];
  const moduleInfo = modules.find(item => item.id === module);
  const standardLevel = standardLevels.find(item => item.id === level);
  if (!video || !standardLevel || !moduleInfo || (module !== 'tecnica' && module !== 'tactica' && module !== 'psicologia')) {
    throw new Error(`Contenido o video de ruta no reconocido: ${id}`);
  }
  return {
    id, module, level: standardLevel.id, title, intro,
    duration: `${video.seconds} s`,
    format: module === 'tactica' ? (id === 'espacios-tres' ? '3 contra 3' : '5 contra 5') : moduleInfo.name,
    quiz: {
      prompt: topic.prompt, options: topic.options, correct: topic.answer,
      success: topic.feedback, retry: 'Piensa en la situación del video y prueba otra respuesta.',
    },
    takeaway: topic.feedback,
    scenes: topic.scenes.map(([heading, , narration]) => ({ title: heading, narration })),
  };
});

export const tacticalFilmSessions = tacticalFilms.map(film => {
  const level = standardLevels.find(item => item.name === film.level)!;
  const asset = tacticalFilmAssets[film.id];
  return {
    id: film.id, module: 'tactica' as const, level: level.id, title: film.title, intro: film.description,
    format: film.format === '3x3' ? '3 contra 3' : '5 contra 5',
    duration: `${asset.seconds} s`, levelName: level.name, asset, reference: film.reference,
  };
});

export type TacticalFilmSession = (typeof tacticalFilmSessions)[number];

export const learningItems: readonly LearningItem[] = [
  ...ruleThemes.flatMap(theme => theme.points), ...videoSessions, ...gymExercises, ...tacticalFilmSessions,
];

export function measureProgress(completed: ReadonlySet<SessionId>, available: readonly LearningItem[] = learningItems) {
  const done = available.filter(session => completed.has(session.id)).length;
  const total = available.length;
  return { done, total, percent: total ? Math.round(done * 100 / total) : 0 };
}
