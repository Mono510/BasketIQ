import type { Play } from './playbook';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('basketiq-playbook', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('plays', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, query: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('plays', mode);
      const request = query(transaction.objectStore('plays'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    db.close();
  }
}

export async function listPlays(): Promise<Play[]> {
  const plays: Play[] = await run('readonly', store => store.getAll());
  return plays.sort((first, second) => second.updatedAt - first.updatedAt || first.id.localeCompare(second.id));
}

export async function putPlay(play: Play) {
  await run('readwrite', store => store.put(play));
}
