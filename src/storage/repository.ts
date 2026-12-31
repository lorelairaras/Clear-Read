import { canMove, isWorking } from '../domain/state';
import type {
  DocumentRecord, DocumentState, MarkRecord, ModelExplanationRecord, PageRecord, PositionRecord, ReportRecord, VersionReason, VersionRecord,
} from '../domain/types';
import type { RunRecord } from '../research/bench';
import { database } from './db';

/** Tells every open tab, including this one, that stored data changed. */
type Listener = () => void;
const listeners = new Set<Listener>();
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('clearread');
channel?.addEventListener('message', () => listeners.forEach((listener) => listener()));
export const announce = () => {
  listeners.forEach((listener) => listener());
  channel?.postMessage('changed');
};
export const subscribe = (listener: Listener) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const now = () => new Date().toISOString();

export const listDocuments = async () =>
  (await (await database()).getAll('documents')).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
export const getDocument = async (id: string) => (await database()).get('documents', id);
export const findByHash = async (hash: string) => (await database()).getFromIndex('documents', 'byHash', hash);
export async function getFile(id: string): Promise<Blob | undefined> {
  const file = await (await database()).get('files', id);
  return file && new Blob([file.bytes], { type: file.type });
}
export const getVersion = async (id: string, version: number) => (await database()).get('versions', [id, version]);
export const listVersions = async (id: string) => (await database()).getAllFromIndex('versions', 'byDocument', id);

export async function createDocument(document: DocumentRecord, bytes: ArrayBuffer): Promise<void> {
  const tx = (await database()).transaction(['documents', 'files'], 'readwrite');
  await Promise.all([tx.objectStore('documents').add(document), tx.objectStore('files').add({ documentId: document.id, bytes, type: document.mimeType }), tx.done]);
  announce();
}

type Editable = Pick<DocumentRecord, 'title' | 'favorite' | 'archived' | 'tags' | 'lastOpenedAt'>;
/** Changes only the named fields on the newest copy, so two tabs do not undo each other. */
export async function updateDocument(id: string, change: Partial<Editable>): Promise<boolean> {
  const tx = (await database()).transaction('documents', 'readwrite');
  const current = await tx.store.get(id);
  if (current) {
    const opened = Object.keys(change).every((key) => key === 'lastOpenedAt');
    await tx.store.put({ ...current, ...change, updatedAt: opened ? current.updatedAt : now() });
  }
  await tx.done;
  announce();
  return Boolean(current);
}

export interface JobChange {
  state?: DocumentState;
  progress?: DocumentRecord['progress'];
  errorCode?: string | null;
  jobId?: string | null;
}
/**
 * Moves a processing run forward. Returns false when the document is gone, the run was replaced or
 * cancelled, or the move is not allowed. The caller must then stop.
 */
export async function advanceJob(id: string, jobId: string | null, change: JobChange): Promise<boolean> {
  const tx = (await database()).transaction('documents', 'readwrite');
  const current = await tx.store.get(id);
  const allowed = current && current.jobId === jobId && (!change.state || change.state === current.state || canMove(current.state, change.state));
  if (allowed) await tx.store.put({ ...current, ...change, updatedAt: change.state ? now() : current.updatedAt });
  await tx.done;
  if (allowed) announce();
  return Boolean(allowed);
}

export async function startJob(id: string, jobId: string): Promise<boolean> {
  const tx = (await database()).transaction('documents', 'readwrite');
  const current = await tx.store.get(id);
  const allowed = current && (current.state === 'queued' || canMove(current.state, 'queued'));
  if (allowed) await tx.store.put({ ...current, state: 'queued', jobId, progress: null, errorCode: null, updatedAt: now() });
  await tx.done;
  if (allowed) announce();
  return Boolean(allowed);
}

export async function cancelJob(id: string): Promise<boolean> {
  const tx = (await database()).transaction(['documents', 'versions'], 'readwrite');
  const documents = tx.objectStore('documents');
  const current = await documents.get(id);
  const allowed = current && isWorking(current.state);
  if (allowed) {
    // A document that was readable before goes back to how it was: only the new run is dropped.
    const kept = current.currentVersion > 0 ? await tx.objectStore('versions').get([id, current.currentVersion]) : undefined;
    const state: DocumentState = kept ? (needsReview(kept.pages) ? 'needs_review' : 'ready') : 'cancelled';
    await documents.put({ ...current, state, jobId: null, progress: null, updatedAt: now() });
  }
  await tx.done;
  if (allowed) announce();
  return Boolean(allowed);
}

