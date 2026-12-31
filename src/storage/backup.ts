import { z } from 'zod';
import { REPORT_KINDS } from '../domain/types';
import { hashBytes } from '../import/validate';
import { database } from './db';
import { announce } from './repository';

export const BACKUP_FORMAT = 'clearread-backup';
export const BACKUP_VERSION = 1;

const page = z.object({
  number: z.number().int().positive(),
  text: z.string(),
  status: z.enum(['read', 'uncertain', 'unread', 'blank']),
  method: z.enum(['text-layer', 'ocr', 'direct', 'corrected']),
  uncertainWords: z.array(z.string()),
});
const id = z.string().min(1).max(100);
const documentShape = z.object({
  id, title: z.string(), fileName: z.string(), format: z.enum(['pdf', 'docx', 'text', 'markdown', 'image']), mimeType: z.string(),
  size: z.number().nonnegative(), contentHash: z.string(), hasRealPages: z.boolean(), currentVersion: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative(), language: z.enum(['en', 'fil', 'mixed', 'unknown']),
  state: z.enum(['queued', 'extracting', 'ocr', 'ready', 'needs_review', 'failed', 'cancelled']), jobId: z.string().nullable(),
  progress: z.object({ done: z.number(), total: z.number() }).nullable(), errorCode: z.string().nullable(), warnings: z.array(z.string()),
  createdAt: z.string(), updatedAt: z.string(), lastOpenedAt: z.string().nullable(), favorite: z.boolean(), archived: z.boolean(),
  tags: z.array(z.string()), sample: z.boolean(),
});
const backupShape = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  createdAt: z.string(),
  documents: z.array(documentShape),
  files: z.array(z.object({ documentId: id, type: z.string(), base64: z.string() })),
  versions: z.array(z.object({ documentId: id, version: z.number().int().positive(), reason: z.enum(['import', 'reprocessed', 'corrected']), note: z.string(), createdAt: z.string(), pages: z.array(page).min(1).refine((pages) => pages.every((item, index) => item.number === index + 1)) })),
  positions: z.array(z.object({ documentId: id, version: z.number(), page: z.number(), segmentId: z.string().nullable(), view: z.enum(['original', 'compare', 'simplified']), updatedAt: z.string() })),
  marks: z.array(z.object({ id, documentId: id, version: z.number(), page: z.number(), segmentId: z.string(), quote: z.string(), kind: z.enum(['bookmark', 'note', 'highlight']), note: z.string(), createdAt: z.string(), updatedAt: z.string() })),
  reports: z.array(z.object({ id, documentId: id, version: z.number(), segmentId: z.string().nullable(), kind: z.enum(REPORT_KINDS), comment: z.string(), source: z.string().nullable(), shown: z.string().nullable(), createdAt: z.string() })),
});
export type Backup = z.infer<typeof backupShape>;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(binary);
}
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0)).buffer;

export async function makeBackup(): Promise<Backup> {
  const db = await database();
  const [documents, files, versions, positions, marks, reports] = await Promise.all([
    db.getAll('documents'), db.getAll('files'), db.getAll('versions'), db.getAll('positions'), db.getAll('marks'), db.getAll('reports'),
  ]);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    documents,
    files: files.map((file) => ({ documentId: file.documentId, type: file.type, base64: toBase64(file.bytes) })),
    versions, positions, marks, reports,
  };
}

export interface RestoreResult { added: number; skipped: number }

/**
 * Adds what is missing. A document already on this device is left exactly as it is, so restoring an
 * old backup can never replace newer work.
 */
export async function restoreBackup(text: string): Promise<RestoreResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('backup-unreadable');
  }
  const parsed = backupShape.safeParse(raw);
  if (!parsed.success) throw new Error('backup-invalid');
  const backup = parsed.data;
  const versionsOf = (documentId: string) => backup.versions.filter((item) => item.documentId === documentId);
  for (const document of backup.documents) {
    const numbers = versionsOf(document.id).map((item) => item.version).sort((a, b) => a - b);
    const complete = numbers.length === document.currentVersion && numbers.every((value, index) => value === index + 1);
    const claimsText = ['ready', 'needs_review'].includes(document.state);
    if (!complete || (claimsText && !numbers.length) || !backup.files.some((file) => file.documentId === document.id)) throw new Error('backup-incomplete');
  }
  let originals: Map<string, { documentId: string; type: string; bytes: ArrayBuffer }>;
  try {
    originals = new Map(backup.files.map((file) => [file.documentId, { documentId: file.documentId, type: file.type, bytes: fromBase64(file.base64) }]));
  } catch {
    throw new Error('backup-invalid');
  }
  for (const document of backup.documents) if ((await hashBytes(new Uint8Array(originals.get(document.id)!.bytes))) !== document.contentHash) throw new Error('backup-invalid');
  const db = await database();
  const tx = db.transaction(['documents', 'files', 'versions', 'positions', 'marks', 'reports'], 'readwrite');
  const here = await tx.objectStore('documents').getAll();
  const existing = new Set(here.flatMap((document) => [document.id, document.contentHash]));
  // The same file is not added twice, even if it has another id.
  const fresh = backup.documents.filter((document) => {
    if (existing.has(document.id) || existing.has(document.contentHash)) return false;
    existing.add(document.id).add(document.contentHash);
    return true;
  });
  const ids = new Set(fresh.map((document) => document.id));
  const owned = <T extends { documentId: string }>(items: T[]) => items.filter((item) => ids.has(item.documentId));
  const writes: Promise<unknown>[] = [];
  for (const document of fresh) {
    // A run cannot continue from a backup, so unfinished ones come back as failed and can be retried.
    const working = ['queued', 'extracting', 'ocr'].includes(document.state);
    const state = working ? 'failed' : document.state;
    writes.push(tx.objectStore('documents').add({ ...document, state, errorCode: working ? 'interrupted' : document.errorCode, jobId: null, progress: null }));
    writes.push(tx.objectStore('files').add(originals.get(document.id)!));
  }
  for (const item of owned(backup.versions)) writes.push(tx.objectStore('versions').add(item));
  for (const item of owned(backup.positions)) writes.push(tx.objectStore('positions').put(item));
  // Notes already on this device are never replaced, even if a backup reuses their ids.
  for (const name of ['marks', 'reports'] as const) {
    const taken = new Set(await tx.objectStore(name).getAllKeys());
    for (const item of owned<{ id: string; documentId: string }>(backup[name])) {
      const id = taken.has(item.id) ? crypto.randomUUID() : item.id;
      taken.add(id);
      writes.push(tx.objectStore(name).add({ ...item, id } as never));
    }
  }
  await Promise.all([...writes, tx.done]);
  announce();
  return { added: fresh.length, skipped: backup.documents.length - fresh.length };
}
