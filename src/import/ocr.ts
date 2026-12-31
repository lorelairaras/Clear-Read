import type { Worker } from 'tesseract.js';
import type { PageRecord } from '../domain/types';
import { itemNumber, startsItem } from './lines';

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

interface OcrLine { text: string; y0: number; y1: number; words: { text: string; confidence: number }[] }

export function ocrPage(number: number, lines: readonly OcrLine[], confidence: number): PageRecord {
  const uncertain = new Set<string>();
  const out: string[] = [];
  let previous: OcrLine | null = null;
  let last: number | null = null;
  const heights = lines.map((line) => line.y1 - line.y0).sort((a, b) => a - b);
  const height = heights[Math.floor(heights.length / 2)] ?? 0;
  for (const line of lines) {
    const text = line.words.map((word) => word.text).join(' ').trim();
    if (!text) continue;
    for (const word of line.words) if (word.confidence < WORD_LIMIT && /[\p{L}\p{N}]/u.test(word.text)) uncertain.add(word.text);
    const gap = previous ? line.y0 - previous.y1 : 0;
    // A line that starts in lower case after an unfinished sentence belongs to it, even with wide spacing.
    // Cutting there could separate a rule from its exception.
    const item = startsItem(text, previous?.text ?? null, last, gap > height * 0.9);
    if (item) last = itemNumber(text);
    const unfinished = previous && /[\p{L}\p{N},]$/u.test(previous.text.trim()) && /^\p{Ll}/u.test(text);
    if (previous && !item && gap < height * (unfinished ? 3 : 0.9) && out.length) out[out.length - 1] += ` ${text}`;
    else out.push(...(item ? [text] : ['', text]));
    previous = line;
  }
  const text = out.join('\n').trim();
  if (!/[\p{L}\p{N}]{2}/u.test(text)) return { number, text: '', status: 'unread', method: 'ocr', uncertainWords: [] };
  return { number, text, status: uncertain.size || confidence < PAGE_LIMIT ? 'uncertain' : 'read', method: 'ocr', uncertainWords: [...uncertain] };
}

export async function recognize(worker: Worker, number: number, image: HTMLCanvasElement | Blob): Promise<PageRecord> {
  const { data } = await worker.recognize(image, { rotateAuto: true }, { blocks: true, text: false });
  const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines))
    .map((line) => ({ text: line.text, y0: line.bbox.y0, y1: line.bbox.y1, words: line.words.map(({ text, confidence }) => ({ text, confidence })) }));
  return ocrPage(number, lines, data.confidence);
}
