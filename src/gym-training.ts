import { gymExercises, type GymLevel } from './gym-content';

export const strengthExercises = gymExercises.filter(exercise => exercise.family === 'Fuerza' || exercise.family === 'Tren superior y tronco');
export const plyometricExercises = gymExercises.filter(exercise => exercise.family === 'Aterrizaje y salto');
export const gymLevels = [
  { id: 'basico', label: 'Básico' },
  { id: 'intermedio', label: 'Intermedio' },
  { id: 'avanzado', label: 'Avanzado' },
] as const;

export const goals = [
  { id: 'base', label: 'Base técnica', sets: 2, reps: '8–10', rir: 3 },
  { id: 'fuerza', label: 'Fuerza', sets: 3, reps: '5–8', rir: 2 },
  { id: 'resistencia', label: 'Resistencia muscular', sets: 2, reps: '10–15', rir: 3 },
] as const;

export const endings = [
  { id: 'normal', label: 'Sin fallo' },
  { id: 'muscular', label: 'Fallo muscular' },
  { id: 'tecnico', label: 'Fallo técnico' },
] as const;

export const controls = [
  { id: 'estable', label: 'Estable' },
  { id: 'irregular', label: 'Irregular' },
  { id: 'perdido', label: 'Se perdió' },
] as const;

export type StrengthId = (typeof strengthExercises)[number]['id'];
export type Routine = {
  level: GymLevel;
  goal: (typeof goals)[number]['id'];
  frequency: 2 | 3;
};

export type TrainingSet = {
  id: string;
  exercise: StrengthId;
  date: string;
  kg: number;
  reps: number;
  rir: number | null;
  ending: (typeof endings)[number]['id'];
  control: (typeof controls)[number]['id'];
  note: string;
};

export type CustomExercise = { id: StrengthId; title: string };
export type TrainingData = { routine: Routine | null; sets: TrainingSet[]; customExercises: CustomExercise[] };

const dayPlans: Record<GymLevel, readonly (readonly StrengthId[])[]> = {
  basico: [
    ['sentadilla-goblet', 'rumano-con-mancuernas', 'flexiones-de-brazos', 'remo-sentado'],
    ['subida-al-cajon', 'sentadilla-goblet', 'flexiones-de-brazos', 'remo-sentado', 'talones-de-pie'],
    ['sentadilla-goblet', 'rumano-con-mancuernas', 'flexiones-de-brazos', 'remo-sentado', 'press-pallof'],
  ],
  intermedio: [
    ['peso-muerto-barra-hexagonal', 'sentadilla-bulgara', 'press-landmine', 'remo-sentado'],
    ['zancada-lateral', 'empuje-de-cadera', 'press-landmine', 'remo-sentado'],
    ['sentadilla-bulgara', 'empuje-de-cadera', 'flexiones-de-brazos', 'remo-sentado', 'press-pallof'],
  ],
  avanzado: [
    ['sentadilla-frontal', 'rumano-a-una-pierna', 'press-landmine', 'dominada-estricta'],
    ['peso-muerto-barra-hexagonal', 'sentadilla-bulgara', 'press-landmine', 'remo-sentado'],
    ['sentadilla-frontal', 'empuje-de-cadera', 'press-landmine', 'dominada-estricta'],
  ],
};

export const gymExerciseById = new Map(strengthExercises.map(exercise => [exercise.id, exercise]));

export function routineDays(routine: Routine) {
  const goal = goals.find(item => item.id === routine.goal)!;
  return dayPlans[routine.level].slice(0, routine.frequency).map(day => day.map(id => ({
    exercise: gymExerciseById.get(id)!,
    sets: goal.sets,
    reps: id === 'dominada-estricta' ? '4–8' : goal.reps,
    rir: goal.rir,
  })));
}

export function trainingDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function isTrainingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && trainingDate(date) === value;
}

export function strengthWeek(date: string, offset = 0) {
  const start = new Date(`${date}T12:00:00`);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7 + offset * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start: trainingDate(start), end: trainingDate(end) };
}

export function bestSet(sets: readonly TrainingSet[]) {
  return sets.reduce<TrainingSet | undefined>((best, set) => {
    if (!set.reps) return best;
    if (!best || set.kg > best.kg || (set.kg === best.kg && set.reps > best.reps)) return set;
    return best;
  }, undefined);
}

export function parseTrainingNumber(text: string, integer = false) {
  const value = text.trim();
  if (!(integer ? /^\d+$/ : /^\d+(?:[.,]\d+)?$/).test(value)) return undefined;
  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) && (!integer || Number.isSafeInteger(number)) ? number : undefined;
}

export function formatKg(value: number) {
  return `${String(value).replace('.', ',')} kg`;
}

export function shortDate(value: string) {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}