interface NewVersion {
  reason: VersionReason;
  note: string;
  pages: PageRecord[];
  /** For a processing run: only the run that still owns the document may save. */
  jobId?: string;
  /** For a correction: refuse to save on top of a version the reader has not seen. */
  basedOn?: number;
  document?: Partial<Pick<DocumentRecord, 'hasRealPages' | 'language' | 'warnings' | 'title'>>;
}
export type SaveResult = 'saved' | 'gone' | 'replaced' | 'conflict';

export const needsReview = (pages: readonly PageRecord[]) => pages.some((page) => page.status === 'uncertain' || page.status === 'unread');

/** Adds a version and points the document at it in one transaction. Both happen or neither does. */
export async function addVersion(id: string, input: NewVersion): Promise<SaveResult> {
  const tx = (await database()).transaction(['documents', 'versions'], 'readwrite');
  const documents = tx.objectStore('documents');
  const current = await documents.get(id);
  let result: SaveResult = 'saved';
  if (!current) result = 'gone';
  else if (input.jobId !== undefined && (current.jobId !== input.jobId || !isWorking(current.state))) result = 'replaced';
  else if (input.basedOn !== undefined && (current.currentVersion !== input.basedOn || isWorking(current.state))) result = 'conflict';
  if (current && result === 'saved') {
    const version = current.currentVersion + 1;
    await tx.objectStore('versions').add({ documentId: id, version, reason: input.reason, note: input.note, createdAt: now(), pages: input.pages });
    await documents.put({
      ...current,
      ...input.document,
      currentVersion: version,
      pageCount: input.pages.length,
      state: needsReview(input.pages) ? 'needs_review' : 'ready',
      jobId: null,
      progress: null,
      errorCode: null,
      updatedAt: now(),
    });
  }
  await tx.done;
  if (result === 'saved') announce();
  return result;
}

const OWNED = ['marks', 'reports', 'modelExplanations', 'versions'] as const;
/** Removes the document and everything made from it. */
export async function deleteDocument(id: string): Promise<void> {
  const tx = (await database()).transaction(['documents', 'files', 'positions', ...OWNED], 'readwrite');
  await tx.objectStore('documents').delete(id);
  await tx.objectStore('files').delete(id);
  await tx.objectStore('positions').delete(id);
  for (const name of OWNED) {
    let cursor = await tx.objectStore(name).index('byDocument').openCursor(id);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
  }
  await tx.done;
  announce();
}

const ALL = ['documents', 'files', 'versions', 'positions', 'marks', 'reports', 'modelExplanations', 'runs'] as const;
export async function deleteEverything(): Promise<void> {
  const tx = (await database()).transaction([...ALL], 'readwrite');
  await Promise.all([...ALL.map((name) => tx.objectStore(name).clear()), tx.done]);
  announce();
}

export const getPosition = async (id: string) => (await database()).get('positions', id);
export const listPositions = async () => (await database()).getAll('positions');

/** Saves data that belongs to a document, only while that document still exists. */
async function putOwned(store: 'positions' | 'marks' | 'reports' | 'modelExplanations', value: PositionRecord | MarkRecord | ReportRecord | ModelExplanationRecord): Promise<boolean> {
  const tx = (await database()).transaction(['documents', store], 'readwrite');
  const exists = (await tx.objectStore('documents').count(value.documentId)) > 0;
  if (exists) await tx.objectStore(store).put(value as never);
  await tx.done;
  return exists;
}
export const savePosition = (position: PositionRecord) => putOwned('positions', position);
export async function saveMark(mark: MarkRecord) {
  const saved = await putOwned('marks', mark);
  announce();
  return saved;
}
export async function saveReport(report: ReportRecord) {
  const saved = await putOwned('reports', report);
  announce();
  return saved;
}
export const saveModelExplanation = (record: ModelExplanationRecord) => putOwned('modelExplanations', record);

export const listMarks = async (id?: string) => {
  const db = await database();
  const marks = id ? await db.getAllFromIndex('marks', 'byDocument', id) : await db.getAll('marks');
  return marks.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};
export async function deleteMark(id: string) {
  await (await database()).delete('marks', id);
  announce();
}
export const listReports = async (id?: string) => {
  const db = await database();
  return id ? db.getAllFromIndex('reports', 'byDocument', id) : db.getAll('reports');
};
export async function deleteReport(id: string) {
  await (await database()).delete('reports', id);
  announce();
}
export const listModelExplanations = async (id: string, version: number) =>
  (await (await database()).getAllFromIndex('modelExplanations', 'byDocument', id)).filter((item) => item.version === version);

export const listRuns = async () => (await (await database()).getAll('runs')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export async function saveRun(run: RunRecord) {
  await (await database()).add('runs', run);
  announce();
}
export async function deleteRun(id: string) {
  await (await database()).delete('runs', id);
  announce();
}

export type { VersionRecord };
