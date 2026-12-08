import { generatedTacticalFilms, tacticalFilmAssets } from './tactical-films.generated';

type FilmId = keyof typeof tacticalFilmAssets;
export const tacticalFilmLevels = ['Básico', 'Intermedio', 'Avanzado'] as const;
type TacticalFilmLevel = (typeof tacticalFilmLevels)[number];

const originalFilms = [
  {
    id: 'pantalla-directa-3x3', format: '3x3', level: 'Básico', title: 'Pantalla directa y continuación',
    description: 'Usa la pantalla y encuentra al compañero que corta hacia el aro.',
    reference: 'https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-level-2-eng.pdf#page=240',
  },
  {
    id: 'pase-y-corte-5x5', format: '5x5', level: 'Básico', title: 'Pase y corte hacia el aro',
    description: 'Pasa al ala y aprovecha el momento en que el defensor mira el balón.',
    reference: 'https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-mini-basketball-esp.pdf#page=40',
  },
  {
    id: 'cubrir-la-continuacion-3x3', format: '3x3', level: 'Intermedio', title: '¿Quién tomó al bloqueador?',
    description: 'Fíjate en los dos defensores cuando el base usa el bloqueo y su compañero corta hacia el aro.',
    reference: 'https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-level-2-eng.pdf#page=240',
  },
  {
    id: 'leer-la-ayuda-5x5', format: '5x5', level: 'Intermedio', title: '¿Quién dejó libre la esquina?',
    description: 'Sigue al defensor que cuida al tirador de la esquina mientras el base va hacia el aro.',
    reference: 'https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-level-manuals-level-1-eng.pdf#page=264',
  },
  {
    id: 'spain-pick-and-roll-3x3', format: '3x3', level: 'Avanzado', title: 'Spain Pick and Roll en 3x3',
    description: 'Un segundo bloqueo abre dos opciones. Lee cuál deja libre la ayuda.',
    reference: 'https://www.youtube.com/watch?v=db22lmGpGbM',
  },
  {
    id: 'horns-segunda-pantalla-5x5', format: '5x5', level: 'Avanzado', title: 'Horns con segunda pantalla',
    description: 'Cambia de lado para usar el segundo bloqueo y lee al defensor de la esquina opuesta.',
    reference: 'https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-level-3-eng.pdf#page=172',
  },
] satisfies { id: FilmId; format: '3x3' | '5x5'; level: TacticalFilmLevel; title: string; description: string; reference: `https://${string}` }[];

const allFilms = [...originalFilms, ...generatedTacticalFilms];
export const tacticalFilms = tacticalFilmLevels.flatMap(level => allFilms.filter(film => film.level === level));

export { tacticalFilmAssets };
