import { detectLanguage } from '../domain/language';
import { isWorking } from '../domain/state';
import type { DocumentRecord, PageRecord } from '../domain/types';
import * as store from '../storage/repository';
import { toParts } from './text';
import { decodeText, detectFormat, hashBytes, ImportError, MAX_FILE_BYTES, type ImportErrorCode } from './validate';

const running = new Map<string, AbortController>();
const lockName = (id: string) => `clearread-job-${id}`;

const toErrorCode = (error: unknown): ImportErrorCode => {
  if (error instanceof ImportError) return error.code;
  if (error instanceof DOMException && error.name === 'QuotaExceededError') return 'storage-full';
  return 'unexpected';
};

export interface Added { id: string; duplicate: boolean }

/** Checks a file, saves the original, and starts reading it. The same file is not added twice. */
export async function addFile(file: File, options: { sample?: boolean; title?: string } = {}): Promise<Added> {
  if (file.size === 0) throw new ImportError('empty');
  if (file.size > MAX_FILE_BYTES) throw new ImportError('too-large');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { format, mimeType } = detectFormat(file.name, bytes);
  const contentHash = await hashBytes(bytes);
  const existing = await store.findByHash(contentHash);
  if (existing) return { id: existing.id, duplicate: true };
  const now = new Date().toISOString();
  const document: DocumentRecord = {
    id: crypto.randomUUID(), title: options.title ?? (file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim() || file.name),
    fileName: file.name, format, mimeType, size: file.size, contentHash, hasRealPages: false, currentVersion: 0, pageCount: 0, language: 'unknown',
    state: 'queued', jobId: null, progress: null, errorCode: null, warnings: [], createdAt: now, updatedAt: now, lastOpenedAt: null,
    favorite: false, archived: false, tags: [], sample: options.sample ?? false,
  };
  try {
    await store.createDocument(document, new Blob([bytes], { type: mimeType }));
  } catch (error) {
    throw new ImportError(toErrorCode(error));
  }
  void processDocument(document.id);
  return { id: document.id, duplicate: false };
}

interface Reading { pages: PageRecord[]; hasRealPages: boolean; warnings: string[] }
interface JobContext { signal: AbortSignal; ocrStarts: () => Promise<void>; progress: (done: number, total: number) => Promise<void> }

const stopIfCancelled = (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
};

