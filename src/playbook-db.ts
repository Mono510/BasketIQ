import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import type { Play } from './playbook';

let opened: Promise<SQLiteDatabase> | undefined;

function database() {
  opened ??= openDatabaseAsync('basketiq-playbook.db').then(async db => {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS plays (
        id TEXT PRIMARY KEY NOT NULL,
        updated_at INTEGER NOT NULL,
        data TEXT NOT NULL
      );
    `);
    return db;
  }).catch(error => {
    opened = undefined;
    throw error;
  });
  return opened;
}

export async function listPlays(): Promise<Play[]> {
  const db = await database();
  const rows = await db.getAllAsync<{ data: string }>('SELECT data FROM plays ORDER BY updated_at DESC, id');
  return rows.map(row => JSON.parse(row.data) as Play);
}

export async function putPlay(play: Play) {
  const db = await database();
  await db.runAsync(
    'INSERT INTO plays (id, updated_at, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data',
    [play.id, play.updatedAt, JSON.stringify(play)],
  );
}
