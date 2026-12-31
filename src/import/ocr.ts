import type { Worker } from 'tesseract.js';
import type { PageRecord } from '../domain/types';
import { HARD_GAP, layoutLines, SOFT_GAP, type Cell, type Line } from './layout';

const vendor = new URL(`${import.meta.env.BASE_URL}vendor/ocr/`, window.location.href).href;
/** Below this score a word is marked for the reader to check. The score is Tesseract's own, not a probability. */
const WORD_LIMIT = 70;
const PAGE_LIMIT = 60;

/** Starts the text recognizer. Its files come from this site, and pictures stay on the device. */
export async function startOcr(): Promise<Worker> {
  const { createWorker } = await import('tesseract.js');
  return createWorker(['eng', 'fil'], 1, {
    workerPath: `${vendor}worker.min.js`, corePath: vendor, langPath: vendor, workerBlobURL: false, gzip: true, cacheMethod: 'none',
  });
}

interface OcrLine { y0: number; y1: number; words: { text: string; confidence: number; x0: number; x1: number }[] }

export function ocrPage(number: number, lines: readonly OcrLine[], confidence: number): PageRecord {
  const uncertain = new Set<string>();
  const heights = lines.map((line) => line.y1 - line.y0).sort((a, b) => a - b);
  // One size for all lines: the measured height depends on which letters a line has.
  const size = heights[Math.floor(heights.length * 0.75)] ?? 10;
  const placed: Line[] = lines.map((line) => {
    const cells: Cell[] = [];
    for (const word of line.words) {
      if (word.confidence < WORD_LIMIT && /[\p{L}\p{N}]/u.test(word.text)) uncertain.add(word.text);
      const cell = cells.at(-1);
      const gap = cell ? word.x0 - cell.right : Infinity;
      if (cell && gap <= size * SOFT_GAP) Object.assign(cell, { text: `${cell.text} ${word.text}`, right: word.x1 });
      else cells.push({ text: word.text, x: word.x0, right: word.x1, soft: gap <= size * HARD_GAP });
    }
    return { cells, y: line.y1, size };
  });
  const text = layoutLines(placed, 'unread');
  if (!/[\p{L}\p{N}]{2}/u.test(text)) return { number, text: '', status: 'unread', method: 'ocr', uncertainWords: [] };
  return { number, text, status: uncertain.size || confidence < PAGE_LIMIT ? 'uncertain' : 'read', method: 'ocr', uncertainWords: [...uncertain] };
}

export async function recognize(worker: Worker, number: number, image: HTMLCanvasElement | Blob): Promise<PageRecord> {
  const { data } = await worker.recognize(image, { rotateAuto: true }, { blocks: true, text: false });
  const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines))
    .map((line) => ({ y0: line.bbox.y0, y1: line.bbox.y1, words: line.words.map(({ text, confidence, bbox }) => ({ text, confidence, x0: bbox.x0, x1: bbox.x1 })) }));
  return ocrPage(number, lines, data.confidence);
}