async function readPdf(data: ArrayBuffer, job: JobContext): Promise<Reading> {
  const { openPdf, pageText, hasPicture, renderPage } = await import('./pdf');
  const pdf = await openPdf(data);
  const pages: PageRecord[] = [];
  const scans: number[] = [];
  try {
    for (let number = 1; number <= pdf.numPages; number += 1) {
      stopIfCancelled(job.signal);
      const page = await pdf.getPage(number);
      let record: PageRecord;
      try {
        const text = await pageText(page);
        const thin = text.replace(/\s/g, '').length < 20;
        const scan = thin && (await hasPicture(page));
        if (scan) scans.push(number);
        record = { number, text, status: text ? 'read' : 'blank', method: 'text-layer', uncertainWords: [] };
      } catch {
        // One bad page must not hide the rest. It is listed as unread.
        record = { number, text: '', status: 'unread', method: 'text-layer', uncertainWords: [] };
      }
      pages.push(record);
      page.cleanup();
      await job.progress(number, pdf.numPages);
    }
    if (scans.length) {
      await job.ocrStarts();
      const { startOcr, recognize } = await import('./ocr');
      const worker = await startOcr().catch(() => { throw new ImportError('ocr-failed'); });
      const canvas = document.createElement('canvas');
      try {
        for (const [index, number] of scans.entries()) {
          stopIfCancelled(job.signal);
          try {
            await renderPage(await pdf.getPage(number), canvas, 1800);
            pages[number - 1] = await recognize(worker, number, canvas);
          } catch {
            pages[number - 1] = { number, text: '', status: 'unread', method: 'ocr', uncertainWords: [] };
          }
          await job.progress(index + 1, scans.length);
        }
      } finally {
        canvas.width = 0;
        await worker.terminate();
      }
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  return { pages, hasRealPages: true, warnings: [] };
}

async function readImage(blob: Blob, job: JobContext): Promise<Reading> {
  await job.ocrStarts();
  const { startOcr, recognize } = await import('./ocr');
  const worker = await startOcr().catch(() => { throw new ImportError('ocr-failed'); });
  try {
    stopIfCancelled(job.signal);
    const page = await recognize(worker, 1, blob).catch(() => { throw new ImportError('corrupt'); });
    return { pages: [page], hasRealPages: true, warnings: [] };
  } finally {
    await worker.terminate();
  }
}

async function read(document: DocumentRecord, blob: Blob, job: JobContext): Promise<Reading> {
  if (document.format === 'pdf') return readPdf(await blob.arrayBuffer(), job);
  if (document.format === 'image') return readImage(blob, job);
  if (document.format === 'docx') {
    const { readDocx } = await import('./docx');
    const { text, pictures } = await readDocx(await blob.arrayBuffer());
    return { pages: toParts(text), hasRealPages: false, warnings: pictures ? ['pictures-skipped'] : [] };
  }
  const { text, guessed } = decodeText(new Uint8Array(await blob.arrayBuffer()));
  return { pages: toParts(text), hasRealPages: false, warnings: guessed ? ['encoding-guessed'] : [] };
}

export async function processDocument(id: string): Promise<void> {
  const jobId = crypto.randomUUID();
  if (!(await store.startJob(id, jobId))) return;
  const controller = new AbortController();
  running.set(id, controller);
  // The lock tells other tabs this run is alive. It goes away by itself if the tab closes.
  await navigator.locks.request(lockName(id), async () => {
    try {
      const document = await store.getDocument(id);
      const blob = await store.getFile(id);
      if (!document || !blob) return;
      const advance = async (change: store.JobChange) => {
        if (!(await store.advanceJob(id, jobId, change))) throw new DOMException('replaced', 'AbortError');
      };
      await advance({ state: 'extracting' });
      const reading = await read(document, blob, {
        signal: controller.signal,
        ocrStarts: () => advance({ state: 'ocr', progress: null }),
        progress: (done, total) => advance({ progress: { done, total } }),
      });
      stopIfCancelled(controller.signal);
      if (!reading.pages.some((page) => page.text.trim()) && !store.needsReview(reading.pages)) throw new ImportError('no-text');
      const sample = reading.pages.map((page) => page.text).join('\n').slice(0, 20_000);
      await store.addVersion(id, {
        reason: document.currentVersion ? 'reprocessed' : 'import', note: '', pages: reading.pages, jobId,
        document: { hasRealPages: reading.hasRealPages, language: detectLanguage(sample), warnings: reading.warnings },
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      await store.advanceJob(id, jobId, { state: 'failed', errorCode: toErrorCode(error), jobId: null, progress: null }).catch(() => undefined);
    } finally {
      if (running.get(id) === controller) running.delete(id);
    }
  });
}

export async function cancelProcessing(id: string): Promise<void> {
  await store.cancelJob(id);
  running.get(id)?.abort();
}

export async function removeDocument(id: string): Promise<void> {
  running.get(id)?.abort();
  await store.deleteDocument(id);
}

/** After a crash or a closed tab, a run is still marked as working but nobody is doing it. */
export async function recoverInterrupted(): Promise<void> {
  for (const document of await store.listDocuments()) {
    if (!isWorking(document.state) || running.has(document.id)) continue;
    await navigator.locks.request(lockName(document.id), { ifAvailable: true }, async (lock) => {
      if (lock) await store.advanceJob(document.id, document.jobId, { state: 'failed', errorCode: 'interrupted', jobId: null, progress: null });
    });
  }
}
