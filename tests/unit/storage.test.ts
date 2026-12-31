import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DocumentRecord, PageRecord } from '../../src/domain/types';
import { makeBackup, restoreBackup } from '../../src/storage/backup';
import { hashBytes } from '../../src/import/validate';
import * as store from '../../src/storage/repository';

/** Each document holds its own id as text, so every file is different. */
const hashes: Record<string, string> = {};
for (const id of ['a', 'b']) hashes[id] = await hashBytes(new TextEncoder().encode(id));
const page = (text: string, status: PageRecord['status'] = 'read'): PageRecord => ({ number: 1, text, status, method: 'text-layer', uncertainWords: [] });
const record = (id: string): DocumentRecord => ({
  id, title: id, fileName: `${id}.txt`, format: 'text', mimeType: 'text/plain', size: 2, contentHash: hashes[id] ?? id, hasRealPages: false, currentVersion: 0, pageCount: 0, language: 'en',
  state: 'queued', jobId: null, progress: null, errorCode: null, warnings: [], createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z', lastOpenedAt: null, favorite: false, archived: false, tags: [], sample: false,
});
const add = (id: string) => store.createDocument(record(id), new TextEncoder().encode(id).buffer);
const finish = async (id: string, jobId: string, text: string) => store.addVersion(id, { reason: 'import', note: '', pages: [page(text)], jobId, document: { hasRealPages: false, language: 'en', warnings: [] } });

beforeEach(() => store.deleteEverything());

describe('runs and versions', () => {
  it('saves a finished run once and refuses it a second time', async () => {
    await add('a');
    expect(await store.startJob('a', 'job-1')).toBe(true);
    expect(await store.advanceJob('a', 'job-1', { state: 'extracting' })).toBe(true);
    expect(await finish('a', 'job-1', 'One.')).toBe('saved');
    expect(await finish('a', 'job-1', 'Late.')).toBe('replaced');
    expect((await store.listVersions('a')).map((item) => item.pages[0]!.text)).toEqual(['One.']);
    expect(await store.getDocument('a')).toMatchObject({ state: 'ready', currentVersion: 1 });
  });
  it('refuses a late result after stopping or deleting', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    await store.advanceJob('a', 'job-1', { state: 'extracting' });
    await store.cancelJob('a');
    expect(await finish('a', 'job-1', 'Late.')).toBe('replaced');
    expect(await store.advanceJob('a', 'job-1', { state: 'ocr' })).toBe(false);
    await store.deleteDocument('a');
    expect(await finish('a', 'job-1', 'Late.')).toBe('gone');
    expect(await store.listVersions('a')).toEqual([]);
  });
  it('refuses a correction based on an older version', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    await store.advanceJob('a', 'job-1', { state: 'extracting' });
    await finish('a', 'job-1', 'One.');
    const correct = (text: string) => store.addVersion('a', { reason: 'corrected', note: '1', pages: [page(text)], basedOn: 1, document: { language: 'en' } });
    expect(await correct('Two.')).toBe('saved');
    expect(await correct('Other two.')).toBe('conflict');
    expect((await store.listVersions('a')).map((item) => item.pages[0]!.text)).toEqual(['One.', 'Two.']);
  });
});

describe('stopping a repeat read', () => {
  it('puts a readable document back the way it was', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    await store.advanceJob('a', 'job-1', { state: 'extracting' });
    await finish('a', 'job-1', 'One.');
    await store.startJob('a', 'job-2');
    await store.cancelJob('a');
    expect(await store.getDocument('a')).toMatchObject({ state: 'ready', currentVersion: 1 });
  });
});

describe('backup', () => {
  it('cannot replace a note that is already here', async () => {
    const mark = (documentId: string, note: string) => ({ id: 'm1', documentId, version: 1, page: 1, segmentId: 'p1.1', quote: 'One.', kind: 'note' as const, note, createdAt: '2027-01-01', updatedAt: '2027-01-01' });
    await add('b');
    await store.startJob('b', 'job-1');
    await store.advanceJob('b', 'job-1', { state: 'extracting' });
    await finish('b', 'job-1', 'One.');
    await store.saveMark(mark('b', 'REPLACED'));
    const hostile = JSON.stringify(await makeBackup());
    await store.deleteEverything();
    await add('a');
    await store.saveMark(mark('a', 'MY NOTE'));
    await restoreBackup(hostile);
    expect((await store.listMarks()).map((item) => item.note).sort()).toEqual(['MY NOTE', 'REPLACED']);
    const empty = JSON.parse(hostile);
    empty.versions[0].pages = [];
    await expect(restoreBackup(JSON.stringify(empty))).rejects.toThrow('backup-invalid');
  });
  it('returns the original bytes and never replaces newer work', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    await store.advanceJob('a', 'job-1', { state: 'extracting' });
    await finish('a', 'job-1', 'One.');
    const backup = JSON.stringify(await makeBackup());
    await store.updateDocument('a', { title: 'Newer title' });
    expect(await restoreBackup(backup)).toEqual({ added: 0, skipped: 1 });
    expect((await store.getDocument('a'))!.title).toBe('Newer title');
    await store.deleteEverything();
    expect(await restoreBackup(backup)).toEqual({ added: 1, skipped: 0 });
    expect(await (await store.getFile('a'))!.text()).toBe('a');
  });
  it.each([['not json', 'backup-unreadable'], ['{"format":"other"}', 'backup-invalid']])('refuses %s', async (text, error) => {
    await expect(restoreBackup(text)).rejects.toThrow(error);
    expect(await store.listDocuments()).toEqual([]);
  });
  it('refuses changed file bytes, and text that is missing', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    await store.advanceJob('a', 'job-1', { state: 'extracting' });
    await finish('a', 'job-1', 'One.');
    const good = await makeBackup();
    await store.deleteEverything();
    await expect(restoreBackup(JSON.stringify({ ...good, files: [{ ...good.files[0], base64: btoa('other') }] }))).rejects.toThrow('backup-invalid');
    await expect(restoreBackup(JSON.stringify({ ...good, files: [{ ...good.files[0], base64: '%%%' }] }))).rejects.toThrow('backup-invalid');
    await expect(restoreBackup(JSON.stringify({ ...good, versions: [], documents: [{ ...good.documents[0], currentVersion: 0 }] }))).rejects.toThrow('backup-incomplete');
  });
  it('brings an unfinished run back as interrupted, ready to retry', async () => {
    await add('a');
    await store.startJob('a', 'job-1');
    const backup = JSON.stringify(await makeBackup());
    await store.deleteEverything();
    await restoreBackup(backup);
    expect(await store.getDocument('a')).toMatchObject({ state: 'failed', errorCode: 'interrupted', jobId: null });
  });
});
