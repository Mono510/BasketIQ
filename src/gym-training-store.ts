import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import type { TrainingData } from './gym-training';

const storageKey = 'basketiq:gym-training:v1';
const listeners = new Set<() => void>();
let state: { data: TrainingData | null; error: 'read' | 'write' | null; saving: boolean } = {
  data: null, error: null, saving: false,
};
let reading: Promise<void> | undefined;
let writeQueue = Promise.resolve();

function publish(next: typeof state) {
  state = next;
  for (const listener of listeners) listener();
}

function load() {
  if (reading || state.data) return;
  publish({ data: null, error: null, saving: false });
  reading = AsyncStorage.getItem(storageKey).then(raw => {
    const data: TrainingData = raw ? JSON.parse(raw) : { routine: null, sets: [], customExercises: [] };
    if (!data || !Array.isArray(data.sets)) throw new Error('Registro de entrenamiento inválido');
    publish({ data: { ...data, customExercises: data.customExercises ?? [] }, error: null, saving: false });
  }).catch(() => publish({ data: null, error: 'read', saving: false })).finally(() => { reading = undefined; });
}

function saveTraining(update: (data: TrainingData) => TrainingData) {
  if (!state.data) return;
  const data = update(state.data);
  publish({ data, error: null, saving: true });
  writeQueue = writeQueue.then(async () => {
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(data));
      if (state.data === data) publish({ data, error: null, saving: false });
    } catch {
      if (state.data === data) publish({ data, error: 'write', saving: false });
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const snapshot = () => state;

export function useGymTraining() {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(load, []);
  return {
    ...current, saveTraining,
    retry: () => current.data ? saveTraining(data => ({ ...data })) : load(),
  };
}
