import type { Worker } from 'tesseract.js';
import { detectLanguage } from '../domain/language';
import { isWorking } from '../domain/state';
import type { DocumentRecord, PageRecord } from '../domain/types';
import * as store from '../storage/repository';
import { toParts } from './text';
import { checkZip, decodeText, detectFormat, hashBytes, ImportError, MAX_FILE_BYTES, type ImportErrorCode } from './validate';

const running = new Map<string, AbortController>();
/** One lock per run, not per document, so a stopped run can never hold up the next one. */
const lockName = (jobId: string) => `clearread-job-${jobId}`;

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
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const { format, mimeType } = detectFormat(file.name, bytes);
  if (format === 'docx') await checkZip(bytes);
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
    await store.createDocument(document, buffer);
  } catch (error) {
    throw new ImportError(toErrorCode(error));
  }
  void processDocument(document.id);
  return { id: document.id, duplicate: false };
}

interface Reading { pages: PageRecord[]; hasRealPages: boolean; warnings: string[] }
interface JobContext { signal: AbortSignal; ocrStarts: () => Promise<void>; progress: (done: number, total: number) => Promise<void> }

const countLetters = (text: string) => text.replace(/\s/g, '').length;
const stopIfCancelled = (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
};

/** Runs work with a text recognizer. Stopping the run ends the wait at once, even if its files are still loading. */
async function withOcr<T>(signal: AbortSignal, work: (worker: Worker) => Promise<T>): Promise<T> {
  const { startOcr } = await import('./ocr');
  const starting = startOcr();
  const end = () => void starting.then((worker) => worker.terminate()).catch(() => undefined);
  let stop!: () => void;
  const stopped = new Promise<never>((_, reject) => { stop = () => reject(new DOMException('cancelled', 'AbortError')); });
  signal.addEventListener('abort', stop, { once: true });
  if (signal.aborted) stop();
  try {
    const worker = await Promise.race([starting.catch(() => { throw new ImportError('ocr-failed'); }), stopped]);
    return await Promise.race([work(worker), stopped]);
  } finally {
    signal.removeEventListener('abort', stop);
    end();
  }
}

async function readPdf(data: ArrayBuffer, job: JobContext): Promise<Reading> {
  const { openPdf, pageText, drawn, renderPage } = await import('./pdf');
  const pdf = await openPdf(data);
  const pages: PageRecord[] = [];
  const scans: number[] = [];
  let unreadPictures = false;
  try {
    for (let number = 1; number <= pdf.numPages; number += 1) {
      stopIfCancelled(job.signal);
      const page = await pdf.getPage(number);
      let record: PageRecord;
      try {
        const { text, doubtful } = await pageText(page);
        // A scan can carry a line or two of real text, such as a stamp or a page number.
        const letters = countLetters(text);
        const { anything, picture, hiddenText } = await drawn(page);
        const scan = letters < 20 ? anything : letters < 200 && picture > 0.3 && !hiddenText;
        if (!scan && picture > 0.1 && !hiddenText) unreadPictures = true;
        if (scan) scans.push(number);
        record = { number, text, status: doubtful ? 'uncertain' : text ? 'read' : 'blank', method: 'text-layer', uncertainWords: [] };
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
      const { recognize } = await import('./ocr');
      const canvas = document.createElement('canvas');
      await withOcr(job.signal, async (worker) => {
        for (const [index, number] of scans.entries()) {
          stopIfCancelled(job.signal);
          try {
            await renderPage(await pdf.getPage(number), canvas, 1800);
            const recognized = await recognize(worker, number, canvas);
            const layer = pages[number - 1]!.text;
            // Never swap real text for less text. Part of the page is still a picture, so ask for a check.
            pages[number - 1] = countLetters(recognized.text) >= countLetters(layer) ? recognized : { ...pages[number - 1]!, status: 'uncertain' };
          } catch {
            pages[number - 1] = { ...pages[number - 1]!, status: 'unread' };
          }
          await job.progress(index + 1, scans.length);
        }
      }).finally(() => { canvas.width = 0; });
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  return { pages, hasRealPages: true, warnings: unreadPictures ? ['pictures-skipped'] : [] };
}

async function readImage(blob: Blob, job: JobContext): Promise<Reading> {
  await job.ocrStarts();
  const { recognize } = await import('./ocr');
  const page = await withOcr(job.signal, (worker) => recognize(worker, 1, blob).catch(() => { throw new ImportError('corrupt'); }));
  return { pages: [page], hasRealPages: true, warnings: [] };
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
  // The lock tells other tabs this run is alive. It goes away by itself if the tab closes.
  // It is taken before the document is marked as working, so no tab can mistake a new run for a dead one.
  await navigator.locks.request(lockName(jobId), async () => {
    if (!(await store.startJob(id, jobId))) return;
    const controller = new AbortController();
    running.set(id, controller);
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
    // No run yet means the tab closed right after adding the file. If the run does start later, it takes over from "interrupted".
    await navigator.locks.request(lockName(document.jobId ?? `none-${document.id}`), { ifAvailable: true }, async (lock) => {
      if (lock) await store.advanceJob(document.id, document.jobId, { state: 'failed', errorCode: 'interrupted', jobId: null, progress: null });
    });
  }
}
