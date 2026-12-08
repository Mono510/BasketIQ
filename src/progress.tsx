import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { learningItems, type SessionId } from './content';

const storageKey = 'basketiq:completion:v1';
const knownSessions = new Set(learningItems.map(item => item.id));
const emptyProgress = new Set<SessionId>();

type ProgressState = {
  completed: ReadonlySet<SessionId>;
  ready: boolean;
  storageError: boolean;
  completeSession: (id: SessionId) => void;
};

const ProgressContext = createContext<ProgressState | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [completed, setCompleted] = useState<Set<SessionId> | null>(null);
  const [storageError, setStorageError] = useState(false);
  const lastWrite = useRef(Promise.resolve());
  const changed = useRef(false);

  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        const values: unknown = raw ? JSON.parse(raw) : [];
        const ids = Array.isArray(values)
          ? values.filter((value): value is SessionId => typeof value === 'string' && knownSessions.has(value))
          : [];
        if (live) setCompleted(new Set(ids));
      } catch {
        if (live) {
          setCompleted(new Set());
          setStorageError(true);
        }
      }
    }
    void load();
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!completed || !changed.current) return;
    const value = JSON.stringify([...completed]);
    lastWrite.current = lastWrite.current
      .then(() => AsyncStorage.setItem(storageKey, value))
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }, [completed]);

  function completeSession(id: SessionId) {
    changed.current = true;
    setCompleted(current => {
      if (!current || current.has(id)) return current;
      return new Set([...current, id]);
    });
  }

  return (
    <ProgressContext.Provider value={{
      ready: completed !== null, completed: completed ?? emptyProgress, storageError, completeSession,
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('Falta ProgressProvider en la navegación de BasketIQ.');
  return value;
}
