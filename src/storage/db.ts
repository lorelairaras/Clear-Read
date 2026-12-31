import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  DocumentRecord, FileRecord, MarkRecord, ModelExplanationRecord, PositionRecord, ReportRecord, VersionRecord,
} from '../domain/types';
import type { RunRecord } from '../research/bench';

/** Raise this and add a step in upgrade() to change storage. Never edit an old step. */
export const SCHEMA_VERSION = 1;
export const DB_NAME = 'clearread';

export interface ClearReadDB extends DBSchema {
  documents: { key: string; value: DocumentRecord; indexes: { byHash: string } };
  files: { key: string; value: FileRecord };
  versions: { key: [string, number]; value: VersionRecord; indexes: { byDocument: string } };
  positions: { key: string; value: PositionRecord };
  marks: { key: string; value: MarkRecord; indexes: { byDocument: string } };
  reports: { key: string; value: ReportRecord; indexes: { byDocument: string } };
  modelExplanations: { key: string; value: ModelExplanationRecord; indexes: { byDocument: string } };
  runs: { key: string; value: RunRecord };
}

let connection: Promise<IDBPDatabase<ClearReadDB>> | null = null;

export function database(): Promise<IDBPDatabase<ClearReadDB>> {
  connection ??= openDB<ClearReadDB>(DB_NAME, SCHEMA_VERSION, {
    upgrade(db, from) {
      if (from < 1) {
        db.createObjectStore('documents', { keyPath: 'id' }).createIndex('byHash', 'contentHash');
        db.createObjectStore('files', { keyPath: 'documentId' });
        db.createObjectStore('versions', { keyPath: ['documentId', 'version'] }).createIndex('byDocument', 'documentId');
        db.createObjectStore('positions', { keyPath: 'documentId' });
        db.createObjectStore('marks', { keyPath: 'id' }).createIndex('byDocument', 'documentId');
        db.createObjectStore('reports', { keyPath: 'id' }).createIndex('byDocument', 'documentId');
        db.createObjectStore('modelExplanations', { keyPath: 'id' }).createIndex('byDocument', 'documentId');
        db.createObjectStore('runs', { keyPath: 'id' });
      }
    },
    blocking(_current, _blocked, event) {
      // Another tab has a newer version of the app. Let go so it can upgrade.
      (event.target as IDBDatabase).close();
      connection = null;
    },
    terminated() {
      connection = null;
    },
  }).catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}

export async function closeDatabase(): Promise<void> {
  if (connection) (await connection).close();
  connection = null;
}
